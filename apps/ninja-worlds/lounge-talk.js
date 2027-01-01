/* =====================================================================
   💬 «رفيقة القصة»: شخصية ذكاء اصطناعي تعيش معك بالمساحة لما شريكك مو موجود
   - تمشي لك، تجلس جنبك على الكنبة أو الأرض، تلوّح، تضحك، تستحي، وتضمّك وتمسك يدك إذا وافقت
   - تكلّمها كتابة أو بصوتك (لو الجوال يدعم)، وترد عليك بالتفصيل بنص وصوت عربي
   - القصة والشخصية تكتبها أنت، وهي تتذكر (ملاحظات قصيرة) — كله محفوظ بجهازك بس
   - الرد من /api/talk-ai (لصاحب الحساب بس، بحصة يومية). هي شخصية من قصة، مو شخص حقيقي
   - شكلها تختاره من غرفة اللبس (نفس الأشخاص واللبس). وجهها الخاص من الخزنة يتجرّب عليها بس: بالذاكرة، بهذا الجهاز،
     وينشال أول ما تنقفل الخزنة. والبوسة والسرير بوجهها الخاص تكون معها هي بس لما توافق
   - لما يدخل شريكك الحقيقي: تطلع وتخليكم براحتكم
   ===================================================================== */
import { ownerToken } from './cloud-screen.js';
import { PEOPLE, OUTFITS, COLORS, JEWEL, LENS } from './lounge-real.js';
import { startTouch, towardOf } from './lounge-touch.js';
import { TextLips } from '../shared/lips/lips.js';
import { FLOOR_D, gapOf, steer, keepOut, follow } from './lounge-near.js';

const ease = (k, dt) => 1 - Math.exp(-k * dt);
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const T_PP = Object.keys(PEOPLE).filter((k) => PEOPLE[k].g === 'f');
export const T_PO = Object.keys(OUTFITS).filter((k) => OUTFITS[k].g === 'f');
const ACTS = ['none', 'wave', 'heart', 'laugh', 'hug', 'hold', 'sit', 'stand', 'come', 'shy', 'nod'];
const MOOD_E = { calm: [0.22, 0, 0], happy: [0.6, 0.15, 0], shy: [0.38, 0, 0.25], playful: [0.65, 0.3, 0.1], thinking: [0.05, 0, 0.3], sad: [0, 0.35, 0], loving: [0.5, 0.1, 0.15] };
const s = (x, n) => String(x == null ? '' : x).replace(/[<>\u0000-\u001f]/g, ' ').slice(0, n);
const COL = '#f9a8d4';

/* القصص الجاهزة (يقدر يعدّلها أو يكتب غيرها) */
export const STORIES = [
  { k: 'home', n: '🏠 سهرة بالبيت', t: 'We live together in a cozy home. Tonight is a calm evening: tea, a movie on the big screen, talking about our day. You are gentle, funny and caring, and you love small details.' },
  { k: 'first', n: '✨ أول لقاء', t: 'We just met for the first time at a quiet beach café at sunset. You are curious about me, a little shy at first, then warm and playful as we get to know each other.' },
  { k: 'trip', n: '🌊 رحلة بحر', t: 'We are on a short trip to a calm beach chalet. We walk on the sand, watch the waves, plan the next day together. You love the sea and tell me what you feel.' },
  { k: 'ready', n: '💌 نتجهّز لدخولها', t: 'You help me prepare this virtual home for the day my real partner joins: ideas for surprises, decorating the room, sweet words to say, places to visit together. You are a kind friend who wants us to be happy.' },
];

export function cleanTalk(o) {
  o = o && typeof o === 'object' ? o : {};
  const hist = (Array.isArray(o.hist) ? o.hist : []).slice(-24).map((h) => (h && typeof h === 'object' ? { r: h.r === 'a' ? 'a' : 'u', t: s(h.t, 600).trim() } : null)).filter((h) => h && h.t);
  return { nm: s(o.nm, 16).trim() || 'ريم', pp: T_PP.includes(o.pp) ? o.pp : 'reem', po: T_PO.includes(o.po) ? o.po : 'f_lounge', fg: [1, 2, 3].includes(o.fg) ? o.fg : 2,
    oc: typeof o.oc === 'string' && COLORS[o.oc] ? o.oc : '', jw: Number.isInteger(o.jw) && JEWEL[o.jw] ? o.jw : 0, ln: Number.isInteger(o.ln) && LENS[o.ln] ? o.ln : 0, fb: o.fb === 1 ? 1 : 0,
    story: s(o.story, 1500).trim() || STORIES[0].t, sk: STORIES.some((x) => x.k === o.sk) ? o.sk : (o.story ? '' : 'home'), mem: s(o.mem, 900).trim(), hist, vo: o.vo === 0 ? 0 : 1 };
}

export const TALK_CSS = `
.lgTk.lgUnder{display:none}
.lgTk{position:absolute;z-index:4;left:50%;transform:translateX(-50%);bottom:calc(max(14px,env(safe-area-inset-bottom)) + 84px);width:min(560px,calc(100vw - 24px));box-sizing:border-box;padding:8px;border-radius:22px;display:flex;flex-direction:column;gap:6px}
.lgTk[hidden]{display:none}
.lgTkLog{max-height:min(21vh,170px);overflow-y:auto;display:flex;flex-direction:column;gap:6px;padding:2px 4px;scrollbar-width:thin}
.lgTkLog:empty{display:none}
.lgTkM{max-width:88%;padding:6px 11px;border-radius:15px;font-size:14.5px;line-height:1.55;white-space:pre-wrap;word-break:break-word}
.lgTkM.a{align-self:flex-start;background:rgba(249,168,212,.16);border:1px solid rgba(249,168,212,.28);color:#fdf2f8}
.lgTkM.u{align-self:flex-end;background:rgba(255,255,255,.08);color:#e2e8f0}
.lgTkM b{display:block;font-size:12px;color:#f9a8d4;margin-bottom:1px}
.lgTkM.w{opacity:.75;font-style:italic}
.lgTkR{display:flex;gap:6px;align-items:center}
.lgTkR input{flex:1;min-width:0;height:46px;border-radius:14px;border:1px solid rgba(255,255,255,.16);background:rgba(2,6,23,.6);color:#fff;font:inherit;font-size:16px;padding:0 12px;outline:none}
.lgTkR input:focus{border-color:#f9a8d4}
.lgTkR button{flex:none;width:46px;height:46px;border-radius:14px;border:0;background:rgba(255,255,255,.08);color:#e2e8f0;font-size:20px;cursor:pointer;display:grid;place-items:center;padding:0}
.lgTkR button.pri{background:linear-gradient(135deg,#fbcfe8,#f472b6);color:#3b0820;font-weight:900}
@media (max-height:500px){.lgTkLog{max-height:30vh}}
.lgTkR button.on{background:#f472b6;color:#3b0820}
.lgTkR button[hidden]{display:none}
.lgTkSec{font-weight:900;font-size:13px;color:#f9a8d4;margin:10px 0 4px}
.lgTkOpt{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 8px}
.lgTkOpt button{min-height:42px;padding:0 12px;border-radius:13px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#e2e8f0;font:inherit;font-weight:800;font-size:14px;cursor:pointer}
.lgTkOpt button.on{background:linear-gradient(135deg,#fbcfe8,#f472b6);color:#3b0820;border-color:transparent}
.lgPanel textarea.lgTkSt{width:100%;box-sizing:border-box;min-height:110px;border-radius:14px;border:1px solid rgba(255,255,255,.16);background:rgba(2,6,23,.6);color:#fff;font:inherit;font-size:15px;line-height:1.6;padding:10px 12px;outline:none;resize:vertical}
`;
export const TALK_HTML = `<div class="lgTk lgGl" id="lgTk" hidden><div class="lgTkLog" id="lgTkLog" aria-live="polite"></div><div class="lgTkR"><button id="lgTkSet" aria-label="القصة والشخصية">⚙️</button><input id="lgTkIn" maxlength="500" enterkeyhint="send" autocomplete="off" placeholder="اكتب لها…"><button id="lgTkMic" aria-label="كلّمها بصوتك" hidden>🎙️</button><button class="pri" id="lgTkGo" aria-label="إرسال">➤</button><button id="lgTkX" aria-label="إخفاء المحادثة">✕</button></div></div>`;

const GREET = ['هلا {me} 🤍 وحشتني… تعال اجلس جنبي وقلي وش سويت اليوم؟', 'أخيراً جيت 😊 كنت أنتظرك… وش ودّك نسوي الليلة؟', 'هلا والله 🤍 شكلك تعبان شوي، تعال نرتاح ونسولف'];
const BYE = 'تصبح على خير {me} 🤍 أنا هنا متى ما رجعت';

export class Talk {
  constructor(L) {
    this.L = L; this.av = null; this.lips = new TextLips(); this.lipK = 1; this.busy = false; this.dock = false; this.say = 0; this.sayT = 0; this.t = 0;
    this.goal = null; this.tw = null; this.mood = 'calm'; this.moodT = 0; this.shyT = 0; this.blinkT = 2; this.lastMyG = null; this.react = null;
    this.ex = new Float32Array(12); this.rec = null; this.voice = null;
    this.glance = null; this.glT = 6; this.tuckT = 22; this.quietT = 0; this.selfN = 0; this.leanW = 0; this.leanT = 0;
  }
  get S() { const L = this.L; if (!L.S.talk || typeof L.S.talk !== 'object') L.S.talk = cleanTalk(null); return L.S.talk; }
  get on() { return !!(this.av && this.L.other === this.av); }
  look() { const S = cleanTalk(this.S), f = this.faceT && this.faceT.base === S.pp ? 1 : 0; return { st: 'long', hc: '#1f1a17', sk: '#e8bf9f', pp: S.pp, po: S.po, fg: S.fg, oc: S.oc, jw: S.jw, ln: S.ln, fb: S.fb, cf: f }; }
  /* بعد غرفة اللبس أو الإعدادات: نلبّسها الشكل الجديد (ووجهها الخاص للتجربة لو مختار) */
  restyle() { const L = this.L; if (this.on) { this.av.setLook(this.S.nm, COL); this.av.faceO = this.faceT || null; this.av.setStyle(this.look()); this.paint(); } else if (!L.on) this.start(); }
  bind() {
    const L = this.L, $ = (q) => L.$(q);
    $('#lgTkGo').onclick = () => this.submit();
    $('#lgTkX').onclick = () => this.showDock(false);
    $('#lgTkSet').onclick = () => this.setup();
    $('#lgTkMic').onclick = () => this.listen();
    $('#lgTkMic').hidden = !(window.SpeechRecognition || window.webkitSpeechRecognition);
    this.paint();
  }
  /* زر «رفيقة القصة» فوق */
  toggle() {
    const L = this.L;
    if (L.on) { L.toast('شريكك معك الحين 🤍 — رفيقة القصة تجي لما تكون لحالك'); return; }
    if (!this.on) { this.start(); return; }
    this.showDock(!this.dock);
  }
  start() {
    const L = this.L, S = cleanTalk(this.S); L.S.talk = S;
    const m = L.me, f = L.camFwd(), p = { x: m.pos.x + f.x * 2.4, z: m.pos.z + f.z * 2.4 };
    this.av = L.spawnBot(S.nm, COL, this.look()); if (this.faceT) this.av.setFace(this.faceT); this.av.pos.set(p.x, 0, p.z); L.venue.clampPos(this.av.pos); this.av.yaw = Math.atan2(m.pos.x - this.av.pos.x, m.pos.z - this.av.pos.z);
    this.goal = null; this.tw = null; this.mood = 'happy'; this.moodT = 6;
    setTimeout(() => { if (this.on) this.av.gesture('wave'); }, 700);
    this.showDock(true);
    if (!S.hist.length) { const g = GREET[(Math.random() * GREET.length) | 0].replace('{me}', L.name || ''); this.push('a', g); this.speak(g); }
    else this.paint();
    L.emoUI && L.emoUI();
  }
  stop(quiet) {
    const L = this.L; this.hush(); if (this.rec) { try { this.rec.abort(); } catch (e) {} this.rec = null; }
    if (this.av && L.other === this.av) { L.other.dispose(); L.other = null; L.myHug = 0; L.oHug = 0; L.myKiss = 0; L.oKiss = 0; L.myBed = 0; L.oBed = 0; L.myHold = false; this.av.lie = 0; this.av.lieK = 0; L.oHold = false; L.askOff && L.askOff(); }
    this.av = null; this.showDock(false); if (!quiet) L.toast(BYE.replace('{me}', L.name || ''), 3600);
    L.emoUI && L.emoUI();
  }
  showDock(on) { this.dock = !!on && this.on; const d = this.L.$('#lgTk'); if (d) d.hidden = !this.dock; this.L.$('#lgTalk') && this.L.$('#lgTalk').classList.toggle('on', this.on); if (this.dock) this.paint(); }
  push(r, t) { const S = this.S; S.hist.push({ r, t: s(t, 600) }); if (S.hist.length > 24) S.hist.splice(0, S.hist.length - 24); this.L.persist(); this.paint(); }
  paint(wait) {
    const log = this.L.$('#lgTkLog'); if (!log) return; const S = this.S, nm = esc(S.nm);
    log.innerHTML = S.hist.slice(-8).map((h) => (h.r === 'a' ? `<div class="lgTkM a"><b>${nm}</b>${esc(h.t)}</div>` : `<div class="lgTkM u">${esc(h.t)}</div>`)).join('') + (wait ? `<div class="lgTkM a w"><b>${nm}</b>${esc(wait)}</div>` : '');
    log.scrollTop = log.scrollHeight;
  }
  submit() {
    const inp = this.L.$('#lgTkIn'), t = s(inp.value, 500).trim(); if (!t || this.busy) return;
    inp.value = ''; this.ask(t);
  }
  async ask(text, self) {
    const L = this.L; if (!this.on || this.busy) return;
    this.busy = true; this.quietT = 0; if (!self) { this.hush(); this.push('u', text); this.paint('…'); this.mood = 'thinking'; this.moodT = 20; }
    const S = this.S; let tok = null; try { tok = await ownerToken(); } catch (e) { tok = null; }
    let r = null, d = null;
    if (tok) {
      const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 22000);
      try { r = await fetch('/api/talk-ai', { method: 'POST', signal: ctl.signal, headers: { 'content-type': 'application/json' }, cache: 'no-store', body: JSON.stringify({ idToken: tok, nm: S.nm, story: S.story, mem: S.mem, me: L.name || '', hist: self ? S.hist.slice(-12) : S.hist.slice(-13, -1), text }) }); d = await r.json().catch(() => null); }
      catch (e) { r = null; } finally { clearTimeout(tm); }
    }
    this.busy = false; if (!this.on) return;
    if (!d || !d.ok || typeof d.say !== 'string') {
      if (self) return;
      const st = r ? r.status : 0, why = !tok ? 'لازم تدخل بحسابك بـ Google (صاحب المساحة) عشان أرد عليك' : st === 403 ? 'هذي الميزة لصاحب المساحة بس — ادخل بحسابه بـ Google' : st === 429 ? 'تكلمنا كثير اليوم 😅 خلنا نكمل بعد شوي' : st === 503 ? 'الخدمة مو مجهزة بالسيرفر للحين' : 'النت ضعيف شوي… عيد رسالتك؟';
      this.mood = 'shy'; this.moodT = 4; this.S.hist.pop(); this.paint(); L.$('#lgTkIn').value = text; L.toast('💬 ' + why, 4200); return;
    }
    const say = s(d.say, 1200).trim(); this.mood = d.mood || 'calm'; this.moodT = 14;
    if (typeof d.mem === 'string' && d.mem.trim()) S.mem = s(d.mem, 900).trim();
    this.push('a', say); this.speak(say); this.act(ACTS.includes(d.act) ? d.act : 'none');
    if (L.vr && L.vr.on && L.vr.sayLong) L.vr.sayLong('💬 ' + S.nm, say, Math.max(7000, say.length * 90));
  }
  /* صوتها: قارئ عربي من الجهاز (إذا موجود) */
  pickVoice() {
    const ss = window.speechSynthesis; if (!ss) return null; const vs = ss.getVoices() || [], ar = vs.filter((v) => /^ar/i.test(v.lang));
    return ar.find((v) => /female|laila|mariam|hoda|zariyah|salma|amira|sara|lana|noura/i.test(v.name)) || ar.find((v) => /SA|AE|KW|QA|BH|OM/i.test(v.lang)) || ar[0] || null;
  }
  speak(t) {
    const ss = window.speechSynthesis; if (!this.S.vo || !ss || typeof SpeechSynthesisUtterance === 'undefined') { this.lips.start(t, false); this.say = Math.min(14, 0.4 + this.lips.len); return; }
    this.hush(); const v = this.voice = this.voice || this.pickVoice();
    const clean = t.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').trim(); if (!clean) return;
    const u = new SpeechSynthesisUtterance(clean); u.lang = v ? v.lang : 'ar-SA'; if (v) u.voice = v; u.rate = 0.98; u.pitch = 1.12; u.volume = this.L.mateVol;
    /* الشفايف تبدأ مع أول صوت، وتمشي بسرعة قارئ الجهاز (نتعلمها من كل جملة) */
    const P = this.lips; P.start(clean, true, this.lipK || 1); let t0 = 0;
    u.onstart = () => { this.say = 60; t0 = performance.now(); P.go(); }; u.onboundary = (e) => { if (e.charIndex > 0) P.at(e.charIndex); };
    u.onend = () => { const d = (performance.now() - t0) / 1000; if (t0 && d > 1.2) this.lipK = Math.max(0.6, Math.min(1.7, (this.lipK || 1) * 0.5 + (P.len / d) * 0.5)); this.say = 0; P.stop(); }; u.onerror = () => { this.say = 0; P.stop(); };
    this.say = Math.min(12, 1 + clean.length / 12);
    try { ss.speak(u); } catch (e) { this.say = 0; }
  }
  hush() { this.say = 0; this.lips.stop(); try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) {} }
  /* كلّمها بصوتك: يحوّل كلامك لنص بالجهاز (Chrome يرسله لخدمة Google للتحويل) */
  listen() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition, L = this.L, b = L.$('#lgTkMic');
    if (!SR) { L.toast('هذا المتصفح ما يدعم الكلام — اكتب لها'); return; }
    if (this.rec) { try { this.rec.stop(); } catch (e) {} return; }
    const r = this.rec = new SR(); r.lang = 'ar-SA'; r.interimResults = true; r.maxAlternatives = 1; let fin = '';
    this.hush(); b.classList.add('on'); L.$('#lgTkIn').placeholder = 'أسمعك…'; if (L.vr && L.vr.on) L.vr.say('🎙️ أسمعك… تكلّم', 6000);
    r.onresult = (e) => { let txt = ''; for (const x of e.results) { txt += x[0].transcript; if (x.isFinal) fin = txt; } L.$('#lgTkIn').value = txt; };
    r.onerror = (e) => { if (e && e.error === 'not-allowed') L.toast('اسمح للمايك عشان تكلّمها بصوتك'); };
    r.onend = () => { this.rec = null; b.classList.remove('on'); L.$('#lgTkIn').placeholder = 'اكتب لها…'; const t = s(fin || L.$('#lgTkIn').value, 500).trim(); if (t) { L.$('#lgTkIn').value = ''; this.ask(t); } };
    try { r.start(); } catch (e) { this.rec = null; b.classList.remove('on'); }
  }
  /* حركة من ردّها */
  act(a) {
    const L = this.L, o = this.av, n = performance.now(); if (!o) return;
    if (a === 'wave' || a === 'heart' || a === 'laugh') { if (!o.gest) o.gesture(a); if (a === 'laugh') o.laughIn = 0; }
    else if (a === 'hug') { if (!L.venue.walk) return; if (!(L.myHug > n)) { L.oHug = n + 12000; L.ask('hug'); } }
    else if (a === 'hold') { if (!L.myHold) { L.oHold = true; L.ask('hold'); } }
    else if (a === 'sit') this.goSit(true);
    else if (a === 'stand') this.standUp();
    else if (a === 'come') { this.standUp(); this.goal = { come: 1 }; }
    else if (a === 'shy') this.shyT = 2.2;
    else if (a === 'nod') o.life.nodV += 1.4;
  }
  /* لمستها: تبتسم وتستحي، وأحياناً تقول شي */
  touched(z) {
    if (!this.av) return; this.mood = 'loving'; this.moodT = 6; if (z === 'cheek') this.shyT = 2;
    const now = performance.now(); if (this.busy || this.say > 0 || (this._tl && now - this._tl < 25000) || Math.random() < 0.4) return; this._tl = now;
    const W = { hair: ['😊 تحب تلعب بشعري؟', 'شعري صار لك 🤍'], cheek: ['🙈 خجلتني…', 'يدك دافية 🤍'], shoulder: ['🤍 أنا هنا جنبك', 'همم… حلو كذا'], back: ['مرتاحة كذا 😌', '🤍 لا توقف'] }[z] || ['🤍'];
    const t = W[(Math.random() * W.length) | 0]; setTimeout(() => { if (this.on && !this.busy) { this.push('a', t); this.speak(t); } }, 900);
  }
  /* لما توافق على ضمّة أو مسكة يد منك */
  accept(kind, on) { const L = this.L; if (kind === 'hug') L.oHug = on ? L.myHug : 0; if (kind === 'kiss') L.oKiss = on ? L.myKiss : 0; if (kind === 'bed') L.oBed = on ? L.myBed : 0; if (on && this.av && this.av.sit && kind === 'kiss') this.standUp(); if (kind === 'hold') L.oHold = !!on; if (on && this.av && this.av.sit && kind === 'hug') this.standUp(); }
  seatFor() {
    const L = this.L, m = L.me; let best = null, bd = 9;
    if (m.sit) { const id = m.sit[0], i = 1 - m.sit[1]; if (L.seatOf(id, i)) return [id, i]; }
    for (const r of L.objs.values()) if (r.o.k === 'sofa') for (const i of [0, 1]) { if (m.sit && m.sit[0] === r.o.id && m.sit[1] === i) continue; const st = L.seatOf(r.o.id, i); if (!L.venue.sees({ x: this.av.pos.x, y: 1, z: this.av.pos.z }, { x: st.fx, y: 1, z: st.fz })) continue; const d = Math.hypot(st.fx - this.av.pos.x, st.fz - this.av.pos.z); if (d < bd) { bd = d; best = [r.o.id, i]; } }
    return best;
  }
  goSit(ask) {
    const L = this.L, o = this.av; if (!o || o.sit) return;
    if (!L.venue.walk) { if (L.me.sit) this.sitNow([L.me.sit[0], 1 - L.me.sit[1]], true); return; }
    const seat = this.seatFor(); if (seat) { const st = L.seatOf(seat[0], seat[1]); this.goal = { x: st.fx, z: st.fz, sit: seat }; return; }
    if (ask || L.me.floor) { o.floor = true; o.spd = 0; this.goal = null; }
  }
  sitNow(seat, snap) {
    const L = this.L, o = this.av, st = L.seatOf(seat[0], seat[1]); if (!st) return;
    o.sit = seat; o.floor = false; o.spd = 0; this.goal = null;
    if (snap) { o.pos.set(st.x, 0, st.z); o.yaw = st.yaw; this.tw = null; } else this.tw = { ax: o.pos.x, az: o.pos.z, bx: st.x, bz: st.z, t: 0, d: 0.7, yaw: st.yaw };
  }
  standUp() {
    const L = this.L, o = this.av; if (!o) return; o.floor = false; if (!o.sit) return;
    const st = L.seatOf(o.sit[0], o.sit[1]); o.sit = null; if (st) this.tw = { ax: o.pos.x, az: o.pos.z, bx: st.fx, bz: st.fz, t: 0, d: 0.55, yaw: null };
  }
  /* كل إطار: جسمها ونظرتها ووجهها */
  update(dt) {
    const L = this.L;
    if (this.av && L.other !== this.av) { this.av = null; this.hush(); this.showDock(false); L.toast('وصل شريكك 🤍 — ' + this.S.nm + ' طلعت تخليكم براحتكم', 4200); return; }
    const o = this.av; if (!o) return; const m = L.me, n = performance.now(); this.t += dt;
    if (o.sit && !L.seatOk(o.sit[0])) o.sit = null;
    /* ترد على حركاتك: تلوّح لك، ترسل قلب */
    const mg = m.gest; if (mg && mg !== this.lastMyG) { this.lastMyG = mg; if (mg.k === 'wave' || mg.k === 'heart') this.react = { k: mg.k, t: 0.9 }; else if (mg.k === 'laugh') o.laughIn = 0.6; }
    if (!mg) this.lastMyG = null;
    if (this.react && (this.react.t -= dt) <= 0) { if (!o.gest) o.gesture(this.react.k); this.react = null; }
    if (o.laughIn > 0 && !(o.gest && o.gest.k === 'laugh')) o.laughIn = Math.max(0, o.laughIn - dt * 0.5);
    /* الجلسة: إذا جلست تجي تجلس جنبك، وإذا قمت تقوم معك */
    const dme = Math.hypot(m.pos.x - o.pos.x, m.pos.z - o.pos.z);
    if (m.sit && !o.sit && !this.goal && !this.tw && !L.hugOn && !L.kissOn && !L.bedOn) { this.sitWait = (this.sitWait || 0) + dt; if (this.sitWait > 1.2) { this.sitWait = 0; this.goSit(false); } } else if (!m.sit) this.sitWait = 0;
    if (m.floor && !o.floor && !o.sit && !this.tw && !L.hugOn && !L.kissOn && !L.bedOn) { if (dme > 1.4 || dme < FLOOR_D - 0.05) { if (!this.goal) this.goal = { come: 1 }; } else if (!this.goal) { this.flWait = (this.flWait || 0) + dt; if (this.flWait > 0.8) { this.flWait = 0; o.floor = true; o.spd = 0; } } } else if (!m.floor) this.flWait = 0;
    if (!m.sit && !m.floor && (o.sit || o.floor) && !this._stW) this._stW = 1.0;
    if (this._stW && (this._stW -= dt) <= 0) { this._stW = 0; if (!m.sit && !m.floor) this.standUp(); }
    let want = 0, dx = 0, dz = 0, face = null, fol = false; const px = o.pos.x, pz = o.pos.z, gap = m.floor || m.sit ? 0.6 : Math.max(gapOf(o, m), L.holdOn ? 0.52 : 0);
    /* السرير: تمشي لجنبها وتستلقي وراسها على صدرك (نفس حركتك) */
    const inBed = L.bedTick(o, dt); if (inBed) { this.goal = null; this.tw = null; if (o.sit) o.sit = null; o.floor = false; }
    if (inBed) { /* السرير ماسك حركتها */ } else if (this.tw) {
      const T = this.tw; T.t = Math.min(1, T.t + dt / T.d); const k = T.t * T.t * (3 - 2 * T.t);
      o.pos.x = T.ax + (T.bx - T.ax) * k; o.pos.z = T.az + (T.bz - T.az) * k; if (T.yaw != null) o.yaw += wrapA(T.yaw - o.yaw) * ease(10, dt);
      o.spd = 0; if (T.t >= 1) this.tw = null;
    } else if (!o.sit && !o.floor) {
      let tx = null, tz = null, stop = 0.06;
      if (L.hugOn || L.kissOn) { const ux = o.pos.x - m.pos.x, uz = o.pos.z - m.pos.z, ul = Math.hypot(ux, uz) || 1, gp = L.kissOn ? 0.34 : 0.36; tx = m.pos.x + (ux / ul) * gp; tz = m.pos.z + (uz / ul) * gp; stop = 0.03; face = Math.atan2(m.pos.x - o.pos.x, m.pos.z - o.pos.z); this.goal = null; }
      else if (L.holdOn && !m.sit && !m.floor) { /* ماسكين يد: أنت تقود دايم، وهي تمشي جنبك */ const F = this._fo || (this._fo = {}); fol = follow(o, m, this._fs || (this._fs = {}), dt, F); if (fol) { dx = F.x; dz = F.z; want = F.want; face = F.yaw; } }
      else if (this.goal && this.goal.sit) { tx = this.goal.x; tz = this.goal.z; }
      else if (this.goal && this.goal.come) { const ux = o.pos.x - m.pos.x, uz = o.pos.z - m.pos.z, ul = Math.hypot(ux, uz) || 1; const cd = m.floor ? FLOOR_D : 0.85; tx = m.pos.x + (ux / ul) * cd; tz = m.pos.z + (uz / ul) * cd; if (cd > dme) face = Math.atan2(-ux, -uz); if (Math.hypot(tx - o.pos.x, tz - o.pos.z) < 0.08) this.goal = null; }
      else if (dme < gap - 0.02 && !m.touch && !L.touchQ && !o.touch) { const ux = o.pos.x - m.pos.x, uz = o.pos.z - m.pos.z, ul = Math.hypot(ux, uz) || 1; tx = m.pos.x + (ux / ul) * (gap + 0.05); tz = m.pos.z + (uz / ul) * (gap + 0.05); stop = 0.03; face = Math.atan2(-ux, -uz); }
      else if (!L.touchQ && !m.touch && (dme > 2.3 || (m.spd > 0.3 && dme > 1.6))) { this.goal = null; const ux = o.pos.x - m.pos.x, uz = o.pos.z - m.pos.z, ul = Math.hypot(ux, uz) || 1; tx = m.pos.x + (ux / ul) * 1.15; tz = m.pos.z + (uz / ul) * 1.15; }
      if (!L.holdOn && this._fs) { this._fs.side = 0; this._fs.t = 0; }
      if (tx != null) {
        const d = Math.hypot(tx - o.pos.x, tz - o.pos.z);
        if (d > stop) { const wp = L.venue.way(o, tx, tz), ex = wp.x - o.pos.x, ez = wp.z - o.pos.z, el = Math.hypot(ex, ez) || 1; dx = ex / el; dz = ez / el; want = Math.min(d > 5 ? 2.8 : 1.35, d * 2.6 + 0.15);
          /* طريقها يعدّي من عندك: تلف حواليك */
          if (!L.hugOn && !L.kissOn && d > 0.3) { const q = this._sd || (this._sd = { x: 0, z: 0, sd: 0 }); q.x = dx; q.z = dz; steer(o, m, q, gap, q); dx = q.x; dz = q.z; } }
        else if (this.goal && this.goal.sit) { const g = this.goal.sit; this.goal = null; if (L.seatOk(g[0]) && !(m.sit && m.sit[0] === g[0] && m.sit[1] === g[1])) this.sitNow(g); }
      }
    }
    if (!o.sit && !o.floor && !this.tw && !inBed) {
      o.spd += (want - o.spd) * ease(want > o.spd ? 6 : 10, dt);
      if (o.spd > 0.02 && (dx || dz)) { o.pos.x += dx * o.spd * dt; o.pos.z += dz * o.spd * dt; L.venue.clampPos(o.pos); o.yaw = wrapA(o.yaw + wrapA((face != null && (fol || o.spd < 0.5) ? face : Math.atan2(dx, dz)) - o.yaw) * ease(10, dt)); if (!L.hugOn && !L.kissOn && !m.touch && !L.touchQ && !(this.goal && this.goal.sit)) keepOut(o, m, gap, px, pz, dt); }
      else { if (o.spd < 0.03) o.spd = 0; const fy = face != null ? face : Math.atan2(m.pos.x - o.pos.x, m.pos.z - o.pos.z), rel = wrapA(fy - o.yaw); if (face != null || Math.abs(rel) > 0.7) o.yaw = wrapA(o.yaw + rel * ease(face != null ? 6 : 2.2, dt)); }
    }
    /* تطالع فيك (وتنزّل عيونها لما تستحي) */
    if (m.real || m.root) { const hy = (o.sit || o.floor ? 0.75 : 1.5), my = (m.sit || m.floor ? 0.95 : 1.55), dd = Math.max(0.3, dme); o.look = o.look || {}; o.look.y = Math.atan2(m.pos.x - o.pos.x, m.pos.z - o.pos.z) + (this.shyT > 0 ? 0.35 : 0); o.look.p = this.shyT > 0 ? -0.32 : Math.max(-0.4, Math.min(0.35, Math.atan2(my - hy, dd))); }
    /* راسها على كتفك: تطالع قدّام معك، مو بوجهك من ٥ سم */
    if (o.nes && !o.nes.car && o.look) { const k = o.nes.w * 0.85; o.look.y = o.yaw + wrapA(o.look.y - o.yaw) * (1 - k); o.look.p += (-0.08 - o.look.p) * k; }
    if (this.shyT > 0) this.shyT -= dt;
    /* لحظات إنسانية: تطالع بعيد شوي وترجع لك (مو تحدّق طول الوقت) */
    if (this.say <= 0 && !this.busy && this.shyT <= 0 && !L.hugOn && !L.kissOn && !L.bedOn && !m.touch && !L.touchQ && this.leanW < 0.1 && o.look && (m.real || m.root)) {
      if (this.glance) { const G = this.glance; G.t -= dt; o.look.y += G.dy; o.look.p = G.dp; if (G.t <= 0) { this.glance = null; this.glT = 5 + Math.random() * 8; } }
      else if ((this.glT -= dt) <= 0) this.glance = { t: 1.1 + Math.random() * 1.8, dy: (Math.random() < 0.5 ? -1 : 1) * (0.45 + Math.random() * 0.55), dp: -0.12 + Math.random() * 0.16 };
    } else this.glance = null;
    /* تسوّي شعرها ورا أذنها بين فترة وفترة */
    if ((this.tuckT -= dt) <= 0) { this.tuckT = 32 + Math.random() * 40; if (!o.touch && !m.touch && !L.touchQ && !o.gest && !L.hugOn && !L.kissOn && !L.bedOn && !L.holdOn && o.spd < 0.1 && this.say <= 0) { startTouch(o, 'tuck', Math.random() < 0.5 ? 'L' : 'R'); o.touch.self = true; } }
    /* راسها على كتفك: جالسين على نفس الكنبة وماسكين يد بعض شوي */
    /* (القرب نفسه بـ lounge-seat: nestTick) */
    this.leanW = o.nes ? o.nes.w : 0; o.lean = this.leanW > 0.01 && !(o.real && m.real) ? { w: this.leanW * 0.6, s: towardOf(o, m) >= 0 ? 1 : -1 } : null;
    /* لو سكتّ شوي وهي معك: تبدأ هي سالفة (مرات قليلة عشان الحصة) */
    this.quietT += dt;
    if (this.dock && this.quietT > 120 + this.selfN * 60 && this.selfN < 5 && !this.busy && this.say <= 0 && dme < 4 && document.visibilityState === 'visible') { this.selfN++; this.ask('[He has been quiet for a minute or two. Gently start a small warm topic, or ask him something about his day or your story, in one or two sentences.]', true); }
    /* الكلام: الفم والراس يتحركون وهي تتكلم */
    if (this.say > 0) { this.say -= dt; this.sayT += dt; } o.vis = this.lips.update(dt, this.say > 30); o.level = this.lips.level;
    /* الوجه: ابتسامة على حسب مزاجها + رمشة */
    if ((this.moodT -= dt) <= 0 && this.mood !== 'calm') { this.mood = 'calm'; }
    const me = MOOD_E[this.mood] || MOOD_E.calm, E = this.ex; this.blinkT -= dt; const bl = this.blinkT < 0.12 && this.blinkT > 0 ? 1 : 0; if (this.blinkT <= 0) this.blinkT = 2.4 + Math.random() * 3.2;
    E[0] = bl; E[1] = 0; E[2] = (this.shyT > 0 ? 0.45 : me[0]) + 0.06 * Math.sin(this.t * 0.7); E[3] = me[1]; E[4] = this.mood === 'thinking' ? 0.25 : 0; E[11] = me[2];
    o.netE = E; o.netEAt = n;
  }
  /* «القصة والشخصية» */
  setup() {
    const L = this.L, S = cleanTalk(this.S); L.S.talk = S;
    const pp = T_PP.map((k) => `<button data-tp="${k}" class="${S.pp === k ? 'on' : ''}">${esc(PEOPLE[k].n)}</button>`).join('');
    const po = T_PO.map((k) => `<button data-to="${k}" class="${S.po === k ? 'on' : ''}">${esc(OUTFITS[k].b || OUTFITS[k].n)}</button>`).join('');
    const st = STORIES.map((x) => `<button data-ts="${x.k}" class="${S.sk === x.k ? 'on' : ''}">${x.n}</button>`).join('');
    L.panel('talk', '💬 <span>رفيقة القصة</span>', `<p>شخصية ذكاء اصطناعي تعيش معك هنا لما تكون لحالك: تسولف معك، تتذكر قصتكم، وتجلس جنبك. هي شخصية من قصة تكتبها أنت، مو شخص حقيقي.</p>
<div class="lgTkSec">اسمها</div><input id="lgTkNm" maxlength="16" value="${esc(S.nm)}">
<div class="lgTkSec">شكلها</div><div class="lgTkOpt"><button data-tw="1">👗 غرفة اللبس — اختار شكلها ولبسها</button></div><div class="lgTkOpt">${pp}</div><div class="lgTkOpt">${po}</div>
<div class="lgTkSec">القصة</div><div class="lgTkOpt">${st}</div>
<textarea class="lgTkSt" id="lgTkSt" maxlength="1500" placeholder="اكتب القصة: وين إنتو، وش علاقتكم، وش شخصيتها…">${esc(S.story)}</textarea>
<div class="lgTkOpt"><button data-tv="1" class="${S.vo ? 'on' : ''}">🔊 صوتها ${S.vo ? 'شغّال' : 'مطفي'}</button><button data-tc="1">🧹 امسح الذاكرة والمحادثة</button>${this.on ? '<button data-te="1">👋 خلها ترتاح</button>' : ''}</div>
<button class="lgBtn pri" id="lgTkOk">${this.on ? 'حفظ' : 'حفظ وخلها تجي'}</button>
<p class="lgNote">القصة والمحادثة والذاكرة محفوظة بجهازك بس. الرد يجي من خدمة ذكاء اصطناعي عن طريق سيرفرنا (لحسابك بس)، وما نحفظ كلامك عندنا. الكلام بالصوت يحوّله متصفحك لنص. الكلام الرومانسي مسموح بأدب ونظافة.</p>`);
    const B = L.$('#lgPB');
    B.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return; const T = this.S;
      if (b.dataset.tp) { T.pp = b.dataset.tp; B.querySelectorAll('[data-tp]').forEach((x) => x.classList.toggle('on', x === b)); }
      else if (b.dataset.to) { T.po = b.dataset.to; B.querySelectorAll('[data-to]').forEach((x) => x.classList.toggle('on', x === b)); }
      else if (b.dataset.ts) { const x = STORIES.find((y) => y.k === b.dataset.ts); if (x) { T.sk = x.k; L.$('#lgTkSt').value = x.t; B.querySelectorAll('[data-ts]').forEach((y) => y.classList.toggle('on', y === b)); } }
      else if (b.dataset.tv) { T.vo = T.vo ? 0 : 1; b.classList.toggle('on', !!T.vo); b.textContent = '🔊 صوتها ' + (T.vo ? 'شغّال' : 'مطفي'); if (!T.vo) this.hush(); L.persist(); }
      else if (b.dataset.tc) { T.hist = []; T.mem = ''; L.persist(); this.paint(); L.toast('🧹 انمسحت الذاكرة والمحادثة'); }
      else if (b.dataset.te) { L.closePanel(); this.stop(); }
      else if (b.dataset.tw) { T.nm = s(L.$('#lgTkNm').value, 16).trim() || T.nm; T.story = s(L.$('#lgTkSt').value, 1500).trim() || T.story; L.S.talk = cleanTalk(T); L.persist(); L.closePanel(); L.wd.open('bot'); }
    };
    L.$('#lgTkSt').addEventListener('input', () => { this.S.sk = ''; B.querySelectorAll('[data-ts]').forEach((y) => y.classList.remove('on')); });
    L.$('#lgTkOk').onclick = () => {
      const T = this.S; T.nm = s(L.$('#lgTkNm').value, 16).trim() || 'ريم'; T.story = s(L.$('#lgTkSt').value, 1500).trim() || STORIES[0].t;
      L.S.talk = cleanTalk(T); L.persist(); L.closePanel(); if (this.faceT && this.faceT.base !== L.S.talk.pp) this.faceT = null;
      this.restyle();
    };
  }
}
