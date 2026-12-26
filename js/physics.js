// How a player moves. No drawing in here, so the tests can run it directly.
import{near,ramps,ladders,pads,water,env}from'./world.js';
export const TALL=1.2,JUMP={hider:11,seeker:21},SPEED={hider:8,seeker:9};
const over=(q,p)=>p.x>q[0]-.2&&p.x<q[1]+.2&&p.z>q[2]-.2&&p.z<q[3]+.2;
const rise=(r,p)=>r[4]*Math.max(0,Math.min(1,(p.x-r[0])/(r[1]-r[0])));
export const free=p=>!near(p.x,p.z).some(q=>over(q,p)&&p.y<q[5]-env.step&&p.y+TALL>q[4])&&!ramps.some(r=>over(r,p)&&p.y<rise(r,p)-.8);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// p {x,y,z,vy,face}; i {x,z: direction to go, jump: pressed since last time, hold: still held}
export function step(p,i,dt,seeker){
  const who=seeker?'seeker':'hider',moving=i.x||i.z,pool=water.find(q=>p.x>q[0]&&p.x<q[1]&&p.z>q[2]&&p.z<q[3]&&p.y<q[5]-.35);
  p.wet=!!pool;
  const lad=ladders.find(l=>p.x>l.x0&&p.x<l.x1&&p.z>l.z0&&p.z<l.z1&&p.y<=l.h+.1&&p.y>=l.y0-.3);
  const push=lad?(lad.dx||lad.dz?i.x*lad.dx+i.z*lad.dz:moving?1:0):0,climb=lad&&push>.3&&!(p.vy>7);
  let v=SPEED[who]*(pool?.65:1);if(climb&&lad.shaft)v=lad.h-p.y<1.3?3:.8;
  if(moving){
    p.face=Math.atan2(i.x,i.z);const stuck=!free(p);
    let o=p.x;p.x=clamp(p.x+i.x*v*dt,env.x0,env.x1);if(!stuck&&!free(p))p.x=o;
    o=p.z;p.z=clamp(p.z+i.z*v*dt,env.z0,env.z1);if(!stuck&&!free(p))p.z=o;
  }
  const here=near(p.x,p.z).filter(q=>over(q,p));
  const bump=up=>here.some(q=>p.y+TALL<=q[4]+.05&&up+TALL>q[4]);
  if(climb){
    p.vy=0;if(!lad.shaft&&p.y<lad.h){const s=-lad.dz;p.z=s>0?Math.max(p.z,lad.face+.25):Math.min(p.z,lad.face-.25)}
    const up=Math.min(lad.h+.05,p.y+7*dt);if(!bump(up))p.y=up;return;
  }
  let floor=env.floor;
  for(const q of here)if(q[5]<=p.y+env.step&&q[5]>floor)floor=q[5];
  for(const r of ramps)if(over(r,p)){const h=rise(r,p);if(h<=p.y+.8&&h>floor)floor=h}
  if(pool){
    // Hold jump to swim up, let go to sink slowly. A tap at the surface hops out.
    const top=pool[5]-.5,at=p.y>=top-.25;
    if(i.jump&&at)p.vy=JUMP[who]*.85;else{const want=i.hold?(at?0:4.5):-1.3;p.vy+=(want-p.vy)*Math.min(1,dt*6)}
  }else if(i.jump&&p.grounded)p.vy=JUMP[who];
  const up=p.y+p.vy*dt;if(p.vy>0&&bump(up))p.vy=0;else p.y=up;
  if(!pool)p.vy-=22*dt;
  p.grounded=false;
  if(p.y<=floor&&p.vy<=0){p.y=floor;p.vy=0;p.grounded=true;
    const pad=pads.find(b=>Math.abs(p.y-b.y)<.15&&Math.hypot(b.x-p.x,b.z-p.z)<b.r);if(pad){p.vy=pad.v;p.grounded=false}}
}
// How far a ray gets before something solid, for the camera.
export function reach(ox,oy,oz,dx,dy,dz,far){
  let best=far;const seen=new Set();
  for(let t=0;t<=far+2;t+=2)for(const q of near(ox+dx*t,oz+dz*t)){if(seen.has(q))continue;seen.add(q);
    let a=0,b=best;for(const[o,d,lo,hi]of[[ox,dx,q[0],q[1]],[oy,dy,q[4],q[5]],[oz,dz,q[2],q[3]]]){if(Math.abs(d)<1e-6){if(o<lo||o>hi){b=-1;break}continue}const u=(lo-o)/d,w=(hi-o)/d;a=Math.max(a,Math.min(u,w));b=Math.min(b,Math.max(u,w))}
    if(a<=b&&a>0&&a<best)best=a}
  return best;
}
