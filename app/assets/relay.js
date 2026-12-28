/* Live link between players without accounts: the page keeps a private room on public MQTT relays.
   The room code lives in the invitation link. Topic names are a hash of it and everything sent is
   encrypted with a key made from it, so the relay sees neither names nor moves.
   Offers the same calls as claude.ai's room: presence(patch), onPeers(fn), onConnection(fn). */
window.__relay=function(load,save){'use strict';
const BROKERS=window.__brokers||['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
const AB='abcdefghjkmnpqrstuvwxyz23456789',rnd=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(x=>AB[x%31]).join('');
const parse=t=>{const m=/(?:#r=|^)([a-z2-9]{16})$/.exec(String(t).trim().toLowerCase());return m?m[1]:null;};
let me=load('peer',null);if(!me){me=rnd(12);save('peer',me);}
let code=parse(location.hash)||load('room',null)||rnd(16);save('room',code);
let base,key,cl=[],pres={},peers=new Map(),onP=()=>{},onC=()=>{},onS=()=>{},timer,gen=0,up=false,chain=Promise.resolve();
const enc=new TextEncoder(),dec=new TextDecoder();
async function setup(){const h=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(s+code)));base='dovgi-nardy/2/'+[...(await h('topic:')).slice(0,16)].map(x=>x.toString(16).padStart(2,'0')).join('')+'/';key=await crypto.subtle.importKey('raw',await h('key:'),'AES-GCM',false,['encrypt','decrypt']);}
async function seal(o){const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(o)))),r=new Uint8Array(12+c.length);r.set(iv);r.set(c,12);return r;}
async function unseal(b){const u=new Uint8Array(b);return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(0,12)},key,u.slice(12))));}
function tell(){const L=[{peer:me,sameTab:true,isMe:true,kind:'viewer',presence:pres}];for(const [id,p] of peers)if([...p.on].some(([,at])=>Date.now()-at<75000))L.push({peer:id,sameTab:false,isMe:false,kind:'viewer',presence:p.o});onP({peers:L});}
// presence goes to p/<me>; the newest game and chat also stay in s/<me>, so they wait for a player who is away
function send(){const g=gen,o={t:Date.now(),o:pres};chain=chain.then(async()=>{if(g!==gen)return;const x=await seal(o),s=pres.g?await seal({t:o.t,o:pres.g,c:pres.c}):null;for(const c of cl)if(c.connected){c.publish(base+'p/'+me,x,{retain:true});if(s)c.publish(base+'s/'+me,s,{retain:true});}}).catch(()=>{});return chain;}
function got(u,id,m,at){const p=peers.get(id)||{t:0,on:new Map(),o:null};if(m.t<p.t)return;p.on.set(u,at);const fresh=m.t>p.t;p.t=m.t;p.o=m.o;peers.set(id,p);if(fresh)tell();}
function conn(){const u=cl.some(c=>c.connected);if(u!==up){up=u;onC(u);}}
async function start(){const g=++gen;peers.clear();await setup();if(g!==gen)return;
  cl=BROKERS.map(u=>{const c=mqtt.connect(u,{clientId:'n_'+rnd(16),keepalive:20,reconnectPeriod:3000,connectTimeout:15000,clean:true,queueQoSZero:false,will:{topic:base+'p/'+me,payload:'',retain:true,qos:0}});
    c.on('connect',()=>{if(g!==gen)return;c.subscribe([base+'p/+',base+'s/+'],()=>send());conn();});
    c.on('close',()=>{if(g!==gen)return;for(const p of peers.values())p.on.delete(u);tell();conn();});c.on('error',()=>{});
    c.on('message',async(t,b)=>{if(g!==gen||!t.startsWith(base))return;const kind=t.substr(base.length,1),id=t.slice(base.length+2);if(id===me)return;
      if(!b.length){const p=peers.get(id);if(p){p.on.delete(u);tell();}return;}
      let m;try{m=await unseal(b);}catch(e){return;}if(g!==gen||!m||typeof m.t!=='number'||!m.o)return;
      if(kind==='s')return onS(m.o,m.c);
      got(u,id,m,Date.now());});
    return c;});
  clearInterval(timer);timer=setInterval(()=>{if(pres.v)send();tell();},25000);}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){for(const c of cl)if(!c.connected)c.reconnect();send();}});
function join(c){if(c===code)return;for(const x of cl){if(x.connected)x.publish(base+'p/'+me,'',{retain:true});x.end();}cl=[];code=c;save('room',c);conn();start();}
addEventListener('hashchange',()=>{const c=parse(location.hash);if(c)join(c);});
start();
return{me,parse,join,get code(){return code;},connected:()=>up,presence(p){pres=Object.assign({},pres,p);for(const k in pres)if(pres[k]===null)delete pres[k];send();setTimeout(tell,0);return Promise.resolve();},
  onPeers(f){onP=f;setTimeout(tell,0);},onConnection(f){onC=f;setTimeout(()=>f(up),0);},onState(f){onS=f;},rnd};
};
