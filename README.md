# The Traitors

A low-poly, bright browser game of **The Traitors for five to twelve people**, with voice
chat, played in a browser with no account and no install. Three ways in:

- **PLAY** opens the lobby: **CREATE ROOM**, read out the four letters, and that is the
  whole sign-up. Five seats are needed to start and the castle seats twelve; empty chairs
  can be filled with **AI contestants you can actually talk to**, and Claudia herself can
  be a **live AI host** (see *AI players and AI Claudia* below — an AssemblyAI key and an
  OpenRouter sign-in, no card needed for either).
- **DRESSING ROOM** is where you decide who you are. Start from one of eight characters and
  change anything about them. Saved on your own machine. You can also get to it from inside
  a room (**Change character**, or your own chair) and change your name there, right up to
  the start; everybody in the room sees it as you do it.
- **EXPLORE THE CASTLE** walks you round the house the game happens in: the entrance
  hall, the great hall, the round table chamber, the turret and the bedrooms, and the two
  wings either side — the library, chapel, kitchen and scullery to the west; the long
  gallery, billiard and drawing rooms, the laird's study, the gun room and the
  conservatory to the east. Every door in the wings opens and shuts.

**Multiplayer uses a Node.js WebSocket server for rooms, game messages, and voice.** Room
codes are four letters, and the host's browser runs the game's rules.

## How a game goes

| Beat | What happens |
| --- | --- |
| **The welcome** | On the hill in the Highland sun. Claudia welcomes you and tells each of you, privately, what you are. One Traitor at five or six, two from seven to nine, three from ten to twelve, and Traitors know each other. Then the band turns and Claudia has one more thing: **the Traitors choose a Wise One**. They get ten seconds and a list of Faithfuls; everybody else watches the clock. A rise, a hit, and the Wise One is told, and so are the Traitors. Nobody else is. Then up to the house. |
| **The day in the castle** | Three minutes loose in the house (the host can shorten it in the lobby, down to 30 seconds). Everybody has a list of **jobs** — little puzzles at glowing stations round the castle, each worth £500 to the pot. Some lists have a **sealed letter** to hand to somebody: walk up to them and hold `E`. **One Traitor carries the poison**: walk up to a Faithful and hold `F` for a couple of seconds. It looks *exactly* like handing over a letter, and anybody looking sees it. Any **door** can be shut with `E`: a room with every door shut is private, and nobody outside sees in or hears a word — though anybody can open it again, and whoever sees you shut it remembers. A bell rings thirty seconds before the end (a third of the way out on a short day). **The shield:** whoever has done the most jobs when the day ends (a tie goes to whoever got there first) cannot be killed by the poison that night, and that night only. The HUD shows who is leading all day, so the carrier can see it too. |
| **The night** | Everybody to their room, and the door locks. Claudia names the shield holder. The poison takes, unless it went into them. The Traitors meet in the turret — with more than one of them, they choose who carries tomorrow (most votes, with three); having lost one of their own, they may offer a Faithful a seat (who may refuse at no cost). The poisoned find a letter under their door. |
| **Breakfast** | One at a time, or in pairs at a big table, through the great hall's door, the camera on it, the table turning to look. The empty chair is the news, and then everybody goes through to the round table. If the poison went into the shield holder, nobody is missing, and Claudia says who it was meant for. The round table then opens on that near miss. |
| **The round table** | Straight from breakfast, with the body fresh and yesterday's hand-overs in everybody's notebook. If the carrier never used the poison, Claudia exposes them on the spot — that is the day's banishment, and there is no vote. Otherwise: an open discussion, with how many jobs everybody did on the board, until Claudia calls it; then everybody writes a name, the slates are turned one at a time, a tie is voted again, and tied twice Claudia draws. **Once a game, the Wise One may overrule**: their vote panel has an *Overrule the table* switch. The Wise One's slate turns last and decides who goes. The banished get the floor for their final words before the reveal. |
| **The Last Boat** | Games that start with eight or more, once, on day two between breakfast and the round table (the host can turn it off in the lobby). Claudia takes everybody down to the loch at dusk. The rowing boats take two each and **there are not enough seats**. Walk up to somebody and hold `E` to offer your hand; when you both have, you share a boat. Until the boats leave, either of you can climb out (`F`) or take somebody else's hand, and whoever you were with is back on the shore. For the last twenty seconds the coracle is untied: one seat, first there. Anybody may instead take that day's money from the chest, out of the pot, and leave the game. Whoever is on the shore when the ropes come off is out, and says what they were. Everybody else rows: twenty seconds alone with your partner, and no other boat can hear. The round table is still that night. |
| **Again, or the fire** | After the table, the day repeats until four or fewer are left. Then the **Fire of Truth**: everybody speaks in turn, then **End** or **Banish Again** — ending must be unanimous; one Banish and somebody else goes, down to the final two. Then every pouch is opened. |

The poison is the only way anybody dies; the table, the fire and the Last Boat only send people home. The murdered and the banished stay to watch;
the living cannot hear them.

### The vote

The lights dim over the final fifteen seconds. As each slate turns, the tally
updates. The shield counts twice on a heavy-slate day. Sealed ballots skip the live count. A tie starts a fresh count
for the revote.

The banishment camera follows public accusers, defenders and voters. Spoken accusations
and defences are available when the AI director hears them in the open discussion. Private chats
and alliances stay out of the edit. The last shot is the empty chair.

### What you have to go on

- **Your notebook** (`N`). Every few seconds the house writes down who you were with and
  where, and every hand-over you could see — *"2:14, you saw Fergus hand something to
  Isla in the Great Hall."* — and who you saw shut a door, and when you were behind one.
  It is yours: nobody else is told what you saw.
- **The board.** How many jobs everybody finished. A Traitor who spent the day following
  somebody round the house has a short line, and has to explain it.
- **Your ears.** Voices carry the way they would in a stone house: loud beside you, a
  murmur through a doorway, almost nothing from the far end of the castle. Behind a shut
  door, nothing at all, either way: the server only sends a voice in a shut room to the
  others in it.
- **The minimap** shows the rooms, the doors (red when shut), your jobs and the people
  in the room with you.

### The jobs

Twenty kinds of puzzle, each a few seconds, none of them failable for good: crack a
portrait safe from a combination glimpsed on the back of the frame; rewire the
chandelier; light the candelabra in the order scratched into the wax; pour a dram to the
line; ring the bells' tune back; sort the post by its seal; find the clan tartan; tune the
harp until its string sits on the ghost; shoo the bats; pick a lock; work the bellows;
brew the laird's tonic; turn up the matching place cards; straighten the portraits; spot
the forgery; rack the claret by its year; catch the pantry mouse; turn the cistern pipes
until the water runs; balance the scales; rub a bedroom window clean. Each panel stamps
its goal as it opens, says how in one line, and shows how far along you are in pips. Every list sends you to five different places,
at least one of them somewhere quiet — the turret, the chapel, the study, your own room —
because a job that takes you somewhere quiet is a job that might get you killed.

### Controls

| | |
| --- | --- |
| Walk and look | **WASD** to move, **mouse** to look (click to capture it, **Tab** to free it); on a phone, the stick and a drag |
| A job | walk into its gold ring, press **E**; **Esc** walks away from the puzzle |
| A letter | face the person, hold **E** |
| The poison | face a Faithful, hold **F** — carrier only |
| Notebook | **N** |
| Your microphone | **V**, or the button in the corner |
| Voting | a panel of buttons; mouse, thumb and keyboard all drive it |

## AI players and AI Claudia

In the lobby:

1. Paste an **AssemblyAI** key — it hears the people and gives every AI (and Claudia) a
   voice. New accounts get $50 of credit with no card.
2. **Sign in to OpenRouter** (or paste an OpenRouter key) — every AI contestant thinks
   with its own model there.
3. Pick the **model**: paid ones (Claude Haiku 5.5 is the default) cost a few pence a
   night; free ones cost nothing but have strict limits — see below. Nemotron 3.5 Super is
   the recommended free one: it played and voted best in live tests.
4. Fill the empty chairs and optionally enable **AI Claudia**.

A Deepgram key still works for the ears and voices instead of AssemblyAI. The server can
also read `ASSEMBLYAI_API_KEY`, `OPENROUTER_API_KEY` and `DEEPGRAM_API_KEY`.

**Free OpenRouter models** share one allowance per OpenRouter account: 20 requests a
minute and **50 a day** — 1,000 a day once the account has ever bought $10 of credit. A
game uses roughly 200–400 requests, so on 50 a day the AIs fall silent in the first round
table. The lobby shows what is left today, warns when it runs out, and can fall back to a
cheap paid model if you allow it.

- **Talking to contestants.** Ask “Isla, did you see Morag?” and Isla answers.
  Follow up with “Where?” or “What about Fergus?” and she keeps the conversation
  for 45 seconds after her last reply, while she can still hear you. Address
  someone else or ask the room (“Has anyone seen Fergus?”) to switch.
  The microphone lights up when it detects your voice. A private caption shows
  what was recognised or warns you when recognition fails. During the day,
  only contestants **within earshot** can reply.
- **Taking turns.** When you finish a sentence that names nobody, a small fast
  *judge* model on OpenRouter reads the last few lines and decides which AI in earshot
  would naturally answer — or nobody, when you were talking to another person or it
  needs no reply. It decides with several AIs about, with one AI alone with you, and in
  the middle of a conversation with one; it is asked the moment the sentence ends, so its
  answer (about half a second) is usually in by the time the short pause is over. A
  sentence that names somebody is theirs to answer, and an order ("follow me") is the
  order's; if the judge cannot say, the rules decide. A direct
  question gets one answer. A remark to the room can get a second voice. Only one AI
  voice has the room at a time. Speaking again cuts off side conversations. If a direct
  reply stalls, the game retries it once.
- **Playing the game.** AI players do their jobs, deliver letters, vote and
  meet in the turret. A Traitor carrying poison looks for a moment alone with
  a target. The game validates their decisions using the same rules as yours.
- **Votes are their own.** At the round table and the Fire of Truth, each AI's own
  mind decides — its banish vote, and end or banish at the fire — with its whole
  private briefing behind it. The ballot gives it the evidence to weigh (what the record
  holds against people, its allies' plans, its partner) rather than an answer; at the
  fire it is told how many Traitors there can be, who has gone and as what, who is left,
  its own suspicions, and what its side needs. The vote is a tool call it must make, and
  its first field is a line of reasoning written before the name, so it thinks and votes
  in a second or two. Only if it does not answer in 16 seconds does the game's own tally
  vote for it.
- **Company by day.** Say *"Morag, follow me"* (or just *"come with me"* to whoever is
  nearest) and the AI decides for itself: if it agrees it says so and walks behind you,
  through doors and into the room, clear of the doorway so you can shut the door on the
  two of you. *"You can go"* sends it back to its jobs. AIs come to you too: one may ask
  for **a word in private** — a Faithful with a suspicion to share, a Traitor with a seed
  to plant — and on a yes it leads you to a room with one door and shuts it. A Faithful
  will not go off alone with somebody it suspects, and if somebody it suspects reaches for
  it or shuts it in, or it comes to suspect them mid-conversation, it makes for the
  busiest room in the house — and remembers.
- **Alliances.** Say *"Isla, want to team up?"* and the AI decides from its read of you: a
  Faithful turns down somebody it suspects or who betrayed it before, a Traitor happily
  takes a Faithful as cover. AIs offer deals too — behind a shut door, between jobs, and to
  each other. An ally is told who you said you are voting for, will not vote you out, and
  remembers it if you put its name on your slate (that ends the alliance). *"Our alliance
  is over"* ends one out loud.
- **What they know.** Every AI is **its own mind**: a separate model conversation
  per seat, with its own memory of what it said and heard and its own private notes
  (who it suspects, what it plans), so nothing one seat knows can reach another. For
  each turn the host builds that seat's private briefing from its role, observations,
  alliances, suspicions, public votes and the last 30 lines it heard; the briefing is
  the seat's system prompt, never something "said" to it. Direct replies omit the strategic plan and suspect rankings.
  Each contestant keeps up to 24 completed exchanges per person during the game,
  using the latest two and up to one relevant older exchange for follow-ups.
  Turret conversations stay out of this memory. Typed Traitor messages stay out of spoken prompts. Two bots
  can question each other by name, and you can overhear them as you pass.
- **AI Claudia** reads every one of her lines in her own voice — the room's
  lines and the ones only you may hear — and decides when a discussion is over. Each
  browser asks the room server for its own reading of each line, so "You are a Traitor"
  is read in her voice to the Traitor and nobody else. The browser's own voice is only a
  fallback for a line the server could not read (no key, or the voice service refused it).
- **How it works.** The room server keeps the keys in memory (`server/ai-bridge.js`).
  Each human has a separate AssemblyAI realtime transcription stream
  (`assemblyai-stt-3-7-realtime-agent`) so the host knows who spoke. It is told what
  kind of game it is listening to, the players' names, and the last line an AI said to
  that person, and has Voice Focus on for laptop and phone microphones
  (`ASSEMBLYAI_VOICE_FOCUS=near-field` for headsets, `off` for none). Each AI line is a
  call to OpenRouter (`server/llm.js`) with the seat's own system prompt and memory, then
  AssemblyAI streaming text-to-speech. Every model pick has fallbacks: a slow, busy or
  missing model is replaced by the next. A line that steps out of the game ("is this a
  real person?", "give me the brief") is thrown away and asked again of another model;
  if that fails too, the seat stays quiet rather than say it. Replies are streamed: the
  voice starts on the first sentence while the model is still writing the rest. A model
  that has not begun to answer in a moment or two is not waited on alone — the next one
  is asked as well, and whichever begins first is kept. Thinking is switched off for
  speed everywhere; a vote's reasoning is its reason field.
- **Cost.** A 45-minute night is roughly $0.50–1 of AssemblyAI credit (transcription per
  person plus the AIs' and Claudia's speech) and, on a paid model, about $0.20 of
  OpenRouter credit (the lobby estimates both); Voice Focus and prompting are up to
  $0.11 of the first, per person.
- **Without a key** nothing changes: Claudia uses the browser's speech voice, and the
  host's moderator still ends a discussion when everybody has spoken and the room is quiet.

## Run locally

Install Node.js 22 or newer, then run:

```sh
npm ci
npm start
```

Open `http://localhost:8080`. `./serve.sh 8080` starts the same server. `PORT` and `HOST`
can override its listening address. Solo practice also works without the server.

## Deploy the game and room server

Use a Node.js service with persistent WebSocket connections. The repository includes a
`Dockerfile`, or configure your host with:

- Install command: `npm ci --omit=dev`
- Start command: `npm start`
- Health-check path: `/health`
- A public **HTTPS** URL, with WebSocket upgrades forwarded to `/rooms`

The Node process serves the game as well as its sockets. Share that HTTPS URL with
everybody. HTTPS is required for microphone access on phones and other machines;
plain LAN HTTP can carry game messages but browsers generally block microphone capture.
No TURN credentials, Trystero, Nostr relays, or separate audio service are needed.

Run **one server instance** with one Node process. Rooms live in that process's memory;
a restart ends them. Horizontal scaling would require shared room routing/state and is
not implemented. If using a reverse proxy, enable WebSocket upgrades and an idle timeout
of at least 60 seconds. A static-only Cloudflare Pages upload does not run this server.
The old `functions/api/turn.js` is retained for legacy deployments and is not used by
the new game page.

The server compresses text assets and revalidates cached files with ETags. Rendering
runs on each player's device: new saves use Medium scenery, pixel counts are capped,
and sustained slow frames reduce render resolution automatically. Low frame rates use
bounded simulation steps so movement does not slow down with the display. After updating,
restart the Node service and reload every player's page so client and server code agree.

For a separately hosted frontend, set `window.ROOM_SERVER_URL` to the full
`wss://YOUR-NODE-HOST/rooms` URL **before** loading `room-socket.js`, and set the Node
server's `ALLOWED_ORIGINS` to the frontend's exact HTTPS origin. Multiple allowed origins
are comma-separated. Same-origin deployment needs neither setting.

## Connection and voice behaviour

- Only one join/create attempt runs at a time. Leaving cancels it; late callbacks cannot
  reopen a room or modify the next room.
- The server assigns collision-checked codes, player IDs and seats, rejects missing/full
  rooms explicitly, and stamps every message with its actual sender.
- A brief socket interruption automatically reconnects with the same identity. The server
  reserves the seat for 15 seconds after detecting disconnection and replays unacknowledged
  game messages. Sequence numbers suppress duplicates. Live positions in the castle and
  audio bypass replay queues and are dropped when the socket backs up.
  A page reload starts a new player session; it is not a saved-game
  resume. Explicit Leave removes a connected player immediately.
- Returning to the lobby reopens room admission, so a replacement player can join
  between games. Starting a game closes admission until the host returns.
- The host continues to own game state and secret roles. Targeted roles are delivered only
  to that player. The server is a room/message relay, not a new game simulation.
- Voice has a socket of its own: once in a room, each page opens `/rooms?voice=1` from a
  Worker (`js/core/voice-worker.js`) and proves its seat with the session token, so a
  burst of game state never queues a voice frame behind it. The worker is wired straight
  to the capture and playback AudioWorklets, so a slow frame on the page never breaks
  anybody's voice. A reverse proxy that forwards `/rooms` forwards this too, since it is
  the same path.
- The room speaks **Opus** (WebCodecs, 24 kbps) while every person in it has a voice
  socket and a browser that can decode it, and 24 kHz PCM16 otherwise. The server decides
  and tells everybody; every frame is tagged with its codec, a sequence number and a
  talkspurt-start bit. Per talker that is about 5 KB/s into each listener instead of
  50 KB/s. A page whose voice socket is down still hears PCM on the game socket and sends
  on it. The server never decodes voice: AssemblyAI takes Opus packets as they are, and Deepgram transcription of Opus voices is fed as
  Ogg Opus. If recognition repeatedly fails for one microphone, the server can
  switch that person to PCM while the others continue using Opus.
- Playback is an adaptive jitter buffer (60–250 ms, learned per talkspurt from how late
  frames run). It fades rather than clicks on a gap, picks up again quickly after running
  dry, and steers its depth by playing a couple of percent slow or fast. It never drops
  everything to catch up. Capture skips silence, with a 400 ms hangover and the frame
  before speech sent as a lead-in. Voice is never recorded or replayed by the server.
- Claudia's lines (with an AI Claudia) are read once per room, however many
  people ask, and streamed: her first frame goes out while the rest is still being read,
  and a long line's first sentence is fetched on its own. Scenes ask the server to read
  her next fixed line ahead while she is speaking. Every server-made voice is paced by
  one clock that makes up lost time after a stall, and her caption and reading clock
  start when her voice does.
- The host sends one message per tick of the session, with the state in it once, and
  none when the state has not changed. Castle poses carry the sender's clock and are
  drawn 120 ms in the past, between two real poses, so a clumpy connection still shows
  a steady walk. Open the game with `?net=1` for an overlay of round trip, jitter, bytes
  each way, frame rate and each voice's buffer, to tell a slow line from a slow machine.
- Game joining does not depend on microphone permission. Modern browsers with AudioWorklet
  support can listen without enabling their own microphone. Voice failure leaves gameplay
  connected. A player who leaves mid-game is out, as if banished; the host must remain.

## Verification

```sh
npm test
```

The logic suite plays whole games without a browser. `session.test.js` drives the day
in the castle (jobs, letters, the poison and who saw it), the night, breakfast, the
exposure and the fire through the reducer; `rules.test.js` plays thousands of seeded
games of five to twelve with random legal play — including carriers who lose their nerve —
and checks the poison is the only way anybody dies, that every game ends, and that the pot
goes to the right people; `privacy.test.js` checks that no role, job list, notebook or
poison ever leaks into the shared state; `castle.test.js` checks who can see a hand-over
through walls and doorways and that the AI contestants can walk everywhere;
`boats.test.js` plays the Last Boat, its clock, and evenings of nothing but AIs;
`doors.test.js` checks which rooms a door seals, who may move a door, and that a shut
room is out of sight and out of earshot;
`ai-director.test.js` checks the AIs answer the room one at a time; `company.test.js`
checks an AI asked along follows you into a room you can shut, leads you to one when it
wants a word, and runs from somebody it suspects; and `ai-bridge.test.js`
runs the whole AI path — every seat's own model turns, the judge, transcription, voices and Claudia's lines — against a fake
OpenRouter, AssemblyAI and Deepgram on localhost. `figure.test.js` builds and moves the people with the real three.js
— skin weights, heights, planted feet at changing speeds, reaches, the pouch throw,
sitting on a chair — and is skipped unless `THREE_CJS` points at a `three.cjs` (three
comes from a CDN and is not a dependency):

```sh
npm pack three@0.160.0 && tar xzf three-0.160.0.tgz
THREE_CJS=$PWD/package/build/three.cjs npm test
```

`roundtable.test.js` plays five-, eight- and twelve-seat ceremonies on a virtual clock.
It compares close votes and landslides with the same simulation at commit `1b916bd`,
allowing 5% either way. It uses the fallback narration clock and excludes discussion,
human speaking time, network delays and device-dependent audio playback.

Run `npm run test:browser` with Playwright Chromium or set `CHROMIUM_PATH`
to a local Chromium executable. The test sends synthetic microphone and
contestant audio through the local room server and checks playback levels
on the host and guests. It also checks the vote tally at phone size
with reduced motion. It needs no AI keys.

The WebSocket tests cover admission, private routing, voice routing
(the turret and the dead), reconnection and retry; `voice-socket.test.js` covers the
voice socket and codec negotiation, `voice-worker.test.js` the worker against fake
WebCodecs, `jitter.test.js` the playback buffer against a simulated bad line,
`netcode.test.js` the batched wire and pose interpolation, and `claudia-stream.test.js`
Claudia's shared, streamed lines. Physical devices and production HTTPS still need a
smoke test after deployment.

## Under the hood

- **`Session`** (`js/core/session.js`) is the only authority: a reducer over plain actions,
  run by the host. Roles, the carrier, the poison, job lists and notebooks live in a closure
  and leave only as a per-person `privateView`. Where people stand is not its business —
  the host's castle scene answers through `Session.setEyes({ reach, witnesses, presence })`.
- **`CastleNet`** keeps everybody's position by day: ten poses a second from each browser,
  one packet of AI poses from the host, on the room's live channel. It is also the host's
  eyes: a hand-over is seen by anybody in the same room (or right by an open door) who is
  facing it. The floor plan (`CastleLayout`) says which doors there are and which rooms
  a shut door seals; the session keeps which are shut and turns the people in a sealed
  room into a voice route of their own.
- **`CastleBots`** walks the AI contestants: an A* grid over the floor plan with the
  furniture taken out, jobs, letters, and the patient Traitor. They open a shut door that
  is in their way, and the carrier shuts one behind it before reaching for somebody.
  They follow whoever they agreed to go with, lead somebody to a one-door room for a
  private word, and a Faithful runs from somebody it suspects (`AIDirector.distrusts`).
- **`Chores`** is the job catalogue and the deal; **`ChoreGames`** the twenty puzzles.
- **`TasksScene`**, **`RoundtableScene`**, **`NightScene`**, **`BreakfastScene`**,
  **`FinaleScene`** are the rooms; **`Show`** decides which one is on screen.
- **`AIDirector`** decides which AI speaks, when, and what each one knows.
- **`Figure`** (`js/entities/figure.js`) builds each person on screen. A skeleton
  (`figure-skeleton.js`) carries up to six meshes for skin, jacket, trousers, hair,
  facial features and accessories. `figure-body.js` caches the shapes at two detail
  levels. Coat fabric determines the cut, so saved looks keep their colours and
  gain a tailored jacket, duffel coat or zip jacket.
  `figure-anim.js` moves them: feet planted by IK on a gait driven by how far the figure
  really moved, sitting down and standing up, gaze, a talking face, moods, and the acts in
  `figure-clips.js` (a nod, a shrug, a gasp, pointing at a slate's name, the hand-over).
  Scenes ask through the stage: `stage.act(id, 'gasp')`, `stage.setMood(id, 'nervous')`,
  `stage.pointAt(id, where)`.
- **`Voice`** reads Claudia's lines — through the room server's AI voice when there
  is a key, through the browser otherwise — on one text-derived clock, so subtitles,
  cameras and every browser stay together.
- **`Music`** (`js/core/music.js` and `js/core/music/`) is the film score: about ninety
  orchestral pieces written for this castle, plus a hundred short links between them, in
  `assets/music` with a manifest of their beats, loops and hits.
  - **What plays where.** `music/track-map.js` says which pool of pieces each scene, reveal
    and build draws from. The run's seed and the day pick one, and a scene that comes round
    again gets the next, so two games (or two nights) do not sound the same.
  - **Nothing cuts.** `music/tracks.js` never fades one song straight into another. The old
    one darkens and sinks into the hall, a link starts on its chord, turns to the next key and
    lands on the new song's first bar. There is a link for every pair of keys (C D E G A, all
    minor) in four manners: quick, grand, dark and bright.
  - **Builds and hits.** Reveals go through `score.build()`: a crescendo that holds until it
    is released. Release cuts everything to a breath of silence, then the hit lands.
  - **Between the rooms.** `scenes/vista.js` is a short film outside: drone shots of the
    estate, and Claudia walking and talking. `Music.vista` scores it, and as it ends it is
    already playing the link into the next room's piece.
  - **Private things stay private.** Both role cards share one sound, and nothing only you
    know changes what your speaker plays.
  - **Writing more.** The pieces are code: see `scripts/score/README.md`. A name in the map
    with no file borrows a neighbour, and with no manifest at all the old synthesiser plays.
  - **Listening to it.** `jukebox.html` plays every piece, cue and hit with the real engine,
    plus "Play the whole show", a night from the front door to the credits in minutes.
  - **Credits.** Orchestra samples: [VSCO 2 Community Edition](https://versilian-studios.com/vsco-community/)
    (CC0) and FluidR3 GM by Frank Wen, as rendered by
    [midi-js-soundfonts](https://github.com/gleitz/midi-js-soundfonts) (CC BY 3.0).

### Rehearsing a game on your own

`bots.js` is a development door in the address bar, with no button anywhere:

```
?bots=1                     the whole game, hand dealt from the seed (five seats)
?bots=all&n=12              a table of twelve
?bots=boats&n=9              the Last Boat and nothing else
?bots=tasks,table           a day in the castle and the round table
?bots=finale                the fire and nothing else
?bots=all&traitor=you       you are a Traitor (and carry the poison)
?bots=all&traitor=none      nobody is
?bots=finale&target=you     and they all name you
?bots=all&claudia=1         the thing the lobby does not mention (js/scenes/claudia-gag.js)
?bots=all#assemblyai=KEY    Claudia, the bots and the butler in AssemblyAI voices, on your own key
```

The key is best after the `#`, which browsers never send to a server. It is taken out of the
address bar once read, kept for that tab only (so a reload still has it) and sent only to
AssemblyAI. `#assemblyai=off` forgets it. Click the page once: browsers play nothing before that.

Both rehearsal levers — choosing the Traitor and skipping parts — are refused unless the
call that started the game declared itself a rehearsal, and `Bots` is the only thing that
ever does.
