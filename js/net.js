// Playing together without a server or an account. Browsers find each other
// through public Nostr relays (trystero), then talk directly. Everyone talks
// to the host, and the host's word is final.
import{joinRoom,selfId}from'../vendor/trystero-nostr.min.js';
export const myId=selfId;
export const VERSION=1; // bump when messages or maps change, so old tabs are told to reload
let room=null,act=null,leaving=Promise.resolve();
export const online=()=>!!room;
export async function open(code,on){
  await close();
  const r=joinRoom({appId:'realpapanerf-hide-and-seek'},'hs-'+code.toLowerCase());
  const a=r.makeAction('m');room=r;act=a;
  a.onMessage=(d,{peerId})=>{if(room===r&&d&&typeof d==='object')on.message(d,peerId)};
  r.onPeerJoin=id=>{if(room===r)on.join(id)};
  r.onPeerLeave=id=>{if(room===r)on.leave(id)};
}
export function send(msg,to){
  if(!act)return;
  try{act.send(msg,to?{target:to}:undefined)?.catch?.(()=>{})}catch(e){/* they left while we were writing */}
}
export function close(){
  if(room){const r=room;room=act=null;leaving=Promise.resolve(r.leave()).catch(()=>{})}
  return leaving;
}
