"""
modal_app.py: renders the game's film score with ACE-Step 1.5 on Modal.

    .venv/bin/modal run modal_app.py                       # every spec
    .venv/bin/modal run modal_app.py --only smoke          # one or more ids, comma separated
    .venv/bin/modal run modal_app.py --only work-1 --takes 4

Uses the active Modal profile (~/.modal.toml); no credentials live here.
Each spec renders `takes` candidate seeds on a GPU (SCORE_GPU, default A10G). The candidates then
go to a CPU box that loudness-matches them, encodes AAC, and analyses them
(beat grid, energy curve, hit, loop points). Results land in out/<id>/:
<id>__<seed>.m4a and <id>__<seed>.json. pick.py chooses the takes.
"""
import json
import os
import pathlib
import subprocess
import tempfile

import modal

import score_lib

HERE = pathlib.Path(__file__).parent
ACE_COMMIT = "ca1e85fe9430179831e6bc6be790c332190a3866"

app = modal.App("traitors-score")
models = modal.Volume.from_name("traitors-ace-models", create_if_missing=True)

gpu_image = (
    modal.Image.from_registry("nvidia/cuda:12.8.1-cudnn-devel-ubuntu22.04", add_python="3.11")
    .apt_install("git", "ffmpeg", "libsndfile1", "build-essential", "curl")
    .pip_install("uv")
    .run_commands(
        "git clone https://github.com/ace-step/ACE-Step-1.5.git /opt/ace",
        f"cd /opt/ace && git checkout {ACE_COMMIT}",
        "cd /opt/ace && uv sync --frozen --python 3.11",
    )
    .env({"ACESTEP_CHECKPOINTS_DIR": "/models/checkpoints", "HF_HOME": "/models/hf",
          "ACESTEP_DOWNLOAD_SOURCE": "huggingface"})
    .add_local_file(HERE / "gen_worker.py", "/root/gen_worker.py")
)

cpu_image = (
    modal.Image.debian_slim(python_version="3.12")
    .apt_install("ffmpeg", "libsndfile1")
    .pip_install("numpy", "scipy", "soundfile", "librosa", "pyloudnorm")
    .add_local_python_source("score_lib")
)


@app.function(image=gpu_image, gpu=os.environ.get("SCORE_GPU", "A10G"), volumes={"/models": models}, timeout=3600)
def render(job: dict) -> list:
    """One spec, len(job['seeds']) takes. Returns [(seed, flac bytes)]."""
    with tempfile.TemporaryDirectory() as d:
        jp = os.path.join(d, "jobs.json")
        json.dump([job], open(jp, "w"))
        out = os.path.join(d, "out")
        subprocess.run(["/opt/ace/.venv/bin/python", "/root/gen_worker.py", jp, out],
                       check=True, cwd="/opt/ace")
        models.commit()
        res = json.load(open(os.path.join(out, "results.json")))
        takes = []
        for r in res:
            if "error" in r:
                print("render error", r)
                continue
            takes.append((r["seed"], open(os.path.join(out, r["file"]), "rb").read()))
        return takes


@app.function(image=cpu_image, timeout=900, cpu=2)
def analyse(spec: dict, seed: int, flac: bytes) -> tuple:
    """Loudness-match, encode AAC and analyse one take. Returns (meta, m4a bytes)."""
    import score_lib
    return score_lib.analyse(spec, seed, flac)


@app.local_entrypoint()
def main(only: str = "", takes: int = 3, specs: str = "specs.json"):
    data = json.load(open(HERE / specs))
    chosen = [s for s in data["tracks"] if not only or s["id"] in only.split(",")]
    if not chosen:
        raise SystemExit("no specs match " + only)
    print(f"rendering {len(chosen)} specs x {takes} takes")
    jobs = [score_lib.build_job(s, data["style"], takes) for s in chosen]
    by_id = {s["id"]: s for s in chosen}
    pending = []
    for job, takes_out in zip(jobs, render.map(jobs, return_exceptions=True)):
        if isinstance(takes_out, Exception):
            print("FAILED", job["id"], takes_out)
            continue
        for seed, flac in takes_out:
            pending.append((by_id[job["id"]], seed, flac))
    print(f"analysing {len(pending)} takes")
    for meta, m4a in analyse.starmap(pending):
        d = HERE / "out" / meta["id"]
        d.mkdir(parents=True, exist_ok=True)
        stem = f"{meta['id']}__{meta['seed']}"
        (d / (stem + ".m4a")).write_bytes(m4a)
        (d / (stem + ".json")).write_text(json.dumps(meta))
        print(f"  {stem}: {meta['duration']:.1f}s bpm {meta['bpm']} hit {meta.get('hitAt')} "
              f"loop {meta.get('loopStart')}-{meta.get('loopEnd')}")
