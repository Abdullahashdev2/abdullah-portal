#!/bin/bash
# Prints the real current time for live-screen writes: <ms> <ISO UTC> <Saudi label in Arabic digits>
# Always use this instead of guessing times (a future ts makes the page show a negative «قبل»).
ms=$(date -u +%s%3N); iso=$(date -u +%FT%TZ); lab=$(TZ=Asia/Riyadh date +%-I:%M | python3 -I -c "import sys;print(sys.stdin.read().strip().translate(str.maketrans('0123456789','٠١٢٣٤٥٦٧٨٩')))")
echo "$ms $iso $lab"
