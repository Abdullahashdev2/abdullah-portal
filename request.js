/* ✨ «اطلب عالمك»: نموذج بسيط (بدون دفع) ← مسودة تنلعب على طول ← الطلب يوصل Firestore (requests/)
   الطلب يحمل «مسودة العالم» كملف بيانات جاهز، فنقدر نبدأ منه (tools/requests-pull.mjs) */
import { genWorld, LOOKS, GOALS, LEVELS } from './apps/ninja-worlds/worldgen.js';
import { checkWorld } from './apps/ninja-worlds/worldcheck.js';

const $ = (s) => document.querySelector(s);
const FORM_KEY = 'nw_req_form', DRAFT_KEY = 'nw_draft_world', LAST_KEY = 'nw_req_last';
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

/* 🔔 تنبيه فوق ومعه ✕ */
let tT = 0;
function toast(t, ms = 4200) { const el = $('#toast'); el.querySelector('span').textContent = t; el.hidden = false; requestAnimationFrame(() => el.classList.add('on')); clearTimeout(tT); tT = setTimeout(hideToast, ms); }
function hideToast() { const el = $('#toast'); el.classList.remove('on'); setTimeout(() => { if (!el.classList.contains('on')) el.hidden = true; }, 400); }
$('#toast button').onclick = hideToast;

/* ---------- بناء الخيارات ---------- */
const looksEl = $('#looks');
for (const [k, L] of Object.entries(LOOKS)) {
  const lab = document.createElement('label'); lab.className = 'look';
  lab.style.background = `linear-gradient(160deg, ${L.art[0]}, ${L.art[1]} 60%, ${L.art[2]})`;
  lab.innerHTML = '<input type="radio" name="look" /><span class="ico"></span><span class="nm"></span>';
  lab.querySelector('input').value = k; lab.querySelector('.ico').textContent = L.ico; lab.querySelector('.nm').textContent = L.nm;
  looksEl.appendChild(lab);
}
const goalsEl = $('#goals');
for (const [k, G] of Object.entries(GOALS)) {
  const lab = document.createElement('label'); lab.className = 'chip';
  lab.innerHTML = '<input type="checkbox" name="goal" /><span></span>';
  lab.querySelector('input').value = k; lab.querySelector('span').textContent = G.ico + ' ' + G.nm;
  goalsEl.appendChild(lab);
}
for (const [k, t] of Object.entries(LEVELS)) { const o = document.createElement('option'); o.value = k; o.textContent = t; $('#level').appendChild(o); }

const FIELDS = ['forName', 'age', 'worldName', 'level', 'story', 'endMsg', 'plan', 'phone'];
function read() {
  const o = {}; for (const f of FIELDS) o[f] = $('#' + f).value;
  o.look = (document.querySelector('input[name=look]:checked') || {}).value || 'day';
  o.goals = [...document.querySelectorAll('input[name=goal]:checked')].map((i) => i.value);
  o.guardian = $('#guardian').checked; o.original = $('#original').checked;
  return o;
}
function fill(o) {
  for (const f of FIELDS) if (o[f] != null && $('#' + f)) $('#' + f).value = o[f];
  const lk = document.querySelector(`input[name=look][value="${CSS.escape(o.look || 'sunset')}"]`); if (lk) lk.checked = true;
  document.querySelectorAll('input[name=goal]').forEach((i) => { i.checked = (o.goals || ['gems', 'key']).includes(i.value); });
}
let saved = {}; try { saved = JSON.parse(store.get(FORM_KEY) || '{}') || {}; } catch (e) {}
fill(saved);
/* 🎁 70.2 من صفحة الهدية: ?plan=world#name=سارة يعبّي الاسم والباقة (الاسم حروف ومسافات بس)
   S-015: الاسم بعد # (ما يوصل للسيرفر)، ونمسحه من شريط العنوان بعد ما نقراه. ?name= القديم يشتغل بعد */
{ const q = new URLSearchParams(location.search), hs = new URLSearchParams(location.hash.replace(/^#/, '')), nm = (hs.get('name') || q.get('name') || '').replace(/[^\p{L}\p{M} ]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16), pl = q.get('plan');
  if (nm) $('#forName').value = nm;
  if (pl && [...$('#plan').options].some((o) => o.value === pl)) $('#plan').value = pl;
  if (hs.has('name') || q.has('name')) { try { q.delete('name'); const s2 = q.toString(); history.replaceState(history.state, '', location.pathname + (s2 ? '?' + s2 : '')); } catch (e) { } } }

/* ---------- 🎴 بطاقة اللعبة (تتحدّث مع كل تغيير) ---------- */
const AGE = { '4-6': '٤–٦', '7-9': '٧–٩', '10-12': '١٠–١٢', '13+': '١٣+', adult: 'كبار', all: 'العائلة' };
let D = null;
function render() {
  const o = read(); store.set(FORM_KEY, JSON.stringify({ ...o, guardian: undefined, original: undefined }));
  D = genWorld({ name: o.worldName, forName: o.forName, look: o.look, goals: o.goals, level: o.level, story: o.story, endMsg: o.endMsg });
  const who = D.for || 'البطل', T = (s) => String(s || '').replace(/\{name\}/g, who), L = LOOKS[D.theme];
  $('#gArt').style.background = `linear-gradient(160deg, ${L.art[0]}, ${L.art[1]} 55%, ${L.art[2]})`;
  $('#gIco').textContent = L.ico; $('#gName').textContent = T(D.name); $('#gSub').textContent = L.nm + (D.for ? ' · لـ' + D.for : '');
  const gems = D.pieces.filter((p) => p.t === 'gem').length, foes = D.pieces.filter((p) => p.t === 'enemy').length;
  const meta = [LEVELS[o.level] || '', '👤 ' + (AGE[o.age] || ''), '💎 ' + AR(gems)].concat(foes ? ['👻 ' + AR(foes)] : []);
  $('#gMeta').replaceChildren(...meta.map((t) => Object.assign(document.createElement('span'), { textContent: t })));
  $('#gStory').textContent = D.story.intro.map(T).join('\n');
  $('#gMis').replaceChildren(...D.missions.map((m, i) => Object.assign(document.createElement('li'), { textContent: AR(i + 1) + ') ' + T(m.text) + (m.t === 'gems' ? ' (' + AR(m.n) + ')' : '') })));
  $('#cntStory').textContent = AR(o.story.length) + '/' + AR(300); $('#cntEnd').textContent = AR(o.endMsg.length) + '/' + AR(140); $('#cntName').textContent = AR(o.worldName.length) + '/' + AR(40);
}
$('#form').addEventListener('input', render); $('#form').addEventListener('change', render);
render();

/* 🎮 جرّب المسودة: نحفظها بنفس المتصفح واللعبة تفتحها بـ ?w=draft */
const PLAN = { touch: 'نخصّص عالم موجود: اسم البطل، الألوان، ورسالة خاصة. التسليم يومين.', world: 'عالم جديد كامل داخل «عالم العوالم» + فيديو تعريفي + تدريب + ٨ طلبات تعديل خلال شهر. التسليم ٣ أيام عمل.', game: 'لعبة مستقلة لها رابط خاص. التسليم أسبوع–أسبوعين.', org: 'لعبة تعليمية أو تسويقية بشعاركم. نتواصل معكم للتفاصيل.', try: 'تبي تشوف الفكرة بس؟ تمام — نراجع طلبك ونرد عليك.' };
const planInfo = () => { $('#planInfo').textContent = PLAN[$('#plan').value] || ''; };
$('#plan').addEventListener('change', planInfo); planInfo();
/* 📱 بالجوال: زر «جرّب» ثابت تحت، ويختفي لما تكون البطاقة أو زر الإرسال قدّامك */
const fab = $('#tryFab'), seen = new Set();
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => { for (const e of es) e.isIntersecting ? seen.add(e.target) : seen.delete(e.target); fab.classList.toggle('off', seen.size > 0); });
  io.observe($('#tryBtn')); io.observe($('#sendBtn'));
}
fab.onclick = () => $('#tryBtn').click();
$('#tryBtn').onclick = () => {
  const errs = checkWorld(D); if (errs.length) { toast('⚠️ ' + errs[0]); return; }
  store.set(DRAFT_KEY, JSON.stringify(D));
  if (store.get(DRAFT_KEY) == null) { toast('⚠️ المتصفح مانع الحفظ (وضع خاص؟) — جرّب من متصفح عادي'); return; }
  location.href = 'apps/ninja-worlds/?w=draft';
};

/* ---------- 📨 الإرسال (Firebase) ---------- */
const cfg = (window.PORTAL || {}).firebase || {};
let A = null, F = null, auth = null, db = null, user = null;
const msg = (t, cls = '') => { const m = $('#sendMsg'); m.textContent = t || ''; m.className = 'msg' + (cls ? ' ' + cls : ''); };
const sendBtn = $('#sendBtn');
function authUi() {
  $('#authBox').hidden = !!user || !auth;
  $('#who').textContent = user ? '👤 ' + (user.displayName || user.email || '') : '';
  sendBtn.textContent = user ? '📨 أرسل الطلب' : '🔐 سجّل دخول وأرسل الطلب';
}
async function initFb() {
  if (!cfg.apiKey) { msg('الإرسال مو مفعّل بهالنسخة — تقدر تجرّب المسودة بس.'); sendBtn.disabled = true; return; }
  const base = 'https://www.gstatic.com/firebasejs/10.12.2/';
  const [{ initializeApp }, a, f] = await Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-firestore.js')]);
  A = a; F = f; const app = initializeApp(cfg); auth = A.getAuth(app); db = F.getFirestore(app); auth.languageCode = 'ar';
  A.getRedirectResult(auth).catch(() => {});
  A.onAuthStateChanged(auth, (u) => { user = u; authUi(); if (u) loadMine(); else $('#mineCard').hidden = true; });
  authUi();
}
initFb().catch((e) => { console.warn('firebase', e); msg('ما قدرنا نوصل للنظام — تأكد من الإنترنت.', 'bad'); });

$('#googleBtn').onclick = async () => {
  if (!auth) return; const prov = new A.GoogleAuthProvider(); prov.setCustomParameters({ prompt: 'select_account' });
  try { await A.signInWithPopup(auth, prov); }
  catch (e) { if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') return A.signInWithRedirect(auth, prov); if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') toast('⚠️ ما زبط الدخول، جرّب مرة ثانية'); }
};

const clean = (s, max) => String(s || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
$('#form').addEventListener('submit', async (e) => {
  e.preventDefault(); const o = read();
  if (!o.goals.length) { msg('اختر نوع مغامرة واحد على الأقل (الخطوة ٣).', 'bad'); return; }
  if (!o.guardian || !o.original) { msg('لازم تأكّد الخانتين تحت (ولي الأمر + فكرة أصلية).', 'bad'); return; }
  const phone = o.phone.replace(/[\s-]/g, ''); if (phone && !/^\+?\d{7,15}$/.test(phone)) { msg('رقم الجوال غير صحيح (أرقام بس).', 'bad'); return; }
  if (!auth) { msg('النظام ما اشتغل — تأكد من الإنترنت.', 'bad'); return; }
  if (!user) { msg('سجّل دخول أول (عشان نقدر نرسل لك عالمك) — بالأزرار فوق.', ''); $('#authBox').hidden = false; $('#googleBtn').focus(); return; }
  const last = Number(store.get(LAST_KEY) || 0); if (Date.now() - last < 60000) { msg('أرسلت طلب قبل شوي ✋ انتظر دقيقة.', 'bad'); return; }
  const errs = checkWorld(D); if (errs.length) { msg('⚠️ ' + errs[0], 'bad'); return; }
  const doc = {
    v: 1, uid: user.uid, email: clean(user.email, 120), name: clean(user.displayName, 60),
    forName: D.for, age: clean(o.age, 10), worldName: clean(o.worldName, 40), look: D.theme, goals: o.goals.slice(0, 4), level: clean(o.level, 10),
    story: clean(o.story, 300), endMsg: clean(o.endMsg, 140), plan: clean(o.plan, 10), phone,
    guardian: true, original: true, status: 'new', createdAt: F.serverTimestamp(), draft: JSON.stringify(D),
  };
  sendBtn.disabled = true; msg('⏳ نرسل…');
  try {
    const ref = await F.addDoc(F.collection(db, 'requests'), doc);
    store.set(LAST_KEY, String(Date.now()));
    $('#reqId').textContent = ref.id.slice(0, 6).toUpperCase(); $('#form').hidden = true; fab.hidden = true; $('#doneCard').hidden = false; msg('');
    window.scrollTo({ top: 0, behavior: 'smooth' }); loadMine();
  } catch (err) {
    console.warn('request', err);
    if (err.code === 'permission-denied') msg('⚠️ استقبال الطلبات يتجهّز للحين (قواعد السيرفر ما تفعّلت). اختياراتك محفوظة بجهازك — جرّب بعدين.', 'bad');
    else msg('⚠️ ما وصل الطلب — تأكد من الإنترنت وجرّب مرة ثانية.', 'bad');
  } finally { sendBtn.disabled = false; }
});
$('#againBtn').onclick = () => { fab.hidden = false; $('#doneCard').hidden = true; $('#form').hidden = false; $('#guardian').checked = false; $('#original').checked = false; window.scrollTo({ top: 0, behavior: 'smooth' }); };

/* 🎮 عالمك الجاهز: نقراه من Firestore (worlds/{id} — القواعد تعطيه لصاحبه بس) ونسلّمه للعبة */
async function playWorld(wid) {
  try {
    const s = await F.getDoc(F.doc(db, 'worlds', wid)); if (!s.exists()) { toast('⚠️ العالم مو جاهز للحين'); return; }
    const W = JSON.parse(s.data().json || 'null'), errs = checkWorld(W); if (errs.length) { toast('⚠️ ' + errs[0]); return; }
    store.set('nw_world_' + wid, JSON.stringify(W)); location.href = 'apps/ninja-worlds/?w=' + wid;
  } catch (e) { console.warn('world', e); toast(e.code === 'permission-denied' ? '🔒 هذا العالم مو لحسابك — ادخل بنفس الحساب اللي طلبت فيه' : '⚠️ ما قدرنا نجيب العالم — تأكد من الإنترنت'); }
}

/* ---------- 📋 طلباتي (حالتها يحدّثها فريقنا) ---------- */
const ST = { new: ['📨 وصل', '#334155'], review: ['👀 نراجعه', '#78350f'], building: ['🛠️ نبنيه', '#1e3a8a'], ready: ['✅ جاهز', '#14532d'], closed: ['📁 مقفل', '#3f3f46'] };
async function loadMine() {
  if (!user || !db) return;
  try {
    const snap = await F.getDocs(F.query(F.collection(db, 'requests'), F.where('uid', '==', user.uid)));
    const list = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => ((b.createdAt && b.createdAt.toMillis && b.createdAt.toMillis()) || 0) - ((a.createdAt && a.createdAt.toMillis && a.createdAt.toMillis()) || 0));
    $('#mineCard').hidden = !list.length;
    $('#mine').replaceChildren(...list.slice(0, 20).map((r) => {
      const row = document.createElement('div'); row.className = 'req';
      const L = LOOKS[r.look] || LOOKS.day, s = ST[r.status] || ST.new;
      const info = document.createElement('div'); const b = document.createElement('b'); b.textContent = L.ico + ' ' + (r.worldName || (r.forName ? 'عالم ' + r.forName : 'عالمي الخاص'));
      const sm = document.createElement('small'); sm.textContent = '#' + r.id.slice(0, 6).toUpperCase() + (r.createdAt && r.createdAt.toDate ? ' · ' + r.createdAt.toDate().toLocaleDateString('ar-SA') : '');
      info.append(b, sm);
      /* الرابط يحطه فريقنا لما يجهز — نقبل بس روابط عالم العوالم */
      if (r.status === 'ready' && typeof r.world === 'string' && /^req-[a-z0-9]{1,30}$/.test(r.world)) { const a = document.createElement('a'); a.href = '#'; a.textContent = ' 🎮 العب عالمك'; a.onclick = (e) => { e.preventDefault(); playWorld(r.world); }; info.append(a); }
      const st = document.createElement('span'); st.className = 'st'; st.textContent = s[0]; st.style.background = s[1];
      row.append(info, st); return row;
    }));
  } catch (e) { console.warn('mine', e); }
}
