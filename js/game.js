// The game itself: menu, lobby, rounds, drawing. The host's browser decides
// who seeks, which map, who is caught and when it is over.
import{T,scene,ROOMS,load,env,hides,shelfRoutes,solids,ladders}from'./world.js';
import{OPT,NAMES,idx,person}from'./avatar.js';
import{step,reach,free,TALL}from'./physics.js';
import{pickSeeker,randomInt,newCode,cleanCode}from'./pick.js';
import*as net from'./net.js';
const $=id=>document.getElementById(id),cv=$('c'),ov=$('ov'),g=ov.getContext('2d');
const SPIN=10,HIDE=60,SEEK=300,END=SPIN+HIDE+SEEK,MAX=16;
const store={get:k=>{try{return localStorage[k]}catch(e){}},set:(k,v)=>{try{localStorage[k]=v}catch(e){}}};

// ---- you ----
let me={n:'Player'+(10+randomInt(90)),a:{}};
for(const k in OPT)me.a[k]=randomInt(OPT[k][1].length);
try{const s=JSON.parse(store.get('hs')||'{}');if(s.n)me.n=String(s.n).slice(0,12);if(s.a&&typeof s.a==='object')Object.assign(me.a,s.a)}catch(e){}
$('name').value=me.n;
$('name').oninput=()=>{me.n=$('name').value.trim()||'Player';save()};
for(const k in OPT){const l=document.createElement('label'),s=document.createElement('select');OPT[k][1].forEach((v,i)=>s.add(new Option(NAMES[v]||v,i)));s.value=idx(me.a,k);s.onchange=()=>{me.a={...me.a,[k]:+s.value};save()};l.append(OPT[k][0],s);$('set').append(l)}
$('gear').onclick=()=>$('set').hidden=!$('set').hidden;
function save(){store.set('hs',JSON.stringify(me));if(role==='host')roster();else if(role==='guest'&&hostId)net.send(hello(),hostId)}

// ---- scene ----
const ren=new T.WebGLRenderer({canvas:cv,antialias:true}),cam=new T.PerspectiveCamera(65,1,.05,300);
scene.add(new T.HemisphereLight('#fff','#776655',.85));
const sun=new T.DirectionalLight('#fff',.45);scene.add(sun,sun.target);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.001;ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;

// ---- state ----
let role='menu',code='',hostId=null,note='',joining=0,built='';
let R=null,t0=0,caught=[],over='',pastSeekers=[];
const players=new Map(); // id -> {n,a,x,y,z,f,k}, everyone in the room including you
const p={x:0,y:0,z:0,vy:0,face:0,grounded:true};
let yaw=0,pitch=.3,joy={x:0,y:0},keys={},jumped=false,held=false,last=performance.now(),sent=0,bodies={},drag=null,superJump=false,spec=null; // spec: where you are flying, once found
const clock=()=>performance.now()/1000;
const num=(v,m=500)=>Number.isFinite(+v)?Math.max(-m,Math.min(m,+v)):0;
const cleanName=n=>String(n||'Player').slice(0,12)||'Player';
const cleanLook=a=>{const o={};for(const k in OPT)o[k]=idx(a,k);return o};
const hello=()=>({t:'hi',v:net.VERSION,n:me.n,a:me.a});

// ---- hosting and joining ----
function reset(){R=null;caught=[];over='';players.clear();hostId=null;clearTimeout(joining)}
async function host(){
  reset();role='host';note='';
  // Keep one code per device, so a refresh does not strand everybody.
  code=cleanCode(store.get('hs-code'));if(code.length!==4){code=newCode();store.set('hs-code',code)}
  players.set(net.myId,{n:me.n,a:me.a});ui();
  await net.open(code,{
    join(id){net.send({t:'host',v:net.VERSION,full:players.size>=MAX},id)},
    leave(id){if(players.delete(id))roster()},
    message(m,id){
      if(m.t==='host'){store.set('hs-code','');if(players.size<2&&role==='host'){host()}return}
      if(m.t==='hi'){
        if(m.v!==net.VERSION||!players.has(id)&&players.size>=MAX)return;
        players.set(id,{...players.get(id),n:cleanName(m.n),a:cleanLook(m.a)});roster();if(R&&!R.solo)net.send({t:'go',R,e:clock()-t0,c:caught,over},id);
      }else if(m.t==='p'){const q=players.get(id);if(q&&Array.isArray(m.p))[q.x,q.y,q.z,q.f,q.k]=m.p.map(v=>num(v,1e6))}
    }
  });
}
async function join(c){
  c=cleanCode(c);if(c.length!==4){note='An invite code is 4 letters.';ui();return}
  reset();role='joining';code=c;note='Looking for game '+c+'…';ui();
  joining=setTimeout(()=>quit('Couldn’t reach game '+c+'. Check the code, and that the host still has the game open.'),30000);
  await net.open(c,{
    join(){},
    leave(id){if(id===hostId)quit('The host left, so the game ended.')},
    message(m,id){
      if(m.t==='host'){
        if(hostId)return;
        if(m.v!==net.VERSION)return quit('You and the host have different versions. Both reload the page, then try again.');
        if(m.full)return quit('That game is full.');
        hostId=id;role='guest';note='';clearTimeout(joining);net.send(hello(),id);ui();return}
      if(id!==hostId)return;
      if(m.t==='who'&&Array.isArray(m.l)){const ids=new Set(m.l.map(r=>r[0]));for(const k of players.keys())if(!ids.has(k))players.delete(k);for(const[k,n,a]of m.l)players.set(k,{...players.get(k),n:cleanName(n),a:cleanLook(a)});ui()}
      else if(m.t==='go')begin(m.R,num(m.e,1e6),m.c,m.over);
      else if(m.t==='s'){
        if(Array.isArray(m.c))caught=m.c;over=String(m.o||'');
        if(R&&m.k===R.k){const s=clock()-num(m.e,1e6);if(Math.abs(s-t0)>.4)t0=s}
        for(const[k,...v]of m.p||[]){const q=players.get(k);if(q&&k!==net.myId)[q.x,q.y,q.z,q.f,q.k]=v.map(n=>num(n,1e6))}
        ui()}
    }
  });
}
function quit(why=''){net.close();reset();role='menu';note=why;$('ci').value=code;ui()}
const roster=()=>{const q=players.get(net.myId);if(q){q.n=me.n;q.a=me.a}net.send({t:'who',l:[...players].map(([k,q])=>[k,q.n,q.a])});ui()};
const chosenMap=()=>$('map').value===''?randomInt(ROOMS.length):+$('map').value;

function begin(r,e=0,c=[],o=''){
  if(!r||!ROOMS[r.m]||!Array.isArray(r.ids)||!Array.isArray(r.names))return;
  R=r;t0=clock()-e;caught=Array.isArray(c)?c:[];over=o||'';
  for(const q of players.values())q.k=-1;
  spec=null;p.vy=0;p.y=0;p.face=yaw=0;pitch=.3;jumped=held=false;$('set').hidden=true;ui();
}
$('host').onclick=host;
$('jf').onsubmit=e=>{e.preventDefault();document.activeElement?.blur();join($('ci').value)};
$('ci').oninput=()=>$('ci').value=cleanCode($('ci').value);
$('solo').onclick=()=>{reset();role='solo';practice()};
function practice(){begin({solo:true,k:Math.random(),ids:[net.myId],names:[me.n],m:chosenMap(),seed:Math.random()},SPIN)}
$('leave').onclick=()=>quit();
$('role').onclick=()=>{superJump=!superJump;ui()};
$('start').onclick=()=>{
  if(role==='solo'||role==='host'&&players.size<2)return practice();
  if(role!=='host')return;
  const ids=[...players.keys()].slice(0,MAX),s=pickSeeker(ids,pastSeekers);pastSeekers.push(s);
  begin({k:Math.floor(Date.now()/100)%1e6,ids,names:ids.map(i=>players.get(i).n),s,m:chosenMap(),seed:Math.random(),spin:4+randomInt(3)});
  net.send({t:'go',R,e:0,c:[],over:''});
};
ROOMS.forEach((r,i)=>$('map').add(new Option(r.name,i)));$('map').add(new Option('Random',''),0);$('map').value='';
const link=()=>location.origin+location.pathname+'?join='+code;
$('code').onclick=async()=>{
  const say=t=>{$('code').textContent=t;setTimeout(()=>ui(),1800)};
  try{if(matchMedia('(pointer:coarse)').matches&&navigator.share)await navigator.share({title:'Hide and seek',text:'Join my hide and seek game. Code: '+code,url:link()});
    else{await navigator.clipboard.writeText(link());say('Invite link copied')}}
  catch(e){if(e.name!=='AbortError')say(link())}
};
const set=(id,text)=>{if($(id).textContent!==text)$(id).textContent=text};
function ui(){
  const menu=role==='menu'||role==='joining',idle=!R||R.solo||!!over;
  $('menu').hidden=!menu;set('note',note);for(const b of['host','go','solo'])$(b).disabled=role==='joining';
  $('leave').hidden=menu&&role!=='joining';set('leave',role==='joining'?'Cancel':'Leave');
  $('code').hidden=!(role==='host'||role==='guest');set('code','Code '+code+' · Invite');
  $('lobby').hidden=menu||role==='guest'||!idle;
  set('start',role==='solo'||role==='host'&&players.size<2?(R?.solo?'Try another map':'Practice while you wait'):over?'Play again':'Start game');
  $('role').hidden=!R?.solo;set('role',superJump?'Jump: seeker':'Jump: hider');
  document.body.classList.toggle('play',!!R);document.body.classList.toggle('solo',!!R?.solo);
}

// ---- controls ----
const touch=()=>document.body.classList.add('touch');if(matchMedia('(pointer:coarse)').matches)touch();
addEventListener('pointerdown',e=>{if(e.pointerType==='touch')touch()},true);
const pad=$('pad');
pad.onpointerdown=pad.onpointermove=e=>{if(e.type==='pointerdown')pad.setPointerCapture(e.pointerId);if(!pad.hasPointerCapture(e.pointerId))return;const b=pad.getBoundingClientRect(),dx=(e.clientX-b.x-60)/45,dy=(e.clientY-b.y-60)/45,l=Math.max(1,Math.hypot(dx,dy));joy={x:dx/l,y:dy/l}};
pad.onpointerup=pad.onpointercancel=()=>joy={x:0,y:0};
$('jump').onpointerdown=()=>jumped=held=true;$('jump').onpointerup=$('jump').onpointercancel=$('jump').onpointerleave=()=>held=false;
cv.onpointerdown=e=>{document.activeElement?.blur();cv.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY}};
cv.onpointermove=e=>{if(drag?.id!==e.pointerId)return;yaw-=(e.clientX-drag.x)*.007;pitch=Math.max(spec?-1.4:-.5,Math.min(spec?1.4:1.1,pitch+(e.clientY-drag.y)*.005));drag.x=e.clientX;drag.y=e.clientY};
cv.onpointerup=cv.onpointercancel=()=>drag=null;
onkeydown=e=>{if(/INPUT|SELECT/.test(e.target.tagName))return;keys[e.code]=1;if(R&&(e.code==='Space'||e.code.startsWith('Arrow'))){e.preventDefault();if(e.code==='Space'&&!e.repeat)jumped=true}};
onkeyup=e=>keys[e.code]=0;onblur=()=>{keys={};held=false};

function wheel(labels,win,t,title,w,h,spins){
  const n=labels.length,a=Math.PI*2/n,r=Math.min(w,h)*.38,ease=1-Math.pow(1-Math.min(1,t/4),3);
  const rot=ease*(Math.PI*2*spins-(win+.5)*a-Math.PI/2);
  g.save();g.translate(w/2,h/2);
  labels.forEach((l,i)=>{g.fillStyle=['#ff7a59','#ffcc33','#4ec9a5','#7aa7ff','#d88cf0'][i%5];g.beginPath();g.moveTo(0,0);g.arc(0,0,r,rot+i*a,rot+(i+1)*a);g.fill();
    g.save();g.rotate(rot+(i+.5)*a);g.fillStyle='#14261f';g.font='bold 14px system-ui';g.textAlign='right';g.fillText(String(l).slice(0,16),r-8,5);g.restore()});
  g.fillStyle='#fff';g.beginPath();g.moveTo(0,-r+18);g.lineTo(-12,-r-10);g.lineTo(12,-r-10);g.fill();
  g.textAlign='center';g.font='bold 20px system-ui';g.fillText(t<4?title:labels[win],0,r+34);g.restore();
}


const ring=new T.Mesh(new T.RingGeometry(.55,.75,24),new T.MeshBasicMaterial({color:'#ff2020',side:2}));ring.rotation.x=-Math.PI/2;scene.add(ring);
function body(id,a){const k=JSON.stringify(a||{});let b=bodies[id];if(!b||b.k!==k){if(b)scene.remove(b.o);b=bodies[id]={k,o:person(a),s:0};b.o.scale.setScalar(.7);scene.add(b.o)}b.used=true;return b}
function pose(b,px,py,pz,f){const m=Math.hypot(px-b.o.position.x,pz-b.o.position.z);if(m>.01)b.s+=m*4;const a=m>.01?Math.sin(b.s)*.8:0;b.o.limbs.forEach((l,i)=>l.rotation.x=i%3?-a:a);b.o.position.set(px,py,pz);b.o.rotation.y=f}

// ---- the host's rules, on a timer so they keep running in a background tab ----
function referee(){
  if(role!=='host'||!R||R.solo)return;
  const t=clock()-t0,sp=players.get(R.s),was=over;
  Object.assign(players.get(net.myId),{x:p.x,y:p.y,z:p.z,f:p.face,k:R.k});
  if(!over&&t>SPIN){
    const left=R.ids.filter(i=>i!==R.s&&players.has(i)&&!caught.includes(i));
    if(sp&&sp.k===R.k&&t>=SPIN+HIDE)for(const i of left){const q=players.get(i);
      if(q.k===R.k&&Math.hypot(q.x-sp.x,q.z-sp.z)<1&&Math.abs(q.y-sp.y)<1.6)caught=[...caught,i]}
    over=!sp?'The seeker left the game':left.every(i=>caught.includes(i))?'Seeker wins!':t>END?'Time is up. Hiders win!':'';
  }
  net.send({t:'s',k:R.k,e:+t.toFixed(2),c:caught,o:over,p:[...players].filter(([,q])=>q.k===R.k).map(([k,q])=>[k,+q.x.toFixed(2),+q.y.toFixed(2),+q.z.toFixed(2),+q.f.toFixed(2),q.k])});
  if(over!==was)ui();
}
setInterval(referee,66);

// Spectators go where they look, through anything, but not out of the map.
function fly(ix,iz,dt){
  const v=(keys.ShiftLeft||keys.ShiftRight?24:12)*dt,c=Math.cos(pitch),lift=(held||keys.Space||keys.KeyE?1:0)-(keys.KeyQ?1:0),to=(n,a,b)=>Math.max(a,Math.min(b,n));
  spec.x=to(spec.x+(ix*Math.cos(yaw)+iz*Math.sin(yaw)*c)*v,env.x0,env.x1);
  spec.z=to(spec.z+(iz*Math.cos(yaw)*c-ix*Math.sin(yaw))*v,env.z0,env.z1);
  spec.y=to(spec.y+(iz*Math.sin(pitch)+lift)*v,env.yard?-3.9:.4,env.yard?26:20);
}
function frame(now){
  requestAnimationFrame(frame);
  const dt=Math.min(.05,(now-last)/1000);last=now;
  const w=ov.clientWidth,h=ov.clientHeight,d=Math.min(2,devicePixelRatio||1);
  if(ov.width!==Math.round(w*d)||ov.height!==Math.round(h*d)){ov.width=Math.round(w*d);ov.height=Math.round(h*d);ren.setPixelRatio(d);ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
  g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);
  const id=net.myId,t=R?clock()-t0:0,playing=!!R&&R.ids.includes(id),seeker=playing&&!R.solo&&R.s===id,out=caught.includes(id);
  const left=R&&!R.solo?R.ids.filter(i=>i!==R.s&&!caught.includes(i)&&players.has(i)).length:0,s=Math.max(0,Math.ceil(END-t));
  const names=[...players.values()].map(q=>q.n).join(', ');
  set('top',role==='menu'||role==='joining'?'':R?.solo?(p.wet?'Hold jump to swim up':'Practice on '+ROOMS[R.m].name)+(role==='host'&&players.size>1?' · '+(players.size-1)+' joined':''):!R?(role==='host'?(players.size<2?'Share your code to invite friends':players.size+' here: '+names):'Waiting for the host to start. '+players.size+' here: '+names):over?over:t<SPIN?'':!playing?'Round in progress, you’re in the next one.'+(spec?' Fly around and watch!':''):t<SPIN+HIDE?(seeker?'You are the seeker. Wait ':'Hide! ')+Math.ceil(SPIN+HIDE-t)+'s':(out?'You were found! Fly around and watch.':seeker?'Go find them! You can jump really high.':'Stay hidden!')+' '+(s/60|0)+':'+String(s%60).padStart(2,'0')+' · '+left+' left');
  const want=R&&t>=SPIN?R.m:-1,key=want<0?'lobby':R.k+':'+R.m;
  if(key!==built){
    load(want,R?.seed);built=key;scene.background=new T.Color(env.sky);scene.fog=env.yard?new T.Fog(env.sky,60,170):null;
    const i=R?Math.max(0,R.ids.indexOf(id)):0;[p.x,p.y,p.z]=env.spawn(i);p.vy=0;
    const c=sun.shadow.camera;Object.assign(c,env.yard?{left:-34,right:34,top:34,bottom:-34,far:110}:{left:-60,right:60,top:28,bottom:-28,far:90});c.updateProjectionMatrix();
    ren.shadowMap.needsUpdate=true;
  }
  if(env.yard){const o=spec||p,a=Math.round(o.x/4)*4,b=Math.round(o.z/4)*4;sun.position.set(a+22,45,b+20);sun.target.position.set(a,0,b)}else{sun.position.set(10,30,18);sun.target.position.set(0,0,0)}
  for(const k in bodies)bodies[k].used=false;
  ring.visible=false;
  const game=want>=0,blind=game&&seeker&&t<SPIN+HIDE&&!over;
  // Found, or joined mid-round: fly. Starts just above where you were caught.
  const flying=game&&!R.solo&&(out||!playing);
  if(!flying)spec=null;else if(!spec){spec={x:p.x,y:p.y+2.5,z:p.z};drag=null}
  if(flying||game&&playing&&!over&&!blind){
    let ix=joy.x+((keys.KeyD||keys.ArrowRight)?1:0)-((keys.KeyA||keys.ArrowLeft)?1:0),iz=joy.y+((keys.KeyS||keys.ArrowDown)?1:0)-((keys.KeyW||keys.ArrowUp)?1:0);
    const l=Math.max(1,Math.hypot(ix,iz));ix/=l;iz/=l;
    if(flying)fly(ix,iz,dt);
    else step(p,{x:ix*Math.cos(yaw)+iz*Math.sin(yaw),z:iz*Math.cos(yaw)-ix*Math.sin(yaw),jump:jumped,hold:held||!!keys.Space},dt,seeker||R.solo&&superJump);
  }
  jumped=false;
  if(!game){const b=body('me',me.a);pose(b,0,0,0,Math.sin(now/1500)*.6);cam.position.set(0,1.6,3.6);cam.lookAt($('set').hidden?0:-.7,.9,0)}
  else{
    for(const[i,q]of R.solo?[]:players){const self=i===id;if(!R.ids.includes(i)||(!self&&q.k!==R.k)||(i!==R.s&&caught.includes(i)))continue;
      const b=body(i,self?me.a:q.a);
      if(self)pose(b,p.x,p.y,p.z,p.face);
      else{const o=b.o.position,near=Math.hypot(o.x-q.x,o.y-q.y,o.z-q.z)<4,k=near?Math.min(1,dt*14):1;pose(b,o.x+(q.x-o.x)*k,o.y+(q.y-o.y)*k,o.z+(q.z-o.z)*k,q.f)}
      if(i===R.s){ring.visible=true;ring.position.set(b.o.position.x,b.o.position.y+.05,b.o.position.z)}}
    if(R.solo)pose(body('me',me.a),p.x,p.y,p.z,p.face);
    if(spec){cam.position.set(spec.x,spec.y,spec.z);cam.lookAt(spec.x-Math.sin(yaw)*Math.cos(pitch),spec.y-Math.sin(pitch),spec.z-Math.cos(yaw)*Math.cos(pitch))}else{
    // third person: pull the camera in when furniture or a wall is in the way
    const ey=p.y+1.05,dx=Math.sin(yaw)*Math.cos(pitch),dy=Math.sin(pitch),dz=Math.cos(yaw)*Math.cos(pitch),far=Math.max(.3,reach(p.x,ey,p.z,dx,dy,dz,4.7)-.2);
    cam.position.set(p.x+dx*far,Math.max(env.floor+.25,ey+dy*far),p.z+dz*far);cam.lookAt(p.x,ey,p.z)}
  }
  for(const k in bodies)if(!bodies[k].used){scene.remove(bodies[k].o);delete bodies[k]}
  if(role==='guest'&&game&&playing&&now-sent>60){sent=now;net.send({t:'p',p:[+p.x.toFixed(2),+p.y.toFixed(2),+p.z.toFixed(2),+p.face.toFixed(2),R.k]},hostId)}
  ren.render(scene,cam);
  if(R&&t<SPIN){g.fillStyle='#14261f';g.fillRect(0,0,w,h);if(t<5)wheel(R.names,Math.max(0,R.ids.indexOf(R.s)),t,'Who seeks?',w,h,R.spin||5);else wheel(ROOMS.map(r=>r.name),R.m,t-5,'Which map?',w,h,(R.spin||5)+1)}
  else if(blind){g.fillStyle='#000';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.textAlign='center';g.font='70px system-ui';g.fillText('🙈 '+Math.ceil(SPIN+HIDE-t),w/2,h/2)}
}
requestAnimationFrame(frame);
addEventListener('pagehide',()=>net.close());
const invited=cleanCode(new URLSearchParams(location.search).get('join'));
if(invited.length===4){$('ci').value=invited;note='You’re invited to game '+invited+'. Set your name, then press Join.'}
ui();
// For tests/smoke.mjs.
window.hs={T,myId:net.myId,p,ren,cam,scene,ROOMS,load,step,free,TALL,players,pickSeeker,get R(){return R},get caught(){return caught},get over(){return over},get code(){return code},get spec(){return spec},get role(){return role},get note(){return note},get world(){return{env,hides,shelfRoutes,solids,ladders}},skip(s){t0-=s},look(a,b){yaw=a;pitch=b}};
