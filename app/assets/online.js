/* Two-player games over the page's live room. Everything travels as presence: each side shows
   the newest game state it knows, a higher seq wins, and incoming moves are checked by the engine.
   Loaded inside ui.js's scope through window.__online(api). */
window.__online=function(A){'use strict';
const E=Engine,C=Coach,LINK='https://claude.ai/artifact/Feu53Ft5NRyeT32uV9tJip';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),nm=s=>(typeof s==='string'?s.replace(/\s+/g,' ').trim().slice(0,20):'')||'Гравець';
const rid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36);
let relay=null,room=null,mcp=null,state='wait',peers=[],me=null,name=A.load('nick',''),inv=null,seen=new Set(),ask=null,note='',G=A.load('net',null),sig='',known=null;
const pub=p=>{if(room)room.presence(p).catch(()=>{});};
const keep=()=>A.save('net',G);
let ac=null;addEventListener('pointerdown',()=>{try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume();}catch(e){}},{passive:true});
function beep(n){try{for(let i=0;i<n;i++){const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.22;o.frequency.value=i%2?880:660;g.gain.setValueAtTime(.18,t);g.gain.exponentialRampToValueAtTime(.001,t+.2);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.2);}}catch(e){}try{navigator.vibrate&&navigator.vibrate(120);}catch(e){}}
const soc=window.__social({A,pub,beep:n=>beep(n),game:()=>G});
const title=document.title;function flash(t){if(document.hidden)document.title=t;}document.addEventListener('visibilitychange',()=>{if(!document.hidden)document.title=title;});
/* ---- game state checks ---- */
const arr=a=>Array.isArray(a)&&a.length===25&&a.every(n=>Number.isInteger(n)&&n>=0)&&a.reduce((x,y)=>x+y,0)===15;
function sane(d){return d&&typeof d.id==='string'&&Number.isInteger(d.seq)&&(d.turn===0||d.turn===1)&&Array.isArray(d.p)&&arr(d.p[0])&&arr(d.p[1])&&!d.p[0].some((n,i)=>i&&n&&d.p[1][E.OP(i)])&&Array.isArray(d.d)&&d.d.length===2&&d.d.every(x=>Number.isInteger(x)&&x>0&&x<7)&&Array.isArray(d.nm)&&(!d.end||((d.end.w===0||d.end.w===1)));}
const clean=d=>({id:d.id.slice(0,40),seq:d.seq,turn:d.turn,p:[d.p[0].slice(),d.p[1].slice()],d:d.d.slice(),nm:[nm(d.nm[0]),nm(d.nm[1])],end:d.end?{w:d.end.w,m:!!d.end.m,r:!!d.end.r}:null});
const others=()=>peers.filter(p=>!p.sameTab&&p.kind==='viewer'&&p.presence&&p.presence.v===1);
const mate=()=>G&&others().find(p=>p.presence.g&&p.presence.g.id===G.d.id);
function status(){return state==='wait'?'Підключаюся…':state==='off'?'Недоступно в цьому перегляді':others().length?`Зараз на сторінці: ${others().length}`:'Поки що тут лише ти';}
/* ---- room events ---- */
function handle(ch){peers=ch.peers;const m=peers.find(p=>p.sameTab);if(m)me=m.peer;
  if(G){const p=mate();if(p){if(!G.d.end)receive(p.presence.g);soc.take(p.presence.c);}}
  if(inv){const p=others().find(p=>inv.to==='*'?p.presence.ans&&p.presence.ans.id===inv.id:p.peer===inv.to),a=p&&p.presence.ans;
    if(!p){if(known&&known.has(inv.to)){note='Гравець вийшов зі сторінки.';cancel();}}
    else if(a&&a.id===inv.id){if(a.ok&&sane(p.presence.g)&&p.presence.g.id===inv.id){const d=clean(p.presence.g);inv=null;begin(d,0,p.peer);}else if(!a.ok){note=`${nm(p.presence.n)} зараз не може грати.`;cancel();}}}
  if(ask&&!others().some(p=>p.peer===ask.peer&&p.presence.inv&&p.presence.inv.id===ask.id))closeAsk();
  if(!ask&&(!G||G.d.end||!mate()))for(const p of others()){const i=p.presence.inv;if(i&&typeof i.id==='string'&&(i.to===me||i.to==='*')&&!seen.has(i.id)){openAsk(p,i.id);break;}}
  const now=new Set(others().map(p=>p.peer));if(known&&$('#pl')&&[...now].some(x=>!known.has(x)))beep(1);known=now;
  lobbyList();netWho();const h=$('#onl span');if(h)h.textContent=homeText();}
const $=s=>document.querySelector(s);
function homeText(){return G&&!G.d.end?`Партія триває: ${G.d.nm[1-G.r]}`:'З другом у реальному часі. '+status();}
function cancel(){inv=null;pub({inv:null});lobbyList();}
function openAsk(p,id){ask={peer:p.peer,id};beep(3);flash('Запит на гру!');const n=nm(p.presence.n),d=document.createElement('div');d.id='ask';d.setAttribute('role','alertdialog');d.setAttribute('aria-label','Запит на гру');
  d.innerHTML=`<div><h2 style="margin-top:0">${esc(n)} кличе тебе грати</h2>${G&&!G.d.end?'<p class="dim sm">Твоя незавершена онлайн-партія закриється.</p>':''}<div class="act" style="padding:8px 0 0"><button id="no">Відмовити</button><button class="p" id="yes">Грати</button></div></div>`;document.body.appendChild(d);
  $('#no').onclick=()=>{seen.add(id);pub({ans:{id,ok:false}});closeAsk();};
  $('#yes').onclick=()=>{seen.add(id);closeAsk();inv=null;const s=()=>{const a=Array(25).fill(0);a[24]=15;return a;};
    const doc={id,seq:1,turn:A.die()%2,p:[s(),s()],d:[A.die(),A.die()],nm:[n,nm(name)],end:null};pub({ans:{id,ok:true},inv:null});begin(doc,1,p.peer);};$('#yes').focus();}
function closeAsk(){ask=null;const e=$('#ask');if(e)e.remove();}
function begin(d,r,mt){G={d,r,log:[],mate:mt};keep();pub({g:d,s:'busy',inv:null});soc.close();soc.begin(d.id,mt);beep(2);open(d.turn===r?'<p><b>Жереб: починаєш ти.</b></p>':'');}
function receive(x){if(!sane(x)||x.seq<=G.d.seq)return;const d=clean(x),o=G.d,r=G.r,q=1-r;let path=null;d.nm=o.nm;
  if(d.end&&d.end.r){if(d.end.w!==r)return;}
  else if(d.seq===o.seq+1){ // exactly one new move: it must be legal
    if(o.turn!==q||E.key(d.p[r])!==E.key(o.p[r])||(!d.end&&d.turn!==r))return bad();const n=E.gen(o.p[q],o.p[r],...o.d).list.find(n=>E.key(n.a)===E.key(d.p[q]));if(!n)return bad();path=E.path(n);
    if(d.end&&(d.p[q][0]!==15||d.end.w!==q))return bad();}
  if(d.end&&!d.end.r)d.end={w:d.p[0][0]===15?0:1,m:d.p[d.p[0][0]===15?1:0][0]===0,r:false};
  const prev=o;G.d=d;keep();pub({g:d,s:d.end?'free':'busy'});
  const S=A.S();if(!S||S.mode!=='net'){beep(2);flash('Твій хід!');return;}
  show(prev,path);}
function bad(){const c=$('#co');if(c&&A.S()&&A.S().mode==='net')A.say('<p class="warn">Суперник надіслав неможливий хід, тож я його не прийняв. Попроси його оновити сторінку.</p>');}
/* ---- game screen ---- */
function view(d,extra){const r=G.r;return Object.assign({mode:'net',me:d.p[r].slice(),op:d.p[1-r].slice(),dice:d.d.slice(),left:d.d[0]===d.d[1]?Array(4).fill(d.d[0]):d.d.slice(),turn:d.turn===r?'me':'op',phase:'net',win:null,intro:'',log:[],curve:[]},extra);}
function open(intro){A.bump();A.setS(view(G.d));A.shell('Онлайн-партія');$('#on').textContent=G.d.nm[1-G.r];soc.bar();netWho();play(intro||'');}
function play(intro){const d=G.d,S=A.S();if(d.end)return finish();
  if(d.turn===G.r){flash('Твій хід!');S.intro=intro;A.beginMine();}
  else{S.phase='net';A.draw();A.say(`${intro}<p class="dim">Хід суперника, випало ${d.d.join('-')}. Чекаю…</p>`);waitActs();}}
function waitActs(){let sure=false;A.acts([['Поквапити',()=>soc.nudge()],['Здатися',e=>{if(!sure){sure=true;e.target.textContent='Точно здатися?';return;}const d=clean(G.d);d.seq++;d.end={w:1-G.r,m:false,r:true};G.d=d;keep();pub({g:d,s:'free'});finish();}]]);}
async function show(prev,path){const id=A.bump(),d=G.d;if(path){A.setS(view(prev));A.draw();A.acts([]);A.say('<p class="dim">Суперник ходить…</p>');if(!await A.animate(path,false,id))return;}
  if(id!==A.run())return;A.setS(view(d));A.draw();beep(1);play(path?`<p>Суперник зіграв ${esc(C.notation(path,false))}.</p>`:'');}
function commit(){const S=A.S(),d=clean(G.d),r=G.r;if(d.turn!==r)return;if(S.g.list.length>1)G.log.push({me:S.base,op:S.op.slice(),dice:S.dice,pl:S.me.slice()});
  d.p[r]=S.me.slice();d.seq++;if(S.me[0]===15)d.end={w:r,m:S.op[0]===0,r:false};else{d.turn=1-r;d.d=[A.die(),A.die()];}
  G.d=d;keep();pub({g:d,s:d.end?'free':'busy'});A.setS(view(d));A.draw();play('');}
async function finish(){const id=A.bump(),d=G.d,won=d.end.w===G.r;count(won);beep(won?3:1);const S=view(d,{res:d.end.r,mars:d.end.m});A.setS(S);A.draw();A.acts([]);
  const L=G.log;for(let i=0;i<L.length;i++){A.say(`<div class="g">${won?'Перемога!':'Поразка'}${d.end.r&&won?' Суперник здався.':''}</div><p class="dim">Тренер розбирає твої ходи: ${i+1} з ${L.length}</p>`);await A.wait(0);if(id!==A.run())return;S.log.push(A.judge(L[i],S));}
  A.over(won);}
function netWho(){const S=A.S();if(!S||S.mode!=='net'||!G)return;const e=$('#on');if(e)e.textContent=G.d.nm[1-G.r]+(G.d.end||mate()?'':state==='on'?' (не на сторінці)':' (немає зв’язку)');}
/* ---- after the game: running score with this friend, rematch, chat ---- */
const pal=()=>G.mate||'?';
function count(won){const V=A.load('vs',{}),k=pal(),v=V[k]||{w:0,l:0,id:''};if(v.id===G.d.id)return;won?v.w++:v.l++;v.id=G.d.id;V[k]=v;A.save('vs',V);}
function afterHtml(){const v=A.load('vs',{})[pal()]||{w:0,l:0};return `<p>Рахунок із суперником ${esc(G.d.nm[1-G.r])}: <b>${v.w}:${v.l}</b></p><div class="act" style="padding:0 0 8px"><button id="cht2">Чат<span id="bdg" hidden></span></button><button class="p" id="rem">Реванш</button></div>`;}
function afterBind(){$('#cht2').onclick=soc.show;soc.badge();$('#rem').onclick=()=>{const p=mate();if(!p){soc.toast('Суперник уже вийшов. Поклич його ще раз.');return;}note='';inv={to:p.peer,id:rid()};pub({inv,n:nm(name)});lobby();};}
/* ---- lobby ---- */
function lobby(){if(relay)return lobby2();A.bump();A.setS(null);A.app.innerHTML=A.top('Гра онлайн',A.home)+`<div class="scroll">${G&&!G.d.end?`<button class="p" id="back2" style="width:100%;margin-bottom:16px">Повернутися до партії (${esc(G.d.nm[1-G.r])})</button>`:''}
  <label for="nick">Твоє ім’я в грі</label><input id="nick" maxlength="20" autocomplete="off">
  <h2>Хто зараз на сторінці</h2><div id="pl" aria-live="polite"></div>
  <h2>Покликати друга</h2><p>Запит на гру з’являється на екрані зі звуком, коли друг уже відкрив цю сторінку. Якщо ні, надішли йому запрошення.</p><button id="cp" style="width:100%">Скопіювати запрошення для месенджера</button>
  <div id="ml" hidden><label for="em" style="display:block;margin-top:14px">Або лист із твого Gmail</label><input id="em" type="email" autocomplete="off" placeholder="Пошта друга"><button id="se" class="p" style="width:100%;margin-top:8px">Надіслати запит на гру</button></div><p id="ms" class="sm" role="status" style="margin-top:8px"></p>
  <p class="dim sm">Другові потрібен акаунт Claude, а власникові сторінки треба один раз додати пошту друга через «Поділитися». Самого посилання для онлайн-гри замало.</p></div>`;
  sig='';const n=$('#nick');n.value=name;n.placeholder='Ім’я або нік';n.oninput=()=>{name=n.value;A.save('nick',name);pub({n:nm(name)});};
  if($('#back2'))$('#back2').onclick=()=>open();
  const text=()=>`${nm(name)} кличе тебе зіграти в довгі нарди! Відкрий гру, натисни «Грати онлайн», і почнемо: ${LINK}`,ms=t=>{const e=$('#ms');if(e)e.textContent=t;};
  $('#cp').onclick=()=>{const t=text();Promise.resolve().then(()=>navigator.clipboard.writeText(t)).then(()=>ms('Скопійовано. Встав у чат із другом і чекай тут.'),()=>ms(t));};
  if(mcp)$('#ml').hidden=false;$('#em').value=A.load('mail','');
  $('#se').onclick=async()=>{const to=$('#em').value.trim(),b=$('#se');if(!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(to))return ms('Перевір адресу пошти.');A.save('mail',to);b.disabled=true;ms('Надсилаю…');
    try{await mcp.callTool('Gmail','send_message',{to:[to],subject:`${nm(name)} кличе тебе в довгі нарди`,body:text()});ms(`Лист надіслано на ${to}. Залишайся на цій сторінці, друг з’явиться у списку.`);setTimeout(()=>{b.disabled=false;},20000);}
    catch(e){b.disabled=false;ms('Лист не надіслано. Перевір, що Gmail підключено в Claude, або скопіюй запрошення.');}};
  lobbyList();}
function lobbyList(){if($('#wt'))wait2();const e=$('#pl');if(!e)return;const L=others(),h=(note?`<p class="warn">${esc(note)}</p>`:'')+(state!=='on'?`<p class="dim">${state==='wait'?'Підключаюся…':'Онлайн-гра тут недоступна.'}</p>`:!L.length?'<p class="dim">Поки лише ти. Щойно друг відкриє гру, він з’явиться тут.</p>':L.map(p=>{const w=inv&&inv.to===p.peer,b=p.presence.s==='busy';return `<div class="row"><span>${esc(nm(p.presence.n))}${p.isMe?' <span class="dim sm">(твій інший пристрій)</span>':''}${b?' <span class="dim sm">грає</span>':''}</span>${w?'<button data-x="1">Скасувати запит</button>':`<button class="p" data-p="${esc(p.peer)}" ${b||inv?'disabled':''}>Запросити</button>`}</div>`;}).join('')+(inv?'<p class="dim">Запит надіслано, чекаю на відповідь…</p>':''));
  if(h===sig)return;sig=h;e.innerHTML=h;e.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{note='';inv={to:b.dataset.p,id:rid()};pub({inv,n:nm(name)});lobbyList();});const x=e.querySelector('[data-x]');if(x)x.onclick=cancel;}
/* ---- lobby without accounts ---- */
const site=()=>/^https:/.test(location.protocol)?location.href.split('#')[0]:(window.SITE||''),link=()=>site()?site()+'#r='+relay.code:relay.code;
function openInvite(){if(!inv||inv.to!=='*'){note='';inv={to:'*',id:rid()};pub({inv,n:nm(name)});}wait2();}
function wait2(){const e=$('#wt');if(e)e.innerHTML=inv&&inv.to==='*'?'<p><b>Чекаю на друга.</b> Залишайся тут: щойно він відкриє посилання, побачить твій запит.</p>':'';}
function lobby2(){A.bump();A.setS(null);A.app.innerHTML=A.top('Гра онлайн',()=>{if(inv)cancel();A.home();})+`<div class="scroll">${G&&!G.d.end?`<button class="p" id="back2" style="width:100%;margin-bottom:16px">Повернутися до партії (${esc(G.d.nm[1-G.r])})</button>`:''}
  <label for="nick">Твоє ім’я в грі</label><input id="nick" maxlength="20" autocomplete="off" placeholder="Ім’я або нік">
  <button class="p" id="call" style="width:100%;margin-top:14px">Покликати друга</button><p class="dim sm" style="margin-top:8px">Надішли другові ${site()?'посилання':'код'}. Акаунт не потрібен.</p><p id="ms" class="sm" role="status" style="overflow-wrap:anywhere;-webkit-user-select:text;user-select:text"></p><div id="wt"></div>
  <h2>Хто зараз тут</h2><div id="pl" aria-live="polite"></div>
  <h2>Маєш код від друга?</h2><input id="cd" autocomplete="off" autocapitalize="off" placeholder="Встав код або посилання" aria-label="Код від друга"><button id="jn" style="width:100%;margin-top:8px">Приєднатися</button></div>`;
  sig='';const n=$('#nick');n.value=name;n.oninput=()=>{name=n.value;A.save('nick',name);pub({n:nm(name)});};if($('#back2'))$('#back2').onclick=()=>open();
  const ms=t=>{const e=$('#ms');if(e)e.textContent=t;};
  $('#call').onclick=()=>{openInvite();const u=link(),t=`${nm(name)} кличе тебе в довгі нарди!`+(site()?'':' Відкрий «Грати онлайн» і встав код:');
    if(navigator.share)navigator.share(site()?{text:t,url:u}:{text:t+' '+u}).catch(()=>ms(u));else Promise.resolve().then(()=>navigator.clipboard.writeText(t+' '+u)).then(()=>ms('Скопійовано, встав у чат із другом: '+u),()=>ms(u));};
  $('#jn').onclick=()=>{const v=relay.parse($('#cd').value);if(!v)return ms2('Код має 16 літер і цифр. Скопіюй його повністю.');relay.join(v);note='';inv=null;pub({inv:null});$('#cd').value='';ms2('');lobbyList();};
  const ms2=t=>{note=t;lobbyList();};
  wait2();lobbyList();}
/* ---- start ---- */
const has=window.claude&&typeof claude.use==='function';if(!has&&window.mqtt&&window.__relay&&window.crypto&&crypto.subtle){relay=room=window.__relay(A.load,A.save);pub({v:1,n:nm(name),s:G&&!G.d.end?'busy':'free',g:G?G.d:null});relay.onState((g,c)=>{if(!G||!g||g.id!==G.d.id)return;if(!G.d.end)receive(g);soc.take(c);});room.onPeers(handle);room.onConnection(c=>{state=c?'on':'wait';refresh();});if(relay.parse(location.hash))setTimeout(()=>{lobby();},0);}
else if(!has)state='off';
else{claude.use('room').then(r=>{if(!r){state='off';refresh();return;}room=r;state='on';pub({v:1,n:nm(name),s:G&&!G.d.end?'busy':'free',inv:null,ans:null,g:G?G.d:null});const die=()=>{state='off';refresh();};
    r.onPeers(handle,die);r.onConnection(c=>{state=c?'on':'wait';refresh();},die);refresh();},()=>{state='off';refresh();});
  claude.use('mcp').then(m=>{mcp=m;const e=$('#ml');if(m&&e)e.hidden=false;},()=>{});}
function refresh(){sig='';lobbyList();netWho();const h=$('#onl span');if(h)h.textContent=homeText();}
return{has:has||!!relay,lobby,commit,homeText,afterHtml,afterBind,closeChat:soc.close,toast:soc.toast};
};
