/* ------------------------------------------------------------------
   titles.js — the film's own lettering.

   A film tells you where you are with type slammed onto the picture on
   the downbeat, names its cast over the opening, and rolls its credits
   at the end. This is that, as DOM and CSS over the game:

     Titles.slam('NIGHT FALLS', { kicker: 'Night 2' })
         a title card that lands on the next bar line of the recorded
         score (see `Music.nextBeat`), corrected for the speaker's own
         latency, so the letters hit with the drum. With no score, now.
     Titles.cast(['Ann', 'Bo', …], { kicker: 'Tonight in the castle' })
         the cast, one name a bar, as a lower third
     Titles.credits(container, rows)
         an end-credits roll: each player, what they were and how it
         ended for them

   Everything shown is public: the cast is the room, and the credits
   only roll once the verdict has shown every card face up.
------------------------------------------------------------------ */
const Titles = (() => {
  const doc = () => (typeof document !== 'undefined' ? document : null);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function layer(id) {
    const d = doc();
    if (!d || !d.body) return null;
    let el = d.getElementById(id);
    if (!el) { el = d.createElement('div'); el.id = id; d.body.appendChild(el); }
    return el;
  }

  /* Seconds from now until the music's next bar line (or beat), as the
     ear hears it: the audio clock plus what the speaker is still to
     play. Null when there is no recorded bed to land on, or it is too
     far off to be worth waiting for. */
  function untilBeat(unit = 'bar', within = 1.8) {
    try {
      if (typeof Music === 'undefined' || !Music.nextBeat || typeof AudioBus === 'undefined' || !AudioBus.ctx) return null;
      const t = Music.nextBeat(unit);
      if (t == null) return null;
      const c = AudioBus.ctx;
      const lat = (c.outputLatency || 0) + (c.baseLatency || 0);
      const d = t - c.currentTime + lat;
      return d >= 0 && d <= within ? d : null;
    } catch (e) { return null; }
  }

  // run fn on the beat, or after `fallback` seconds when there is no beat to land on
  function onBeat(fn, o = {}) {
    const d = untilBeat(o.unit || 'bar', o.within);
    setTimeout(fn, Math.round(1000 * (d != null ? d : (o.fallback || 0))));
  }

  /* A title owns the middle of the screen while it is up: a card asked
     for meanwhile waits for it (see `Scenes.Cine.card`), instead of the
     two sitting on top of each other. `busyMs` is how long is left. */
  let slamTok = 0, slamUntil = 0;
  function busyMs() { return Math.max(0, slamUntil - Date.now()); }
  function slam(title, o = {}) {
    const el = layer('title-slam');
    if (!el) return;
    const tok = ++slamTok;
    const holdMs = (o.hold != null ? o.hold : 2.4) * 1000;
    // until it lands we do not know the beat: assume the latest it can be
    slamUntil = Date.now() + 1800 + holdMs + 500;
    onBeat(() => {
      if (tok === slamTok) slamUntil = Date.now() + holdMs + 500;
      if (tok !== slamTok) return;
      el.className = '';
      el.innerHTML = (o.kicker ? `<div class="ts-kicker">${esc(o.kicker)}</div>` : '')
        + `<div class="ts-title">${esc(title)}</div>`
        + (o.sub ? `<div class="ts-sub">${esc(o.sub)}</div>` : '');
      void el.offsetWidth;                    // restart the animation
      el.className = 'on' + (o.tone ? ' ' + o.tone : '');
      if (typeof Input !== 'undefined' && Input.haptic) Input.haptic(25);
      setTimeout(() => { if (tok === slamTok) el.className = 'off'; }, holdMs);
    }, { fallback: o.delay || 0.2 });
  }

  /* The cast over the opening, one name a bar: a lower third that
     changes on the downbeat. An entry can be a list of names, which go
     up together, stacked. Returns a function that stops it early. */
  function cast(names, o = {}) {
    const el = layer('title-cast');
    if (!el || !names || !names.length) return () => {};
    let i = 0, dead = false;
    const bar = () => {
      try {
        const b = typeof Music !== 'undefined' && Music.live && [...Music.live].find(s => s.tracks && s.bed);
        return b ? 4 * 60 / b.bpm : 1.3;
      } catch (e) { return 1.3; }
    };
    const next = () => {
      if (dead) return;
      if (i >= names.length) { el.className = 'off'; return; }
      el.innerHTML = (i === 0 && o.kicker ? `<div class="tc-kicker">${esc(o.kicker)}</div>` : '<div class="tc-kicker">&nbsp;</div>')
        + [].concat(names[i]).map(n => `<div class="tc-name">${esc(n)}</div>`).join('');
      el.className = '';
      void el.offsetWidth;
      el.className = 'on';
      i++;
      // at least a second and a quarter a name, so a fast track does not flicker them past
      let per = bar();
      while (per < 1.25) per *= 2;
      setTimeout(() => onBeat(next, { fallback: 0, within: 0.5 }), Math.round(per * 1000) - 150);
    };
    onBeat(next, { fallback: o.delay || 0.3 });
    return () => { dead = true; el.className = 'off'; };
  }

  /* The end credits, rolled up a column inside `container`. `rows` are
     { name, role: 'traitor'|'faithful', fate } where fate is already
     written for people ("Murdered on night 2"). */
  function credits(container, rows, o = {}) {
    if (!container) return;
    const traitors = rows.filter(r => r.role === 'traitor');
    const faithful = rows.filter(r => r.role !== 'traitor');
    const line = (r) => `<div class="cr-row"><span class="cr-name">${esc(r.name)}</span>`
      + `<span class="cr-fate">${esc(r.fate || '')}</span></div>`;
    container.innerHTML = '<div class="cr-roll">'
      + `<div class="cr-head">${esc(o.title || 'The Cast')}</div>`
      + (faithful.length ? '<div class="cr-group faithful">The Faithful</div>' + faithful.map(line).join('') : '')
      + (traitors.length ? '<div class="cr-group traitor">The Traitors</div>' + traitors.map(line).join('') : '')
      + '<div class="cr-end">THE END</div>'
      + '</div>';
    const roll = container.firstChild;
    // a slow roll, longer for a bigger cast, that ends on THE END and stays there
    if (roll && roll.style) roll.style.animationDuration = Math.round(14 + rows.length * 2.2) + 's';
    container.hidden = false;
  }

  // A time-limited private decision takes precedence over the chapter title.
  function dismiss() {
    slamTok++;
    slamUntil = 0;
    const el = doc() && doc().getElementById('title-slam');
    if (el) el.className = '';
  }

  return { slam, dismiss, cast, credits, untilBeat, onBeat, busyMs };
})();
