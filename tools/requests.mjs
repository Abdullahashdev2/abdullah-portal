#!/usr/bin/env node
/* ✨ طلبات «اطلب عالمك» (Firestore: requests/) — للفريق بس، يحتاج FIREBASE_SERVICE_ACCOUNT
   node tools/requests.mjs                       ← قائمة الطلبات
   node tools/requests.mjs show <رقم>            ← تفاصيل طلب (الرقم = أول ٦ حروف، مثل ABC123)
   node tools/requests.mjs file <رقم>            ← يكتب مسودة العالم في private-worlds/req-<رقم>.json (مو بالريبو) عشان نعدّلها
   node tools/requests.mjs status <رقم> review   ← review / building / closed
   node tools/requests.mjs publish <رقم>         ← يفحص private-worlds/req-<رقم>.json ويرفعه لـ worlds/ ويعطي صاحب الطلب صلاحيته ويخلي الطلب «جاهز»
   ⚠️ عوالم العملاء ما تنحط في apps/ninja-worlds/data (الريبو عام، وفيها اسم الطفل) — تنحفظ في Firestore بس */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { serviceAccount, accessToken, toFs, fromFs } from '../server/lib/gcp.mjs';
import { checkWorld } from '../apps/ninja-worlds/worldcheck.js';

const [cmd = 'list', idArg, extra] = process.argv.slice(2);
const sa = serviceAccount();
if (!sa) { console.error('🔑 يحتاج FIREBASE_SERVICE_ACCOUNT (ملف حساب الخدمة كـ JSON أو base64) — شوف docs/ACCESS.md'); process.exit(1); }
const base = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents/`;
const H = async () => ({ authorization: 'Bearer ' + (await accessToken(sa)), 'content-type': 'application/json' });
const obj = (d) => { const o = {}; for (const [k, v] of Object.entries(d.fields || {})) o[k] = fromFs(v); return o; };
async function list(col) {
  const out = []; let tok = '';
  do { const r = await fetch(base + col + '?pageSize=300' + (tok ? '&pageToken=' + tok : ''), { headers: await H() }); if (!r.ok) throw new Error(col + ' ' + r.status); const j = await r.json(); for (const d of j.documents || []) out.push({ id: d.name.split('/').pop(), ...obj(d) }); tok = j.nextPageToken || ''; } while (tok);
  return out;
}
async function patch(path, fields, exists = true) {
  const q = Object.keys(fields).map((k) => 'updateMask.fieldPaths=' + encodeURIComponent(k)).join('&') + (exists ? '&currentDocument.exists=true' : '');
  const r = await fetch(base + path + '?' + q, { method: 'PATCH', headers: await H(), body: JSON.stringify({ fields: toFs(fields).mapValue.fields }) });
  if (!r.ok) throw new Error('patch ' + path + ' ' + r.status + ' ' + (await r.text()).slice(0, 200));
}
const short = (id) => id.slice(0, 6).toUpperCase();
const date = (t) => (t ? new Date(t).toISOString().slice(0, 16).replace('T', ' ') : '—');
async function find(id) {
  if (!id) { console.error('اكتب رقم الطلب (أول ٦ حروف)'); process.exit(1); }
  const all = (await list('requests')).filter((r) => short(r.id) === id.toUpperCase() || r.id === id);
  if (all.length !== 1) { console.error(all.length ? 'أكثر من طلب بهالرقم — اكتب الرقم الكامل' : 'ما لقيت الطلب ' + id); process.exit(1); }
  return all[0];
}
const wid = (r) => 'req-' + short(r.id).toLowerCase();
const fileOf = (r) => 'private-worlds/' + wid(r) + '.json';

if (cmd === 'list') {
  const all = (await list('requests')).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  console.log(`📨 ${all.length} طلب`);
  for (const r of all) console.log(`${short(r.id)}  ${date(r.createdAt)}  [${r.status}]  ${r.plan}  ${r.look}  ${(r.goals || []).join('+')}  ${r.level}  لـ«${r.forName || '—'}»  ${r.worldName || ''}`);
} else if (cmd === 'show') {
  const r = await find(idArg); const { draft, ...rest } = r; console.log(JSON.stringify(rest, null, 2)); console.log('مسودة العالم:', draft ? draft.length + ' حرف' : 'ما فيه');
} else if (cmd === 'file') {
  const r = await find(idArg); const D = JSON.parse(r.draft || 'null'); const errs = checkWorld(D);
  mkdirSync('private-worlds', { recursive: true }); const f = fileOf(r);
  if (existsSync(f) && extra !== '--force') { console.error('⚠️ الملف موجود: ' + f + ' (أضف --force للكتابة فوقه)'); process.exit(1); }
  writeFileSync(f, JSON.stringify(D, null, 2)); console.log((errs.length ? '⚠️ ' + errs[0] : '✅') + ' ' + f + ' — عدّله، بعدين: node tools/requests.mjs publish ' + short(r.id));
  await patch('requests/' + r.id, { status: 'building', updatedAt: Date.now() }); console.log('🛠️ حالة الطلب: نبنيه');
} else if (cmd === 'status') {
  if (!['new', 'review', 'building', 'closed'].includes(extra)) { console.error('الحالة لازم: new / review / building / closed'); process.exit(1); }
  const r = await find(idArg); await patch('requests/' + r.id, { status: extra, updatedAt: Date.now() }); console.log('✅ ' + short(r.id) + ' ← ' + extra);
} else if (cmd === 'publish') {
  const r = await find(idArg); const f = fileOf(r);
  const D = JSON.parse(existsSync(f) ? readFileSync(f, 'utf8') : r.draft); const errs = checkWorld(D);
  if (errs.length) { console.error('❌ العالم فيه أخطاء:\n- ' + errs.join('\n- ')); process.exit(1); }
  const w = wid(r), json = JSON.stringify(D); if (json.length > 900000) { console.error('العالم كبير جداً'); process.exit(1); }
  await patch('worlds/' + w, { tier: 'private', uid: r.uid, name: String(D.name).slice(0, 60), json, updatedAt: Date.now() }, false);
  /* الصلاحية: نضيف العالم لقائمة صاحب الطلب (بدون ما نمسح شي) */
  const er = await fetch(base + 'entitlements/' + r.uid, { headers: await H() }); const ent = er.ok ? obj(await er.json()) : {};
  const items = Array.from(new Set([...(ent.items || []), 'ninja-worlds/' + w]));
  await patch('entitlements/' + r.uid, { items }, false);
  await patch('requests/' + r.id, { status: 'ready', world: w, updatedAt: Date.now() });
  console.log(`✅ ${w} انرفع (${existsSync(f) ? f : 'المسودة كما هي'}) — صاحب الطلب يشوف «🎮 العب عالمك» في صفحة «اطلب عالمك»`);
} else { console.error('أمر غير معروف: ' + cmd); process.exit(1); }
