// 🔎 الأشياء المخفية + 🗺️ خريطة الوادي + 🎈 هدايا البرج (المرحلة ٤٩.٤)
// - خريطة تنرسم شوي شوي وأنت تمشي (الأماكن اللي ما رحتها مغطاة)، وتكتب عليها ملاحظاتك.
// - «إعجاب البرج» ✨: كل اكتشاف ذكي يرفعه، وإذا امتلى ينزل لك صندوق ببالون مضيء فيه اللي تحتاجه.
// - أسرار جديدة: صندوق تحت ماء البحيرة (غوص)، «صخرة النسر» (تسلّق)، ولغز «حجارة الورد» بالأطلال.
import * as THREE from 'three';
import { mat } from './fx.js';

const V = THREE.Vector3;
const own = (m) => { m.userData.own = true; return m; };

export function addSecrets(K, L, ctx) {
  const { heightAt, M, trees } = ctx, A = L.survApi; if (!A) return;
  const R = (() => { let s = 2024; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const say = A.say, wy = M.waterY, HALF = M.half;
  const marks = []; // علامات على الخريطة {x,z,em,name}
  const notes = []; // ملاحظاتك {x,z,text}
  const hints = []; // أسرار ما لقيتها (للبوصلة) {x,z,name,found}
  const addHint = (x, z, name) => { const h = { x, z, name, found: false }; hints.push(h); return h; };

  /* ---------- ✨ إعجاب البرج ---------- */
  let like = 0, gifts = 0;
  const hud = document.getElementById('survHud');
  const likeBar = document.createElement('div'); likeBar.className = 'sb'; likeBar.innerHTML = '<i>✨</i><b><s style="background:linear-gradient(90deg,#fde68a,#f0abfc);width:0%"></s></b>';
  const mapBtn = document.createElement('button'); mapBtn.textContent = '🗺️'; mapBtn.title = 'الخريطة (M)';
  mapBtn.style.cssText = 'pointer-events:auto;width:40px;height:40px;border-radius:12px;border:1px solid #ffffff55;background:#0009;font-size:20px;color:#fff;padding:0;touch-action:manipulation';
  if (hud) { hud.insertBefore(likeBar, hud.querySelector('#survBag')); hud.insertBefore(mapBtn, hud.querySelector('#survBag')); }
  const setLike = () => { likeBar.querySelector('s').style.width = like + '%'; };
  L.discover = (name, x, z, em, pts) => {
    marks.push({ x, z, em, name }); for (const h of hints) if (!h.found && Math.hypot(h.x - x, h.z - z) < 6) h.found = true;
    if (!pts) return; like += pts; setLike();
    if (name) setTimeout(() => say('✨ البرج الزجاجي يراقبك… «' + name + '» عجبهم (+' + pts + ' إعجاب)'), 2600);
    if (like >= 50) { like -= 50; setLike(); setTimeout(dropGift, 4500); }
  };

  /* ---------- 🎈 هدية البرج: صندوق ينزل ببالون مضيء ---------- */
  const giftMat = own(new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.5, roughness: 0.35, emissive: 0x6b4a00, emissiveIntensity: 0.4 }));
  const balloonMat = own(new THREE.MeshStandardMaterial({ color: 0xfdf4ff, emissive: 0xf0abfc, emissiveIntensity: 1.4, transparent: true, opacity: 0.92 }));
  const beamMat = own(new THREE.MeshBasicMaterial({ color: 0xf5d0fe, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false }));
  function dropGift() {
    const P = L.P; if (!P || L.dead) return;
    let gx = 0, gz = 0, ok = false;
    for (let k = 0; k < 24 && !ok; k++) { const a = P.yaw + (R() - 0.5) * 1.6, d = 16 + R() * 10; gx = P.pos.x + Math.sin(a) * d; gz = P.pos.z + Math.cos(a) * d; ok = heightAt(gx, gz) > wy + 0.6 && Math.abs(gx) < HALF - 80 && Math.abs(gz) < HALF - 80; }
    if (!ok) { gx = P.pos.x; gz = P.pos.z; }
    const gy = heightAt(gx, gz), S = L.surv, items = S.poison > 0 ? ['med', 'water'] : S.thirst < 50 ? ['water', 'water'] : S.hunger < 50 ? ['food', 'food'] : (gifts === 0 ? ['compass', 'band'] : ['band', 'food']);
    gifts++;
    const g = new THREE.Group(); g.userData.nobatch = true; g.userData.dyn = true;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 0.7), giftMat); box.position.y = 0.28; box.castShadow = true; g.add(box);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.57, 0.12), own(new THREE.MeshStandardMaterial({ color: 0xec4899 }))); rib.position.y = 0.28; g.add(rib);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.9, 18, 14), balloonMat); ball.scale.y = 1.15; ball.position.y = 3.4; g.add(ball);
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 2.4, 3), own(new THREE.MeshBasicMaterial({ color: 0xffffff }))); rope.position.y = 1.65; g.add(rope);
    const light = new THREE.PointLight(0xf0abfc, 8, 18, 2); light.position.y = 3.4; g.add(light);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.6, 80, 12, 1, true), beamMat); beam.position.y = -36; g.add(beam);
    g.position.set(gx, gy + 70, gz); L.add(g);
    say('🎈 البرج الزجاجي أعجبه اللي تسويه… شوف السما! هدية نازلة لك'); const s = P.g && P.g.sfx; if (s && s.tone) { s.tone(880, 1320, 0.4, 'sine', 0.05); setTimeout(() => s.tone(1320, 1760, 0.4, 'sine', 0.05), 300); }
    let landed = false, U = null, up = 0;
    L.anim.push((dt, t) => {
      if (!landed) { g.position.y = Math.max(gy, g.position.y - dt * 6); g.rotation.y += dt * 0.5; ball.position.x = Math.sin(t * 1.3) * 0.15;
        if (g.position.y <= gy) { landed = true; beam.visible = false; marks.push({ x: gx, z: gz, em: '🎁', name: 'هدية البرج' });
          U = K.usable({ pos: new V(gx, gy, gz), r: 1.8, label: '🎁 افتح هدية البرج', use: () => { U.off = true; box.visible = rib.visible = false; for (const k of items) A.give(k); say('🎁 هدية البرج: ' + items.map((k) => A.ITEMS[k].em + ' ' + A.ITEMS[k].name).join('، ') + (items.includes('compass') ? ' — البوصلة تدلّك على الأسرار القريبة (اضغطها بالشنطة)' : '')); } }); } }
      else if (up < 30) { up += dt * 3; ball.position.y = 3.4 + up; rope.visible = false; ball.material.opacity = Math.max(0, 0.92 - up / 30); light.intensity = Math.max(0, 8 - up); } // البالون يطير بعد ما ينزل الصندوق
    });
  }

  /* ---------- 🤿 صندوق تحت ماء البحيرة (فقاعات تدلّك) ---------- */
  { let bx = M.lake.x + 18, bz = M.lake.z - 22; for (let k = 0; k < 30 && heightAt(bx, bz) > -4.5; k++) { bx -= 1.5; bz += 1; }
    const by = heightAt(bx, bz); A.crate(bx, by, bz, ['med', 'water', 'herb'], true); addHint(bx, bz, 'صندوق تحت الماء');
    // جذع غارق + فقاعات تطلع للسطح
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.45, 5, 8), own(new THREE.MeshStandardMaterial({ color: 0x3d2a1a, roughness: 1 }))); log.rotation.set(0.1, 0.6, Math.PI / 2); log.position.set(bx + 1.6, by + 0.3, bz - 0.8); L.add(log);
    const BN = 26, bp = new Float32Array(BN * 3), bt = []; for (let i = 0; i < BN; i++) bt.push(R() * 4);
    const bub = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.14, transparent: true, opacity: 0.8, depthWrite: false })); bub.geometry.setAttribute('position', new THREE.BufferAttribute(bp, 3)); bub.frustumCulled = false; bub.userData.dyn = true; L.add(bub);
    const top = wy - 0.05; L.anim.push((dt, t) => { for (let i = 0; i < BN; i++) { bt[i] = (bt[i] + dt) % 4; const k = bt[i] / 4; bp[i * 3] = bx + Math.sin(i * 2.1 + t * 2) * 0.25; bp[i * 3 + 1] = by + 0.5 + k * (top - by - 0.5); bp[i * 3 + 2] = bz + Math.cos(i * 1.7) * 0.3; } bub.geometry.attributes.position.needsUpdate = true; });
  }

  /* ---------- 🦅 «صخرة النسر»: تتسلّقها حجر حجر وفوقها عش وصندوق ---------- */
  { let cx = 25, cz = -125; for (let k = 0; k < 40; k++) { const h = heightAt(cx, cz), sl = Math.abs(heightAt(cx + 4, cz) - heightAt(cx - 4, cz)) + Math.abs(heightAt(cx, cz + 4) - heightAt(cx, cz - 4)); if (h > wy + 1 && sl < 1.2) break; cx += 7; cz += 3; }
    const g0 = heightAt(cx, cz), TOP = g0 + 10;
    K.plat({ x: cx, y: TOP, z: cz, w: 3.6, d: 3.6, h: TOP - g0 + 1, m: 'rock', rock: false, tile: 2 });
    for (let i = 0; i < 7; i++) { const a = i * 0.95, r = 3.4; K.plat({ x: cx + Math.cos(a) * r, y: g0 + 1.3 * (i + 1), z: cz + Math.sin(a) * r, w: 2.1, d: 2.1, h: 1.3 * (i + 1) + 1, m: 'rock', rock: false, tile: 1 }); }
    const nest = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.28, 6, 14), own(new THREE.MeshLambertMaterial({ color: 0x7a5a32, flatShading: true }))); nest.rotation.x = Math.PI / 2; nest.position.set(cx + 0.8, TOP + 0.15, cz + 0.8); L.add(nest);
    for (let i = 0; i < 3; i++) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), own(new THREE.MeshLambertMaterial({ color: 0xf5f5f4 }))); e.scale.y = 1.3; e.position.set(cx + 0.8 + (i - 1) * 0.16, TOP + 0.15, cz + 0.8 + (i % 2) * 0.12); L.add(e); }
    A.crate(cx - 0.7, TOP, cz - 0.6, ['herb', 'food', 'band'], true); addHint(cx, cz, 'صخرة النسر');
    K.trigger({ x: cx, z: cz, y: g0, r: 7, text: '🦅 «صخرة النسر»… فوق فيه عش. تقدر تطلع حجر حجر؟ (اقفز وتعلّق بالحواف)' });
  }

  /* ---------- 🌺 لغز «حجارة الورد» بالأطلال ---------- */
  { const X = M.ruins.x, Z = M.ruins.z, Y = M.ruins.y, order = ['yellow', 'red', 'purple', 'white'];
    const COL = { yellow: [0xfacc15, 'الصفرا'], red: [0xef4444, 'الحمرا'], purple: [0xa855f7, 'البنفسجية'], white: [0xf8fafc, 'البيضا'] };
    const stoneM = mat('sand'); const stones = []; let step = 0, solved = false;
    ['red', 'white', 'yellow', 'purple'].forEach((c, i) => { const a = i / 4 * Math.PI * 2 + 0.4, x = X + Math.cos(a) * 9.5, z = Z + Math.sin(a) * 9.5;
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 1.1, 8), stoneM); ped.position.set(x, Y + 0.55, z); ped.castShadow = true; L.add(ped);
      L.boxes.push({ min: new V(x - 0.5, Y, z - 0.5), max: new V(x + 0.5, Y + 1.1, z + 0.5), active: true, run: false, ledge: false, beam: false, base: new V(x, Y, z), center: new V(x, Y + 0.55, z), delta: new V() });
      const fm = own(new THREE.MeshStandardMaterial({ color: COL[c][0], emissive: COL[c][0], emissiveIntensity: 0.05 }));
      const fl = new THREE.Group(); for (let k = 0; k < 5; k++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 4), fm); p.scale.set(1, 0.3, 1.7); p.position.set(Math.cos(k / 5 * 6.28) * 0.13, 0, Math.sin(k / 5 * 6.28) * 0.13); p.rotation.y = -k / 5 * 6.28; fl.add(p); }
      fl.position.set(x, Y + 1.13, z); L.add(fl);
      const st = { c, fm, x, z }; stones.push(st);
      K.usable({ pos: new V(x, Y, z), r: 1.6, label: '👆 المس حجر الوردة ' + COL[c][1], use: () => {
        if (solved) { say('🌺 اللغز محلول'); return; }
        const s = L.P.g.sfx;
        if (order[step] === c) { st.fm.emissiveIntensity = 1.4; step++; s && s.tone && s.tone(440 + step * 110, 440 + step * 110, 0.25, 'sine', 0.06);
          if (step === order.length) { solved = true; openHatch(); } else say('✨ الحجر نوّر… (' + step + '/4)'); }
        else { step = 0; for (const q of stones) q.fm.emissiveIntensity = 0.05; s && s.tone && s.tone(160, 90, 0.4, 'sawtooth', 0.06); L.P.g.shake && L.P.g.shake(0.2); say('🪨 الحجارة انطفت كلها… الترتيب غلط. اقرأ اللوح مرة ثانية'); }
      } });
    });
    K.note({ x: X + 5.5, y: Y + 0.4, z: Z + 5.5, title: 'لوح قديم', text: 'أول شي لون الشمس، بعده لون الدم، بعده لون الليل، وآخر شي لون الثلج… والباب يفتح.' });
    // البلاطة بالنص: تنزاح إذا حليت اللغز ويطلع تحتها صندوق
    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.16, 1.4), mat('dark')); slab.position.set(X + 2, Y + 0.48, Z - 2); slab.userData.nobatch = true; slab.userData.dyn = true; L.add(slab);
    const hole = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), own(new THREE.MeshBasicMaterial({ color: 0x0a0a0a }))); hole.rotation.x = -Math.PI / 2; hole.position.set(X + 2, Y + 0.41, Z - 2); hole.visible = false; L.add(hole);
    addHint(X + 2, Z - 2, 'لغز الأطلال');
    function openHatch() {
      let k = 0; hole.visible = true; L.anim.push((dt) => { if (k < 1) { k = Math.min(1, k + dt * 0.6); slab.position.x = X + 2 + k * 1.9; slab.position.y = Y + 0.48 + Math.sin(k * Math.PI) * 0.1; } });
      const s = L.P.g.sfx; s && s.tone && s.tone(90, 60, 1.2, 'sawtooth', 0.05); L.P.g.shake && L.P.g.shake(0.3);
      setTimeout(() => { A.crate(X + 2, Y + 0.42, Z - 2, ['med', 'herb'], true); say('🌺 حليت لغز «حجارة الورد»! البلاطة انزاحت… فيه صندوق تحتها'); L.discover('لغز حجارة الورد', X + 2, Z - 2, '🌺', 25); }, 1800);
    }
  }

  /* ---------- 🗺️ الخريطة: تنرسم وأنت تمشي ---------- */
  const N = 200, px2w = (HALF * 2) / N, base = document.createElement('canvas'), fog = document.createElement('canvas'); base.width = base.height = fog.width = fog.height = N;
  const paintBase = () => { const g = base.getContext('2d'), img = g.createImageData(N, N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = -HALF + (i + 0.5) * px2w, z = -HALF + (j + 0.5) * px2w, h = heightAt(x, z); let r, gg, b;
      if (h < wy) { const d = Math.min(1, (wy - h) / 6); r = 60 - d * 30; gg = 150 - d * 50; b = 205 - d * 40; }
      else if (h < wy + 0.6) { r = 214; gg = 196; b = 140; }
      else if (Math.hypot(x - M.volcano.x, z - M.volcano.z) < M.volcano.r * 0.62) { r = 70; gg = 62; b = 60; }
      else if (h > 30) { r = 150; gg = 146; b = 140; }
      else { const k = Math.min(1, Math.max(0, h / 18)); r = 96 + k * 50; gg = 150 - k * 20; b = 70 + k * 20; }
      const e = (heightAt(x - 2, z - 2) - h) * 6; const o = (j * N + i) * 4; img.data[o] = r + e; img.data[o + 1] = gg + e; img.data[o + 2] = b + e; img.data[o + 3] = 255; }
    g.putImageData(img, 0, 0); g.fillStyle = 'rgba(30,70,30,.55)'; for (const t of trees) { const i = (t.x + HALF) / px2w, j = (t.z + HALF) / px2w; g.fillRect(i - 0.8, j - 0.8, 1.6, 1.6); }
    if (L.mapExtra) L.mapExtra(g, (x) => (x + HALF) / px2w); }; // 🌋 بعد البركان: الحمم السودا والانهيارات
  paintBase();
  { const f = fog.getContext('2d'); f.fillStyle = '#d8c9a3'; f.fillRect(0, 0, N, N); f.globalCompositeOperation = 'destination-out'; }
  const fg = fog.getContext('2d'); let revT = 0;
  const reveal = (x, z, r) => { const i = (x + HALF) / px2w, j = (z + HALF) / px2w, rr = r / px2w, gr = fg.createRadialGradient(i, j, rr * 0.55, i, j, rr); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); fg.fillStyle = gr; fg.beginPath(); fg.arc(i, j, rr, 0, 6.29); fg.fill(); };
  reveal(0, 0, 40);
  L.anim.push((dt) => { const P = L.P; if (!P || (revT -= dt) > 0) return; revT = 0.4; reveal(P.pos.x, P.pos.z, P.pos.y > 12 ? 48 : 30); }); // من فوق تشوف أبعد

  // النافذة
  const sheet = document.createElement('div'); sheet.id = 'vMap';
  sheet.innerHTML = `<style>
#vMap{position:fixed;inset:0;z-index:40;display:none;align-items:center;justify-content:center;background:#000b;font:700 13px system-ui,Tahoma,sans-serif;color:#3b2a14}
#vMap.on{display:flex}#vMap .wrap{position:relative;background:#e8dbb8;border-radius:16px;padding:10px;box-shadow:0 10px 40px #000a;display:flex;gap:10px;max-height:94vh;max-width:96vw}
#vMap canvas{width:min(78vh,62vw);height:min(78vh,62vw);border-radius:10px;touch-action:none;image-rendering:auto;background:#d8c9a3}
#vMap .side{width:170px;display:flex;flex-direction:column;gap:6px;direction:rtl}#vMap .side h3{margin:0;font-size:15px}
#vMap button{border:0;border-radius:10px;padding:7px 10px;font:800 13px system-ui,Tahoma,sans-serif;background:#7c5a2b;color:#fff}
#vMap .x{position:absolute;top:-10px;inset-inline-start:-10px;width:36px;height:36px;border-radius:50%;background:#1f2937;font-size:16px;padding:0}
#vMap input{border:1px solid #7c5a2b;border-radius:8px;padding:6px;font:700 13px system-ui,Tahoma,sans-serif;width:100%;box-sizing:border-box;direction:rtl}
#vMap .tip{font-size:11px;opacity:.8;line-height:1.5}
</style><div class="wrap"><button class="x">✕</button><canvas width="600" height="600"></canvas><div class="side"><h3>🗺️ خريطة الوادي</h3>
<div class="tip">الأماكن اللي رحتها تنكشف. من فوق المرتفعات تشوف أبعد.</div>
<button class="nb">📝 ملاحظة جديدة</button><input class="ni" placeholder="اكتب ملاحظتك… ثم المس مكانها" style="display:none" maxlength="40">
<div class="tip">📍 ملاحظاتك • 📦 صناديق • 🌿 نبع • 🌸 زهرة • 🎁 هدية • ❓ سر (من البوصلة)</div></div></div>`;
  document.body.appendChild(sheet);
  const cv = sheet.querySelector('canvas'), cg = cv.getContext('2d'), ni = sheet.querySelector('.ni'); let noteMode = false, compassOn = false;
  const W2C = (x, z) => [(x + HALF) / (HALF * 2) * 600, (z + HALF) / (HALF * 2) * 600];
  const draw = () => {
    cg.imageSmoothingEnabled = true; cg.drawImage(base, 0, 0, 600, 600); cg.drawImage(fog, 0, 0, 600, 600);
    cg.font = '20px system-ui'; cg.textAlign = 'center'; cg.textBaseline = 'middle';
    for (const m of marks) { const [a, b] = W2C(m.x, m.z); cg.fillText(m.em, a, b); }
    if (compassOn) for (const h of hints) if (!h.found) { const [a, b] = W2C(h.x, h.z); cg.fillStyle = '#7c2d12'; cg.fillText('❓', a, b); }
    cg.font = '800 13px system-ui'; for (const n of notes) { const [a, b] = W2C(n.x, n.z); cg.fillText('📍', a, b - 4); cg.fillStyle = '#3b2a14'; cg.fillText(n.text, a, b + 14); }
    const P = L.P; if (P) { const [a, b] = W2C(P.pos.x, P.pos.z); cg.save(); cg.translate(a, b); cg.rotate(-P.yaw + Math.PI); cg.fillStyle = '#dc2626'; cg.strokeStyle = '#fff'; cg.lineWidth = 2; cg.beginPath(); cg.moveTo(0, -11); cg.lineTo(8, 9); cg.lineTo(0, 4); cg.lineTo(-8, 9); cg.closePath(); cg.fill(); cg.stroke(); cg.restore(); }
  };
  const openMap = (v) => { sheet.classList.toggle('on', v); if (v) draw(); noteMode = false; ni.style.display = 'none'; L.P && L.P.g.setPaused && L.P.g.setPaused(v); };
  mapBtn.onclick = (e) => { e.stopPropagation(); openMap(true); };
  sheet.querySelector('.x').onclick = () => openMap(false);
  sheet.querySelector('.nb').onclick = () => { noteMode = true; ni.style.display = 'block'; ni.focus(); };
  cv.addEventListener('pointerdown', (e) => { if (!noteMode || !ni.value.trim()) return; const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * HALF * 2 - HALF, z = (e.clientY - r.top) / r.height * HALF * 2 - HALF;
    notes.push({ x, z, text: ni.value.trim() }); ni.value = ''; ni.style.display = 'none'; noteMode = false; draw(); });
  const keys = (e) => { if (L.parked || (e.target && e.target.tagName === 'INPUT')) return; if (e.code === 'KeyM') openMap(!sheet.classList.contains('on')); else if (e.code === 'Escape' && sheet.classList.contains('on')) openMap(false); };
  addEventListener('keydown', keys);
  L.onCompass = () => { compassOn = true; hints.push({ x: M.secret.x, z: M.secret.z, name: 'النبع السري', found: !!(L.surv.tips && L.surv.tips.found) }); hints.push({ x: M.fall.x - 7.5, z: M.fall.z + 2.5, name: 'ورا الشلال', found: false });
    say('🧭 البوصلة تلف… وعلّمت لك أسرار على الخريطة (❓)'); openMap(true); L.onCompass = () => { openMap(true); }; };
  (L.onDispose = L.onDispose || []).push(() => { sheet.remove(); removeEventListener('keydown', keys); });
  L.mapApi = { marks, notes, hints, open: openMap, like: () => like, repaint: paintBase };
}
