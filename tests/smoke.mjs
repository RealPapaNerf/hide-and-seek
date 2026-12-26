// Loads every map and explores it with the real physics: from the start, try
// walking and jumping every way, and carry on from wherever that lands. Every
// shelf and hiding place must be reachable by a hider, who jumps lowest.
import fs from 'node:fs'; import os from 'node:os';
import { start } from './serve.mjs';
const jobs = [], only = process.argv[2], seeds = [.31, .77, .05]; let bad = 0;
for (const seed of seeds) for (let m = 7; m >= 0; m--) if (!only || +only === m) jobs.push([m, seed]);
fs.mkdirSync('tests/shots', { recursive: true });
// One browser per worker: pages of one browser would share a core.
async function worker() {
const { url, browser, stop } = await start();
const page = await browser.newPage({ viewport: { width: 1100, height: 700 } }), errors = [];
page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && errors.push(m.text()));
await page.goto(url); await page.waitForFunction(() => window.hs);
for (let job; job = jobs.shift();) {
  const [m, seed] = job;
  const r = await page.evaluate(([m, seed]) => {
    hs.load(m, seed);
    const { env, hides, shelfRoutes, ladders } = hs.world, G = env.yard ? 1.2 : 1, seen = new Map(), queue = [];
    const add = q => { const k = [Math.round(q.x / G), Math.round(q.y / .6), Math.round(q.z / G)].join(); if (!seen.has(k)) { seen.set(k, q); queue.push(q); } };
    const from = env.spawn(0), s0 = { x: from[0], y: from[1], z: from[2], vy: 0 };
    for (let i = 0; i < 30; i++) hs.step(s0, { x: 0, z: 0 }, 1 / 30);
    add(s0);
    let out = null; const t = performance.now();
    while (queue.length) {
      const q = queue.pop();
      for (let a = 0; a < 8; a++) for (const mode of [0, 1, 2]) {
        const p = { ...q }, dx = Math.sin(a * Math.PI / 4), dz = Math.cos(a * Math.PI / 4);
        const go = mode === 0 ? 5 : mode === 1 ? 60 : 12; // a few steps, a full running jump, a short hop
        let still = 0;
        for (let i = 0; i < 150; i++) {
          hs.step(p, { x: i < go ? dx : 0, z: i < go ? dz : 0, jump: mode > 0 && i === 0, hold: mode > 0 }, 1 / 30);
          if (i >= (mode === 0 ? go : 3) && p.grounded) { still++; if (still > 1) break; } else still = 0;
          if (i % 4 === 3 && p.wet) add({ ...p });
        }
        // Climbing: keep pushing for as long as it takes.
        if (mode === 0 && ladders.some(l => q.x > l.x0 - 1 && q.x < l.x1 + 1 && q.z > l.z0 - 1 && q.z < l.z1 + 1 && q.y < l.h)) { const c = { ...q }; let up = 0; for (let i = 0; i < 90; i++) { const y = c.y; hs.step(c, { x: dx, z: dz }, 1 / 30); if (c.y > y + .15) up++; if (up > 4 && c.grounded && c.y > q.y + 1) { add({ ...c }); break; } } }
        if (p.y < -4.9 && !env.water) out = p;
        if (p.grounded) add(p);
      }
    }
    const pts = [...seen.values()], at = (x, z, r, y0, y1) => pts.some(p => Math.hypot(p.x - x, p.z - z) < r && p.y >= y0 && p.y <= y1);
    const missShelf = shelfRoutes.flat().filter(s => !pts.some(p => Math.abs(p.x - s.x) < s.w / 2 + .2 && Math.abs(p.z - s.z) < s.d / 2 + .2 && Math.abs(p.y - s.y) < .1));
    const missHide = hides.filter(h => !at(h[0], h[2], 1.3, h[1] - .2, h[1] + .6));
    return { name: hs.ROOMS[m].name, spots: pts.length, top: Math.max(...pts.map(p => p.y)).toFixed(1), low: Math.min(...pts.map(p => p.y)).toFixed(1), shelves: shelfRoutes.map(r => r.length).join('+'), missShelf: missShelf.map(s => [s.x, s.y, s.z]), hides: hides.length, missHide, areas: env.yard ? { basement: at(-6, -4, 3, -4.3, -4), tunnels: at(29.9, -37, 3, -4.3, -4), shedTunnel: at(-6, -47, 3, -4.3, -4), roof: at(-9, -4, 4, 5, 8), treeFort: at(20, -27, 3, 6, 6.6), girlsRoom: at(-8.6, -6, 2, .4, .6), bathroom: at(-16.5, -1.8, 1.5, .4, .6) } : {}, out, ms: Math.round(performance.now() - t) };
  }, [m, seed]);
  const n = r.shelves.split('+').reduce((a, b) => a + +b, 0);
  const wrong = Object.values(r.areas).includes(false) || r.missShelf.length || r.missHide.length || r.out || n < 5 || r.hides < 6; if (wrong) bad++;
  console.log(wrong ? 'FAIL' : 'ok  ', JSON.stringify(r));
}
if (errors.length) { bad++; console.log('page errors:', errors.slice(0, 5)); }
await stop();
}
await Promise.all(Array.from({ length: Math.max(2, Math.min(6, os.cpus().length >> 1)) }, worker));
console.log(bad ? `smoke: ${bad} problems` : 'smoke: ok'); process.exit(bad ? 1 : 0);
