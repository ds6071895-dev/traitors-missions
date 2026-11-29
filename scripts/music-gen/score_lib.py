"""
score_lib.py: shared by every way of rendering the score (Modal, Colab).

build_job(spec, style, takes)   one spec -> the job gen_worker.py renders
analyse(spec, seed, flac)       one take -> (meta, m4a bytes): one gain to
                                -14 LUFS (peak <= -1 dBFS, dynamics kept),
                                AAC 128k, beat grid, downbeats, 4 Hz energy,
                                the hit of a build, loop points of a bed
"""
import io
import os
import subprocess
import tempfile
import zlib


def build_job(spec: dict, style: dict, takes: int) -> dict:
    caption = (spec["caption"] + " " + style["suffix"]).strip()
    lyrics = spec.get("lyrics") or "[Instrumental]"
    base = spec.get("seed", zlib.crc32(spec["id"].encode()) % 100000)
    return {"id": spec["id"], "caption": caption[:512], "lyrics": lyrics,
            "instrumental": spec.get("instrumental", True),
            "bpm": spec["bpm"], "keyscale": spec["key"], "timesignature": str(spec.get("beatsPerBar", 4)),
            "duration": spec["duration"], "seeds": [base * 10 + i for i in range(takes)],
            "steps": spec.get("steps", 8)}


def analyse(spec: dict, seed: int, flac: bytes, ffmpeg: str = "ffmpeg") -> tuple:
    """Loudness-match, encode AAC and analyse one take. Returns (meta, m4a bytes)."""
    import numpy as np
    import soundfile as sf
    import pyloudnorm as pyln
    import librosa

    y, sr = sf.read(io.BytesIO(flac), always_2d=True)  # (n, ch)
    y = y.astype(np.float64)

    # Trim digital silence off the head (keeps hits tight) and the tail.
    mono = np.abs(y).max(axis=1)
    nz = np.where(mono > 10 ** (-60 / 20))[0]
    if len(nz):
        y = y[max(0, nz[0] - int(0.01 * sr)): nz[-1] + int(0.05 * sr)]

    # One gain for the whole take, so a build keeps its dynamics: -14 LUFS,
    # but never past -1 dBFS peak. No compressor, no limiter.
    meter = pyln.Meter(sr)
    lufs = meter.integrated_loudness(y)
    gain_db = -14.0 - lufs if np.isfinite(lufs) else 0.0
    peak_db = 20 * np.log10(max(1e-9, np.abs(y).max()))
    gain_db = min(gain_db, -1.0 - peak_db)
    y = y * 10 ** (gain_db / 20)
    # 4 ms fades so nothing clicks at the ends
    f = int(0.004 * sr)
    ramp = np.linspace(0, 1, f)[:, None]
    y[:f] *= ramp
    y[-f:] *= ramp[::-1]
    dur = len(y) / sr

    m = y.mean(axis=1).astype(np.float32)
    hop = 512
    # beats, from the tempo we asked for
    tempo, beats = librosa.beat.beat_track(y=m, sr=sr, hop_length=hop, start_bpm=float(spec["bpm"]),
                                           tightness=200, units="time")
    tempo = float(np.atleast_1d(tempo)[0])
    asked = float(spec["bpm"])
    if not (0.92 < tempo / asked < 1.08):
        # half/quarter-time lock (or a wild guess): track again at the tempo
        # the model was asked for, which it follows closely
        tempo, beats = librosa.beat.beat_track(y=m, sr=sr, hop_length=hop, bpm=asked,
                                               tightness=400, units="time")
        tempo = asked
    beats = [float(b) for b in beats]
    # downbeat phase: of the four beat phases, the one with the most low-end onset
    onset = librosa.onset.onset_strength(y=m, sr=sr, hop_length=hop, fmax=200)
    otimes = librosa.times_like(onset, sr=sr, hop_length=hop)
    bpb = int(spec.get("beatsPerBar", 4))
    phase_score = [0.0] * bpb
    for i, b in enumerate(beats):
        phase_score[i % bpb] += float(np.interp(b, otimes, onset))
    phase = int(np.argmax(phase_score)) if beats else 0
    downbeats = beats[phase::bpb]

    # loudness curve at 4 Hz (short-term, 400 ms windows), in dB
    win = int(0.4 * sr)
    step = int(0.25 * sr)
    curve = []
    for s in range(0, max(1, len(m) - win), step):
        seg = m[s:s + win]
        curve.append(round(float(10 * np.log10(np.mean(seg ** 2) + 1e-10)), 1))
    curve = np.array(curve)

    meta = {"id": spec["id"], "seed": seed, "kind": spec["kind"], "duration": round(dur, 3),
            "bpm": round(tempo, 2), "askedBpm": spec["bpm"], "key": spec["key"],
            "beats": [round(b, 3) for b in beats], "downbeats": [round(b, 3) for b in downbeats],
            "energy": curve.tolist(), "gainDb": round(float(gain_db), 2), "lufsIn": round(float(lufs), 2)}

    def jump_at(lo, hi, before=2.0, after=0.75):
        """Largest rise in loudness between [lo, hi] seconds: (time, dB)."""
        best = (None, -99.0)
        b, a = int(before / 0.25), int(after / 0.25)
        for i in range(max(b, int(lo / 0.25)), min(len(curve) - a, int(hi / 0.25))):
            rise = curve[i:i + a].mean() - curve[i - b:i].mean()
            if rise > best[1]:
                best = (i * 0.25, float(rise))
        return best

    kind = spec["kind"]
    if kind in ("build", "hit"):
        lo, hi = (0.0, min(4.0, dur)) if kind == "hit" else (dur * 0.35, dur - 1.0)
        t, rise = jump_at(lo, hi, before=0.75 if kind == "hit" else 2.0)
        # a sting that opens on its blast has nothing to rise from: the hit is the first sound
        if kind == "hit" and len(curve) > 4 and curve[0] >= curve[:16].max() - 6:
            t, rise = 0.0, float(curve[:4].mean() - curve.min())
        if t is not None:
            # snap to the strongest onset within 300 ms, then to a beat if one is close
            sel = (otimes > t - 0.3) & (otimes < t + 0.5)
            full = librosa.onset.onset_strength(y=m, sr=sr, hop_length=hop)
            if sel.any():
                t = float(otimes[sel][np.argmax(full[sel])])
            near = [b for b in beats if abs(b - t) < 0.08]
            if near:
                t = near[0]
            meta["hitAt"] = round(t, 3)
            meta["hitRise"] = round(rise, 2)
            # how steadily it climbs into the hit: correlation of loudness with time
            pre = curve[: int(t / 0.25)]
            if len(pre) > 8:
                meta["climb"] = round(float(np.corrcoef(np.arange(len(pre)), pre)[0, 1]), 3)
    if kind in ("bed", "credits") and len(downbeats) > 12:
        # loop points: two downbeats a whole number of 4-bar phrases apart
        # whose following bar sounds most alike
        S = np.abs(librosa.stft(m, n_fft=2048, hop_length=hop))
        mel = librosa.power_to_db(librosa.feature.melspectrogram(S=S ** 2, sr=sr, n_mels=48))
        bar = 60.0 / tempo * bpb

        def feat(t):
            i0 = int(t * sr / hop)
            i1 = int((t + bar) * sr / hop)
            return mel[:, i0:i1].mean(axis=1)

        # phrase lines counted on the real downbeats: a song that drifts a little
        # still loops on a whole number of four-bar phrases
        idx = list(range(len(downbeats)))
        starts = [i for i in idx if bar * 2 <= downbeats[i] <= dur * 0.3]
        ends = [j for j in idx if dur * 0.6 <= downbeats[j] <= dur - max(6.0, bar * 2)]
        best = None
        for i in starts:
            s_t = downbeats[i]
            fs = feat(s_t)
            for j in ends:
                if j - i < 16 or (j - i) % 4:
                    continue
                e_t = downbeats[j]
                err = float(np.mean(np.abs(fs - feat(e_t))))
                lv = abs(float(np.interp(s_t, np.arange(len(curve)) * 0.25, curve)) -
                         float(np.interp(e_t, np.arange(len(curve)) * 0.25, curve)))
                score = err + lv * 0.5 - (e_t - s_t) / dur * 2.0
                if best is None or score < best[0]:
                    best = (score, s_t, e_t, err, lv)
        if best:
            meta["loopStart"], meta["loopEnd"] = round(best[1], 3), round(best[2], 3)
            meta["loopErr"], meta["loopLevelDiff"] = round(best[3], 2), round(best[4], 2)

    with tempfile.TemporaryDirectory() as d:
        wav = os.path.join(d, "a.wav")
        sf.write(wav, y.astype(np.float32), sr, subtype="FLOAT")
        out = os.path.join(d, "a.m4a")
        subprocess.run([ffmpeg, "-loglevel", "error", "-y", "-i", wav, "-c:a", "aac", "-b:a", "128k",
                        "-movflags", "+faststart", out], check=True)
        m4a = open(out, "rb").read()
    return meta, m4a
