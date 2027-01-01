/* 🏡 فيلا على البحر (روقان): مكان واقعي تتمشّى فيه وتجلس، بالشاشة العادية وباليد وبالنظارة.
   المكان والضوء من ../apps/shared/villa، والمشي والنظارة من ../apps/shared/place.js */
import { Place } from '../apps/shared/place.js';
import { push } from '../apps/shared/villa/villa.js';
import { near as airAt } from '../apps/shared/villa/room.js';
import { inShell } from '../apps/shared/vr-shell.js';

const PI = Math.PI;
/* أجمل الزوايا: واقف أو جالس (eye = ارتفاع عينك). بالنظارة تطالع الحلقة وتروح لها */
const SPOTS = [
  { nm: 'الصالة', ic: '🏡', x: -0.2, z: 6.3, yaw: 0.1 },
  { nm: 'كنبة الصالة', ic: '🛋️', x: -4.35, z: 3.62, yaw: 0, eye: 1.16, my: 0.5 },
  { nm: 'المدفأة', ic: '🔥', x: 5.3, z: 2.2, yaw: -PI / 2 + 0.35, eye: 1.14, my: 0.5 },
  { nm: 'طرف المسبح', ic: '🏊', x: -1.9, z: -9.6, yaw: 0.5 },
  { nm: 'كرسي الشمس', ic: '⛱️', x: -3.4, z: -8.3, yaw: 0.1, eye: 0.95, my: 0.4 },
  { nm: 'الموقد والبحر', ic: '🏮', x: 8.6, z: -10.42, yaw: 0, eye: 1.16, my: 0.5 },
  { nm: 'الحافة', ic: '🌊', x: 3.6, z: -15.0, yaw: 0.25 },
  { nm: 'غرفة النوم', ic: '🛏️', x: 12.9, z: -2.5, yaw: 0.05 },
  { nm: 'المطبخ', ic: '☕', x: 2.3, z: 5.0, yaw: -PI / 2 - 0.15 },
];
/* الصوت يتغيّر حسب مكانك (room.js)، والمدفأة طافية بالنهار */
let day = false; const near = (p, h) => { const n = airAt(p, h); if (day) n.fire = 0; return n; };
window.__place = new Place({ site: 'villa', shellId: 'villa', title: '🏡 فيلا على البحر', home: inShell() ? '/vr/' : './', start: SPOTS[0], spots: SPOTS, push, cards: SPOTS.map((s, i) => ({ id: 's' + i, ic: s.ic, nm: s.nm, go: (P) => P.goSpot(s) })), near, timed: (P, k) => { day = k === 'day'; }, built: (P) => { day = P.v.k === 'day'; }, ready: (P, K) => { K.say('🏡 حيّاك بالفيلا', 2400); setTimeout(() => K.on && K.once('villa', 'طالع أي حلقة على الأرض وتروح لها. أو امشِ بيدك', 7000), 3200); } });
window.__place.start();
