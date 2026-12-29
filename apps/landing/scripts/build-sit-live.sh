#!/bin/sh
# One-off packaging of public/sit/{ja,en}.mp3 with FFmpeg 9.0.1. Keep every bell tail.
set -eu
cd "$(dirname "$0")/../public/sit"
for lang in ja en; do
  dir="live/$lang"
  mkdir -p "$dir"
  # 15 parts of 240 AAC frames at 48 kHz, less the encoder's one priming frame.
  ffmpeg -v error -nostdin -y -i "$lang.mp3" -map_metadata -1 -vn \
    -af "aresample=48000,apad,atrim=end_sample=3685376" -c:a aac -b:a 64k -threads 1 \
    -f hls -hls_time 5.12 -hls_list_size 0 -hls_segment_type fmp4 \
    -hls_fmp4_init_filename init.mp4 -hls_segment_filename "$dir/%d.m4s" "$dir/lengths.m3u8"
  test "$(grep -c '^#EXTINF:5\.120000,' "$dir/lengths.m3u8")" = 15
  test "$(grep -c '^#EXTINF:' "$dir/lengths.m3u8")" = 15
  rm "$dir/lengths.m3u8"
done
