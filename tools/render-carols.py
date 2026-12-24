"""Perform only the three historical carol scores in CAROLS.md. No third-party recordings.
Run python tools/render-carols.py <empty-output-directory> from repo root with numpy, scipy, praat-parselmouth, soundfile and imageio-ffmpeg.
"""

import subprocess
import sys
from functools import lru_cache
from pathlib import Path

import imageio_ffmpeg
import numpy as np
import parselmouth as pm
import soundfile as sf
from parselmouth.praat import call
from scipy import signal

R = 24000


def cuts(i, lo, hi):
    x, s = sf.read(f"audio/cats/{i}.mp3")
    assert s == R
    y = x[int(lo * s) : int(hi * s)]
    snd = pm.Sound(y, s)
    pp = call(snd, "To PointProcess (periodic, cc)", 170, 1050)
    ticks = np.array(
        [call(pp, "Get time from index", n + 1) for n in range(call(pp, "Get number of points"))]
    )
    return y, ticks


bank = [
    cuts(*a)
    for a in [
        (0, 0.116, 1.36),
        (2, 0.016, 0.819),
        (9, 0.058, 0.696),
        (20, 0.132, 0.823),
        (25, 0.12, 1.06),
        (14, 0.15, 0.83),
        (10, 0.06, 0.67),
        (98, 0.124, 0.954),
    ]
]


def filter_audio(x, f):
    return signal.sosfilt(signal.butter(2, f, fs=R, output="sos"), x, axis=0)


def rms(x):
    return np.sqrt(np.mean(x * x))


# Retiming the island's recorded meows around their own glottal pulses.
@lru_cache(None)
def cat(i, n, d):
    src, ticks = bank[i]
    hz = 440 * 2 ** ((n - 69) / 12)
    t = np.arange(round(R * d)) / R
    bend = (
        -(0.20 + 0.02 * (i % 3)) * np.exp(-t / min(d * 0.16, 0.051))
        - (0.16 + 0.035 * (i % 3)) * np.exp((t - d) / min(d * 0.19, 0.078))
        + 0.005 * np.sin(t * (29 + i) + i * 2)
    )
    f = hz * (1 + bend + (0.0026 * (i - 3.5)))
    pos = np.cumsum(f) / R
    marks = np.where(np.diff(np.floor(pos)) > 0)[0]
    src_t = np.interp(
        marks / R, [0, 0.24 * d, 0.78 * d, d], [ticks[1], 0.32 * ticks[-1], 0.76 * ticks[-1], ticks[-2]]
    )
    center = np.interp(src_t, ticks, np.arange(len(ticks))).round().astype(int)
    periods = np.gradient(ticks)[center] * R
    shifts = R / f[marks]
    w = np.arange(-int(max(shifts)) - 1, int(max(shifts)) + 2)[None, :]
    j = marks[:, None] + w
    good = (j >= 0) & (j < len(t)) & (np.abs(w) < shifts[:, None])
    # Mild formant shift with pitch. The onset and falling tail still come from the cat.
    p = ticks[center, None] * R + w * (periods / shifts)[:, None] ** 0.56
    grains = np.interp(p, np.arange(len(src)), src) * (0.5 + 0.5 * np.cos(np.pi * w / shifts[:, None]))
    y = np.bincount(j[good], grains[good], minlength=len(t))
    y = filter_audio(y, 1820 if i % 2 else 2230)
    env = np.minimum(1, t / 0.035) * np.minimum(1, (d - t) / min(0.12, d * 0.36))
    y *= env
    return y / rms(y)


# Historical printed accompaniment, played with soft plucked and struck timbres.
@lru_cache(None)
def key(n, d, kind):
    t = np.arange(round(R * (d + 0.65))) / R
    f = 440 * 2 ** ((n - 69) / 12)
    a = 2 * np.pi * f * t
    if kind == "chime":
        y = (
            np.sin(a) + 0.15 * np.sin(a * 2.005) * np.exp(-5 * t) + 0.13 * np.sin(a * 4.01) * np.exp(-9 * t)
        ) * np.exp(-3.4 * t)
    else:
        y = sum(
            amp * np.sin(a * h * (1 + 0.00008 * h * h)) * np.exp(-t * (h - 1) * 2.4)
            for h, amp in enumerate([0, 1, 0.43, 0.21, 0.09, 0.05])
        ) * np.exp(-t * (1.45 if kind == "felt" else 2.5))
    return y * (1 - np.exp(-t * 145)) * np.exp(-9 * np.maximum(0, t - d))


def mix(out, when, x, vol, pan):
    k = round(when * R)
    out[k : k + len(x)] += x[:, None] * np.sqrt([1 - pan, 1 + pan]) * vol


def perform(voice, parts, unit, shift, rows, kind):
    length = sum(d for n, d in voice)
    out = np.zeros((int((length * unit * len(rows) + 4) * R), 2))
    for verse, (ids, level) in enumerate(rows):
        base = 0.14 + verse * length * unit
        t = 0
        for idx, (n, d) in enumerate(voice):
            if n:
                for j, i in enumerate(ids):
                    mix(
                        out,
                        base + t * unit + 0.012 * j + 0.007 * np.sin(idx * 3.1 + i),
                        cat(i, n + shift, round(d * unit * (0.95 + 0.018 * ((idx + i) % 4)), 4)),
                        level * (0.64 + 0.085 * np.sin(idx * 1.9 + i * 4)) / np.sqrt(len(ids)),
                        np.linspace(-0.52, 0.52, len(ids))[j],
                    )
                mix(out, base + t * unit, key(n + shift, d * unit, "chime"), 0.68 if verse == 0 else 0.52, 0)
            t += d
        for beat, notes, d in parts:
            for k, n in enumerate(notes):
                mix(
                    out,
                    base + beat * unit + 0.008 * k,
                    key(n + shift, d * unit, kind),
                    (0.51 if n < 52 else 0.36),
                    -0.27 if n < 52 else 0.27,
                )
    # Diffuse room reflections with a short, damped tail.
    t = np.arange(R * 2) / R
    rng = np.random.default_rng(118)
    for channel in range(2):
        h = filter_audio(rng.normal(size=len(t)), 3500) * np.exp(-4.25 * t) * (t > 0.027)
        h = h / np.linalg.norm(h)
        out[:, channel] += 0.37 * signal.fftconvolve(out[:, channel], h)[: len(out)]
    out = out[: round((length * unit * len(rows) + 1.58) * R)]
    out *= np.clip(np.arange(len(out))[::-1, None] / (R * 0.48), 0, 1)
    out = 0.064 * out / rms(out)
    return 0.72 * np.tanh(out / 0.72)


def read(s):
    return [(int(p.split(":")[0]), float(p.split(":")[1]) if ":" in p else 1) for p in s.split()]


def staff(s):
    at = 0
    for coord in s.split():
        keys, d = coord.split(":")
        if keys != "-":
            yield at, [int(n) for n in keys.split(",")], float(d)
        at += float(d)
    return at


# J. Pierpont / G. W. Bemis, Jingle Bells, Ditson 1888 p.109. Eighth-note units.
def bells():
    voice = read("""
    62:.5 62:.5 71 69 67 62:2 0 62:.5 62:.5
    62 71 69 67 64:2 0 64
    64 72 71 69 66:2 0 66
    74 74 72 69 71:2 67 62
    62 71 69 67 62:2 0 62
    62 71 69 67 64:2 0 64
    64 72 71 69 74 74 74 74
    76 74 72 69 67:3 0
    71 71 71:2 71 71 71:2
    71 74 67:1.5 69:.5 71:3 0
    72 72 72:1.5 72:.5 72 71 71 71:.5 71:.5
    71 69 69 67 69 74:3
    71 71 71:2 71 71 71:2
    71 74 67:1.5 69:.5 71:3 0
    72 72 72:1.5 72:.5 72 71 71 71:.5 71:.5
    74 74 72 69 67:3 0
    """)
    # Guitar sounds an octave below the printed treble staff.
    G = (43, [55, 59, 67])
    C = (48, [57, 60, 64])
    D = (50, [57, 60, 66])
    A = (45, [57, 61, 64])
    rise = [(43, []), (0, [59, 71]), (0, [57, 69]), (0, [55, 67])]
    parts = []
    for i, ch in enumerate(
        [G, G, G, C, C, D, D, G, G, G, G, C, C, D, D, G, G, G, G, G, C, G, A, D, G, G, G, G, C, G, D, G]
    ):
        b, notes = ch
        if i in (0, 2, 8, 10):
            for j, (low, high) in enumerate(rise):
                parts.append((4 * i + j, [low] if low else high, 1))
        else:
            if i in (4, 12, 20, 28):
                b = 45
            parts.append((i * 4, [b], 2))
            for j in range(1, 4 if i != 31 else 3):
                notes1 = notes
                if i == 23:
                    notes1 = [[60, 66], [59, 62], [57, 60]][j - 1]
                parts.append((i * 4 + j, notes1, 1))
    assert sum(d for _, d in voice) == 128
    return perform(voice, parts, 0.323, -2, [([0, 2, 4, 5], 0.158), ([1, 3, 6, 7], 0.185)], "guitar")


# Charles Villiers Stanford, The National Song Book, 1906 p.199, Nos Galan.
def halls():
    a = "71:1.5 69:.5 68 66 64 64 68 64 "
    b = "66:.5 68:.5 69:.5 66:.5 68:1.5 66:.5 64 63 "
    voice = read(
        a
        + b
        + "64 0 "
        + a
        + b
        + "64:2 "
        + """
    66:1.5 68:.5 69 66 68:1.5 69:.5 71 66
    68 68:.5 69:.5 71 76 75 73 71:1.5 0:.5
    """
        + a
        + "66:.5 73:.5 69:.5 66:.5 71:1.5 69:.5 68 66 64 0"
    )
    left = "59:1 51:1 52:1 47:1 49:2 56:2 "
    right = "71:1 59,66:1 59,68:1 57,63:1 54,64:2 59,64:2 "
    lb = "57:.5 -:.5 59:.5 -:.5 52:.5 -:.5 45:.5 -:.5 47:.5 -:.5 47:.5 -:.5 47:1 40:1 "
    rb = "61,66:.5 -:.5 63,66:.5 -:.5 59,68:.5 -:.5 57,61:.5 -:.5 54,59:.5 -:.5 52,63:.5 -:.5 54,64:2 "
    lc = "51:1 -:1 54:1 51:1 52:1 -:1 56:1 51:1 52:1 -:1 56:1 52:1 54:.5 -:.5 42:.5 -:.5 47:1 57:1 "
    rc = "59,66:1 -:1 59,69:1 59,66:1 59,68:1 -:1 59,71:1 59,66:1 59,68:1 -:1 64,71:1 64,68,73:1 63,66:.5 -:.5 59,66,69:.5 -:.5 63,66,71:2 "
    ld = "57:.5 -:.5 57:.5 -:.5 56:1.5 45:.5 47:.5 -:.5 47:.5 -:.5 52:.5 -:.5 40:.5 -:.5"
    rd = "61,66:.5 -:.5 63,66:.5 -:.5 64,71:1.5 61,66,69:.5 59,64,68:.5 -:.5 57,63,66:.5 -:.5 54,59,64:.5 -:1.5"
    parts = list(staff((left + lb) * 2 + lc + left + ld)) + list(staff((right + rb) * 2 + rc + right + rd))
    assert sum(d for _, d in voice) == 64
    return perform(
        voice,
        parts,
        0.589,
        0,
        [([3, 4, 7, 0], 0.175), ([1, 2, 5, 6], 0.146), ([0, 1, 3, 5, 4], 0.17)],
        "felt",
    )


# F. Gruber, Stille Nacht, Wartburg Hymnal 1918, no.113, p.149. 6/8.
def night():
    voice = read("""
    67:1.5 69:.5 67 64:3 67:1.5 69:.5 67 64:3
    74:2 74 71:3 72:2 72 67:3
    69:2 69 72:1.5 71:.5 69 67:1.5 69:.5 67 64:3
    69:2 69 72:1.5 71:.5 69 67:1.5 69:.5 67 64:3
    74:2 74 77:1.5 74:.5 71 72:3 76:2 0
    72 67 64 67:1.5 65:.5 62 60:6
    """)
    a = "65:2 65:1 69:1.5 67:.5 65:1 "
    b = "64:1.5 65:.5 64:1 60:3 "
    alto = (
        b * 2
        + "65:2 65:1 65:3 64:2 64:1 64:3 "
        + a
        + b
        + "60:2 "
        + "65:1 69:1.5 67:.5 65:1 "
        + b
        + "65:2 65:1 71:1.5 65:.5 65:1 64:3 67:2 -:1 64:2 60:1 64:1.5 62:.5 59:1 60:6"
    )
    c = "60,48:2 60,48:1 55,48:3 "
    g = "59,55:2 59,55:1 62,55:3 "
    f = "60,53:2 60,53:1 65,53:1.5 60,53:.5 60,53:1 "
    e = "60,48:1.5 60,48:.5 60,48:1 55,48:3 "
    low = (
        c * 2
        + g
        + "60,48:2 60,48:1 60,48:3 "
        + f
        + e
        + "53:2 60,53:1 60,57:1.5 60,55:.5 60,53:1 "
        + e
        + "59,55:2 59,55:1 62,55:1.5 59,55:.5 62,55:1 60,48:3 55,48:2 -:1 55,48:2 55,48:1 55,43:1.5 55,43:.5 53,43:1 52,48:6"
    )
    assert sum(d for _, d in voice) == 72
    return perform(
        voice,
        list(staff(alto)) + list(staff(low)),
        0.684,
        0,
        [([0, 1, 5, 7], 0.17), ([4, 2, 3, 6], 0.128)],
        "felt",
    )


if __name__ == "__main__":
    songs = []
    for song in (bells, halls, night):
        rendered = song()
        print(song.__name__, len(rendered) / R, rms(rendered), flush=True)
        songs.append(rendered)
    pcm = np.concatenate(songs)
    target = Path(sys.argv[1])
    if (target / "carols.wav").exists() or (target / "carols.mp3").exists():
        raise FileExistsError("Use an empty output directory")
    target.mkdir(exist_ok=True, parents=True)
    sf.write(target / "carols.wav", pcm, R)
    subprocess.run(
        [
            imageio_ffmpeg.get_ffmpeg_exe(),
            "-n",
            "-loglevel",
            "error",
            "-i",
            target / "carols.wav",
            "-c:a",
            "libmp3lame",
            "-b:a",
            "112k",
            target / "carols.mp3",
        ],
        check=True,
    )
