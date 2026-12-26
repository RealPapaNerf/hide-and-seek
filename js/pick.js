// Fair picks. crypto rather than Math.random, and no modulo bias.
export function randomInt(n){
  const lim=Math.floor(4294967296/n)*n,a=new Uint32Array(1);
  do crypto.getRandomValues(a);while(a[0]>=lim);
  return a[0]%n;
}
// Any player can be the seeker, except that with three or more nobody seeks
// twice in a row, and with two nobody seeks three times in a row.
export function pickSeeker(ids,past,rand=randomInt){
  const last=past[past.length-1],sit=ids.length>2?last:last===past[past.length-2]?last:null;
  const pool=ids.length>1?ids.filter(i=>i!==sit):ids;
  return pool[rand(pool.length)];
}
// No I, L, O or U: they get misread, or spell things.
const LETTERS='ABCDEFGHJKMNPQRSTVWXYZ';
export const newCode=()=>Array.from({length:4},()=>LETTERS[randomInt(LETTERS.length)]).join('');
export const cleanCode=s=>String(s||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4);
