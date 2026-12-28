/* Chat, reactions, thrown things and nudges between two online players.
   Every item sits in a short numbered outbox that travels with the sender's presence, so nothing is
   shown twice and a friend who was away still gets the messages. X = {A,pub,beep,game}. */
window.__social=function(X){'use strict';
const A=X.A,$=s=>document.querySelector(s),REACT=['👏','😂','😮','🔥'],THROW={'🍅':'#c8402f','🌹':'#a01c34','☕':'#7a4a24','🎉':'#17766f'},SAY=['Гарний хід!','Пощастило!','Думаю…','Хвилинку','Ще відіграюся!','Гарна гра!'];
const NAME={'👏':'Оплески','😂':'Сміх','😮':'Подив','🔥':'Вогонь','🍅':'Кинути помідор','🌹':'Кинути троянду','☕':'Пригостити кавою','🎉':'Кинути хлопавку'};
let D=A.load('chat',null),quiet=A.load('quiet',false),unread=0,sent=[],nudged=0,throwing=false,toastT=0;
const keep=()=>A.save('chat',D),still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,friend=()=>{const G=X.game();return G?G.d.nm[1-G.r]:'Друг';};
const send=()=>X.pub({c:D?{id:D.id,m:D.out}:null});
/* a rematch with the same friend keeps the conversation on screen */
function begin(id,mate){if(D&&D.id===id)return send();D={id,mate,log:D&&D.mate===mate?D.log:[],out:[],got:0,n:0};unread=0;keep();send();render();}
function ensure(){const G=X.game();if(G&&(!D||D.id!==G.d.id))begin(G.d.id,G.mate);return !!G;}
function push(k,x){if(!ensure())return false;const now=Date.now();sent=sent.filter(t=>now-t<8000);if(sent.length>=8){toast('Зачекай кілька секунд, забагато одразу.');return false;}sent.push(now);
  D.out.push({n:++D.n,k,x,at:now});if(D.out.length>30)D.out.shift();log(true,k,x);keep();send();return true;}
function log(mine,k,x){D.log.push({mine,k,x});if(D.log.length>80)D.log.shift();render();}
const ok=m=>m&&Number.isInteger(m.n)&&m.n>0&&typeof m.x==='string'&&(m.k==='t'||(m.k==='r'&&REACT.includes(m.x))||(m.k==='o'&&Object.prototype.hasOwnProperty.call(THROW,m.x))||m.k==='n');
function take(c){const G=X.game();if(!G||!c||c.id!==G.d.id||!Array.isArray(c.m))return;ensure();let texts=0;
  const L=c.m.slice(-30).filter(m=>ok(m)&&m.n>D.got).sort((a,b)=>a.n-b.n);if(!L.length)return;
  for(const m of L){D.got=m.n;const fresh=Math.abs(Date.now()-m.at)<45000,x=m.k==='t'?m.x.replace(/\s+/g,' ').trim().slice(0,200):m.x;if(!x&&m.k!=='n')continue;
    if(m.k==='n'){if(fresh&&!quiet&&G.d.turn===G.r&&!G.d.end)shake();continue;}
    log(false,m.k,x);if(m.k==='t'){texts++;if(!open())toast(friend()+': '+x);}
    else if(fresh&&!quiet){m.k==='r'?rise(x,false):toss(x,false);}}
  if(!open())unread+=texts;if(texts&&!quiet)X.beep(1);keep();badge();}
/* ---- effects ---- */
function layer(){let e=$('#fx');if(!e){e=document.createElement('div');e.id='fx';e.setAttribute('aria-hidden','true');document.body.appendChild(e);}return e;}
function area(){const b=$('#bd'),r=b&&b.getBoundingClientRect();return r&&r.width?r:{left:innerWidth*.1,top:innerHeight*.1,width:innerWidth*.8,height:innerHeight*.6};}
function put(t,x,y,frames,ms,cls){const L=layer();if(L.childElementCount>60)return;const e=document.createElement('i');e.textContent=t;if(cls)e.className=cls;e.style.left=x+'px';e.style.top=y+'px';L.appendChild(e);if(e.animate)e.animate(frames,{duration:ms,easing:'ease-out',fill:'forwards'});setTimeout(()=>e.remove(),ms);return e;}
function rise(x,mine){const r=area();if(still())return put(x,r.left+r.width/2,r.top+r.height/2,[{opacity:1},{opacity:0}],1500);
  const n=3,y=mine?r.top+r.height*.95:r.top+r.height*.4;for(let i=0;i<n;i++)setTimeout(()=>{const dx=(Math.random()-.5)*60;put(x,r.left+r.width*(.3+.2*i),y,[{transform:'translate(-50%,-50%) scale(.4)',opacity:0},{transform:`translate(calc(-50% + ${dx/2}px),-90%) scale(1.1)`,opacity:1,offset:.25},{transform:`translate(calc(-50% + ${dx}px),${-r.height*.4}px) scale(1)`,opacity:0}],1500);},i*110);}
/* flies over the board to the other player's side and bursts there */
function toss(x,mine){const r=area(),cx=r.left+r.width/2,y0=mine?r.top+r.height:r.top,y1=mine?r.top+r.height*.16:r.top+r.height*.84,tx=cx+(Math.random()-.5)*r.width*.3;if(still())return put(x,tx,y1,[{opacity:1},{opacity:0}],1500);
  const dx=cx-tx,dy=y0-y1;put(x,tx,y1,[{transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.7) rotate(0deg)`},{transform:`translate(calc(-50% + ${dx/2}px),calc(-50% + ${dy/2}px)) scale(1.9) rotate(260deg)`,offset:.3},{transform:'translate(-50%,-50%) scale(1) rotate(540deg)',opacity:1,offset:.55},{transform:'translate(-50%,-50%) scale(1.7) rotate(540deg)',opacity:1,offset:.65},{transform:'translate(-50%,-40%) scale(1.5) rotate(540deg)',opacity:0}],1500);
  setTimeout(()=>{for(let i=0;i<12;i++){const a=i/12*6.283,d=40+Math.random()*50,e=put('',tx,y1,[{transform:'translate(-50%,-50%) scale(1)',opacity:1},{transform:`translate(calc(-50% + ${Math.cos(a)*d}px),calc(-50% + ${Math.sin(a)*d}px)) scale(.3)`,opacity:0}],650,'dt');if(e)e.style.background=THROW[x];}if(!mine){try{navigator.vibrate&&navigator.vibrate(60);}catch(e){}}},820);}
function shake(){X.beep(2);toast(friend()+' чекає: твій хід!');const b=$('#bd');if(b&&b.animate&&!still())b.animate([0,-7,7,-5,5,-2,0].map(v=>({transform:`translateX(${v}px)`})),{duration:420});}
function toast(t){let e=$('#tst');if(!e){e=document.createElement('div');e.id='tst';e.setAttribute('role','status');document.body.appendChild(e);}e.textContent=t;e.className='on';clearTimeout(toastT);toastT=setTimeout(()=>{e.className='';},4500);}
/* ---- bar under the board ---- */
function bar(){const ac=$('#ac');if(!ac||$('#soc'))return;ensure();const e=document.createElement('div');e.id='soc';ac.parentNode.insertBefore(e,ac);ac.parentNode.classList.add('net');drawBar();}
function drawBar(){const e=$('#soc');if(!e)return;const L=throwing?Object.keys(THROW):REACT;e.innerHTML=`<button id="cht">Чат<span id="bdg" hidden></span></button>${L.map(x=>`<button class="em" data-e="${x}" aria-label="${NAME[x]}">${x}</button>`).join('')}<button id="thr" aria-pressed="${throwing}">${throwing?'Реакції':'Кинути'}</button>`;
  $('#cht').onclick=show;$('#thr').onclick=()=>{throwing=!throwing;drawBar();$('#thr').focus();};e.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{const x=b.dataset.e;if(push(throwing?'o':'r',x))throwing?toss(x,true):rise(x,true);});badge();}
function badge(){for(const e of document.querySelectorAll('#bdg')){e.hidden=!unread;e.textContent=unread;}}
/* ---- chat sheet ---- */
const open=()=>!!$('#sht');
function show(){if(open()||!ensure())return;unread=0;badge();const e=document.createElement('div');e.id='sht';e.setAttribute('role','dialog');e.setAttribute('aria-label','Чат');
  e.innerHTML=`<div class="sh"><b></b><button id="qt" aria-pressed="${quiet}">${quiet?'Реакції вимкнено':'Вимкнути реакції'}</button><button id="shx" aria-label="Закрити чат">✕</button></div><div id="msgs" aria-live="polite"></div><div class="ph">${SAY.map(t=>`<button>${t}</button>`).join('')}</div><form><input id="mt" maxlength="200" autocomplete="off" enterkeyhint="send" placeholder="Повідомлення" aria-label="Повідомлення"><button class="p">Надіслати</button></form>`;
  document.body.appendChild(e);e.querySelector('.sh b').textContent=friend();$('#shx').onclick=close;$('#qt').onclick=()=>{quiet=!quiet;A.save('quiet',quiet);const q=$('#qt');q.textContent=quiet?'Реакції вимкнено':'Вимкнути реакції';q.setAttribute('aria-pressed',quiet);};
  e.querySelectorAll('.ph button').forEach(b=>b.onclick=()=>push('t',b.textContent));
  e.querySelector('form').onsubmit=v=>{v.preventDefault();const i=$('#mt'),t=i.value.replace(/\s+/g,' ').trim();if(t&&push('t',t))i.value='';i.focus();};
  e.onkeydown=v=>{if(v.key==='Escape')close();};place();render();}
function close(){const e=$('#sht');if(!e)return false;e.remove();const b=$('#cht');if(b)b.focus();return true;}
function render(){const e=$('#msgs');if(!e||!D)return;e.textContent='';if(!D.log.length){const p=document.createElement('p');p.className='dim';p.textContent='Напиши першим або надішли готову фразу.';e.appendChild(p);}
  for(const m of D.log){const p=document.createElement('p');p.className=(m.mine?'mi':'fr')+(m.k==='t'?'':' big');p.textContent=m.x;e.appendChild(p);}e.scrollTop=e.scrollHeight;}
/* stay above the on-screen keyboard */
function place(){const e=$('#sht'),v=window.visualViewport;if(!e||!v)return;e.style.bottom=Math.max(0,innerHeight-v.height-v.offsetTop)+'px';e.style.maxHeight=Math.min(v.height-8,Math.max(300,v.height*.62))+'px';const m=$('#msgs');m.scrollTop=m.scrollHeight;}
if(window.visualViewport){visualViewport.addEventListener('resize',place);visualViewport.addEventListener('scroll',place);}
function nudge(){const s=Math.ceil((nudged+15000-Date.now())/1000);if(s>0){toast(`Нагадати ще раз можна через ${s} с.`);return;}if(push2()){nudged=Date.now();toast('Нагадування надіслано.');}}
function push2(){if(!ensure())return false;D.out.push({n:++D.n,k:'n',x:'',at:Date.now()});if(D.out.length>30)D.out.shift();keep();send();return true;}
if(D){const G=X.game();if(G&&G.d.id===D.id)send();}
return{begin,take,bar,show,close,nudge,badge,toast,get unread(){return unread;}};
};
