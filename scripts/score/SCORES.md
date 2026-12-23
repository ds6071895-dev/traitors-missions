# Writing for the castle orchestra

A score is one file, `scores/<family>/<id>.js`, exporting `{ id, kind, key, bpm, bars, loop, title, write(p) }`.
See `scores/_example.js`, and `scores/night/night-1.js` (the piece everything else was measured against: a
music box over pulsing celli, a cello tune, a climb, a huge climax, a release).

    node check.js <id>          loudness by section, range, wrong chords, clicks, notes outside an instrument
    node check.js <id> stems    also how loud every instrument is, section by section (use this to balance)

Renders queue behind a lock (memory is short); one takes 1-4 s. You cannot hear it: the numbers are your ears, use them.

## Kinds
- `bed`   loops under a scene. 64-100 s long. `loop:[a,b]` in bars (whole 4-bar phrases; b is the last bar line; music at
          a must follow music at b-1 naturally, same tempo). Bars before `a` are an opening heard once. Finish on a turnaround.
- `build` a crescendo of 8-14 s into `hit: <bar>`; it climbs without a gap right up to the hit (the game may hold on its last
          two bars, looping them, so those two should be steady at full tension), then the hit, then 5-8 s of ringing. bars = where it all ends.
- `hit`   an impact on `hit: 0` (use `lead: 0.05`) and 6-14 s of what it means, dying to nothing.
- `vista` 20-26 s of film cue: arrives at once, says one thing beautifully, and may be left at any bar line after 8 s.

## Keys
The tonic must be C, D, E, G or A (minor for almost everything: 'Cm','Dm','Em','Gm','Am'; major only for victories, true peace or irony).
The game bridges between those keys. Harmony inside a piece is free, and should be adventurous.

## The band (`p.note(inst, seconds, length, pitch, loudness|[from,to], opts)`)
strings: vln vla vc cb (long) · vlnsp vlasp vcsp cbsp (short) · vlntr (tremolo) · vlnpz vlapz vcpz cbpz (pizzicato) · solovln · fiddle
brass: hn tbn tuba tpt, short: hnst tbnst tptst · winds: fl ob cl bn ehorn shaku panfl pipes(bagpipe)
voices: choir (aah) ooh · keys: piano celesta mbox organ hpsi dulc _harp _glock marimba xylo bells (tubular)
drums: _bd(m~50-66) taiko(m 36-48) _timp _roll _tumba _snare _snroll _tamb _tri _claves _logL _logH _anvil _brake _ratchet
metal: _crash _crashm _cym _gong _bow _scrape _belltree _bdrub · _swellL/M/S (use p.swell) · _sub (falling boom) subs (sine bass)
opts: atk rel lp(low-pass Hz, for soft/dark) pan send(hall) k(gain) tight

## Helpers (times in bars)
`p.harmony(bar,[['Gm',2],['Eb/G',2],...])` first: chords 'm 7 m7 maj7 mM7 sus4 sus2 7sus4 dim dim7 m7b5 7b9 add9 madd9 6 m6 aug 5', slash basses.
`p.pad(inst,bar,bars,g,{lo,hi,n})` · `p.bass(bar,bars,g,{lo,inst,sub})` · `p.ost(inst,bar,bars,'0121 3121',g,{div:2|3|4|6,lo,accent})` (digits count
chord tones up from `lo`) · `p.drum(inst,bar,bars,'X..x ..x.',g,{div:4,m,spread})` · `p.tune(bar,'G4:3 A4:1',[[inst,octave,loud,opts]],g)` (pitch:beats)
`p.boom(t,g,{m,sub})` `p.crash(t,g)` `p.swell(t,g,'L'|'M'|'S')` (peaks AT t) `p.roll(a,b,m,[g0,g1])` with t = `p.at(bar,beat)` · `p.q` a beat, `p.barLen` · `meter:3` allowed
`THEMES.castle` (the castle's big tune) `THEMES.traitors` (the music box) `THEMES.plot`, and `tr(THEMES.castle, -5)` to move them. Quote them sometimes, varied and disguised, where the story asks.

## What good means
- Every piece needs its own idea: tempo, metre, lead colour, rhythm, harmony. If two of yours could be swapped without anyone noticing, one is wrong.
- Real tunes. Real counterpoint. Bass lines that go somewhere. Harmonies with a surprise in them. Orchestration that changes every 4-8 bars.
- Film shape: start small, grow, arrive, let go. A bed's quiet phrases should be about 6-10 dB under its loud ones.
- People TALK over beds marked (talk): keep 300 Hz-3 kHz thin there: pulse, bass, pads, high glints; tunes low and sparse; little drumming.
- Balance guide in dB (stems): the lead -20..-24, pads -26..-32, pulse -22..-27, drums -20..-26 in big sections, bass+subs about -24.
  low% about 10-35. Before levelling, a bed's loudest section around -15..-12 dB, peak before ceiling under ~1.3.
- Humans play: vary velocities, leave rests, let phrases breathe. No wall of sound from bar 1.
