// The seeker really is random, and nobody gets stuck with it.
import assert from 'node:assert';
import { pickSeeker, newCode, cleanCode } from '../js/pick.js';
for (const n of [2, 3, 5, 8]) {
  const ids = Array.from({ length: n }, (_, i) => 'p' + i), past = [], count = {};
  for (let i = 0; i < 20000; i++) { const s = pickSeeker(ids, past); past.push(s); count[s] = (count[s] || 0) + 1; }
  for (const id of ids) assert(Math.abs(count[id] / 20000 - 1 / n) < 0.02, `${n} players: ${JSON.stringify(count)}`);
  for (let i = 2; i < past.length; i++) assert(n > 2 ? past[i] !== past[i - 1] : !(past[i] === past[i - 1] && past[i] === past[i - 2]));
}
const first = {}; for (let i = 0; i < 6000; i++) { const s = pickSeeker(['a', 'b', 'c'], []); first[s] = (first[s] || 0) + 1; }
for (const k of 'abc') assert(first[k] > 1800, JSON.stringify(first)); // the very first pick too
assert.match(newCode(), /^[A-Z]{4}$/); assert.equal(cleanCode(' ab-c d9'), 'ABCD');
console.log('pick: ok');
