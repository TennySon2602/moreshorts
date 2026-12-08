import subprocess
import wave
from pathlib import Path
import numpy as np

SR = 44100
DUR = 54.0
N = int(SR * DUR)

NOTE_FREQ = {
    "A1": 55.00, "Bb1": 58.27, "C2": 65.41, "D2": 73.42, "E2": 82.41, "F2": 87.31, "G2": 98.00, "A2": 110.00,
    "Bb2": 116.54, "C3": 130.81, "C#3": 138.59, "D3": 146.83, "E3": 164.81, "F3": 174.61, "G3": 196.00, "A3": 220.00,
    "Bb3": 233.08, "C4": 261.63, "C#4": 277.18, "D4": 293.66, "E4": 329.63, "F4": 349.23, "G4": 392.00, "A4": 440.00,
    "Bb4": 466.16, "C5": 523.25, "D5": 587.33, "E5": 659.25, "F5": 698.46, "A5": 880.00,
}


def lowpass_simple(x: np.ndarray, cutoff_hz: float) -> np.ndarray:
    """Fast 2-pass one-pole warm analog lowpass filter."""
    rc = 1.0 / (2.0 * np.pi * cutoff_hz)
    dt = 1.0 / SR
    alpha = dt / (rc + dt)
    y = np.empty_like(x)
    # Vectorized chunked smoothing via FFT for exact zero-phase warm rolloff
    freqs = np.fft.rfftfreq(len(x), d=dt)
    H = 1.0 / (1.0 + (freqs / cutoff_hz) ** 2.4)
    return np.fft.irfft(np.fft.rfft(x) * H, n=len(x))


def warm_string_pad(freq: float, dur_s: float, amp: float = 0.22, detune: float = 0.004) -> tuple[np.ndarray, np.ndarray]:
    """Rich stereo detuned orchestral string/cello voice with slow vibrato."""
    n = int(SR * dur_s)
    t = np.linspace(0, dur_s, n, endpoint=False)
    vib = 1.0 + 0.003 * np.sin(2 * np.pi * 4.6 * t)

    def voice(f_mul, ph_off):
        phase = 2 * np.pi * np.cumsum(freq * f_mul * vib) / SR + ph_off
        # Rich mellow bowed-string harmonic series (1/k rolloff, warm even+odd)
        sig = (
            1.00 * np.sin(phase)
            + 0.55 * np.sin(2 * phase)
            + 0.34 * np.sin(3 * phase)
            + 0.20 * np.sin(4 * phase)
            + 0.12 * np.sin(5 * phase)
            + 0.06 * np.sin(6 * phase)
        )
        return sig

    left = voice(1.0 - detune, 0.0) + 0.65 * voice(1.0 + detune * 0.5, 1.3)
    right = voice(1.0 + detune, 0.7) + 0.65 * voice(1.0 - detune * 0.5, 2.1)

    # Smooth orchestral swell attack & release
    att = min(int(SR * 0.9), n // 3)
    rel = min(int(SR * 1.1), n // 3)
    env = np.ones(n)
    env[:att] = np.sin(np.linspace(0, np.pi / 2, att)) ** 2
    env[-rel:] = np.cos(np.linspace(0, np.pi / 2, rel)) ** 2

    return left * env * amp * 0.35, right * env * amp * 0.35


def karplus_pluck(freq: float, dur_s: float, decay: float = 0.994, brightness: float = 0.55) -> np.ndarray:
    """Authentic Karplus-Strong physical-modeled plucked string (pizzicato / lute / harpsichord)."""
    n = int(SR * dur_s)
    period = max(2, int(round(SR / freq)))
    rng = np.random.default_rng(int(freq * 100))
    buf = rng.uniform(-1.0, 1.0, period)
    buf -= np.mean(buf)
    # Soften initial burst for warm acoustic wood body
    for _ in range(2):
        buf = 0.5 * buf + 0.5 * np.roll(buf, 1)

    out = np.zeros(n, dtype=np.float64)
    idx = 0
    b = buf.copy()
    for i in range(n):
        nxt = (idx + 1) % period
        val = b[idx]
        out[i] = val
        b[idx] = decay * (brightness * val + (1.0 - brightness) * b[nxt])
        idx = nxt

    # Crisp natural end fade
    fade = min(int(SR * 0.05), n // 4)
    out[-fade:] *= np.linspace(1.0, 0.0, fade)
    return out


def felt_piano_note(freq: float, dur_s: float, amp: float = 0.22) -> np.ndarray:
    """Soft documentary felt piano tone (Lemmino / Netflix mystery vibe)."""
    n = int(SR * dur_s)
    t = np.linspace(0, dur_s, n, endpoint=False)
    sig = (
        1.0 * np.sin(2 * np.pi * freq * t) * np.exp(-t * 1.1)
        + 0.38 * np.sin(2 * np.pi * freq * 2.001 * t) * np.exp(-t * 2.2)
        + 0.14 * np.sin(2 * np.pi * freq * 3.003 * t) * np.exp(-t * 3.6)
        + 0.05 * np.sin(2 * np.pi * freq * 4.0 * t) * np.exp(-t * 5.0)
    )
    att = min(int(SR * 0.018), n // 6)
    sig[:att] *= np.linspace(0, 1, att)
    return sig * amp


def mix_stereo(L: np.ndarray, R: np.ndarray, start_s: float, sig_l: np.ndarray, sig_r: np.ndarray | None = None, pan: float = 0.0):
    i0 = int(start_s * SR)
    if i0 >= len(L):
        return
    i1 = min(len(L), i0 + len(sig_l))
    length = i1 - i0
    if sig_r is None:
        gl = np.cos((pan + 1.0) * np.pi / 4.0)
        gr = np.sin((pan + 1.0) * np.pi / 4.0)
        L[i0:i1] += sig_l[:length] * gl
        R[i0:i1] += sig_l[:length] * gr
    else:
        L[i0:i1] += sig_l[:length]
        R[i0:i1] += sig_r[:length]


def save_mastered_mp3(L: np.ndarray, R: np.ndarray, mp3_path: Path, reverb_filter: str):
    # Gentle warm high-cut & normalize before FFmpeg mastering
    L = lowpass_simple(L, 4800)
    R = lowpass_simple(R, 4800)
    # Fade in & out cleanly
    fi = int(SR * 0.8)
    fo = int(SR * 2.4)
    L[:fi] *= np.linspace(0, 1, fi)
    R[:fi] *= np.linspace(0, 1, fi)
    L[-fo:] *= np.linspace(1, 0, fo)
    R[-fo:] *= np.linspace(1, 0, fo)

    peak = max(np.max(np.abs(L)), np.max(np.abs(R)), 1e-6)
    scale = 0.82 / peak
    stereo = np.stack([L * scale, R * scale], axis=1)
    pcm = np.clip(stereo * 32767.0, -32768, 32767).astype(np.int16)

    wav_path = mp3_path.with_suffix(".wav")
    with wave.open(str(wav_path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())

    # Apply lush cinema reverb + warm documentary EQ via FFmpeg
    subprocess.check_call([
        "ffmpeg", "-y", "-i", str(wav_path),
        "-af", f"{reverb_filter},highpass=f=38,lowpass=f=7500,loudnorm=I=-16:TP=-1.5:LRA=9",
        "-b:a", "192k", str(mp3_path)
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    wav_path.unlink(missing_ok=True)
    print(f"Mastered {mp3_path.name} ({mp3_path.stat().st_size} bytes)")


# =====================================================================
# TRACK 1: HỒ SƠ HUYỀN BÍ (Lemmino / Dark Mystery Strings & Felt Piano)
# =====================================================================
def build_mystery_strings(out_dir: Path):
    L = np.zeros(N, dtype=np.float64)
    R = np.zeros(N, dtype=np.float64)

    chords = [
        (["D2", "A2", "F3", "D4"], 4.8),
        (["Bb1", "F2", "D3", "A3"], 4.8),
        (["G2", "D3", "Bb3", "F4"], 4.8),
        (["A1", "E2", "C#3", "A3"], 4.8),
    ]
    t = 0.0
    ci = 0
    while t < DUR - 1.0:
        notes, cdur = chords[ci % len(chords)]
        # Build intensity subtly in middle crisis act (18s - 38s)
        arc = 1.25 if 18.0 <= t <= 38.0 else 0.92
        for idx, n in enumerate(notes):
            sl, sr = warm_string_pad(NOTE_FREQ[n], cdur + 0.8, amp=(0.28 if idx == 0 else 0.16) * arc)
            mix_stereo(L, R, t, sl, sr)
        t += cdur
        ci += 1

    # Subtle documentary heartbeat sub-pulse (75 BPM)
    beat = 0.8
    tb = 0.0
    while tb < DUR - 2.0:
        amp = 0.22 if 16.0 <= tb <= 40.0 else 0.12
        n_b = int(SR * 0.45)
        tt = np.linspace(0, 0.45, n_b, endpoint=False)
        pulse = np.sin(2 * np.pi * 55.0 * np.exp(-tt * 1.4) * tt) * np.exp(-tt * 7.5) * amp
        mix_stereo(L, R, tb, pulse, pan=0.0)
        tb += beat

    # Sparse haunting felt-piano notes echoing over the strings
    melody = [
        (1.2, "A4", -0.25), (3.6, "F4", 0.2), (6.0, "E4", -0.15), (9.6, "D4", 0.25),
        (13.2, "A4", -0.2), (15.6, "Bb4", 0.2), (18.0, "A4", -0.1), (20.4, "G4", 0.25),
        (24.0, "F4", -0.2), (26.4, "E4", 0.2), (28.8, "D4", 0.0), (31.2, "A4", -0.25),
        (34.8, "C5", 0.25), (37.2, "Bb4", -0.2), (40.8, "A4", 0.15), (44.4, "F4", -0.2),
        (48.0, "D4", 0.0),
    ]
    for st, note, pan in melody:
        mix_stereo(L, R, st, felt_piano_note(NOTE_FREQ[note], 3.4, amp=0.22), pan=pan)

    save_mastered_mp3(
        L, R,
        out_dir / "bgm_mystery_strings.mp3",
        "aecho=0.8:0.88:55|110:0.42|0.28",
    )


# =====================================================================
# TRACK 2: ĐIỀU TRA LỊCH SỬ (BBC Investigative Pizzicato & Marimba Pulse)
# =====================================================================
def build_investigation(out_dir: Path):
    L = np.zeros(N, dtype=np.float64)
    R = np.zeros(N, dtype=np.float64)

    # Warm minimal cello bed
    chords = [("D2", "A2", "F3"), ("C2", "G2", "E3"), ("Bb1", "F2", "D3"), ("A1", "E2", "C#3")]
    t = 0.0
    ci = 0
    while t < DUR - 1.0:
        for idx, n in enumerate(chords[ci % 4]):
            sl, sr = warm_string_pad(NOTE_FREQ[n], 4.4, amp=0.16 if idx == 0 else 0.10)
            mix_stereo(L, R, t, sl, sr)
        t += 4.0
        ci += 1

    # Crisp investigative pizzicato ostinato (120 BPM eighth notes!)
    step = 0.25
    patterns = [
        ["D3", "A3", "F3", "A3", "D3", "A3", "G3", "F3"],
        ["C3", "G3", "E3", "G3", "C3", "G3", "F3", "E3"],
        ["Bb2", "F3", "D3", "F3", "Bb2", "F3", "E3", "D3"],
        ["A2", "E3", "C#3", "E3", "A2", "E3", "G3", "E3"],
    ]
    tb = 0.0
    bar = 0
    while tb < DUR - 1.5:
        pat = patterns[(bar // 2) % 4]
        for idx, note in enumerate(pat):
            if tb + idx * step >= DUR - 1.0:
                break
            accent = 0.24 if idx % 4 == 0 else 0.14
            pluck = karplus_pluck(NOTE_FREQ[note], 0.55, decay=0.986, brightness=0.45) * accent
            mix_stereo(L, R, tb + idx * step, pluck, pan=-0.3 if idx % 2 == 0 else 0.3)
            # Soft investigative clock tick on offbeats
            if idx % 2 == 1 and 8.0 <= tb <= 44.0:
                tk_n = int(SR * 0.03)
                tt = np.linspace(0, 0.03, tk_n)
                tick = np.sin(2 * np.pi * 1650 * tt) * np.exp(-tt * 140) * 0.055
                mix_stereo(L, R, tb + idx * step, tick, pan=0.22)
        tb += step * 8
        bar += 1

    save_mastered_mp3(
        L, R,
        out_dir / "bgm_investigation.mp3",
        "aecho=0.8:0.82:38|76:0.30|0.18",
    )


# =====================================================================
# TRACK 3: BI KỊCH PHỤC HƯNG (Dark Baroque Lute/Harpsichord & Choir Swell)
# =====================================================================
def build_baroque_requiem(out_dir: Path):
    L = np.zeros(N, dtype=np.float64)
    R = np.zeros(N, dtype=np.float64)

    # Dark Baroque Ground Bass (La Folia / 16th-century minor cadence!)
    prog = [
        (["D2", "A2", "D3", "F3"], ["D4", "A3", "F3", "A3", "D4", "F4", "E4", "D4"]),
        (["A1", "E2", "C#3", "A3"], ["C#4", "A3", "E3", "A3", "C#4", "E4", "D4", "C#4"]),
        (["D2", "A2", "D3", "F3"], ["D4", "A3", "F3", "A3", "D4", "F4", "G4", "A4"]),
        (["C2", "G2", "C3", "E3"], ["G4", "E4", "C4", "E4", "G4", "E4", "D4", "C4"]),
        (["F2", "C3", "F3", "A3"], ["A4", "F4", "C4", "F4", "A4", "G4", "F4", "E4"]),
        (["Bb1", "F2", "Bb2", "D3"], ["F4", "D4", "Bb3", "D4", "F4", "E4", "D4", "C4"]),
        (["G2", "D3", "G3", "Bb3"], ["G4", "D4", "Bb3", "D4", "G4", "F4", "E4", "D4"]),
        (["A1", "E2", "A2", "C#3"], ["E4", "C#4", "A3", "C#4", "E4", "D4", "C#4", "A3"]),
    ]

    step = 0.36
    t = 0.0
    bi = 0
    while t < DUR - 1.5:
        pad_notes, arp = prog[bi % len(prog)]
        bar_dur = step * len(arp)
        for idx, n in enumerate(pad_notes):
            sl, sr = warm_string_pad(NOTE_FREQ[n], bar_dur + 0.6, amp=0.19 if idx == 0 else 0.11)
            mix_stereo(L, R, t, sl, sr)
        for idx, an in enumerate(arp):
            if t + idx * step >= DUR - 1.2:
                break
            lute = karplus_pluck(NOTE_FREQ[an], 1.15, decay=0.992, brightness=0.62) * 0.21
            mix_stereo(L, R, t + idx * step, lute, pan=-0.35 + (idx / 7.0) * 0.7)
        t += bar_dur
        bi += 1

    save_mastered_mp3(
        L, R,
        out_dir / "bgm_baroque_requiem.mp3",
        "aecho=0.8:0.86:60|125:0.40|0.25",
    )


if __name__ == "__main__":
    out_dir = Path(r"C:\Users\ASUS\.gemini\antigravity\scratch\docu-baroque-3d-vi\assets\audio")
    out_dir.mkdir(parents=True, exist_ok=True)
    build_mystery_strings(out_dir)
    build_investigation(out_dir)
    build_baroque_requiem(out_dir)
    print("All 3 documentary BGM tracks generated successfully!")
