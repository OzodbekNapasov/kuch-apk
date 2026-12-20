#!/usr/bin/env python3
"""
Faol dasturdagi (src/data/program.ts) barcha mashqlar uchun demo videolarni
src/data/videos.ts dagi havolalardan yuklab, ixcham (480p, ovozsiz, H.264, faststart)
public/videos/<id>.mp4 fayllariga siqadi va src/data/videoManifest.json ni yangilaydi.

Ishga tushirish: npm run videos
Talab: pip install yt-dlp imageio-ffmpeg
"""
import concurrent.futures
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import imageio_ffmpeg
import yt_dlp

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ROOT = Path.cwd()
VIDEOS_DIR = ROOT / "public" / "videos"
SOURCES_FILE = ROOT / "scripts" / "video-sources.json"
MANIFEST_FILE = ROOT / "src" / "data" / "videoManifest.json"
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()

MAX_CLIP_SEC = 14


def read_active_ids() -> list[str]:
    prog = (ROOT / "src" / "data" / "program.ts").read_text(encoding="utf-8")
    pairs = re.findall(r'(?:reps|secs)\("([^"]+)"|exerciseId:\s*"([^"]+)"', prog)
    return sorted({a or b for a, b in pairs})


def read_video_map() -> dict[str, str]:
    src = (ROOT / "src" / "data" / "videos.ts").read_text(encoding="utf-8")
    return dict(re.findall(r'["\']?([a-z0-9-]+)["\']?:\s*\{\s*id:\s*"([^"]+)"', src))


def process_one(ex_id: str, yt_id: str, prev_sources: dict[str, str]) -> tuple[str, bool, str]:
    out_file = VIDEOS_DIR / f"{ex_id}.mp4"
    prev_id = prev_sources.get(ex_id)
    if (prev_id is None or prev_id == yt_id) and out_file.exists() and out_file.stat().st_size > 20_000:
        return (ex_id, True, f"skip ({out_file.stat().st_size // 1024} KB)")

    with tempfile.TemporaryDirectory(prefix=f"kuch-{ex_id}-") as tmp:
        tmp_path = Path(tmp)
        dl_tpl = str(tmp_path / "src.%(ext)s")
        ydl_opts = {
            "quiet": True,
            "no_warnings": True,
            "noprogress": True,
            "format": "bestvideo[height<=720][ext=mp4]/best[height<=720][ext=mp4]/bestvideo[height<=720]/best[height<=720]/best",
            "outtmpl": dl_tpl,
            "noplaylist": True,
            "retries": 3,
        }
        try:
            with yt_dlp.YoutubeDL(ydl_opts) as ydl:
                info = ydl.extract_info(f"https://www.youtube.com/watch?v={yt_id}", download=True)
            duration = float(info.get("duration") or 0)
            files = [p for p in tmp_path.iterdir() if p.is_file() and not p.name.endswith(".part")]
            if not files:
                return (ex_id, False, "fayl yuklanmadi")
            src_file = files[0]

            # Uzunroq darsliklarda kirish/chiqishni tashlab, mashqning eng toza qismini olamiz
            if duration > MAX_CLIP_SEC + 4:
                start = max(2.0, min(duration * 0.22, duration - MAX_CLIP_SEC - 1.0))
                clip_len = MAX_CLIP_SEC
            elif duration > MAX_CLIP_SEC:
                start = 1.0
                clip_len = MAX_CLIP_SEC
            else:
                start = 0.0
                clip_len = max(duration, 1.0)

            enc_file = tmp_path / f"{ex_id}.mp4"
            cmd = [
                FFMPEG,
                "-y",
                "-hide_banner",
                "-loglevel",
                "error",
                "-ss",
                f"{start:.2f}",
                "-i",
                str(src_file),
                "-t",
                f"{clip_len:.2f}",
                "-an",
                "-vf",
                "scale=-2:480",
                "-r",
                "24",
                "-c:v",
                "libx264",
                "-profile:v",
                "main",
                "-level",
                "3.1",
                "-pix_fmt",
                "yuv420p",
                "-crf",
                "27",
                "-preset",
                "fast",
                "-movflags",
                "+faststart",
                str(enc_file),
            ]
            res = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
            if res.returncode != 0 or not enc_file.exists():
                return (ex_id, False, f"ffmpeg: {res.stderr.strip()[:120]}")

            VIDEOS_DIR.mkdir(parents=True, exist_ok=True)
            shutil.copy2(enc_file, out_file)
            kb = out_file.stat().st_size // 1024
            return (ex_id, True, f"{kb} KB ({clip_len:.0f}s)")
        except Exception as e:
            return (ex_id, False, str(e)[:120])


def main() -> None:
    active_ids = read_active_ids()
    video_map = read_video_map()
    prev_sources = json.loads(SOURCES_FILE.read_text(encoding="utf-8")) if SOURCES_FILE.exists() else {}
    VIDEOS_DIR.mkdir(parents=True, exist_ok=True)

    # Ro'yxatda yo'q eski videolarni tozalaymiz
    active_set = set(active_ids)
    for existing in VIDEOS_DIR.glob("*.mp4"):
        if existing.stem not in active_set:
            existing.unlink(missing_ok=True)
            print(f"- {existing.stem} (ro'yxatda yo'q)")

    tasks = [(ex_id, video_map[ex_id]) for ex_id in active_ids if ex_id in video_map]
    print(f"Yuklanmoqda: {len(tasks)} ta mashq videosi (480p, ovozsiz MP4)...")

    new_sources: dict[str, str] = {}
    manifest: dict[str, str] = {}
    failed: list[tuple[str, str]] = []

    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        futs = {pool.submit(process_one, ex_id, yt_id, prev_sources): (ex_id, yt_id) for ex_id, yt_id in tasks}
        for fut in concurrent.futures.as_completed(futs):
            ex_id, yt_id = futs[fut]
            _, ok, msg = fut.result()
            if ok:
                new_sources[ex_id] = yt_id
                manifest[ex_id] = f"/videos/{ex_id}.mp4"
                print(f"[OK]  {ex_id:30} <- {yt_id}  [{msg}]", flush=True)
            else:
                failed.append((ex_id, msg))
                print(f"[ERR] {ex_id:30} <- {yt_id}  [{msg}]", flush=True)

    # Tartibli JSON yozish
    SOURCES_FILE.write_text(json.dumps(dict(sorted(new_sources.items())), indent=2) + "\n", encoding="utf-8")
    MANIFEST_FILE.write_text(json.dumps(dict(sorted(manifest.items())), indent=2) + "\n", encoding="utf-8")

    total_bytes = sum((VIDEOS_DIR / f"{k}.mp4").stat().st_size for k in manifest if (VIDEOS_DIR / f"{k}.mp4").exists())
    print(f"\nTayyor: {len(manifest)}/{len(tasks)} ta video ({total_bytes / 1024 / 1024:.1f} MB).")
    if failed:
        print(f"Xatolar ({len(failed)}):", failed)
        raise SystemExit(1)


if __name__ == "__main__":
    main()
