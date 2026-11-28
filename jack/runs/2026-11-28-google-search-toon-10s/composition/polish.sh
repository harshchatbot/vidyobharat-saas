#!/bin/bash
# voice_raw -> comp/voice with polish chains (recipe from jack-voice/gen-lines-recipe.md)
POL='acompressor=threshold=-20dB:ratio=3:attack=5:release=80:makeup=2,equalizer=f=4000:t=q:w=1.2:g=3,equalizer=f=200:t=q:w=1:g=-2'
mkdir -p /home/user/gs/comp/voice
for f in /home/user/gs/voice_raw/*.wav; do n=$(basename $f)
  case $n in q*) AF="rubberband=pitch=1.3:tempo=1.08,highpass=f=120,$POL";; *) AF="rubberband=tempo=1.04,highpass=f=80,$POL";; esac
  ffmpeg -y -loglevel error -i $f -af "$AF" -ar 24000 -ac 1 /home/user/gs/comp/voice/$n; done
ls /home/user/gs/comp/voice | wc -l
