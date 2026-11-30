"""
pick.py: choose one take per track and write the game's score.

    python3 pick.py [takes_dir]      # default out/takes (the Colab zip unzipped), else out/

Reads <takes_dir>/<id>/<id>__<seed>.{json,m4a}, scores every take, copies
the best of each id to assets/music/<id>.m4a and writes
assets/music/manifest.json. picks.json ({"id": seed}) overrides the
choice for anything that sounded wrong by ear. No third-party modules.

Scores, higher is better:
  build / hit   the size of the jump into the impact, how steadily it
                climbs there, and a hit placed where the spec put it
  bed / credits a loop found, a seam that matches, a tempo that is the
                one asked for
"""
import json
import os
import pathlib
import shutil
import sys

HERE = pathlib.Path(__file__).parent
ROOT = HERE.parent.parent
DEST = pathlib.Path(os.environ["SCORE_DEST"]) if os.environ.get("SCORE_DEST") else ROOT / "assets" / "music"


def top_at(m):
    """Where a build's climb ends: the last moment before the hit that is
    within 4 dB of the loudest the climb gets (a track that takes a
    breath before its drop tops out before the silence)."""
    hit = m.get("hitAt")
    e = m.get("energy") or []
    if hit is None or not e:
        return None
    i1 = int(hit / 0.25)
    i0 = max(0, i1 - 40)
    pre = e[i0:i1]
    if len(pre) < 3:
        return round(max(0.0, hit - 0.03), 3)
    peak = max(pre)
    t = None
    for i in range(i1 - 1, i0 - 1, -1):
        if e[i] >= peak - 4:
            t = (i + 1) * 0.25 + 0.2   # the window is 400 ms wide, starting at i
            break
    t = min(hit - 0.03, t if t is not None else hit - 0.03)
    # land on a beat if one is within a sixth of a second
    beats = [b for b in m.get("beats", []) if abs(b - t) < 0.17 and b < hit]
    if beats:
        t = max(beats)
    return round(max(0.5, t), 3)


def score(m):
    kind = m["kind"]
    asked = m.get("askedBpm") or m["bpm"]
    tempo_ok = abs(m["bpm"] / asked - 1) < 0.05
    if kind in ("build", "hit"):
        if m.get("hitAt") is None:
            return -99
        s = m.get("hitRise", 0)
        if kind == "build":
            s += 8 * max(0, m.get("climb", 0))
            frac = m["hitAt"] / max(1, m["duration"])
            if frac < 0.45:
                s -= 10 * (0.45 - frac) * 10
        else:
            s -= 2 * m["hitAt"]       # a hit should hit at once
        return round(s + (1 if tempo_ok else 0), 3)
    s = 0.0
    if m.get("loopStart") is not None:
        s += 10 - m.get("loopErr", 10) - 0.5 * m.get("loopLevelDiff", 10)
        s += 4 * (m["loopEnd"] - m["loopStart"]) / max(1, m["duration"])
    if tempo_ok:
        s += 3
    return round(s, 3)


def main():
    takes_dir = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / "out" / "takes"
    if not takes_dir.exists():
        takes_dir = HERE / "out"
    specs = {t["id"]: t for t in json.load(open(HERE / "specs.json"))["tracks"]}
    picks_file = HERE / "picks.json"
    picks = json.load(open(picks_file)) if picks_file.exists() else {}
    DEST.mkdir(parents=True, exist_ok=True)
    tracks = {}
    rows = []
    for tid in specs:
        if tid.startswith("smoke"):
            continue
        cand = []
        for jf in sorted((takes_dir / tid).glob(f"{tid}__*.json")):
            m = json.load(open(jf))
            if (jf.with_suffix(".m4a")).exists():
                cand.append((score(m), m, jf.with_suffix(".m4a")))
        if not cand:
            rows.append((tid, "MISSING", "", ""))
            continue
        cand.sort(key=lambda c: -c[0])
        chosen = cand[0]
        if tid in picks:
            chosen = next((c for c in cand if c[1]["seed"] == int(picks[tid])), chosen)
        sc, m, src = chosen
        shutil.copy(src, DEST / f"{tid}.m4a")
        e = m.get("energy") or []
        entry = {
            "file": f"{tid}.m4a", "kind": m["kind"], "scene": specs[tid].get("scene"),
            "bpm": m["bpm"], "key": m["key"], "duration": m["duration"], "seed": m["seed"],
            "beats": m["beats"], "downbeats": m["downbeats"],
            # 2 Hz is plenty for the jukebox's picture of it
            "energy": [round(max(e[i:i + 2]), 1) for i in range(0, len(e), 2)],
        }
        for k in ("hitAt", "loopStart", "loopEnd"):
            if m.get(k) is not None:
                entry[k] = m[k]
        if m.get("hitAt") is not None and m["kind"] == "build":
            entry["topAt"] = top_at(m)
        tracks[tid] = entry
        rows.append((tid, f"seed {m['seed']}", f"score {sc} of {[c[0] for c in cand]}",
                     f"hit {entry.get('hitAt')} top {entry.get('topAt')} loop {entry.get('loopStart')}-{entry.get('loopEnd')}"))
    json.dump({"version": 1, "tracks": tracks}, open(DEST / "manifest.json", "w"), separators=(",", ":"))
    size = sum(f.stat().st_size for f in DEST.glob("*.m4a"))
    for r in rows:
        print("  ".join(str(x) for x in r))
    print(f"{len(tracks)} tracks, {size / 2**20:.1f} MB -> {DEST}")


if __name__ == "__main__":
    main()
