/* Chat, reactions, thrown things and nudges between two online players.
   Every item sits in a short numbered outbox that travels with the sender's presence, so nothing is
   shown twice and a friend who was away still gets the messages. X = {A,pub,beep,game}. */
window.__social=function(X){'use strict';
const A=X.A,$=s=>document.querySelector(s),REACT=['👏','😂','😮','🔥'],THROW={'🍅':'#c8402f','🌹':'#a01c34','☕':'#7a4a24','🎉':'#17766f'},SAY=['Гарний хід!','Пощастило!','Думаю…','Хвилинку','Ще відіграюся!','Гарна гра!'];
const QUICK={r:REACT,o:Object.keys(THROW)},NAME={'🎄':'Ялинка','🥂':'Келихи','❄️':'Кинути сніжинку','🍊':'Кинути мандаринку','🎁':'Кинути подарунок','👏':'Оплески','😂':'Сміх','😮':'Подив','🔥':'Вогонь','🍅':'Кинути помідор','🌹':'Кинути троянду','☕':'Пригостити кавою','🎉':'Кинути хлопавку'};
/* ---- emoji picker: the whole Unicode set, searched by Ukrainian names ---- */
const GR=[['😀','Смайлики'],['👋','Люди й жести'],['🐻','Тварини й природа'],['🍓','Їжа та напої'],['🚗','Подорожі й місця'],['⚽','Заняття'],['💡','Предмети'],['❤️','Символи'],['🏁','Прапори']];
let ALL=null,KNOWN=null,tone=A.load('tone',0),last=A.load('emr',[]);const bare=x=>x.replace(/\uFE0F|\uD83C[\uDFFB-\uDFFF]/g,'');
function table(){if(ALL)return ALL;ALL=EMOJI.split('\n').map(l=>{const f=l.split('|');return{e:f[0],g:+f[1],v:+f[2],w:f[3].toLowerCase().replace(/[’ʼ']/g,''),t:f[4]?f[4].split(' '):null};});return ALL;}
/* any single emoji is welcome from the friend, ordinary text is not */
function isEmoji(x){if(!KNOWN)KNOWN=new Set(table().map(m=>bare(m.e)));return x.length<=40&&KNOWN.has(bare(x));}
/* hide what this phone has no picture for: one sample per Unicode version */
const seen={};let cv=null;
function drawable(m){if(m.v<5)return true;const z=m.e.includes('\u200D'),k=m.v+(z?'z':'');if(k in seen)return seen[k];if(!cv){cv=document.createElement('canvas');cv.width=cv.height=40;cv=cv.getContext('2d',{willReadFrequently:true});cv.font='28px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';cv.textBaseline='top';}
  const colour=e=>{cv.clearRect(0,0,40,40);cv.fillStyle='#000';cv.fillText(e,2,4);const d=cv.getImageData(0,0,40,40).data;for(let i=0;i<d.length;i+=4)if(d[i+3]>60&&(Math.abs(d[i]-d[i+1])>12||Math.abs(d[i+1]-d[i+2])>12))return true;return false;};
  if(!('ref' in seen))seen.ref=colour('😀');return seen[k]=!seen.ref||(z?cv.measureText(m.e).width<cv.measureText('😀').width*1.5:colour(m.e));}
const look=m=>tone&&m.t?m.t[tone-1]:m.e;
function used(x){last=[x].concat(last.filter(y=>y!==x)).slice(0,32);A.save('emr',last);}
function picker(box,onPick){let g=last.length?-1:0,q='';box.innerHTML=`<div class="tabs" role="tablist"><button data-g="-1" aria-label="Нещодавні">🕘</button>${GR.map((x,i)=>`<button data-g="${i}" aria-label="${x[1]}">${x[0]}</button>`).join('')}</div><div class="fnd"><input type="search" autocomplete="off" placeholder="Знайти смайлик" aria-label="Знайти смайлик"><button class="tn"></button></div><div class="grd"></div>`;
  const grid=box.querySelector('.grd'),inp=box.querySelector('input'),tn=box.querySelector('.tn');
  const fill=()=>{let L;if(q){const W=q.split(' ');L=table().filter(m=>W.every(w=>(' '+m.w).includes(' '+w))||m.e===q).filter(drawable).slice(0,160).map(m=>[look(m),m.w]);}
      else L=g<0?last.map(x=>[x,'']):table().filter(m=>m.g===g&&drawable(m)).map(m=>[look(m),m.w]);
    grid.textContent='';if(!L.length){const p=document.createElement('p');p.className='dim';p.textContent=q?'Нічого не знайдено. Спробуй інше слово.':'Тут будуть останні вибрані смайлики.';grid.appendChild(p);}
    const f=document.createDocumentFragment();for(const [x,w] of L){const b=document.createElement('button');b.type='button';b.textContent=x;b.dataset.x=x;if(w)b.title=w.split(' ').slice(0,4).join(' ');f.appendChild(b);}grid.appendChild(f);grid.scrollTop=0;
    box.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-pressed',!q&&+b.dataset.g===g));tn.textContent=['✋','✋🏻','✋🏼','✋🏽','✋🏾','✋🏿'][tone];tn.setAttribute('aria-label','Змінити тон шкіри');};
  box.querySelectorAll('button').forEach(b=>b.type='button');box.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{g=+b.dataset.g;q=inp.value='';fill();});
  inp.oninput=()=>{q=inp.value.toLowerCase().replace(/[’ʼ']/g,'').trim();fill();};inp.onkeydown=e=>{if(e.key==='Enter')e.preventDefault();};tn.onclick=()=>{tone=(tone+1)%6;A.save('tone',tone);fill();};
  grid.onclick=e=>{const b=e.target.closest('button');if(b){used(b.dataset.x);onPick(b.dataset.x);}};fill();}
/* pick any emoji to react with or to throw */
function choose(){closePick();const k=throwing?'o':'r',e=document.createElement('div');e.id='emp';e.className='sheet';e.setAttribute('role','dialog');e.setAttribute('aria-label',throwing?'Що кинути?':'Обери реакцію');e.innerHTML=`<div class="sh"><b>${throwing?'Що кинути?':'Обери реакцію'}</b><button aria-label="Закрити">✕</button></div><div class="pk"></div>`;document.body.appendChild(e);
  e.querySelector('.sh button').onclick=closePick;e.onkeydown=v=>{if(v.key==='Escape')closePick();};picker(e.querySelector('.pk'),x=>{const S=A.load('qk',{});S[k]=x;A.save('qk',S);closePick();drawBar();fire(k,x);});place();}
function closePick(){const e=$('#emp');if(!e)return false;e.remove();return true;}
const quick=k=>{const x=A.load('qk',{})[k],Q=document.body.classList.contains('ny')?(k==='r'?['👏','😂','🎄','🥂']:['❄️','🍊','🎁','🎉']):QUICK[k];return x&&!Q.includes(x)?Q.slice(0,3).concat(x):Q;};
function fire(k,x){if(push(k,x))k==='o'?toss(x,true):rise(x,true);}
let D=A.load('chat',null),quiet=A.load('quiet',false),unread=0,sent=[],nudged=0,throwing=false,toastT=0;
const keep=()=>A.save('chat',D),still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,friend=()=>{const G=X.game();return G?G.d.nm[1-G.r]:'Друг';};
const send=()=>X.pub({c:D?{id:D.id,m:D.out}:null});
/* a rematch with the same friend keeps the conversation on screen */
function begin(id,mate){if(D&&D.id===id)return send();D={id,mate,log:D&&D.mate===mate?D.log:[],out:[],got:0,n:0};unread=0;keep();send();render();}
function ensure(){const G=X.game();if(G&&(!D||D.id!==G.d.id))begin(G.d.id,G.mate);return !!G;}
function push(k,x){if(!ensure())return false;const now=Date.now();sent=sent.filter(t=>now-t<8000);if(sent.length>=8){toast('Зачекай кілька секунд, забагато одразу.');return false;}sent.push(now);
  D.out.push({n:++D.n,k,x,at:now});if(D.out.length>30)D.out.shift();log(true,k,x);keep();send();return true;}
function log(mine,k,x){D.log.push({mine,k,x});if(D.log.length>80)D.log.shift();render();}
const ok=m=>m&&Number.isInteger(m.n)&&m.n>0&&typeof m.x==='string'&&(m.k==='t'||((m.k==='r'||m.k==='o')&&isEmoji(m.x))||m.k==='n');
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
  setTimeout(()=>{for(let i=0;i<12;i++){const a=i/12*6.283,d=40+Math.random()*50,e=put('',tx,y1,[{transform:'translate(-50%,-50%) scale(1)',opacity:1},{transform:`translate(calc(-50% + ${Math.cos(a)*d}px),calc(-50% + ${Math.sin(a)*d}px)) scale(.3)`,opacity:0}],650,'dt');if(e)e.style.background=THROW[x]||['#c8402f','#17766f','#d99a2b','#7c2f3c'][i%4];}if(!mine){try{navigator.vibrate&&navigator.vibrate(60);}catch(e){}}},820);}
function shake(){X.beep(2);toast(friend()+' чекає: твій хід!');const b=$('#bd');if(b&&b.animate&&!still())b.animate([0,-7,7,-5,5,-2,0].map(v=>({transform:`translateX(${v}px)`})),{duration:420});}
function toast(t){let e=$('#tst');if(!e){e=document.createElement('div');e.id='tst';e.setAttribute('role','status');document.body.appendChild(e);}e.textContent=t;e.className='on';clearTimeout(toastT);toastT=setTimeout(()=>{e.className='';},4500);}
/* ---- bar under the board ---- */
function bar(){const ac=$('#ac');if(!ac||$('#soc'))return;ensure();const e=document.createElement('div');e.id='soc';ac.parentNode.insertBefore(e,ac);ac.parentNode.classList.add('net');drawBar();}
function drawBar(){const e=$('#soc');if(!e)return;const k=throwing?'o':'r',L=quick(k);e.innerHTML=`<button id="cht">Чат<span id="bdg" hidden></span></button>${L.map(x=>`<button class="em" data-e="${x}" aria-label="${NAME[x]||x}">${x}</button>`).join('')}<button class="em pl" id="any" aria-label="Усі смайлики">＋</button><button id="thr" aria-pressed="${throwing}">${throwing?'Реакції':'Кинути'}</button>`;
  $('#cht').onclick=show;$('#thr').onclick=()=>{throwing=!throwing;drawBar();$('#thr').focus();};e.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>fire(k,b.dataset.e));$('#any').onclick=choose;badge();}
function badge(){for(const e of document.querySelectorAll('#bdg')){e.hidden=!unread;e.textContent=unread;}}
/* ---- chat sheet ---- */
const open=()=>!!$('#sht');
function show(){if(open()||!ensure())return;unread=0;badge();const e=document.createElement('div');e.id='sht';e.className='sheet';closePick();e.setAttribute('role','dialog');e.setAttribute('aria-label','Чат');
  e.innerHTML=`<div class="sh"><b></b><button id="qt" aria-pressed="${quiet}">${quiet?'Реакції вимкнено':'Вимкнути реакції'}</button><button id="shx" aria-label="Закрити чат">✕</button></div><div id="msgs" aria-live="polite"></div><div class="ph">${(document.body.classList.contains('ny')?['З Новим роком!'].concat(SAY):SAY).map(t=>`<button>${t}</button>`).join('')}</div><div class="pk" id="cpk" hidden></div><form><button type="button" id="smi" aria-label="Смайлики" aria-expanded="false">😀</button><input id="mt" maxlength="200" autocomplete="off" enterkeyhint="send" placeholder="Повідомлення" aria-label="Повідомлення"><button class="p">Надіслати</button></form>`;
  document.body.appendChild(e);e.querySelector('.sh b').textContent=friend();$('#shx').onclick=close;$('#qt').onclick=()=>{quiet=!quiet;A.save('quiet',quiet);const q=$('#qt');q.textContent=quiet?'Реакції вимкнено':'Вимкнути реакції';q.setAttribute('aria-pressed',quiet);};
  e.querySelectorAll('.ph button').forEach(b=>b.onclick=()=>push('t',b.textContent));
  $('#smi').onclick=()=>{const p=$('#cpk'),o=p.hidden;p.hidden=!o;e.classList.toggle('pick',o);$('#smi').setAttribute('aria-expanded',o);if(o){$('#mt').blur();if(!p.firstChild)picker(p,x=>{const i=$('#mt'),a=i.selectionStart==null?i.value.length:i.selectionStart,b=i.selectionEnd==null?a:i.selectionEnd;if(i.value.length-(b-a)+x.length>200)return;i.value=i.value.slice(0,a)+x+i.value.slice(b);i.setSelectionRange(a+x.length,a+x.length);});}const m=$('#msgs');m.scrollTop=m.scrollHeight;};
  e.querySelector('form').onsubmit=v=>{v.preventDefault();const i=$('#mt'),t=i.value.replace(/\s+/g,' ').trim();if(t&&push('t',t))i.value='';if($('#cpk').hidden)i.focus();};
  e.onkeydown=v=>{if(v.key==='Escape')close();};place();render();}
function close(){if(closePick())return true;const e=$('#sht');if(!e)return false;e.remove();const b=$('#cht');if(b)b.focus();return true;}
function render(){const e=$('#msgs');if(!e||!D)return;e.textContent='';if(!D.log.length){const p=document.createElement('p');p.className='dim';p.textContent='Напиши першим або надішли готову фразу.';e.appendChild(p);}
  for(const m of D.log){const p=document.createElement('p');p.className=(m.mine?'mi':'fr')+(m.k==='t'&&!isEmoji(m.x)?'':' big');p.textContent=m.x;e.appendChild(p);}e.scrollTop=e.scrollHeight;}
/* stay above the on-screen keyboard */
function place(){const e=$('#emp')||$('#sht'),v=window.visualViewport;if(!e||!v)return;e.style.bottom=Math.max(0,innerHeight-v.height-v.offsetTop)+'px';const low=v.height<480;e.classList.toggle('low',low);e.style.maxHeight=(low?v.height-8:v.height*.78)+'px';const m=$('#msgs');if(m)m.scrollTop=m.scrollHeight;}
if(window.visualViewport){visualViewport.addEventListener('resize',place);visualViewport.addEventListener('scroll',place);}
function nudge(){const s=Math.ceil((nudged+15000-Date.now())/1000);if(s>0){toast(`Нагадати ще раз можна через ${s} с.`);return;}if(push2()){nudged=Date.now();toast('Нагадування надіслано.');}}
function push2(){if(!ensure())return false;D.out.push({n:++D.n,k:'n',x:'',at:Date.now()});if(D.out.length>30)D.out.shift();keep();send();return true;}
if(D){const G=X.game();if(G&&G.d.id===D.id)send();}
return{begin,take,bar,show,close,nudge,badge,toast,get unread(){return unread;}};
};
