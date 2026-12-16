"""Quadros do screencast (tempo variável) -> MP4 a 30 fps, no tempo real da gravação."""
import json, subprocess, sys
from pathlib import Path
root = Path(sys.argv[1]); dest = Path(sys.argv[2])
for name in sys.argv[3:]:
    meta = json.loads((root / f"{name}.json").read_text())
    frames, t0, end = meta["frames"], meta["t0"], meta["end"]
    lines = []
    times = [f["t"] - t0 for f in frames] + [end - t0]
    first = max(0.0, times[0])
    for i, f in enumerate(frames):
        start = 0.0 if i == 0 else times[i]
        dur = max(0.001, times[i + 1] - start)
        lines.append(f"file 'frames/{name}/{f['file']}'\nduration {dur:.4f}")
    lines.append(f"file 'frames/{name}/{frames[-1]['file']}'")
    (root / f"{name}.txt").write_text("\n".join(lines) + "\n")
    out = dest / f"{name}.mp4"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(root / f"{name}.txt"),
                    "-vf", "fps=30,scale=1920:1080:flags=lanczos,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-movflags", "+faststart", str(out)], check=True)
    dur = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(out)], capture_output=True, text=True).stdout.strip()
    print(name, dur, "s", out.stat().st_size // 1024, "KB", "clicks", [round(c, 2) for c in meta["clicks"]], "marks", [(m["label"], round(m["t"], 1)) for m in meta["marks"]])
