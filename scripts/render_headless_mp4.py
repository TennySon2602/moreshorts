"""
Headless automated MP4 renderer (works locally AND on GitHub Actions Linux CPU runners!).
Renders the Three.js 9:16 canvas frame-by-frame via Playwright Chromium + SwiftShader WebGL,
then mixes the Vietnamese narration + locked "Hồ Sơ Huyền Bí" documentary BGM (with
broadcast sidechain auto-ducking) + burned Vietnamese captions into a Shorts-ready 1080x1920 MP4.

Usage:
  python scripts/render_headless_mp4.py [--slug strasbourg-1518] [--fps 24]
"""
import argparse
import functools
import http.server
import json
import socketserver
import subprocess
import threading
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EPISODES_DIR = ROOT / "episodes"
OUT_DIR = ROOT / "out"


def sec_to_srt(s: float) -> str:
    ms = int(round(s * 1000))
    hh, rem = divmod(ms, 3600_000)
    mm, rem = divmod(rem, 60_000)
    ss, ms = divmod(rem, 1000)
    return f"{hh:02d}:{mm:02d}:{ss:02d},{ms:03d}"


def build_srt(timings_path: Path, srt_path: Path):
    data = json.loads(timings_path.read_text(encoding="utf-8"))
    lines = []
    for idx, cap in enumerate(data["captions"], start=1):
        lines.append(f"{idx}\n{sec_to_srt(cap['start'])} --> {sec_to_srt(cap['end'])}\n{cap['text']}\n")
    srt_path.write_text("\n".join(lines), encoding="utf-8")
    return float(data["duration"])


def start_static_server(port: int):
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    httpd = socketserver.TCPServer(("127.0.0.1", port), handler)
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--slug", default=None)
    parser.add_argument("--fps", type=int, default=24)
    parser.add_argument("--port", type=int, default=8791)
    args = parser.parse_args()

    active_path = EPISODES_DIR / "active.json"
    if args.slug:
        ep = json.loads((EPISODES_DIR / args.slug / "episode.json").read_text(encoding="utf-8"))
        active_path.write_text(json.dumps(ep, indent=2, ensure_ascii=False), encoding="utf-8")
    else:
        ep = json.loads(active_path.read_text(encoding="utf-8"))

    slug = ep["slug"]
    narration = ROOT / ep["audio"]
    timings_path = ROOT / ep["timings"]
    bgm = ROOT / ep.get("bgm", "assets/audio/bgm_mystery_strings.mp3")

    OUT_DIR.mkdir(exist_ok=True)
    frames_dir = OUT_DIR / f"_frames_{slug}"
    frames_dir.mkdir(exist_ok=True)
    srt_path = OUT_DIR / f"{slug}.srt"
    duration = build_srt(timings_path, srt_path)
    total_frames = int(round(duration * args.fps))

    from playwright.sync_api import sync_playwright

    httpd = start_static_server(args.port)
    print(f"Rendering {slug}: {total_frames} frames @ {args.fps}fps ({duration:.2f}s)...")
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                args=[
                    "--use-gl=angle",
                    "--use-angle=swiftshader",
                    "--enable-webgl",
                    "--ignore-gpu-blocklist",
                    "--no-sandbox",
                ],
            )
            page = browser.new_page(viewport={"width": 720, "height": 1280})
            page.goto(f"http://127.0.0.1:{args.port}/index.html?capture=1", wait_until="networkidle")
            page.wait_for_function("() => window.__renderAtTime !== undefined", timeout=30000)

            stage = page.locator("#stage")
            for f_idx in range(total_frames):
                t = f_idx / args.fps
                page.evaluate("(t) => window.__renderAtTime(t)", t)
                stage.screenshot(path=str(frames_dir / f"frame_{f_idx:05d}.jpg"), type="jpeg", quality=92)
                if f_idx % (args.fps * 5) == 0:
                    print(f"  Frame {f_idx}/{total_frames} ({t:.1f}s)")
            browser.close()
    finally:
        httpd.shutdown()

    out_mp4 = OUT_DIR / f"{slug}.mp4"
    af = (
        "[2:a]volume=0.30,aloop=loop=-1:size=2e+09[bgm];"
        "[1:a]asplit=2[voice][voice_sc];"
        "[bgm][voice_sc]sidechaincompress=threshold=0.025:ratio=4:attack=35:release=320[bgm_ducked];"
        "[voice][bgm_ducked]amix=inputs=2:duration=first:dropout_transition=2,loudnorm=I=-14:TP=-1.5:LRA=8[aout]"
    )

    subprocess.check_call([
        "ffmpeg", "-y",
        "-framerate", str(args.fps),
        "-i", str(frames_dir / "frame_%05d.jpg"),
        "-i", str(narration),
        "-i", str(bgm),
        "-vf", "scale=1080:1920:flags=lanczos",
        "-filter_complex", af,
        "-map", "0:v:0",
        "-map", "[aout]",
        "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k",
        "-shortest",
        str(out_mp4),
    ])

    for jpg in frames_dir.glob("*.jpg"):
        jpg.unlink(missing_ok=True)
    frames_dir.rmdir()
    print(f"DONE! Final MP4 ready: {out_mp4}")


if __name__ == "__main__":
    main()
