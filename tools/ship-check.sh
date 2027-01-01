#!/usr/bin/env bash
# كل فحوصات النشر بأمر واحد. الاستعمال:  bash tools/ship-check.sh quick   (دقيقة: قواعد وأسرار ونصوص)
#                                          bash tools/ship-check.sh full    (كل شي: يشغّل المتصفح، حوالي ١٠ دقايق)
#                                          bash tools/ship-check.sh <step>  (خطوة وحدة: syntax swallow secrets names size server body time pad)
# يطبع ✅ أو ❌ لكل خطوة، وتفاصيل الخطأ في $OUT
cd "$(dirname "$0")/.." || exit 2; OUT=${OUT:-$(mktemp -d)}; BAD=0; W=${1:-quick}
say(){ if [ "$2" = 0 ]; then echo "✅ $1"; else echo "❌ $1  → $OUT/$1.log"; tail -4 "$OUT/$1.log" | cut -c1-220; BAD=1; fi; }
run(){ local n=$1; shift; "$@" >"$OUT/$n.log" 2>&1; say "$n" $?; }
up(){ curl -s -o /dev/null http://127.0.0.1:8080/ && return; (nohup python3 -m http.server 8080 >/dev/null 2>&1 &); sleep 1.5; }

syntax(){ local e=0 f; for f in $(git ls-files -- 'apps/shared/*.js' 'apps/ninja-worlds/*.js' 'rawqan/*.js' 'vr/*.js' 'apps/saeq-albatal/*.js' '*.mjs' | grep -vE '/(lib|vendor)/'); do [ -f "$f" ] || continue; node --input-type=module --check <"$f" 2>"$OUT/s" || { grep -qE "require is not defined|Cannot use import" "$OUT/s" || { echo "$f"; head -5 "$OUT/s"; e=1; }; }; done; return $e; }
html(){ node - <<'N'
const fs=require('fs'),vm=require('vm'),cp=require('child_process');let bad=0;
for(const f of cp.execSync('git ls-files "*.html"').toString().trim().split('\n')){ if(!fs.existsSync(f))continue; const s=fs.readFileSync(f,'utf8');
  for(const m of s.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)){ if(/importmap|json|template|x-shader/.test(m[1]))continue; if(/type="?module/.test(m[1])){ const r=cp.spawnSync('node',['--input-type=module','--check'],{input:m[2]}); if(r.status){bad=1;console.log(f,r.stderr.toString().slice(0,300));} } else try{new vm.Script(m[2])}catch(e){bad=1;console.log(f,e.message)} } }
process.exit(bad);
N
}
swallow(){ local e=0 d; for d in apps/ninja-worlds apps/shared apps/saeq-albatal rawqan vr; do node tools/ninja-swallow-check.js "$d" || e=1; done; return $e; }
secrets(){ local ok='^(\.claude/skills/game-security/SKILL\.md|apps/ninja-worlds/cloud-screen\.js|config\.js|rawqan/app\.js|server/lib/gcp\.mjs|tools/access-test\.mjs|tools/ship-check\.sh)$'; ! git grep -nlE "BEGIN PRIVATE KEY|private_key|AIza[0-9A-Za-z_-]{30}|sk-[A-Za-z0-9]{20}|ghp_|xox[bp]-" | grep -vE "$ok"; }
# الأسماء الخاصة ما تطلع في الملفات العامة
names(){ local p="lou""nge|مسا""حتنا" r; r=$(grep -rliE "$p" .claude/skills CLAUDE.md apps/shared rawqan docs config.js mypad.html mypad.js app.js index.html tv/tv.js tools/pad tools/pad-check.js tools/villa tools/ship-check.sh vr apps/saeq-albatal/sky.js apps/saeq-albatal/sky.html 2>/dev/null); echo "$r"; [ -z "$r" ]; }
server(){ node tools/security-test.mjs && node tools/access-test.mjs && node tools/cloud-browser/server-test.mjs && node tools/cloud-browser/check.js; }
size(){ node tools/deploy-size-check.mjs; }
body(){ up; node tools/ninja-body-check.js; }
time_(){ up; timeout 400 node tools/ninja-time-check.js; }
pad(){ up; local e=0 g; for g in "portal mypad tv rawqan request gift" "villa shore drive vrhub" "rahhal sky flight ali memory" "worlds calm terms privacy refund tvcheck"; do node tools/pad-check.js $g || e=1; done; return $e; }

case $W in
  quick) run syntax syntax; run html html; run swallow swallow; run secrets secrets; run names names; run size size ;;
  full) for s in syntax html swallow secrets names size server; do run $s $s; done; run body body; run time time_; run pad pad ;;
  time) run time time_ ;;
  *) run "$W" "$W" ;;
esac
[ $BAD = 0 ] && echo "كل شي سليم" || echo "فيه شي يحتاج إصلاح"; exit $BAD
