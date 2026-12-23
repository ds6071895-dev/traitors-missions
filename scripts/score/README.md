# The score, as code

Everything in `assets/music` is written here: one small file a piece in `scores/`, played by a sampled orchestra
(`render.cpp`), levelled and encoded, with a manifest of beats, loops and hits for `js/core/music/tracks.js`.

    g++ -O3 -march=native -ffast-math -std=c++17 -pthread render.cpp -o render
    node fetch-samples.js            # about 290 MB, once (not kept in git); needs curl and ffmpeg
    node check.js night-1            # what it sounds like, in numbers
    node publish.js night-1 …        # render + encode into pub/ and meta/ (no ids: everything, links included)
    node seam.js night-1 …           # does the loop join, is the tail cut
    node install.js                  # copy pub/ and meta/ into assets/music and write the manifest (--prune: drop files it does not name)

`install.js` writes the manifest from what is in `meta/`, so publish everything once before installing from a fresh copy.
A new piece also needs its name in a pool in `js/core/music/track-map.js`. How to write one: `SCORES.md`.

- `scores/day night morning table fire vista`  the pieces; `_kit.js` files are helpers some of them share.
- `scores/link/_links.js`  the hundred links between keys, made by rule.
- `record/`  plays a whole `?bots` game in node and records what it sounds like.

Samples: VSCO 2 Community Edition (CC0); FluidR3 GM by Frank Wen via midi-js-soundfonts (CC BY 3.0). The credit has to stay
with the game: it is in the main README.
