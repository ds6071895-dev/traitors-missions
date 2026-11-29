"""
hf_space.py: one ACE-Step 1.5 render on the official Hugging Face Space
(ACE-Step/Ace-Step-v1.5, ZeroGPU), through gradio_client.

The token comes from the HF_TOKEN environment variable and is never
written anywhere. Returns the paths of the rendered FLACs, which gradio
leaves in its own temp folder; the caller copies them.
"""
import os

from gradio_client import Client

SPACE = os.environ.get("SCORE_SPACE", "ACE-Step/Ace-Step-v1.5")
_client = None


def client():
    global _client
    if _client is None:
        _client = Client(SPACE, token=os.environ["HF_TOKEN"], verbose=False)
    return _client


def render(job, model="acestep-v15-turbo"):
    """job: the dict modal_app.build_job makes. Returns ([paths], status)."""
    seeds = ",".join(str(s) for s in job["seeds"])
    r = client().predict(
        selected_model=model, generation_mode="custom", simple_query_input="",
        simple_vocal_language="unknown",
        param_4=job["caption"], param_5=job["lyrics"] if not job.get("instrumental") else "[Instrumental]\n\n" + job["lyrics"],
        param_6=int(job["bpm"]), param_7=job["keyscale"], param_8=str(job.get("timesignature", "4")),
        param_9="unknown", param_10=int(job.get("steps", 8)), param_11=7.0,
        param_12=False, param_13=seeds, param_14=None, param_15=int(job["duration"]),
        param_16=len(job["seeds"]), param_17=None, param_18="", param_19=0.0, param_20=-1,
        param_21="Fill the audio semantic mask based on the given conditions:",
        param_22=1.0, param_23="text2music", param_24=False, param_25=0.0, param_26=1.0,
        param_27=3.0, param_28="ode", param_29="", param_30="flac",
        param_31=0.85, param_32=True, param_33=2.0, param_34=0, param_35=0.9,
        param_36="NO USER INPUT",
        # use_cot_metas / caption / language off: keep our bpm, key and caption
        param_37=False, param_38=False, param_39=False,
        param_41=False, param_42=True, param_43=False, param_44=False, param_45=0.5, param_46=8,
        param_47=None, param_48=[], param_49=False,
        api_name="/generation_wrapper",
    )
    paths = []
    for x in r[:8]:
        p = x if isinstance(x, str) else (x.get("value") or x.get("path")) if isinstance(x, dict) else None
        if p and os.path.exists(p):
            paths.append(p)
    return paths, r[10] if len(r) > 10 else ""
