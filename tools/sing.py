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
# Soprano descant, melody and alto, then a cadential F-major chord.
UPPER = [
    [65, 65, 65, 65, 69, 67],
    [64, 64, 65, 64, 70, 69],
    [65, 65, 72, 72, 69, 67, 65],
    [74, 74, 72, 69, 70, 69],
]
ALTO = [
    [57, 57, 58, 57, 60, 60],
    [55, 55, 58, 55, 64, 60],
    [57, 57, 69, 65, 60, 60, 58],
    [65, 65, 65, 60, 64, 60],
]
# name, formant, part, melody index, onset, pan, relative gain
PARTS = [
    (1, 1.16, 2, 0, 0.016, -0.83, 0.255),
    (2, 1.09, 1, 0, -0.021, 0.31, 0.245),
    (3, 1.24, 2, 0, 0.042, 0.8, 0.235),
    (0, 1.27, 1, 0, -0.029, -0.39, 0.228),
    (2, 1.18, 1, 1, 0.008, -0.54, 0.226),
    (1, 1.31, 2, 1, 0.048, 0.69, 0.21),
    (3, 1.22, 3, 1, -0.014, 0.24, 0.225),
    (0, 1.05, 2, 2, 0.018, 0.51, 0.24),
    (1, 1.13, 1, 2, 0.037, -0.72, 0.245),
    (2, 1.02, 3, 2, -0.026, -0.21, 0.22),
    (3, 1.09, 1, 0, 0.058, 0.04, 0.215),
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


def humming():
    # Counterline arcs across word boundaries.
    for k, name in enumerate(["zf_xiaoxiao", "zf_xiaoyi", "af_sarah", "af_river"]):
        for j, (notes, times) in enumerate(
            [
                ([57, 60, 58, 55], [1.08, 0.73, 1.15, 0.40]),
                ([55, 58, 60, 57], [1.18, 0.60, 1.17, 0.38]),
                ([57, 60, 65, 62], [0.61, 1.13, 0.7, 0.89]),
                ([65, 60, 58, 57], [0.58, 0.60, 0.6, 1.22]),
            ]
        ):
            if j == 0 and k in [1, 3]:
                continue
            if k % 2:
                notes = [[65, 65, 64, 64], [64, 64, 65, 65], [65, 65, 70, 70], [65, 65, 64, 65]][j]
            s = [("mu", [4, 12]), ("u", [12]), ("u", [12]), ("u", [12])]
            part = phrase(name, s, notes, times, [1.07, 1.17, 1.02, 1.12][k], 700 + 10 * k + j, 1 + k % 3)
            yield k, j, part


N = int(19.8 * RATE)


def mask(x, points):
    return np.interp(np.arange(len(x)) / RATE - 0.13, *zip(*points))


def filt(x, f, btype="low"):
    return signal.sosfilt(signal.butter(2, f, btype=btype, fs=RATE, output="sos"), x, axis=0)


def put(arr, x, start, level=1, pan=0):
    a = round(start * RATE)
    x = x[: N - a]
    arr[a : a + len(x)] += x[:, None] * level * np.sqrt([1 - pan, 1 + pan])


def space(x, duration, attack, amount):
    rng = np.random.default_rng(17)
    t = np.arange(int(duration * RATE)) / RATE
    wet = np.zeros_like(x)
    for s in range(2):
        impulse = filt(rng.normal(size=len(t)), 4900) * (1 - np.exp(-t * 66)) * np.exp(-t * 6 / duration)
        impulse[: round(RATE * attack)] = 0
        wet[:, s] = signal.fftconvolve(x[:, 1 - s], impulse * amount / np.linalg.norm(impulse))[:N]
    return x + wet


def voices(lang):
    lead, choir, hums, calls = np.zeros((4, N, 2))
    for j in range(len(NOTES)):
        syllables = BRIDGE[lang] if j == 2 else ZH if lang == "zh" else EN
        seconds = [0.344, 0.256, 0.6, 0.6, 0.6] + ([0.58, 0.53] if j == 2 else [1.10 if j == 3 else 0.98])
        vocal = phrase(VOICES[lang][0], syllables, NOTES[j], seconds, 1.12, 11 * j + 7, 0)
        at = 3.6 * (j + 1) - 0.13
        dyn = mask(
            vocal,
            [
                (-0.13, 0.48),
                (0, 1.03),
                (0.38, 0.93),
                (0.66, 1.08),
                (1.06, 0.88),
                (1.28, 1),
                (1.72, 0.86),
                (2.05, 1.06),
                (2.36, 0.84),
                (2.63, 1.02),
                (3.13, 0.97),
                (3.53, 0.53),
                (3.69, 0),
            ],
        )
        put(lead, dyn * vocal, at, [0.675, 0.56, 0.625, 0.52][j])
        for i, (v, f, p, m, d, pan, g) in enumerate(PARTS):
            if j == 0 and i in (5, 6, 9, 10):
                continue
            notes = [NOTES, UPPER, ALTO][m][j]
            a = phrase(VOICES[lang][v], syllables, notes, seconds, f, 1020 + 57 * j + i, p)
            t = np.arange(len(a)) / RATE - 0.13
            start = [[0.38, 1.76, 1.22], [0, 1.62, 0.58], [0, 1.14, 0.48], [0, 0.04, 0]][j][m]
            # A row responds, then the other, then the whole ensemble.
            if j == 0 and pan > 0.1:
                start = max(start, 1.21)
            if j == 1 and pan < -0.1:
                start = max(start, 0.58)
            blend = np.clip((t - start + 0.06) / 0.16, 0, 1)
            if lang == "en" and v == 2:
                blend *= np.clip((t - 0.58) / 0.13, 0, 1)
            # Leave space for the pickup. Soft consonants in the back rows.
            level = mask(
                a,
                [
                    (-0.1, 0.52),
                    (0.12, 0.76),
                    (0.37, 0.72),
                    (0.74, 0.88),
                    (1.05, 0.81),
                    (1.49, 0.98),
                    (1.76, 0.76),
                    (2.24, 1),
                    (2.43, 0.79),
                    (2.8, 1.12),
                    (3.2, 0.96),
                    (3.55, 0.22),
                ],
            )
            if j == 2 and m == 1:
                level *= np.clip((t - 1.14) / 0.33, 0, 1)
            put(
                choir,
                filt(a, 4700) * blend * level,
                at + d,
                g * [0.79, 0.91, 0.90, 1.08][j] * [1, 0.79, 0.86][m],
                pan,
            )
    for k, j, a in humming():
        length = len(a) / RATE
        v = mask(
            a,
            [
                (-0.13, 0),
                (0.05, 0.17),
                (0.3, 0.68),
                (0.92, 1),
                (1.69, 0.69),
                (2.28, 0.99),
                (length - 0.5, 0.72),
                (length - 0.21, 0),
            ],
        )
        put(
            hums,
            filt(a, 1800) * v,
            4.2 + 3.6 * j - 0.13 + 0.015 * k,
            [0.19, 0.162, 0.16, 0.169][k],
            [-0.7, 0.55, 0.66, -0.51][k],
        )
    cats = replies()
    for start, cat, pan, gain in [
        (0.61, 1, -0.55, 0.4),
        (1.18, 0, 0.51, 0.34),
        (2.45, 2, -0.35, 0.32),
        (2.73, 3, 0.41, 0.34),
        (6.77, 0, 0.51, 0.3),
        (10.33, 1, -0.47, 0.31),
        (18.04, 3, -0.55, 0.37),
        (18.34, 2, 0.56, 0.39),
        (18.74, 0, -0.26, 0.32),
        (18.78, 1, 0.24, 0.3),
    ]:
        put(calls, cats[cat], start - 0.13, gain, pan)
    return (
        space(lead, 0.84, 0.025, 0.17)
        + space(choir, 1.28, 0.023, 0.32)
        + space(hums, 1.48, 0.04, 0.41)
        + space(calls, 0.85, 0.025, 0.23)
    )


def band():
    inst = np.zeros((N, 2))
    rng = np.random.default_rng(123)

    def pluck(n, decay, wood):
        t = np.arange(round(2.35 * RATE)) / RATE
        ph = 2 * np.pi * hz(n) * t
        v = np.zeros_like(ph)
        for i, g in enumerate([1, 0.51, 0.29, 0.11, 0.082, 0.041, 0.027]):
            phase = ph * (i + 1) * (1 + 0.000085 * i * i)
            v += (
                g
                * (0.78 * np.sin(phase) + 0.22 * np.sin(phase * 1.002))
                * np.exp(-t * (1 + i * 0.46) * decay)
            )
        v += wood * filt(rng.normal(size=len(ph)), 1900) * np.exp(-52 * t)
        return v * (1 - np.exp(-t * 460))

    chords = {"F": [41, 57, 60, 65], "C": [36, 55, 58, 64], "B": [34, 53, 58, 62]}
    for j, ch in enumerate(["F", "C", "F", "C", "C", "F", "F", "B", "F", "F"]):
        base = 0.60 + j * 1.8
        bass, *tri = chords[ch]
        put(inst, pluck(bass, 2.23, 0.24), base, 0.085, 0.06)
        put(inst, pluck(bass + 12, 2.4, 0.15), base + 0.005, 0.033, -0.12)
        for i, n in enumerate(tri):
            put(inst, pluck(n, 2.5, 0.09), base + 0.015 * i, 0.031, [-0.63, 0.13, 0.62][i])
        if j == 9:
            continue
        for beat in (1, 2):
            if j == 8 and beat == 2:
                tri = chords["C"][1:]
            for i, n in enumerate(tri):
                put(
                    inst, pluck(n, 5, 0.29), base + 0.6 * beat + i * 0.022 + 0.016, 0.026, (-1) ** beat * 0.38
                )
            t = np.arange(3500) / RATE
            brush = filt(rng.normal(size=len(t)), [3100, 9300], "band") * np.exp(-32 * t)
            put(inst, brush, base + 0.6 * beat, 0.008, (-1) ** beat * 0.5)
        if j in [0, 1, 3, 5, 7]:
            for s, n in enumerate([tri[0] + 12, tri[1] + 12, tri[2] + 12]):
                put(
                    inst,
                    bell(n, 1.08, 0.54),
                    base + 0.91 + 0.298 * s,
                    [0.031, 0.038, 0.031][s],
                    s * 0.47 - 0.47,
                )
    for i, n in enumerate([65, 69, 72, 77, 76, 72, 69, 67]):
        put(inst, bell(n + 12, 1.04), i * 0.42, 0.057, 0.42 * np.sin(i))
    for i, n in enumerate([65, 69, 72, 77, 81, 84]):
        put(inst, bell(n + 12, 1.1), 17.91 + i * 0.163, 0.059, 0.48 * np.sin(i))
    return space(inst, 1, 0.018, 0.24)


def encode(x, file):
    x[-5200:] *= np.linspace(1, 0, 5200)[:, None]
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
            "192k",
            str(file),
        ],
        input=x.astype("f").tobytes(),
        check=True,
    )


if __name__ == "__main__":
    Path("takes").mkdir(exist_ok=True)
    b = band()
    for lang in VOICES:
        v = voices(lang)
        # Reduce the hard edge around the upper mids, then round off just the peaks.
        v -= 0.15 * filt(v, [2300, 3900], "band")
        x = (v + b) * 1.41
        y = x / ((1 + (np.abs(x) / 0.935) ** 4) ** 0.25)
        encode(y, OUT / (lang + ".mp3"))
