import fn, { cleanUrl, startBody, embedOk, monthSeconds, startPlans, hintOf } from '../../server/functions/cloud-browser.mjs';
const ok = (c, m) => { console.log((c ? '✅' : '❌') + ' ' + m); if (!c) process.exitCode = 1; };
const SID = '85a208c0-8fc1-4b27-bcbc-941f6208480b', EMB = 'https://96xljbfypmn3ibra366yqapci.hyperbeam.com/haIIwI?token=QAW';
const mk = (o = {}) => { const calls = []; const f = async (url, init = {}) => { calls.push({ url, init }); if (url.includes('identitytoolkit')) { const t = JSON.parse(init.body).idToken; if (t === 'owner') return new Response(JSON.stringify({ users: [{ localId: 'u1', email: 'Boss@x.com', emailVerified: true }] })); if (t === 'unver') return new Response(JSON.stringify({ users: [{ localId: 'u2', email: 'boss@x.com', emailVerified: false }] })); if (t === 'other') return new Response(JSON.stringify({ users: [{ localId: 'u3', email: 'z@x.com', emailVerified: true }] })); return new Response('{}', { status: 400 }); }
  if (url.startsWith('https://engine.hyperbeam.com/v0/vm')) { if (init.method === 'DELETE') return new Response('', { status: o.del || 200 }); const b = JSON.parse(init.body); if (o.badProfile && typeof b.profile === 'string') return new Response('{}', { status: 400 }); if (o.st) return new Response('{}', { status: o.st }); return new Response(JSON.stringify({ session_id: SID, embed_url: o.emb || EMB, admin_token: 'adm' })); } return new Response('', { status: 599 }); }; f.calls = calls; return f; };
const env = { HYPERBEAM_API_KEY: 'k', OWNER_EMAIL: 'boss@x.com' };
const R = (b) => new Request('https://x/api/cloud-browser', { method: 'POST', body: JSON.stringify(b) });
const J = async (r) => [r.status, await r.json()];
let f = mk(), [s, d] = await J(await fn(R({ idToken: 'owner', action: 'start', region: 'AS', url: 'example.com' }), env, f));
ok(s === 200 && d.id === SID && d.embed === EMB && d.profile === SID, 'owner start → 200 + embed + profile=session');
const body = JSON.parse(f.calls.find((c) => c.url.startsWith('https://engine')).init.body);
ok(body.region === 'AS' && body.start_url === 'https://example.com/' && body.profile === true && body.kiosk === true && body.timeout.inactive === 1200, 'start body: region, start_url, profile:true, kiosk, timeouts');
ok(body.adblock === true && body.quality.mode === 'smooth' && body.fps === 30 && d.lite === false, 'extras: no ad pop-ups, smooth picture, 30 fps');
{ const f2 = mk(), [, d2] = await J(await fn(R({ idToken: 'owner', action: 'start', sharp: true }), env, f2)), b2 = JSON.parse(f2.calls.find((c) => c.url.startsWith('https://engine')).init.body), f3 = mk(), [, d3] = await J(await fn(R({ idToken: 'owner', action: 'start', lite: true }), env, f3)), b3 = JSON.parse(f3.calls.find((c) => c.url.startsWith('https://engine')).init.body); ok(b2.quality.mode === 'sharp' && !('quality' in b3) && d3.lite === true, 'sharp for reading; lite skips the extras'); }
ok(f.calls.find((c) => c.url.startsWith('https://engine')).init.headers.authorization === 'Bearer k', 'key sent only to the engine');
[s, d] = await J(await fn(R({ idToken: 'other', action: 'start' }), env, mk())); ok(s === 403, 'other account → 403');
[s, d] = await J(await fn(R({ idToken: 'unver', action: 'start' }), env, mk())); ok(s === 403, 'unverified email → 403');
[s, d] = await J(await fn(R({ idToken: 'bad', action: 'start' }), env, mk())); ok(s === 403, 'bad token → 403');
[s, d] = await J(await fn(R({ idToken: 'owner', action: 'start' }), { OWNER_EMAIL: 'boss@x.com' }, mk())); ok(s === 503 && d.code === 'no-key', 'no key → 503 no-key');
[s, d] = await J(await fn(R({ idToken: 'owner', action: 'start' }), { HYPERBEAM_API_KEY: 'k' }, mk())); ok(s === 403, 'no OWNER_EMAIL → closed');
f = mk({ badProfile: true }); [s, d] = await J(await fn(R({ idToken: 'owner', action: 'start', profile: SID }), env, f)); ok(s === 200 && f.calls.filter((c) => c.url.startsWith('https://engine')).length === 3 && d.lite === false, 'stale profile → retried with a fresh one');
[s, d] = await J(await fn(R({ idToken: 'owner', action: 'start' }), env, mk({ st: 401 }))); ok(s === 502 && d.code === 'bad-key', 'rejected key → bad-key');
[s, d] = await J(await fn(R({ idToken: 'owner', action: 'start' }), env, mk({ st: 402 }))); ok(s === 502 && d.code === 'quota', 'no credit → quota');
[s, d] = await J(await fn(R({ idToken: 'owner', action: 'start' }), env, mk({ emb: 'https://evil.com/x' }))); ok(s === 502, 'foreign embed url refused');
f = mk(); [s, d] = await J(await fn(R({ idToken: 'owner', action: 'stop', id: SID }), env, f)); ok(s === 200 && f.calls.some((c) => c.init.method === 'DELETE' && c.url.endsWith(SID)), 'stop → DELETE');
[s, d] = await J(await fn(R({ idToken: 'owner', action: 'stop', id: '../x' }), env, mk())); ok(s === 400, 'bad id refused');
[s, d] = await J(await fn(new Request('https://x', { method: 'GET' }), env, mk())); ok(s === 405, 'GET → 405');
ok(cleanUrl('javascript:alert(1)') === null && cleanUrl('https://a:b@x.com') === null && cleanUrl('data:text/html,x') === null && cleanUrl('file:///etc') === null, 'cleanUrl blocks bad schemes/credentials');
ok(startBody({ region: 'XX' }).region === 'EU' && startBody({ profile: 'x' }).profile === true, 'region/profile sanitised');
ok(embedOk(EMB) && !embedOk('http://a.hyperbeam.com') && !embedOk('https://hyperbeam.com.evil.io'), 'embedOk');
/* فحص المفتاح والاستهلاك: ما يفتح جلسة، ولصاحب الحساب بس */
{
  const M = new Date().toISOString().slice(0, 7), eng = (st, body) => { const g = mk(), calls = []; const w = async (u, i = {}) => { if (u.startsWith('https://engine')) { calls.push([i.method, u, i.headers.authorization]); return new Response(body, { status: st }); } return g(u, i); }; w.calls = calls; return w; };
  let g = eng(200, JSON.stringify({ results: [{ date: M + '-01T00:00:00Z', seconds: 5400 }, { date: '2020-01-01T00:00:00Z', seconds: 9 }] })); let [s1, d1] = await J(await fn(R({ idToken: 'owner', action: 'check' }), env, g));
  ok(s1 === 200 && d1.ok && d1.sec === 5400 && g.calls.length === 1 && g.calls[0][0] === 'GET' && g.calls[0][1] === 'https://engine.hyperbeam.com/v0/vm/usage' && g.calls[0][2] === 'Bearer k', 'check → this month usage, one read-only call'); ok(!JSON.stringify(d1).includes('"k"'), 'check never returns the key');
  [s1, d1] = await J(await fn(R({ idToken: 'other', action: 'check' }), env, g = eng(200, '[]'))); ok(s1 === 403 && g.calls.length === 0, 'check: other account → 403, service not called');
  [s1, d1] = await J(await fn(R({ idToken: 'owner', action: 'check' }), env, eng(401, '{}'))); ok(s1 === 502 && d1.code === 'bad-key', 'check: rejected key → bad-key');
  [s1, d1] = await J(await fn(R({ idToken: 'owner', action: 'check' }), env, eng(200, 'not json'))); ok(s1 === 200 && d1.ok && d1.sec === null, 'check: strange reply → still ok, no number');
  [s1, d1] = await J(await fn(R({ action: 'check' }), { OWNER_EMAIL: 'boss@x.com' }, eng(200, '[]'))); ok(s1 === 503 && d1.code === 'no-key', 'check without a key → no-key');
  ok(monthSeconds([{ d: M + '-01', n: 60 }]) === 60 && monthSeconds({ usage: [{ start: M + '-01T00:00:00Z', total: 7.6 }] }) === 8 && monthSeconds(null) === null && monthSeconds([{ d: M, n: -5 }]) === null && monthSeconds('x') === null, 'monthSeconds reads any list shape, refuses the rest');
}
/* فتح الجلسة لما ترفض الخدمة: نجرّب طلبات أخف، وبعدها نقول السبب الحقيقي */
{
  const KEY = 'SECRETKEY-abcdefghijklmnop', e2 = { HYPERBEAM_API_KEY: KEY, OWNER_EMAIL: 'boss@x.com' };
  const eng = (reply) => { const g = mk(), bodies = []; const w = async (u, i = {}) => { if (!u.startsWith('https://engine')) return g(u, i); const b = JSON.parse(i.body); bodies.push(b); const x = reply(b, bodies.length); if (x === 'throw') throw new Error('net'); return x === 'ok' ? new Response(JSON.stringify({ session_id: SID, embed_url: EMB, admin_token: 'a' })) : new Response(x[1], { status: x[0] }); }; w.bodies = bodies; return w; };
  const go = async (reply, extra = {}) => { const g = eng(reply); const [st, d] = await J(await fn(R({ idToken: 'owner', action: 'start', region: 'AS', url: 'example.com', ...extra }), e2, g)); return { st, d, b: g.bodies }; };
  const err = (st, code, message) => [st, JSON.stringify({ code, message })];
  let x = await go((b) => ('profile' in b ? err(400, 'err_x', 'profiles are not enabled') : 'ok'));
  ok(x.st === 200 && x.b.length === 3 && x.d.profile === '' && x.b[2].kiosk === true, 'profile refused → opens without saved logins');
  x = await go((b) => (b.region === 'AS' ? err(503, 'err_y', 'region has no capacity') : 'ok')); ok(x.st === 200 && x.b.at(-1).region === 'NA', 'region full → another region');
  x = await go((b) => (b.timeout.absolute > 3600 ? err(400, 'err_t', 'bad timeout') : 'ok')); ok(x.st === 200 && x.b.at(-1).timeout.absolute === 3600, 'long session refused → shorter one');
  ok(x.b.every((b) => b.timeout && b.timeout.offline <= 600 && b.timeout.inactive <= 1200 && b.timeout.absolute <= 14400), 'every try keeps its shut-off timers');
  ok(new Set(x.b.map((b) => b.tag)).size === 1 && /^cb-[0-9a-f-]{36}$/.test(x.b[0].tag), 'one tag for all tries (never two sessions)');
  x = await go(() => err(400, 'err_mystery', 'nope ' + KEY + ' https://a.hyperbeam.com/q?token=zzz')); const t = JSON.stringify(x.d);
  ok(x.st === 502 && x.d.code === 'service' && x.d.why.includes('400') && x.d.why.includes('err_mystery') && x.d.why.includes('nope'), 'unknown refusal → the real reason: ' + x.d.why);
  ok(!t.includes(KEY) && !t.includes('token=zzz'), 'the reason never carries the key or a link');
  x = await go(() => err(401, 'err_a', 'bad key')); ok(x.b.length === 1 && x.d.code === 'bad-key', 'rejected key → one try only');
  x = await go(() => err(402, 'err_b', 'payment required')); ok(x.b.length === 1 && x.d.code === 'quota', 'no credit → one try only');
  x = await go(() => err(403, 'err_c', 'add a payment method first')); ok(x.d.code === 'billing', '403 asking for a card is not called a bad key');
  x = await go(() => err(429, 'err_exceeded_vm_limit', '')); ok(x.d.code === 'limit' && x.b.length === 1, 'too many open sessions → limit');
  x = await go(() => 'throw'); ok(x.st === 502 && x.d.code === 'no-reply', 'network down → no-reply, no crash');
  x = await go(() => [500, '<html>oops</html>']); ok(x.st === 502 && x.d.why === '500', 'html error page → just the number');
  ok(startPlans(startBody({ profile: SID, region: 'NA' })).length === 5 && startPlans(startBody({ profile: SID })).filter((p) => p.region === 'NA').length === 1 && hintOf('400 · bad').code === 'service', 'plans order');
}
