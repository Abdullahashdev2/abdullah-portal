# Live screen helper: collects progress of every watched work item (agent worktrees + screenshot dirs).
# Usage: python3 -I tools/live-screen/gather.py <config.json>
# config.json: {"out": "<dir for webp>", "state": "<state.json>", "items": {"key": {"worktree": "<path or ''>", "shots": "<dir or ''>"}}}
# Prints JSON: [{key, files, commits, newShot (fresh webp path or null), src}]
import json, os, subprocess, glob, sys
from PIL import Image

cfg = json.load(open(sys.argv[1]))
OUT, STATE = cfg['out'], cfg['state']
os.makedirs(OUT, exist_ok=True)
try:
    st = json.load(open(STATE))
except Exception:
    st = {}
res = []
for k, it in cfg['items'].items():
    w, sc = it.get('worktree') or '', it.get('shots') or ''
    files = commits = 0
    if w and os.path.isdir(w):
        s = subprocess.run(['git', '-C', w, 'status', '--short'], capture_output=True, text=True).stdout
        files = len([l for l in s.splitlines() if l.strip()])
        c = subprocess.run(['git', '-C', w, 'log', '--oneline', 'dev..HEAD'], capture_output=True, text=True).stdout
        commits = len([l for l in c.splitlines() if l.strip()])
        if commits:
            d = subprocess.run(['git', '-C', w, 'diff', '--name-only', 'dev...HEAD'], capture_output=True, text=True).stdout
            files = max(files, len([l for l in d.splitlines() if l.strip()]))
    pngs = [p for p in glob.glob(os.path.join(sc, '**', '*.png'), recursive=True) if os.path.getsize(p) > 20000] if sc else []
    new, src = None, ''
    if pngs:
        p = max(pngs, key=os.path.getmtime); src = os.path.basename(p)
        mt = int(os.path.getmtime(p))
        if st.get(k) != p + str(mt):
            try:
                im = Image.open(p).convert('RGB')
                if im.width >= 300 and im.height >= 160:
                    im = im.resize((720, int(im.height * 720 / im.width)))
                    new = os.path.join(OUT, k + '-' + str(mt) + '.webp')
                    im.save(new, 'WEBP', quality=78)
                    st[k] = p + str(mt)
            except Exception:
                new = None
    res.append({'key': k, 'files': files, 'commits': commits, 'newShot': new, 'src': src})
json.dump(st, open(STATE, 'w'))
print(json.dumps(res, ensure_ascii=False))
