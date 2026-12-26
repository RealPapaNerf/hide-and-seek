// Player looks: the options in Settings, and the little person they build.
import{T,put,flat}from'./world.js';
export const OPT={sk:['Skin',['#f6d3bd','#e0ac82','#b97a50','#8a5433','#5a3522']],hs:['Hair style',['Short','Long','Bun','Spiky','Bald']],hc:['Hair color',['#2b1b12','#7a4a24','#e8c15a','#b33a22','#888888','#7a3fd0']],f:['Face',['Smile','Serious','Surprised','Glasses','Freckles']],sh:['Shirt',['#e5484d','#3b82f6','#30a46c','#f5b301','#8e4ec6','#f4f4f4','#222222']],pa:['Pants',['#2d4a7c','#222222','#8b6b45','#777777','#30603a','#a8324a']],so:['Shoes',['#222222','#f4f4f4','#d6362f','#2563eb']]};
export const NAMES={'#f6d3bd':'Fair','#e0ac82':'Tan','#b97a50':'Medium','#8a5433':'Brown','#5a3522':'Deep','#2b1b12':'Black','#7a4a24':'Brown','#e8c15a':'Blonde','#b33a22':'Red','#888888':'Gray','#7a3fd0':'Purple','#e5484d':'Red','#3b82f6':'Blue','#30a46c':'Green','#f5b301':'Yellow','#8e4ec6':'Purple','#f4f4f4':'White','#222222':'Black','#2d4a7c':'Denim','#8b6b45':'Khaki','#777777':'Gray','#30603a':'Olive','#a8324a':'Maroon','#d6362f':'Red','#2563eb':'Blue'};
export const idx=(a,k)=>{const v=a?.[k]|0;return v>=0&&v<OPT[k][1].length?v:0};
const skinM={},soft=c=>skinM[c]||(skinM[c]=flat(c));
export function person(a){
  const o=new T.Group(),col=k=>soft(OPT[k][1][idx(a,k)]),ball=(r,m,x,y,z,sx=1,sy=1,sz=1,par=o)=>{const b=put(new T.SphereGeometry(r,24,18),m,x,y,z,par);b.scale.set(sx,sy,sz);return b},tube=(r1,r2,h,m,x,y,z,par=o)=>put(new T.CylinderGeometry(r1,r2,h,18),m,x,y,z,par);
  const limb=(x,y,c,r,len,end,leg)=>{const l=new T.Group();l.position.set(x,y,0);ball(r,c,0,0,0,1,1,1,l);tube(r,r*.75,len,c,0,-len/2,0,l);ball(r*.75,c,0,-len,0,1,1,1,l);ball(leg?.09:.06,end,0,-len-.04,leg?.05:0,1,leg?.7:1,leg?1.5:1,l);o.add(l);return l};
  o.limbs=[limb(-.11,.67,col('pa'),.1,.56,col('so'),1),limb(.11,.67,col('pa'),.1,.56,col('so'),1),limb(.27,1.14,col('sh'),.075,.43,col('sk')),limb(-.27,1.14,col('sh'),.075,.43,col('sk'))];
  tube(.23,.19,.48,col('sh'),0,.95,0).scale.z=.65;ball(.23,col('sh'),0,1.17,0,1,.45,.65);ball(.19,col('pa'),0,.7,0,1,.6,.7);
  const sk=col('sk'),f=idx(a,'f'),white=soft('#ffffff'),iris=soft('#4a2f1d'),dark=soft('#1a1210'),lip=soft('#b5555a'),hc=col('hc');
  tube(.07,.08,.14,sk,0,1.24,0);ball(.23,sk,0,1.47,0,.95,1.08,.95);
  for(const x of[-.075,.075]){ball(.036,white,x,1.5,.193,1.15,f===2?1:.75,.6);ball(.019,iris,x,1.499,.214,1,1,.5);ball(.009,dark,x,1.499,.224,1,1,.5);ball(.004,white,x+.008,1.507,.228);ball(.03,hc,x,1.55,.205,1.6,.28,.4);
    if(f===3)put(new T.TorusGeometry(.055,.007,8,24),dark,x,1.5,.235,o);if(f===4)for(const d of[0,.03])ball(.006,soft('#9a5b36'),x*1.4+d,1.44-d/3,.2)}
  if(f===3)tube(.006,.006,.05,dark,0,1.505,.235).rotation.z=Math.PI/2;
  for(const x of[-.22,.22])ball(.045,sk,x,1.47,0,.5,1,.8);
  ball(.028,sk,0,1.445,.218,.9,1.1,1);
  if(f===2)ball(.03,lip,0,1.375,.2,1,1.2,.4);else if(f===1)ball(.045,lip,0,1.38,.199,1.2,.2,.4);else{const m=put(new T.TorusGeometry(.055,.01,8,20,Math.PI*.7),lip,0,1.425,.204,o);m.rotation.z=Math.PI*1.15}
  const hs=idx(a,'hs');
  if(hs!==4){put(new T.SphereGeometry(.245,32,18,0,7,0,1.2),hc,0,1.485,-.012,o).rotation.x=-.42;ball(.2,hc,0,1.5,-.07);if(hs===1){ball(.2,hc,0,1.33,-.11,1.15,1.3,.6)}if(hs===2)ball(.11,hc,0,1.75,-.07);if(hs===3)for(let j=0;j<7;j++)put(new T.ConeGeometry(.06,.16,10),hc,Math.sin(j)*.12,1.72,Math.cos(j)*.1-.03,o)}
  return o;
}
