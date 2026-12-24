"""
Headless automated 30s MP4 renderer (runs locally AND on GitHub Actions CPU runners!).
Renders the 9:16 Isometric Three.js + HUD stage frame-by-frame via Playwright Chromium,
then muxes with the synced 30s ASMR Tech Foley track (`episode_sfx.mp3`) into `out/<slug>.mp4`.

Usage:
  python scripts/render_headless_mp4.py [--slug net-001-core-networking] [--fps 30]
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


def start_static_server(port: int):
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    httpd = socketserver.TCPServer(("127.0.0.1", port), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--slug", default=None)
    parser.add_argument("--fps", type=int, default=30)
    parser.add_argument("--port", type=int, default=8792)
    args = parser.parse_args()

    active_path = EPISODES_DIR / "active.json"
    if args.slug:
        ep = json.loads((EPISODES_DIR / args.slug / "episode.json").read_text(encoding="utf-8"))
        active_path.write_text(json.dumps(ep, indent=2, ensure_ascii=False), encoding="utf-8")
    else:
        ep = json.loads(active_path.read_text(encoding="utf-8"))

    slug = ep["slug"]
    duration = float(ep.get("duration", 30.0))
    audio_path = ROOT / ep["audio"]
    total_frames = int(round(duration * args.fps))

    OUT_DIR.mkdir(exist_ok=True)
    frames_dir = OUT_DIR / f"_frames_{slug}"
    frames_dir.mkdir(exist_ok=True)

    from playwright.sync_api import sync_playwright

    httpd = start_static_server(args.port)
    print(f"Rendering 30s Networking Short '{slug}': {total_frames} frames @ {args.fps}fps...")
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
                stage.screenshot(path=str(frames_dir / f"frame_{f_idx:05d}.jpg"), type="jpeg", quality=93)
                if f_idx % (args.fps * 5) == 0:
                    print(f"  Frame {f_idx}/{total_frames} ({t:.1f}s)")
            browser.close()
    finally:
        httpd.shutdown()

    out_mp4 = OUT_DIR / f"{slug}.mp4"
    subprocess.check_call([
        "ffmpeg", "-y",
        "-framerate", str(args.fps),
        "-i", str(frames_dir / "frame_%05d.jpg"),
        "-i", str(audio_path),
        "-vf", "scale=1080:1920:flags=lanczos",
        "-map", "0:v:0",
        "-map", "1:a:0",
        "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k",
        "-shortest",
        str(out_mp4),
    ])

    for jpg in frames_dir.glob("*.jpg"):
        jpg.unlink(missing_ok=True)
    frames_dir.rmdir()
    print(f"DONE! Final 30s Networking Shorts MP4: {out_mp4}")


if __name__ == "__main__":
    main()
