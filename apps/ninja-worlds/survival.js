// 💧 البقاء في «وادي الأزهار» (المرحلة ٤٩.٣)
// أشرطة: العطش، الجوع، التعب، والسم. الماء الظاهر (البحيرة والشلال) مسموم بسم بطيء، والدواء مخفي،
// والنبع السري نظيف… والغزلان تعرف مكانه (راقبها!).
import * as THREE from 'three';
import { mat } from './fx.js';
import { mergeGeometries } from '../saeq-albatal/lib/utils/BufferGeometryUtils.js';

const V = THREE.Vector3;
const own = (m) => { m.userData.own = true; return m; };
/* ⚡ ١٨٫٢: قطع صغيرة كثيرة بنفس المادة وما تتحرك لحالها = قطعة وحدة (رسمة وحدة بدل ٥–٧) */
function fuse(parent, list, mt) {
  const geos = list.map((m) => { m.updateMatrix(); const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k); g.applyMatrix4(m.matrix); m.geometry.dispose(); return g; });
  const me = new THREE.Mesh(mergeGeometries(geos, false), mt); geos.forEach((g) => g.dispose()); parent.add(me); return me;
}
const ITEMS = {
  water: { em: '🍶', name: 'ماء نظيف' }, med: { em: '💊', name: 'دواء السم' }, band: { em: '🩹', name: 'ضماد' },
  food: { em: '🍞', name: 'أكل' }, herb: { em: '🌿', name: 'عشبة القمر' }, compass: { em: '🧭', name: 'بوصلة البرج' }, splint: { em: '🪵', name: 'جبيرة' },
};

export function addSurvival(K, L, ctx) {
  const { heightAt, M, trees } = ctx;
  const S = { thirst: 80, hunger: 85, energy: 100, poison: 0, inv: { water: 0, med: 0, band: 0, food: 0, herb: 0, compass: 0, splint: 0 }, tips: {} };
  L.surv = S; L.survSpeed = 1; L.restartOnDeath = true; L.deathMsg = '💀 طحت بالوادي… بالحياة أو الموت ما فيه نقطة حفظ: المباراة بدأت من جديد عند «النبع».';
  let R = (() => { let s = 777; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const say = (t) => L.P && L.P.g && L.P.g.say ? L.P.g.say(t) : null;
  const sfx = () => (L.P && L.P.g && L.P.g.sfx) || null;
  const GUIDES = { poison: { ico: '☠️', title: 'تسمّمت!', lines: ['العروق البنفسجية = سم بجسمك (شريط ☠️). كل ما زاد ينقص قلبك.', 'الدواء 💊 يشيل السم كله — تلقاه بالصناديق المخفية.', 'أو اقطف عشبتين «زهرة القمر» 🌸 واخلطهم.', 'وفكّر: من وين تشرب الغزلان؟ 🦌'] },
    thirsty: { ico: '💧', title: 'عطشت', lines: ['شريط 💧 نزل. لو خلص يبدأ ينقص قلبك.', 'فيه ماء بالبحيرة… بس هل هو آمن؟ 🤔 راقب الحيوانات.', '🍶 قارورة الماء من الصناديق آمنة.'] },
    hungry: { ico: '🍖', title: 'جعت', lines: ['شريط 🍖 نزل. دوّر جوز 🌰 تحت شجر السناجب.', 'الثمر الأحمر بالشجيرات يأكل… البنفسجي فيه سم!'] },
    tired: { ico: '⚡', title: 'تعبت', lines: ['شريط ⚡ قرب يخلص من كثر الركض.', 'وقّف شوي أو انبطح عشان ترتاح، والأكل يرجّع لك طاقة.'] } };
  const tip = (k, t) => { if (S.tips[k]) return; S.tips[k] = 1; const g = GUIDES[k], G = L.P && L.P.g; if (g && G && G.guide) G.guide({ id: 'v_' + k, short: t, ...g }); else say(t); }; // 📖 الشروحات المهمة توقّف اللعبة
  const giveItem = (k, n = 1) => { S.inv[k] += n; drawBag(); const s = sfx(); s && s.tone && s.tone(660, 990, 0.12, 'triangle', 0.06); };

  /* ---------- 🖥️ الشاشة: أشرطة + شنطة ---------- */
  const hud = document.createElement('div'); hud.id = 'survHud';
  hud.innerHTML = `<style>
#survHud{position:fixed;z-index:6;left:calc(10px + env(safe-area-inset-left));top:calc(86px + env(safe-area-inset-top));display:flex;flex-direction:column;gap:4px;pointer-events:none;font:800 11px system-ui,Tahoma,sans-serif;color:#fff}
#survHud .sb{display:flex;align-items:center;gap:5px;background:#0007;border-radius:9px;padding:2px 6px;width:118px}
#survHud .sb i{font-style:normal;width:16px;text-align:center}#survHud .sb b{flex:1;height:7px;background:#ffffff22;border-radius:5px;overflow:hidden;position:relative}
#survHud .sb b s{position:absolute;inset:0 auto 0 0;border-radius:5px;transition:width .4s}#survHud .sb.low{animation:svp 1s infinite}#survHud .sb.hide{display:none}
@keyframes svp{50%{background:#7f1d1dcc}}
#survBag{display:flex;flex-wrap:wrap;gap:4px;width:136px;pointer-events:auto;margin-top:2px}
#survBag button{position:relative;width:40px;height:40px;border-radius:12px;border:1px solid #ffffff44;background:#0009;font-size:20px;color:#fff;padding:0;touch-action:manipulation}
#survBag button span{position:absolute;bottom:-3px;inset-inline-end:-3px;background:#f59e0b;color:#000;border-radius:8px;font-size:10px;min-width:15px;padding:0 3px}
#survFx{position:fixed;inset:0;z-index:4;pointer-events:none;opacity:0;transition:opacity 1.2s}
#survThirst{position:fixed;inset:0;z-index:4;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,transparent 45%,#8a6a3a66 100%);transition:opacity 1.5s}
</style>
<div class="sb" id="sbT"><i>💧</i><b><s style="background:#38bdf8"></s></b></div>
<div class="sb" id="sbH"><i>🍖</i><b><s style="background:#f59e0b"></s></b></div>
<div class="sb" id="sbE"><i>⚡</i><b><s style="background:#a3e635"></s></b></div>
<div class="sb hide" id="sbP"><i>☠️</i><b><s style="background:#a855f7"></s></b></div>
<div id="survBag"></div>`;
  document.body.appendChild(hud);
  // ☠️ عروق السم البنفسجية حول الشاشة (ترسم مرة وحدة)
  const fx = document.createElement('div'); fx.id = 'survFx'; document.body.appendChild(fx);
  const th = document.createElement('div'); th.id = 'survThirst'; document.body.appendChild(th);
  { const c = document.createElement('canvas'); c.width = 512; c.height = 288; const g = c.getContext('2d');
    const grad = g.createRadialGradient(256, 144, 60, 256, 144, 300); grad.addColorStop(0, 'rgba(88,28,135,0)'); grad.addColorStop(1, 'rgba(88,28,135,.55)'); g.fillStyle = grad; g.fillRect(0, 0, 512, 288);
    g.lineCap = 'round';
    for (let k = 0; k < 26; k++) { // عروق تبدأ من الأطراف وتتفرّع للداخل
      const side = k % 4; let x = side === 0 ? 0 : side === 1 ? 512 : R() * 512, y = side === 2 ? 0 : side === 3 ? 288 : R() * 288;
      let a = Math.atan2(144 - y, 256 - x) + (R() - 0.5) * 0.9, w = 3.2;
      const branch = (x, y, a, w, n) => { g.beginPath(); g.moveTo(x, y); for (let i = 0; i < n; i++) { a += (R() - 0.5) * 0.7; x += Math.cos(a) * 9; y += Math.sin(a) * 9; g.lineTo(x, y); if (R() < 0.12 && w > 1) branch(x, y, a + (R() < 0.5 ? 0.7 : -0.7), w * 0.6, n - i); } g.strokeStyle = `rgba(150,60,210,${0.25 + w * 0.12})`; g.lineWidth = w; g.stroke(); };
      branch(x, y, a, w, 9 + Math.floor(R() * 8));
    }
    fx.style.background = `url(${c.toDataURL()}) center/100% 100% no-repeat`; }
  const bag = hud.querySelector('#survBag');
  const drawBag = () => { bag.innerHTML = ''; for (const k of Object.keys(ITEMS)) if (S.inv[k] > 0) { const b = document.createElement('button'); b.innerHTML = ITEMS[k].em + `<span>${S.inv[k]}</span>`; b.title = ITEMS[k].name; b.onclick = (e) => { e.stopPropagation(); useItem(k); }; bag.appendChild(b); } };
  const bars = { T: hud.querySelector('#sbT'), H: hud.querySelector('#sbH'), E: hud.querySelector('#sbE'), P: hud.querySelector('#sbP') };
  const setBar = (el, v, low) => { el.querySelector('s').style.width = Math.max(0, Math.min(100, v)) + '%'; el.classList.toggle('low', !!low); };
  const keys = (e) => { const i = +e.key; if (L.parked || !(i >= 1 && i <= 7) || document.querySelector('.menu.on, #pause.on')) return; const have = Object.keys(ITEMS).filter((k) => S.inv[k] > 0); if (have[i - 1]) useItem(have[i - 1]); };
  addEventListener('keydown', keys);
  const canvas = document.getElementById('gl');
  (L.onDispose = L.onDispose || []).push(() => { hud.remove(); fx.remove(); th.remove(); removeEventListener('keydown', keys); if (canvas) { canvas.style.transform = ''; canvas.style.filter = ''; } });

  /* ---------- استعمال الأغراض ---------- */
  const heal = (n) => { const P = L.P; if (!P) return; P.hp = Math.min(P.maxHp, P.hp + n); P.g.hud && P.g.hud(); };
  function useItem(k) {
    if (!S.inv[k]) return;
    if (k === 'compass') { if (L.onCompass) L.onCompass(); return; } // البوصلة ما تخلص (تستعملها كل مرة)
    if (k === 'herb') { if (S.inv.herb < 2) { say('🌿 تحتاج عشبتين «زهرة القمر» عشان تخلط دواء — دوّر وحدة ثانية'); return; } S.inv.herb -= 2; S.inv.med++; drawBag(); say('⚗️ خلطت عشبتين… وصار عندك 💊 دواء السم!'); return; }
    S.inv[k]--;
    if (k === 'water') { S.thirst = Math.min(100, S.thirst + 40); say('🍶 شربت ماء نظيف… أحسن 😌'); }
    if (k === 'food') { S.hunger = Math.min(100, S.hunger + 40); S.energy = Math.min(100, S.energy + 10); say('🍞 أكلت… رجعت لك القوة'); }
    if (k === 'band') { const W = L.wounds; if (L.reviveWithBandage && L.reviveWithBandage()) { /* قمت من الطيحة */ } else if (W && W.bleed) { W.bleed = false; say('🩹 ربطت الجرح… وقف النزيف 🙏'); } else { heal(1); say('🩹 ربطت الجرح: +❤️'); } }
    if (k === 'splint') { const W = L.wounds; if (W && (W.leg || W.arm)) { const t = W.leg ? 'رجلك' : 'يدك'; if (W.leg) W.leg = false; else W.arm = false; say('🪵 ربطت جبيرة على ' + t + '… رجعت تقدر تستعملها'); } else { S.inv.splint++; say('🪵 ما عندك كسر… خلّ الجبيرة لوقت الحاجة'); } }
    if (k === 'med') { const was = S.poison; S.poison = 0; S.poisoned = false; say(was > 0 ? '💊 شربت الدواء… العروق البنفسجية راحت والسم طلع من جسمك 🙏' : '💊 شربت الدواء… بس ما كان فيك سم! (ضيّعته)'); }
    const s = sfx(); s && s.tone && s.tone(500, 760, 0.15, 'sine', 0.06); drawBag();
  }

  /* ---------- 💧 الماء ---------- */
  const wy = M.waterY;
  // البحيرة (وبركة الشلال): تشرب من أي مكان على الحافة أو وأنت تسبح
  const drinkU = K.usable({ pos: new V(0, -999, 0), r: 2.5, label: '💧 اشرب من البحيرة', use: () => {
    S.thirst = Math.min(100, S.thirst + 35); S.poison = Math.min(100, S.poison + 14); S.poisoned = true; S.drinks = (S.drinks || 0) + 1;
    const s = sfx(); s && s.splash && s.splash();
    say(S.drinks === 1 ? '💧 الماء بارد وحلو… بس طعمه غريب شوي 😟' : S.poison > 60 ? '☠️ العروق البنفسجية تزيد… لازم تلقى دواء بسرعة!' : '💧 ارتويت… بس الطعم الغريب رجع');
    if (S.drinks === 1) setTimeout(() => say('🤔 لاحظ: الغزلان ما تشرب من البحيرة أبداً… وين تروح تشرب؟'), 9000);
  } });
  // 🌿 النبع السري: ماء صافي بين الصخور والسرخس، ما يعرف مكانه إلا الغزلان
  { const SP = M.secret, y = heightAt(SP.x, SP.z);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(SP.r, 32), own(new THREE.MeshStandardMaterial({ color: 0x67e8f9, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.85, emissive: 0x0e7490, emissiveIntensity: 0.25 })));
    pool.rotation.x = -Math.PI / 2; pool.position.set(SP.x, y + 0.35, SP.z); pool.userData.nobatch = true; L.add(pool);
    const rk = mat('rock', { flatShading: true });
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + R() * 0.3, r = SP.r + 0.4 + R() * 0.6, s = 0.35 + R() * 0.6, b = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rk); b.position.set(SP.x + Math.cos(a) * r, heightAt(SP.x + Math.cos(a) * r, SP.z + Math.sin(a) * r) + s * 0.3, SP.z + Math.sin(a) * r); b.rotation.set(R() * 3, R() * 3, R() * 3); b.castShadow = true; L.add(b); }
    // سرخس (أوراق كبيرة): هنا بالفجر بيتجمع الندى (خطوة جاية)
    const fernM = own(new THREE.MeshLambertMaterial({ color: 0x2f7a3a, side: THREE.DoubleSide }));
    for (let i = 0; i < 18; i++) { const a = R() * Math.PI * 2, r = SP.r + 1.2 + R() * 3, x = SP.x + Math.cos(a) * r, z = SP.z + Math.sin(a) * r, f = new THREE.Group();
      for (let k = 0; k < 6; k++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 1.1), fernM); l.geometry.translate(0, 0.55, 0); l.rotation.set(-0.9, k / 6 * Math.PI * 2, 0, 'YXZ'); f.add(l); }
      f.position.set(x, heightAt(x, z), z); f.scale.setScalar(0.7 + R() * 0.6); f.userData.batchable = true; L.add(f); } /* ⚡ السرخس ثابت = يندمج */
    const glint = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0xffffff, size: 0.09, transparent: true, opacity: 0.9, depthWrite: false })); const GN = 30, gp = new Float32Array(GN * 3);
    for (let i = 0; i < GN; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * SP.r * 0.9; gp[i * 3] = SP.x + Math.cos(a) * r; gp[i * 3 + 1] = y + 0.38; gp[i * 3 + 2] = SP.z + Math.sin(a) * r; }
    glint.geometry.setAttribute('position', new THREE.BufferAttribute(gp, 3)); glint.userData.dyn = true; L.add(glint);
    L.anim.push((dt, t) => { glint.material.opacity = 0.4 + 0.5 * Math.abs(Math.sin(t * 2.3)); });
    K.usable({ pos: new V(SP.x, y + 0.4, SP.z), r: SP.r + 1.8, label: '🌿 اشرب من النبع الصافي', use: () => {
      S.thirst = 100; let msg = '🌿 ماء صافي… بدون أي طعم غريب! هذا هو الماء النظيف 💙';
      if (S.inv.water < 3) { S.inv.water++; drawBag(); msg += ' وعبّيت قنينة 🍶'; }
      if (!S.tips.found) { S.tips.found = 1; msg += ' — لقيت «النبع السري»!'; L.discover && L.discover('النبع السري', SP.x, SP.z, '🌿', 20); } say(msg); const s = sfx(); s && s.splash && s.splash();
    } });
  }

  /* ---------- 📦 الصناديق (النبع + المخفية) ---------- */
  const wood = mat('wood');
  const crate = (x, y, z, items, hidden) => {
    const g = new THREE.Group(); const base = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.42, 0.5), wood); base.position.y = 0.21; base.castShadow = true; g.add(base);
    const lidP = new THREE.Group(); lidP.position.set(0, 0.42, -0.25); const lid = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.08, 0.54), wood); lid.position.set(0, 0.04, 0.25); lid.castShadow = true; lidP.add(lid); g.add(lidP);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 0.52), own(new THREE.MeshStandardMaterial({ color: 0x3f3f46, metalness: 0.6, roughness: 0.4 }))); band.position.y = 0.3; g.add(band);
    g.position.set(x, y, z); g.rotation.y = R() * 6.28; g.userData.nobatch = true; L.add(g);
    L.boxes.push({ min: new V(x - 0.4, y, z - 0.4), max: new V(x + 0.4, y + 0.46, z + 0.4), active: true, run: false, ledge: false, beam: false, base: new V(x, y, z), center: new V(x, y + 0.23, z), delta: new V() });
    const U = K.usable({ pos: new V(x, y, z), r: 1.6, label: hidden ? '📦 صندوق مخفي! افتحه' : '📦 افتح الصندوق', use: () => {
      U.off = true; L.discover && L.discover(hidden ? 'صندوق مخفي' : '', x, z, '📦', hidden ? 15 : 0); let a = 0; L.anim.push((dt) => { if (a < 1.9) { a = Math.min(1.9, a + dt * 5); lidP.rotation.x = -a; } });
      const s = sfx(); s && s.S && s.S('cloth', 0.5, { rate: 0.7 });
      if (!items.length) { say('📦 فاضي… أحد سبقك؟ 😕'); return; }
      for (const k of items) giveItem(k); say('📦 لقيت: ' + items.map((k) => ITEMS[k].em + ' ' + ITEMS[k].name).join('، '));
      if (items.includes('med')) tip('medFound', '💡 الدواء يشيل السم كله — خله لين تحتاجه!');
    } });
    // 🤖 متسابق يفتحه قبلك: ياخذ اللي فيه، والصندوق يصير مفتوح
    U.x = x; U.z = z; U.aiOpen = () => { if (U.off) return null; U.off = true; let a = 0; L.anim.push((dt) => { if (a < 1.9) { a = Math.min(1.9, a + dt * 5); lidP.rotation.x = -a; } }); const got = items.slice(); items.length = 0; return got; };
    return U;
  };
  // صناديق «النبع»: بداية المباراة (بعضها فاضي، وما فيها دواء!)
  { const loot = [['water'], ['food'], ['splint'], ['band'], ['water', 'food'], ['band'], ['food'], [], ['water', 'splint'], ['herb']];
    L.springCrates = []; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + 0.3, r = 8.5; L.springCrates.push(crate(Math.cos(a) * r * 1.12, M.spring.y, Math.sin(a) * r * 1.12, loot[i])); } }
  // صناديق مخفية: ورا الشلال، فوق جدار الأطلال، داخل الأطلال، وبجذوع شجر طايحة بالغابات
  crate(M.fall.x - 7.5, 0.15, M.fall.z + 2.5, ['med', 'water'], true);
  crate(M.ruins.x + 3, M.ruins.y + 4, M.ruins.z - 10, ['med'], true); // فوق الجدار العالي (تحتاج تتسلّق)
  crate(M.ruins.x - 2, M.ruins.y + 0.4, M.ruins.z + 3, ['food', 'band'], true);
  { const logM = own(new THREE.MeshStandardMaterial({ color: 0x5a3d26, roughness: 1 })), inner = own(new THREE.MeshStandardMaterial({ color: 0x24160b, roughness: 1, side: THREE.BackSide }));
    const logSpots = [[-60, -95], [95, -150], [-170, 60], [175, 140], [30, -180]], logLoot = [['food'], ['water', 'band'], ['med', 'splint'], ['food', 'herb'], ['water', 'band']];
    logSpots.forEach(([lx, lz], i) => { let x = lx, z = lz; for (let k = 0; k < 20 && heightAt(x, z) < wy + 0.5; k++) { x += 6; z += 3; } const y = heightAt(x, z);
      const g = new THREE.Group(), body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 4.2, 12, 1, true), logM); body.rotation.z = Math.PI / 2; body.castShadow = true; g.add(body); const inn = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 4.18, 12, 1, true), inner); inn.rotation.z = Math.PI / 2; g.add(inn);
      g.position.set(x, y + 0.5, z); g.rotation.y = i * 1.3; g.userData.nobatch = true; L.add(g);
      L.boxes.push({ min: new V(x - 1.5, y, z - 1.5), max: new V(x + 1.5, y + 1.05, z + 1.5), active: true, run: false, ledge: false, beam: false, base: new V(x, y, z), center: new V(x, y + 0.5, z), delta: new V() });
      const U = K.usable({ pos: new V(x, y + 1.05, z), r: 2.6, label: '🪵 فيه شي داخل الجذع…', use: () => { U.off = true; L.discover && L.discover('جذع مخفي', x, z, '🪵', 15); for (const k of logLoot[i]) giveItem(k); say('🪵 مدّيت يدك داخل الجذع ولقيت: ' + logLoot[i].map((k) => ITEMS[k].em + ' ' + ITEMS[k].name).join('، ')); } });
    }); }

  /* ---------- 🌸 «زهرة القمر» النادرة (عشبتين = دواء) بأماكن صعبة ---------- */
  { const spots = [[M.fall.x - 10, M.fall.z - 7], [M.volcano.x - 10, M.volcano.z - 72], [M.ruins.x - 9, M.ruins.z - 4, M.ruins.y + 3.2], [-205, -60], [M.secret.x + 9, M.secret.z - 6]];
    const petal = own(new THREE.MeshStandardMaterial({ color: 0xa5f3fc, emissive: 0x38bdf8, emissiveIntensity: 1.1 })), stem = own(new THREE.MeshLambertMaterial({ color: 0x2f7a3a }));
    for (const [x, z, yy] of spots) { const y = yy != null ? yy : heightAt(x, z), g = new THREE.Group();
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.5, 4), stem); st.position.y = 0.25; g.add(st);
      for (let k = 0; k < 6; k++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), petal); p.scale.set(1, 0.3, 1.8); p.position.set(Math.cos(k / 6 * 6.28) * 0.1, 0.5, Math.sin(k / 6 * 6.28) * 0.1); p.rotation.y = -k / 6 * 6.28; g.add(p); }
      const light = new THREE.PointLight(0x67e8f9, 1.2, 4, 2); light.position.y = 0.7; g.add(light);
      g.position.set(x, y, z); g.userData.nobatch = true; L.add(g);
      L.anim.push((dt, t) => { g.rotation.y = Math.sin(t * 0.8 + x) * 0.3; light.intensity = 0.9 + Math.sin(t * 2 + z) * 0.4; });
      const U = K.usable({ pos: new V(x, y, z), r: 1.5, label: '🌸 اقطف «زهرة القمر»', use: () => { U.off = true; g.visible = false; L.discover && L.discover('زهرة القمر', x, z, '🌸', 10); giveItem('herb'); say(S.inv.herb >= 2 ? '🌸 زهرة القمر الثانية! اضغط 🌿 بالشنطة عشان تخلط دواء' : '🌸 قطفت «زهرة القمر» النادرة… يقولون عشبتين منها تسوي دواء للسم'); } });
    } }

  /* ---------- 🫐 ثمر الشجيرات (الأحمر آمن… والبنفسجي فيه سم خفيف!) ---------- */
  { const leaf = own(new THREE.MeshLambertMaterial({ color: 0x2d6a2e, flatShading: true })), red = own(new THREE.MeshLambertMaterial({ color: 0xdc2626, emissive: 0x3b0000 })), pur = own(new THREE.MeshLambertMaterial({ color: 0x7e22ce, emissive: 0x1e0033 }));
    let n = 0; for (let i = 0; i < 80 && n < 16; i++) { const x = (R() - 0.5) * 380, z = (R() - 0.5) * 380, y = heightAt(x, z); if (y < wy + 0.6 || y > 20 || Math.hypot(x - M.volcano.x, z - M.volcano.z) < 90 || Math.hypot(x, z) < 30) continue; n++;
      const bad = n % 3 === 0, g = new THREE.Group(), bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 1), leaf); bush.scale.set(1.2, 0.8, 1.1); bush.position.y = 0.5; bush.castShadow = true; g.add(bush);
      const one = []; for (let k = 0; k < 14; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 5, 4)), a = R() * 6.28, e = R() * 1.2; b.position.set(Math.cos(a) * Math.cos(e) * 0.88, 0.5 + Math.sin(e) * 0.62, Math.sin(a) * Math.cos(e) * 0.8); one.push(b); }
      /* ⚡ كل أكلة تشيل ٥ حبات: نخليها ٣ عناقيد (٥+٥+٤) كل عنقود رسمة وحدة — نفس السلوك بالضبط */
      const berries = [one.slice(0, 5), one.slice(5, 10), one.slice(10)].map((c) => fuse(g, c, bad ? pur : red));
      g.position.set(x, y, z); g.userData.nobatch = true; L.add(g); let left = 3;
      const U = K.usable({ pos: new V(x, y, z), r: 1.8, label: bad ? '🫐 كل من الثمر البنفسجي' : '🍒 كل من الثمر الأحمر', use: () => {
        left--; { const b = berries.find((q) => q.visible); if (b) b.visible = false; }
        S.hunger = Math.min(100, S.hunger + 12); S.thirst = Math.min(100, S.thirst + 4);
        if (bad) { S.poison = Math.min(100, S.poison + 9); S.poisoned = true; say('🫐 حلو… بس بطنك يوجعك شوي 🤢 (الثمر البنفسجي فيه سم خفيف!)'); } else say('🍒 ثمر أحمر حلو: +أكل');
        if (left <= 0) { U.off = true; setTimeout(() => { left = 3; U.off = false; berries.forEach((b) => (b.visible = true)); }, 150000); } // يطلع من جديد بعد دقيقتين ونص
      } });
    } }

  /* ---------- 🌰 جوز تحت شجر السناجب ---------- */
  { const nutM = own(new THREE.MeshLambertMaterial({ color: 0x7c4a1e })), done = new Set();
    for (const sq of (L.animals && L.animals.squirrels) || []) { const t = sq.tree; if (done.has(t)) continue; done.add(t);
      const a = R() * 6.28, x = t.x + Math.cos(a) * 1.3, z = t.z + Math.sin(a) * 1.3, y = heightAt(x, z), g = new THREE.Group();
      const nuts = []; for (let k = 0; k < 7; k++) { const nn = new THREE.Mesh(new THREE.SphereGeometry(0.055, 5, 4)); nn.scale.y = 0.8; nn.position.set((R() - 0.5) * 0.35, 0.04, (R() - 0.5) * 0.35); nuts.push(nn); }
      fuse(g, nuts, nutM); /* ⚡ الجوز يختفي كله مرة وحدة = قطعة وحدة */
      g.position.set(x, y, z); g.userData.nobatch = true; L.add(g); let left = 2;
      const U = K.usable({ pos: new V(x, y, z), r: 1.3, label: '🌰 اجمع جوز', use: () => { left--; S.hunger = Math.min(100, S.hunger + 10); say('🌰 جوز! (السناجب تجمّعه هنا 🐿️) +أكل'); if (left <= 0) { U.off = true; g.visible = false; } } });
    } }

  /* ---------- ⏱️ كل إطار ---------- */
  let hurtT = { T: 0, H: 0, P: 0 }, uiT = 0, lastY = null;
  const hurt = (why) => { const P = L.P; if (!P || P.hp <= 0 || L.explore) return; /* 🌿 الاستكشاف: راحة، ما فيه ضرر */ P.hp -= 1; const g = P.g; g.sfx && g.sfx.hurt && g.sfx.hurt(); g.flashHurt && g.flashHurt(); g.hud && g.hud(); say(why); if (P.hp <= 0) g.onDeath && g.onDeath(); };
  L.anim.push((dt, t) => {
    const P = L.P; if (!P || P.hp <= 0) return; dt = Math.min(dt, 0.1);
    const v = Math.hypot(P.vel.x, P.vel.z), running = v > 3.6 && P.onGround, swim = P.state === 'swim';
    // 💧 العطش ينزل أسرع إذا تركض أو الجو حار قرب البركان
    const hot = Math.hypot(P.pos.x - M.volcano.x, P.pos.z - M.volcano.z) < M.volcano.r ? 1.6 : 1;
    const slow = L.explore ? 0.35 : 1; /* 🌿 الاستكشاف: الجوع والعطش أبطأ بكثير */
    S.thirst = Math.max(0, S.thirst - dt * 0.28 * (running ? 1.6 : 1) * hot * slow);
    S.hunger = Math.max(0, S.hunger - dt * 0.15 * (running ? 1.3 : 1) * slow);
    // ⚡ التعب: الركض والسباحة يتعبون، والوقوف والزحف يريحون (الجوع يبطّي الراحة)
    const jumped = lastY != null && P.vel.y > 6 && !P.onGround && (P._svJ !== true); P._svJ = P.vel.y > 6 && !P.onGround; if (jumped) S.energy = Math.max(0, S.energy - 3);
    const restK = S.hunger < 25 ? 0.5 : 1;
    if (running) S.energy = Math.max(0, S.energy - dt * 2.2); else if (swim) S.energy = Math.max(0, S.energy - dt * 1.2);
    else S.energy = Math.min(100, S.energy + dt * (P.prone ? 6 : v < 0.4 ? 4 : 1.5) * restK);
    lastY = P.pos.y;
    // ☠️ السم البطيء: يزيد لحاله شوي شوي (دقايق) لين تلقى دواء
    if (S.poisoned && S.poison > 0) S.poison = Math.min(100, S.poison + dt * 0.2);
    // 🧭 أماكن الشرب من البحيرة: الحافة أو وأنت تسبح
    const h = heightAt(P.pos.x, P.pos.z), px = P.pos.x, pz = P.pos.z, wet = (d) => heightAt(px + d, pz) < wy || heightAt(px - d, pz) < wy || heightAt(px, pz + d) < wy || heightAt(px, pz - d) < wy;
    const inLake = (swim || (h < wy + 2.5 && P.pos.y < wy + 3.5 && wet(4))) && Math.hypot(px - M.lake.x, pz - M.lake.z) < M.lake.r + 30;
    const fallPool = Math.hypot(px - (M.fall.x + 8.5), pz - M.fall.z) < 13 && (swim || wet(4));
    // وأنت غاطس تحت ما تقدر تشرب (وتقدر تفتح صناديق تحت الماء)
    if ((inLake || fallPool) && P.pos.y > wy - 2.2) { drinkU.pos.copy(P.pos); drinkU.off = false; } else { drinkU.pos.set(0, -999, 0); drinkU.off = true; }
    // 🐢 الحركة: العطش والسم والتعب يبطّونك
    let sp = 1; if (S.thirst < 25) sp *= 0.85; if (S.poison > 30) sp *= 1 - (S.poison - 30) * 0.005; if (S.energy < 12) sp *= 0.72; L.survSpeed = sp;
    // 💔 الخطر: العطش أو الجوع أو السم إذا خلص الشريط
    if (S.thirst <= 0) { if ((hurtT.T += dt) > 20) { hurtT.T = 0; hurt('💧 عطشان حيل! لازم تشرب… (-❤️)'); } } else hurtT.T = 0;
    if (S.hunger <= 0) { if ((hurtT.H += dt) > 35) { hurtT.H = 0; hurt('🍖 جوعان حيل… (-❤️) — دوّر جوز أو ثمر أحمر'); } } else hurtT.H = 0;
    if (S.poison >= 100) { if ((hurtT.P += dt) > 12) { hurtT.P = 0; hurt('☠️ السم وصل قلبك! (-❤️) — دواء بسرعة!'); } } else hurtT.P = 0;
    // 💡 تلميحات مرة وحدة
    if (S.thirst < 40) tip('thirsty', '💧 عطشت… البحيرة قريبة وماءها حلو… بس هل هو آمن؟ 🤔');
    if (S.hunger < 35) tip('hungry', '🍖 جعت… دوّر جوز تحت شجر السناجب، أو ثمر أحمر بالشجيرات');
    if (S.energy < 15) tip('tired', '⚡ تعبت من الركض… وقّف شوي أو انبطح عشان ترتاح');
    if (S.poison > 25) tip('poison', '☠️ شوف العروق البنفسجية! الماء كان مسموم. دوّر 💊 بالصناديق المخفية أو اخلط عشبتين «زهرة القمر»');
    // 🖥️ الشاشة (كل ٠٫٢ ثانية) + تأثيرات الرؤية
    if ((uiT -= dt) <= 0) { uiT = 0.2;
      setBar(bars.T, S.thirst, S.thirst < 20); setBar(bars.H, S.hunger, S.hunger < 20); setBar(bars.E, S.energy, S.energy < 12); setBar(bars.P, S.poison, S.poison > 70); bars.P.classList.toggle('hide', S.poison <= 0);
      fx.style.opacity = S.poison > 0 ? String(Math.min(1, 0.15 + S.poison / 90)) : '0'; th.style.opacity = S.thirst < 30 ? String((30 - S.thirst) / 30) : '0';
    }
    if (canvas) { const w = S.poison > 35 ? (S.poison - 35) / 65 : 0, blur = S.thirst < 15 ? (15 - S.thirst) / 15 : 0; // الرؤية تتموّج مع السم، وتغبش مع العطش
      canvas.style.transform = w > 0 ? `skewX(${(Math.sin(t * 1.7) * w * 1.2).toFixed(3)}deg) scale(${(1 + w * 0.02).toFixed(4)})` : '';
      canvas.style.filter = blur > 0 || w > 0 ? `blur(${(blur * 1.6).toFixed(2)}px) saturate(${(1 - blur * 0.4 + w * 0.3).toFixed(2)}) hue-rotate(${(w * 18).toFixed(1)}deg)` : ''; }
  });
  L.survApi = { give: giveItem, use: useItem, say, tip, ITEMS, crate, bagBtn: (k) => [...bag.children].find((b) => b.title === ITEMS[k].name) };
  drawBag();
}
