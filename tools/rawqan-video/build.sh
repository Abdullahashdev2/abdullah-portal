#!/bin/bash
# 🎬 مشاهد روقان ← مقاطع 4K بحلقة ١٦ ثانية بدون قطع: HEVC 4K (للتلفزيون) + H.264 1080p (لأي جهاز) + صورة غلاف.
# الاستعمال: python3 -m http.server 8080 (من جذر الريبو)، بعدين: bash tools/rawqan-video/build.sh [moon fire ...]
# يكمّل من وين وقف، ويحط الملفات الجاهزة في rawqan/live/vid/. بعدها زِد VID_V في rawqan/live.js.
# يحتاج ~3 GB مساحة مؤقتة لكل مشهد (WORK=...)، وحوالي ٨ دقايق لكل مشهد بدون كرت شاشة.
# loop point: frames L..L+X fade into frames 0..X (lossless PNG), then frames X..L as rendered
T=$(cd "$(dirname "$0")" && pwd); R=$(cd "$T/../.." && pwd); W=${WORK:-/tmp/rawqan-video}; mkdir -p "$W/vid"; cd "$W"
FPS=30; L=16; X=2; N=$(( (L+X)*FPS )); LF=$((L*FPS)); XF=$((X*FPS)); REST=$((LF-XF))
for id in ${@:-moon fire rain aurora camp snow forest candle deep coffee}; do
  [ -s vid/$id.4k.mp4 ] && [ -s vid/$id.hd.mp4 ] && { echo "$id already"; continue; }
  node "$T/render.js" $id $N 100 $FPS "$W/frames" || { echo "$id render failed"; continue; }
  S=seq/$id; rm -rf $S; mkdir -p $S
  ffmpeg -hide_banner -loglevel error -y -framerate $FPS -start_number $LF -i frames/$id/f%04d.jpg -framerate $FPS -start_number 0 -i frames/$id/f%04d.jpg \
    -filter_complex "[0]crop=3840:2160:0:0,format=rgb24[a];[1]crop=3840:2160:0:0,format=rgb24[b];[a][b]blend=all_expr='A*(1-T/$X)+B*(T/$X)'" -frames:v $XF -start_number 0 $S/s%04d.png || { echo "$id blend failed"; continue; }
  G="[0]crop=3840:2160:0:0,format=rgb24[a];[1]crop=3840:2160:0:0,format=rgb24,trim=end_frame=$REST,setpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=1,format=yuv420p"
  IN="-framerate $FPS -i $S/s%04d.png -framerate $FPS -start_number $XF -i frames/$id/f%04d.jpg"
  ffmpeg -hide_banner -loglevel error -y $IN -filter_complex "$G" -frames:v $LF -c:v libx265 -preset medium -crf 24 -tag:v hvc1 -x265-params keyint=60:min-keyint=60:scenecut=0:pools=3:log-level=error -movflags +faststart -an vid/$id.4k.tmp.mp4 || { echo "$id hevc failed"; continue; }
  ffmpeg -hide_banner -loglevel error -y $IN -filter_complex "$G,scale=1920:1080:flags=lanczos" -frames:v $LF -c:v libx264 -preset slow -crf 20 -profile:v high -level 4.2 -g 60 -keyint_min 60 -sc_threshold 0 -movflags +faststart -an vid/$id.hd.tmp.mp4 || { echo "$id h264 failed"; continue; }
  n4=$(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 vid/$id.4k.tmp.mp4); nh=$(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 vid/$id.hd.tmp.mp4)
  [ "$n4" = "$LF" ] && [ "$nh" = "$LF" ] || { echo "$id frame count wrong: $n4 / $nh (keeping frames)"; continue; }
  mv vid/$id.4k.tmp.mp4 vid/$id.4k.mp4 && mv vid/$id.hd.tmp.mp4 vid/$id.hd.mp4 && echo "$id encoded $(du -k vid/$id.4k.mp4 | cut -f1)KB $(du -k vid/$id.hd.mp4 | cut -f1)KB"
  python3 -I "$T/seam.py" vid/$id.4k.mp4
  ffmpeg -hide_banner -loglevel error -y -i vid/$id.hd.mp4 -frames:v 1 -c:v libwebp -quality 82 vid/$id.webp
  ffmpeg -hide_banner -loglevel error -y -i vid/$id.4k.mp4 -vf "select=eq(n\,0)+eq(n\,$((LF/2))),scale=960:540" -vsync 0 vid/$id.chk%d.png
  cp vid/$id.4k.mp4 vid/$id.hd.mp4 vid/$id.webp "$R/rawqan/live/vid/"
  rm -rf frames/$id $S
done
echo ALL-DONE
