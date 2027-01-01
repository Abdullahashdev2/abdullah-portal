/* 🏝️ أماكن روقان الواقعية: الفيلا، شاطئ العريش، مشوار البحر بسيارة مكشوفة، وسفينة شراعية وسط البحر. بالشاشة العادية وباليد وبالنظارة.
   ?at=villa|shore|drive|ship. المكان والضوء من ../apps/shared/villa، والمشي والنظارة من ../apps/shared/place.js */
import { Place } from '../apps/shared/place.js';
import { push, SITES, PAINTS } from '../apps/shared/villa/villa.js';
import { near as airAt } from '../apps/shared/villa/room.js';
import { Ride, Deckside } from '../apps/shared/villa/air.js';
import { inShell, travel } from '../apps/shared/vr-shell.js';

const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* أجمل الزوايا: واقف أو جالس (eye = ارتفاع عينك). بالنظارة تطالع الحلقة وتروح لها */
const VILLA = [
  { nm: 'الصالة', ic: '🏡', x: -0.2, z: 6.3, yaw: 0.1 },
  { nm: 'كنبة الصالة', ic: '🛋️', x: -4.35, z: 3.62, yaw: 0, eye: 1.16, my: 0.5 },
  { nm: 'المدفأة', ic: '🔥', x: 5.3, z: 2.2, yaw: -PI / 2 + 0.35, eye: 1.14, my: 0.5 },
  { nm: 'طرف المسبح', ic: '🏊', x: -1.9, z: -9.6, yaw: 0.5 },
  { nm: 'منسدح على كرسي الشمس', ic: '⛱️', x: -3.4, z: -7.86, yaw: 0, pit: -0.03, eye: 0.93, my: 0.4 },
  { nm: 'الموقد والبحر', ic: '🏮', x: 8.6, z: -10.42, yaw: 0, eye: 1.16, my: 0.5 },
  { nm: 'الحافة', ic: '🌊', x: 3.6, z: -15.0, yaw: 0.25, sky: true },
  { nm: 'غرفة النوم', ic: '🛏️', x: 12.9, z: -2.5, yaw: 0.05 },
  { nm: 'المطبخ', ic: '☕', x: 2.3, z: 5.0, yaw: -PI / 2 - 0.15 },
];
const SHORE = [
  { nm: 'البساط', ic: '🧺', x: -0.1, z: 1.25, yaw: 0.05, eye: 0.86, my: 0.03 },
  { nm: 'جنب النار', ic: '🔥', x: 2.7, z: 1.5, yaw: 0, eye: 1.1, my: 0.42 },
  { nm: 'العريش', ic: '⛱️', x: -6.9, z: 3.0, yaw: 0.02, eye: 1.0, my: 0.5 },
  { nm: 'منسدح على كرسي البحر', ic: '🏖️', x: 8.96, z: -0.82, yaw: -0.2, pit: -0.03, eye: 1.0, my: 0.44 },
  { nm: 'طرف الموج', ic: '🌊', x: -1.6, z: -5.6, yaw: 0.35 },
  { nm: 'من ورا', ic: '🌴', x: 0.6, z: 9.2, yaw: 0.1 },
];
/* المشوار: جالس بالسيارة، وزاويتين من برّا للتأمّل */
const DRIVE = [
  { nm: 'مقعد السايق', ic: '🚗', x: -0.43, z: 2.73, yaw: -0.12, pit: -0.06, eye: 1.26, still: 1 },
  { nm: 'المقعد الثاني', ic: '💺', x: 0.43, z: 2.73, yaw: -0.5, pit: -0.04, eye: 1.24, still: 1 },
  { nm: 'من ورا السيارة', ic: '🎥', x: -0.9, z: 9.4, yaw: -0.13, pit: -0.17, eye: 2.5 },
  { nm: 'من جهة البحر', ic: '🌊', x: 2.1, z: -2.6, yaw: 2.35, pit: -0.05, eye: 1.25, still: 1 },
];
/* ⛵ السفينة: y من خريطة السطح (لو ما كتبناه). lock: مكان تطالع منه بس. out: من برّا، السفينة هي اللي تتمايل */
const SHIP = [
  { nm: 'السطح العالي', ic: '⛵', x: -1.8, z: 3.9, yaw: -0.12, pit: 0.04 },
  { nm: 'مقدمة السفينة', ic: '🧭', x: 1.35, z: -11.1, yaw: -0.02, pit: -0.02 },
  { nm: 'جلسة السطح', ic: '🧺', x: -1.85, z: -10.2, yaw: -0.16, pit: 0.02, eye: 0.84, my: 0.05 },
  { nm: 'منسدح تحت الأشرعة', ic: '🌌', x: 1.92, z: 8.5, yaw: 0.3, pit: 0.82, eye: 0.42, my: 0.1 },
  { nm: 'وسط السفينة', ic: '🪵', x: -2.6, z: -3.2, yaw: -0.5, pit: 0.1 },
  { nm: 'المؤخرة', ic: '🌊', x: 0.1, z: 14.6, yaw: 0, pit: 0.02 },
  { nm: 'فوق الصاري', ic: '🔭', x: 0.05, y: 10.02, z: -9.72, yaw: 0.1, pit: -0.27, lock: 1 },
  { nm: 'من برّا', ic: '🎥', x: -21, y: 1.2, z: -17, yaw: -2.24, pit: 0.07, lock: 1, out: 1, still: 1 },
];
const at = (/[?&]at=(shore|drive|ship)(&|$)/.exec(location.search) || [])[1] || 'villa', K = 'rawqan_drive', CRUISE = [{ v: 8, nm: 'على مهلك' }, { v: 15, nm: 'رايق' }, { v: 23, nm: 'سريع' }];
const OTHER = [['villa', '🏡 الفيلا'], ['shore', '🏖️ الشاطئ'], ['drive', '🚗 المشوار'], ['ship', '⛵ السفينة']].filter((x) => x[0] !== at);
let day = false; const near = (p, h) => { const n = airAt(p, h, at === 'shore' ? 'beach' : undefined); if (day && at === 'villa') n.fire = 0; return n; }; /* المدفأة طافية بالنهار */
const go = (k) => (inShell() ? travel(k) : (location.href = k === 'villa' ? 'villa.html' : 'villa.html?at=' + k));
const base = (S) => ({ home: inShell() ? '/vr/' : /[?&]from=worlds(&|$)/.test(location.search) ? '../apps/ninja-worlds/' : './#scenes', start: S[0], spots: S, cards: S.map((s, i) => ({ id: 's' + i, ic: s.ic, nm: s.nm, go: (P) => P.goSpot(s) })), near, timed: (P, k) => { day = k === 'day'; }, built: (P) => { day = P.v.k === 'day'; },
  menuRows: () => [OTHER.slice(0, 2), OTHER.slice(2)].filter((a) => a.length).map((a) => a.map((x) => ({ k: 'at:' + x[0], t: x[1] }))), act: (k) => { if (k.startsWith('at:')) { go(k.slice(3)); return true; } return false; } });
const hi = (t, id, tip) => (P, C) => { C.say(t, 2400); setTimeout(() => C.on && C.once(id, tip, 7000), 3200); };

let o;
if (at === 'drive') {
  let C = null; try { C = JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) { C = null; } C = { s: C && CRUISE[C.s] ? C.s : 1, c: C && PAINTS[C.c] ? C.c : 0 };
  const ride = new Ride(0.55), save = () => { try { localStorage.setItem(K, JSON.stringify(C)); } catch (e) { /* */ } }; let want = CRUISE[C.s].v, was = false, me = null; const say = (t) => { if (me.core && me.core.on) me.core.say(t, 1600); else me.msg(t, 1600); };
  const cards = () => { if (me && me.cd.spd) { me.cd.spd.lastChild.textContent = CRUISE[C.s].nm; me.cd.col.lastChild.textContent = PAINTS[C.c].nm; } };
  const speed = (i) => { C.s = (i + CRUISE.length) % CRUISE.length; want = CRUISE[C.s].v; save(); cards(); say('🏁 ' + CRUISE[C.s].nm); }, paint = (i) => { C.c = (i + PAINTS.length) % PAINTS.length; me.v.paint(C.c); save(); cards(); say('🎨 ' + PAINTS[C.c].nm); };
  const B = base(DRIVE);
  o = { ...B, site: 'drive', shellId: 'drive', title: '🚗 مشوار البحر', fixed: true, noMarks: true, lName: 'فوق أسرع، تحت أهدى', push: (p) => p,
    cards: [...B.cards, { id: 'spd', ic: '🏁', nm: 'السرعة', sub: CRUISE[C.s].nm, go: () => speed(C.s + 1) }, { id: 'col', ic: '🎨', nm: 'اللون', sub: PAINTS[C.c].nm, go: () => paint(C.c + 1) }],
    built: (P) => { me = P; P.v.paint(C.c); P.v.v = want; }, timed: null, near: () => ({ sea: 0.42, in: 0, fire: 0, pan: 0.5 }), sound: (ac, P) => { ride.v = 0.55 * (P.air.v / 0.7); ride.start(ac); },
    axis: (r, dt, P) => { const y = r ? r.ly || 0 : 0; if (Math.abs(y) > 0.25) want = clamp(want - y * 9 * dt, 0, 27); }, padA: () => paint(C.c + 1),
    tick: (P, dt) => { const v = P.v; v.v += (want - v.v) * (1 - Math.exp(-0.7 * dt)); if (Math.abs(want - v.v) < 0.02) v.v = want; if (!P.ac) ride.ac = null; ride.v = 0.55 * (P.air.v / 0.7); ride.set(v.v); if (v.pass && !was && v.v > 4) ride.pass(); was = !!v.pass; },
    rows: () => [{ k: 'sp+', t: '◀ زاوية ثانية' }, { k: 'spd', t: '🏁 السرعة' }, { k: 'tm', t: '🌇 الوقت' }],
    menuRows: () => [[{ k: 'spd', t: '🏁 ' + CRUISE[C.s].nm }, { k: 'col', t: '🎨 ' + PAINTS[C.c].nm }], ...B.menuRows()],
    act: (k, P) => { if (k === 'spd') { speed(C.s + 1); return true; } if (k === 'col') { paint(C.c + 1); return true; } return B.act(k, P); },
    ready: hi('🚗 مشوار سعيد', 'drive', 'الطريق يمشي لحاله. البحر على يمينك') };
} else if (at === 'ship') {
  const KS = 'rawqan_ship', GO = [{ v: 0, nm: 'واقفة' }, { v: 2.5, nm: 'على مهل' }, { v: 4.5, nm: 'الريح معنا' }], SW = [{ v: 0, nm: 'ثابتة' }, { v: 1, nm: 'هادي' }, { v: 2, nm: 'موج' }]; let C = null; try { C = JSON.parse(localStorage.getItem(KS) || 'null'); } catch (e) { C = null; }
  C = { g: C && GO[C.g] ? C.g : 1, w: C && SW[C.w] ? C.w : 1 }; const save = () => { try { localStorage.setItem(KS, JSON.stringify(C)); } catch (e) { /* */ } }, snd = new Deckside(0.6), gl = new Ride(0.5, true); let me = null, D = null, want = GO[C.g].v, gull = 9; const say = (t) => me.tell(t);
  const cards = () => { if (me && me.cd.go) { me.cd.go.lastChild.textContent = GO[C.g].nm; me.cd.sw.lastChild.textContent = SW[C.w].nm; } };
  const speed = () => { C.g = (C.g + 1) % GO.length; want = GO[C.g].v; save(); cards(); say('⛵ ' + GO[C.g].nm); }, sway = () => { C.w = (C.w + 1) % SW.length; save(); cards(); say('🌊 التمايل: ' + SW[C.w].nm); }, B = base(SHIP);
  o = { ...B, site: 'ship', shellId: 'ship', title: '⛵ السفينة', timed: null, push: (p, x, z) => (D ? D.slide({ x, z }, p) : p), floor: (x, z) => (D ? D.at(x, z) : 0), hit: (a, d) => (D ? D.hit(a, d) : null), skyOk: (P, d) => !D || D.open((P.core && P.core.on ? P.core.cam : P.cam).position, d),
    cards: [...B.cards, { id: 'go', ic: '💨', nm: 'السرعة', sub: GO[C.g].nm, go: speed }, { id: 'sw', ic: '🌊', nm: 'التمايل', sub: SW[C.w].nm, go: sway }],
    built: (P) => { me = P; D = P.v.deck; for (const s of SHIP) if (s.y == null) s.y = D.at(s.x, s.z) || 0; P.pos.y = P.spot ? P.spot.y : 0; P.v.v = want; },
    near: (p) => ({ sea: p.y > 9 ? 0.34 : 0.6 + 0.25 * clamp(-(p.z + 6) / 6, 0, 1), in: 0, fire: 0, pan: 0 }), sound: (ac, P) => { snd.v = 0.6 * (P.air.v / 0.7); snd.start(ac); gl.start(ac); gl.v = 0; }, padA: speed, padKeys: [['A', 'سرعة السفينة']],
    tick: (P, dt) => {
      const v = P.v, S = v.sway, s = P.spot, calm = P.lr ? 0.12 : 1; v.v += (want - v.v) * (1 - Math.exp(-0.35 * dt)); if (Math.abs(want - v.v) < 0.01) v.v = want; S.out = s && s.out ? 1 : 0; S.k = SW[C.w].v * (S.out ? 1.7 : 1) * calm; if (!P.ac) snd.ac = gl.ac = null;
      snd.v = 0.6 * (P.air.v / 0.7); snd.tick(dt, v.t, v.v, S.a); gl.v = 0.5 * (P.air.v / 0.7); gull -= dt; if (gull < 0) { gull = 14 + Math.random() * 26; if (v.nf() < 0.3) gl.gull(Math.random() * 1.6 - 0.8); }
    },
    menuRows: () => [[{ k: 'go', t: '💨 ' + GO[C.g].nm }, { k: 'sw', t: '🌊 التمايل: ' + SW[C.w].nm }], ...B.menuRows()], act: (k, P) => { if (k === 'go') { speed(); if (P.core) P.core.page(P.core.cur); return true; } if (k === 'sw') { sway(); if (P.core) P.core.page(P.core.cur); return true; } return B.act(k, P); },
    ready: hi('⛵ حيّاك على السفينة', 'ship', 'طالع أي حلقة وتروح لها. التمايل تقدر توقفه من القائمة') };
} else if (at === 'shore') o = { ...base(SHORE), site: 'beach', shellId: 'shore', title: '🏖️ شاطئ العريش', push: (p) => push(p, 0.24, SITES.beach), ready: hi('🏖️ حيّاك بالشاطئ', 'shore', 'طالع أي حلقة على الأرض وتروح لها') };
else o = { ...base(VILLA), site: 'villa', shellId: 'villa', title: '🏡 فيلا على البحر', push: (p) => push(p), skyOk: (P, d) => P.v.open((P.core && P.core.on ? P.core.cam : P.cam).position, d), /* جوّا الفلة: من الزجاج وفتحة السقف بس */ ready: hi('🏡 حيّاك بالفيلا', 'villa', 'طالع أي حلقة على الأرض وتروح لها') };
document.title = o.title.replace(/^\S+\s/, '') + ' — روقان';
window.__place = new Place(o);
window.__place.start();
