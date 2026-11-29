"""
make_colab.py: writes colab.ipynb, a self-contained notebook that renders
the whole score with ACE-Step 1.5 on a Colab GPU (the free T4 is enough).

    python3 make_colab.py        # then upload colab.ipynb to colab.research.google.com

The notebook embeds gen_worker.py, score_lib.py and specs.json as they are
now, so re-run this after changing any of them. Everything it renders is
written to Google Drive (MyDrive/traitors-score) when Drive is mounted,
so a session that disconnects picks up where it stopped. The last cell
zips the analysed takes; unzip that into scripts/music-gen/out and run
pick.py.
"""
import json
import pathlib

HERE = pathlib.Path(__file__).parent
ACE_COMMIT = "ca1e85fe9430179831e6bc6be790c332190a3866"


def md(text):
    return {"cell_type": "markdown", "metadata": {}, "source": text.strip("\n").splitlines(True)}


def code(text):
    return {"cell_type": "code", "metadata": {}, "execution_count": None, "outputs": [],
            "source": text.strip("\n").splitlines(True)}


def writefile(name, body):
    return code(f"%%writefile /content/{name}\n" + body)


cells = [
    md("""
# Traitors: render the film score (ACE-Step 1.5)

1. **Runtime → Change runtime type → T4 GPU** (or L4 / A100 if you have them).
2. **Runtime → Run all.** Allow Google Drive when asked: takes are saved there, so if Colab
   disconnects just *Run all* again and it carries on where it stopped.
3. When the last cell finishes it downloads **`traitors-score-takes.zip`**. Hand that zip back.

`TAKES` (below) is how many candidates each track gets; 2 keeps a T4 run to roughly an hour or two.
"""),
    code("""
TAKES = 2          # candidates per track
ONLY = ""          # e.g. "work-1,debate-2" to render just those ids
USE_DRIVE = True   # keep takes on Google Drive so a disconnect loses nothing
!nvidia-smi --query-gpu=name,memory.total --format=csv
import os
OUT = "/content/out"
if USE_DRIVE:
    try:
        from google.colab import drive
        drive.mount("/content/drive")
        OUT = "/content/drive/MyDrive/traitors-score"
    except Exception as e:
        print("Drive not mounted, using local disk:", e)
os.makedirs(OUT, exist_ok=True)
print("writing to", OUT)
"""),
    code(f"""
%%bash
set -e
if [ ! -d /content/ace/.venv ]; then
  pip -q install uv
  rm -rf /content/ace
  git clone -q https://github.com/ace-step/ACE-Step-1.5.git /content/ace
  cd /content/ace && git checkout -q {ACE_COMMIT}
  uv sync --frozen --python 3.11 -q
fi
pip -q install pyloudnorm soundfile librosa
echo installed
"""),
    writefile("gen_worker.py", (HERE / "gen_worker.py").read_text()),
    writefile("score_lib.py", (HERE / "score_lib.py").read_text()),
    writefile("specs.json", (HERE / "specs.json").read_text()),
    code("""
import json, subprocess, sys
sys.path.insert(0, "/content")
import importlib, score_lib
importlib.reload(score_lib)
data = json.load(open("/content/specs.json"))
tracks = [t for t in data["tracks"] if (t["id"] in ONLY.split(",")) if ONLY] or [t for t in data["tracks"] if not t["id"].startswith("smoke")]
jobs = [score_lib.build_job(t, data["style"], TAKES) for t in tracks]
json.dump(jobs, open("/content/jobs.json", "w"))
print(len(jobs), "tracks x", TAKES, "takes")
# Colab's own inline-plot backend means nothing inside ACE-Step's venv, and
# matplotlib refuses to import with it set: give the worker a plain one
env = dict(os.environ, ACESTEP_CHECKPOINTS_DIR="/content/ckpt", ACE_ROOT="/content/ace",
           HF_HUB_ENABLE_HF_TRANSFER="0", PYTHONUNBUFFERED="1", MPLBACKEND="Agg")
p = subprocess.Popen(["/content/ace/.venv/bin/python", "/content/gen_worker.py", "/content/jobs.json", OUT + "/flac"],
                     cwd="/content/ace", env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
tail = []
for line in p.stdout:
    tail = (tail + [line])[-40:]
    if any(k in line for k in ("takes in", "FAILED", "models ready", "GPU cap")):
        print(line, end="")
code = p.wait()
print("worker exit", code)
if code != 0:
    # show what went wrong instead of carrying on with nothing
    print("".join(tail))
    raise SystemExit("the music worker stopped: the lines above say why")
"""),
    code("""
import glob, pathlib
specs = {t["id"]: t for t in data["tracks"]}
done = 0
for f in sorted(glob.glob(OUT + "/flac/*.flac")):
    stem = pathlib.Path(f).stem
    tid, seed = stem.rsplit("__", 1)
    if tid not in specs:
        continue
    d = pathlib.Path(OUT) / "takes" / tid
    if (d / (stem + ".json")).exists():
        continue
    d.mkdir(parents=True, exist_ok=True)
    meta, m4a = score_lib.analyse(specs[tid], int(seed), open(f, "rb").read())
    (d / (stem + ".m4a")).write_bytes(m4a)
    (d / (stem + ".json")).write_text(json.dumps(meta))
    done += 1
    print(stem, meta["duration"], "s  bpm", meta["bpm"], " hit", meta.get("hitAt"),
          " loop", meta.get("loopStart"), "-", meta.get("loopEnd"))
print("analysed", done, "new takes")
"""),
    code("""
import shutil
from google.colab import files
if not os.path.isdir(OUT + "/takes"):
    raise SystemExit("no songs were made: look at the error two cells up")
zipped = shutil.make_archive("/content/traitors-score-takes", "zip", OUT + "/takes")
print(zipped, round(os.path.getsize(zipped) / 2**20, 1), "MB")
files.download(zipped)
"""),
]

nb = {"cells": cells, "metadata": {"accelerator": "GPU", "colab": {"provenance": [], "gpuType": "T4"},
                                   "kernelspec": {"name": "python3", "display_name": "Python 3"}},
      "nbformat": 4, "nbformat_minor": 0}
(HERE / "colab.ipynb").write_text(json.dumps(nb, indent=1))
print("wrote", HERE / "colab.ipynb")
