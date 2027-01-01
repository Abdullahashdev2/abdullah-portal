#!/bin/bash
# يحسب ضوء مكان كامل ويصدّره للعبة: bake-all.sh villa|hub|beach|drive [اللقطات=128]
# يحتاج: python3 -m venv v && v/bin/pip install bpy pillow numpy ، ثم (prep.py و prep_beach.py و prep_drive.py و sky.py) مرة وحدة
set -e; cd "$(dirname "$0")"; P=v/bin/python; N=$1; Q=${2:-128}; OUT=../../apps/shared/villa
if [ "$N" != villa ]; then export SITE=$N; fi
O=./out${SITE:+_$SITE}; $P -I bake.py prep
for st in sunset night day; do $P -I bake.py bake $st 1 $Q; $P -I bake.py vert $st 64; $P -I bake.py probe $st; done
$P -I export.py geo; node pack.mjs $OUT/$N.bin $O; $P -I export.py tex sunset night day; $P -I export.py sh; $P -I export.py solid
echo DONE $N
