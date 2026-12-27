'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID, randomBytes, randomInt } = require('node:crypto');
const { WebSocketServer, WebSocket } = require('ws');
const { createGzip } = require('node:zlib');
const { createAIBridge, CLAUDIA_ID, CLAUDIA_LINE_ID } = require('./ai-bridge');

const ROOT = path.resolve(__dirname, '..');
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const CHANNELS = new Set(['lobby', 'go', 'wire', 'sync']);
const LIVE_BUFFER = 16 * 1024;
const VOICE_BUFFER = 16 * 1024;     // a voice socket behind by more than this skips frames
const OPUS_MAX = 512;               // bytes in one 20 ms Opus packet, generously
const MAX_MEMBERS = 12;             // the most the castle seats
const MIN_NIGHT = 5;                // the fewest a full night is written for
const livePost = msg => msg.channel === 'sync';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.woff2': 'font/woff2',
  '.json': 'application/json', '.m4a': 'audio/mp4' };

// One process owns all live rooms. Run one instance (see README for deployment).
function createServer({ reconnectMs = 15000, heartbeatMs = 10000, maxRooms = 1000,
  allowedOrigins = [], root = ROOT, ai: aiOptions = {} } = {}) {
  const rooms = new Map();
  const sessions = new Map();
  let stopping = false;
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      return res.end(JSON.stringify({ ok: true }));
    }
    if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405); return res.end(); }
    let name;
    try { name = decodeURIComponent(url.pathname); } catch { res.writeHead(400); return res.end(); }
    if (name === '/') name = '/index.html';
    // Never serve server code, tests, node_modules, git, or deployment secrets.
    const parts = name.split('/');
    const publicFile = ['/index.html', '/dialogue-editor.html', '/jukebox.html', '/openrouter.html'].includes(name)
      || /^\/(js|css|assets)\//.test(name);
    if (!publicFile || parts.some(p => p.startsWith('.')) || name.includes('\\')) {
      res.writeHead(404); return res.end();
    }
    const file = path.join(root, name);
    fs.stat(file, (err, stat) => {
      if (err || !stat.isFile()) { res.writeHead(404); return res.end(); }
      const etag = `W/"${stat.size.toString(16)}-${stat.mtimeMs.toString(16)}"`;
      const headers = { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
        'Cache-Control': 'no-cache', 'ETag': etag, 'Vary': 'Accept-Encoding',
        'X-Content-Type-Options': 'nosniff' };
      if (req.headers['if-none-match']?.split(/\s*,\s*/).includes(etag)) {
        res.writeHead(304, headers); return res.end();
      }
      const gzip = /\.(html|js|css|svg|json)$/.test(file) && stat.size > 1024
        && (req.headers['accept-encoding'] || '').split(',').some(part => {
          const [encoding, ...params] = part.trim().split(';');
          return encoding === 'gzip' && !params.some(p => /^\s*q=0(?:\.0*)?\s*$/.test(p));
        });
      /* A byte range, for the score: an <audio> element streams its track
         in pieces, and Safari will not play one at all without this. */
      const range = !gzip && /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
      if (range && (range[1] || range[2])) {
        let start = range[1] ? +range[1] : Math.max(0, stat.size - +range[2]);
        let end = range[1] && range[2] ? Math.min(+range[2], stat.size - 1) : stat.size - 1;
        if (!(start <= end) || start >= stat.size) {
          res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` }); return res.end();
        }
        headers['Accept-Ranges'] = 'bytes';
        headers['Content-Range'] = `bytes ${start}-${end}/${stat.size}`;
        headers['Content-Length'] = end - start + 1;
        res.writeHead(206, headers);
        if (req.method === 'HEAD') return res.end();
        return fs.createReadStream(file, { start, end }).on('error', () => res.destroy()).pipe(res);
      }
      if (gzip) headers['Content-Encoding'] = 'gzip';
      else { headers['Content-Length'] = stat.size; headers['Accept-Ranges'] = 'bytes'; }
      res.writeHead(200, headers);
      if (req.method === 'HEAD') return res.end();
      const stream = fs.createReadStream(file).on('error', () => res.destroy());
      if (gzip) stream.pipe(createGzip()).on('error', () => res.destroy()).pipe(res);
      else stream.pipe(res);
    });
  });
  const wss = new WebSocketServer({ noServer: true, maxPayload: 128 * 1024,
    perMessageDeflate: false });

  server.on('upgrade', (req, socket, head) => {
    let valid = false;
    try {
      const url = new URL(req.url, 'http://localhost');
      const origin = req.headers.origin;
      valid = url.pathname === '/rooms' && (!origin || allowedOrigins.includes(origin)
        || new URL(origin).host === req.headers.host);
    } catch { /* malformed request */ }
    if (!valid) { socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n'); return; }
    wss.handleUpgrade(req, socket, head, ws => wss.emit('connection', ws, req));
  });

  const list = room => [...room.members.values()].map(p => ({
    id: p.id, name: p.profile.name, look: p.profile.look, seat: p.seat, host: p.id === room.hostId,
  }));
  const raw = (ws, data) => {
    if (ws && ws.readyState === WebSocket.OPEN) {
      if (ws.bufferedAmount > 1024 * 1024) { ws.terminate(); return; }
      ws.send(data);
    }
  };
  function deliver(member, message) {
    const data = JSON.stringify({ ...message, seq: ++member.outSeq });
    member.queue.push({ seq: member.outSeq, data });
    member.bytes += Buffer.byteLength(data);
    // Never silently drop a vote or role if a client cannot keep up.
    if (member.queue.length > 1024 || member.bytes > 2 * 1024 * 1024) {
      remove(member, 'The connection fell too far behind. Please rejoin.');
      return;
    }
    raw(member.ws, data);
  }
  const roster = room => {
    const players = list(room);
    for (const p of room.members.values()) deliver(p, { type: 'roster', players, hostId: room.hostId });
  };
  function endSocket(p, reason) {
    clearTimeout(p.expiry);
    sessions.delete(p.token);
    const ws = p.ws;
    p.ws = null;
    if (ws) { raw(ws, JSON.stringify({ type: 'error', message: reason })); ws.close(1000); }
    const voice = p.voiceWs;
    p.voiceWs = null;
    if (voice) voice.close(1000);
  }
  function remove(p, reason = 'You left the room.') {
    const room = p.room;
    if (!room.members.has(p.id)) return;
    room.members.delete(p.id);
    endSocket(p, reason);
    if (p.id === room.hostId) {
      rooms.delete(room.code);
      ai.end(room);
      for (const other of room.members.values()) endSocket(other, 'The host left the room.');
      room.members.clear();
    } else { roster(room); negotiate(room); }
  }
  function profile(data) {
    return { name: String(data?.name || 'Player').slice(0, 16),
      look: data?.look && typeof data.look === 'object' && JSON.stringify(data.look).length < 4096
        ? data.look : null };
  }
  /* A night needs five seats filled — people, or the AI contestants
     the host has seated — and no more than twelve. Every person in the
     room has to be in it, so nobody is left in the lobby by mistake. */
  function goValid(room, data) {
    const players = Array.isArray(data?.players) ? data.players : null;
    if (!players) return false;
    if (players.length < MIN_NIGHT || players.length > MAX_MEMBERS) return false;
    const ids = new Set(players.map(x => x && x.id));
    for (const id of room.members.keys()) if (!ids.has(id)) return false;
    for (const x of players) if (!room.members.has(x?.id) && !x?.bot) return false;
    return true;
  }
  const wantOnly = (d) => !!d && typeof d === 'object' && Object.keys(d).length === 1
    && Number.isInteger(d.want) && d.want >= -2 && d.want <= 2;
  function permitted(p, msg) {
    const isHost = p.id === p.room.hostId;
    if (!CHANNELS.has(msg.channel)) return false;
    // the host's seats for everybody; a guest's want for the host alone
    if (msg.channel === 'lobby') return isHost || (msg.to === p.room.hostId && wantOnly(msg.data));
    // a night needs five
    if (msg.channel === 'go') return isHost && goValid(p.room, msg.data);
    if (msg.channel === 'wire') {
      const kind = msg.data?.ev?.type;
      if ((kind === 'role' || kind === 'private') && !p.room.members.has(msg.to)) return false;
      return isHost || (msg.to === p.room.hostId && ['action', 'hello'].includes(msg.data?.type));
    }
    return true;
  }
  /* Who may hear whom, as the host last said. The host is the only
     client that knows the roles, so it is the only one that may say;
     the server only enforces it, which is what makes it true on the
     wire rather than a courtesy the receiving browsers extend.

       open   the living; anybody not in it is out of the game and is
              heard only by others who are out of it
       night  while the castle sleeps, the Traitors in the turret hear
              each other and nobody else hears anybody
       rooms  by day, the people in each room with its doors shut: they
              hear each other, and nobody outside hears them or is
              heard by them */
  function cleanRoutes(r) {
    if (!r || typeof r !== 'object') return null;
    const ids = (v) => (Array.isArray(v) ? v.filter(x => typeof x === 'string').slice(0, 16) : null);
    const rooms = Array.isArray(r.rooms) ? r.rooms.slice(0, 12).map(ids).filter(g => g && g.length) : null;
    return { open: ids(r.open), night: ids(r.night), rooms: rooms && rooms.length ? rooms : null,
      traitors: ids(r.traitors) };
  }
  /* The Traitors' chat: typed, not spoken. A living Traitor's message
     goes to the other living Traitors and to the host — whose browser
     runs the AI Traitors' replies and already knows every role — and to
     nobody else: not a Faithful, not the dead. The host names the
     Traitors in its routes, so a browser cannot talk its way in.
     The host may also post for a seat it runs (an AI or a bot), but only
     for one the routes call a living Traitor. */
  const traitorAlive = (room, id) => !!room.routes?.traitors?.includes(id) && !!room.routes.open?.includes(id);
  const CHAT_MAX = 280, CHAT_BURST = 8, CHAT_WINDOW = 10000;
  function traitorChat(room, sender, id, text) {
    text = String(text == null ? '' : text).replace(/\s+/g, ' ').trim().slice(0, CHAT_MAX);
    if (!text || !traitorAlive(room, id)) return;
    // a stuck key is not a conversation
    const now = Date.now();
    const sent = (sender.chatAt || (sender.chatAt = [])).filter(t => now - t < CHAT_WINDOW);
    if (sent.length >= CHAT_BURST) { sender.chatAt = sent; return; }
    sent.push(now); sender.chatAt = sent;
    const msg = { type: 'tchat', id, text, at: now };
    for (const p of room.members.values()) {
      if (p.id === id) continue;                   // the writer has it already
      if (p.id === room.hostId || traitorAlive(room, p.id)) deliver(p, msg);
    }
  }
  function hears(room, listenerId, speakerId) {
    const r = room.routes;
    if (!r || !r.open || speakerId === CLAUDIA_ID || speakerId === CLAUDIA_LINE_ID) return true;   // the host is heard everywhere
    const speakerIn = r.open.includes(speakerId), listenerIn = r.open.includes(listenerId);
    if (!speakerIn) return !listenerIn;           // the dead talk among the dead
    if (r.night) return r.night.includes(speakerId) && r.night.includes(listenerId);
    if (r.rooms) {
      // behind a shut door: only the others in that room, either way
      const inside = r.rooms.find(g => g.includes(speakerId)) || null;
      if (inside) return inside.includes(listenerId);
      if (r.rooms.some(g => g.includes(listenerId))) return false;
    }
    return true;
  }
  /* Voice has two ways in and out. A browser with a voice socket (see
     `voiceConnection`) gets every frame as
       [36-byte speaker id][codec: 0 PCM, 1 Opus; | 0x80 on a talkspurt's
       first frame][seq, u16 LE][payload]
     on that socket, off its game socket's back. Anybody else — an older
     page, or one whose voice socket is reconnecting — gets PCM the old
     way, [36-byte id][960 bytes], on the game socket. Opus is only spoken
     in a room where every listener can take it; see `negotiate`. */
  const speakerTag = id => Buffer.from(String(id).padEnd(36).slice(0, 36), 'ascii');
  function nextSeq(room, key) {
    const seqs = room.voiceSeq || (room.voiceSeq = new Map());
    const n = ((seqs.get(key) || 0) + 1) & 0xffff;
    seqs.set(key, n);
    return n;
  }
  function voiceFrame(tag, payload, codec, seq, start) {
    const head = Buffer.alloc(39);
    tag.copy(head, 0);
    head[36] = codec | (start ? 0x80 : 0);
    head.writeUInt16LE(seq & 0xffff, 37);
    return Buffer.concat([head, payload]);
  }
  /* One frame to one listener, by whichever way they can hear it. A late
     frame is skipped rather than queued: voice is live, and is never
     replayed on reconnect. */
  function sendVoice(p, packets, limit = LIVE_BUFFER) {
    if (p.voiceWs?.readyState === WebSocket.OPEN) {
      if (p.voiceWs.bufferedAmount < Math.max(limit, VOICE_BUFFER)) p.voiceWs.send(packets.framed(), { binary: true });
      return;
    }
    if (packets.codec !== 0) return;
    if (p.ws?.readyState === WebSocket.OPEN && p.ws.bufferedAmount < limit) p.ws.send(packets.legacy(), { binary: true });
  }
  function packetsFor(speakerId, payload, codec, seq, start) {
    const tag = speakerTag(speakerId);
    let framed = null, legacy = null;
    return { codec,
      framed: () => framed || (framed = voiceFrame(tag, payload, codec, seq, start)),
      legacy: () => legacy || (legacy = Buffer.concat([tag, payload])) };
  }
  function relayAudio(room, speakerId, payload, codec = 0, seq = null, start = false) {
    if (seq === null || seq === undefined) seq = nextSeq(room, speakerId);
    const packets = packetsFor(speakerId, payload, codec, seq, start);
    for (const p of room.members.values()) {
      if (p.id === speakerId || !hears(room, p.id, speakerId)) continue;
      sendVoice(p, packets);
    }
  }
  /* One voice frame to one person, for a line only they are meant to hear. */
  function audioTo(room, memberId, speakerId, pcm, start = false) {
    const p = room.members.get(memberId);
    if (!p) return;
    sendVoice(p, packetsFor(speakerId, pcm, 0, nextSeq(room, speakerId + ':' + memberId), start), LIVE_BUFFER * 4);
  }
  /* The room speaks Opus only while every person in it has a voice socket
     whose browser can decode it; otherwise everybody falls back to PCM,
     which every listener can play. Each voice socket is told, and each
     browser encodes whatever it was last told. */
  function negotiate(room) {
    const members = [...room.members.values()];
    const codec = members.length && members.every(p => p.voiceWs?.readyState === WebSocket.OPEN && p.voiceOpus)
      ? 'opus' : 'pcm';
    if (room.voiceCodec === codec) return;
    room.voiceCodec = codec;
    for (const p of members) if (p.voiceWs) raw(p.voiceWs, JSON.stringify({ type: 'codec', codec: p.voicePCM ? 'pcm' : codec }));
  }
  /* A tagged frame from a voice socket, or an old bare 960-byte PCM frame. */
  function parseFrame(data) {
    if (data.length === 960) return { codec: 0, seq: null, start: false, payload: data };
    if (data.length < 4) return null;
    const codec = data[0] & 0x7f, start = !!(data[0] & 0x80);
    const seq = data.readUInt16LE(1), payload = data.subarray(3);
    if (codec === 0 && payload.length === 960) return { codec, seq, start, payload };
    if (codec === 1 && payload.length <= OPUS_MAX) return { codec, seq, start, payload };
    return null;
  }

  /* The second socket a browser opens: voice only, so a burst of game
     state never queues a voice frame behind it, and a voice burst never
     holds up a vote. It joins nothing; it proves which member it is with
     the session token the game socket was given. */
  function voiceConnection(ws) {
    let member = null;
    let count = 0, bytes = 0, since = Date.now();
    ws.alive = true;
    const admissionTimer = setTimeout(() => ws.close(1008, 'Join required'), 10000);
    ws.on('error', () => {});
    ws.on('pong', () => { ws.alive = true; });
    ws.on('message', (data, binary) => {
      if (Date.now() - since >= 1000) { since = Date.now(); count = bytes = 0; }
      if (++count > 200 || (bytes += data.length) > 256 * 1024) return ws.close(1008, 'Rate limit');
      if (binary) {
        if (!member || member.voiceWs !== ws || !member.room.members.has(member.id)) return;
        const frame = parseFrame(data);
        if (!frame) return;
        relayAudio(member.room, member.id, frame.payload, frame.codec, frame.seq, frame.start);
        ai.heard(member.room, member.id, frame.payload, frame.codec);
        return;
      }
      let msg;
      try { msg = JSON.parse(data.toString()); } catch { return ws.close(1008, 'Invalid voice message'); }
      if (msg?.type === 'ping') return raw(ws, JSON.stringify({ type: 'pong', t: Number.isFinite(msg.t) ? msg.t : undefined }));
      if (msg?.type !== 'voice' || member) return;
      const found = sessions.get(String(msg.token || ''));
      if (!found || !found.room.members.has(found.id)) {
        raw(ws, JSON.stringify({ type: 'error', message: 'Voice could not find your seat.' }));
        return ws.close(1008);
      }
      clearTimeout(admissionTimer);
      member = found;
      const old = member.voiceWs;
      member.voiceWs = ws;
      member.voiceOpus = msg.opus === true;
      if (old && old !== ws) old.close(1000, 'Reconnected');
      raw(ws, JSON.stringify({ type: 'voiced', id: member.id, codec: member.voicePCM ? 'pcm' : member.room.voiceCodec }));
      negotiate(member.room);
    });
    ws.on('close', () => {
      clearTimeout(admissionTimer);
      if (!member || member.voiceWs !== ws) return;
      member.voiceWs = null;
      if (!stopping) negotiate(member.room);
    });
  }
  /* AI ears, minds and voices (AssemblyAI or Deepgram, OpenRouter) behind the host's back, never the guests'. */
  const ai = createAIBridge(Object.assign({
    relayAudio,
    audioTo,
    requestPCM(room, id, on = true) {
      const p = room.members.get(id);
      if (!p || !!p.voicePCM === on) return;
      p.voicePCM = on;
      if (p.voiceWs) raw(p.voiceWs, JSON.stringify({ type: 'codec', codec: on ? 'pcm' : room.voiceCodec }));
    },
    toHost(room, message) {
      const host = room.members.get(room.hostId);
      if (host) deliver(host, message);
    },
    toMember(room, memberId, message) {
      const p = room.members.get(memberId);
      if (p) deliver(p, message);
    },
  }, aiOptions));

  function relay(member, msg) {
    const data = { type: 'post', channel: msg.channel, data: msg.data, from: member.id };
    for (const p of member.room.members.values()) {
      if (p === member || (msg.to && msg.to !== p.id)) continue;
      if (livePost(msg)) {
        if (p.ws?.readyState === WebSocket.OPEN && p.ws.bufferedAmount < LIVE_BUFFER) raw(p.ws, JSON.stringify(data));
      } else deliver(p, data);
    }
  }

  wss.on('connection', (ws, req) => {
    let voice = false;
    try { voice = new URL(req?.url || '/', 'http://localhost').searchParams.get('voice') === '1'; } catch { /* plain */ }
    if (voice) return voiceConnection(ws);
    let member = null;
    let count = 0, bytes = 0, since = Date.now();
    ws.alive = true;
    const admissionTimer = setTimeout(() => ws.close(1008, 'Join required'), 10000);
    ws.on('error', () => {});
    ws.on('pong', () => { ws.alive = true; });
    const fail = message => { raw(ws, JSON.stringify({ type: 'error', message })); ws.close(1008); };
    ws.on('message', (data, binary) => {
      if (Date.now() - since >= 1000) { since = Date.now(); count = bytes = 0; }
      if (++count > 500 || (bytes += data.length) > 2 * 1024 * 1024) return ws.close(1008, 'Rate limit');
      if (member && member.ws !== ws) return; // replaced by an authenticated resume
      if (binary) {
        if (!member || data.length !== 960) return; // 20 ms of 24 kHz, mono PCM16
        relayAudio(member.room, member.id, data, 0);
        ai.heard(member.room, member.id, data, 0);
        return;
      }
      let msg;
      try { msg = JSON.parse(data.toString()); } catch { return fail('Invalid room message.'); }
      if (!msg || typeof msg !== 'object') return fail('Invalid room message.');
      // the client's clock comes back as sent, so it can time the round trip
      if (msg.type === 'ping') return raw(ws, JSON.stringify({ type: 'pong', t: Number.isFinite(msg.t) ? msg.t : undefined }));
      if (!member) {
        if (msg.type !== 'join') return fail('Join a room first.');
        if (msg.token) {
          member = sessions.get(msg.token);
          if (!member) return fail('Your room connection expired. Please rejoin.');
          clearTimeout(member.expiry);
          const old = member.ws;
          member.ws = ws;
          if (old && old !== ws) old.close(1000, 'Reconnected');
        } else {
          let room;
          if (msg.host === true) {
            if (rooms.size >= maxRooms) return fail('The room server is busy. Please try again.');
            let code;
            do { code = Array.from({ length: 4 }, () => LETTERS[randomInt(LETTERS.length)]).join(''); }
            while (rooms.has(code));
            room = { code, members: new Map(), hostId: null, started: false, routes: null, voiceCodec: 'pcm' };
            rooms.set(code, room);
          } else {
            room = rooms.get(msg.code);
            if (!room) return fail('Room not found. Check the four letters.');
            if (room.members.size >= MAX_MEMBERS) return fail('That room is already full.');
            if (room.started) return fail('That game has already started.');
          }
          const occupied = new Set([...room.members.values()].map(p => p.seat));
          let seat = 0;
          while (occupied.has(seat)) seat++;
          member = { id: randomUUID(), token: randomBytes(32).toString('hex'), room, seat,
            profile: profile(msg.profile), ws, queue: [], bytes: 0, outSeq: 0, inSeq: 0, expiry: null,
            voiceWs: null, voiceOpus: false };
          if (msg.host === true) room.hostId = member.id;
          room.members.set(member.id, member);
          sessions.set(member.token, member);
        }
        clearTimeout(admissionTimer);
        raw(ws, JSON.stringify({ type: 'welcome', id: member.id, token: member.token,
          code: member.room.code, hostId: member.room.hostId, players: list(member.room) }));
        for (const item of member.queue) raw(ws, item.data);
        roster(member.room);
        negotiate(member.room);
        return;
      }
      if (msg.type === 'leave') { remove(member); return; }
      if (msg.type === 'ack') {
        if (!Number.isSafeInteger(msg.seq) || msg.seq > member.outSeq) return;
        while (member.queue.length && member.queue[0].seq <= msg.seq) {
          member.bytes -= Buffer.byteLength(member.queue.shift().data);
        }
        return;
      }
      // Live updates have no replay sequence or per-frame acknowledgement.
      // Validate the channel/type here; clients cannot make a vote disposable.
      if (msg.type === 'post' && msg.live === true && livePost(msg)) {
        if (permitted(member, msg)) relay(member, msg);
        return;
      }
      if (!Number.isSafeInteger(msg.seq) || msg.seq < 1) return;
      if (msg.seq <= member.inSeq) return raw(ws, JSON.stringify({ type: 'ack', seq: member.inSeq }));
      if (msg.seq !== member.inSeq + 1) return fail('Room messages arrived out of order. Please rejoin.');
      member.inSeq = msg.seq;
      if (msg.type === 'profile') {
        member.profile = profile(msg.profile);
        roster(member.room);
      } else if (msg.type === 'lobby' && member.id === member.room.hostId) {
        member.room.started = false;
        member.room.routes = null;
      } else if (msg.type === 'routes' && member.id === member.room.hostId) {
        member.room.routes = cleanRoutes(msg.routes);
      } else if (msg.type === 'tchat') {
        /* The host writes for the seats it runs; anybody else only as themselves. */
        const forSeat = typeof msg.id === 'string' && member.id === member.room.hostId
          && msg.id !== member.id && !member.room.members.has(msg.id);
        traitorChat(member.room, member, forSeat ? msg.id : member.id, msg.text);
      } else if (msg.type === 'ai' && member.id === member.room.hostId) {
        ai.handle(member.room, msg);
      } else if (msg.type === 'claudia') {
        // anybody may ask for their own copy of Claudia's line, and only their own
        if (msg.op === 'hush') ai.hushReader(member.room, member.id);
        else ai.speak(member.room, member.id, msg);
      } else if (msg.type === 'post' && permitted(member, msg)) {
        if (msg.channel === 'go') member.room.started = true;
        relay(member, msg);
      }
      raw(ws, JSON.stringify({ type: 'ack', seq: member.inSeq }));
    });
    ws.on('close', () => {
      clearTimeout(admissionTimer);
      if (stopping || !member || member.ws !== ws) return;
      member.ws = null;
      member.expiry = setTimeout(() => remove(member, 'The connection timed out.'), reconnectMs);
    });
  });
  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.alive) { ws.terminate(); continue; }
      ws.alive = false;
      ws.ping();
    }
  }, heartbeatMs);
  heartbeat.unref();
  return { server, rooms, wss, relayAudio, hears, traitorChat, ai, negotiate, async close() {
    stopping = true;
    for (const room of rooms.values()) ai.end(room);
    clearInterval(heartbeat);
    for (const p of sessions.values()) clearTimeout(p.expiry);
    sessions.clear(); rooms.clear();
    for (const ws of wss.clients) ws.terminate();
    await new Promise(resolve => wss.close(resolve));
    await new Promise(resolve => server.close(resolve));
  } };
}

if (require.main === module) {
  const app = createServer({ allowedOrigins: (process.env.ALLOWED_ORIGINS || '').split(',').filter(Boolean) });
  const port = Number(process.env.PORT || 8080);
  app.server.listen(port, process.env.HOST || '0.0.0.0', () => console.log('The Traitors listening on port ' + port));
  const stop = () => app.close().then(() => process.exit(0));
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}
module.exports = { createServer };
