"""
gen_worker.py: runs INSIDE the ACE-Step 1.5 venv on the Modal GPU box.

    python gen_worker.py jobs.json out_dir

jobs.json is a list of {id, caption, lyrics, bpm, keyscale, timesignature,
duration, seeds:[...]}. The models load once, then every job renders
len(seeds) candidates as one batch. Each candidate is written as
<out_dir>/<id>__<seed>.flac, and a results.json lists what was made.
"""
import json
import os
import sys
import time
import shutil

from acestep.handler import AceStepHandler
from acestep.llm_inference import LLMHandler
from acestep.inference import GenerationParams, GenerationConfig, generate_music

import torch

CKPT = os.environ["ACESTEP_CHECKPOINTS_DIR"]
# What the card can carry. A T4 (Colab's free GPU) is 15 GB and pre-Ampere:
# the 2B turbo DiT, the PyTorch LM backend (flash-attn needs Ampere), and
# one take at a time. A 24 GB+ Ampere card gets XL turbo and batches.
_cap = torch.cuda.get_device_capability(0) if torch.cuda.is_available() else (0, 0)
_vram = torch.cuda.get_device_properties(0).total_memory / 2**30 if torch.cuda.is_available() else 0
BIG = _vram >= 22 and _cap[0] >= 8
DIT = os.environ.get("ACE_DIT", "acestep-v15-xl-turbo" if BIG else "acestep-v15-turbo")
LM = os.environ.get("ACE_LM", "acestep-5Hz-lm-1.7B")
BACKEND = os.environ.get("ACE_LM_BACKEND", "vllm" if _cap[0] >= 8 else "pt")
BATCH = int(os.environ.get("ACE_BATCH", "3" if BIG else "1"))
# Half precision overflows to NaN in this model. ACE-Step picks float16 on a
# pre-Ampere card (a T4), so there we ask for bfloat16 instead, which has
# float32's range at float16's size; PyTorch emulates it on a T4 (slower,
# correct). float32 itself does not fit a free Colab's 12 GB of RAM.
DTYPE = os.environ.get("ACE_DTYPE", "auto")
if DTYPE == "auto":
    DTYPE = "bf16" if _cap[0] < 8 else "native"
if DTYPE == "bf16":
    # only the VAE's choice of dtype is patched; the loader still sees a
    # pre-Ampere card and keeps eager attention (softmax upcast to float32)
    import acestep.core.generation.handler.memory_utils as _mu
    _mu.cuda_supports_bfloat16 = lambda *a, **k: True
LM_DTYPE = torch.bfloat16 if DTYPE == "bf16" else None


def main(jobs_path, out_dir):
    jobs = json.load(open(jobs_path))
    os.makedirs(out_dir, exist_ok=True)
    t0 = time.time()
    print(f"GPU cap {_cap} {_vram:.0f} GB -> DiT {DIT}, LM {LM} ({BACKEND}), batch {BATCH}, dtype {DTYPE}", flush=True)
    dit = AceStepHandler()
    msg, ok = dit.initialize_service(project_root=os.environ.get("ACE_ROOT", "/opt/ace"), config_path=DIT,
                                     device="cuda", offload_to_cpu=_vram < 14)
    if not ok:
        raise SystemExit("DiT init failed: " + str(msg))
    if DTYPE in ("bf16", "fp32"):
        want = torch.bfloat16 if DTYPE == "bf16" else torch.float32
        dit.dtype = want
        for name in ("model", "vae", "text_encoder"):
            m = getattr(dit, name, None)
            if m is not None:
                m.to(dtype=want)
        if getattr(dit, "silence_latent", None) is not None:
            dit.silence_latent = dit.silence_latent.to(dtype=want)
        print("DiT, VAE and text encoder cast to", want, flush=True)
    lm = LLMHandler()
    msg, ok = lm.initialize(checkpoint_dir=CKPT, lm_model_path=LM, backend=BACKEND, device="cuda",
                            offload_to_cpu=_vram < 20, dtype=LM_DTYPE)
    if not ok and BACKEND != "pt":
        print("vllm LM init failed, trying pt:", msg, flush=True)
        msg, ok = lm.initialize(checkpoint_dir=CKPT, lm_model_path=LM, backend="pt", device="cuda",
                                offload_to_cpu=_vram < 20, dtype=LM_DTYPE)
        if not ok:
            raise SystemExit("LM init failed: " + str(msg))
    print(f"models ready in {time.time() - t0:.1f}s", flush=True)

    results = []
    nan_runs = 0
    # every track's first take before anybody's second: a run cut short still has the whole score
    rounds = max(len(j["seeds"]) for j in jobs)
    step = BATCH if BATCH > 1 else 1
    for r0 in range(0, rounds, step):
        for job in jobs:
            todo = [int(s) for s in job["seeds"][r0:r0 + step]
                    if not os.path.exists(os.path.join(out_dir, f"{job['id']}__{int(s)}.flac"))]
            if not todo:
                continue
            got = render_one(dit, lm, job, todo, out_dir)
            results += got
            if any("NaN" in str(g.get("error", "")) for g in got):
                nan_runs += 1
                if nan_runs >= 3 and not any("file" in g for g in results):
                    raise SystemExit("every take so far came out NaN on this GPU (" + DTYPE + "): "
                                     "try ACE_DTYPE=fp32 on a bigger machine, or an L4/A100 runtime")
            json.dump(results, open(os.path.join(out_dir, "results.json"), "w"), indent=1)
    json.dump(results, open(os.path.join(out_dir, "results.json"), "w"), indent=1)


def render_one(dit, lm, job, seeds, out_dir):
    results = []
    t1 = time.time()
    params = GenerationParams(
        task_type="text2music",
        caption=job["caption"],
        lyrics=job["lyrics"],
        instrumental=bool(job.get("instrumental", False)),
        vocal_language="unknown",
        bpm=int(job["bpm"]),
        keyscale=job["keyscale"],
        timesignature=str(job.get("timesignature", "4")),
        duration=float(job["duration"]),
        inference_steps=int(job.get("steps", 8)),
        shift=3.0,
        infer_method="ode",
        thinking=True,
        use_cot_caption=False,
        use_cot_metas=False,
        use_cot_language=False,
    )
    config = GenerationConfig(batch_size=len(seeds), use_random_seed=False,
                              seeds=seeds, audio_format="flac")
    tmp = os.path.join(out_dir, "_tmp_" + job["id"])
    res = generate_music(dit, lm, params, config, save_dir=tmp)
    if not res.success:
        print("FAILED", job["id"], res.error, flush=True)
        return [{"id": job["id"], "error": str(res.error)}]
    for i, a in enumerate(res.audios):
        seed = int((a.get("params") or {}).get("seed", seeds[i if i < len(seeds) else 0]))
        dest = os.path.join(out_dir, f"{job['id']}__{seed}.flac")
        shutil.move(a["path"], dest)
        results.append({"id": job["id"], "seed": seed, "file": os.path.basename(dest)})
    shutil.rmtree(tmp, ignore_errors=True)
    print(f"{job['id']}: {len(res.audios)} takes in {time.time() - t1:.1f}s", flush=True)
    return results


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
