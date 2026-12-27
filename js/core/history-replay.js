/* ------------------------------------------------------------------
   history-replay.js — "Now. Let me tell you what really happened."

   The end of the show is the truth, or the good bits of it: who the
   Traitors were, and the moments the game turned on. It plays before the
   verdict panel, over the verdict's own music, with Claudia reading the
   open and the close. `Truth.plan` (scenes/truth.js) picks what is in it.

     HistoryReplay.play(history, { names }) -> Promise
         `history` is the outcome's (see Session `historyOut`); it is only
         ever sent once the game is over and every card is face up.
         Resolves when the last card has gone, or at once on a skip.

   Where the machine can show it, the truth is a film instead, shot in the
   castle it happened in, and this file is what is
   written over it: the words low on the screen, the dark between two
   places, and Skip. The cards are what a browser that cannot, or a
   player who has turned the films off, gets.

   It can always be skipped (the button, Esc, or a click on "Skip").
------------------------------------------------------------------ */
const HistoryReplay = (() => {
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* The same edit as the film, without what is only there to be looked
     at. Pure: tested on its own. */
  const cards = (h, o = {}) => (typeof Truth === 'undefined' ? [] : Truth.plan(h, o))
    .filter(s => s.card && s.card.title && s.kind !== 'flight' && s.kind !== 'slates')
    .map(s => Object.assign({ closest: s.kind === 'closest' && s.say && s.say[0] === 'closest' ? s.say[1].name : null }, s.card));

  let root = null, skipped = false, playing = false;
  function el() {
    if (root || typeof document === 'undefined' || !document.body) return root;
    root = document.createElement('div');
    root.id = 'history-replay';
    root.innerHTML = '<div class="hr-card"><div class="hr-kicker"></div><div class="hr-title"></div><div class="hr-lines"></div></div>'
      + '<div class="hr-black"></div><button class="btn ghost hr-skip" type="button" data-kbd="Esc">Skip</button>';
    document.body.appendChild(root);
    root.querySelector('.hr-skip').addEventListener('click', () => { skipped = true; });
    return root;
  }

  const wait = (s) => new Promise(r => setTimeout(r, s * 1000));

  // a card, on screen
  function write(card, c, cls = '') {
    card.className = 'hr-card ' + (c.tone || '') + cls;
    card.querySelector('.hr-kicker').textContent = c.kicker || '';
    card.querySelector('.hr-title').textContent = c.title || '';
    card.querySelector('.hr-lines').innerHTML = (c.lines || []).map(l => '<p>' + esc(l) + '</p>').join('');
    void card.offsetWidth;
    card.className += ' in';
  }

  // the film; false if there was not one
  async function film(r, h, o) {
    if (typeof Truth === 'undefined' || !o.players || !Truth.wanted()) return false;
    const card = r.querySelector('.hr-card'), dark = r.querySelector('.hr-black');
    card.className = 'hr-card';
    r.className = 'on film';
    const ui = {
      skipped: () => skipped,
      card(c) { if (c) write(card, c); else card.className = card.className.replace(/ in\b/, ' gone'); },
      black(v, ms = 300) { dark.style.transitionDuration = ms + 'ms'; dark.style.opacity = v ? '1' : '0'; },
    };
    return Truth.play(h, Object.assign({}, o, { ui }));
  }

  async function play(h, o = {}) {
    const list = cards(h, o);
    const r = el();
    if (!r || list.length < 2) return;
    skipped = false;
    playing = true;
    const onKey = (e) => { if (e.key === 'Escape') skipped = true; };
    if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('keydown', onKey);
    const card = r.querySelector('.hr-card');
    try {
      if (await film(r, h, o) || skipped) return;
      r.querySelector('.hr-black').style.opacity = '0';
      card.className = 'hr-card';
      r.className = 'on';
      // she opens it, over the first of them
      const seed = o.seed || 0;
      if (typeof ClaudiaLines !== 'undefined' && typeof Voice !== 'undefined') {
        const open = ClaudiaLines.line('historyOpen', {}, seed);
        if (open) Promise.resolve(Voice.say(open, { speaker: 'Claudia', public: true })).catch(() => {});
      }
      for (let i = 0; i < list.length && !skipped; i++) {
        const c = list[i];
        const last = i === list.length - 1;
        // each card lands on the music's bar line, like a title
        await new Promise(res => (typeof Titles !== 'undefined' ? Titles.onBeat(res, { fallback: 0.05, within: .6 }) : res()));
        write(card, c);
        if (typeof AudioBus !== 'undefined') AudioBus.play('card-in', { tone: c.tone });
        if (last && typeof ClaudiaLines !== 'undefined' && typeof Voice !== 'undefined') {
          const t = c.closest ? ClaudiaLines.line('closest', { name: c.closest }, seed) : ClaudiaLines.line('closestNone', {}, seed);
          if (t) await Promise.race([Voice.say(t, { speaker: 'Claudia', public: true }), wait(4)]);
        }
        // long enough to read: a beat, and a little more a line
        const hold = 1.5 + 0.5 * (c.lines || []).length;
        for (const t0 = Date.now(); Date.now() - t0 < hold * 1000 && !skipped;) await wait(0.1);
      }
    } finally {
      if (typeof window !== 'undefined' && window.removeEventListener) window.removeEventListener('keydown', onKey);
      r.className = 'off';
      playing = false;
    }
  }

  return { play, cards, get playing() { return playing; } };
})();
