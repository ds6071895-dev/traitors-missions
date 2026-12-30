/* ------------------------------------------------------------------
   roomui.js — the three overlays that only exist because there are
   other people in the room.

   None of them is a screen. They sit over whatever is showing, the
   same way the subtitle does, because they need to be readable while a
   vote panel is up.

   - The floor bar: who may speak, how long is left, and whether your
     microphone is actually open. At the fire that is one name and
     thirty seconds; at the round table it is all three of you at once
     for as long as the discussion lasts. The clock is drawn from the
     host's `endsAt`, never counted locally, so all three people see
     the same number.
   - The board: how many jobs everybody managed today. It never
     accuses anyone. It is the evidence a Faithful argues from and the
     thing a Traitor has to explain.
   - The microphone button.
   - Who is talking: the names of whoever you can hear right now.
------------------------------------------------------------------ */
const RoomUI = (() => {

  const el = (id) => document.getElementById(id);
  let floorEnds = 0, floorWho = null, floorTotal = 30, floorOpen = false, tick = null;

  const esc = (s) => String(s === undefined || s === null ? '' : s)
    .replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------------- the floor ---------------- */

  /* Enter presses whichever "done" the bar is showing — "I've said
     enough" on your turn, "Done talking" at the open table. Not while
     typing, and not when a focused button would take the Enter itself. */
  let doneKeyWired = false;
  function wireDoneKey() {
    if (doneKeyWired || typeof window === 'undefined' || !window.addEventListener) return;
    doneKeyWired = true;
    window.addEventListener('keydown', (ev) => {
      if ((ev.code !== 'Enter' && ev.code !== 'NumpadEnter') || ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      const done = el('floor-done');
      if (!done || done.hidden || done.disabled || !done.onclick) return;
      const a = document.activeElement;
      if (a && a !== document.body && /INPUT|TEXTAREA|SELECT|BUTTON|A/.test(a.tagName || '')) return;
      if (a && a.isContentEditable) return;
      ev.preventDefault();
      done.onclick();
    });
  }
  const setDoneKey = (done, on) => {
    if (!done.setAttribute) return;
    if (on) done.setAttribute('data-kbd', 'Enter'); else done.removeAttribute('data-kbd');
  };

  function showFloor(e) {
    wireDoneKey();
    const bar = el('floor-bar');
    if (!bar) return;
    if (!e || e.done || (!e.playerId && !e.all)) { hideFloor(); return; }
    if (e.all) { showOpenFloor(e, bar); return; }

    floorOpen = false;
    floorWho = e.playerId;
    floorEnds = e.endsAt || 0;
    floorTotal = e.seconds || 30;
    const p = Session.playerById(e.playerId);
    const mine = p && p.local;

    bar.classList.add('on');
    bar.classList.remove('open');
    bar.classList.toggle('mine', !!mine);
    el('floor-who').textContent = mine ? 'YOU ARE SPEAKING'
                                       : ((p ? p.name : 'Somebody') + ' is speaking');

    /* The only thing you can press during your own thirty seconds is
       "stop". There is nothing to choose here — the thing you are
       doing with the time is talking. */
    const done = el('floor-done');
    if (done) {
      done.hidden = !mine;
      done.disabled = false;
      done.textContent = "I've said enough";
      setDoneKey(done, !!mine);
      done.onclick = mine ? () => {
        AudioBus.play('ui-click');
        Net.send({ type: 'yieldFloor', playerId: e.playerId });
      } : null;
    }

    /* The microphone follows the floor, and it is enforced where it is
       sent rather than where it is heard. */
    VoiceChat.setFloor(e.playerId);
    paintTick();
    if (!tick) tick = setInterval(paintTick, 120);
  }

  /* The round table. Nobody holds this floor, so the bar is not about
     whose turn it is — it is the clock on the discussion and a button
     that says you are done with it. Every microphone stays open the
     whole time, including while somebody else is mid-sentence. */
  function showOpenFloor(e, bar) {
    floorOpen = true;
    floorWho = null;
    floorEnds = e.endsAt || 0;
    floorTotal = e.seconds || 150;

    const me = Session.state ? Session.state.players.find(p => p.local) : null;
    const alive = Session.alive ? Session.alive() : [];
    const ready = e.ready || [];
    const mineReady = !!(me && ready.indexOf(me.id) >= 0);

    bar.classList.add('on', 'open');
    bar.classList.remove('mine');
    el('floor-who').textContent = e.label || (ready.length
      ? 'The table · ' + ready.length + ' of ' + alive.length + ' done'
      : 'The table is open');

    const done = el('floor-done');
    if (done) {
      done.hidden = !!(e.hideDone || !(me && me.alive));
      done.disabled = mineReady;
      done.textContent = mineReady ? 'Waiting…' : 'Done talking';
      setDoneKey(done, !mineReady);
      done.onclick = mineReady ? null : () => {
        AudioBus.play('ui-click');
        Net.send({ type: 'yieldFloor', playerId: me ? me.id : null });
      };
    }

    VoiceChat.openFloor();
    paintTick();
    if (!tick) tick = setInterval(paintTick, 120);
  }

  function hideFloor() {
    const bar = el('floor-bar');
    floorWho = null; floorEnds = 0; floorOpen = false; floorTotal = 30;
    if (tick) { clearInterval(tick); tick = null; }
    const done = el('floor-done');
    if (done) { done.hidden = true; done.disabled = false; done.onclick = null; }
    if (bar) bar.classList.remove('on', 'mine', 'open');
    VoiceChat.openFloor();
  }

  const mmss = (s) => Math.floor(s / 60) + ':'
    + (s % 60 < 10 ? '0' : '') + Math.floor(s % 60);

  function paintTick() {
    if (!floorEnds) return;
    const left = Math.max(0, (floorEnds - Date.now()) / 1000);
    el('floor-clock').textContent = mmss(left);
    const fill = el('floor-fill');
    if (fill) fill.style.transform = 'scaleX(' + U.clamp(left / floorTotal, 0, 1) + ')';
    const mic = el('floor-mic');
    if (mic) {
      const live = VoiceChat.available && !VoiceChat.gagged;
      mic.textContent = !VoiceChat.available ? 'no mic'
                      : (live ? 'mic live' : 'mic off');
      mic.className = 'fb-mic' + (live ? ' live' : '');
    }
  }

  // Rebuild the selector only when the roster changes. Repeated snapshots
  // must not close a native phone picker or move keyboard focus.
  function tableCall(s, now) {
    const wrap = el('table-call'), news = el('call-news');
    if (!wrap) return;
    const f = s && s.finale;
    const me = s && s.players.find(p => p.local && p.alive);
    const calls = f?.challenges || [];
    const left = Math.max(0, (f?.challengeUntil || 0) - now);
    const last = left && calls[calls.length - 1];
    const from = last && Session.playerById(last.playerId);
    const to = last && Session.playerById(last.targetId);
    const line = from && to ? from.name + ' calls out ' + to.name + '. '
      + (to.local ? 'How do you respond?' : to.name + ', how do you respond?') : '';
    if (news.textContent !== line) news.textContent = line;
    wrap.hidden = !me;
    const select = el('call-target'), send = el('call-submit');
    if (!me) {
      select.value = '';
      select.onchange = send.onclick = null;
      return;
    }
    const others = s.players.filter(p => p.alive && p !== me);
    const key = JSON.stringify(others.map(p => [p.id, p.name]));
    if (select.dataset.roster !== key) {
      select.dataset.roster = key;
      select.replaceChildren(new Option('Choose a player', ''), ...others.map(p => new Option(p.name, p.id)));
    }
    const used = calls.some(c => c.playerId === me.id);
    select.hidden = used;
    const label = used ? 'Call Out used' : left ? 'Call Out · ' + Math.ceil(left / 1000) + 's' : 'Call Out';
    if (send.textContent !== label) send.textContent = label;
    send.disabled = used || !!left || !select.value || now >= s.floor.endsAt;
    select.onchange = () => tableCall(Session.state, Date.now());
    send.onclick = () => {
      send.disabled = true;
      Net.send({ type: 'challenge', playerId: me.id, targetId: select.value });
    };
  }

  function slateCount(rows, changed, progress) {
    const wrap = el('slate-count');
    if (!wrap) return;
    wrap.hidden = !rows;
    wrap.replaceChildren();
    if (!rows) return;
    wrap.scrollLeft = 0;
    const label = document.createElement('strong');
    label.textContent = progress;
    wrap.appendChild(label);
    for (const [id, n] of rows) {
      const row = document.createElement('span'), score = document.createElement('b');
      const name = document.createElement('i');
      name.textContent = Session.playerById(id)?.name || 'Unknown';
      name.title = name.textContent;
      row.appendChild(name);
      score.textContent = ' ' + n;
      if (id === changed) row.className = 'scored';
      row.appendChild(score);
      wrap.appendChild(row);
    }
  }

  /* ---------------- the board ---------------- */

  /* One renderer, two homes: the overlay at the round table and a
     block inside the results panel. They are the same numbers and
     should never drift into being two different tables. */
  function boardHTML(board) {
    if (!board) return '';
    const rows = board.rows || board.players || [];
    if (!rows.length) return '';
    const cols = board.columns || [];
    const head = '<div class="bd-row bd-head"><span class="bd-name"></span>'
      + cols.map(c => '<span>' + esc(c) + '</span>').join('') + '</div>';
    const body = rows.map(r => {
      /* A night knows who everybody is; with no session, "you" falls
         back to the peer id — which is the same id either way, because
         a player id *is* a peer id. */
      const p = typeof Session !== 'undefined' ? Session.playerById(r.playerId) : null;
      const mine = typeof Party !== 'undefined' ? Party.selfId() : null;
      const you = p ? !!p.local : (!!mine && r.playerId === mine);
      const out = p && !p.alive;
      return '<div class="bd-row' + (you ? ' you' : '') + (out ? ' out' : '') + '">'
        + '<span class="bd-name">' + esc(you ? 'You' : (r.name || '—')) + '</span>'
        + (r.cells || []).map(c => '<span>' + esc(c) + '</span>').join('')
        + '</div>';
    }).join('');
    return head + body;
  }

  const boardCols = (board) => ((board && board.columns) || []).length;

  /* It starts folded: a small tab on the side that says what it is.
     Click it, or press B, and it opens; the table is for faces, not
     for reading. */
  let boardWired = false;
  function showBoard(board) {
    const wrap = el('board');
    if (!wrap) return;
    const html = boardHTML(board);
    if (!html) { hideBoard(); return; }
    el('board-title').textContent = (board && board.title) || 'The day';
    el('board-grid').style.setProperty('--bd-cols', String(boardCols(board)));
    el('board-grid').innerHTML = html;
    wrap.classList.add('on');
    wrap.classList.remove('open');
    if (!boardWired) {
      boardWired = true;
      wrap.addEventListener('click', () => { AudioBus.play('ui-click'); wrap.classList.toggle('open'); });
      window.addEventListener('keydown', (e) => {
        if (e.code === 'KeyB' && wrap.classList.contains('on') && !/INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) {
          wrap.classList.toggle('open');
        }
      });
    }
  }

  /* The day's jobs, as the table argues about them: who managed how
     many. A Traitor who spent the day following somebody round the
     house has a short line here, and has to explain it. */
  function choreBoard() {
    const s = typeof Session !== 'undefined' ? Session.state : null;
    if (!s || !s.chores) return null;
    const done = s.chores.done || {};
    const rows = Session.alive().map(p => ({ playerId: p.id, name: p.name, n: done[p.id] || 0 }))
      .sort((a, b) => b.n - a.n || a.name.localeCompare(b.name))
      .map(r => ({ playerId: r.playerId, name: r.name, cells: [String(r.n)] }));
    return { title: 'Jobs done today · pot ' + U.money(s.pot || 0), columns: ['Jobs'], rows };
  }

  function hideBoard() {
    const wrap = el('board');
    if (wrap) wrap.classList.remove('on');
  }

  /* ---------------- who is talking ----------------
     The nametag over a head lights up while that person is talking,
     but the voice is often somebody you cannot see: behind you at the
     table, in the next room, round the turret stair. So the names of
     whoever you can hear right now sit at the top of the screen too,
     loudest first, each with the dot in their colour. */

  let talkKey = '', talkAt = 0;
  function paintTalk() {
    const chip = el('talk-chip');
    if (!chip || typeof VoiceChat === 'undefined' || !VoiceChat.talkers) return;
    const s = typeof Session !== 'undefined' ? Session.state : null;
    const who = s ? VoiceChat.talkers()
      .map(id => s.players.find(p => p.id === id && !p.local))
      .filter(Boolean).slice(0, 3) : [];
    /* Two voices at once at the table: say whose turn it is, so the
       one who is being turned down (see VoiceChat's courtesy) knows to
       hold on — including you. */
    const me = s && s.players.find(p => p.local);
    const holder = VoiceChat.holder;
    const clash = !!holder && who.length + (me && VoiceChat.voiced(me.id) ? 1 : 0) > 1;
    const key = who.map(p => p.id).join(',')
      + (clash ? '|' + holder : '');
    if (key === talkKey) return;
    talkKey = key;
    chip.classList.toggle('on', who.length > 0);
    if (!who.length) return;              // fade out on the last names
    chip.innerHTML = who.map(p => {
      const look = p.look && typeof Look !== 'undefined' ? Look.resolve(p.look) : null;
      const accent = (look && look.accent) || '#f2c14e';
      const cls = !clash ? '' : p.id === holder ? ' hold' : ' over';
      return '<span class="tc-who' + cls + '" style="--tc:' + esc(accent) + '"><i></i>' + esc(p.name)
        + (cls === ' hold' ? '<em>has the room</em>' : '')
        + '<b class="tc-bars"><b></b><b></b><b></b></b></span>';
    }).join('');
  }

  /* ---------------- the microphone button ----------------
     Always there once there is somebody to talk to, on every screen —
     a mute you have to leave the game to reach
     is a mute nobody uses in the moment they need it. */

  let feedbackTimer = null;
  function micFeedback(m) {
    const box = el('mic-feedback');
    if (!box) return;
    clearTimeout(feedbackTimer);
    const label = m && ({
      recognized: 'You · ' + m.text,
      missed: 'Speech unclear. Please repeat.',
      unavailable: 'Speech recognition unavailable',
      reconnecting: 'Reconnecting speech recognition…',
      restored: 'Speech recognition connected',
    })[m.status];
    box.hidden = !label;
    box.textContent = label || '';
    if (!label) return;
    box.classList.toggle('warning', m.status !== 'recognized' && m.status !== 'restored');
    feedbackTimer = setTimeout(() => micFeedback(null), 4000);
  }

  function paintMic() {
    const b = el('mic-btn');
    if (!b) return;
    const inParty = typeof Party !== 'undefined' && Party.connected;
    b.hidden = !inParty;
    if (!inParty) { micFeedback(null); return; }
    const off = !VoiceChat.available || VoiceChat.gagged;
    b.classList.toggle('muted', off);
    b.title = !VoiceChat.available ? 'No microphone'
            : (VoiceChat.muted ? 'Unmute microphone (V)' : 'Mute microphone (V)');
  }

  async function toggleMic() {
    if (typeof Party === 'undefined' || !Party.connected) return;
    if (!VoiceChat.available) await VoiceChat.start();
    else VoiceChat.toggleMuted();
    paintMic();
  }

  function init() {
    const b = el('mic-btn');
    if (b) b.onclick = toggleMic;
    VoiceChat.on('state', paintMic);
    Party.on('speech', micFeedback);
    VoiceChat.on('level', () => {
      if (b && !b.hidden) b.classList.toggle('picking-up', VoiceChat.voiced(Party.selfId()));
    });
    /* One place polls the key and the pad button, rather than every
       scene growing its own copy of this. */
    Engine.addUpdater(() => {
      if (Input.pressed('mic')) toggleMic();
      const now = Date.now();
      if (now - talkAt > 100) { talkAt = now; paintTalk(); }
    });
    paintMic();
  }

  function hideAll() {
    hideFloor(); hideBoard(); tableCall(null, 0); slateCount(null);
  }

  // the Traitors' chat is its own panel now (traitor-chat.js)
  const toggleTraitorChat = () => { if (typeof TraitorChat !== 'undefined') TraitorChat.toggle(); };

  return { init, toggleMic, toggleTraitorChat, paintMic, paintTalk,
           showFloor, hideFloor, showBoard, hideBoard, choreBoard,
           hideAll, tableCall, slateCount, paintTick, boardHTML, boardCols,
           get floorWho() { return floorWho; },
           get floorOpen() { return floorOpen; } };
})();
