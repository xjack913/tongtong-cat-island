"""Offline singing score for Kokoro 1.0 ONNX (see BIRTHDAY-CHOIR.md).

Render whole legato lines. The decoder gets a score in place of predicted speech
timing, pitch and energy. Nothing is installed or executed on a player's device.
"""

import hashlib
import json
from pathlib import Path
import subprocess
import imageio_ffmpeg
import numpy as np
import onnx
import onnxruntime as ort
from scipy import ndimage, signal

RATE = 24000
OUT = Path(__file__).resolve().parents[1] / "choir"
VOCAB = json.loads(Path("config.json").read_text(encoding="utf8"))["vocab"]
NOTES = [
    [60, 60, 62, 60, 65, 64],
    [60, 60, 62, 60, 67, 65],
    [60, 60, 72, 69, 65, 64, 62],
    [70, 70, 69, 65, 67, 65],
]
LOW = [
    [57, 57, 58, 57, 60, 60],
    [55, 55, 59, 57, 64, 60],
    [57, 57, 69, 65, 60, 60, 58],
    [65, 65, 65, 60, 64, 60],
]
# Each list allocates 25 ms frames within a syllable before formant adjustment.
# Stops stay short. Sing through the vowel or stress marker into the next onset.
ZH = [
    ("ꭧu↘ ", [3, 8, 2, 2]),
    ("ni↓ ", [3, 5, 2, 2]),
    ("ʂə→ŋ", [3, 11, 6, 6]),
    ("ɻɨ↘ ", [4, 16, 4, 3]),
    ("kʰwai↘", [3, 3, 3, 9, 6, 3]),
    ("lɤ↘", [4, 39, 2]),
]
EN = [
    ("hˈæ", [3, 8, 4]),
    ("pi ", [3, 8, 1]),
    ("bˈɜɹθ", [3, 7, 8, 4, 4]),
    ("dˌA ", [4, 15, 6, 2]),
    ("tˈu ", [3, 11, 10, 3]),
    ("jˈu", [4, 31, 10]),
]
BRIDGE = {
    "zh": ZH[:5] + [("lɤ↘ ", [4, 17, 3, 2]), ("mjau→", [4, 4, 9, 4, 2])],
    "en": EN[:4] + [("dˈɪɹ ", [3, 4, 11, 7, 2]), ("kˈɪ", [3, 21, 2]), ("ɾi", [3, 19])],
}
VOICES = {
    "zh": ["zf_xiaobei", "zf_xiaoyi", "zf_xiaoni", "zf_xiaoxiao"],
    "en": ["af_sarah", "af_jessica", "af_bella", "af_river"],
}


def synthesizer():
    model = onnx.load("model.onnx")
    graph = model.graph
    channels = {v.name: v for v in graph.value_info}
    for key, src in [
        ("timing", "/encoder/Gather_output_0"),
        ("tune", "/encoder/F0_proj/Conv_output_0"),
        ("energy", "/encoder/N_proj/Conv_output_0"),
    ]:
        control = graph.input.add()
        control.CopyFrom(channels[src])
        control.name = key
        for node in graph.node:
            for j, k in enumerate(node.input):
                if k == src:
                    node.input[j] = key
    opt = ort.SessionOptions()
    opt.intra_op_num_threads = 5
    opt.log_severity_level = 3
    return ort.InferenceSession(model.SerializeToString(), opt, providers=["CPUExecutionProvider"])


def hz(n):
    return 440 * 2 ** ((n - 69) / 12)


def phrase(voice, syllables, notes, seconds, formant, seed, part, call=False):
    global engine
    key = repr((voice, syllables, notes, seconds, formant, seed, part, call, VOICE_VERSION))
    path = Path("takes") / (hashlib.sha256(key.encode()).hexdigest() + ".npy")
    if path.exists():
        return np.load(path)
    if engine is None:
        engine = synthesizer()
    rng = np.random.default_rng(seed)
    durations = [16]
    text = ""
    # Each singer breathes and places the consonant slightly differently.
    edges = np.rint(np.cumsum([0] + seconds) * 40 * formant).astype(int)
    edges[1:-1] += rng.integers(-1, 2, len(seconds) - 1) if part else 0
    for (s, weights), frames in zip(syllables, np.diff(edges)):
        assert len(s) == len(weights)
        lengths = np.array(weights)
        lengths[np.argmax(lengths)] += frames - sum(lengths)
        assert min(lengths) > 0
        durations.extend(lengths)
        text += s
    text += "!"
    durations.extend([10, 4])
    ids = [VOCAB[c] for c in text]
    style = np.fromfile(voice + ".bin", dtype="f").reshape(-1, 256)[len(ids)]
    tokens = np.repeat(list("_" + text + "_"), np.array(durations) * 2)
    z = np.arange(len(tokens))
    t = (z - 32) / (80 * formant)
    contour = np.repeat([notes[0], *notes, notes[-1]], np.array([16, *np.diff(edges), 14]) * 2)
    midi = ndimage.gaussian_filter1d(contour.astype(float), 2.8 + 0.35 * part)
    # Gentle scoop, sustained note, tapered release; vary pitch and breath, not just gain.
    strength = np.zeros(len(z))
    for i, (a, b) in enumerate(zip(edges, edges[1:])):
        start = a * 2 + 32
        u = np.clip((z - start) / ((b - a) * 2), 0, 1)
        active = (u > 0) & (u < 1)
        midi -= rng.uniform(0.46, 1.04) * np.exp(-(((z - start + 2) / 3.5) ** 2))
        midi += active * (
            rng.uniform(-0.17, 0.16)
            + 0.21 * np.sin(u * 5)
            + (0.045 + 0.15 * u) * np.sin(2 * np.pi * rng.uniform(4.6, 5.8) * t + seed)
        )
        # The lead keeps a little Mandarin inflection inside a sustained note.
        if voice.startswith("zf_") and not call:
            glide = [0.48, -0.14, 0.02, 0.71, 0.54, 0.63, -0.4][i]
            midi += active * (0.49 - u) * glide
        strength += active * (rng.uniform(-0.48, 0.48) + 0.64 * np.sin(u * np.pi) - 0.38 * u)
    midi += 0.09 * np.sin(12 * t + seed) + [-0.01, 0.16, -0.18, 0.065][part]
    if call:
        midi += np.interp(t / sum(seconds), [0, 0.18, 0.42, 0.68, 1], [-6, -2, 2.3, 0.9, -5])
    else:
        midi -= 0.92 * np.clip((t - sum(seconds) + 0.15) / 0.15, 0, 1) ** 1.5
    gate = np.array([float(c not in "_!") for c in tokens])
    power = np.array([-10 if c in "_!" else 4.6 if c in "θʰ " else 7.38 for c in tokens])
    tune = hz(midi) / formant * ndimage.gaussian_filter1d(gate, 1.1)
    energy = ndimage.gaussian_filter1d(power + strength, 2.1)
    out = engine.run(
        None,
        dict(
            input_ids=np.array([[0, *ids, 0]], np.int64),
            style=style[None],
            speed=np.ones(1, "f"),
            timing=np.asarray(durations, dtype=np.int64),
            tune=np.float32(tune[None, None]),
            energy=np.float32(energy[None, None]),
        ),
    )[0].flatten()
    out = signal.resample(out, round(len(out) / formant))
    # Keep the initial aspiration; fade room noise only after the release.
    offset = round((0.4 / formant - 0.13) * RATE)
    out = out[offset : offset + round((sum(seconds) + 0.195) * RATE)]
    out = signal.sosfilt(signal.butter(2, 115, fs=RATE, btype="high", output="sos"), out)
    out *= np.minimum(1, np.arange(len(out))[::-1] / (0.082 * RATE))
    out *= 0.15 / np.sqrt(np.mean(out**2))
    np.save(path, out)
    return out


engine = None
VOICE_VERSION = 2


def stems(lang):
    takes = []
    for j, melody in enumerate(NOTES):
        syllables = BRIDGE[lang] if j == 2 else ZH if lang == "zh" else EN
        # Leave space between lines for the short answers from the wings.
        seconds = [0.344, 0.256, 0.6, 0.6, 0.6] + ([0.58, 0.53] if j == 2 else [1.10 if j == 3 else 0.98])
        for k, name in enumerate(VOICES[lang]):
            if j == 0 and k == 3:
                continue
            notes = LOW[j] if k == 3 else melody
            singer = [1.12, 1.23, 1.32, 1.045][k]
            takes.append((j, k, phrase(name, syllables, notes, seconds, singer, 11 * j + 3 * k + 7, k)))
        print("Sung", lang, j, flush=True)
    return takes


def replies():
    return [
        phrase(name, [("mjau→", [4, 3, 8, 4, 2])], [note], [length], size, 80 + i, 1, True)
        for i, (name, note, length, size) in enumerate(
            [
                ("zf_xiaoni", 73, 0.405, 1.42),
                ("zf_xiaoyi", 69, 0.43, 1.29),
                ("zf_xiaobei", 76, 0.38, 1.49),
                ("zf_xiaoxiao", 67, 0.46, 1.31),
            ]
        )
    ]


def bell(note, length, timbre=1):
    t = np.arange(round(length * RATE)) / RATE
    x = hz(note) * 2 * np.pi * t
    return (
        (
            np.sin(x)
            + 0.23 * np.sin(2.002 * x) * np.exp(-4 * t)
            + timbre * 0.19 * np.sin(x * 3.987) * np.exp(-7 * t)
        )
        * np.exp(-3.1 * t)
        * (1 - np.exp(-230 * t))
    )


def mix(lang, takes, cats):
    singers, band = np.zeros((2, round(RATE * 19.8), 2))

    def place(track, a, at, gain, pan=0):
        start = int(at * RATE)
        v = a[: len(track) - start]
        t = np.arange(len(v)) / RATE
        v = v * np.minimum(1, t * 240) * np.minimum(1, t[::-1] * 48)
        track[start : start + len(v)] += v[:, None] * gain * np.sqrt([1 - pan, 1 + pan])

    for j, k, vocal in takes:
        delay = [0, 0.034, -0.012, 0.047][k]
        gain = [
            [0.72, 0.29, 0.20, 0],
            [0.68, 0.35, 0.29, 0.22],
            [0.71, 0.32, 0.24, 0.24],
            [0.65, 0.41, 0.33, 0.29],
        ][j][k]
        # Let the lead carry the first words; kittens join the held notes.
        t = np.arange(len(vocal)) / RATE - 0.13
        if k:
            vocal = vocal * (0.50 + 0.50 * np.clip((t - 0.28) / 0.31, 0, 1))
            if lang == "en":
                vocal *= np.clip((t - 0.58) / 0.11, 0, 1)
            if k == 3:
                vocal *= np.clip((t - 0.54) / 0.14, 0, 1)
        place(singers, vocal, 3.6 * (j + 1) - 0.13 + delay, gain, [0, -0.61, 0.63, -0.26][k])
    for start, cat, pan, gain in [
        (0.61, 1, -0.55, 0.44),
        (1.18, 0, 0.51, 0.37),
        (2.45, 2, -0.35, 0.36),
        (2.73, 3, 0.41, 0.36),
        (6.77, 0, 0.51, 0.28),
        (10.33, 1, -0.47, 0.28),
        (18.04, 3, -0.55, 0.4),
        (18.34, 2, 0.56, 0.43),
        (18.74, 0, -0.26, 0.36),
        (18.78, 1, 0.24, 0.34),
    ]:
        place(singers, cats[cat], start - 0.13, gain, pan)
    # 3/4 waltz with an anacrusis, wooden bass and brushed offbeat chords.
    chords = {"F": [41, 57, 60, 65], "C": [36, 55, 58, 64], "Bb": [34, 53, 58, 62]}
    for j, ch in enumerate(["F", "C", "F", "C", "C", "F", "F", "Bb", "F", "F"]):
        start = (1 + 3 * j) * 0.60
        root, *triad = chords[ch]
        place(band, bell(root, 1.47, 0.42), start, 0.109)
        for beat in [1, 2]:
            if j == 8:
                triad = chords["C"][1:]
            if j == 9 and beat == 2:
                continue
            for l, note in enumerate(triad):
                place(
                    band,
                    bell(note + 12, 0.88, 0.24),
                    start + 0.60 * beat + 0.021 * l,
                    0.029,
                    (-1) ** beat * 0.41,
                )
                place(band, bell(note, 1.05, 0.18), start + 0.6 * beat + 0.025 * l, 0.034, (-1) ** l * 0.35)
            t = np.arange(3300) / RATE
            a = np.random.default_rng(j * 3 + beat).normal(size=len(t))
            place(band, np.diff(a) * np.exp(-39 * t[1:]), start + 0.60 * beat, 0.006, (-1) ** beat * 0.29)
    for j, n in enumerate([65, 69, 72, 77, 76, 72, 69, 67]):
        place(band, bell(n + 12, 1.04), j * 0.42, 0.068, 0.28 * np.sin(j))
    for j, n in enumerate([65, 69, 72, 77, 81, 84]):
        place(band, bell(n + 12, 1.1), 17.91 + j * 0.163, 0.065, 0.28 * np.sin(j))
    # Diffuse short room reflections. High frequency consonants stay in the direct signal.
    rng = np.random.default_rng(13)
    for side in range(2):
        t = np.arange(round(0.58 * RATE)) / RATE
        ir = rng.normal(size=len(t)) * np.exp(-9 * t) * (1 - np.exp(-40 * t))
        ir = signal.sosfilt(signal.butter(2, 5800, fs=RATE, output="sos"), ir)
        ir *= 0.20 / np.linalg.norm(ir)
        band[:, side] += signal.fftconvolve(singers[:, 1 - side], ir)[: len(singers)]
    song = singers + band
    song += 0.17 * signal.sosfilt(
        signal.butter(1, 2600, btype="high", fs=RATE, output="sos"), singers, axis=0
    )
    song = np.tanh(song * 1.58) * 0.95
    song[-2400:] *= np.linspace(1, 0, 2400)[:, None]
    subprocess.run(
        [
            imageio_ffmpeg.get_ffmpeg_exe(),
            "-v",
            "error",
            "-y",
            "-f",
            "f32le",
            "-ar",
            str(RATE),
            "-ac",
            "2",
            "-i",
            "-",
            "-b:a",
            "112k",
            str(OUT / (lang + ".mp3")),
        ],
        input=song.astype("f").tobytes(),
        check=True,
    )


if __name__ == "__main__":
    Path("takes").mkdir(exist_ok=True)
    cats = replies()
    for lang in VOICES:
        singers = stems(lang)
        mix(lang, singers, cats)
