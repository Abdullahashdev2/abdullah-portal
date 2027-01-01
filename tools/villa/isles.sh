#!/bin/bash
# الجزر: نحت، ألوان، ضوء ثلاث أوقات، تصدير. قبلها: gcc -O3 -fopenmp -shared -fPIC isles.c -o isles.so -lm (ومثلها clouds.c)
cd "$(dirname "$0")"; export OMP_NUM_THREADS=3
P="v/bin/python -I"; $P isles.py gen | tail -1 || exit 1; $P rocks.py gen || exit 1
for s in albedo light; do $P isles.py $s | tail -2 || exit 1; done; $P rocks.py light || exit 1; $P isles.py export | tail -1 || exit 1
node islepack.mjs isles/w/isles.bin 2.2 2>&1 | grep "rocks\|all"
cp isles/w/* ../../apps/shared/isles/; echo ALLDONE
