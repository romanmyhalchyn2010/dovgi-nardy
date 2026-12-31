'use strict';
(function(){
const E=Engine,C=Coach,$=s=>document.querySelector(s),app=$('#app');
const LV=[{n:'Новачок',noise:.3},{n:'Аматор',noise:.1},{n:'Майстер',noise:0},{n:'Експерт',noise:0,deep:true},{n:'Неможливо',noise:0,max:true}];
const load=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v===null?d:v;}catch(e){return d;}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
let cfg=load('cfg',{level:1}),stat=load('stat',{games:0,wins:0,mars:0,moves:0,loss:0,g:{},th:{},pz:0,pzok:0}),errs=load('errs',[]);
/* mistakes come back after 1, 3, 7 and 21 days; entries saved by older versions are due at once */
const DAY=864e5,today=()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime();},inDays=n=>{const d=new Date(today());d.setDate(d.getDate()+n);return d.getTime();},GAPS=[1,3,7,21];
for(const e of errs){if(typeof e.due!=='number')e.due=0;if(typeof e.box!=='number')e.box=0;}
const dueErrs=()=>errs.filter(e=>e.due<=Date.now()).sort((a,b)=>a.due-b.due);
function addErr(m,loss,th){errs.push({me:m.me,op:m.op,dice:m.dice,loss,th,box:0,due:inDays(GAPS[0])});if(errs.length>80)errs.splice(errs.reduce((w,e,i)=>e.loss<errs[w].loss?i:w,0),1);save('errs',errs);}
stat.hist=stat.hist||[];
let done=new Set(load('solved',[])),plan=load('plan',{});
function planNow(){if(plan.d!==today())plan={d:today(),rep:0,pz:0,g:0,full:false,str:plan.full&&plan.d===inDays(-1)?plan.str:0};const need=Math.min(3,plan.rep+dueErrs().length);const ok=plan.rep>=need&&plan.pz>=5&&plan.g>=1;if(ok&&!plan.full){plan.full=true;plan.str=(plan.str||0)+1;save('plan',plan);}return{need,ok};}
function planAdd(k){planNow();plan[k]++;planNow();save('plan',plan);}
let S=null,run=0,back=null;         // S: current session; run: cancels stale async work
new MutationObserver(()=>{app.classList.toggle('wide',!!app.querySelector('.game,.home'));NY.snow();}).observe(app,{childList:true});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const die=()=>{const u=new Uint8Array(1);do crypto.getRandomValues(u);while(u[0]>=252);return 1+u[0]%6;};
const start=()=>{const a=Array(25).fill(0);a[24]=15;return a;};
const gauss=()=>Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(6.2832*Math.random());
const NY=window.NewYear(()=>cfg,()=>save('cfg',cfg),t=>online.toast(t));let K=NY.apply();
/* ---------- board ---------- */
const X0=36,CW=69,BAR=34,TR=X0+12*CW+BAR,TOP=38,BOT=862,R=32;
const colX=p=>{const i=p>12?p-13:12-p;return X0+i*CW+CW/2+(i>5?BAR:0);};
const cy=(p,i,n)=>{const s=Math.min(62,290/Math.max(1,n-1));return p>12?TOP+R+2+i*s:BOT-R-2-i*s;};
function ck(x,y,mine,ex){return `<circle class="ck" cx="${x}" cy="${y}" r="${R-2}" fill="${mine?K.mine:K.op}" stroke="${mine?K.mineS:K.opS}" stroke-width="2" ${ex||''}/>${mine?'':NY.leaf(x,y)}`;}
function boardSvg(me,op,o){o=o||{};let h=`<rect width="1000" height="900" fill="${K.page}"/><rect x="${X0}" y="${TOP}" width="${6*CW}" height="${BOT-TOP}" fill="${K.field}"/><rect x="${X0+6*CW+BAR}" y="${TOP}" width="${6*CW}" height="${BOT-TOP}" fill="${K.field}"/>`;
  const hl=new Set(o.hl||[]);
  for(let p=1;p<=24;p++){const x=colX(p),t=p>12;h+=`<path class="pt ${t?'up':'dn'}" style="--i:${t?p-13:12-p}" d="${NY.point(x,t?TOP:BOT,t?320:-320,CW/2-3)}" fill="${hl.has(p)?K.hit:t?(p%2?K.up:K.up2):p%2?K.dn:K.dn2}"/><text x="${x}" y="${t?28:891}" text-anchor="middle" font-size="25" fill="${K.num}">${p}</text>`;}
  h+=`<rect x="${TR+10}" y="${TOP}" width="${1000-TR-22}" height="380" rx="8" fill="${K.field}"/><rect x="${TR+10}" y="${BOT-380}" width="${1000-TR-22}" height="380" rx="8" fill="${o.dest&&o.dest.has(0)?K.hit:K.field}"/>`;
  const tx=TR+10+(1000-TR-22)/2;for(let i=0;i<op[0];i++)h+=`<rect x="${tx-28}" y="${TOP+6+i*24}" width="56" height="20" rx="4" fill="${K.op}"/>`;for(let i=0;i<me[0];i++)h+=`<rect x="${tx-28}" y="${BOT-26-i*24}" width="56" height="20" rx="4" fill="${K.mine}" stroke="${K.mineS}" stroke-width="2"/>`;
  for(let k=0;k<2;k++){const a=k?op:me;for(let q=1;q<=24;q++){const n=a[q];if(!n)continue;const p=k?E.OP(q):q,x=colX(p);
    for(let i=0;i<n;i++)h+=ck(x,cy(p,i,n),!k,!k&&i===n-1&&o.sel===q?`style="stroke:${K.act};stroke-width:10"`:!k&&i===n-1&&o.can&&o.can.has(q)?`style="stroke:${K.act};stroke-width:4"`:'');
    if(n>5)h+=`<text x="${x}" y="${cy(p,n-1,n)+10}" text-anchor="middle" font-size="30" font-weight="700" fill="${k?K.onOp:K.onMine}">${n}</text>`;}}
  if(o.dest)for(const p of o.dest.keys())if(p>0){const n=me[p],y=p>12?Math.min(cy(p,n,n+1),TOP+350):Math.max(cy(p,n,n+1),BOT-350);h+=`<circle cx="${colX(p)}" cy="${y}" r="15" fill="${K.act}"/>`;}
  if(o.arrows){const cnt={};for(const m of o.arrows){const f=m.p,t=m.p-m.d,mine=m.mine!==false,F=mine?f:E.OP(f),x1=colX(F),k=f+'-'+t;cnt[k]=(cnt[k]||0)+1;const y1=F>12?TOP+120:BOT-120;let x2,y2;
      if(t>0){const T=mine?t:E.OP(t);x2=colX(T);y2=T>12?TOP+170:BOT-170;}else{x2=tx;y2=mine?BOT-190:TOP+190;}
      const c=o.color||K.act,dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L;
      if(cnt[k]===1)h+=`<path d="M${x1} ${y1}L${x2-ux*30} ${y2-uy*30}" stroke="${K.halo}" stroke-width="13" stroke-linecap="round"/><path d="M${x1} ${y1}L${x2-ux*30} ${y2-uy*30}" stroke="${c}" stroke-width="7" stroke-linecap="round"/><path d="M${x2} ${y2}L${x2-ux*42-uy*25} ${y2-uy*42+ux*25}L${x2-ux*42+uy*25} ${y2-uy*42-ux*25}Z" fill="${c}" stroke="${K.halo}" stroke-width="4"/>`;
      else h+=`<circle cx="${x1}" cy="${y1}" r="23" fill="${c}" stroke="${K.halo}" stroke-width="4"/><text x="${x1}" y="${y1+10}" text-anchor="middle" font-size="28" font-weight="700" fill="${K.onAct}">×${cnt[k]}</text>`;}}
  if(o.dice)h+=diceSvg(o.dice,o.left,o.mineDice);
  return h;}
function diceSvg(d,left,mine){const dbl=d[0]===d[1],list=dbl?[d[0],d[0],d[0],d[0]]:d,l=(left||list).slice();let h='';const sz=64,gap=12,w=list.length*sz+(list.length-1)*gap;
  const cx=mine?X0+9*CW+BAR:X0+3*CW;let x=cx-w/2;const P={1:[[1,1]],2:[[0,0],[2,2]],3:[[0,0],[1,1],[2,2]],4:[[0,0],[0,2],[2,0],[2,2]],5:[[0,0],[0,2],[1,1],[2,0],[2,2]],6:[[0,0],[0,1],[0,2],[2,0],[2,1],[2,2]]};
  for(const v of list){const i=l.indexOf(v),on=i>=0;if(on)l.splice(i,1);h+=`<g opacity="${on?1:.35}"><rect x="${x}" y="${450-sz/2}" width="${sz}" height="${sz}" rx="12" fill="${mine?K.mine:K.op}" stroke="${K.mineS}" stroke-width="2"/>`;for(const [a,b] of P[v])h+=`<circle cx="${x+15+a*17}" cy="${450-sz/2+15+b*17}" r="6.5" fill="${mine?K.onMine:K.onOp}"/>`;h+='</g>';x+=sz+gap;}return h;}
/* ---------- screens ---------- */
function top(t,on){back=on;return `<div class="top"><button data-a="back" aria-label="Назад">←</button><div class="t">${t}</div></div>`;}
const on=(sel,f)=>{const e=$(sel);if(e)e.onclick=f;};
app.addEventListener('click',e=>{if(e.target.closest('[data-a=back]')&&back){while(online.closeChat());back();}});
const wg=(v,i)=>`<i class="wg" style="--v:${Math.max(0,Math.min(1,v||0)).toFixed(3)};--c:var(--teal)"></i>`;
let opened=false;
function dayPuzzle(){const d=new Date(),n=Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/DAY),k=TH[n%TH.length],L=BANK[k];return unpack(L[Math.floor(n/TH.length)%L.length],k);}
/* move analysis in games against the bot: after every move, after the game, or off */
const AN=[['Після кожного ходу','Після твого ходу тренер одразу показує оцінку й кращий варіант.'],['Після партії','Під час гри жодних оцінок. Повний розбір буде, коли партія закінчиться.'],['Вимкнено','Просто гра. Наприкінці розбір можна відкрити кнопкою, якщо захочеш.']],an=()=>AN[cfg.an]?cfg.an:0;
function setAn(i){cfg.an=i;save('cfg',cfg);if(S&&S.mode==='game'&&i){S.win=null;const m=$('#mi');if(m&&S.phase!=='show')m.textContent=m.textContent.replace(/^Шанс[^,]*, до/,'До');}}
function askAn(){if($('#anq'))return;const d=document.createElement('div');d.id='anq';d.setAttribute('role','dialog');d.setAttribute('aria-label','Аналіз ходів');
  d.innerHTML=`<div><h2 style="margin-top:0">Аналіз ходів</h2>${AN.map((x,i)=>`<button class="row" data-an="${i}" aria-pressed="${i===an()}"><span><b>${x[0]}</b><br><span class="sm">${x[1]}</span></span></button>`).join('')}</div>`;
  d.onclick=e=>{const b=e.target.closest('[data-an]');if(b)setAn(+b.dataset.an);if(b||e.target===d)d.remove();};d.onkeydown=e=>{if(e.key==='Escape')d.remove();};document.body.appendChild(d);d.querySelector('[aria-pressed=true]').focus();}
function anBtn(){const t=$('.game .top');if(!t)return;const b=document.createElement('button');b.id='anb';b.textContent='Аналіз';b.onclick=askAn;t.appendChild(b);}
function home(){run++;S=null;back=null;const g=load('game',null),q=g||dayPuzzle(),P=planNow(),rd=load('read',[]).length,first=!opened;opened=true;
  const pv=(Math.min(plan.rep,P.need)+Math.min(plan.pz,5)+Math.min(plan.g,1))/(P.need+6);
  app.innerHTML=`<div class="scroll home">${NY.header()}<div class="menu"><h1>Довгі нарди</h1>${NY.count()}
  <button class="hero ${first?'intro':''}" id="${g?'res':'day'}"><svg viewBox="0 0 1000 900" aria-hidden="true">${boardSvg(q.me,q.op,{dice:q.dice,mineDice:true})}</svg><span>${g?`Твій хід, випало ${q.dice.join('-')}`:done.has(q.id)?'Задача дня вже розв’язана':`Задача дня: випало ${q.dice.join('-')}`}<em>${g?'Продовжити партію':done.has(q.id)?'Ще раз':'Знайти хід'}</em></span></button>
  <button class="p" id="new"><b>Нова партія</b><span>Суперник: ${LV[cfg.level].n}</span></button></div><div class="menu">
  ${online.has?`<button id="onl"><b>Грати онлайн</b><span>${online.homeText().replace(/[<>&]/g,'')}</span></button>`:''}
  <button class="w" id="dy"><b>План на сьогодні</b><span>${planText()}</span>${wg(pv,0)}</button>
  <button class="w" id="pz"><b>Тренування</b><span>Розв’язано ${done.size} з ${BN} задач</span>${wg(done.size/BN,1)}</button>
  <button class="w" id="er"><b>Мої помилки</b><span>${errs.length?`На сьогодні ${dueErrs().length}, усього ${errs.length}`:'Поки порожньо'}</span>${wg(errs.length?1-dueErrs().length/errs.length:0,0)}</button>
  <button class="w" id="le"><b>Правила й статті</b><span>Прочитано ${rd} з ${ARTICLES.length}</span>${wg(rd/ARTICLES.length,1)}</button>
  <button class="w" id="st"><b>Мій прогрес</b><span>${stat.moves?`Точних ходів: ${acc(stat.g)}%`:'З’явиться після першої партії'}</span>${wg(acc(stat.g)/100,0)}</button>
  <h2>Аналіз ходів у грі з ботом</h2><div class="seg">${AN.map((x,i)=>`<button data-an="${i}" aria-pressed="${i===an()}">${x[0]}</button>`).join('')}</div><p class="dim sm" style="margin-top:10px">${AN[an()][1]}</p>
  <h2>Рівень суперника</h2><div class="seg">${LV.map((l,i)=>`<button data-l="${i}" aria-pressed="${i===cfg.level}">${l.n}</button>`).join('')}</div>
  <p class="dim sm" style="margin-top:10px">${LV[cfg.level].max?'Бот прораховує всі кидки: твою відповідь і свій наступний хід, а знімання шашок грає за точною таблицею. Кубики чесні, тож виграти можна, але дуже важко. Над ходом може думати кілька секунд.':'Аналіз однаковий на всіх рівнях, рівень змінює лише гру суперника.'}</p>
  <h2>Оформлення</h2><div class="seg"><button data-ny="1" aria-pressed="${NY.on()}">Новорічне</button><button data-ny="0" aria-pressed="${!NY.on()}">Звичайне</button></div></div></div>`;NY.home();
  on('#day',()=>{const z=dayPuzzle();z.kind='mix';position(z,'Задача дня','puzzle',home);});
  app.querySelectorAll('[data-l],[data-an],[data-ny]').forEach(b=>b.onclick=()=>{if(b.dataset.ny){NY.choose(b.dataset.ny==='1');K=NY.apply();}else if(b.dataset.an)setAn(+b.dataset.an);else cfg.level=+b.dataset.l;save('cfg',cfg);const y=$('.scroll').scrollTop;home();$('.scroll').scrollTop=y;});
  on('#res',()=>resume(g));on('#new',()=>{if(g&&!$('#new').dataset.ok){$('#new').dataset.ok=1;$('#new').querySelector('span').textContent='Поточна партія з тренером зникне. Натисни ще раз, щоб почати';return;}newGame();});
  on('#onl',()=>online.lobby());on('#dy',dayPlan);on('#pz',training);on('#er',()=>errs.length?review():errEmpty());on('#le',library);on('#st',progress);}
function errEmpty(){app.innerHTML=top('Мої помилки',home)+'<div class="scroll"><p>Тут з’являться позиції з партій, у яких був значно кращий хід. Їх можна буде переграти, доки не знайдеш правильний хід.</p><button class="p" id="go">Почати партію</button></div>';on('#go',newGame);}
function lessons(){app.innerHTML=top('Правила гри',library)+`<div class="scroll">${LESSONS.map((l,i)=>{let s='';if(l.me){const f=o=>{const a=Array(25).fill(0);for(const k in o)a[k]=o[k];a[0]=15-a.reduce((x,y)=>x+y,0);return a;};s=`<svg viewBox="0 0 1000 900">${boardSvg(f(l.me),f(l.op),{hl:l.hl})}</svg>`;}
  return `<div class="les"><h2 style="margin-top:0">${i+1}. ${l.t}</h2>${s}${l.x.map(p=>`<p>${p}</p>`).join('')}</div>`;}).join('')}<button class="p" id="go" style="width:100%">До тренувань</button></div>`;on('#go',training);}
const GN={best:'Найкращі',ok:'Добрі',inacc:'Неточності',err:'Помилки',blun:'Грубі помилки'};
const acc=g=>{const t=Object.keys(GN).reduce((s,k)=>s+(g[k]||0),0);return t?Math.round(100*((g.best||0)+(g.ok||0))/t):0;};
const weak=th=>Object.keys(th).sort((a,b)=>th[b]-th[a]);
const LEVELS=[[.012,'Майстер'],[.025,'Сильний гравець'],[.065,'Аматор'],[.12,'Новачок'],[9,'Початківець']],f3=x=>x.toFixed(3).replace('.',',');
function level(){let n=0,l=0;for(let i=stat.hist.length-1;i>=0&&n<150;i--){n+=stat.hist[i].n;l+=stat.hist[i].l;}return n<30?null:{v:l/n,name:LEVELS.find(x=>l/n<x[0])[1]};}
function progress(){const w=weak(stat.th),L=level(),H=stat.hist.slice(-30).map(h=>h.l/Math.max(1,h.n)),mx=Math.max(.12,...H),y=v=>(15+130*v/mx).toFixed(1);
  const g=H.length>1?`<h2>Втрата за хід по партіях</h2><p class="dim sm">Що вища лінія, то точніша гра.</p><svg viewBox="0 0 600 170" style="width:100%;display:block" role="img" aria-label="Графік середньої втрати за хід">${[[.005,'Майстер'],[.038,'Аматор'],[.1,'Новачок']].map(([v,t])=>`<path d="M10 ${y(v)}H590" stroke="${K.grid}" stroke-width="2" stroke-dasharray="6 6"/><text x="590" y="${+y(v)+18}" text-anchor="end" font-size="16" fill="${K.txt}">${t}</text>`).join('')}<path d="${H.map((v,i)=>`${i?'L':'M'}${(10+470*i/(H.length-1)).toFixed(1)} ${y(v)}`).join('')}" fill="none" stroke="${K.line}" stroke-width="3.5" stroke-linejoin="round"/></svg>`:'';
  app.innerHTML=top('Мій прогрес',home)+`<div class="scroll">${L?`<h1>${L.name}</h1><p>Середня втрата за хід: <b>${f3(L.v)}</b>. Для порівняння: бот «Новачок» втрачає 0,100, «Аматор» 0,038, «Майстер» 0,005.</p>`:'<p>Рівень з’явиться, коли ти закінчиш партію, а розібраних ходів набереться хоча б 30.</p>'}${g}
  ${w.length?`<h2>Над чим працювати</h2>${w.slice(0,3).map(k=>`<button class="row" data-th="${k}"><span><b>${C.THEMES[k]}</b><br><span class="dim sm">Помилок: ${stat.th[k]}</span></span><span>Тренувати</span></button>`).join('')}`:''}
  <h2>Цифри</h2><table><tr><td>Партій зіграно</td><td>${stat.games}</td></tr><tr><td>Перемог</td><td>${stat.wins}${stat.mars?` (марсів: ${stat.mars})`:''}</td></tr><tr><td>Точних ходів</td><td>${acc(stat.g)}%</td></tr>${Object.keys(GN).map(k=>`<tr><td>${GN[k]}</td><td>${stat.g[k]||0}</td></tr>`).join('')}<tr><td>Задач розв’язано</td><td>${stat.pzok} з ${stat.pz}</td></tr></table></div>`;
  app.querySelectorAll('[data-th]').forEach(b=>b.onclick=()=>theme(b.dataset.th));}
/* ---------- daily plan ---------- */
function planText(){const p=planNow();return p.ok?`Виконано! Днів поспіль: ${plan.str}`:`${p.need?`Повторення ${Math.min(plan.rep,p.need)}/${p.need}, `:''}${p.need?'з':'З'}адачі ${Math.min(plan.pz,5)}/5, партія ${Math.min(plan.g,1)}/1`;}
function dayPlan(){run++;S=null;const p=planNow(),row=(id,t,d,a,b,off)=>`<button class="row" id="${id}" ${off?'disabled':''}><span><b>${t}</b><br><span class="dim sm">${d}</span></span><span class="${a>=b?'good':''}">${a>=b?'Готово':`${a} з ${b}`}</span></button>`;
  app.innerHTML=top('План на сьогодні',home)+`<div class="scroll"><p>Приблизно пів години. Краще потроху щодня, ніж багато раз на тиждень.</p>${row('p1','Повторити помилки',p.need?'Позиції, які час пригадати':'Сьогодні повторювати нічого',Math.min(plan.rep,p.need),p.need,!dueErrs().length)}${row('p2','П’ять задач','Найчастіше на твої слабкі теми',Math.min(plan.pz,5),5)}${row('p3','Одна партія з тренером','Думай над кожним ходом і дочитуй розбір',Math.min(plan.g,1),1)}<p class="${p.ok?'good':'dim'}">${p.ok?`План виконано. Днів поспіль: ${plan.str}.`:plan.str?`Днів поспіль: ${plan.str}. Не перервай серію!`:'Виконай усе, щоб почати серію.'}</p></div>`;
  on('#p1',()=>review());on('#p2',()=>puzzle('mix'));on('#p3',()=>{const g=load('game',null);g?resume(g):newGame();});}
/* ---------- training by theme ---------- */
const TH=Object.keys(BANK),BN=TH.reduce((n,k)=>n+BANK[k].length,0),LV3=['','легка','середня','складна'];
const unpack=(x,th)=>({me:[...x.slice(0,25)].map(c=>parseInt(c,16)),op:[...x.slice(25,50)].map(c=>parseInt(c,16)),dice:[+x[50],+x[51]],lv:+x[52],th,id:x});
const cntDone=k=>BANK[k].filter(x=>done.has(x)).length;
function training(){run++;S=null;const w=weak(stat.th)[0];app.innerHTML=top('Тренування',home)+`<div class="scroll menu"><button class="p" id="mx"><b>Змішані задачі</b><span>Тренер спитає ще й про причину ходу</span></button>
  <h2>За темою</h2>${TH.map((k,i)=>`<button class="w" data-th="${k}"><b>${C.THEMES[k]}</b><span>${cntDone(k)} з ${BANK[k].length}${k===w?', найслабша тема':''}</span>${wg(cntDone(k)/BANK[k].length,i)}</button>`).join('')}
  <h2>Рахунок</h2><button id="d1"><b>Хто попереду?</b><span>Порахуй гонку на око</span></button><button id="d2"><b>Закриті числа</b><span>Які числа не випустять шашку з голови</span></button>
  <h2>Без кінця</h2><button id="en"><b>Випадкові позиції</b><span>Гра щоразу створює нову</span></button></div>`;
  app.querySelectorAll('[data-th]').forEach(b=>b.onclick=()=>theme(b.dataset.th));on('#mx',()=>puzzle('mix'));on('#d1',()=>drill('race'));on('#d2',()=>drill('block'));on('#en',()=>puzzle());}
function theme(k){run++;S=null;const A=ARTICLES.filter(a=>a.th===k);app.innerHTML=top(C.THEMES[k],training)+`<div class="scroll menu"><p>${C.ADVICE[k]}</p><p class="dim">Розв’язано ${cntDone(k)} з ${BANK[k].length}. Задачі йдуть від легших до складніших.</p><button class="p" id="go"><b>Тренувати</b><span>Наступна задача на цю тему</span></button>${A.map(a=>`<button data-ar="${a.id}"><b>${a.t}</b><span>Стаття, ${a.m} хв</span></button>`).join('')}</div>`;
  on('#go',()=>puzzle(k));app.querySelectorAll('[data-ar]').forEach(b=>b.onclick=()=>article(b.dataset.ar,()=>theme(k)));}
function pick(k){if(k==='mix'){const W=TH.map(t=>1+Math.min(3,(stat.th[t]||0)/3));let x=Math.random()*W.reduce((a,b)=>a+b,0);k=TH[TH.length-1];for(let i=0;i<TH.length;i++){x-=W[i];if(x<=0){k=TH[i];break;}}}
  const last=S&&S.q&&S.q.id;let L=BANK[k].filter(x=>!done.has(x)&&x!==last);if(!L.length)L=BANK[k].filter(x=>x!==last);const lo=Math.min(...L.map(x=>+x[52]));L=L.filter(x=>+x[52]===lo);return unpack(L[Math.floor(Math.random()*L.length)],k);}
/* ---------- articles ---------- */
function library(){run++;S=null;const rd=new Set(load('read',[]));app.innerHTML=top('Правила й статті',home)+`<div class="scroll menu"><button id="ru"><b>Правила гри</b><span>Почни звідси, якщо граєш уперше</span></button><h2>Статті</h2>${ARTICLES.map(a=>`<button data-ar="${a.id}"><b>${a.t}</b><span>${a.m} хв${rd.has(a.id)?', прочитано':''}</span></button>`).join('')}</div>`;
  on('#ru',lessons);app.querySelectorAll('[data-ar]').forEach(b=>b.onclick=()=>article(b.dataset.ar,library));}
async function article(id,ret){run++;const my=run;S=null;const a=ARTICLES.find(x=>x.id===id),rd=new Set(load('read',[]));rd.add(id);save('read',[...rd]);
  app.innerHTML=top('Стаття',ret)+`<div class="scroll art"><h1>${a.t}</h1>${a.b.map((b,i)=>typeof b==='string'?b:b.tab?`<table class="d">${b.tab.map((r,j)=>`<tr>${r.map(c=>j?`<td>${c}</td>`:`<th>${c}</th>`).join('')}</tr>`).join('')}</table>`:`<div class="exa" id="ex${i}"></div>`).join('')}${a.th?`<button class="p" id="go" style="width:100%;margin-top:8px">Тренувати: ${C.THEMES[a.th]}</button>`:'<button class="p" id="go" style="width:100%;margin-top:8px">До тренувань</button>'}</div>`;
  on('#go',()=>a.th?puzzle(a.th):training());const ex=a.b.map((b,i)=>[b,i]).filter(([b])=>b.ex).map(([b,i])=>{const L=BANK[b.ex[0]],q=unpack(L[Math.min(b.ex[1],L.length-1)],b.ex[0]);$('#ex'+i).innerHTML=`<svg viewBox="0 0 1000 900">${boardSvg(q.me,q.op,{dice:q.dice,mineDice:true})}</svg><p class="dim">Приклад. Випало ${q.dice.join('-')}. Подумай, як би ти зіграв, поки тренер рахує…</p>`;return[q,i];});
  for(const [q,i] of ex){await wait(60);if(my!==run)return;const M=E.rank(q.me,q.op,...q.dice,{deep:true,width:5}).moves,b=M[0],n=M[1],w=C.compare(b.a,n.a,q.op,b.o,n.o),e=$('#ex'+i);
    e.innerHTML=`<svg viewBox="0 0 1000 900">${boardSvg(q.me,q.op,{dice:q.dice,mineDice:true})}</svg><p><b>Приклад.</b> Твій хід, випало ${q.dice.join('-')}. Як би ти зіграв?</p><button style="width:100%">Показати відповідь</button>`;
    e.querySelector('button').onclick=()=>{e.innerHTML=`<svg viewBox="0 0 1000 900">${boardSvg(q.me,q.op,{dice:q.dice,mineDice:true,arrows:b.path})}</svg><p><b>${C.notation(b.path,true)}.</b> Шанс виграти ${C.pc(b.o[0])}, марсом ${C.pc(b.o[1])}. Наступний за силою хід ${C.notation(n.path,true)}: ${C.pc(n.o[0])} і ${C.pc(n.o[1])}.</p><ul>${w.slice(0,3).map(x=>`<li>${x.t}</li>`).join('')}</ul>`;};}}
/* ---------- counting drills ---------- */
function drill(kind,ok,n){run++;S=null;ok=ok||0;n=n||0;let q;do{const k=TH[Math.floor(Math.random()*TH.length)];q=unpack(BANK[k][Math.floor(Math.random()*BANK[k].length)],k);}while(kind==='block'&&(!q.me[24]||![1,2,3,4,5,6].some(d=>q.op[E.OP(24-d)])));
  const pip=a=>a.reduce((t,c,i)=>t+c*i,0),x=pip(q.me),y=pip(q.op),df=y-x,score=n?`<p class="dim sm">Правильно ${ok} з ${n}</p>`:'';
  const say2=d=>d===0?'Порівну':d>0?`Ти попереду на ${d}`:`Суперник попереду на ${-d}`,next=r=>{const e=$('#dn');e.innerHTML=`<button class="p" style="width:100%;margin-top:8px">Далі</button>`;e.firstChild.onclick=()=>drill(kind,ok+(r?1:0),n+1);};
  app.innerHTML=top(kind==='race'?'Хто попереду?':'Закриті числа',training)+`<div class="scroll"><svg viewBox="0 0 1000 900" style="width:100%;display:block">${boardSvg(q.me,q.op,{})}</svg>${score}<p style="margin-top:10px"><b>${kind==='race'?'Порахуй очки до фінішу. Хто попереду?':'Які числа НЕ випускають твою шашку з голови (пункт 24)?'}</b></p><div class="seg" id="op"></div><div id="an" aria-live="polite" style="margin-top:12px"></div><div id="dn"></div></div>`;
  const op=$('#op'),an=$('#an');
  if(kind==='race'){const V=new Set([df]);for(const c of [-df,df+11,df-12,df+23,df-25])if(V.size<4)V.add(c);const L=[...V].sort((a,b)=>b-a);op.innerHTML=L.map(v=>`<button data-v="${v}">${say2(v)}</button>`).join('');
    op.querySelectorAll('button').forEach(b=>b.onclick=()=>{const r=+b.dataset.v===df,Q=(a,lo,hi)=>{let t=0;for(let i=lo;i<=hi;i++)t+=a[i]*i;return t;};op.querySelectorAll('button').forEach(z=>{z.disabled=true;});an.innerHTML=`<p class="${r?'good':'bad'}"><b>${r?'Правильно!':'Ні.'} ${say2(df)}.</b></p><table class="d"><tr><th>Чверть шляху</th><th>Ти</th><th>Суперник</th></tr>${[[19,24],[13,18],[7,12],[1,6]].map(([a,b])=>`<tr><td>${b}–${a}</td><td>${Q(q.me,a,b)}</td><td>${Q(q.op,a,b)}</td></tr>`).join('')}<tr><td>Разом</td><td>${x}</td><td>${y}</td></tr></table><p class="dim sm">Чверті суперника відраховано від його голови.</p>`;next(r);});}
  else{const shut=[1,2,3,4,5,6].filter(d=>q.op[E.OP(24-d)]),sel=new Set();op.style.gridTemplateColumns='repeat(6,1fr)';op.innerHTML=[1,2,3,4,5,6].map(d=>`<button data-v="${d}" aria-pressed="false" style="padding:8px 0">${d}</button>`).join('');
    op.querySelectorAll('button').forEach(b=>b.onclick=()=>{const v=+b.dataset.v;sel.has(v)?sel.delete(v):sel.add(v);b.setAttribute('aria-pressed',sel.has(v));});
    const e=$('#dn');e.innerHTML='<button class="p" style="width:100%">Перевірити</button>';e.firstChild.onclick=()=>{const r=shut.length===sel.size&&shut.every(d=>sel.has(d)),k=36-shut.length*shut.length;op.querySelectorAll('button').forEach(z=>{z.disabled=true;});an.innerHTML=`<p class="${r?'good':'bad'}"><b>${r?'Правильно!':'Ні.'} Закрито: ${shut.join(', ')}.</b></p><p>Це пункти ${shut.map(d=>24-d).join(', ')}. Хоча б одне відкрите число випадає в ${k} кидках із 36 (${Math.round(100*k/36)}%): 36 − ${shut.length}×${shut.length}.</p>`;next(r);};}}
/* ---------- game shell ---------- */
function shell(title){app.classList.add('wide');app.innerHTML=`<div class="game">${top(title,home)}<div class="who"><span><i class="dot o"></i><b id="on">Тренер</b></span><span id="oi"></span></div><div class="bw"><svg id="bd" viewBox="0 0 1000 900"></svg></div><div class="who"><span><i class="dot"></i><b>Ти</b></span><span id="mi"></span></div><div class="coach" id="co" aria-live="polite"></div><div class="act" id="ac"></div></div>`;
  $('#bd').addEventListener('click',tap);}
function draw(o){const s=S;$('#bd').innerHTML=boardSvg(s.me,s.op,Object.assign({dice:s.dice,left:s.left,mineDice:s.turn==='me'},o));
  const pip=a=>a.reduce((t,n,i)=>t+n*i,0);$('#oi').textContent=`До фінішу ${pip(s.op)}`;$('#mi').textContent=(s.win!=null?`Шанс виграти ${C.pc(s.win)}, `:'')+`${s.win!=null?'до':'До'} фінішу ${pip(s.me)}`;}
function say(h){const c=$('#co');c.innerHTML=h;c.scrollTop=0;}
function acts(l){const a=$('#ac');a.innerHTML='';for(const [t,f,p,dis] of l){const b=document.createElement('button');b.textContent=t;if(p)b.className='p';b.disabled=!!dis;b.onclick=f;a.appendChild(b);}}
async function animate(path,mine,id){const side=mine?'me':'op',quick=matchMedia('(prefers-reduced-motion:reduce)').matches;
  for(const m of path){if(id!==run)return false;const a=S[side],p=mine?m.p:E.OP(m.p),t=m.p-m.d,x1=colX(p),y1=cy(p,a[m.p]-1,a[m.p]);const nx=E.apply(a,m.p,m.d);let x2,y2;
    if(t>0){const T=mine?t:E.OP(t);x2=colX(T);y2=cy(T,nx[t]-1,nx[t]);}else{x2=TR+50;y2=mine?BOT-100:TOP+100;}
    const tmp=a.slice();tmp[m.p]--;S[side]=tmp;const i=S.left.indexOf(m.d);if(i>=0)S.left.splice(i,1);draw();
    const g=document.createElementNS('http://www.w3.org/2000/svg','g');g.innerHTML=ck(0,0,mine);$('#bd').appendChild(g);
    const D=quick?1:330;await new Promise(r=>{let t0=0;const f=ts=>{if(id!==run)return r();if(!t0)t0=ts;let k=Math.min(1,(ts-t0)/D);const e=k<.5?2*k*k:1-Math.pow(2-2*k,2)/2;g.setAttribute('transform',`translate(${x1+(x2-x1)*e} ${y1+(y2-y1)*e})`);k<1?requestAnimationFrame(f):r();};requestAnimationFrame(f);});
    if(id!==run)return false;S[side]=nx;draw();await wait(quick?250:70);}
  return id===run;}
/* ---------- my turn ---------- */
function beginMine(){const s=S;s.turn='me';s.base=s.me.slice();s.left=s.dice[0]===s.dice[1]?Array(4).fill(s.dice[0]):s.dice.slice();s.total=s.left.length;
  s.g=E.gen(s.me,s.op,...s.dice);s.fin=E.finalsOf(s.g,s.total);s.hist=[];s.sel=null;s.hint=0;s.R=null;s.phase='move';s.arrows=null;
  if(s.mode==='game')persist();refresh();}
function persist(){save('game',{me:S.base||S.me,op:S.op,dice:S.dice,log:S.log,level:S.level,win:S.win,retry:S.retry,curve:S.curve,raw:S.raw});}
function refresh(){const s=S;s.st=s.g.n?E.steps(s.me,s.op,s.left,s.base[24],s.g.lim,s.fin):[];const done=!s.st.length;
  const can=new Set(s.st.map(x=>x.p));if(s.sel&&!can.has(s.sel))s.sel=null;
  s.dest=s.sel?dests(s.sel):null;draw({can,sel:s.sel,dest:s.dest,arrows:s.arrows});
  const only=s.g.list.length===1&&s.g.n>0;
  if(!s.g.n){say(`<p>Випало ${s.dice.join('-')}, але ходу немає. Усі потрібні пункти закриті.</p>`);return acts([['Далі',()=>finishMine(),1]]);}
  if(!s.hist.length&&!s.hint)say((s.intro||'')+(only?`<p>Випало ${s.dice.join('-')}. Тут лише один можливий хід.</p>`:`<p>Випало ${s.dice.join('-')}. Обери шашку із зеленим обідком, потім зелену крапку.</p>`));
  if(done)acts([['Скасувати',undo],['Готово',()=>finishMine(),1]]);
  else if(only&&!s.hist.length)acts([['Зіграти',async()=>{const id=run;s.phase='anim';acts([]);if(await animate(E.path(s.g.list[0]),true,id))finishMine();},1]]);
  else if(s.mode==='net')acts([['Скасувати',undo,0,!s.hist.length]]);
  else acts([['Скасувати',undo,0,!s.hist.length],['Підказка',hint,0,s.hist.length>0]]);}
function dests(p){const m=new Map();const go=(q,a,left,ch)=>{for(const x of E.steps(a,S.op,left,S.base[24],S.g.lim,S.fin))if(x.p===q){const t=Math.max(0,q-x.d),c=ch.concat([{p:q,d:x.d}]);const o=m.get(t);if(!o||c.length<o.length||(c.length===o.length&&t===0&&x.d<o[0].d))m.set(t,c);const l=left.slice();l.splice(l.indexOf(x.d),1);if(t&&l.length)go(t,x.a,l,c);}};go(p,S.me,S.left,[]);return m;}
function tap(e){const s=S;if(!s||s.phase!=='move'||!s.g.n)return;const r=$('#bd').getBoundingClientRect(),k=Math.min(r.width/1000,r.height/900),x=(e.clientX-r.left-(r.width-1000*k)/2)/k,y=(e.clientY-r.top-(r.height-900*k)/2)/k;
  const has=new Set(s.st.map(q=>q.p));let p;
  if(x>TR+4)p=0;else{const near=(set)=>{let b=null,bd=CW*.95;for(const q of set)if(q>0&&(q>12)===(y<450)){const d=Math.abs(colX(q)-x);if(d<bd){bd=d;b=q;}}return b;};
    const cand=new Set(has);if(s.dest)for(const q of s.dest.keys())cand.add(q);p=near(cand);}
  if(p===null){s.sel=null;return refresh();}
  if(s.dest&&s.dest.has(p)){const ch=s.dest.get(p);s.hist.push({me:s.me.slice(),left:s.left.slice()});for(const c of ch){s.me=E.apply(s.me,c.p,c.d);s.left.splice(s.left.indexOf(c.d),1);}s.sel=null;s.arrows=null;return refresh();}
  s.sel=has.has(p)&&p!==s.sel?p:null;refresh();}
function undo(){const h=S.hist.pop();if(h){S.me=h.me;S.left=h.left;S.sel=null;refresh();}}
const full=()=>S.R||(S.R=E.rank(S.base,S.op,...S.dice,{deep:true,width:5}));
async function hint(){const s=S,id=run;s.hint++;s.phase='think';acts([]);say('<p class="dim">Рахую варіанти…</p>');await wait(40);if(id!==run)return;
  const M=full().moves,b=M[0],o=M[Math.min(M.length-1,Math.max(1,M.length>>1))],w=C.compare(b.a,o.a,s.op,b.o,o.o);s.phase='move';
  if(s.hint===1&&w.length)say(`<p><b>Подумай про: ${C.THEMES[w[0].th].toLowerCase()}.</b> ${C.ADVICE[w[0].th]}</p><p class="dim sm">Натисни «Підказка» ще раз, щоб побачити сам хід.</p>`);
  else{s.arrows=b.path;say(`<p><b>Я б зіграв ${C.notation(b.path,true)}.</b></p>${w.length?`<p class="dim sm">Порівняно із середнім за силою ходом:</p><ul>${w.slice(0,2).map(x=>`<li>${x.t}</li>`).join('')}</ul>`:''}`);s.hint=2;}
  refresh();}
async function finishMine(){const s=S,id=run;if(s.mode==='net')return online.commit();s.phase='think';s.sel=null;s.dest=null;s.arrows=null;const played=s.me.slice();draw();acts([]);
  if(s.g.list.length<2){const v=E.after(s.me,s.op)[0];s.win=an()?null:v;if(s.mode!=='game')return;s.curve.push(v);return nextTurn();}
  if(s.mode==='game'&&an()){if(!s.retry)(s.raw=s.raw||[]).push({me:s.base,op:s.op.slice(),dice:s.dice,pl:played});s.retry=false;s.intro='';s.win=null;s.curve.push(E.after(played,s.op)[0]);return nextTurn();}
  say('<p class="dim">Аналізую хід…</p>');await wait(40);if(id!==run)return;
  const RR=E.rank(s.base,s.op,...s.dice,{deep:true,width:5,must:played}).moves,k=E.key(played),best=RR[0],mine=RR.find(m=>E.key(m.a)===k);
  // moves that share the top score are equally good
  const loss=Math.max(0,best.e-mine.e),g=C.grade(loss),rank=RR.indexOf(mine)+1;s.win=mine.o[0];
  const why=mine===best?[]:C.compare(best.a,mine.a,s.op,best.o,mine.o),plus=mine===best?C.compare(mine.a,RR[1].a,s.op,mine.o,RR[1].o):C.compare(mine.a,best.a,s.op,mine.o,best.o);
  const th=why.length?why[0].th:null,isBad=loss>=.05;
  if(!s.retry&&s.mode==='game'){stat.moves++;stat.loss+=loss;stat.g[g.id]=(stat.g[g.id]||0)+1;if(isBad&&th)stat.th[th]=(stat.th[th]||0)+1;save('stat',stat);
    s.log.push({me:s.base,op:s.op.slice(),dice:s.dice,loss,g:g.id,th,mv:C.notation(mine.path,true)});
    if(loss>=.1)addErr({me:s.base,op:s.op.slice(),dice:s.dice},loss,th);}
  s.phase='show';
  let ask='';
  if(s.mode==='puzzle'&&s.q.ask&&s.first){const T=[s.q.th],R=TH.filter(t=>t!==s.q.th).sort(()=>Math.random()-.5).slice(0,2);T.push(...R);T.sort(()=>Math.random()-.5);
    say(`<p><b>Перш ніж побачити розбір: що в цій позиції головне?</b></p>${T.map(t=>`<button data-w="${t}" style="display:block;width:100%;margin-bottom:8px;text-align:left">${C.THEMES[t]}</button>`).join('')}`);
    const a=await new Promise(res=>document.querySelectorAll('#co [data-w]').forEach(b=>b.onclick=()=>res(b.dataset.w)));if(id!==run)return;
    ask=`<p class="${a===s.q.th?'good':'warn'}">${a===s.q.th?'Причину визначено правильно':'Головна причина тут інша'}: ${C.THEMES[s.q.th].toLowerCase()}.</p>`;}
  let h=`<div class="g ${g.cls}">${g.name}</div>${ask}`;
  if(mine===best){h+=`<p>${plus.length?plus[0].t:`${C.notation(mine.path,true)}: перший із ${RR.length} можливих ходів.`}</p>`;}
  else{h+=`<p>Краще ${C.notation(best.path,true)}. Шанс виграти: ${C.pc(best.o[0])}, після твого ходу ${C.pc(mine.o[0])}.</p>`;
    if(why.length)h+=`<ul>${why.slice(0,3).map(x=>`<li>${x.t}</li>`).join('')}</ul>`;else h+='<p>За основними ознаками позиції схожі. Перевагу видно лише в розрахунку наступних кидків.</p>';
    if(isBad&&plus.length&&plus[0].w>.5)h+=`<p class="dim sm">Твій хід теж має плюс, але його замало: ${plus[0].t.charAt(0).toLowerCase()+plus[0].t.slice(1)}</p>`;
    if(rank>1)h+=`<p class="dim sm">Твій хід ${rank}-й із ${RR.length} можливих.</p>`;}
  say(h);draw();
  const show=()=>{s.me=s.base.slice();draw({arrows:best.path});const b=$('#ac').firstChild;b.textContent='Мій хід';b.onclick=()=>{s.me=played.slice();draw();b.textContent='Кращий хід';b.onclick=show;};};
  const again=()=>{s.me=s.base.slice();s.retry=true;s.intro='<p class="dim">Спробуй інший хід.</p>';beginMine();};
  if(s.mode==='game'){const go=()=>{s.me=played.slice();s.retry=false;s.intro='';s.curve.push(s.win);nextTurn();};
    // keep a finished move if the app is closed on this screen
    if(mine===best){acts([['Далі',go,1]]);}else acts([['Кращий хід',show],['Переграти',again],['Далі',go,1]]);}
  else puzzleDone(loss,mine===best,show,again);}
/* ---------- game loop ---------- */
async function newGame(){run++;const id=run;if(LV[cfg.level].max)Master.prepare();save('game',null);S={mode:'game',me:start(),op:start(),log:[],curve:[],level:cfg.level,turn:'op',dice:null,left:null,intro:''};
  shell(`Партія, ${LV[cfg.level].n}`);anBtn();let a,b;do{a=die();b=die();}while(a===b);S.phase='wait';draw();say(`<p>Жереб: у тебе ${a}, у мене ${b}. ${a>b?'Починаєш ти.':'Починаю я.'}</p>`);acts([[a>b?'Кинути кубики':'Далі',()=>{if(id===run)a>b?rollMine():botTurn();},1]]);}
function resume(g){run++;S=Object.assign({mode:'game',intro:''},g);S.curve=S.curve||[];cfg.level=S.level;save('cfg',cfg);if(LV[S.level].max)Master.prepare();shell(`Партія, ${LV[S.level].n}`);anBtn();if(an())S.win=null;beginMine();}
function rollMine(){S.dice=[die(),die()];S.retry=false;beginMine();}
function nextTurn(){if(S.me[0]===15)return ended(true);botTurn();}
async function botTurn(){const s=S,id=run,L=LV[s.level];s.turn='op';s.phase='bot';s.arrows=null;s.dice=[die(),die()];s.left=s.dice[0]===s.dice[1]?Array(4).fill(s.dice[0]):s.dice.slice();
  draw();acts([]);say(`<p class="dim">Мій кидок: ${s.dice.join('-')}. Думаю…</p>`);await wait(500);if(id!==run)return;
  let r,m;if(L.max){r=m=await Master.best(s.op,s.me,...s.dice);if(id!==run)return;}else{r=E.rank(s.op,s.me,...s.dice,{deep:!!L.deep,width:4});m=r.moves[0];}
  if(L.noise){let bv=-9;for(const x of r.moves){const v=x.e+gauss()*L.noise;if(v>bv){bv=v;m=x;}}}
  if(!r.n){s.intro=`<p>У мене ${s.dice.join('-')}, і ходу немає.</p>`;say(s.intro);await wait(900);if(id!==run)return;}
  else{const was=E.traits(s.op,s.me);const mv=m.path;if(!await animate(mv,false,id))return;const now=E.traits(s.op,s.me);
    let c='';if(an());else if(now.prime>=4&&now.prime>was.prime)c=` Тепер перед твоїми шашками ${now.prime} моїх пунктів поспіль, стережися великих чисел.`;
    else if(now.oppLost-was.oppLost>.8)c=' Цим ходом я забираю в тебе частину чисел.';else if(now.off>was.off&&was.off===0)c=' Я почав знімати шашки, тож марсу мені вже не буде.';
    s.intro=`<p>Мій хід ${C.notation(mv,false)}.${c}</p>`;}
  s.win=an()?null:s.op[0]===15?0:E.net(s.me,s.op)[0];if(s.op[0]===15)return ended(false);await wait(250);if(id===run)rollMine();}
/* score one finished move of an online game, after the game */
function judge(m,s){const L=E.rank(m.me,m.op,...m.dice,{deep:true,width:4,must:m.pl}).moves,k=E.key(m.pl),x=L.find(q=>E.key(q.a)===k),b=L[0],loss=Math.max(0,b.e-x.e),w=x===b?[]:C.compare(b.a,x.a,m.op,b.o,x.o);s.curve.push(x.o[0]);
  if(loss>=.1)addErr(m,loss,w.length?w[0].th:null);
  return{me:m.me,op:m.op,dice:m.dice,loss,g:C.grade(loss).id,th:w.length?w[0].th:null,mv:C.notation(x.path,true)};}
/* moves kept without a grade are judged here, in one go */
async function judgeRaw(s,id,show){while(s.raw&&s.raw.length){show(s.raw.length);await wait(0);if(id!==run)return false;const l=judge(s.raw.shift(),{curve:[]});s.log.push(l);
    stat.moves++;stat.loss+=l.loss;stat.g[l.g]=(stat.g[l.g]||0)+1;if(l.loss>=.05&&l.th)stat.th[l.th]=(stat.th[l.th]||0)+1;}save('stat',stat);return true;}
async function ended(won){const s=S,id=run;s.phase='end';if(!an()||an()===1){if(s.raw&&s.raw.length){save('game',null);acts([]);const n=s.raw.length;if(!await judgeRaw(s,id,k=>say(`<div class="g">${won?'Перемога!':'Поразка'}</div><p class="dim">Розбираю твої ходи: ${n-k+1} з ${n}</p>`)))return;}}over(won);}
function over(won){const s=S,net=s.mode==='net';run++;if(!net)save('game',null);const mars=net?s.mars:won?s.op[0]===0:s.me[0]===0;const hist=()=>{const n=s.log.length;if(n){stat.hist.push({t:Date.now(),l:s.log.reduce((t,l)=>t+l.loss,0),n});if(stat.hist.length>200)stat.hist.shift();}return n;};const had=hist();planAdd('g');stat.games++;if(won){stat.wins++;if(mars)stat.mars++;}save('stat',stat);
  function page(){run++;S=null;const left=(s.raw||[]).length;
  const g={},th={};for(const l of s.log){g[l.g]=(g[l.g]||0)+1;if(l.loss>=.05&&l.th)th[l.th]=(th[l.th]||0)+1;}
  const w=weak(th),worst=s.log.filter(l=>l.loss>=.05).sort((a,b)=>b.loss-a.loss).slice(0,5),c=s.curve.concat([won?1:0]);
  const line=c.map((v,i)=>`${i?'L':'M'}${(10+580*i/Math.max(1,c.length-1)).toFixed(1)} ${(150-140*v).toFixed(1)}`).join('');
  const deep=net||s.log.length>0;app.innerHTML=top(deep?'Розбір партії':'Партію закінчено',home)+`<div class="scroll"><h1>${won?'Перемога':'Поразка'}${mars?' марсом':''}</h1>${net?online.afterHtml():''}${left?`<p>${s.log.length?`Без розбору лишилося ходів: ${left}.`:'Аналіз був вимкнений.'}</p><button id="rz" style="width:100%;margin-bottom:8px">Розібрати партію</button>`:!deep?'<p>У цій партії не було ходів для розбору.</p>':''}${deep?`
  <p>Точних ходів: ${acc(g)}% з ${s.log.length}, де був вибір.${s.log.length?` Середня втрата за хід: ${f3(s.log.reduce((t,l)=>t+l.loss,0)/s.log.length)}.`:''}</p>
  <h2>Твій шанс виграти впродовж партії</h2><svg viewBox="0 0 600 160" style="width:100%;display:block" role="img" aria-label="Графік шансу виграти"><path d="M10 80H590" stroke="${K.grid}" stroke-width="2" stroke-dasharray="6 6"/><path d="M10 10H590M10 150H590" stroke="${K.grid}" stroke-width="1"/><path d="${line}" fill="none" stroke="${K.line}" stroke-width="3.5" stroke-linejoin="round"/><text x="12" y="28" font-size="17" fill="${K.txt}">100%</text><text x="12" y="98" font-size="17" fill="${K.txt}">50%</text></svg>
  <h2>Якість ходів</h2><table>${Object.keys(GN).map(k=>`<tr><td>${GN[k]}</td><td>${g[k]||0}</td></tr>`).join('')}</table>
  ${w.length?`<h2>Головний урок партії</h2><p><b>${C.THEMES[w[0]]}.</b> ${C.ADVICE[w[0]]}</p>`:''}
  ${worst.length?`<h2>Ходи, які варто переграти</h2>${worst.map((l,i)=>`<button class="row" data-w="${i}"><span>${l.dice.join('-')}: ${l.mv}</span><span class="${l.loss>=.1?'bad':'warn'}">${C.grade(l.loss).name}</span></button>`).join('')}`:''}`:''}
  <button class="p" id="go" style="width:100%;margin-top:14px">${net?'До онлайн-гри':'Нова партія'}</button></div>`;
    app.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{position(worst[+b.dataset.w],'Момент із партії','again',page);});on('#go',net?online.lobby:newGame);if(net)online.afterBind();on('#rz',async()=>{const id=++run,b=$('#rz'),n=s.raw.length;b.disabled=true;if(!await judgeRaw(s,id,k=>{b.textContent=`Розбираю: ${n-k+1} з ${n}`;}))return;if(had)stat.hist.pop();hist();save('stat',stat);page();});}
  page();if(won&&NY.on())NY.fireworks(6);}
/* ---------- puzzles & mistakes ---------- */
function position(q,title,mode,ret){run++;S={mode,me:q.me.slice(),op:q.op.slice(),dice:q.dice.slice(),intro:'<p><b>Знайди найсильніший хід.</b></p>',win:null,first:true,ret,q};shell(title);back=ret||home;beginMine();}
function puzzleDone(loss,best,show,again){const s=S,ok=loss<.02,add=t=>$('#co').insertAdjacentHTML('beforeend',t);
  if(s.first){s.first=false;if(s.mode==='puzzle'){stat.pz++;if(ok)stat.pzok++;save('stat',stat);planAdd('pz');if(ok&&s.q.id){done.add(s.q.id);save('solved',[...done]);}}
    if(s.mode==='errs'){const i=errs.indexOf(s.q),q=s.q,was=q.due<=Date.now();if(i>=0){if(!ok){q.box=0;q.due=inDays(1);add('<p class="dim sm">Повернемося до цієї позиції завтра.</p>');}
        else if(was){q.box++;if(q.box>=GAPS.length){errs.splice(i,1);add('<p class="good">Засвоєно! Позицію прибрано зі списку.</p>');}else{q.due=inDays(GAPS[q.box]);add(`<p class="good">Наступне повторення через ${GAPS[q.box]} ${C.pl(GAPS[q.box],'день','дні','днів')}.</p>`);}}
        else add('<p class="dim sm">Правильно. Розклад не змінюється, бо час повторення ще не настав.</p>');save('errs',errs);if(was)planAdd('rep');}}}
  const left=dueErrs().filter(e=>e!==s.q),nxt=s.mode==='puzzle'?['Наступна',()=>puzzle(s.q.kind),1]:s.mode==='errs'?(left.length?['Наступна',()=>review(),1]:['Готово',dayPlan,1]):['До розбору',s.ret,1];
  acts(best?[nxt]:[['Кращий хід',show],['Ще раз',again],nxt]);}
function review(ahead){const D=dueErrs();if(D.length)return position(D[0],`Повторення: ${D.length}`,'errs');
  if(ahead&&errs.length)return position(errs[Math.floor(Math.random()*errs.length)],'Повторення наперед','errs');
  run++;S=null;const nx=Math.min(...errs.map(e=>e.due)),d=Math.max(1,Math.round((nx-today())/DAY));app.innerHTML=top('Мої помилки',home)+`<div class="scroll"><p><b>На сьогодні все повторено.</b></p>${errs.length?`<p>У списку ${errs.length} ${C.pl(errs.length,'позиція','позиції','позицій')}. Наступне повторення ${d===1?'завтра':`через ${d} ${C.pl(d,'день','дні','днів')}`}.</p><p class="dim">Помилка повертається через 1, 3, 7 і 21 день. Саме пауза змушує пригадувати, а не впізнавати.</p><button id="ah" style="width:100%">Повторити наперед</button>`:''}</div>`;on('#ah',()=>review(true));}
async function puzzle(kind){if(kind){const q=pick(kind);q.kind=kind;q.ask=kind==='mix';return position(q,kind==='mix'?`Задача, ${LV3[q.lv]}`:`${C.THEMES[kind]}, ${LV3[q.lv]}`,'puzzle',kind==='mix'?training:()=>theme(kind));}
  run++;const id=run;app.innerHTML=top('Задачі',training)+'<div class="scroll"><p class="dim">Шукаю цікаву позицію…</p></div>';
  for(let n=0;;n++){let a=start(),b=start();const stop=8+Math.floor(Math.random()*50);
    for(let t=0;t<90;t++){if(t%4===0){await wait(0);if(id!==run)return;}const d=[die(),die()],M=E.rank(a,b,...d).moves;
      if(t>=stop&&M.length>=5&&M[0].e-M[1].e>(n>12?.04:.07)&&Math.abs(M[0].e)<1.3){const D=E.rank(a,b,...d,{deep:true,width:5}).moves;
        if(D[0].e-D[1].e>(n>12?.04:.07)){return position({me:a,op:b,dice:d},'Задача','puzzle',training);}}
      let m=M[0],bv=-9;for(const x of M){const v=x.e+gauss()*.08;if(v>bv){bv=v;m=x;}}if(m.a[0]===15)break;const na=b;b=m.a;a=na;}}}
window.onBack=()=>{const q=$('#anq');if(q){q.remove();return true;}if(online.closeChat())return true;if(back){back();return true;}return false;};
const online=window.__online({S:()=>S,setS:v=>{S=v;},run:()=>run,bump:()=>++run,load,save,die,wait,app,top,home:()=>home(),shell,draw,say,acts,animate,beginMine,judge,over});
window.__t={get S(){return S;},errs:()=>errs};
window.__ny=NY;home();
})();
