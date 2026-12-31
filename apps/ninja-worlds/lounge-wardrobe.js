// غرفة اللبس: مانيكان حي على منصة عرض. تختار الشخص بالاسم واللبس (أنيق، كاجوال، البيت والبجايم)،
// تلفّه بإصبعك، تقرّب على وجهه، وتضغط عليه يتفاعل (يلوّح، يضحك، يلتفت). «البسه» ينقله لشخصيتك وشريكك يشوفه على طول.
// يرسم بنفس رسّام المساحة (ما نفتح سياق رسم ثاني)، والمساحة تكمل شغلها (الصوت والاتصال) وهو مفتوح.
import * as THREE from 'three';
import { PEOPLE, OUTFITS, CATS, PEOPLE_K, OUTFITS_K, DEF_OUT, COLORS, COLORS_K, FIGS, JEWEL, LENS, outfitName, overSwap, composeReal, loadMotion } from './lounge-real.js';
import { faceFromFile, readFaceFile, clearFace, vaultOpen, vaultSave, vaultDel, VPW_MIN } from './lounge-myface.js';
import { cleanTalk } from './lounge-talk.js';

const CSS = `
.lgWd{position:absolute;inset:0;z-index:40;display:none}
.lgWd.on{display:block}
#lg.lgWdOpen>*:not(canvas):not(#lgWd):not(#lgToast){visibility:hidden}
.lgWdS{position:absolute;inset:0;touch-action:none;cursor:grab}
.lgWdS:active{cursor:grabbing}
.lgWdTop{position:absolute;top:0;left:0;right:0;display:flex;gap:8px;align-items:center;padding:max(10px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) 0 max(12px,env(safe-area-inset-left));pointer-events:none;z-index:2}
.lgWdTop>*{pointer-events:auto}
.lgWdT{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;height:48px;padding:0 16px;border-radius:16px}
.lgWdT b{font-size:16px;font-weight:900;color:#fde68a}
.lgWdT span{font-size:13.5px;color:#cbd5e1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lgWdH{position:absolute;left:50%;transform:translateX(-50%);top:calc(max(10px,env(safe-area-inset-top)) + 58px);padding:7px 14px;border-radius:999px;font-size:13.5px;color:#e2e8f0;white-space:nowrap;pointer-events:none;transition:opacity .6s;z-index:2}
.lgWdH.off{opacity:0}
.lgWdP{position:absolute;z-index:2;left:max(10px,env(safe-area-inset-left));right:max(10px,env(safe-area-inset-right));bottom:max(10px,env(safe-area-inset-bottom));max-height:46%;display:flex;flex-direction:column;border-radius:22px;padding:10px 12px;box-sizing:border-box}
.lgWdTabs{display:flex;gap:6px;margin-bottom:8px;flex:none}
.lgWdTabs button{flex:1;height:44px;border-radius:14px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:#e2e8f0;font-weight:900;font-size:15.5px;cursor:pointer}
.lgWdTabs button.on{background:linear-gradient(135deg,#fef3c7,#fbbf24);color:#1a1205;border-color:transparent}
.lgWdL{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;-webkit-overflow-scrolling:touch;padding:2px}
.lgWdG{font-size:13px;font-weight:800;color:#94a3b8;margin:6px 2px 6px}
.lgWdC{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
.lgWdC button{display:flex;align-items:center;gap:10px;min-height:56px;padding:6px 12px;border-radius:15px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:#f8fafc;cursor:pointer;text-align:right;min-width:0}
.lgWdC button i{width:22px;height:22px;border-radius:50%;flex:none;box-shadow:inset 0 0 0 2px rgba(255,255,255,.25)}
.lgWdC button span{display:flex;flex-direction:column;min-width:0}
.lgWdC button b{font-size:15.5px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lgWdC button small{font-size:12.5px;color:#cbd5e1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lgWdC button.on{border-color:#fbbf24;background:rgba(251,191,36,.16);box-shadow:0 0 0 2px rgba(251,191,36,.35) inset}
.lgWdK{display:flex;gap:6px;margin:2px 0 8px;flex-wrap:wrap}
.lgWdK button{height:38px;padding:0 14px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#e2e8f0;font-weight:800;font-size:14px;cursor:pointer}
.lgWdK button.on{background:#e2e8f0;color:#0f172a}
.lgWdWho{flex:none;margin:0 0 8px}.lgWdWho[hidden]{display:none}.lgWdWho button{flex:1}
.lgWdSec{font-size:13px;font-weight:800;color:#cbd5e1;margin:10px 2px 6px}
.lgWdMf{display:flex;gap:8px;align-items:stretch;margin-bottom:4px}
.lgWdMf>button{flex:1;min-height:54px;border-radius:14px;border:1px dashed rgba(251,191,36,.55);background:rgba(251,191,36,.08);color:#fde68a;font-weight:900;font-size:15px;cursor:pointer;padding:6px 12px}
.lgWdMf>button.on{border-style:solid;background:rgba(251,191,36,.2);box-shadow:0 0 0 2px rgba(251,191,36,.35) inset}
.lgWdMf>button.x{flex:0 0 auto;border-style:solid;border-color:rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#e2e8f0;font-size:13px}
.lgWdMf small{display:block;font-size:12px;font-weight:700;color:#e2e8f0;opacity:.8}
.lgWdDl{position:absolute;inset:0;z-index:6;display:none;align-items:center;justify-content:center;background:rgba(5,6,12,.6);padding:16px}
.lgWdDl.on{display:flex}
.lgWdDl form{width:min(380px,100%);display:flex;flex-direction:column;gap:10px;padding:18px;border-radius:20px;background:rgba(17,20,32,.96);border:1px solid rgba(251,191,36,.3);box-shadow:0 18px 50px rgba(0,0,0,.5)}
.lgWdDl h3{margin:0;font-size:18px;color:#fde68a}.lgWdDl p{margin:0;font-size:14px;line-height:1.6;color:#cbd5e1}
.lgWdDl input{height:48px;border-radius:12px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#fff;font-size:17px;padding:0 12px;direction:ltr;text-align:right}
.lgWdDl input[hidden]{display:none}.lgWdDl .lgRow{display:flex;gap:8px}.lgWdDl .lgRow button{flex:1}
.lgWdDl .er{color:#fca5a5;font-weight:800;min-height:1em}
.lgWdO{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:4px}
.lgWdO button{width:40px;height:40px;border-radius:50%;border:2px solid rgba(255,255,255,.22);cursor:pointer;padding:0;position:relative}
.lgWdO button.on{border-color:#fbbf24;box-shadow:0 0 0 3px rgba(251,191,36,.45)}
.lgWdO button.org{background:conic-gradient(#e8d5c4,#9c92a8,#6a4430,#4fae7f,#e8d5c4);font-size:0}
.lgWdO button:focus-visible,.lgWdK button:focus-visible{outline:3px solid #fde68a;outline-offset:2px}
.lgWdF{flex:none;display:flex;gap:8px;margin-top:8px}
.lgWdF .lgBtn{margin:0;min-height:52px}
.lgWdF .lgBtn.pri{flex:2}
.lgWdF .lgBtn:not(.pri){flex:1}
.lgWdW{position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);padding:10px 18px;border-radius:999px;font-weight:800;font-size:15px;color:#fde68a;pointer-events:none;opacity:0;transition:opacity .3s;z-index:2}
.lgWdW.on{opacity:1}
@media (orientation:landscape) and (min-width:700px){.lgWdP{left:max(12px,env(safe-area-inset-left));right:auto;top:calc(max(10px,env(safe-area-inset-top)) + 58px);width:min(430px,46vw);max-height:none}}
@media (orientation:landscape) and (max-height:460px){.lgWdTabs button{height:38px}.lgWdC button{min-height:46px}.lgWdF .lgBtn{min-height:44px}.lgWdH{display:none}.lgWdC{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (min-width:1600px) and (min-height:900px){.lgWdP{width:520px}.lgWdT b{font-size:22px}.lgWdT span{font-size:18px}.lgWdTabs button{height:58px;font-size:20px}.lgWdC button{min-height:72px}.lgWdC button b{font-size:20px}.lgWdC button small{font-size:16px}.lgWdK button{height:50px;font-size:18px}.lgWdF .lgBtn{min-height:66px}.lgWdH{font-size:18px}}
`;
const X = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const ZOOM = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5M11 8.5v5M8.5 11h5"/></svg>';
const ease = (k, dt) => 1 - Math.exp(-k * dt), clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);

function grad(stops, w = 4, h = 256) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, h);
  for (const [o, col] of stops) g.addColorStop(o, col); x.fillStyle = g; x.fillRect(0, 0, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function radial(inner, outer, s = 128) {
  const c = document.createElement('canvas'); c.width = c.height = s; const x = c.getContext('2d'), g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, inner); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, s, s); return new THREE.CanvasTexture(c);
}

/* المانيكان: الشخص بلبسه، يتنفس ويتحرك بلقطات حقيقية، يرمش، ويلتفت شوي لك */
class Manq {
  constructor(c, C) {
    this.c = c; this.obj = c.obj; this.bones = {}; this.head = null;
    this.obj.traverse((o) => { if (o.isBone) this.bones[o.name] = o; if (o.isMesh) { o.frustumCulled = false; if (o.morphTargetDictionary) this.head = o; if (/_lash$/.test(o.name) && o.material.alphaTest > 0) o.material.alphaToCoverage = true; } });
    this.root = this.obj.getObjectByName('Bip01'); this.obj.updateMatrixWorld(true);
    const a = this.bones.Bip01_L_Foot, b = this.bones.Bip01_R_Foot; this.ank0 = a && b ? Math.min(a.getWorldPosition(_v).y, b.getWorldPosition(_v2).y) - this.obj.getWorldPosition(_v2).y : 0.08;
    this.hd = this.bones.Bip01_Head; this.headY = this.hd ? this.hd.getWorldPosition(_v).y : 1.6;
    this.t = 0; this.bl = 0; this.blT = 2; this.sm = 0.12; this.smT = 0.12; this.gy = 0; this.mix = null; this.left = 0; this.k = '';
    if (C) this.motion(C);
  }
  motion(C) {
    this.C = C; this.mix = new THREE.AnimationMixer(this.obj); this.acts = {};
    const names = new Set(); for (const k in C) for (const t of C[k].tracks) names.add(t.name.split('.')[0]);
    this.anim = [...names].map((n) => this.bones[n]).filter(Boolean); this.svQ = this.anim.map((b) => b.quaternion.clone()); this.svP = this.root.position.clone();
    this.play(['idle2', 'idle3', 'idle4'][(Math.random() * 3) | 0], 0.01);
  }
  play(k, fade = 0.45, once = false) {
    if (!this.mix || !this.C[k]) return; let a = this.acts[k]; if (!a) a = this.acts[k] = this.mix.clipAction(this.C[k]);
    a.reset(); a.enabled = true; a.setEffectiveWeight(1); a.setEffectiveTimeScale(1);
    if (once) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } else a.setLoop(THREE.LoopRepeat, Infinity);
    if (this.cur && this.cur !== a) a.crossFadeFrom(this.cur, fade, true); else a.fadeIn(fade);
    a.play(); this.cur = a; this.k = k; this.left = once ? a.getClip().duration - 0.5 : 6 + Math.random() * 6; this.once = once;
  }
  /* لمسة: يلوّح أو يضحك أو يلتفت حوله أو يرتّب شعره، ويبتسم */
  react() {
    const opts = ['wave', 'laugh1', 'look', 'hair'].filter((k) => this.C && this.C[k] && k !== this.k);
    if (opts.length) this.play(opts[(Math.random() * opts.length) | 0], 0.35, true);
    this.smT = 0.85; this.smHold = 2.2;
  }
  update(dt, camPos) {
    this.t += dt;
    if (this.mix) {
      for (let i = 0; i < this.anim.length; i++) this.anim[i].quaternion.copy(this.svQ[i]);
      this.root.position.copy(this.svP);
      if ((this.left -= dt) <= 0) this.play(['idle1', 'idle2', 'idle3', 'idle4', 'idle5'].filter((k) => k !== this.k)[(Math.random() * 4) | 0], this.once ? 0.5 : 0.9);
      this.mix.update(dt);
      for (let i = 0; i < this.anim.length; i++) this.svQ[i].copy(this.anim[i].quaternion);
      this.svP.copy(this.root.position);
      /* الرجل أطول من رجل اللقطة: نرفع الجذر بنفس الفرق */
      if (this.c.ry) this.root.position.add(this.c.ry);
      /* الرجلين على المنصة */
      this.obj.updateMatrixWorld(true); const oy = this.obj.getWorldPosition(_v2).y;
      const ya = this.bones.Bip01_L_Foot.getWorldPosition(_v).y - oy, yb = this.bones.Bip01_R_Foot.getWorldPosition(_v).y - oy;
      this.gy += (clamp(this.ank0 - Math.min(ya, yb), -0.12, 0.12) - this.gy) * ease(8, dt);
      this.root.parent.getWorldScale(_v); this.root.position.y += this.gy / Math.max(1e-6, _v.y);
    }
    /* يلتفت براسه شوي لك (لين ٣٥ درجة) */
    if (this.hd && camPos) {
      this.obj.updateMatrixWorld(true); this.hd.getWorldPosition(_v); _v2.copy(camPos).sub(_v); _v2.y = 0;
      const fw = _v.set(0, 0, 1).applyQuaternion(this.obj.getWorldQuaternion(_q)); fw.y = 0;
      let a = Math.atan2(fw.x * _v2.z - fw.z * _v2.x, fw.x * _v2.x + fw.z * _v2.z); a = -clamp(a, -1.2, 1.2) * 0.42;
      this.hy = (this.hy || 0) + (a - (this.hy || 0)) * ease(3, dt);
      /* لفّة حول المحور الرأسي للعالم، محوّلة لإحداثيات أب الراس (الرقبة مايلة) */
      this.hd.parent.getWorldQuaternion(_q).invert(); _v.copy(UP).applyQuaternion(_q); _q.setFromAxisAngle(_v, this.hy); this.hd.quaternion.premultiply(_q); this.hd.updateMatrixWorld(true);
    }
    /* رمش وابتسامة */
    if ((this.blT -= dt) <= 0) { this.blT = 2.4 + Math.random() * 3.2; this.blink = 0.16; }
    if (this.blink > 0) { this.blink -= dt; this.bl = Math.sin(clamp(1 - this.blink / 0.16, 0, 1) * Math.PI); } else this.bl = 0;
    if (this.smHold > 0) { this.smHold -= dt; if (this.smHold <= 0) this.smT = 0.12; }
    this.sm += (this.smT - this.sm) * ease(4, dt);
    const H = this.head; if (H) { const D = H.morphTargetDictionary, I = H.morphTargetInfluences, set = (n, v) => { if (D[n] !== undefined) I[D[n]] = clamp(v, 0, 1); };
      set('AK_09_EyeBlinkLeft', this.bl); set('AK_10_EyeBlinkRight', this.bl); set('AU_12_LipCornerPuller', this.sm * 0.9); set('AU_06_CheekRaiser', this.sm * 0.6);
      set('AK_44_MouthSmileLeft', this.sm * 0.3); set('AK_45_MouthSmileRight', this.sm * 0.3); set('AK_19_EyeSquintLeft', this.sm * 0.3); set('AK_20_EyeSquintRight', this.sm * 0.3); }
  }
  dispose() {
    if (this.mix) { this.mix.stopAllAction(); this.mix.uncacheRoot(this.obj); }
    this.obj.removeFromParent(); for (const m of this.c.mats) m.dispose(); for (const s of this.c.skels) s.dispose(); for (const g of this.c.geos || []) g.dispose();
  }
}

export class Wardrobe {
  constructor(L) { this.L = L; this.on = false; this.tab = 'p'; this.cat = 'home'; this.who = 'me'; }
  /* الرفيقة الذكية تتلبّس من هنا بعد (لما تكون لحالك) */
  get botOK() { const L = this.L; return !!(L.talk && !L.on); }
  initSel() {
    const L = this.L;
    if (this.who === 'bot') {
      const T = cleanTalk(L.S.talk), ft = L.talk.faceT && L.vaultFO === L.talk.faceT ? L.talk.faceT : null;
      this.sel = { pp: ft ? ft.base : T.pp, po: T.po, fg: T.fg, oc: T.oc, cf: 0, cv: ft ? 1 : 0, jw: T.jw, ln: T.ln, fb: T.fb };
    } else { const cur = L.lookObj(); this.sel = { pp: cur.pp || 'sultan', po: cur.po || DEF_OUT[PEOPLE[cur.pp || 'sultan'].g], fg: cur.fg || 0, oc: cur.oc || '', cf: cur.cf && L.myFaceO ? 1 : 0, jw: cur.jw || 0, ln: cur.ln || 0, fb: cur.fb || 0 }; }
    if (!OUTFITS[this.sel.po] || OUTFITS[this.sel.po].g !== PEOPLE[this.sel.pp].g) this.sel.po = DEF_OUT[PEOPLE[this.sel.pp].g];
    this.cat = OUTFITS[this.sel.po].c;
  }
  /* لو انقفلت الخزنة أو انحذف الوجه: ينشال من الرفيقة بعد */
  botFaceOff() { const T = this.L.talk; if (T && T.faceT && T.faceT !== this.L.vaultFO) { T.faceT = null; if (T.on) T.restyle(); } }
  /* الرسم يصير على نفس الكانفس؛ الواجهة فوقه */
  open(who) {
    const L = this.L; if (this.on) return; this.who = who === 'bot' && this.botOK ? 'bot' : 'me';
    if (!document.getElementById('lgWdCSS')) { const st = document.createElement('style'); st.id = 'lgWdCSS'; st.textContent = CSS; document.head.appendChild(st); }
    this.initSel();
    let el = this.el = L.root.querySelector('#lgWd');
    if (!el) {
      el = this.el = document.createElement('div'); el.id = 'lgWd'; el.className = 'lgWd';
      el.innerHTML = `<div class="lgWdS" id="lgWdS"></div>
<div class="lgWdTop"><button class="lgB lgGl" id="lgWdX" aria-label="رجوع">${X}</button><div class="lgWdT lgGl"><b>غرفة اللبس</b><span id="lgWdNm"></span></div><button class="lgB lgGl" id="lgWdZ" aria-label="قرّب على الوجه">${ZOOM}</button></div>
<div class="lgWdH lgGl" id="lgWdH">اسحب عشان تلفّه · اضغط عليه يتفاعل</div><div class="lgWdW lgGl" id="lgWdW">لحظة…</div>
<div class="lgWdP lgGl" id="lgWdP"><div class="lgWdK lgWdWho" id="lgWdWho"><button data-w="me">أنا</button><button data-w="bot">الرفيقة الذكية</button></div><div class="lgWdTabs" id="lgWdTb"><button data-t="p">الشخص</button><button data-t="o">اللبس</button></div><div class="lgWdL" id="lgWdL"></div>
<div class="lgWdF"><button class="lgBtn pri" id="lgWdOk">البسه ✓</button><button class="lgBtn" id="lgWdNo">رجوع</button></div></div>
<input type="file" id="lgWdFile" accept=".json,application/json" hidden>
<div class="lgWdDl" id="lgWdDl"><form id="lgWdDf" autocomplete="off"><h3 id="lgWdDt"></h3><p id="lgWdDp"></p><input type="password" id="lgWdD1" maxlength="128"><input type="password" id="lgWdD2" maxlength="128" placeholder="اكتبها مرة ثانية"><p class="er" id="lgWdDe"></p><div class="lgRow"><button class="lgBtn pri" type="submit" id="lgWdDy"></button><button class="lgBtn" type="button" id="lgWdDn">رجوع</button></div></form></div>`;
      L.root.appendChild(el);
      const $ = (s) => el.querySelector(s);
      $('#lgWdX').onclick = () => this.close(); $('#lgWdNo').onclick = () => this.close(); $('#lgWdOk').onclick = () => this.apply();
      $('#lgWdZ').onclick = () => { this.zT = this.zT > 0.5 ? 0 : 1; };
      $('#lgWdTb').onclick = (e) => { const b = e.target.closest('button'); if (b) { this.tab = b.dataset.t; this.list(); } };
      $('#lgWdL').onclick = (e) => this.pickFrom(e);
      $('#lgWdWho').onclick = (e) => { const b = e.target.closest('button'); if (!b || b.dataset.w === this.who) return; this.who = b.dataset.w === 'bot' && this.botOK ? 'bot' : 'me'; this.initSel(); this.tab = 'p'; this.list(); this.show(); };
      /* ملف الوجه الخاص: يتحمّل ويتخزّن على هذا الجهاز بس */
      $('#lgWdFile').onchange = async (e) => {
        const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
        if (L.vaultOK) { this.vaultUp(await readFaceFile(f).catch(() => null)); return; }
        const fo = await faceFromFile(f).catch(() => null);
        if (!fo) { L.toast('😕 الملف هذا مو ملف وجه صحيح', 3200); return; }
        L.setMyFace(fo); const g = PEOPLE[fo.base].g, o = OUTFITS[this.sel.po] && OUTFITS[this.sel.po].g === g ? this.sel.po : DEF_OUT[g];
        this.sel = { ...this.sel, pp: fo.base, po: o, cf: 1 }; this.list(); this.show();
        L.toast('✨ وجهك الخاص انحفظ على جهازك بس — ما يطلع لأي مكان غير شريكك وقت الجلسة', 4200);
      };
      this.stage($('#lgWdS'));
    }
    this.$ = (s) => el.querySelector(s);
    this.build(); el.classList.add('on'); L.root.classList.add('lgWdOpen'); this.on = true; L.rimSet(); this.tab = 'p'; this.list(); this.show();
    this.$('#lgWdH').classList.remove('off'); clearTimeout(this._hT); this._hT = setTimeout(() => this.$('#lgWdH').classList.add('off'), 4500);
    L.send({ t: 'wd', on: 1 });
    requestAnimationFrame(() => { const b = this.$('#lgWdL .on') || this.$('#lgWdOk'); if (b) b.focus({ preventScroll: true }); });
  }
  studio() {
    try {
      const sc = new THREE.Scene(), bm = new THREE.MeshBasicMaterial({ color: 0x24202a, side: THREE.BackSide }), bx = new THREE.Mesh(new THREE.BoxGeometry(12, 8, 12), bm); sc.add(bx);
      const pm = new THREE.MeshBasicMaterial({ color: 0xffffff }), pg = new THREE.PlaneGeometry(3, 2);
      for (const [x, y, z, s, c] of [[-4, 2.5, 3, 1.4, 0xfff0e0], [4.5, 1.5, 2, 0.8, 0xe6eeff], [0, 3.9, 0, 1.2, 0xffffff], [2, 2, -5, 1, 0xcfe0ff]]) { const p = new THREE.Mesh(pg, pm.clone()); p.material.color.setHex(c).multiplyScalar(s * 2.2); p.position.set(x, y, z); p.lookAt(0, 1.2, 0); sc.add(p); }
      const pmr = new THREE.PMREMGenerator(this.L.R); this.envRT = pmr.fromScene(sc, 0.03); pmr.dispose(); this.scene.environment = this.envRT.texture;
      sc.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
    } catch (e) { this.envRT = null; }
  }
  /* الجوال سحب ذاكرة الرسم ورجّعها: الانعكاس مرسوم، فنرسمه من جديد */
  relit() { if (!this.scene) return; const o = this.envRT; this.studio(); if (o) o.dispose(); }
  /* المسرح: خلفية ستوديو، منصة عرض بحافة منوّرة، ظل ناعم، وإضاءة ثلاثية (رئيسية دافية، تعبئة، وحافة باردة من ورا) */
  build() {
    const R = this.L.R; this.exp0 = R.toneMappingExposure; R.toneMappingExposure = 1.0;
    if (this.scene) return;
    const S = this.scene = new THREE.Scene(); this.disp = [];
    const bg = grad([[0, '#2a2433'], [0.55, '#17141d'], [1, '#08070a']]); S.background = bg; this.disp.push(bg);
    S.add(new THREE.HemisphereLight(0xfff1e4, 0x2b2420, 0.7));
    const key = new THREE.DirectionalLight(0xffe7cf, 2.3); key.position.set(-2.2, 3.4, 3.2); S.add(key);
    const fill = new THREE.DirectionalLight(0xdfe8ff, 0.7); fill.position.set(2.8, 1.6, 2.2); S.add(fill);
    const rim = new THREE.DirectionalLight(0xbfd4ff, 1.6); rim.position.set(1.2, 2.6, -3.2); S.add(rim);
    /* انعكاس ستوديو (صناديق ضوء) عشان البشرة والساتان يلمعون بشكل طبيعي */
    this.studio();
    const floorT = radial('rgba(90,80,100,0.55)', 'rgba(0,0,0,0)'); const floor = new THREE.Mesh(new THREE.CircleGeometry(4.5, 48), new THREE.MeshBasicMaterial({ map: floorT, transparent: true, depthWrite: false })); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.001; S.add(floor);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.7, 0.09, 72), new THREE.MeshStandardMaterial({ color: 0xece6dd, roughness: 0.28, metalness: 0.05 })); ped.position.y = 0.045; S.add(ped);
    const edge = new THREE.Mesh(new THREE.TorusGeometry(0.665, 0.008, 8, 96), new THREE.MeshBasicMaterial({ color: 0xffd9a0 })); edge.rotation.x = Math.PI / 2; edge.position.y = 0.088; S.add(edge);
    const shT = radial('rgba(0,0,0,0.55)', 'rgba(0,0,0,0)'); const sh = new THREE.Mesh(new THREE.CircleGeometry(0.5, 40), new THREE.MeshBasicMaterial({ map: shT, transparent: true, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.0905; S.add(sh);
    /* حلقة ضوء تطلع من المنصة لما يتبدل اللبس */
    const ring = this.ring = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 64, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); ring.position.y = 0.1; S.add(ring);
    this.disp.push(floorT, shT, floor.geometry, floor.material, ped.geometry, ped.material, edge.geometry, edge.material, sh.geometry, sh.material, ring.geometry, ring.material);
    this.stand = new THREE.Group(); this.stand.position.y = 0.09; S.add(this.stand);
    this.cam = new THREE.PerspectiveCamera(30, 1, 0.05, 60);
    this.yaw = 0.42; this.vy = 0; this.auto = true; this.z = 0; this.zT = 0; this.ringT = 1;
  }
  /* لمس المسرح: سحب = لف، ضغطة = تفاعل، إصبعين = تقريب (والعجلة بالكمبيوتر) */
  stage(st) {
    const P = new Map(); let d0 = 0, z0 = 0, moved = 0, lx = 0, lt = 0;
    st.addEventListener('pointerdown', (e) => { st.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; lx = e.clientX; lt = performance.now(); this.auto = false; this.vy = 0;
      if (P.size === 2) { const [a, b] = [...P.values()]; d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); z0 = this.zT; } });
    st.addEventListener('pointermove', (e) => { if (!P.has(e.pointerId)) return; const p = P.get(e.pointerId), dx = e.clientX - p[0], dy = e.clientY - p[1]; P.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
      if (P.size === 2) { const [a, b] = [...P.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d0 > 20) this.zT = clamp(z0 + (d - d0) / 260, 0, 1); return; }
      const n = performance.now(), w = st.clientWidth || 400; this.yaw += (dx / w) * Math.PI * 1.6; const dtt = Math.max(1, n - lt) / 1000; this.vy = ((e.clientX - lx) / w) * Math.PI * 1.6 / dtt; lx = e.clientX; lt = n; });
    const up = (e) => { if (!P.has(e.pointerId)) return; P.delete(e.pointerId); if (performance.now() - lt > 120) this.vy = 0; if (moved < 8 && this.mq) this.mq.react(); };
    st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
    st.addEventListener('wheel', (e) => { e.preventDefault(); this.zT = clamp(this.zT - e.deltaY / 600, 0, 1); }, { passive: false });
  }
  list() {
    const $ = this.$, sel = this.sel;
    $('#lgWdTb').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.t === this.tab));
    const bot = this.who === 'bot', wh = $('#lgWdWho'); wh.hidden = !this.botOK; wh.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.w === this.who));
    let h = '';
    if (this.tab === 'p') {
      for (const [g, lab] of bot ? [['f', 'نساء']] : [['m', 'رجال'], ['f', 'نساء']]) {
        h += `<div class="lgWdG">${lab}</div><div class="lgWdC">` + PEOPLE_K.filter((k) => PEOPLE[k].g === g).map((k) => `<button data-p="${k}" class="${k === sel.pp && !sel.cf && !sel.cv ? 'on' : ''}"><i style="background:#${PEOPLE[k].t}"></i><span><b>${PEOPLE[k].n}</b><small>${PEOPLE[k].d}</small></span></button>`).join('') + '</div>';
      }
      const L = this.L, fo = L.myFaceO;
      if (bot && L.vaultOK && L.vaultFO && PEOPLE[L.vaultFO.base].g === 'f') h = '<div class="lgWdSec">وجهها الخاص — تجربة 🔒</div><div class="lgWdMf">' + `<button data-cv="1" class="${sel.cv ? 'on' : ''}">✨ جرّب وجهها على الرفيقة<small>بهذا الجهاز بس، وينشال لما تقفل الخزنة</small></button>` + '</div>' + h;
      else if (bot && L.vaultOK) h = '<div class="lgWdSec">وجهها الخاص — تجربة 🔒</div><div class="lgWdMf"><button data-cvu="1">🔒 افتح الخزنة<small>عشان تجرّب وجهها على الرفيقة</small></button><button class="x" data-cfl="1">＋ ملف</button></div>' + h;
      else if (L.vaultOK) h = '<div class="lgWdSec">وجهها الخاص 🔒</div><div class="lgWdMf">' + (L.vaultFO ? `<button data-cv="1" class="${sel.cv ? 'on' : ''}">✨ وجهها الخاص<small>مفتوح على هذا الجهاز بس</small></button><button class="x" data-cvl="1">اقفل</button><button class="x" data-cvd="1">احذف</button>` : '<button data-cvu="1">🔒 افتح الخزنة<small>بكلمة سر الوجه</small></button><button class="x" data-cfl="1">＋ ملف</button>') + '</div>' + h;
      else h = '<div class="lgWdSec">وجهي الخاص</div><div class="lgWdMf">' + (fo ? `<button data-cf="1" class="${sel.cf ? 'on' : ''}">✨ وجهي الخاص<small>محفوظ على جهازك بس</small></button><button class="x" data-cfx="1">شيل الملف</button>` : '<button data-cfl="1">＋ حمّل ملف وجهك<small>يتخزّن على جهازك بس</small></button>') + '</div>' + h;
      h += '<div class="lgWdSec">القوام</div><div class="lgWdK">' + FIGS[PEOPLE[sel.pp].g].map((n, i) => `<button data-f="${i}" class="${i === sel.fg ? 'on' : ''}">${n}</button>`).join('') + '</div>';
    } else {
      const g = PEOPLE[sel.pp].g;
      h += '<div class="lgWdK" id="lgWdK">' + Object.keys(CATS).filter((c) => OUTFITS_K.some((k) => OUTFITS[k].g === g && OUTFITS[k].c === c)).map((c) => `<button data-c="${c}" class="${c === this.cat ? 'on' : ''}">${CATS[c]}</button>`).join('') + '</div><div class="lgWdC">';
      h += OUTFITS_K.filter((k) => OUTFITS[k].g === g && OUTFITS[k].c === this.cat).map((k) => `<button data-o="${k}" class="${k === sel.po ? 'on' : ''}"><i style="background:${OUTFITS[k].s}"></i><span><b>${OUTFITS[k].n}</b><small>${CATS[OUTFITS[k].c]}</small></span></button>`).join('') + '</div>';
      h += '<div class="lgWdSec">اللون' + (sel.oc ? ': ' + COLORS[sel.oc].n : ': الأصلي') + '</div><div class="lgWdO"><button data-k="" class="org' + (sel.oc ? '' : ' on') + '" aria-label="اللون الأصلي"></button>' + COLORS_K.map((k) => `<button data-k="${k}" class="${k === sel.oc ? 'on' : ''}" style="background:${COLORS[k].h}" aria-label="${COLORS[k].n}"></button>`).join('') + '</div>';
    }
    if (this.tab === 'o' && OUTFITS[sel.po].legs) h += '<div class="lgWdSec">الطول</div><div class="lgWdK">' + LENS.map((n, i) => `<button data-n="${i}" class="${i === (sel.ln || 0) ? 'on' : ''}">${n}</button>`).join('') + '</div>';
    if (this.tab === 'o' && OUTFITS[sel.po].sw) h += '<div class="lgWdSec">القماش</div><div class="lgWdK">' + ['عادي', 'واقعي'].map((n, i) => `<button data-b="${i}" class="${i === (sel.fb || 0) ? 'on' : ''}">${n}</button>`).join('') + '</div>';
    const ovs = this.tab === 'o' ? overSwap(sel.po) : null; if (ovs) h += '<div class="lgWdSec">فستان البحر</div><div class="lgWdK"><button data-ov="' + ovs.po + '">' + ovs.n + '</button></div>';
    if (this.tab === 'o' && PEOPLE[sel.pp].g === 'f') h += '<div class="lgWdSec">الإكسسوار</div><div class="lgWdK">' + JEWEL.map((n, i) => `<button data-j="${i}" class="${i === (sel.jw || 0) ? 'on' : ''}">${['', '💗 ', '💎 ', '✨ '][i]}${n}</button>`).join('') + '</div>';
    $('#lgWdL').innerHTML = h;
    $('#lgWdNm').textContent = (bot ? 'الرفيقة: ' : '') + (sel.cf ? 'وجهي الخاص' : sel.cv ? 'وجهها الخاص' + (bot ? ' (تجربة)' : '') : PEOPLE[sel.pp].n) + ' · ' + outfitName(sel.po, sel.oc);
    $('#lgWdOk').textContent = bot ? 'لبّس الرفيقة ✓' : sel.cv ? 'لبّسها إياه ✨' : 'البسه ✓';
  }
  pickFrom(e) {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.c) { this.cat = b.dataset.c; this.list(); return; }
    if (b.dataset.p && PEOPLE[b.dataset.p] && (this.who !== 'bot' || PEOPLE[b.dataset.p].g === 'f')) { const p = b.dataset.p, g = PEOPLE[p].g; let o = this.sel.po; if (OUTFITS[o].g !== g) { const same = OUTFITS_K.find((k) => OUTFITS[k].g === g && OUTFITS[k].c === OUTFITS[o].c); o = same || DEF_OUT[g]; } this.sel = { ...this.sel, pp: p, po: o, cf: 0, cv: 0 }; this.cat = OUTFITS[o].c; }
    else if (b.dataset.cvu) { this.vaultUnlock(); return; }
    else if (b.dataset.cvl) { this.L.vaultFO = null; this.botFaceOff(); this.sel = { ...this.sel, cv: 0 }; this.L.toast('🔒 انقفل — الوجه انمسح من ذاكرة الجهاز', 2600); }
    else if (b.dataset.cvd) { this.vaultRm(); return; }
    else if (b.dataset.cv && this.L.vaultFO) { const g = PEOPLE[this.L.vaultFO.base].g; let o = this.sel.po; if (OUTFITS[o].g !== g) o = DEF_OUT[g]; this.sel = { ...this.sel, pp: this.L.vaultFO.base, po: o, cf: 0, cv: 1 }; this.cat = OUTFITS[o].c; }
    else if (b.dataset.cfl) { this.$('#lgWdFile').click(); return; }
    else if (b.dataset.cfx) { clearFace(); this.L.setMyFace(null); if (this.sel.cf) this.sel = { ...this.sel, cf: 0 }; if (this.L.lookObj().cf) this.L.setMyLook({ cf: 0 }); this.L.toast('انشال ملف الوجه من هذا الجهاز', 2600); }
    else if (b.dataset.cf && this.L.myFaceO && this.who !== 'bot') { const fo = this.L.myFaceO, g = PEOPLE[fo.base].g; let o = this.sel.po; if (OUTFITS[o].g !== g) o = DEF_OUT[g]; this.sel = { ...this.sel, pp: fo.base, po: o, cf: 1 }; this.cat = OUTFITS[o].c; }
    else if (b.dataset.o && OUTFITS[b.dataset.o]) this.sel = { ...this.sel, po: b.dataset.o };
    else if (b.dataset.ov && OUTFITS[b.dataset.ov]) this.sel = { ...this.sel, po: b.dataset.ov };
    else if (b.dataset.f !== undefined && FIGS.f[+b.dataset.f]) this.sel = { ...this.sel, fg: +b.dataset.f };
    else if (b.dataset.k !== undefined && (b.dataset.k === '' || COLORS[b.dataset.k])) this.sel = { ...this.sel, oc: b.dataset.k };
    else if (b.dataset.j !== undefined && JEWEL[+b.dataset.j]) this.sel = { ...this.sel, jw: +b.dataset.j };
    else if (b.dataset.n !== undefined && LENS[+b.dataset.n]) this.sel = { ...this.sel, ln: +b.dataset.n };
    else if (b.dataset.b === '0' || b.dataset.b === '1') this.sel = { ...this.sel, fb: +b.dataset.b };
    else return;
    this.list(); this.show();
  }
  /* نركّب الاختيار ونبدّله على المنصة مع حلقة ضوء */
  show() {
    const { pp, po, fg, oc, cf, cv, jw, ln, fb } = this.sel, tok = (this.tok = (this.tok || 0) + 1), w = this.$('#lgWdW'), face = cf ? this.L.myFaceO : cv ? this.L.vaultFO : null;
    clearTimeout(this._wT); this._wT = setTimeout(() => { if (tok === this.tok) w.classList.add('on'); }, 250);
    Promise.all([composeReal(pp, po, { fg, oc, face, jw, ln, fb }), loadMotion(PEOPLE[pp].g).catch(() => null)]).then(([c, C]) => {
      if (tok !== this.tok || !this.on) { for (const m of c.mats) m.dispose(); for (const s of c.skels) s.dispose(); for (const g of c.geos || []) g.dispose(); return; }
      w.classList.remove('on'); clearTimeout(this._wT);
      if (this.mq) this.mq.dispose();
      this.mq = new Manq(c, C); this.stand.add(this.mq.obj); this.ringT = 0;
    }).catch((e) => { console.warn('wardrobe', e); if (tok === this.tok) { w.textContent = 'ما قدرنا نحمّله — جرّب مرة ثانية'; w.classList.add('on'); } });
  }
  apply() {
    const L = this.L, { pp, po, fg, oc } = this.sel, jw = this.sel.jw || 0, ln = this.sel.ln || 0, fb = this.sel.fb || 0, cf = this.sel.cf && L.myFaceO ? 1 : 0;
    /* الرفيقة الذكية: شكلها ينحفظ بجهازك، ووجهها الخاص (لو اخترته) تجربة بالذاكرة بس */
    if (this.who === 'bot') {
      const fo = this.sel.cv && L.vaultFO ? L.vaultFO : null;
      L.S.talk = cleanTalk({ ...L.S.talk, pp: fo ? fo.base : pp, po, fg, oc, jw, ln, fb }); L.talk.faceT = fo; L.persist(); L.talk.restyle();
      if (this.mq) this.mq.react();
      L.toast('✨ الرفيقة لبست «' + outfitName(po, oc) + '» — ' + (fo ? 'بوجهها الخاص (تجربة بهذا الجهاز بس)' : PEOPLE[pp].n), 3600);
      setTimeout(() => this.close(), 650); return;
    }
    /* وجهها من الخزنة: ما نلبسه أنا — نعرضه عليها (هي توافق أو لا) باللبس اللي اخترته */
    if (this.sel.cv && L.vaultFO) { if (L.offerFace({ po, fg, oc, jw, ln, fb })) { if (this.mq) this.mq.react(); setTimeout(() => this.close(), 650); } return; }
    L.setMyLook({ pp, po, fg, oc, cf, jw, ln, fb });
    if (this.mq) this.mq.react();
    L.toast('✨ لبست «' + outfitName(po, oc) + '» — ' + (cf ? 'بوجهك الخاص' : PEOPLE[pp].n) + (L.other ? '، وشريكك يشوفه الحين' : ''), 3200);
    setTimeout(() => this.close(), 650);
  }
  key(e) {
    if (this.dlgOn) { if (e.type === 'keydown' && e.key === 'Escape') { e.preventDefault(); this.dlgEnd(null); } return true; }
    if (e.type !== 'keydown') return true;
    if (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'BrowserBack' || e.key === 'GoBack') { e.preventDefault(); this.close(); return true; }
    const inP = e.target && e.target.closest && e.target.closest('.lgWdP');
    if (/^Arrow/.test(e.key) && inP) {
      const bs = [...this.$('#lgWdP').querySelectorAll('button')].filter((b) => b.offsetParent), i = bs.indexOf(e.target), st = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : e.key === 'ArrowDown' ? 2 : -2;
      if (i >= 0) { e.preventDefault(); const b = bs[clamp(i + st, 0, bs.length - 1)]; b.focus(); b.scrollIntoView({ block: 'nearest' }); } return true;
    }
    if (e.key === 'ArrowLeft' && !e.target.closest('.lgWdP')) { this.yaw += 0.35; this.auto = false; }
    if (e.key === 'ArrowRight' && !e.target.closest('.lgWdP')) { this.yaw -= 0.35; this.auto = false; }
    if (e.key === 'Enter' && e.target === document.body && this.mq) this.mq.react();
    return true;
  }
  render(dt) {
    const R = this.L.R, cv = R.domElement, W = cv.clientWidth || 1, H = cv.clientHeight || 1, cam = this.cam;
    if (this.auto) this.yaw += dt * 0.22; else { this.yaw += this.vy * dt; this.vy *= Math.pow(0.04, dt); }
    this.z += (this.zT - this.z) * ease(6, dt);
    const mq = this.mq, hy = mq ? mq.headY : 1.6, z = this.z;
    cam.aspect = W / H;
    /* نحط الشخص بنص المساحة اللي فوق اللوحة (أو جنبها بالعرضي)، ونبعد الكاميرا لين الجسم كله يبان فيها */
    const pr = this.$('#lgWdP').getBoundingClientRect(), side = pr.height > H * 0.7, top = 62;
    const fv = Math.max(0.22, side ? (H - top) / H : (pr.top - top) / H), fh = side ? Math.max(0.3, (W - pr.right) / W) : 1;
    const needV = 2.12 + (0.46 - 2.12) * z, needH = 1.15 + (0.42 - 1.15) * z, tanH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const frust = Math.max(needV / fv, needH / (fh * cam.aspect)), dist = frust / (2 * tanH);
    const ty = 0.99 + (hy + 0.09 + 0.03 - 0.99) * z;
    cam.position.set(0, ty + 0.06 * (1 - z), dist); cam.lookAt(0, ty, 0);
    if (side) cam.setViewOffset(W, H, -pr.right / 2, -top / 2, W, H); else cam.setViewOffset(W, H, 0, (H - pr.top - top) / 2, W, H);
    cam.updateProjectionMatrix();
    if (mq) { mq.obj.rotation.y = this.yaw; mq.update(dt, cam.position); }
    if (this.ringT < 1) { this.ringT = Math.min(1, this.ringT + dt / 0.9); const t = this.ringT; this.ring.position.y = 0.1 + t * 1.9; this.ring.material.opacity = Math.sin(t * Math.PI) * 0.55; this.ring.scale.setScalar(1 - t * 0.25); } else this.ring.material.opacity = 0;
    R.render(this.scene, cam);
  }
  /* ===== 🔐 خزنة الوجه (صاحب المساحة بس) ===== */
  /* نافذة صغيرة: كلمة سر (مرة أو مرتين) أو تأكيد. ترجع النص، أو true للتأكيد، أو null */
  dlg({ title, note, pw = 0, yes }) {
    const $ = this.$, a = $('#lgWdD1'), b = $('#lgWdD2'), er = $('#lgWdDe');
    $('#lgWdDt').textContent = title; $('#lgWdDp').textContent = note; $('#lgWdDy').textContent = yes; er.textContent = '';
    a.value = ''; b.value = ''; a.hidden = !pw; b.hidden = pw !== 2; a.placeholder = pw === 2 ? 'كلمة سر جديدة (' + VPW_MIN + ' أحرف أو أكثر)' : 'كلمة سر الوجه';
    a.autocomplete = pw === 2 ? 'new-password' : 'current-password';
    $('#lgWdDl').classList.add('on'); this.dlgOn = true;
    requestAnimationFrame(() => (pw ? a : $('#lgWdDy')).focus());
    return new Promise((res) => {
      this._dlgRes = res;
      $('#lgWdDn').onclick = () => this.dlgEnd(null);
      $('#lgWdDf').onsubmit = (e) => {
        e.preventDefault();
        if (!pw) return this.dlgEnd(true);
        if (a.value.length < (pw === 2 ? VPW_MIN : 1)) { er.textContent = 'كلمة السر لازم ' + VPW_MIN + ' أحرف أو أكثر'; return; }
        if (pw === 2 && a.value !== b.value) { er.textContent = 'الكلمتين مو نفس بعض'; return; }
        this.dlgEnd(a.value);
      };
    });
  }
  dlgEnd(v) { this.$('#lgWdDl').classList.remove('on'); this.dlgOn = false; this.$('#lgWdD1').value = ''; this.$('#lgWdD2').value = ''; const r = this._dlgRes; this._dlgRes = null; if (r) r(v); }
  vaultMsg(e) { return { pw: '🔒 كلمة السر غلط', none: 'الخزنة فاضية — حمّل ملف الوجه (＋ ملف)', login: 'ادخل بحسابك بالبوابة أول', no: 'هذا مو حساب صاحب المساحة', slow: 'محاولات كثيرة — جرّب بعد شوي', setup: 'الخزنة مو شغالة: السيرفر ناقصه مفتاح قاعدة البيانات — حمّل ملف الوجه (＋ ملف) وينفتح لهالجلسة', big: 'الملف كبير على الخزنة', bad: '😕 الملف بالخزنة مو سليم' }[e] || 'ما قدرنا نوصل للسيرفر — جرّب مرة ثانية'; }
  busy(t) { const w = this.$('#lgWdW'); if (t) { w.textContent = t; w.classList.add('on'); } else w.classList.remove('on'); }
  async vaultUnlock() {
    const L = this.L;
    if (this._vNext > Date.now()) { L.toast('⏳ استنى ' + Math.ceil((this._vNext - Date.now()) / 1000) + ' ثانية', 2200); return; }
    const pw = await this.dlg({ title: '🔒 افتح خزنة الوجه', note: 'اكتب كلمة سر الوجه. الفتح يصير على جهازك، والسيرفر ما يعرف كلمة السر.', pw: 1, yes: 'افتح' });
    if (!pw || !this.on) return;
    this.busy('نفتح الخزنة…'); const r = await vaultOpen(pw).catch(() => ({ e: 'net' })); this.busy('');
    if (!this.on) return;
    if (r.e) { if (r.e === 'pw') { this._vBad = (this._vBad || 0) + 1; this._vNext = Date.now() + Math.min(60, 3 * 2 ** (this._vBad - 1)) * 1000; } L.toast(this.vaultMsg(r.e), 3200); return; }
    this._vBad = 0; L.vaultFO = r.fo; const g = PEOPLE[r.fo.base].g, o = OUTFITS[this.sel.po] && OUTFITS[this.sel.po].g === g ? this.sel.po : DEF_OUT[g];
    this.sel = { ...this.sel, pp: r.fo.base, po: o, cf: 0, cv: 1 }; this.cat = OUTFITS[o].c; this.list(); this.show();
    L.toast(this.who === 'bot' ? '✨ انفتحت — اختر لبس واضغط «لبّس الرفيقة» عشان تجرّب وجهها عليها' : '✨ انفتحت — الوجه بذاكرة الجهاز بس، اختر لها لبس واضغط «لبّسها إياه»', 4200);
  }
  async vaultUp(f) {
    const L = this.L; if (!f) { L.toast('😕 الملف هذا مو ملف وجه صحيح', 3200); return; }
    const pw = await this.dlg({ title: '🔒 احفظه بالخزنة', note: 'اختار كلمة سر للوجه. الملف يتقفل فيها على جهازك قبل ما يطلع، والسيرفر يحفظه مقفول ويعطيه لحسابك بس. لو نسيتها ما أحد يقدر يفتحه — ولا حتى أنا.', pw: 2, yes: 'اقفل واحفظ' });
    if (!pw || !this.on) return;
    this.busy('نقفل ونحفظ…'); const r = await vaultSave(f, pw).catch(() => ({ e: 'net' })); this.busy('');
    if (!this.on) return;
    /* الخزنة ما قدرت تحفظ (السيرفر ناقصه إعداد أو الشبكة): نفتح الوجه بذاكرة هالجهاز لهالجلسة بس، بدون ما يطلع لأي مكان */
    const tmp = r.e === 'setup' || r.e === 'net';
    if (r.e && !tmp) { L.toast(this.vaultMsg(r.e), 3600); return; }
    L.vaultFO = f; this.botFaceOff(); clearFace(); const g = PEOPLE[f.base].g, o = OUTFITS[this.sel.po] && OUTFITS[this.sel.po].g === g ? this.sel.po : DEF_OUT[g];
    this.sel = { ...this.sel, pp: f.base, po: o, cf: 0, cv: 1 }; this.cat = OUTFITS[o].c; this.list(); this.show();
    L.toast(tmp ? '✨ فتحته لهالجلسة بس (الخزنة ما انحفظت: ' + (r.e === 'net' ? 'ما وصلنا للسيرفر' : 'السيرفر ناقصه مفتاح قاعدة البيانات') + ') — خل الملف عندك' : '✨ انحفظ بالخزنة مقفول — احذف الملف الأصلي من جوالك إذا تبي', 5200);
  }
  async vaultRm() {
    const L = this.L; const y = await this.dlg({ title: 'تحذفه من الخزنة؟', note: 'ينمسح من السيرفر ومن هذا الجهاز. ترجعه بعدين من الملف.', yes: 'احذف' });
    if (!y || !this.on) return;
    const r = await vaultDel().catch(() => ({ e: 'net' })); if (r.e) { L.toast(this.vaultMsg(r.e), 3200); return; }
    L.vaultFO = null; this.botFaceOff(); this.sel = { ...this.sel, cv: 0 }; this.list(); this.show(); L.toast('انحذف من الخزنة', 2600);
  }
  close() {
    if (!this.on) return; this.on = false; this.tok = (this.tok || 0) + 1; if (this.dlgOn) this.dlgEnd(null);
    this.el.classList.remove('on'); this.L.root.classList.remove('lgWdOpen'); this.L.R.toneMappingExposure = this.exp0; this.L.rimSet();
    if (this.mq) { this.mq.dispose(); this.mq = null; }
    this.L.send({ t: 'wd', on: 0 });
    if (this.L.onWardrobeClose) this.L.onWardrobeClose();
  }
  dispose() {
    this.close(); if (this.envRT) this.envRT.dispose(); for (const d of this.disp || []) d.dispose(); this.scene = null; if (this.el) this.el.remove();
  }
}
