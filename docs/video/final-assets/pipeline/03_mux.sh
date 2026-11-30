#!/usr/bin/env bash
# Encode frames + narration + captions into the deliverables. Run from pipeline/ after 01 and 02.
set -euo pipefail
cd "${SOMI_VIDEO_ROOT:-$HOME/somi-video2}/build"
OUT=../out; mkdir -p "$OUT"
NAME=somi-fiscal-demo-pt-BR
DUR=$(python3 -c "import json;print(json.load(open('timeline.json'))['duration'])")

# 1. Silent master: constant 30 fps, H.264 High, yuv420p, visually lossless for UI text.
ffmpeg -y -hide_banner -loglevel error -f concat -safe 0 -i frames.txt -vf "fps=30,format=yuv420p" -t "$DUR" \
  -c:v libx264 -preset slow -crf 16 -tune stillimage -movflags +faststart -an "$OUT/$NAME.silent.mp4"

# 2. Narration: two-pass EBU R128 loudness normalisation to -16 LUFS, true peak -1.5 dBTP.
M=$(ffmpeg -hide_banner -i narration.raw.wav -af loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g() { echo "$M" | python3 -c "import json,sys;print(json.load(sys.stdin)['$1'])"; }
ffmpeg -y -hide_banner -loglevel error -i narration.raw.wav \
  -af "loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true" \
  -ar 48000 -ac 1 -c:a pcm_s16le "$OUT/$NAME.narration.wav"

# 3. Narrated video with a selectable pt-BR subtitle track (video stream copied from the master).
ffmpeg -y -hide_banner -loglevel error -i "$OUT/$NAME.silent.mp4" -i "$OUT/$NAME.narration.wav" -i captions.pt-BR.srt \
  -map 0:v -map 1:a -map 2:s -c:v copy -c:a aac -b:a 160k -ac 2 -c:s mov_text \
  -metadata:s:a:0 language=por -metadata:s:s:0 language=por -metadata title="Somi Fiscal — demonstração (pt-BR, voz sintética)" \
  -movflags +faststart -t "$DUR" "$OUT/$NAME.narrated.mp4"

# 4. Same, with captions burned in (for hosts that ignore subtitle tracks).
ffmpeg -y -hide_banner -loglevel error -i "$OUT/$NAME.silent.mp4" -i "$OUT/$NAME.narration.wav" \
  -vf "subtitles=captions.pt-BR.srt:force_style='FontName=DejaVu Sans,FontSize=13,PrimaryColour=&H00F5FFFF,BackColour=&HE6111111,OutlineColour=&HE6111111,BorderStyle=4,Outline=0,Shadow=0,MarginV=14,Alignment=2',format=yuv420p" \
  -map 0:v -map 1:a -c:v libx264 -preset slow -crf 17 -tune stillimage -c:a aac -b:a 160k -ac 2 \
  -metadata:s:a:0 language=por -movflags +faststart -t "$DUR" "$OUT/$NAME.narrated.captions-burned.mp4"

cp captions.pt-BR.srt "$OUT/$NAME.srt"; cp captions.pt-BR.vtt "$OUT/$NAME.vtt"
ls -la "$OUT"
