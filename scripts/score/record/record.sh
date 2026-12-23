#!/bin/bash
# record.sh <name> <seconds>   a whole ?bots game, played in node, as out/<name>.s16 (44.1 kHz stereo) + a log and an event list
#   QUERY='?bots=all&n=8&pace=fast&seed=1114'  DOOR=26 (seconds at the front door)  TASK=60 (length of a day)  CREDITS=60
#   needs: npm i node-web-audio-api in ./rec, npm i three@0.160.0 in ./kit; and for voices a piper-tts python as TTS and a piper model as TTSM
cd "$(dirname "$0")"; mkdir -p out; export V=1
nice node --expose-gc --max-old-space-size=900 rec.js out/$1 $2 > out/$1.log 2>&1; tail -3 out/$1.log
