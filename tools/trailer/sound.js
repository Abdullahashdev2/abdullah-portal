#!/usr/bin/env node
/* 🔊 موسيقى الفيديو التعريفي: تتألّف لكل لعبة وتنضبط على القصّات بالضبط
   node tools/trailer/sound.js ninja-worlds   (أو: all)
   🎻 من 13.8: تعزفها أوركسترا حقيقية مسجّلة (VSCO 2 CE، CC0) عبر orchestra.py
      git clone --filter=blob:none https://github.com/sgossner/VSCO-2-CE  ثم  VSCO_DIR=... (الافتراضي /home/user/sgossner/vsco-2-ce)
      --synth = التأليف القديم بالمتصفح (أصوات إلكترونية) لو المكتبة مو موجودة
   - تحسب وقت كل قصّة من نفس أطوال اللقطات اللي يستعملها make.js (البطاقة + اللقطات + الخاتمة − التداخل)
   - تأليف بالمتصفح (OfflineAudioContext) بدون ملفات صوت خارجية: طبول، باص، كوردات، أربيجيو، «ووش» قبل كل قصّة و«ضربة» عليها
   - كل لقطة تبدأ «مازورة» جديدة، فالضربة دايماً على أول نبضة
   - ffmpeg يدمج الصوت بالفيديو (الصورة ما تتغيّر) */
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync, spawnSync } = require('child_process');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..'), X = 0.35;

/* 🎼 ستايل كل لعبة (ممكن تنكتب داخل ملف اللعبة كـ music: {...}) */
const STYLES = {
  epic: { bpm: 124, root: 45, minor: true, prog: [0, 8, 3, 10], drums: 'epic', lead: 'saw', bright: 2600 },
  playful: { bpm: 128, root: 48, minor: false, prog: [0, 7, 9, 5], drums: 'clap', lead: 'bell', bright: 4200 },
  drive: { bpm: 132, root: 43, minor: true, prog: [0, 8, 5, 10], drums: 'drive', lead: 'saw', bright: 3200 },
};
const DEFAULT = { 'ninja-worlds': 'epic', 'memory-game': 'playful', 'ali-draws': 'playful', 'saeq-albatal': 'drive' };

function timeline(S) {
  const fps = S.fps || 24, f = (d) => Math.round(d * fps) / fps;
  const lens = [f(S.introDur || 1.8), ...S.shots.map((s) => f(s.dur)), f(S.outroDur || 2.2)];
  const cuts = []; let t = 0; lens.forEach((l, i) => { if (i) cuts.push(t); t += l - X; });
  return { lens, cuts, total: t + X };
}

/* يشتغل داخل المتصفح — يرجّع WAV (base64) */
async function compose({ cuts, total, M }) {
  const SR = 44100, ctx = new OfflineAudioContext(2, Math.ceil(SR * total), SR);
  const master = ctx.createGain(); master.gain.value = 0.8;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.2;
  master.connect(comp); comp.connect(ctx.destination);
  /* صدى (reverb) بسيط من ضوضاء تخفت */
  const rv = ctx.createConvolver(), ir = ctx.createBuffer(2, SR * 2.4, SR);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2); }
  rv.buffer = ir; const rvG = ctx.createGain(); rvG.gain.value = 0.32; rv.connect(rvG); rvG.connect(master);
  const noiseBuf = ctx.createBuffer(1, SR * 2, SR); { const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const out = (node, g = 1, wet = 0.2, pan = 0) => { const gn = ctx.createGain(); gn.gain.value = g; const p = ctx.createStereoPanner(); p.pan.value = pan; node.connect(gn); gn.connect(p); p.connect(master); if (wet) { const s = ctx.createGain(); s.gain.value = wet; p.connect(s); s.connect(rv); } return gn; };
  const env = (g, t, a, peak, d, sus = 0) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(Math.max(0.0001, sus), t + a + d); };
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const noise = (t, dur, { type = 'bandpass', f0 = 1000, f1 = f0, q = 1, peak = 0.5, a = 0.002, wet = 0.15, pan = 0 } = {}) => {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; const fl = ctx.createBiquadFilter(); fl.type = type; fl.Q.value = q;
    fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur); const g = ctx.createGain(); env(g, t, a, peak, dur);
    s.connect(fl); fl.connect(g); out(g, 1, wet, pan); s.start(t, Math.random()); s.stop(t + dur + a + 0.05);
  };
  const tone = (t, f0, f1, dur, { type = 'sine', peak = 0.5, a = 0.003, wet = 0.1, cut = 0, pan = 0 } = {}) => {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain(); env(g, t, a, peak, dur); let n = o;
    if (cut) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(cut, t); fl.frequency.exponentialRampToValueAtTime(Math.max(200, cut * 0.25), t + dur); o.connect(fl); n = fl; }
    n.connect(g); out(g, 1, wet, pan); o.start(t); o.stop(t + a + dur + 0.05);
  };
  /* 🥁 الطبول */
  const kick = (t, p = 0.9) => tone(t, 150, 42, 0.38, { peak: p, wet: 0.04 });
  const snare = (t) => { noise(t, 0.18, { f0: 2200, q: 0.7, peak: 0.32, wet: 0.25 }); tone(t, 210, 160, 0.12, { type: 'triangle', peak: 0.22, wet: 0.1 }); };
  const clap = (t) => { for (const d of [0, 0.012, 0.026]) noise(t + d, 0.09, { f0: 1500, q: 1.2, peak: 0.25, wet: 0.3 }); };
  const hat = (t, p = 0.09) => noise(t, 0.04, { type: 'highpass', f0: 8000, peak: p, wet: 0.05, pan: 0.2 });
  const tom = (t, f) => tone(t, f, f * 0.55, 0.3, { peak: 0.55, wet: 0.2 });
  /* 🌊 الانتقالات */
  const whoosh = (t, len = 0.55) => noise(Math.max(0, t - len), len, { f0: 300, f1: 6000, q: 0.8, peak: 0.28, a: len * 0.85, wet: 0.35, pan: -0.3 });
  const impact = (t, big = false) => { tone(t, 90, 30, big ? 1.4 : 0.7, { peak: big ? 1 : 0.8, wet: 0.2 }); noise(t, big ? 1.6 : 0.6, { type: 'lowpass', f0: 6000, f1: 300, peak: big ? 0.5 : 0.3, wet: 0.5 }); };
  const riser = (t0, t1) => { noise(t0, t1 - t0, { f0: 200, f1: 5000, q: 2, peak: 0.25, a: (t1 - t0) * 0.95, wet: 0.4 }); tone(t0, hz(M.root + 12), hz(M.root + 24), t1 - t0, { type: 'sawtooth', peak: 0.05, a: (t1 - t0) * 0.9, cut: 1600, wet: 0.3 }); };
  /* 🎹 الكوردات */
  const chord = (deg) => { const third = M.minor ? ([0].includes(deg) ? 3 : 4) : ([9, 2, 4].includes(deg) ? 3 : 4); return [0, third, 7].map((x) => M.root + 12 + deg + x); };
  const pad = (t, dur, notes, p = 0.05) => notes.forEach((n, i) => { for (const det of [-6, 6]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = det; const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = M.bright * 0.5; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(p, t + 0.08); g.gain.setValueAtTime(p, t + dur - 0.12); g.gain.linearRampToValueAtTime(0.0001, t + dur); o.connect(fl); fl.connect(g); out(g, 1, 0.35, (i - 1) * 0.35); o.start(t); o.stop(t + dur + 0.02); } });
  const pluck = (t, n, p = 0.09) => M.lead === 'bell' ? (tone(t, hz(n), hz(n), 0.5, { peak: p, wet: 0.35, pan: 0.25 }), tone(t, hz(n) * 2.01, hz(n) * 2.01, 0.25, { peak: p * 0.4, wet: 0.35 })) : tone(t, hz(n), hz(n), 0.18, { type: 'sawtooth', peak: p * 0.8, cut: M.bright, wet: 0.3, pan: 0.25 });
  const bass = (t, n, d) => tone(t, hz(n - 12), hz(n - 12), d, { type: M.drums === 'drive' ? 'sawtooth' : 'triangle', peak: 0.28, cut: 900, wet: 0.02 });

  const beat = 60 / M.bpm, end = cuts[cuts.length - 1];
  /* البداية: صعود لين أول قصّة */
  riser(0.15, cuts[0]); tone(0.05, hz(M.root), hz(M.root), cuts[0], { type: 'sine', peak: 0.12, a: 0.6, wet: 0.3 });
  let ci = 0;
  for (let s = 0; s < cuts.length - 1; s++) {
    const a = cuts[s], b = cuts[s + 1];
    whoosh(a); impact(a, s === 0);
    const deg = M.prog[ci++ % M.prog.length], ch = chord(deg);
    pad(a, b - a + 0.15, ch);
    let i = 0;
    for (let t = a; t < b - 0.05; t += beat / 2, i++) {
      const onBeat = i % 2 === 0, bt = Math.floor(i / 2) % 4;
      if (M.drums === 'epic') { if (onBeat && (bt === 0 || bt === 2)) kick(t); if (onBeat && (bt === 1 || bt === 3)) snare(t); hat(t, onBeat ? 0.06 : 0.1); }
      else if (M.drums === 'clap') { if (onBeat) kick(t, 0.6); if (onBeat && (bt === 1 || bt === 3)) clap(t); hat(t, 0.07); }
      else { if (onBeat) kick(t, 0.85); if (onBeat && (bt === 1 || bt === 3)) snare(t); hat(t, 0.11); }
      bass(t, ch[0] - 12 + (M.drums === 'drive' && !onBeat ? 12 : 0), beat / 2 - 0.02);
      /* أربيجيو ١٦ */
      pluck(t, ch[(i * 2) % 3] + 12); pluck(t + beat / 4, ch[(i * 2 + 1) % 3] + (i % 4 === 3 ? 24 : 12), 0.06);
    }
    if (M.drums === 'epic' && b - a > 1.2) { tom(b - beat * 0.75, 140); tom(b - beat * 0.5, 115); tom(b - beat * 0.25, 95); }
  }
  /* الخاتمة: ضربة كبيرة + كورد طويل + جرس */
  whoosh(end, 0.7); impact(end, true);
  pad(end, total - end - 0.1, chord(0).concat([M.root + 24]), 0.06);
  tone(end + 0.25, hz(M.root + 36), hz(M.root + 36), 1.8, { peak: 0.12, wet: 0.6 }); tone(end + 0.25, hz(M.root + 43), hz(M.root + 43), 1.6, { peak: 0.07, wet: 0.6 });
  master.gain.setValueAtTime(0.8, total - 0.5); master.gain.linearRampToValueAtTime(0.0001, total);
  const buf = await ctx.startRendering();
  /* تطبيع الذروة (−1dB) ← WAV 16bit */
  const L = buf.getChannelData(0), R = buf.getChannelData(1); let pk = 0; for (let i = 0; i < L.length; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i]));
  const k = pk > 0 ? 0.89 / pk : 1, n = L.length, ab = new ArrayBuffer(44 + n * 4), v = new DataView(ab);
  const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, SR, true); v.setUint32(28, SR * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) { v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i] * k)) * 32767, true); v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i] * k)) * 32767, true); }
  let bin = ''; const u = new Uint8Array(ab); for (let i = 0; i < u.length; i += 32768) bin += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
  /* 💓 قوة الإيقاع لكل ١/٣٠ ث (البوابة تنبض معها بدون ما تحلّل الصوت) */
  const hop = Math.round(SR / 30), rms = []; let mx = 0;
  for (let i = 0; i < n; i += hop) { let s = 0; for (let j = i; j < Math.min(n, i + hop); j++) s += L[j] * L[j] + R[j] * R[j]; const r = Math.sqrt(s / (2 * hop)); rms.push(r); mx = Math.max(mx, r); }
  const out2 = rms.map((r, i) => { const prev = i ? rms[i - 1] : 0; return Math.round(Math.min(1, Math.pow(r / mx, 1.6) + Math.max(0, r - prev) / mx * 2) * 100) / 100; });
  return { wav: btoa(bin), env: out2 };
}

/* 🎻 أوركسترا حقيقية: orchestra.py يكتب WAV، وهنا نطلع منه نبض البوابة
   (نفس معادلة compose بس أُس 3: الأوركسترا أكثف من الإلكتروني، فالنبض يطلع مع الضربات بس) */
const VSCO = process.env.VSCO_DIR || '/home/user/sgossner/vsco-2-ce';
function orchestra({ cuts, total, style, wav }) {
  if (!fs.existsSync(path.join(VSCO, 'Strings'))) throw new Error('مكتبة الأوركسترا مو موجودة: ' + VSCO + ' (شوف أول الملف، أو استعمل --synth)');
  execFileSync('python3', [path.join(__dirname, 'orchestra.py'), '--vsco', VSCO, '--style', style, '--cuts', cuts.map((c) => c.toFixed(3)).join(','), '--total', total.toFixed(3), '--out', wav], { stdio: ['ignore', 'ignore', 'inherit'] });
  const b = fs.readFileSync(wav), n = (b.length - 44) >> 2, SR = 44100, hop = Math.round(SR / 30), rms = []; let mx = 0;
  for (let i = 0; i < n; i += hop) { let s = 0; for (let j = i; j < Math.min(n, i + hop); j++) { const L = b.readInt16LE(44 + j * 4) / 32768, R = b.readInt16LE(46 + j * 4) / 32768; s += L * L + R * R; } const r = Math.sqrt(s / (2 * hop)); rms.push(r); mx = Math.max(mx, r); }
  return rms.map((r, i) => { const prev = i ? rms[i - 1] : 0; return Math.round(Math.min(1, Math.pow(r / mx, 3) + Math.max(0, r - prev) / mx * 2) * 100) / 100; });
}

async function soundFor(id, browser) {
  const S = require(path.join(__dirname, id + '.js')), T = timeline(S);
  const M = { ...STYLES[(S.music && S.music.style) || DEFAULT[id] || 'epic'], ...(S.music || {}) };
  const mp4 = path.join(ROOT, 'assets/trailers', id + '.mp4'); if (!fs.existsSync(mp4)) throw new Error('ما فيه فيديو: ' + mp4);
  const vdur = +execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=duration', '-of', 'csv=p=0', mp4]).toString().trim();
  if (Math.abs(vdur - T.total) > 0.15) console.warn(`   ⚠️ طول الفيديو ${vdur.toFixed(2)} ≠ المحسوب ${T.total.toFixed(2)} — القصّات ممكن تتزحلق`);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'snd-')), wav = path.join(tmp, 'm.wav'), outp = path.join(tmp, 'o.mp4');
  const style = (S.music && S.music.style) || DEFAULT[id] || 'epic';
  let env;
  if (browser) {
    const p = await browser.newPage();
    const r = await p.evaluate(compose, { cuts: T.cuts, total: vdur || T.total, M }); await p.close();
    fs.writeFileSync(wav, Buffer.from(r.wav, 'base64')); env = r.env;
  } else env = orchestra({ cuts: T.cuts, total: vdur || T.total, style, wav });
  fs.writeFileSync(mp4.replace(/\.mp4$/, '.env.json'), JSON.stringify(env));
  /* مستوى الصوت: قياس أول ثم تعديل خطّي (ما يضغط الضربات زي loudnorm العادي) */
  const LN = 'loudnorm=I=-16:TP=-1.5:LRA=11';
  let af = LN;
  try {
    const out = spawnSync('ffmpeg', ['-hide_banner', '-i', wav, '-af', LN + ':print_format=json', '-f', 'null', '-']).stderr.toString();
    const j = JSON.parse(out.slice(out.lastIndexOf('{'), out.lastIndexOf('}') + 1));
    af = `${LN}:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`;
  } catch (e) { console.warn('   ⚠️ قياس المستوى ما نجح، loudnorm العادي'); }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', mp4, '-i', wav, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-af', af, '-ar', '44100', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', outp]);
  fs.copyFileSync(outp, mp4); fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`🔊 ${id}: ${T.cuts.length} قصّة، ${browser ? M.bpm + ' نبضة/دقيقة (إلكتروني)' : 'أوركسترا ' + style} → ${(fs.statSync(mp4).size / 1048576).toFixed(2)} MB`);
}

module.exports = { soundFor, timeline };
if (require.main === module) (async () => {
  let ids = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  if (!ids.length || ids[0] === 'all') ids = fs.readdirSync(__dirname).filter((f) => f.endsWith('.js') && !['make.js', 'sound.js'].includes(f)).map((f) => f.slice(0, -3));
  const browser = process.argv.includes('--synth') ? await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }) : null;
  for (const id of ids) await soundFor(id, browser);
  if (browser) await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
