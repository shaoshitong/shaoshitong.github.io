"""Create browser-compatible copies only in Jekyll's output tree."""
import json
import os
from pathlib import Path
from subprocess import check_output, run
from tempfile import NamedTemporaryFile

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "_site"
GUIDE = Path("posts/01-aigc-av-gen-blog-1/assets/videos")


def inspect(path):
    data = json.loads(check_output([
        "ffprobe", "-v", "error", "-show_entries",
        "stream=codec_name,codec_type,width,height,pix_fmt,nb_frames,duration",
        "-of", "json", path,
    ]))
    video = next(s for s in data["streams"] if s["codec_type"] == "video")
    audio = [s["codec_name"] for s in data["streams"] if s["codec_type"] == "audio"]
    return video, audio


def prepare(source):
    target = OUTPUT / source.relative_to(ROOT)
    if not target.is_file() or not target.resolve().is_relative_to(OUTPUT.resolve()):
        raise RuntimeError(f"Missing or invalid Jekyll output: {target}")
    before, audio = inspect(source)
    if before["codec_name"] == "h264" and before["pix_fmt"] == "yuv420p":
        return
    with NamedTemporaryFile(dir=target.parent, suffix=".tmp.mp4", delete=False) as temp:
        pending = Path(temp.name)
    run([
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-nostdin", "-y",
        "-i", source, "-map", "0:v:0", "-map", "0:a?", "-c:v", "libx264",
        "-pix_fmt", "yuv420p", "-preset", "veryfast", "-crf", "18",
        "-c:a", "copy", "-movflags", "+faststart", pending,
    ], check=True)
    after, new_audio = inspect(pending)
    if (after["codec_name"] != "h264" or after["pix_fmt"] != "yuv420p"
            or audio != new_audio or any(before[k] != after[k] for k in ("width", "height", "nb_frames"))
            or abs(float(before["duration"]) - float(after["duration"])) > 0.05):
        raise RuntimeError(f"Conversion mismatch: {source.name} {before} -> {after}")
    pending.chmod(0o644)
    os.replace(pending, target)
    print(f"Video {target.name} {after['width']}x{after['height']} {after['nb_frames']} frames H.264 {new_audio}", flush=True)


if __name__ == "__main__":
    for original in sorted((ROOT / GUIDE).glob("*.mp4")):
        prepare(original)
