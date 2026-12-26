// Three separate browsers over the real public relays: host, join by code,
// join by link, play a round, get tagged, leave.
import fs from 'node:fs';
import { start } from './serve.mjs';
import assert from 'node:assert';
fs.mkdirSync('tests/shots', { recursive: true });
const { url, browser, stop } = await start(), errors = [];
const open = async (name, q = '') => { const c = await browser.newContext({ viewport: { width: 900, height: 600 } }), p = await c.newPage(); p.on('pageerror', e => errors.push(name + ': ' + e.message)); await p.goto(url + q); await p.waitForFunction(() => window.hs); await p.fill('#name', name); return p; };
const all = (ps, f, a) => Promise.all(ps.map(p => p.waitForFunction(f, a, { timeout: 45000 })));
try {
  const A = await open('Ann'); await A.click('#host'); const code = await A.evaluate(() => hs.code); assert.match(code, /^[A-Z]{4}$/);
  const B = await open('Bob'), C = await open('Cat', '?join=' + code); assert.equal(await C.inputValue('#ci'), code);
  await B.fill('#ci', code.toLowerCase()); const t = Date.now(); await B.click('#go'); await C.click('#go');
  await all([A, B, C], () => hs.players.size === 3); console.log('joined in', Date.now() - t, 'ms');
  assert.deepEqual(await B.evaluate(() => [...hs.players.values()].map(q => q.n).sort()), ['Ann', 'Bob', 'Cat']);
  const seekers = [], ps = [A, B, C];
  for (let round = 0; round < 6; round++) {
    await A.selectOption('#map', '7'); await A.click('#start');
    await all(ps, k => hs.R && hs.R.k !== k, round ? seekers[round - 1].k : -1);
    const r = await Promise.all(ps.map(p => p.evaluate(() => ({ s: hs.R.s, m: hs.R.m, k: hs.R.k, seed: hs.R.seed }))));
    assert.deepEqual(r[0], r[1]); assert.deepEqual(r[0], r[2]); assert.equal(r[0].m, 7); seekers.push(r[0]);
    if (round < 5) { await A.evaluate(() => hs.skip(400)); await all(ps, () => hs.over); }
  }
  const who = await A.evaluate(ks => ks.map(k => hs.players.get(k)?.n), seekers.map(s => s.s)); console.log('seekers:', who.join(' '));
  assert(who.every((w, i) => !i || w !== who[i - 1])); assert(new Set(who).size > 1);
  // Stand everyone together, so once hiding time is up the seeker tags them.
  await all(ps, () => hs.R); await A.evaluate(() => hs.skip(12)); await A.waitForTimeout(800);
  await Promise.all(ps.map(p => p.evaluate(() => { hs.p.x = 15; hs.p.z = 0; })));
  await A.evaluate(() => hs.skip(60)); await all(ps, () => /Seeker wins/.test(hs.over)); console.log('tagging and win: ok');
  // The found ones can fly: forward while looking down-ish, up with Space, and never out of the map.
  const sid = await A.evaluate(() => hs.R.s), seekerPage = (await Promise.all(ps.map(async p => [await p.evaluate(() => hs.myId), p]))).find(([i]) => i === sid)[1];
  const F = ps.find(p => p !== seekerPage); assert.equal(await seekerPage.evaluate(() => hs.spec), null);
  await F.evaluate(() => { document.activeElement.blur(); hs.look(0, 0); }); const s0 = await F.evaluate(() => ({ ...hs.spec })), body = await F.evaluate(() => ({ ...hs.p }));
  await F.keyboard.down('KeyW'); await F.waitForTimeout(500); await F.keyboard.up('KeyW'); const s1 = await F.evaluate(() => ({ ...hs.spec })); assert(s1.z < s0.z - 2, 'forward');
  await F.keyboard.down('Space'); await F.waitForTimeout(3500); await F.keyboard.up('Space'); const s2 = await F.evaluate(() => ({ ...hs.spec })); assert(s2.y > s1.y + 5 && s2.y <= 26, 'up');
  await F.evaluate(() => hs.look(.3, .7)); await F.waitForTimeout(300); await F.screenshot({ path: 'tests/shots/spectate.png' });
  assert.deepEqual(await F.evaluate(() => ({ ...hs.p })), body); console.log('spectating: ok');
  // The next round puts them back on the ground.
  await A.click('#start'); await all(ps, () => hs.spec === null && !hs.over); await A.evaluate(() => hs.skip(400)); await all(ps, () => hs.over);
  await B.click('#leave'); await A.waitForFunction(() => hs.players.size === 2); console.log('leaving: ok');
  await A.click('#leave'); await C.waitForFunction(() => hs.role === 'menu' && /host left/.test(hs.note)); console.log('host left message: ok');
  assert.deepEqual(errors, []); console.log('online: ok');
} catch (e) { console.log('FAIL', e.message, errors); process.exitCode = 1; }
await stop(); process.exit();
