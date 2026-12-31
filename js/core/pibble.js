/* ------------------------------------------------------------------
   pibble.js — what Mr Pibble sounds like.

   The butler (claudia-gag.js) has never been asked to speak before, and
   it shows: high, quick, all of a tremble, and his voice cracks.

   With a key (the room's, or one in a bot match's link) he is a grand old
   English actor whose recording is played too fast by an unsteady hand:
   `warble`. Without one he is the browser's own voice, sent up and down
   a phrase at a time, with a squeak on the last word: `phrases`.

   Shared by the page and the room server, which reads the same file.
------------------------------------------------------------------ */
const Pibble = (() => {

  const NAME = 'Mr Pibble';
  const ASSEMBLY = 'aai-hoyt';             // older, British, theatrical
  const DEEPGRAM = 'aura-2-draco-en';

  /* How fast the recording is going, `t` seconds into what is heard: the
     pitch goes with it. A quick tremble, a slow seasick swoop, and every
     couple of seconds a crack, like a boy of thirteen. */
  function speed(t) {
    const crack = (t + 0.9) % 2.3;
    return 1.36 * (1 + 0.055 * Math.sin(t * 34.5)) * (1 + 0.09 * Math.sin(t * 4.4 + 0.6))
      * (crack > 2.16 ? 1.32 : 1);
  }

  /* A line on its way through his nose. Give it samples (floats) as they
     come and it gives back his; what is left over waits for the next. */
  function warble(rate = 24000) {
    let held = new Float32Array(0), pos = 0, made = 0;
    return (samples) => {
      const buf = new Float32Array(held.length + samples.length);
      buf.set(held); buf.set(samples, held.length);
      const out = new Float32Array(Math.ceil(buf.length / 1.1) + 2);
      let n = 0;
      while (pos + 1 < buf.length && n < out.length) {
        const i = Math.floor(pos), k = pos - i;
        out[n++] = buf[i] * (1 - k) + buf[i + 1] * k;
        pos += speed(made++ / rate);
      }
      const used = Math.min(buf.length, Math.floor(pos));
      held = buf.slice(used); pos -= used;
      return out.slice(0, n);
    };
  }

  /* For the browser's voice, which can only be told a pitch for each thing
     it says: so he says a lot of small things. */
  const UPS = [1.5, 1.85, 1.35, 1.7];
  function phrases(text) {
    const out = [];
    String(text || '').split(/(?<=[.!?\u2026,:])\s+/).filter(Boolean).forEach((p, i) => {
      const words = p.split(/\s+/), pitch = UPS[i % UPS.length];
      const ends = /[.!?\u2026]$/.test(p), gap = ends ? 170 : 60;
      if (ends && words.length >= 3) {
        out.push({ text: words.slice(0, -1).join(' '), pitch, rate: 1.12, gap: 20 });
        out.push({ text: words[words.length - 1], pitch: 2, rate: 0.82, gap });
      } else out.push({ text: p, pitch: words.length === 1 ? 2 : pitch, rate: 1, gap });
    });
    return out;
  }

  return { NAME, ASSEMBLY, DEEPGRAM, speed, warble, phrases };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Pibble;
