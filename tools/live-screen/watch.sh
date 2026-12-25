#!/bin/bash
# Live screen watcher: prints one line when any watched item has a new screenshot or changed files
# (checks every 30 s, at most one line every 120 s). Run it with the Monitor tool.
# Usage: bash tools/live-screen/watch.sh <config.json>
CFG="$1"
declare -A PREV; first=1; lastEmit=0
while true; do
  changed=""
  while IFS=$'\t' read -r k w sc; do
    shot=""; [ -n "$sc" ] && shot=$(find "$sc" -name '*.png' -size +20k -printf '%T@\n' 2>/dev/null | sort -n | tail -1 | cut -d. -f1)
    files=""; com=""; if [ -n "$w" ] && [ -d "$w" ]; then files=$(git -C "$w" status --short 2>/dev/null | wc -l); com=$(git -C "$w" log --oneline dev..HEAD 2>/dev/null | wc -l); fi
    sig="$shot/$files/$com"
    if [ -z "$first" ] && [ "${PREV[$k]}" != "$sig" ]; then changed="$changed $k"; fi
    PREV[$k]=$sig
  done < <(python3 -I -c "import json,sys;[print(k,(v.get('worktree') or ''),(v.get('shots') or ''),sep='\t') for k,v in json.load(open(sys.argv[1]))['items'].items()]" "$CFG")
  now=$(date +%s)
  if [ -n "$changed" ] && [ $((now - lastEmit)) -ge 120 ]; then echo "تغيير عند:$changed"; lastEmit=$now; fi
  first=""; sleep 30
done
