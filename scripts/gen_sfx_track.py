"""
Synthesizes the exact 30.0-second ASMR Tech Foley soundtrack (1-of-1 to 1gZGwBftJuk!)
directly from any `episode.json` timeline so BOTH browser preview AND headless
GitHub Actions MP4 exports have 100% synced, crisp, copyright-free sound design!

  - Broken phase (0.0s -> broken_duration): low overloaded server rumble / glitch stutter
  - Fixed phase (broken_duration -> concept_duration): tactile pop + ascending marimba/water-drop plucks
  - Finale zoom-out (25.2s -> 30.0s): harmonic crystalline shimmer chord
"""
import json
import subprocess
import sys
import wave
from pathlib import Path
import numpy as np

SR = 44100


def mix(L, R, start_s, sl, sr=None, pan=0.0):
    i0 = int(start_s * SR)
    if i0 >= len(L):
        return
    i1 = min(len(L), i0 + len(sl))
    n = i1 - i0
    if sr is None:
        gl = np.cos((pan + 1.0) * np.pi / 4.0)
        gr = np.sin((pan + 1.0) * np.pi / 4.0)
        L[i0:i1] += sl[:n] * gl
        R[i0:i1] += sl[:n] * gr
    else:
        L[i0:i1] += sl[:n]
        R[i0:i1] += sr[:n]


def broken_rumble(dur=1.45):
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    # Gritty low overloaded motor/buzz with 14Hz stutter
    stutter = 0.65 + 0.35 * np.sign(np.sin(2 * np.pi * 13.5 * t))
    freq = np.linspace(72.0, 54.0, n)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    sig = (0.7 * np.sin(phase) + 0.35 * np.sin(2 * phase) + 0.18 * np.sin(3 * phase)) * stutter
    # Subtle warning micro-clicks
    clicks = np.sin(2 * np.pi * 420 * t) * (np.maximum(0, np.sin(2 * np.pi * 6.5 * t)) ** 8) * 0.14
    env = np.minimum(1.0, t / 0.08) * np.exp(-t * 1.15)
    return (sig * 0.34 + clicks) * env


def pop_thump():
    dur = 0.14
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    freq = 165.0 * np.exp(t * 9.5)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    return np.sin(phase) * np.exp(-t * 28.0) * 0.42


def water_marimba_pluck(freq, dur=0.34, amp=0.25):
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    # Signature slight upward pitch glide = super-satisfying glassy droplet/kalimba ASMR!
    f_curve = freq * (0.93 + 0.07 * (1.0 - np.exp(-t * 42.0)))
    phase = 2 * np.pi * np.cumsum(f_curve) / SR
    sig = np.sin(phase) + 0.22 * np.sin(2.0 * phase) * np.exp(-t * 18.0)
    att = min(int(SR * 0.008), n // 6)
    env = np.exp(-t * 9.5)
    env[:att] *= np.linspace(0.0, 1.0, att)
    return sig * env * amp


def generate_sfx_for_episode(ep_path: Path) -> Path:
    ep = json.loads(ep_path.read_text(encoding="utf-8"))
    dur = float(ep.get("duration", 30.0))
    c_dur = float(ep.get("concept_duration", 4.2))
    b_dur = float(ep.get("broken_duration", 1.75))
    concepts = ep.get("concepts", [])

    N = int(SR * dur)
    L = np.zeros(N, dtype=np.float64)
    R = np.zeros(N, dtype=np.float64)

    # Subtle ambient dark-tech room pulse bed throughout
    t_all = np.linspace(0, dur, N, endpoint=False)
    bed = np.sin(2 * np.pi * 55.0 * t_all) * 0.035
    L += bed
    R += bed

    scales = [
        [523.25, 659.25, 783.99, 1046.5, 1174.66, 1318.5, 1567.98],
        [587.33, 698.46, 880.0, 1046.5, 1174.66, 1396.91, 1760.0],
        [493.88, 659.25, 783.99, 987.77, 1174.66, 1479.98, 1661.22],
    ]

    for idx, _c in enumerate(concepts):
        t0 = idx * c_dur
        # 1. Broken phase rumble
        mix(L, R, t0 + 0.04, broken_rumble(min(1.5, b_dur - 0.08)), pan=0.0)

        # 2. Fixed phase pop + crisp ascending marimba/water-drop packet stream!
        t_fix = t0 + b_dur
        mix(L, R, t_fix, pop_thump(), pan=0.0)
        notes = scales[idx % len(scales)]
        for k in range(11):
            tk = t_fix + 0.10 + k * 0.19
            if tk >= t0 + c_dur - 0.12:
                break
            freq = notes[k % len(notes)]
            pan = -0.35 + (k % 5) * 0.175
            mix(L, R, tk, water_marimba_pluck(freq, 0.34, amp=0.23), pan=pan)

    # 3. Grand Zoom-Out Summary Shimmer Chord!
    t_sum = len(concepts) * c_dur
    chord = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5]
    for i, f in enumerate(chord):
        mix(L, R, t_sum + i * 0.07, water_marimba_pluck(f, 2.2, amp=0.17), pan=-0.4 + i * 0.13)
    # Gentle continuous flowing packet ticks during summary
    for k in range(18):
        tk = t_sum + 0.8 + k * 0.21
        if tk >= dur - 0.35:
            break
        f = scales[0][k % len(scales[0])]
        mix(L, R, tk, water_marimba_pluck(f, 0.26, amp=0.13), pan=-0.3 + (k % 4) * 0.2)

    # Smooth fade-out
    fo = int(SR * 0.8)
    L[-fo:] *= np.linspace(1.0, 0.0, fo)
    R[-fo:] *= np.linspace(1.0, 0.0, fo)

    peak = max(np.max(np.abs(L)), np.max(np.abs(R)), 1e-6)
    stereo = np.stack([L * (0.85 / peak), R * (0.85 / peak)], axis=1)
    pcm = np.clip(stereo * 32767.0, -32768, 32767).astype(np.int16)

    out_mp3 = ep_path.parent / "episode_sfx.mp3"
    wav_tmp = ep_path.parent / "_tmp_sfx.wav"
    with wave.open(str(wav_tmp), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())

    subprocess.check_call([
        "ffmpeg", "-y", "-i", str(wav_tmp),
        "-af", "aecho=0.8:0.84:32|64:0.26|0.14,loudnorm=I=-14:TP=-1.5:LRA=8",
        "-b:a", "192k", str(out_mp3)
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    wav_tmp.unlink(missing_ok=True)
    print(f"Generated synced ASMR soundtrack: {out_mp3} ({out_mp3.stat().st_size} bytes)")
    return out_mp3


if __name__ == "__main__":
    p = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "episodes" / "net-001-core-networking" / "episode.json"
    generate_sfx_for_episode(p)
