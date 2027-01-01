/* 🎮 يد التحكم داخل «عالم العوالم» (فوق المحرّك المشترك apps/shared/pad.js):
   - كل حركة لها زر: A قفز · X ضرب · B تدحرج · Y تفاعل · RT خاصة/إطلاق/بنزين · LT تصويب/قدرة العالم/فرامل
     RB ضرب · LB خطّاف (أو تدحرج) · ضغطة العصا اليسار سرعة · ضغطة اليمين رمي · ▲ طيران · ▼ انبطاح · ☰ إيقاف
   - القوائم كلها (أشرطة الصوت، القوائم المنسدلة، التبويبات LB/RB) من المحرّك المشترك
   - تلميحات تحت يمين: وش الأزرار اللي تشتغل بهالموقف (نقراها من أزرار اللمس نفسها، فدايم صح)
   - الكلام اللي فيه أزرار كيبورد (اضغط E) يطلع بزر يدك
   - الاهتزاز باليد بدل الجوال */
const P = window.Pad || null;
export const padOn = () => !!(P && P.using);
const RD = { on: false, lx: 0, ly: 0, rx: 0, ry: 0, lt: 0, rt: 0 };
/* لو المحرّك المشترك ما تحمّل لأي سبب: اليد تشتغل مثل أول */
export const padRead = (gp) => { if (P) return P.read(RD); const z = (v) => (Math.abs(v || 0) < 0.18 ? 0 : v); RD.on = true; RD.lx = z(gp.axes[0]); RD.ly = z(gp.axes[1]); RD.rx = z(gp.axes[2]); RD.ry = z(gp.axes[3]); RD.lt = gp.buttons[6] ? gp.buttons[6].value : 0; RD.rt = gp.buttons[7] ? gp.buttons[7].value : 0; return RD; };

/* ---------- كلمات الكيبورد → أزرار اليد ---------- */
const KB = { Space: 'A', E: 'Y', F: 'Y', J: 'X', K: 'B', Shift: 'B', C: 'B', R: 'LT', T: 'LT', V: '▲', H: 'LB', Z: '▼', B: 'L3', G: 'R3', L: 'RT', Q: 'RT', Esc: '☰', Enter: 'A' };
const EMO = { '⚔️': 'X', '✋': 'Y', '🦘': 'A', '🌀': 'B', '✴️': 'RT', '⏪': 'LT', '🕊️': '▲', '🪝': 'LB', '🏃': 'L3', '🥫': 'R3', '⬇️': '▼', '🔫': 'LT' };
export function padWords(t) {
  if (!padOn() || typeof t !== 'string') return t;
  return t.replace(/أو [A-Z] بالكيبورد، /g, '').replace(/المسافة \(Space\)/g, 'A').replace(/ \(أو كليك\)/g, '').replace(/بالكيبورد/g, 'باليد')
    .replace(/(اضغط|زر|زرّ) (⚔️|✋|🦘|🌀|✴️|⏪|🕊️|🪝|🏃|🥫|⬇️|🔫)(?: \(أو [A-Z]\)| \([A-Z]\))?/gu, (m, w, e) => w + ' ' + EMO[e])
    .replace(/(^|[^A-Za-z0-9])(Space|Shift|Enter|Esc|[EFJKCRTVHZBGLQ])(?![A-Za-z0-9])/g, (m, a, k) => a + KB[k]);
}
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; };
/* سطر «تفاعل» فوق الأزرار: الإيموجي يصير رسمة الزر */
export function padPrompt(box, label) {
  if (!padOn()) return false; box.textContent = ''; if (!label) return true;
  let rest = label.replace(/^🚗\s*/, ''), any = false; const re = /⚔️|✋|🦘/gu; let m, last = 0; const add = (s) => { if (s) box.appendChild(document.createTextNode(s)); };
  while ((m = re.exec(rest))) { add(rest.slice(last, m.index)); box.insertAdjacentHTML('beforeend', P.glyph(EMO[m[0]])); last = m.index + m[0].length; any = true; } add(rest.slice(last));
  if (!any && !/🌊|🧗/.test(label)) box.insertAdjacentHTML('afterbegin', P.glyph('Y') + ' ');
  return true;
}

/* ---------- تلميحات اللعب ---------- */
const BTN = { jump: ['A', 'قفز'], atk: ['X', 'ضرب'], act: ['Y', 'تفاعل'], roll: ['B', 'تدحرج'], aim: ['LT', 'تصويب'], rew: ['LT', 'قدرة العالم'], sp: ['RT', 'خاصة'], rope: ['LB', 'خطّاف'], run: ['L3', 'سرعة'], throw: ['R3', 'ارمِ'], fly: ['▲', 'طيران'], prone: ['▼', 'انبطح'] };
const ORDER = ['jump', 'atk', 'act', 'roll', 'sp', 'aim', 'rew', 'rope', 'run', 'throw', 'fly', 'prone'];
const css = `html.pad-on #touch{display:none!important}
html.pad-on #prompt{display:block;bottom:calc(64px + env(safe-area-inset-bottom))}#prompt .padG{margin-inline-end:4px}
html.pad-on #flipHud.on,html.pad-on #rewHud.on,html.pad-on #lumiHud,html.pad-on #waslHud{display:flex}
html.pad-on #flipHud kbd,html.pad-on #rewHud kbd,html.pad-on #lumiHud kbd,html.pad-on #waslHud kbd{font-size:0}html.pad-on #flipHud kbd:after,html.pad-on #rewHud kbd:after,html.pad-on #lumiHud kbd:after,html.pad-on #waslHud kbd:after{content:"LT";font-size:12px}
html.pad-on #title .keys,html.pad-on #title .thint{display:none!important}.padK{display:none;flex-wrap:wrap;gap:7px 13px;font-size:14px;font-weight:700;color:#cbd5e1}html.pad-on .padK{display:flex}.padK span.k1{display:inline-flex;align-items:center;gap:5px}
#padHints{position:fixed;z-index:6;right:calc(12px + env(safe-area-inset-right));bottom:calc(12px + env(safe-area-inset-bottom));display:none;grid-auto-flow:row;gap:5px;padding:9px 12px;border-radius:16px;background:rgba(5,8,16,.62);color:#f1f5f9;font:700 13.5px/1.2 system-ui,"Segoe UI",Tahoma,sans-serif;opacity:0;transition:opacity .3s;pointer-events:none;direction:rtl}
html.pad-on #padHints.has{display:grid}#padHints.show{opacity:1}#padHints div{display:flex;align-items:center;gap:8px}#padHints .padG{min-width:2.2em}
@media (max-height:460px){#padHints{font-size:12px;gap:3px;padding:7px 10px}}@media (min-width:1700px){#padHints{font-size:23px;gap:9px;padding:16px 20px}.padK{font-size:22px}}`;
let A = null, hintEl = null, sig = '', showT = 0, scanT = 0, was = false, wid = '';
const labelOf = (id) => { const s = document.querySelector('#' + id + 'Btn small'); const t = s ? s.textContent.trim() : ''; return t && t.length <= 18 ? t : BTN[id][1]; };
/* كل زر لمس ظاهر الحين (حسب الموقف) = زر شغّال باليد */
function live() {
  const out = [], b = document.body.classList; if (!A) return out;
  /* 🌿 بالتأمّل لليد جدول صغير لحاله */
  const CM = A.calm && A.calm(); if (CM) {
    const p = A.player, st = p && p.state, vr = b.contains('pvrOn'), sky = CM.noSky() ? [] : [['LB', 'الوقت'], ['RB', 'الطقس']];
    if (b.contains('m-drive')) return [['RT', 'بنزين'], ['LT', 'فرامل ورجوع'], ['A', 'فرملة يد'], ['Y', 'انزل']]; if (st === 'fly' || st === 'swim') return [['A', 'فوق'], ['B', 'تحت'], ...(st === 'fly' ? [['▲', 'انزل من الطيران']] : []), ...sky];
    return [['Y', p && p.rest ? 'قم' : CM.actLabel()], ['X', p && p.rest && p.rest.kind === 'lie' ? 'اجلس' : 'انسدح'], ['▼', 'مكان ثاني'], ...sky, ['◀', 'مؤقّت النوم'], ...(vr ? [] : [['▶', 'صوّر']]), ...(p && p.rest ? [] : [['▲', 'طيران']])];
  }
  if (b.contains('m-drive')) return [['RT', 'بنزين'], ['LT', 'فرامل ورجوع'], ['A', 'فرملة يد'], ['B', 'نيترو'], ['X', 'بوري'], ['Y', 'انزل']];
  if (A.stealth.aiming) return [['RT', 'أطلق'], ['A', 'احبس نفسك'], ['Y', 'بدّل السلاح'], ['▲ ▼', 'تكبير وتصغير'], ['B', 'إلغاء']];
  const st = A.player && A.player.state; if (st === 'fly' || st === 'swim') return [['A', 'فوق'], ['B', 'تحت'], ...(st === 'fly' ? [['▲', 'انزل من الطيران']] : [])];
  for (const id of ORDER) { const e = document.getElementById(id + 'Btn'); if (!e) continue; const cs = getComputedStyle(e); if (cs.display === 'none' || (cs.visibility === 'hidden' && !b.contains('pvrOn')) || e.classList.contains('off')) continue; /* داخل النظارة أزرار اللمس مخفية كلها، والموقف نفسه يحدد */ if (id === 'aim' && b.contains('rewmode')) continue; out.push([BTN[id][0], labelOf(id)]); }
  const ph = document.getElementById('phBtn'); if (ph && !b.contains('pvrOn') && ph.getClientRects().length) out.push(['▶', 'صوّر المكان']);
  return out;
}
export function padKeys(vr) {
  const l = live(), has = (k) => l.some((x) => String(x[0]).split(' ').includes(k)); const o = [['L', A.player && A.player.driving ? 'لف السيارة' : 'امشِ'], ['R', vr ? 'لف يمين ويسار' : 'لف الكاميرا'], ...l]; if (!has('RT') && !has('LT') && !(A.calm && A.calm())) o.push(['RB', 'ضرب']); o.push(['☰', 'إيقاف وإعدادات'], ['⧉', 'مطوّل: مدار']); return o;
}
export function padTick(dt, playing) {
  if (!P || !hintEl) return; const on = P.using && playing && !P.helpOn;
  if (on !== was) { was = on; if (on) showT = 9; else hintEl.classList.remove('show'); if (A.changed) A.changed(); } if (!on) return;
  const w = A.worldId(); if (w !== wid) { wid = w; showT = 14; }
  if ((scanT -= dt) <= 0) { scanT = 0.35; const l = live(), s = l.map((x) => x.join()).join('|'); if (s !== sig) { sig = s; showT = Math.max(showT, 6); hintEl.textContent = ''; for (const [k, t] of l) { const d = el('div'); String(k).split(' ').forEach((g) => d.insertAdjacentHTML('beforeend', P.glyph(g))); d.appendChild(el('span', '', t)); hintEl.appendChild(d); } hintEl.classList.toggle('has', l.length > 0); } }
  showT -= dt; hintEl.classList.toggle('show', showT > 0);
}

/* ---------- الربط (مرة وحدة من main.js) ---------- */
export function initPad(api) {
  A = api; if (!P) return;
  const st = el('style'); st.textContent = css; document.head.appendChild(st); hintEl = el('div'); hintEl.id = 'padHints'; hintEl.setAttribute('aria-hidden', 'true'); document.body.appendChild(hintEl);
  const tp = document.querySelector('#title .keys'); if (tp) { const k = el('div', 'padK'); for (const [g, t] of [['L', 'امشِ'], ['R', 'الكاميرا'], ['A', 'قفز'], ['X', 'ضرب'], ['B', 'تدحرج'], ['Y', 'تفاعل'], ['LT', 'تصويب أو قدرة'], ['RT', 'خاصة'], ['⧉', 'كل الأزرار']]) { const s = el('span', 'k1'); s.innerHTML = P.glyph(g); s.appendChild(el('span', '', t)); k.appendChild(s); } tp.after(k); }
  for (const [id, k] of [['#pResume', 'start'], ['#gOk', 'start'], ['#startBtn', 'start']]) { const b = document.querySelector(id); if (b) b.setAttribute('data-padkey', k); }
  const EXTRA = ['guide', 'coopReq', 'installSheet', 'coop', 'vMap'];
  /* 📷 وضع التصوير صفحة لحاله: الأسهم للأزرار، والعصا اليمين تلف، وLT/RT تقريب (main.js) */
  const shot = () => (document.body.classList.contains('photoMode') ? document.querySelector('#phPrev.on') || document.getElementById('phUI') : null);
  const top = () => { const ph = shot(); if (ph) return ph; for (const id of EXTRA) { const e = document.getElementById(id); if (e && e.classList.contains('on')) return e; } return api.menu(); };
  const box = () => { const m = top(); if (!m) return null; const d = m.querySelector('.dd'); return d || m; };
  const playing = () => !box();
  window.PadUI = {
    cls: 'navfocus', title: 'أزرار يدك باللعبة', hint: [['A', 'اختيار'], ['B', 'رجوع'], ['⧉', 'كل الأزرار']],
    /* النظارة والصفحات اللي فوق اللعبة لها تحكمها الخاص */
    off: () => api.vr() || api.busy() || playing(), scope: box, skip: (e) => e.classList.contains('pv'),
    first: (r) => r.classList.contains('dd') ? r.querySelector('.cur') || r.firstElementChild : r.querySelector(r.id === 'title' ? '#startBtn' : r.id === 'pause' ? '#pResume' : r.id === 'guide' ? '#gOk' : r.id === 'phUI' ? '.shot' : r.id === 'phPrev' ? '.save' : '.main,.primary'),
    back: () => {
      const m = top(); if (!m) return; const d = m.querySelector('.dd'); if (d) { const b = d.previousElementSibling; d.remove(); if (b) { b.classList.remove('ddOpen'); P.focus(b); } return; }
      if (m.id === 'phUI' || m.id === 'phPrev') { m.querySelector(m.id === 'phUI' ? '.x' : '.back').click(); return; }
      if (m.id === 'guide') { document.getElementById('gOk').click(); return; } if (EXTRA.includes(m.id)) { const x = { coop: 'coopClose', coopReq: 'coopNo' }[m.id], b = x && document.getElementById(x); if (b) b.click(); else m.classList.remove('on'); return; }
      api.back();
    },
    onMove: (e) => { api.moved(e); }, keys: () => (shot() ? [['R', 'لف الكاميرا'], ['LT RT', 'تبعيد وتقريب'], ['✚', 'وقت اليوم والفلتر والباقي'], ['A', 'صوّر أو اختر'], ['B', 'رجوع للعبة']] : playing() && !api.vr() ? padKeys() : null), get help() { return !api.vr(); },
    leaving: () => api.save()
  };
}

/* ---------- اهتزاز اليد (haptics.js يناديه بدل اهتزاز الجوال) ---------- */
export const padBuzz = (kind, k = 1) => { if (!padOn()) return false; const v = { tap: [0, 0.18, 22], ok: [0.08, 0.3, 40], start: [0.35, 0.5, 130], pick: [0.12, 0.55, 95], hit: [0.75, 0.45, 170], soft: [0.18, 0.12, 70] }[kind] || [0.1, 0.2, 30]; P.rumble(v[0] * k, v[1] * k, v[2]); return true; };
