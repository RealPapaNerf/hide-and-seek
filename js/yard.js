// Mom's Home: the Old Yard from Frag Zone, with shelves and hiding places
// added. The map is a list of boxes (brushes, solid) and scenery (decor, not).
import{T,level,solids,pads,ladders,shelfRoutes,hides,put,tex,shelf,pile,fort,pipe,crate}from'./world.js';
import MAP from'./moms-home.js';

const surf={};
function surface(kind){
  if(surf[kind]!==undefined)return surf[kind];
  const lines=(dy,dx,a)=>k=>{k.strokeStyle=`rgba(0,0,0,${a})`;k.lineWidth=3;for(let y=0,r=0;y<256;y+=dy,r++){k.beginPath();k.moveTo(0,y);k.lineTo(256,y);k.stroke();if(dx)for(let x=(r%2)*dx/2;x<256;x+=dx){k.beginPath();k.moveTo(x,y);k.lineTo(x,y+dy);k.stroke()}}};
  const specks=(n,a,w,h)=>k=>{for(let i=0;i<n;i++){k.fillStyle=`rgba(0,0,0,${Math.random()*a})`;k.fillRect(Math.random()*256,Math.random()*256,w,h)}};
  const draw={grass:specks(5000,.28,2,6),dirt:specks(3000,.2,4,4),concrete:specks(2500,.1,3,3),stone:lines(64,128,.25),brick:lines(32,64,.3),planks:lines(43,0,.28),siding:lines(32,0,.22),shingle:lines(32,43,.3),tiles:lines(64,64,.18),leaves:specks(2200,.3,9,7),fabric:specks(2500,.12,3,3)}[kind];
  return surf[kind]=draw?tex(draw,1):null;
}
const mats={};
function material(name){
  if(mats[name])return mats[name];
  const d=MAP.materials[name],m=new T.MeshStandardMaterial({color:d.color,roughness:.85,map:surface(d.surface)});
  if(d.glow){m.emissive=new T.Color(d.color);m.emissiveIntensity=d.glow*.5}
  if(d.opacity){m.transparent=true;m.opacity=d.opacity;m.depthWrite=false}
  return mats[name]=m;
}
function unit(shape){
  if(shape==='cylinder')return new T.CylinderGeometry(.5,.5,1,12);
  if(shape==='cone')return new T.ConeGeometry(.5,1,10);
  if(shape==='sphere')return new T.IcosahedronGeometry(.5,1);
  if(shape==='gable'){const g=new T.ExtrudeGeometry(new T.Shape([new T.Vector2(-.5,-.5),new T.Vector2(.5,-.5),new T.Vector2(0,.5)]),{depth:1,bevelEnabled:false});g.translate(0,0,-.5);g.rotateY(Math.PI/2);return g}
  return new T.BoxGeometry(1,1,1);
}
// Everything sharing a material becomes one mesh: 1500 pieces, about 40 draws.
const groups={};
function piece(shape,p,s,mat,rot){
  if(MAP.materials[mat].hidden)return;
  let g=unit(shape);if(g.index)g=g.toNonIndexed();
  g.scale(...s);
  const pos=g.attributes.position,n=g.attributes.normal,uv=new Float32Array(pos.count*2);
  if(rot){const e=new T.Euler(...rot.map(a=>a*Math.PI/180),'YXZ');g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(e))}
  g.translate(...p);
  for(let i=0;i<pos.count;i++){const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i));
    uv[i*2]=(ax>ay&&ax>az?pos.getZ(i):pos.getX(i))/2;uv[i*2+1]=(ay>=ax&&ay>=az?pos.getZ(i):pos.getY(i))/2}
  (groups[mat]||(groups[mat]=[])).push([pos.array,n.array,uv]);
}
function flush(){
  for(const name in groups){
    const join=(k,size)=>{const out=new Float32Array(groups[name].reduce((a,g)=>a+g[k].length,0));let at=0;for(const g of groups[name]){out.set(g[k],at);at+=g[k].length}return new T.BufferAttribute(out,size)};
    const g=new T.BufferGeometry();g.setAttribute('position',join(0,3));g.setAttribute('normal',join(1,3));g.setAttribute('uv',join(2,2));
    const m=new T.Mesh(g,material(name));m.castShadow=!['glass','grass','earth'].includes(name);m.receiveShadow=true;level.add(m);delete groups[name];
  }
}
// Shelves, in routes: floor, first shelf, next shelf... [x, top, z, width, depth, colour]
const ROUTES=[
  // Up the outside walls and onto the roof.
  [[-19.05,1.7,1.2,1.4,2,'#a8773f'],[-19.05,3.2,3,1.4,1.4,'#a8773f']],
  [[10.5,1.7,-2,1.4,2,'#a8773f'],[10.5,3.2,-4.7,1.4,2,'#a8773f']],
  // Onto the shed roofs.
  [[-19.6,1.5,-44.5,1.4,2.2,'#a8483a']],[[26.4,1.5,-44.5,1.4,2.2,'#a8483a']],
  // Round the basement, high enough to be missed from the stairs.
  [[-9.2,-2.8,1.35,1.7,1,'#8a6340'],[-6.6,-2,1.35,1.7,1,'#8a6340'],[-4,-2,1.35,1.7,1,'#8a6340']],
  // Living room, front room and the big bedroom.
  [[5.3,1.95,-1.2,1,2,'#8a6340']],[[8.9,2.05,-11.4,1.1,1.6,'#8a6340']],[[-12.95,1.95,4,.9,1.8,'#8a6340']],
  // Along the side fences, with cushions.
  [[-43,1.7,-6,1.5,3,'#9b8462'],[-43,3.2,-10.5,1.5,3,'#9b8462'],[-43,3.2,-15,1.5,3,'#9b8462']],
  [[43,1.7,8,1.5,3,'#9b8462'],[43,3.2,3.5,1.5,3,'#9b8462'],[43,3.2,-1,1.5,3,'#9b8462']]
];
const hits=(x0,x1,z0,z1,y0,y1)=>solids.some(q=>q[0]<x1&&q[1]>x0&&q[2]<z1&&q[3]>z0&&q[4]<y1&&q[5]>y0);
export function buildYard(rnd){
  for(const[x,y,z,w,h,d,m]of MAP.brushes){solids.push([x-w/2,x+w/2,z-d/2,z+d/2,y-h/2,y+h/2]);piece('box',[x,y,z],[w,h,d],m)}
  for(const[s,x,y,z,w,h,d,m,...r]of MAP.decor)piece(s,[x,y,z],[w,h,d],m,r.length?r:null);
  for(const s of MAP.swings)for(const p of s.parts)piece(p.shape,p.pos.map((v,i)=>v+s.pos[i]),p.size,p.material);
  flush();
  for(const l of MAP.ladders){const[x,y,z]=l.pos,[w,h,d]=l.size;ladders.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,y0:y-h/2,h:y+h/2,dx:l.face?l.face[0]:0,dz:l.face?l.face[1]:0,shaft:true})}
  for(const[x,,z]of MAP.pads)pads.push({x,z,y:.9,r:1.5,v:17});
  ROUTES.forEach((r,k)=>shelfRoutes.push(r.map(([x,y,z,w,d,c],n)=>{
    if(k>7&&n===2){put(new T.CylinderGeometry(.6,.6,.2,24),'#ff4f81',x,y+.1,z-.7);pads.push({x,z:z-.7,y,r:.6,v:12})}
    return shelf(x,y,z,w,d,c)})));
  // Hiding places: try spots until one has clear air above and solid ground under every corner.
  const place=(area,y,w,d,make,h=2.5)=>{for(let t=0;t<400;t++){
    const x=area[0]+rnd()*(area[1]-area[0]),z=area[2]+rnd()*(area[3]-area[2]);
    if(hits(x-w/2,x+w/2,z-d/2,z+d/2,y+.06,y+h)||hides.some(q=>Math.abs(q[1]-y)<2&&Math.hypot(q[0]-x,q[2]-z)<4.5))continue;
    if(![[-1,-1],[1,-1],[-1,1],[1,1],[0,0]].every(([a,b])=>solids.some(q=>x+a*w/2>q[0]&&x+a*w/2<q[1]&&z+b*d/2>q[2]&&z+b*d/2<q[3]&&Math.abs(q[5]-y)<.06)))continue;
    if(y===0&&x>10&&x<20.5&&z>-3.5&&z<3||ladders.some(l=>l.x0-1<x+w/2&&l.x1+1>x-w/2&&l.z0-1<z+d/2&&l.z1+1>z-d/2&&l.y0<y+1&&l.h>y))continue;
    make(x,y,z);return}};
  const cols=['#e5484d','#3b82f6','#30a46c','#f5b301','#8e4ec6'],back=[-36,38,-53,-16],front=[-36,38,8,33],leaf=['#b5652a','#c98a2b','#7d8f3a'];
  for(const lawn of[back,front])for(let i=0;i<4;i++){
    place(lawn,0,4,4,(x,y,z)=>pile(x,y,z,leaf[i%3]));
    if(i<3)place(lawn,0,4,4,(x,y,z)=>fort(x,y,z,cols[(i+(lawn===back?0:2))%5]));
    if(i<2)place(lawn,0,8,8,(x,y,z)=>crate(x,y,z,'#9a7a4e',i?1:-1),3.4);
    if(i<2)place(lawn,0,8,5,(x,y,z)=>pipe(x,y,z,'#8d9aa3'),3);
  }
  // Laundry and blankets indoors, dust sheets in the basement, dirt heaps in the tunnels.
  for(const[a,y,c]of[[[-18,-11.5,-7.3,-4.8],.5,'#d98ca6'],[[-11.5,-6,-10,-4.8],.5,'#8fa9d6'],[[-18,-12.4,2.4,6.6],.5,'#e9dcc0'],[[-10.5,.2,-3.5,2],.5,'#7a9e7e'],[[6,9.5,-13,0],.5,'#8c6f9e'],
    [[-17.5,-10.7,-9.6,-4],-4.16,'#b9b2a3'],[[-10.3,0,-9.6,-3],-4.16,'#a7b5a0'],[[0,5.5,-11,1],-4.16,'#b9b2a3']])place(a,y,1.9,1.9,(x,y,z)=>small(x,y,z,c),1.9);
}
function small(x,y,z,c){const m=new T.MeshStandardMaterial({color:c,roughness:.9,side:2,map:surface('fabric')});for(const[a,b,r,h]of[[0,0,.95,.55],[.55,.3,.6,.35],[-.5,.4,.6,.3],[.1,-.6,.6,.35]])put(new T.SphereGeometry(r,16,12),m,x+a,y+h,z+b);hides.push([x,y,z,'pile'])}
