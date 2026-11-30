"""
import_songs.py: bring in songs made by hand (Google Flow Music, or anything
else) and install them as the game's score.

    .venv/bin/python import_songs.py ~/flow-music          # a folder of downloads
    .venv/bin/python import_songs.py ~/traitors-songs.zip  # or the AI Studio app's zip

Each file is named after the track it is for, as the prompt sheet says:
"work-1.mp3", "banish-1.wav", … A second try at the same track can be
"work-1 (1).mp3" or "work-1-b.mp3"; the best of them is picked. Any format
ffmpeg reads is fine. Every song goes through the same analysis as a
rendered take (score_lib.analyse: loudness, beats, the hit, the loop), then
pick.py installs the winners into assets/music.
"""
import json
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile

import imageio_ffmpeg

import score_lib

HERE = pathlib.Path(__file__).parent
FF = imageio_ffmpeg.get_ffmpeg_exe()


def track_id(name, ids):
    stem = pathlib.Path(name).stem.lower().strip()
    stem = re.sub(r"\s*\(\d+\)$", "", stem)            # Chrome's "song (1).mp3"
    stem = re.sub(r"[\s_]+", "-", stem)
    if stem in ids:
        return stem
    base = re.sub(r"-(?:[a-z]|\d+|take\d*|v\d+)$", "", stem)   # "work-1-b", "work-1-take2"
    return base if base in ids else None


def to_flac(path):
    with tempfile.TemporaryDirectory() as d:
        out = pathlib.Path(d) / "a.flac"
        subprocess.run([FF, "-loglevel", "error", "-y", "-i", str(path), "-ac", "2", "-ar", "48000", str(out)],
                       check=True)
        return out.read_bytes()


def main():
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    src = pathlib.Path(sys.argv[1]).expanduser()
    if src.suffix.lower() == ".zip":
        # the AI Studio app's "Download all": unpack it next to the takes
        import zipfile
        dest = HERE / "out" / "songs-zip"
        shutil.rmtree(dest, ignore_errors=True)
        with zipfile.ZipFile(src) as z:
            for m in z.infolist():
                name = pathlib.Path(m.filename).name
                if m.is_dir() or not name or name.startswith("."):
                    continue
                dest.mkdir(parents=True, exist_ok=True)
                (dest / name).write_bytes(z.read(m))
        src = dest
    specs = {t["id"]: t for t in json.load(open(HERE / "specs.json"))["tracks"]}
    takes = HERE / "out" / "songs"
    files = [f for f in sorted(src.iterdir()) if f.is_file() and not f.name.startswith(".")]
    seen = {}
    skipped = []
    for f in files:
        tid = track_id(f.name, specs)
        if not tid:
            skipped.append(f.name)
            continue
        n = seen[tid] = seen.get(tid, 0) + 1
        try:
            meta, m4a = score_lib.analyse(specs[tid], n, to_flac(f), ffmpeg=FF)
        except Exception as e:
            print(f"  could not read {f.name}: {e}")
            continue
        d = takes / tid
        d.mkdir(parents=True, exist_ok=True)
        (d / f"{tid}__{n}.m4a").write_bytes(m4a)
        (d / f"{tid}__{n}.json").write_text(json.dumps(meta))
        print(f"  {f.name} -> {tid}: {meta['duration']:.0f} s, {meta['bpm']:.0f} bpm"
              + (f", hit at {meta['hitAt']} s" if meta.get("hitAt") is not None else "")
              + (f", loops {meta['loopStart']}-{meta['loopEnd']}" if meta.get("loopStart") is not None else ""))
    if skipped:
        print("not a track name (skipped):", ", ".join(skipped))
    print(f"{sum(seen.values())} songs for {len(seen)} tracks")
    subprocess.run([sys.executable, str(HERE / "pick.py"), str(takes)], check=True)


if __name__ == "__main__":
    main()
