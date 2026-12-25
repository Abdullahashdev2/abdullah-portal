// ⚡ فحص مخ الجودة بوقت وهمي (بدون متصفح): القديم (قبل ١٨٫٣) ضد الجديد (quality-ctl.js + نفس منطق main.js)
// على أجهزة مفترضة: تابلت تعبان من الرسم، تابلت مقفول على ٣٠، جهاز تعبان من المعالج، شاشة ١٢٠، جوال…
// الاستخدام: node tools/ninja-quality-sim.mjs  → جدول: كم مرة تغيّرت الدقة، إعادة بناء شيدرات، متوسط الميغابكسل، الإطارات، الفريمات الطويلة
import { makeCtl, frameStats } from '../apps/ninja-worlds/quality-ctl.js';
const QL = [{ dpr: 2.0, bloom: 1, msaa: 4 }, { dpr: 1.6, bloom: 1, msaa: 2 }, { dpr: 1.3, bloom: 0, msaa: 0 }, { dpr: 1.0, bloom: 0, msaa: 0 }, { dpr: 0.8, bloom: 0, msaa: 0 }];
const MPB = [3.2, 2.4, 1.5, 1.0, 0.7], DYN = [1, 0.9, 0.8, 0.7, 0.6];
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
// device: { css:[w,h], dpr, hz, cpu, gpuMP, bloomK, hitchEvery, hitchMs }
function run(dev, kind, T = 600) {
  const R = rng(7); const [cw, ch] = dev.css; const css = cw * ch;
  let qLevel = 1, dynS = 1, HQ = 1, pendHeavy = false; const st = { now: 0 };
  const basePR = (i) => { const d = Math.min(dev.dpr, QL[i].dpr); return kind === 'old' ? d : Math.min(d, Math.max(1, Math.sqrt(MPB[i] * 1e6 / css))); };
  const pr = () => basePR(qLevel) * dynS;
  const mp = () => css * pr() * pr() / 1e6;
  let miss = 0, t = 0, nextHitch = dev.hitchEvery || 1e9, extra = 0, changes = 0, rebuilds = 0, mpT = 0, frames = 0, slowF = 0, worst = 0, ft = [];
  const change = (lvl) => { changes++; extra += 8 + 6 * mp(); };
  const level = (n, live) => { const q = QL[n]; if (live && (!!q.bloom !== !!HQ)) { if (kind === 'old') { rebuilds++; extra += 1200; HQ = q.bloom; } else pendHeavy = true; } else HQ = q.bloom; qLevel = n; change(); };
  // old controller state
  let ftAcc = 0, ftN = 0, dynUp = 0, qChanged = -1e9;
  // new controller state
  const ctl = makeCtl(); const buf = new Float32Array(512); let qN = 0, qPrev = 1, upPrev = [1, 1];
  const dynIdx = () => { let b = 0; for (let i = 1; i < DYN.length; i++) if (Math.abs(DYN[i] - dynS) < Math.abs(DYN[b] - dynS)) b = i; return b; };
  const qSt = (covered) => { const i = dynIdx(), minS = Math.max(0.55, 0.6 / basePR(qLevel)); return { now: t * 1000, i, minS, canDown: i < DYN.length - 1 && DYN[i + 1] >= minS - 1e-3, canUp: i > 0, lvlDown: qLevel < 4, lvlUp: qLevel > 0, covered }; };
  const setDyn = (v) => { if (Math.abs(v - dynS) < 1e-3) return; dynS = v; change(); };
  const qAct = (a) => { const s = qSt(false), i = s.i;
    if (a === 'down' || a === 'down2') { qPrev = dynS; let j = Math.min(DYN.length - 1, i + (a === 'down2' ? 2 : 1)); while (j > i + 1 && DYN[j] < s.minS - 1e-3) j--; setDyn(DYN[j]); }
    else if (a === 'revert') setDyn(qPrev); else if (a === 'up') { upPrev = [qLevel, dynS]; setDyn(DYN[i - 1]); }
    else if (a === 'undoUp') { if (upPrev[0] !== qLevel) { dynS = upPrev[1]; level(upPrev[0], true); } else setDyn(upPrev[1]); }
    else { if (a === 'lvlUp') upPrev = [qLevel, dynS]; const old = pr(), n = qLevel + (a === 'lvlDown' ? 1 : -1), b = basePR(n); let j = 0; while (j < DYN.length - 1 && DYN[j] * b > old * 1.04) j++; dynS = DYN[j]; level(n, true); } };
  const paused = () => dev.pauseEvery && (t % dev.pauseEvery) > dev.pauseEvery - 5;
  while (t < T) {
    const vs = 1000 / dev.hz;
    const gpu = dev.gpu0 + dev.gpuMP * mp() * (HQ ? dev.bloomK : 1) * (1 + 0.15 * QL[qLevel].msaa / 4);
    let work = Math.max(dev.cpu * (0.9 + 0.2 * R()), gpu * (0.95 + 0.1 * R()));
    if (t * 1000 >= nextHitch) { work += dev.hitchMs; nextHitch += dev.hitchEvery * (0.6 + 0.8 * R()); }
    work += extra; extra = 0;
    const fms = Math.ceil(work / vs - 1e-9) * vs; const dt = fms / 1000;
    t += dt; frames++; mpT += mp() * dt; if (fms > 40 && !paused()) slowF++; if (fms > 1000 / 60 + 2 && !paused()) miss++; worst = Math.max(worst, fms);
    const d = Math.min(0.1, dt);
    if (paused()) { if (kind === 'new') { ftAcc += d; ftN++; if (qN < 512) buf[qN++] = d; if (ftAcc >= 0.6) { ftAcc = 0; ftN = 0; qN = 0; const s = qSt(true); if (ctl.earned(s)) { ctl.took(s.now); qAct(s.canUp ? 'up' : 'lvlUp'); } } } else { ftAcc = 0; ftN = 0; } continue; }
    ftAcc += d; ftN++; if (qN < 512) buf[qN++] = d;
    if (ftAcc < 0.6) continue;
    const fpsAvg = ftN / ftAcc, w = ftAcc; const FS = frameStats(buf, qN), fpsTrim = FS.fps; ftAcc = 0; ftN = 0; qN = 0;
    if (kind === 'old') {
      const since = t * 1000 - qChanged, q = QL[qLevel], minS = Math.max(0.55, 0.6 / Math.min(dev.dpr, q.dpr));
      const sd = (v) => { dynS = Math.max(minS, Math.min(1, v)); change(); };
      if (fpsAvg < 52) { dynUp = 0; if (dynS > minS + 0.01) sd(dynS - (fpsAvg < 40 ? 0.12 : 0.06)); else if (qLevel < 4 && since > 2000) { dynS = 0.85; qChanged = t * 1000; level(qLevel + 1, true); } }
      else if (fpsAvg > 58.5) { dynUp += 0.6; if (dynUp > 2.4 && dynS < 1) { dynUp = 0; sd(dynS + 0.05); } else if (dynS >= 1 && qLevel > 0 && dynUp > 12 && since > 12000) { dynUp = 0; dynS = 0.8; qChanged = t * 1000; level(qLevel - 1, true); } }
    } else { const a = ctl.tick(fpsTrim, w, { ...qSt(false), miss: FS.miss }); if (a) { qAct(a); } }
  }
  return { miss, changes, rebuilds, mp: (mpT / t).toFixed(2), fps: (frames / t).toFixed(1), slow: slowF, worst: Math.round(worst), end: 'L' + qLevel + '×' + dynS.toFixed(2) };
}
const D = {
  'tablet-mid (60Hz, GPU heavy)': { css: [1280, 800], dpr: 2, hz: 60, cpu: 9, gpu0: 2, gpuMP: 5.5, bloomK: 1.35, hitchEvery: 4000, hitchMs: 110, pauseEvery: 120 },
  'tablet-ok + hitches (fine at L1)': { css: [1280, 800], dpr: 2, hz: 60, cpu: 8, gpu0: 2, gpuMP: 3.6, bloomK: 1.3, hitchEvery: 3500, hitchMs: 120, pauseEvery: 120 },
  'tablet 30fps-capped (power save)': { css: [1280, 800], dpr: 2, hz: 30, cpu: 9, gpu0: 2, gpuMP: 3, bloomK: 1.3, hitchEvery: 6000, hitchMs: 90, pauseEvery: 120 },
  'CPU-bound (45fps, GPU light)': { css: [1280, 800], dpr: 2, hz: 60, cpu: 21.5, gpu0: 1, gpuMP: 2, bloomK: 1.3, hitchEvery: 5000, hitchMs: 90, pauseEvery: 120 },
  '120Hz strong tablet': { css: [1366, 1024], dpr: 2, hz: 120, cpu: 5, gpu0: 1, gpuMP: 1.9, bloomK: 1.3, hitchEvery: 5000, hitchMs: 80, pauseEvery: 120 },
  'phone mid (412x915)': { css: [412, 915], dpr: 2.6, hz: 60, cpu: 10, gpu0: 2, gpuMP: 11, bloomK: 1.35, hitchEvery: 4500, hitchMs: 100, pauseEvery: 120 },
  'weak phone (CPU+GPU)': { css: [412, 915], dpr: 2, hz: 60, cpu: 26, gpu0: 3, gpuMP: 20, bloomK: 1.4, hitchEvery: 4000, hitchMs: 150, pauseEvery: 0 },
};
const rows = [];
for (const [n, d] of Object.entries(D)) { const o = run(d, 'old'), w = run(d, 'new'); rows.push([n, o, w]); }
console.log('| device (10 min) | old: res changes / shader rebuilds / avg MP / fps / frames>40ms / missed-60Hz / end | new: same |');
for (const [n, o, w] of rows) console.log(`| ${n} | ${o.changes} / ${o.rebuilds} / ${o.mp} / ${o.fps} / ${o.slow} / ${o.miss} / ${o.end} | ${w.changes} / ${w.rebuilds} / ${w.mp} / ${w.fps} / ${w.slow} / ${w.miss} / ${w.end} |`);
