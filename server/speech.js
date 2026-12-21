'use strict';
/* ------------------------------------------------------------------
   speech.js — turning words into a voice, AssemblyAI or Deepgram.

   AssemblyAI is the game's voice: its streaming text-to-speech reads
   every AI's line and Claudia's, and its streaming speech-to-text
   (server/ai-bridge.js) hears the people. Deepgram's are kept behind
   it, for a host who only has a Deepgram key: same frames out, same
   timing, same everything else.

   Out of here comes raw 24 kHz mono PCM16, a chunk at a time, as it is
   read — the first chunk long before the line is finished.
------------------------------------------------------------------ */

const ASSEMBLY_TTS_URL = process.env.ASSEMBLYAI_TTS_URL || 'https://tts.us.assemblyai.com/v1/speech';
const DEEPGRAM_SPEAK_URL = process.env.DEEPGRAM_SPEAK_URL || 'https://api.deepgram.com/v1/speak';

/* The game picks voices by Deepgram name (that is what the lobby and
   old saves carry). AssemblyAI has its own library, so each Deepgram
   voice has an AssemblyAI one of the same kind. Claudia keeps a voice
   nobody else is given. */
const ASSEMBLY_F = ['aai-selena', 'aai-darla', 'aai-kendra', 'aai-nancy', 'aai-lawanda'];
const ASSEMBLY_M = ['aai-montgomery', 'aai-wallace', 'aai-arno', 'aai-ernest', 'aai-peter', 'aai-irwin', 'aai-hoyt',
                    'aai-brayden', 'aai-arvid', 'aai-gregorio'];
const ASSEMBLY_CLAUDIA = 'aai-charlotte';
const DEEPGRAM_CLAUDIA = 'aura-2-pandora-en';
const FEMININE_AURA = new Set(['thalia', 'andromeda', 'helena', 'luna', 'theia', 'athena', 'callista', 'asteria',
  'aurora', 'cora', 'cordelia', 'delia', 'electra', 'harmonia', 'hera', 'iris', 'juno', 'minerva', 'ophelia',
  'phoebe', 'selene', 'vesta', 'amalthea', 'pandora']);
const ASSEMBLY_VOICES = new Set([...ASSEMBLY_F, ...ASSEMBLY_M, ASSEMBLY_CLAUDIA]);
const KEY_CHECK_VOICE = 'aai-no-such-voice-check';

const auraName = (v) => (/^aura-2-([a-z]+)-en$/.exec(String(v || '')) || [])[1] || '';
const feminine = (v) => FEMININE_AURA.has(auraName(v)) || ASSEMBLY_F.includes(v) || v === ASSEMBLY_CLAUDIA;

/* An AssemblyAI voice for a seat: the same kind as the Deepgram one it
   was given, and not one somebody else in the room already has. */
function assemblyVoice(voice, taken = new Set()) {
  if (ASSEMBLY_VOICES.has(voice) && voice !== ASSEMBLY_CLAUDIA && !taken.has(voice)) return voice;
  const list = feminine(voice) ? ASSEMBLY_F : ASSEMBLY_M;
  const n = auraName(voice).length + auraName(voice).charCodeAt(0) || 0;
  for (let i = 0; i < list.length; i++) {
    const v = list[(n + i) % list.length];
    if (!taken.has(v)) return v;
  }
  return list[n % list.length];
}

/* ---------------- reading a line ---------------- */

class SpeechError extends Error {
  constructor(message, status, retryable) { super(message); this.status = status; this.retryable = retryable; }
}

function request(provider, key, text, voice, urls) {
  if (provider === 'assemblyai') {
    return { url: urls.assembly || ASSEMBLY_TTS_URL,
             init: { method: 'POST', headers: { Authorization: key, 'Content-Type': 'application/json' },
                     body: JSON.stringify({ text, voice_id: voice, sample_rate: 24000, encoding: 'pcm_s16le',
                                            container: 'raw', stream: true }) } };
  }
  const q = new URLSearchParams({ model: voice, encoding: 'linear16', sample_rate: '24000', container: 'none' });
  return { url: (urls.deepgram || DEEPGRAM_SPEAK_URL) + '?' + q,
           init: { method: 'POST', headers: { Authorization: 'Token ' + key, 'Content-Type': 'application/json' },
                   body: JSON.stringify({ text }) } };
}

/* Read `text` aloud. Calls `onChunk(buffer)` with PCM as it arrives and
   resolves once the line is complete. A busy moment (429, 5xx, a socket
   dropped before any audio) is tried again a few times; once audio has
   been heard, what was heard is the line. */
async function speakLine({ provider, key, text, voice, fetchImpl, signal, onChunk, urls = {}, attempts = 4 }) {
  let last = null, any = false;
  for (let attempt = 0; attempt < attempts; attempt++) {
    if (signal && signal.aborted) return;
    if (attempt) await new Promise(r => setTimeout(r, Math.min(2000, last && last.wait ? last.wait : 250 * attempt * attempt)));
    const { url, init } = request(provider, key, text, voice, urls);
    let odd = null;
    try {
      const res = await fetchImpl(url, Object.assign({ signal }, init));
      if (!res || !res.ok) {
        const status = res ? res.status : 0;
        let wait = 0;
        try { wait = Math.min(2000, 1000 * Number(res.headers.get('retry-after') || 0)); } catch (e) { wait = 0; }
        last = new SpeechError((provider === 'assemblyai' ? 'AssemblyAI' : 'Deepgram') + ' speech ' + status, status,
                               status === 429 || status === 408 || status >= 500 || !status);
        last.wait = wait;
        if (!last.retryable) break;
        continue;
      }
      const take = (buf) => {
        if (!buf || !buf.length) return;
        if (odd) { buf = Buffer.concat([odd, buf]); odd = null; }
        if (buf.length & 1) { odd = buf.subarray(buf.length - 1); buf = buf.subarray(0, buf.length - 1); }
        if (buf.length) { any = true; onChunk(buf); }
      };
      if (res.body && typeof res.body.getReader === 'function') {
        const reader = res.body.getReader();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          if (signal && signal.aborted) { try { reader.cancel(); } catch (e) {} return; }
          if (value && value.length) take(Buffer.from(value.buffer, value.byteOffset, value.byteLength));
        }
      } else take(Buffer.from(await res.arrayBuffer()));
      return;
    } catch (err) {
      if (signal && signal.aborted) return;
      last = err instanceof SpeechError ? err : new SpeechError(String(err && err.message || err), 0, true);
      if (any) return;                 // part of it was heard: that is the line
    }
  }
  throw last || new SpeechError('Speech failed', 0, false);
}

/* Whether a key works, as cheaply as each service allows. */
async function checkSpeechKey(provider, key, fetchImpl, urls = {}) {
  try {
    if (provider === 'assemblyai') {
      /* A well-formed request for a voice that does not exist: a bad key is
         a 401, a good one a 422 (voice not found). Refused requests are not
         billed. (A request with no text is refused before the key is read.) */
      const res = await fetchImpl(urls.assembly || ASSEMBLY_TTS_URL, { method: 'POST',
        headers: { Authorization: key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: '.', voice_id: KEY_CHECK_VOICE }) });
      if (res.status === 401 || res.status === 403) return { ok: false, error: 'AssemblyAI did not accept that key.' };
      if (res.status === 402) return { ok: true, warning: 'The AssemblyAI account is out of credit.' };
      return { ok: true };
    }
    const res = await fetchImpl(urls.projects || 'https://api.deepgram.com/v1/projects', { headers: { Authorization: 'Token ' + key } });
    if (res.status === 401 || res.status === 403) return { ok: false, error: 'Deepgram did not accept that key.' };
    return { ok: true };
  } catch (e) {
    return { ok: true, warning: 'Could not reach ' + (provider === 'assemblyai' ? 'AssemblyAI' : 'Deepgram') + ' to check the key.' };
  }
}

module.exports = { speakLine, checkSpeechKey, assemblyVoice, feminine, SpeechError, KEY_CHECK_VOICE,
                   ASSEMBLY_VOICES, ASSEMBLY_CLAUDIA, DEEPGRAM_CLAUDIA, ASSEMBLY_TTS_URL, DEEPGRAM_SPEAK_URL };
