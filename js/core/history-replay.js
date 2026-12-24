/* ------------------------------------------------------------------
   history-replay.js — "Now. Let me tell you what really happened."

   The end of the show is the truth, all of it: who the Traitors were,
   whom they chose each night, who carried the poison and who it went
   into, every slate on every day, what the AIs were privately thinking
   while they smiled at you, and who got closest. It plays before the
   verdict panel, a card at a time, over the verdict's own music, with
   Claudia reading the open and the close.

     HistoryReplay.play(history, { names }) -> Promise
         `history` is the outcome's (see Session `historyOut`); it is only
         ever sent once the game is over and every card is face up.
         Resolves when the last card has gone, or at once on a skip.

   Where the machine can show it, the truth is a film instead, shot in the
   castle it happened in (scenes/truth.js), and this file is what is
   written over it: the words low on the screen, the dark between two
   places, and Skip. The cards are what a browser that cannot, or a
   player who has turned the films off, gets.

   It can always be skipped (the button, Esc, or a click on "Skip").
------------------------------------------------------------------ */
const HistoryReplay = (() => {
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* The cards, in the order the game happened: each day's poison, its
     table, what the AIs were thinking by the end of it, and that night's
     choice in the turret. Pure: tested on its own. */
  function cards(h, o = {}) {
    if (!h) return [];
    const you = o.you || null;
    const who = (n) => (n && you && n === you ? 'You' : n || 'somebody');
    const out = [];
    const traitors = (h.traitors || []).map(who);
    out.push(traitors.length
      ? { kicker: 'The Traitors were', title: traitors.join(' & ').toUpperCase(), tone: 'traitor', lines: [] }
      : { kicker: 'The Traitors were', title: 'NOBODY', tone: 'faithful', lines: ['There was never a Traitor in the castle.'] });
    if (h.wise && h.wise.name) {
      out.push({ kicker: 'On the hill', title: 'THE WISE ONE', tone: 'wise',
                 lines: [who(h.wise.name) + (h.wise.by ? ', chosen by ' + who(h.wise.by) : ', chosen by the Traitors') + '.'] });
    }
    const days = new Set();
    for (const k of ['poisonings', 'slates', 'nights', 'thoughts']) for (const x of h[k] || []) days.add(x.day | 0);
    for (const d of [...days].sort((a, b) => a - b)) {
      for (const p of (h.poisonings || []).filter(x => (x.day | 0) === d)) {
        out.push({ kicker: 'Day ' + (d + 1) + ' · in the castle', tone: 'traitor',
          title: p.target ? who(p.by).toUpperCase() + ' → ' + who(p.target).toUpperCase() : who(p.by).toUpperCase(),
          lines: [p.target
            ? who(p.by) + ' slipped the poison to ' + who(p.target) + (p.shield ? '. The shield held.' : '.')
            : who(p.by) + ' carried the poison, and never used it.'] });
      }
      const slates = (h.slates || []).filter(x => (x.day | 0) === d && (x.votes || []).length);
      for (const sl of slates) {
        out.push({ kicker: 'Day ' + (d + 1) + ' · ' + (sl.kind === 'table' ? 'the round table' : 'the fire') + (sl.round ? ' · the revote' : ''),
          title: 'THE SLATES', tone: 'slate', chalk: true,
          lines: sl.votes.map(v => who(v.voter) + ' → ' + who(v.target)) });
      }
      const thoughts = (h.thoughts || []).filter(x => (x.day | 0) === d).slice(0, 4);
      if (thoughts.length) {
        out.push({ kicker: 'Day ' + (d + 1) + ' · what they were really thinking', title: 'IN THEIR HEADS', tone: 'slate',
          lines: thoughts.map(t => who(t.name) + ': “' + t.text + '”') });
      }
      for (const n of (h.nights || []).filter(x => (x.day | 0) === d)) {
        const lines = [];
        if (n.offer && n.offer.name) lines.push('They offered ' + who(n.offer.name) + ' a seat — ' + (n.offer.accepted ? 'and they took it.' : 'and they refused.'));
        if (n.carrier) lines.push((n.alone ? 'Alone, ' : '') + who(n.carrier) + ' would carry the poison next.');
        if (n.split) lines.push('They could not agree. The clock decided.');
        if (!lines.length) continue;
        out.push({ kicker: 'Night ' + (d + 1) + ' · the turret', title: 'THE TRAITORS CHOSE', tone: 'traitor', lines });
      }
    }
    const close = (h.closest || []);
    out.push(close.length
      ? { kicker: 'Closest to the truth', title: close.map(c => who(c.by).toUpperCase()).filter((x, i, a) => a.indexOf(x) === i).join(' & '), tone: 'faithful',
          lines: close.map(c => who(c.by) + ' wrote ' + who(c.traitor) + ' on day ' + ((c.day | 0) + 1) + '.'), closest: close[0].by }
      : { kicker: 'Closest to the truth', title: 'NOBODY', tone: 'bad', lines: traitors.length ? ['Not one Faithful ever wrote a Traitor’s name.'] : [] });
    return out;
  }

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
    card.className = 'hr-card ' + (c.tone || '') + (c.chalk ? ' chalk' : '') + cls;
    card.querySelector('.hr-kicker').textContent = c.kicker || '';
    card.querySelector('.hr-title').textContent = c.title || '';
    // a slate that found a Traitor is lit
    card.querySelector('.hr-lines').innerHTML = (c.lines || []).map((l, i) => (typeof l === 'string' ? '<p>' + esc(l) + '</p>'
      : '<p class="' + (l.hit ? 'hit' : 'miss') + '" style="--i:' + i + '">' + esc(l.text) + '</p>')).join('');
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
      // she opens it
      const seed = o.seed || 0;
      if (typeof ClaudiaLines !== 'undefined' && typeof Voice !== 'undefined') {
        const open = ClaudiaLines.line('historyOpen', {}, seed);
        if (open) await Promise.race([Voice.say(open, { speaker: 'Claudia', public: true }), wait(6)]);
      }
      for (let i = 0; i < list.length && !skipped; i++) {
        const c = list[i];
        const last = i === list.length - 1;
        // each card lands on the music's bar line, like a title
        await new Promise(res => (typeof Titles !== 'undefined' ? Titles.onBeat(res, { fallback: 0.05, within: 1.2 }) : res()));
        write(card, c);
        if (typeof AudioBus !== 'undefined') AudioBus.play('card-in', { tone: c.tone });
        if (last && typeof ClaudiaLines !== 'undefined' && typeof Voice !== 'undefined') {
          const t = c.closest ? ClaudiaLines.line('closest', { name: c.closest }, seed) : ClaudiaLines.line('closestNone', {}, seed);
          if (t) await Promise.race([Voice.say(t, { speaker: 'Claudia', public: true }), wait(6)]);
        }
        // long enough to read: a beat, and a little more a line
        const hold = Math.min(7, 2.6 + 0.55 * (c.lines || []).length);
        for (let k = 0; k < hold * 10 && !skipped; k++) await wait(0.1);
      }
    } finally {
      if (typeof window !== 'undefined' && window.removeEventListener) window.removeEventListener('keydown', onKey);
      r.className = 'off';
      playing = false;
    }
  }

  return { play, cards, get playing() { return playing; } };
})();
