// Everything you can stand on or hide behind. The eight maps are built here
// from boxes; three.js r128 is loaded as a global by index.html.
import{buildYard}from'./yard.js';
export const T=window.THREE;
export const scene=new T.Scene();
export function tex(draw,rx=1,ry=rx){const c=document.createElement('canvas');c.width=c.height=256;const k=c.getContext('2d');k.fillStyle='#fff';k.fillRect(0,0,256,256);draw(k);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);return t}
const grain=tex(k=>{for(let i=0;i<90;i++){k.strokeStyle=`rgba(60,30,0,${Math.random()*.22})`;k.lineWidth=1+Math.random()*3;const y=Math.random()*256;k.beginPath();k.moveTo(0,y);k.bezierCurveTo(80,y+8,170,y-8,256,y);k.stroke()}},.15);
const weave=tex(k=>{for(let i=0;i<2500;i++){k.fillStyle=`rgba(0,0,0,${Math.random()*.1})`;k.fillRect(Math.random()*256,Math.random()*256,3,3)}},.3);
const mats={},mat=c=>{if(mats[c])return mats[c];const[r,gr,b]=[1,3,5].map(i=>parseInt(c.length<7?c[(i+1)/2]+c[(i+1)/2]:c.slice(i,i+2),16));return mats[c]=new T.MeshStandardMaterial({color:c,roughness:.75,map:r>gr&&gr>b&&r-b>45&&r<215?grain:weave})};
export const flat=c=>new T.MeshStandardMaterial({color:c,roughness:.6});
function rbox(w,h,d){const r=Math.min(w,h,d)*.22>.4?.4:Math.min(w,h,d)*.22,a=w/2-r,b=h/2-r,q=new T.Shape();q.absarc(a-r,b-r,r,0,Math.PI/2);q.absarc(r-a,b-r,r,Math.PI/2,Math.PI);q.absarc(r-a,r-b,r,Math.PI,Math.PI*1.5);q.absarc(a-r,r-b,r,Math.PI*1.5,Math.PI*2);const o=new T.ExtrudeGeometry(q,{depth:d-2*r,bevelThickness:r,bevelSize:r,bevelSegments:3,curveSegments:4});o.center();return o}
export let level=new T.Group(),solids=[],pads=[],ramps=[],ladders=[],water=[],shelfRoutes=[],hides=[];
// Per-map numbers: the lowest floor, how high you can step up, and the edges.
export let env={};
export function put(geo,c,x,y,z,parent=level){const m=new T.Mesh(geo,typeof c==='string'?mat(c):c);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m}
// B: box sitting with its bottom at y. Anything low enough to hit a person blocks them.
function B(x,y,z,w,h,d,c,ghost){put(Math.min(w,h,d)<.3||w>24||h>20?new T.BoxGeometry(w,h,d):rbox(w,h,d),c,x,y+h/2,z);if(!ghost&&h>.2)solids.push([x-w/2,x+w/2,z-d/2,z+d/2,y,y+h,c])}
function C(x,y,z,r,h,c){put(new T.CylinderGeometry(r,r,h,32),c,x,y+h/2,z);solids.push([x-r*.85,x+r*.85,z-r*.85,z+r*.85,y,y+h,c])}
const S=(x,y,z,r,c)=>{if(y-r<1.2&&r>.5)solids.push([x-r*.75,x+r*.75,z-r*.75,z+r*.75,0,y+r*.8]);return put(new T.SphereGeometry(r,24,18),c,x,y,z)};
const legs=(x,z,w,d,h,c)=>{for(const i of[-1,1])for(const j of[-1,1])B(x+i*(w/2-.3),0,z+j*(d/2-.3),.5,h,.5,c)};
const table=(x,z,w,d,h,c)=>{legs(x,z,w,d,h,c);B(x,h,z,w,.5,d,c)};
const chair=(x,z,c,f=1)=>{table(x,z,3,3,3.5,c);B(x,4,z-1.3*f,3,4,.4,c)};
const bed=(x,z)=>{legs(x,z,12,17,2,'#5b3a22');B(x,2,z,12,1,17,'#5b3a22');B(x,3,z,11.6,1.6,16.6,'#f4f1ea');B(x,4.5,z+2,11.8,.4,12,'#4a6fb5');B(x,4.6,z-6,8,1,3,'#fff');B(x,0,z-8.8,12.4,9,.6,'#5b3a22')};
// open front closet or cupboard you can walk into (f: which way it faces on z)
const closet=(x,z,w,h,c,f=1)=>{B(x,0,z-2.5*f,w,h,.3,c);B(x-w/2,0,z,.3,h,5,c);B(x+w/2,0,z,.3,h,5,c);B(x,h,z,w,.3,5,c);B(x-w/4-.3,0,z+2.5*f,w/2-.6,h,.3,c)};
const shelves=(x,z,w,d,h,c)=>{legs(x,z,w,d,h,'#555');for(let y=2.2;y<h;y+=3){B(x,y,z,w,.3,d,c);for(let i=-w/2+1.2;i<w/2-1;i+=2.4)B(x+i,y+.3,z,1.6,1+(i*i+y)%1.3,d*.6,['#c0504d','#4f81bd','#9bbb59','#f2a93b'][Math.abs(i*3+y|0)%4])}};
const sofa=(x,z,c)=>{legs(x,z,15,6,1.9,'#333');B(x,1.9,z,15,2,6,c);B(x,3.9,z-2,15,4,2,c);B(x-7,3.9,z+1,1,2,4,c);B(x+7,3.9,z+1,1,2,4,c)};
const boxes=(x,z)=>{B(x,0,z,5,4,5,'#b88a55');B(x+4.6,0,z+1.5,3,3,3,'#c99b63');B(x+.5,4,z,3.5,3,3.5,'#a97c48');B(x,4,z,.8,.05,5,'#e5d3a8',1)};
const plant=(x,z)=>{C(x,0,z,1.3,2.5,'#b5623a');for(const[a,b,r]of[[0,5,2],[1,4,1.4],[-1,6.5,1.5]])S(x+a,b,z,r,'#3f8f47')};
const counter=(x,z,w,c)=>{B(x,0,z,w,7.5,6,c);B(x,7.5,z,w+.4,.5,6.4,'#444');for(let i=-w/2+2;i<w/2;i+=4){B(x+i,.5,z+3.05,3.6,6.5,.1,'#e9e2d0',1);B(x+i+1.2,4,z+3.2,.2,1.4,.2,'#666',1)}};
const fridge=(x,z)=>{B(x,0,z,7,17,6,'#dfe4e8');B(x,11,z+3.05,7,.15,.05,'#888',1);B(x+2.5,6,z+3.2,.3,4,.3,'#888',1);B(x+2.5,12,z+3.2,.3,3,.3,'#888',1)};
const car=(x,z)=>{for(const i of[-7,7])for(const j of[-4.6,4.6]){const w=put(new T.CylinderGeometry(2,2,1.4,32),'#1b1b1b',x+i,2,z+j);w.rotation.x=Math.PI/2;solids.push([x+i-2,x+i+2,z+j-.7,z+j+.7,0,4])}B(x,2,z,20,3,9,'#c8332b');B(x-1,5,z,11,3.2,8.6,'#c8332b');B(x-1,5.5,z,11.2,2,8.7,'#9fd0e8')};
const tree=(x,z)=>{C(x,0,z,1.8,13,'#6b4a2e');for(const[a,b,c]of[[0,17,0],[4,14,1],[-4,15,-1],[0,14,4]])S(x+a,b,z+c,5,'#3c7f3a')};
const barrel=(x,z,c)=>{C(x,0,z,2,5,c);C(x,1,z,2.1,.3,'#333');C(x,3.7,z,2.1,.3,'#333')};
const screen=(x,z)=>{for(const i of[-3,0,3])B(x+i,0,z+Math.abs(i)*.3,2.9,9,.4,'#b5835a')};
const armchair=(x,z,c)=>{B(x,0,z,6,2.6,5,c);B(x,2.6,z-1.8,6,4,1.4,c);for(const i of[-2.5,2.5])B(x+i,2.6,z+.6,1,1.4,3.6,c)};
const vase=(x,z,c)=>{C(x,0,z,1.4,4,c);S(x,4.6,z,1.8,c);C(x,6,z,.8,1.5,c)};
const EXTRA=[()=>{screen(22,0);boxes(-24,-2);vase(-8,17,'#3b6ea5')},()=>{armchair(-14,12,'#7a9e7e');screen(22,-3);plant(23,16);boxes(-23,-1)},()=>{screen(-21,-3);armchair(20,3,'#8a4b4b');vase(-2,17,'#6d7f8c')},()=>{screen(2,-16);vase(23,8,'#b5623a');boxes(-6,-13);barrel(-22,15,'#7d5433')},()=>{screen(21,5);boxes(-22,13);barrel(0,-14,'#a33')},()=>{screen(21,3);boxes(8,-11);barrel(-23,-4,'#2f6fb0');screen(-14,17)},()=>{screen(-22,2);vase(22,2,'#4f8a6b');boxes(12,16)}];
let rn=1;const rnd=()=>(rn=(rn*75+74)%65537)/65537;
// find an empty spot, mostly along the outer parts of the room, clear of the spawn area
function spot(w,d){for(let t=0;t<300;t++){const px=14+(rnd()*2-1)*(39-w/2),pz=(rnd()*2-1)*(19-d/2);if(Math.abs(px)<8+w/2&&Math.abs(pz)<5+d/2)continue;if(water.some(q=>px+w/2+1>q[0]&&px-w/2-1<q[1]&&pz+d/2+1>q[2]&&pz-d/2-1<q[3]))continue;if(!solids.some(q=>px+w/2+1>q[0]&&px-w/2-1<q[1]&&pz+d/2+1>q[2]&&pz-d/2-1<q[3]))return[px,pz]}}
const tyre=(x,z,r)=>{put(new T.CylinderGeometry(r,r,1.2,28),'#1b1b1b',x,r,z).rotation.x=Math.PI/2;put(new T.CylinderGeometry(r*.45,r*.45,1.3,20),'#c9ced3',x,r,z).rotation.x=Math.PI/2;solids.push([x-r,x+r,z-.6,z+.6,0,r*2])};
const moto=(x,z)=>{tyre(x-4,z,2.4);tyre(x+4,z,2.4);B(x,2,z,7,2.5,2,'#222222');B(x+1,4.5,z,4,1.8,2.2,'#c8332b');B(x-2,4.5,z,3,.8,2,'#111111');B(x+4,4,z,.5,4,.5,'#c9ced3');B(x+4,8,z,.5,.5,5,'#222222')};
const tractor=c=>(x,z)=>{for(const i of[-3,3]){tyre(x-2.5,z+i,3.2);tyre(x+4,z+i,1.8)}B(x+2,2.5,z,8,3.5,4,c);for(const i of[-5,0])for(const j of[-2,2])B(x+i,6,z+j,.4,6,.4,'#222222');B(x-2.5,12,z,6,.6,5,c)};
const boat=(x,z)=>{for(const i of[-4,4])B(x+i,0,z,1,2,5,'#7a5236');B(x,2,z,13,2.5,5.5,'#f4f4f4');B(x,4.5,z,14,.6,6.2,'#2563eb');B(x-2,5.1,z,4,3,4,'#f4f4f4')};
const piano=(x,z)=>{for(const i of[-5,5])B(x+i,0,z+1.5,.8,5,.8,'#1a1210');B(x,0,z-1,11,11,3,'#2b1b12');B(x,5,z+1.5,11,.6,2.5,'#2b1b12');for(let i=-5;i<=5;i+=.7)B(x+i,5.6,z+1.7,.6,.2,1.8,'#f4f4f4',1);B(x,0,z+5,7,3,2.5,'#5a3522')};
const bunk=(x,z)=>{for(const i of[-5.5,5.5])for(const j of[-3,3])B(x+i,0,z+j,.8,14,.8,'#8a5a32');for(const[y,c]of[[2,'#e5484d'],[9,'#3b82f6']]){B(x,y,z,11,1,6,'#8a5a32');B(x,y+1,z,10.6,1,5.6,c);B(x-3.8,y+2,z,2,.7,4,'#ffffff')}};
const swings=(x,z)=>{for(const i of[-6,6])for(const j of[-2.5,2.5])B(x+i,0,z+j,.6,13,.6,'#d6362f');B(x,13,z,13,.7,.7,'#d6362f');for(const i of[-2.5,2.5]){for(const k of[-1,1])B(x+i+k,3,z,.15,10,.15,'#555555',1);B(x+i,2.6,z,3,.4,1.6,'#222222')}};
// A pool you can swim in: a raised tank with a rim to walk on, water you can
// dive under, and a ladder at each end.
const pool=(x,z)=>{const c='#e8eef2',W=11.8,D=20,h=3,t=.8;
  for(const s of[-1,1]){B(x+s*(W-t)/2,0,z,t,h,D,c);B(x,0,z+s*(D-t)/2,W-2*t,h,t,c)}
  B(x,0,z,W-2*t,.12,D-2*t,'#2f9fd0',1);
  for(const i of[-2.4,0,2.4])B(x+i,.12,z,.25,.02,D-4,'#1b6f9c',1);
  put(new T.BoxGeometry(W-2*t,h-.45,D-2*t),new T.MeshStandardMaterial({color:'#38b6e8',transparent:true,opacity:.5,roughness:.15,depthWrite:false,side:2}),x,(h-.4)/2+.02,z).castShadow=false;
  put(new T.TorusGeometry(1,.35,12,28),'#ff4f81',x-2.5,h-.35,z+5).rotation.x=Math.PI/2;
  put(new T.TorusGeometry(1,.35,12,28),'#ffb000',x+2,h-.35,z-5).rotation.x=Math.PI/2;
  water.push([x-W/2+t,x+W/2-t,z-D/2+t,z+D/2-t,0,h-.4]);
  for(const d of[-1,1])rungs(x+2.5,z+d*D/2,0,h,d,'#9aa7b0')};
const horse=(x,z)=>{for(const k of[-2,2])B(x,0,z+k,11,.7,.7,'#8a5a32');for(const i of[-3,3])for(const k of[-1.5,1.5])B(x+i,.7,z+k,.7,3.5,.7,'#c99c66');B(x,4,z,8,3,3.5,'#c99c66');B(x+4,6,z,2,5,2,'#c99c66');B(x+5,10,z,3.5,2,2.2,'#c99c66');B(x-1,7,z,3,.6,3.7,'#c8332b')};
const stove=(x,z)=>{B(x,0,z,10,8,6,'#c9ced3');B(x,2,z+3.05,8,4,.15,'#222222',1);B(x,6.6,z+3.2,7,.3,.3,'#555555',1);for(const i of[-2.5,2.5])C(x+i,8,z,1.8,.25,'#222222');C(x-2.5,8.25,z,1.7,2.5,'#c8332b');B(x,15,z-1,10,2,4,'#c9ced3');B(x,17,z-1.5,4,5,3,'#c9ced3')};
const vending=(x,z)=>{B(x,0,z,7,15,4,'#d6362f');B(x-1,4,z+2.05,4,9,.1,'#bfe6ff',1);for(let y=5;y<12;y+=2.2)for(const i of[-2,-1,0])C(x+i,y,z+2.2,.35,1.2,['#30a46c','#f5b301','#3b82f6'][i+2])};
const cart=(x,z)=>{for(const i of[-4,4])tyre(x+i,z,1);B(x,2,z,11,.4,6,'#9aa1a8');for(const k of[-3,3])B(x,2.4,z+k,11,5,.3,'#b9bfc4');for(const i of[-5.5,5.5])B(x+i,2.4,z,.3,5,6,'#b9bfc4');B(x-6.3,8,z,.4,.4,6,'#c8332b');boxes(x-2,z)};
const nook=(c,h,top,w=9)=>(x,z,f)=>{closet(x,z,w,h,c,f);top?.(x,z,h,f,w)};
const lid=c=>(x,z,h,f,w)=>{put(new T.CylinderGeometry(2.4,2.4,w,32,1,false,0,Math.PI),c,x,h+.3,z).rotation.z=Math.PI/2};
const roof=c=>(x,z,h,f,w)=>{put(new T.ConeGeometry(w*.75,3.5,4),c,x,h+2,z).rotation.y=Math.PI/4};
const knobs=c=>(x,z,h,f,w)=>{for(const i of[-2,-1,0,1,2])S(x+i,h-.6,z+2.8*f,.35,c)};
const carton=nook('#b88a55',6),wardrobe=nook('#7a5236',15,knobs('#d8b040')),locker=nook('#6b7480',14);
// five fixed places in the new wing: back, back right, right wall, front, front right
const SLOTS=[[34,-16.5],[47,-16.5],[47,0],[35,15],[47,15]];
const BIG=[
[stove,nook('#b9bfc4',7,knobs('#222222')),nook('#a8773f',15,knobs('#d8b040')),cart,carton],
[wardrobe,bunk,piano,nook('#e9a3c9',8,roof('#8e4ec6')),nook('#3b82f6',6,lid('#e5484d'))],
[wardrobe,piano,horse,nook('#4b2f1d',6,lid('#b08b3e')),carton],
[nook('#a5503a',9,roof('#444444')),swings,pool,nook('#d9648a',7,roof('#8e4ec6')),nook('#33363a',7,lid('#222222'))],
[locker,tractor('#30a46c'),boat,nook('#b23b32',8,knobs('#dddddd')),carton],
[locker,moto,tractor('#d6362f'),boat,nook('#3a7d44',7,lid('#222222'))],
[vending,vending,cart,tractor('#f5b301'),nook('#8a6a9a',13)]];
function ramp(c,px,z){const x0=px-6,q=new T.Shape();q.moveTo(0,0);q.lineTo(8,6);q.lineTo(8,0);put(new T.ExtrudeGeometry(q,{depth:4,bevelEnabled:false}),c,x0,0,z-2);ramps.push([x0,x0+8,z-2,z+2,6]);B(px+4,0,z,4,6,4,c)}
function extras(i){ramp('#a7773f',34,-6);ramp('#8b8d8f',34,5);BIG[i].forEach((make,n)=>make(...SLOTS[n],n>2?-1:1))}
// One ladder on the z side of something (d says which side), painted to match it.
function rungs(lx,face,y0,h,d,c){
  ladders.push({x0:lx-.9,x1:lx+.9,z0:Math.min(face-.4,face+d*1.1-(d<0?.2:0)),z1:Math.max(face+(d<0?.4:0),face+d*1.1+.2*(d>0)),y0,h,dz:-d,dx:0,face});
  for(const i of[-.55,.55])B(lx+i,y0,face+d*.15,.16,h-y0+.3,.16,c,1);
  for(let y=y0+.5;y<h;y+=.7)B(lx,y,face+d*.15,1.1,.13,.13,c,1)}
// one small ladder for each raised surface that has clear floor in front of it
function addLadders(){const placed=[];
  const tops=solids.filter(q=>q[5]>2.5&&q[5]<16&&q[1]-q[0]>=5&&q[3]-q[2]>=3.5).sort((a,b)=>b[5]-a[5]);
  for(const q of tops){const h=q[5],cz=(q[2]+q[3])/2;if(placed.some(l=>l[0]<q[1]&&l[1]>q[0]&&l[2]<q[3]&&l[3]>q[2]))continue;
    search:for(const d of cz>0?[-1,1]:[1,-1])for(const f of[.5,.2,.8]){const lx=q[0]+(q[1]-q[0])*f;
      // the outermost edge of this piece of furniture on that side
      let face=d>0?q[3]:q[2];for(const o of solids)if(o[0]<lx+.7&&o[1]>lx-.7&&o[2]<q[3]&&o[3]>q[2]&&o[4]<=h)face=d>0?Math.max(face,o[3]):Math.min(face,o[2]);
      const z0=Math.min(face,face+d*1.1),z1=Math.max(face,face+d*1.1);
      if(z0<-19.8||z1>19.8||solids.some(o=>o[0]<lx+.7&&o[1]>lx-.7&&o[2]<z1-.01&&o[3]>z0+.01&&o[4]<h+1.2))continue;
      placed.push(q);rungs(lx,face,0,h,d,typeof q[6]==='string'?q[6]:'#6b4a2e');
      break search}}
}
function deco(i){
  const cols=['#e5484d','#3b82f6','#30a46c','#f5b301','#8e4ec6','#f4f4f4'],pick=a=>a[rnd()*a.length|0],add=(geo,c,px,py,pz)=>put(geo,c,px,py,pz);
  if(i===3)for(let j=0;j<70;j++){const a=rnd()*78-25,c=rnd()*38-19;if(water.some(q=>a>q[0]-1&&a<q[1]+1&&c>q[2]-1&&c<q[3]+1))continue;add(new T.CylinderGeometry(.05,.05,.5,6),'#3f8f47',a,.25,c);add(new T.SphereGeometry(.2,10,8),pick(cols),a,.55,c)}
  if(ROOMS[i].wall){
    for(let a=-21;a<=49;a+=7){const h=10+rnd()*5,k=2+rnd()*2;B(a,h,-19.9,k+.5,k+.5,.2,'#6b4a2e',1);B(a,h+.25,-19.7,k,k,.1,'#cfe8ff',1);add(new T.SphereGeometry(k*.22,16,10),pick(cols),a,h+k*.45,-19.75).scale.z=.1}
    for(const c of[-19.9,19.9])B(14,0,c,80,.8,.2,'#f4f4f4',1);
    add(new T.CylinderGeometry(1.6,1.6,.3,32),'#f4f4f4',53.8,15,-6).rotation.z=Math.PI/2;B(53.6,15,-6,.1,1.2,.15,'#222222',1);B(53.6,15,-5.6,.1,.15,.9,'#222222',1)}
}
function bouncers(){const n0=pads.length;for(let tries=0;pads.length<n0+5&&tries<200;tries++){const px=rnd()*44-22,pz=rnd()*32-16;if(hides.some(h=>Math.hypot(h[0]-px,h[2]-pz)<4.5)||solids.some(q=>q[5]>0&&px>q[0]-2&&px<q[1]+2&&pz>q[2]-2&&pz<q[3]+2))continue;const c=['#ff4f81','#22c1dc','#ffb000','#8b5cf6'][pads.length%4];put(new T.TorusGeometry(1.3,.35,12,32),c,px,.35,pz).rotation.x=Math.PI/2;put(new T.CylinderGeometry(1.2,1.2,.3,32),'#222222',px,.3,pz);pads.push({x:px,z:pz,y:0,r:1.5,v:24})}}
// ---- wall shelves -------------------------------------------------------
// Routes of shelves along the two long walls. Each step up is 2.2 (a normal
// jump clears 2.7) and each gap is short enough to hop, the first shelf has a
// ladder, and tests/smoke.mjs checks a hider really can reach every one.
const RISE=2.2,PITCH=6.2;
export function shelf(x,y,z,w,d,c){B(x,y-.35,z,w,.35,d,c);return{x,y,z,w,d}}
function clearBox(x0,x1,z0,z1,y0,y1){return!solids.some(q=>q[0]<x1&&q[1]>x0&&q[2]<z1&&q[3]>z0&&q[4]<y1&&q[5]>y0)&&!ramps.some(r=>r[0]<x1&&r[1]>x0&&r[2]<z1&&r[3]>z0&&y0<r[4])}
function wallShelves(i){
  const max=i===3?4.4:8.8,c=['#a8773f','#c99c66','#6e4a2c','#a5703c','#8a8f98','#9aa1a8','#f1efe8'][i];
  for(const s of[-1,1]){
    const z=s*18.45,z0=s<0?-19.8:17.1,z1=s<0?-17.1:19.8,fits=(x,y)=>x>-23&&x<51.5&&clearBox(x-2.5,x+2.5,z0,z1,y-.6,y+2.4);
    const runs=[];
    for(let x0=-22.5;x0<51;x0+=.75)for(const dir of[-1,1]){
      if(!fits(x0,RISE)||!clearBox(x0-1,x0+1,Math.min(z-s*1.35,z-s*3.2),Math.max(z-s*1.35,z-s*3.2),0,RISE+1.4))continue;
      const run=[[x0,RISE]];let y=RISE,up=1;
      while(run.length<8){if(y+RISE*up>max+.01)up=-1;else if(y+RISE*up<RISE)up=1;
        const x=run[run.length-1][0]+dir*PITCH,opts=[y+RISE*up,y,y-RISE*up].filter(v=>v>=RISE&&v<=max+.01),ny=opts.find(v=>fits(x,v)&&(run.length<2||v!==y||y!==run[run.length-2][1]));
        if(ny===undefined)break;y=ny;run.push([x,y])}
      runs.push(run)}
    // Longest first, then anything else that fits in what is left of the wall.
    runs.sort((a,b)=>b.length-a.length);const used=[];
    for(const run of runs){
      if(run.length<(used.length?2:1)||used.length>1)continue;
      const xs=run.map(p=>p[0]),lo=Math.min(...xs)-4,hi=Math.max(...xs)+4;
      if(used.some(u=>u[0]<hi&&u[1]>lo))continue;used.push([lo,hi]);
      const route=run.map(([x,y],n)=>{
        const p=shelf(x,y,z,5,2.7,c);
        for(const k of[-1.8,1.8])B(x+k,y-1,s*19.6,.25,.65,.5,c,1);
        // Every third shelf has a springy cushion on one half.
        if(n%3===1){put(new T.CylinderGeometry(.95,.95,.22,28),'#ff4f81',x+1.3,y+.11,z);put(new T.CylinderGeometry(.7,.7,.24,28),'#ffd0dd',x+1.3,y+.12,z);pads.push({x:x+1.3,z,y,r:.95,v:14})}
        // and every third has a board along the edge to crouch behind.
        if(n%3===2||run.length<3&&n===run.length-1)B(x-1.1,y,z-s*1.2,2.6,1.5,.25,['#e5484d','#3b82f6','#30a46c'][n%3]);
        return p});
      rungs(run[0][0],z-s*1.35,0,RISE,-s,c);shelfRoutes.push(route)}
  }
}
// ---- extra hiding places ------------------------------------------------
// Piles and blanket forts are not solid: walk straight in and you are covered.
const two=c=>new T.MeshStandardMaterial({color:c,roughness:.9,side:2,map:weave});
export function pile(x,y,z,c){const m=two(c);put(new T.SphereGeometry(1.5,20,14),m,x,y+.35,z).scale.set(1.1,1.15,1.1);for(let k=0;k<6;k++){const a=k*1.05;put(new T.SphereGeometry(.8,14,10),m,x+Math.cos(a)*1.25,y+.35+(k%3)*.22,z+Math.sin(a)*1.25)}hides.push([x,y,z,'pile'])}
export function fort(x,y,z,c){for(const s of[-1,1]){const p=put(new T.BoxGeometry(.08,2.9,3.6),two(s<0?c:'#f1ead8'),x+s*.85,y+1.18,z);p.rotation.z=s*.62}put(new T.CylinderGeometry(.07,.07,4.2,8),'#8a5a32',x,y+2.36,z).rotation.x=Math.PI/2;hides.push([x,y,z,'fort'])}
export function pipe(x,y,z,c){const m=new T.MeshStandardMaterial({color:c,roughness:.6,side:2}),o=put(new T.CylinderGeometry(1.5,1.5,6,28,1,true),m,x,y+1.3,z);o.rotation.z=Math.PI/2;for(const s of[-1,1])solids.push([x-3,x+3,z+s*1.45-.15,z+s*1.45+.15,y,y+2.3]);solids.push([x-3,x+3,z-1.1,z+1.1,y+2.45,y+2.8]);hides.push([x,y,z,'pipe'])}
export function crate(x,y,z,c,f){closet(x,z,5,3.2,c,f);hides.push([x,y,z,'crate'])}
function moreHides(i){
  const soft=['#d9b382','#8fa9d6','#b8a08a','#b5652a','#7f8a92','#6f7f8f','#d98ca6'][i],kinds=['pile','fort','crate','pile','pipe','fort','pile','crate','pile'];
  kinds.forEach((k,n)=>{const[w,d]={pile:[4.4,4.4],fort:[4,4],crate:[8,9],pipe:[9,5]}[k];
    for(let t=0;t<60;t++){const p=spot(w,d);if(!p)return;const[x,z]=p,hit=b=>b[0]<x+w/2&&b[1]>x-w/2&&b[2]<z+d/2&&b[3]>z-d/2;
      if(ladders.some(l=>hit([l.x0,l.x1,l.z0,l.z1]))||ramps.some(hit)||hides.some(h=>Math.hypot(h[0]-x,h[2]-z)<6))continue;
      const c=['#e5484d','#3b82f6','#30a46c','#f5b301','#8e4ec6'][n%5];
      k==='pile'?pile(x,0,z,soft):k==='fort'?fort(x,0,z,c):k==='pipe'?pipe(x,0,z,'#8d9aa3'):crate(x,0,z,i===3?'#8a6340':'#b88a55',z>0?-1:1);return}})
}
export const ROOMS=[
['Kitchen','#d8c7a3','#f1e7c9',()=>{counter(-13,-17,20,'#8fae9b');B(-15,8,-17,6,.15,4,'#111',1);for(const i of[-16.5,-13.5])C(i,8.1,-17,1,.2,'#e5622f');B(-8,8.05,-17,4,.3,3,'#aab',1);B(-13,14,-18.5,20,6,3,'#8fae9b');fridge(1,-16.5);closet(11,-17,8,15,'#a8773f');table(15,6,13,9,7,'#9a6a3a');for(const i of[11,19]){chair(i,-1,'#7b4f2a');chair(i,13,'#7b4f2a',-1)}C(15,7.5,6,1.6,.8,'#fff');for(const i of[-1,0,1])S(15+i,8.8,6+i*.4,.7,'#d43c2f');B(-14,0,8,12,7.5,6,'#8fae9b');B(-14,7.5,8,13,.5,7,'#eee');C(-23,0,16,2,5,'#999');boxes(3,15);plant(23,-15)}],
['Bedroom','#a98b6d','#b9c6e3',()=>{bed(-17,-9);closet(12,-17,12,17,'#7a5236');B(-7,0,-17,5,4,4,'#7a5236');C(-7,4,-17,.3,2,'#555');C(-7,6,-17,1.4,1.6,'#ffe9a8');table(17,10,12,6,6.5,'#c99c66');B(17,7,9,5,3.5,.4,'#222');chair(17,15,'#444',-1);shelves(-23,9,4,10,15,'#8d6039');C(-8,0,14,3,2.4,'#d9648a');S(-8,2.4,14,2.6,'#d9648a');boxes(2,16);B(0,0,0,18,.08,12,'#7d4f8f',1)}],
['Attic','#7d5a3c','#9c7a55',()=>{for(const i of[-16,0,16]){B(i,19,0,1.2,1.2,40,'#5a3d27');B(i,0,-19,1.2,19,1.2,'#5a3d27')}boxes(-20,-14);boxes(-12,-15);boxes(18,13);boxes(-19,10);B(2,0,-15,8,4,4,'#4b2f1d');B(2,4,-15,8.4,.6,4.4,'#b08b3e');sofa(15,-13,'#e8e4da');closet(-6,15,8,14,'#5c4330',-1);C(23,0,0,1.5,13,'#3b261a');S(23,14,0,2,'#eee');table(-15,-3,8,5,6,'#6e4a2c');barrel(9,15,'#7d5433');barrel(12,11,'#7d5433');C(23,0,-6,.4,11,'#555');for(const i of[0,1,2])B(23,4+i*2.5,-6,.3,.3,5,'#555',1);B(22,4,-6,1.5,6,3,'#8b3a62',1)}],
['Backyard','#5c9b46',null,()=>{tree(-18,-12);closet(14,-15,14,13,'#a5503a');B(14,13,-15,16,1.5,7,'#444');for(let i=-24;i<0;i+=4)S(i+22,2,18,2.6,'#2f6f34');table(-15,8,10,7,6,'#b08352');for(const i of[2.5,13.5])B(-15,2.6,i,10,.5,2,'#b08352');boxes(19,8);barrel(23,-6,'#3d6a8a');for(let i=0;i<6;i++)C(2+(i%3)*2.2,0,-16-(i>2?2:0),1,4,'#8a5a32');B(19,0,17,9,.8,4,'#6b4a2e');for(let i=16;i<23;i+=1.5){C(i,0,17,.15,2,'#3f8f47');S(i,2.3,17,.6,['#f4c430','#e5484d'][i*2&1])}tree(22,-17);plant(-23,-1)}],
['Workshop','#8c8a85','#a7a9a4',()=>{table(-13,-16,18,6,8,'#a7773f');B(-16,8.5,-16,3,1.5,2,'#c33');B(-9,8.5,-16,6,.4,1,'#999');B(-13,11,-19.5,18,7,.4,'#c8a06a');for(let i=-20;i<-5;i+=3)B(i,13,-19,.7,3,.3,'#444',1);closet(9,-17,9,15,'#b23b32');B(20,0,-15,8,8,6,'#b23b32');for(const y of[2,4,6])B(20,y,-11.9,7,.3,.2,'#ddd',1);shelves(-23,4,4,14,14,'#b08a55');table(14,7,12,8,6,'#777');C(14,6.5,7,2.5,4,'#446e9b');barrel(-12,12,'#2f6fb0');barrel(-7,15,'#2f6fb0');for(const i of[0,.6,1.2])B(10,i,16,16,.5,3,'#c79a5e');boxes(22,6)}],
['Garage','#77787c','#c9c5bb',()=>{car(-12,-11);shelves(14,-17,18,4,14,'#8a8f98');for(const h of[0,1.4,2.8]){C(22,h,13,3,1.3,'#1b1b1b')}B(-19,0,14,10,6,6,'#eef1f3');table(12,12,14,6,7,'#9a6a3a');boxes(-4,15);boxes(20,-4);closet(3,-17,6,14,'#6b7480');barrel(-23,4,'#3a7d44');B(-14,0,4,12,1.5,3,'#e0a030')}],
['Store','#e4e0d6','#cfe0d8',()=>{for(const i of[-18,-10,10,18])shelves(i,-8,3,18,11,'#ddd');table(-13,13,14,5,7,'#2f6f8f');B(-16,7.5,13,3,2,3,'#222');closet(1,-17,7,15,'#8a6a9a');fridge(12,-17);fridge(20,-17);for(const i of[8,22]){C(i,0,13,.3,9,'#888');B(i+3.5,9,13,7,.3,.3,'#888')}for(let i=9;i<22;i+=1.6)if(i<8.5||i>9.5)B(i,3,13,.9,6,4,['#e5484d','#3b82f6','#30a46c','#f5b301'][i|0&3],1);boxes(-2,15)}]
].map(r=>({name:r[0],floor:r[1],wall:r[2],make:r[3]}));
ROOMS.push({name:"Mom’s Home",yard:true});
// ---- loading ------------------------------------------------------------
// Solids by 4-unit square, so moving only looks at what is nearby.
let grid=new Map();const CELL=4,none=[];
function index(){grid=new Map();for(const q of solids)for(let a=Math.floor((q[0]-.3)/CELL);a<=Math.floor((q[1]+.3)/CELL);a++)for(let b=Math.floor((q[2]-.3)/CELL);b<=Math.floor((q[3]+.3)/CELL);b++){const k=a*1000+b;grid.has(k)?grid.get(k).push(q):grid.set(k,[q])}}
export const near=(x,z)=>grid.get(Math.floor(x/CELL)*1000+Math.floor(z/CELL))||none;
export function load(i,seed=0){
  scene.remove(level);level.traverse(o=>{if(o.geometry)o.geometry.dispose()});level=new T.Group();scene.add(level);
  solids=[];pads=[];ramps=[];ladders=[];water=[];shelfRoutes=[];hides=[];rn=1+(seed*65000|0);
  const M=ROOMS[i]||ROOMS[1];
  if(M.yard&&i>=0){env={floor:-5,step:.45,x0:-43.4,x1:43.4,z0:-59.4,z1:35.4,sky:'#8fc3ea',yard:true,spawn:n=>[12+n%8,.1,n<8?-1.5:1]};buildYard(rnd);index();return}
  env={floor:0,step:.3,x0:-25.6,x1:53.6,z0:-19.6,z1:19.6,sky:'#9fc9e8',spawn:n=>[n%8*2-7,0,n<8?0:3]};
  const tiles=i===0||i===4||i===6,outdoor=!M.wall;
  put(new T.BoxGeometry(80,1,40),new T.MeshStandardMaterial({color:M.floor,roughness:.85,map:outdoor?tex(k=>{for(let j=0;j<5000;j++){k.fillStyle=`rgba(0,40,0,${Math.random()*.3})`;k.fillRect(Math.random()*256,Math.random()*256,2,6)}},6,5):tex(k=>{k.strokeStyle='#0004';k.lineWidth=3;for(let j=0;j<4;j++){if(tiles)for(let q=0;q<4;q++)k.strokeRect(q*64,j*64,64,64);else k.strokeRect((j%2)*128-128,j*64,512,64)}},5,4)}),14,-.5,0);
  if(M.wall){for(const s of[-1,1]){B(s<0?-26.5:54.5,0,0,1,22,40,M.wall);B(14,0,s*20.5,82,22,1,M.wall)}B(-25.9,8,-4,.2,8,10,'#bfe6ff',1);B(-25.8,11.9,-4,.2,.3,10,'#fff',1);B(53.9,0,8,.2,15,7,'#8a5a32',1);S(53.6,7,10,.35,'#d8b040')}
  else for(let x=-26;x<=54;x+=2.6){for(const z of[-20.5,20.5])B(x,0,z,1.8,5,.5,'#e9e4d6',1)}
  if(!M.wall)for(let z=-20;z<=20;z+=2.6)for(const x of[-26.5,54.5])B(x,0,z,.5,5,1.8,'#e9e4d6',1);
  M.make();if(i>=0){EXTRA[i]();extras(i);addLadders();wallShelves(i);moreHides(i);bouncers();deco(i)}
  index();
}
