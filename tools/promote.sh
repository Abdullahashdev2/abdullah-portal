#!/usr/bin/env bash
# ينشر: يدفع dev، يقدّم main لها، وينتظر نتيجة النشر. لا يشتغل إذا فيه تعديلات ما انحفظت.
cd "$(dirname "$0")/.." || exit 2
[ -z "$(git status --porcelain)" ] || { echo "فيه تعديلات ما انحفظت"; git status --short | head; exit 1; }
[ "$(git branch --show-current)" = dev ] || { echo "لازم تكون على dev"; exit 1; }
push(){ for i in 1 2 3 4; do git push -q -u origin "$1" && return 0; sleep $((i*3)); done; return 1; }
push dev || exit 1; git fetch -q origin main || exit 1
git checkout -q main && git merge -q --ff-only origin/main && git merge -q --ff-only dev && push main; ok=$?; sha=$(git rev-parse HEAD); git checkout -q dev; [ $ok = 0 ] || { echo "main ما تقدّمت"; exit 1; }
repo=$(git remote get-url origin | sed -E 's#.*[:/]([^/]+/[^/]+?)(\.git)?$#\1#; s#\.git$##'); echo "$sha"
for i in $(seq 1 12); do r=$(gh api "repos/$repo/commits/$sha/check-runs" --jq '.check_runs[] | "\(.name): \(.status) \(.conclusion)"' 2>&1); echo "$r" | grep -q completed && break; sleep 14; done; echo "$r"; echo "$r" | grep -q "completed success"
