import sys, json, wave
from piper import PiperVoice, SynthesisConfig
v = PiperVoice.load(sys.argv[1])
for line in sys.stdin:
    try:
        r = json.loads(line)
        c = SynthesisConfig(speaker_id=int(r['voice']), length_scale=1.12 if r.get('host') else 1.0, noise_scale=0.7, noise_w_scale=0.85, normalize_audio=True)
        with wave.open(r['out'], 'wb') as w: v.synthesize_wav(r['text'], w, syn_config=c)
    except Exception as e: print('say:', repr(e), file=sys.stderr)
    print('ok', flush=True)
