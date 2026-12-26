'use strict';
(function(){
const E=Engine,C=Coach,$=s=>document.querySelector(s),app=$('#app');
const LV=[{n:'Новачок',noise:.3},{n:'Аматор',noise:.1},{n:'Майстер',noise:0},{n:'Експерт',noise:0,deep:true}];
const load=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v===null?d:v;}catch(e){return d;}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
let cfg=load('cfg',{level:1}),stat=load('stat',{games:0,wins:0,mars:0,moves:0,loss:0,g:{},th:{},pz:0,pzok:0}),errs=load('errs',[]);
let S=null,run=0,back=null;         // S: current session; run: cancels stale async work
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const die=()=>{const u=new Uint8Array(1);do crypto.getRandomValues(u);while(u[0]>=252);return 1+u[0]%6;};
const start=()=>{const a=Array(25).fill(0);a[24]=15;return a;};
const gauss=()=>Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(6.2832*Math.random());
/* ---------- board ---------- */
const X0=36,CW=69,BAR=34,TR=X0+12*CW+BAR,TOP=38,BOT=862,R=32;
const colX=p=>{const i=p>12?p-13:12-p;return X0+i*CW+CW/2+(i>5?BAR:0);};
const cy=(p,i,n)=>{const s=Math.min(62,290/Math.max(1,n-1));return p>12?TOP+R+2+i*s:BOT-R-2-i*s;};
function ck(x,y,mine,ex){return `<circle cx="${x}" cy="${y}" r="${R}" fill="${mine?'#f3e8cf':'#9c332d'}" stroke="${mine?'#8a7247':'#4a1512'}" stroke-width="3" ${ex||''}/><circle cx="${x}" cy="${y}" r="20" fill="none" stroke="${mine?'#cdb98c':'#c2635a'}" stroke-width="3"/>`;}
function boardSvg(me,op,o){o=o||{};let h=`<rect width="1000" height="900" rx="14" fill="#5b3a22"/><rect x="${X0}" y="${TOP}" width="${6*CW}" height="${BOT-TOP}" fill="#d9b480"/><rect x="${X0+6*CW+BAR}" y="${TOP}" width="${6*CW}" height="${BOT-TOP}" fill="#d9b480"/>`;
  const hl=new Set(o.hl||[]);
  for(let p=1;p<=24;p++){const x=colX(p),t=p>12;h+=`<path d="M${x-CW/2+3} ${t?TOP:BOT}h${CW-6}L${x} ${t?TOP+320:BOT-320}Z" fill="${hl.has(p)?'#e8c14f':p%2?'#8d5a35':'#b98351'}"/><text x="${x}" y="${t?28:891}" text-anchor="middle" font-size="27" fill="#ecd6b4">${p}</text>`;}
  h+=`<rect x="${TR+10}" y="${TOP}" width="${1000-TR-22}" height="380" rx="8" fill="#3c2616"/><rect x="${TR+10}" y="${BOT-380}" width="${1000-TR-22}" height="380" rx="8" fill="${o.dest&&o.dest.has(0)?'#e8c14f':'#3c2616'}"/>`;
  const tx=TR+10+(1000-TR-22)/2;for(let i=0;i<op[0];i++)h+=`<rect x="${tx-28}" y="${TOP+6+i*24}" width="56" height="20" rx="4" fill="#9c332d"/>`;for(let i=0;i<me[0];i++)h+=`<rect x="${tx-28}" y="${BOT-26-i*24}" width="56" height="20" rx="4" fill="#f3e8cf"/>`;
  for(let k=0;k<2;k++){const a=k?op:me;for(let q=1;q<=24;q++){const n=a[q];if(!n)continue;const p=k?E.OP(q):q,x=colX(p);
    for(let i=0;i<n;i++)h+=ck(x,cy(p,i,n),!k,!k&&i===n-1&&o.sel===q?'style="stroke:#1f8f6a;stroke-width:9"':!k&&i===n-1&&o.can&&o.can.has(q)?'style="stroke:#2aa47b;stroke-width:6"':'');
    if(n>5)h+=`<text x="${x}" y="${cy(p,n-1,n)+10}" text-anchor="middle" font-size="30" font-weight="700" fill="${k?'#fff':'#3b2c10'}">${n}</text>`;}}
  if(o.dest)for(const p of o.dest.keys())if(p>0){const n=me[p],y=p>12?Math.min(cy(p,n,n+1),TOP+350):Math.max(cy(p,n,n+1),BOT-350);h+=`<circle cx="${colX(p)}" cy="${y}" r="24" fill="#1f8f6a" stroke="#eafff5" stroke-width="5"/>`;}
  if(o.arrows){const cnt={};for(const m of o.arrows){const f=m.p,t=m.p-m.d,mine=m.mine!==false,F=mine?f:E.OP(f),x1=colX(F),k=f+'-'+t;cnt[k]=(cnt[k]||0)+1;const y1=F>12?TOP+120:BOT-120;let x2,y2;
      if(t>0){const T=mine?t:E.OP(t);x2=colX(T);y2=T>12?TOP+170:BOT-170;}else{x2=tx;y2=mine?BOT-190:TOP+190;}
      const c=o.color||'#14735a',dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L;
      if(cnt[k]===1)h+=`<path d="M${x1} ${y1}L${x2-ux*30} ${y2-uy*30}" stroke="#fff" stroke-width="18" stroke-linecap="round"/><path d="M${x1} ${y1}L${x2-ux*30} ${y2-uy*30}" stroke="${c}" stroke-width="11" stroke-linecap="round"/><path d="M${x2} ${y2}L${x2-ux*42-uy*25} ${y2-uy*42+ux*25}L${x2-ux*42+uy*25} ${y2-uy*42-ux*25}Z" fill="${c}" stroke="#fff" stroke-width="4"/>`;
      else h+=`<circle cx="${x1}" cy="${y1}" r="23" fill="${c}" stroke="#fff" stroke-width="4"/><text x="${x1}" y="${y1+10}" text-anchor="middle" font-size="28" font-weight="700" fill="#fff">×${cnt[k]}</text>`;}}
  if(o.dice)h+=diceSvg(o.dice,o.left,o.mineDice);
  return h;}
function diceSvg(d,left,mine){const dbl=d[0]===d[1],list=dbl?[d[0],d[0],d[0],d[0]]:d,l=(left||list).slice();let h='';const sz=64,gap=12,w=list.length*sz+(list.length-1)*gap;
  const cx=mine?X0+9*CW+BAR:X0+3*CW;let x=cx-w/2;const P={1:[[1,1]],2:[[0,0],[2,2]],3:[[0,0],[1,1],[2,2]],4:[[0,0],[0,2],[2,0],[2,2]],5:[[0,0],[0,2],[1,1],[2,0],[2,2]],6:[[0,0],[0,1],[0,2],[2,0],[2,1],[2,2]]};
  for(const v of list){const i=l.indexOf(v),on=i>=0;if(on)l.splice(i,1);h+=`<g opacity="${on?1:.35}"><rect x="${x}" y="${450-sz/2}" width="${sz}" height="${sz}" rx="12" fill="${mine?'#fbf5e6':'#9c332d'}" stroke="#3c2616" stroke-width="3"/>`;for(const [a,b] of P[v])h+=`<circle cx="${x+15+a*17}" cy="${450-sz/2+15+b*17}" r="6.5" fill="${mine?'#2a1c0c':'#fff'}"/>`;h+='</g>';x+=sz+gap;}return h;}
/* ---------- screens ---------- */
function top(t,on){back=on;return `<div class="top"><button data-a="back" aria-label="Назад">←</button><div class="t">${t}</div></div>`;}
const on=(sel,f)=>{const e=$(sel);if(e)e.onclick=f;};
app.addEventListener('click',e=>{if(e.target.closest('[data-a=back]')&&back)back();});
function home(){run++;S=null;back=null;const g=load('game',null);
  app.innerHTML=`<div class="scroll"><h1>Довгі нарди</h1><p class="dim">Грай проти тренера. Після кожного ходу він покаже, що можна було зіграти краще й чому.</p>
  <div class="menu" style="margin-top:18px">${g?'<button class="p" id="res"><b>Продовжити партію</b><span>Збережена на твоєму останньому ході</span></button>':''}
  <button ${g?'':'class="p"'} id="new"><b>Нова партія</b><span>Рівень: ${LV[cfg.level].n}</span></button>
  ${online.has?`<button id="onl"><b>Грати онлайн</b><span>${online.homeText().replace(/[<>&]/g,'')}</span></button>`:''}
  <button id="pz"><b>Задачі</b><span>Знайди найсильніший хід у новій позиції</span></button>
  <button id="er"><b>Мої помилки</b><span>${errs.length?`${errs.length} ${C.pl(errs.length,'позиція','позиції','позицій')} для повторення`:'Поки порожньо'}</span></button>
  <button id="le"><b>Правила й уроки</b><span>Від першого ходу до виведення шашок</span></button>
  <button id="st"><b>Мій прогрес</b><span>Точність ходів і слабкі місця</span></button></div>
  <h2>Рівень суперника</h2><div class="seg">${LV.map((l,i)=>`<button data-l="${i}" aria-pressed="${i===cfg.level}">${l.n}</button>`).join('')}</div>
  <p class="dim sm" style="margin-top:8px">Аналіз завжди працює на повну силу, рівень змінює лише гру суперника.</p></div>`;
  app.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{cfg.level=+b.dataset.l;save('cfg',cfg);const y=$('.scroll').scrollTop;home();$('.scroll').scrollTop=y;});
  on('#res',()=>resume(g));on('#new',()=>{if(g&&!$('#new').dataset.ok){$('#new').dataset.ok=1;$('#new').querySelector('span').textContent='Поточна партія з тренером зникне. Натисни ще раз, щоб почати';return;}newGame();});
  on('#onl',()=>online.lobby());on('#pz',puzzle);on('#er',()=>errs.length?review(0):errEmpty());on('#le',lessons);on('#st',progress);}
function errEmpty(){app.innerHTML=top('Мої помилки',home)+'<div class="scroll"><p>Тут з’являться позиції з партій, у яких був значно кращий хід. Їх можна буде переграти, доки не знайдеш правильний хід.</p><button class="p" id="go">Почати партію</button></div>';on('#go',newGame);}
function lessons(){app.innerHTML=top('Правила й уроки',home)+`<div class="scroll">${LESSONS.map((l,i)=>{let s='';if(l.me){const f=o=>{const a=Array(25).fill(0);for(const k in o)a[k]=o[k];a[0]=15-a.reduce((x,y)=>x+y,0);return a;};s=`<svg viewBox="0 0 1000 900">${boardSvg(f(l.me),f(l.op),{hl:l.hl})}</svg>`;}
  return `<div class="les"><h2 style="margin-top:0">${i+1}. ${l.t}</h2>${s}${l.x.map(p=>`<p>${p}</p>`).join('')}</div>`;}).join('')}<button class="p" id="go" style="width:100%">Спробувати в задачах</button></div>`;on('#go',puzzle);}
const GN={best:'Найкращі',ok:'Добрі',inacc:'Неточності',err:'Помилки',blun:'Грубі помилки'};
const acc=g=>{const t=Object.keys(GN).reduce((s,k)=>s+(g[k]||0),0);return t?Math.round(100*((g.best||0)+(g.ok||0))/t):0;};
const weak=th=>Object.keys(th).sort((a,b)=>th[b]-th[a]);
function progress(){const w=weak(stat.th);app.innerHTML=top('Мій прогрес',home)+`<div class="scroll">${stat.moves?`<table><tr><td>Партій зіграно</td><td>${stat.games}</td></tr><tr><td>Перемог</td><td>${stat.wins}${stat.mars?` (марсів: ${stat.mars})`:''}</td></tr><tr><td>Точних ходів</td><td>${acc(stat.g)}%</td></tr>${Object.keys(GN).map(k=>`<tr><td>${GN[k]}</td><td>${stat.g[k]||0}</td></tr>`).join('')}<tr><td>Задач розв’язано</td><td>${stat.pzok} з ${stat.pz}</td></tr></table>
  ${w.length?`<h2>Над чим працювати</h2>${w.slice(0,3).map(k=>`<p><b>${C.THEMES[k]}</b> <span class="dim">(помилок: ${stat.th[k]})</span><br>${C.ADVICE[k]}</p>`).join('')}`:''}`:`<p>Статистика з’явиться після перших ходів.</p>${stat.pz?`<p>Задач розв’язано: ${stat.pzok} з ${stat.pz}</p>`:''}`}</div>`;}
/* ---------- game shell ---------- */
function shell(title){app.innerHTML=`<div class="game">${top(title,home)}<div class="who"><span><i class="dot" style="background:#9c332d"></i><b id="on">Тренер</b></span><span id="oi"></span></div><div class="bw"><svg id="bd" viewBox="0 0 1000 900"></svg></div><div class="who"><span><i class="dot" style="background:#f3e8cf"></i><b>Ти</b></span><span id="mi"></span></div><div class="coach" id="co" aria-live="polite"></div><div class="act" id="ac"></div></div>`;
  $('#bd').addEventListener('click',tap);}
function draw(o){const s=S;$('#bd').innerHTML=boardSvg(s.me,s.op,Object.assign({dice:s.dice,left:s.left,mineDice:s.turn==='me'},o));
  const pip=a=>a.reduce((t,n,i)=>t+n*i,0);$('#oi').textContent=`До фінішу ${pip(s.op)}`;$('#mi').textContent=(s.win!=null?`Шанс виграти ${C.pc(s.win)} · `:'')+`До фінішу ${pip(s.me)}`;}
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
function persist(){save('game',{me:S.base||S.me,op:S.op,dice:S.dice,log:S.log,level:S.level,win:S.win,retry:S.retry,curve:S.curve});}
function refresh(){const s=S;s.st=s.g.n?E.steps(s.me,s.op,s.left,s.base[24],s.g.lim,s.fin):[];const done=!s.st.length;
  const can=new Set(s.st.map(x=>x.p));if(s.sel&&!can.has(s.sel))s.sel=null;
  s.dest=s.sel?dests(s.sel):null;draw({can,sel:s.sel,dest:s.dest,arrows:s.arrows});
  const only=s.g.list.length===1&&s.g.n>0;
  if(!s.g.n){say(`<p>Випало ${s.dice.join('-')}, але ходу немає. Усі потрібні пункти закриті.</p>`);return acts([['Далі',()=>finishMine(),1]]);}
  if(!s.hist.length&&!s.hint)say((s.intro||'')+(only?`<p>Випало ${s.dice.join('-')}. Тут лише один можливий хід.</p>`:`<p>Випало ${s.dice.join('-')}. Обери шашку із зеленим обідком, потім зелену позначку.</p>`));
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
  if(s.g.list.length<2){s.win=E.after(s.me,s.op)[0];if(s.mode!=='game')return;s.curve.push(s.win);return nextTurn();}
  say('<p class="dim">Аналізую хід…</p>');await wait(40);if(id!==run)return;
  const RR=E.rank(s.base,s.op,...s.dice,{deep:true,width:5,must:played}).moves,k=E.key(played),best=RR[0],mine=RR.find(m=>E.key(m.a)===k);
  // moves that share the top score are equally good
  const loss=Math.max(0,best.e-mine.e),g=C.grade(loss),rank=RR.indexOf(mine)+1;s.win=mine.o[0];
  const why=mine===best?[]:C.compare(best.a,mine.a,s.op,best.o,mine.o),plus=mine===best?C.compare(mine.a,RR[1].a,s.op,mine.o,RR[1].o):C.compare(mine.a,best.a,s.op,mine.o,best.o);
  const th=why.length?why[0].th:null,isBad=loss>=.05;
  if(!s.retry&&s.mode==='game'){stat.moves++;stat.loss+=loss;stat.g[g.id]=(stat.g[g.id]||0)+1;if(isBad&&th)stat.th[th]=(stat.th[th]||0)+1;save('stat',stat);
    s.log.push({me:s.base,op:s.op.slice(),dice:s.dice,loss,g:g.id,th,mv:C.notation(mine.path,true)});
    if(loss>=.1){errs.push({me:s.base,op:s.op.slice(),dice:s.dice,loss});if(errs.length>60)errs.shift();save('errs',errs);}}
  s.phase='show';
  let h=`<div class="g ${g.cls}">${g.name}</div>`;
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
async function newGame(){run++;const id=run;save('game',null);S={mode:'game',me:start(),op:start(),log:[],curve:[],level:cfg.level,turn:'op',dice:null,left:null,intro:''};
  shell(`Партія · ${LV[cfg.level].n}`);let a,b;do{a=die();b=die();}while(a===b);S.phase='wait';draw();say(`<p>Жереб: у тебе ${a}, у мене ${b}. ${a>b?'Починаєш ти.':'Починаю я.'}</p>`);acts([[a>b?'Кинути кубики':'Далі',()=>{if(id===run)a>b?rollMine():botTurn();},1]]);}
function resume(g){run++;S=Object.assign({mode:'game',intro:''},g);S.curve=S.curve||[];cfg.level=S.level;save('cfg',cfg);shell(`Партія · ${LV[S.level].n}`);beginMine();}
function rollMine(){S.dice=[die(),die()];S.retry=false;beginMine();}
function nextTurn(){if(S.me[0]===15)return over(true);botTurn();}
async function botTurn(){const s=S,id=run,L=LV[s.level];s.turn='op';s.phase='bot';s.arrows=null;s.dice=[die(),die()];s.left=s.dice[0]===s.dice[1]?Array(4).fill(s.dice[0]):s.dice.slice();
  draw();acts([]);say(`<p class="dim">Мій кидок: ${s.dice.join('-')}. Думаю…</p>`);await wait(500);if(id!==run)return;
  const r=E.rank(s.op,s.me,...s.dice,{deep:!!L.deep,width:4});let m=r.moves[0];
  if(L.noise){let bv=-9;for(const x of r.moves){const v=x.e+gauss()*L.noise;if(v>bv){bv=v;m=x;}}}
  if(!r.n){s.intro=`<p>У мене ${s.dice.join('-')}, і ходу немає.</p>`;say(s.intro);await wait(900);if(id!==run)return;}
  else{const was=E.traits(s.op,s.me);const mv=m.path;if(!await animate(mv,false,id))return;const now=E.traits(s.op,s.me);
    let c='';if(now.prime>=4&&now.prime>was.prime)c=` Тепер перед твоїми шашками ${now.prime} моїх пунктів поспіль, стережися великих чисел.`;
    else if(now.oppLost-was.oppLost>.8)c=' Цим ходом я забираю в тебе частину чисел.';else if(now.off>was.off&&was.off===0)c=' Я почав знімати шашки, тож марсу мені вже не буде.';
    s.intro=`<p>Мій хід ${C.notation(mv,false)}.${c}</p>`;}
  s.win=s.op[0]===15?0:E.net(s.me,s.op)[0];if(s.op[0]===15)return over(false);await wait(250);if(id===run)rollMine();}
/* score one finished move of an online game, after the game */
function judge(m,s){const L=E.rank(m.me,m.op,...m.dice,{deep:true,width:4,must:m.pl}).moves,k=E.key(m.pl),x=L.find(q=>E.key(q.a)===k),b=L[0],loss=Math.max(0,b.e-x.e),w=x===b?[]:C.compare(b.a,x.a,m.op,b.o,x.o);s.curve.push(x.o[0]);
  if(loss>=.1){errs.push({me:m.me,op:m.op,dice:m.dice,loss});if(errs.length>60)errs.shift();save('errs',errs);}
  return{me:m.me,op:m.op,dice:m.dice,loss,g:C.grade(loss).id,th:w.length?w[0].th:null,mv:C.notation(x.path,true)};}
function over(won){const s=S,net=s.mode==='net';run++;if(!net)save('game',null);const mars=net?s.mars:won?s.op[0]===0:s.me[0]===0;stat.games++;if(won){stat.wins++;if(mars)stat.mars++;}save('stat',stat);
  const g={},th={};for(const l of s.log){g[l.g]=(g[l.g]||0)+1;if(l.loss>=.05&&l.th)th[l.th]=(th[l.th]||0)+1;}
  const w=weak(th),worst=s.log.filter(l=>l.loss>=.05).sort((a,b)=>b.loss-a.loss).slice(0,5),c=s.curve.concat([won?1:0]);
  const line=c.map((v,i)=>`${i?'L':'M'}${(10+580*i/Math.max(1,c.length-1)).toFixed(1)} ${(150-140*v).toFixed(1)}`).join('');
  function page(){run++;S=null;app.innerHTML=top('Розбір партії',home)+`<div class="scroll"><h1>${won?'Перемога':'Поразка'}${mars?' марсом':''}</h1>
  <p>Точних ходів: ${acc(g)}% з ${s.log.length}, де був вибір.</p>
  <h2>Твій шанс виграти впродовж партії</h2><svg viewBox="0 0 600 160" style="width:100%;display:block" role="img" aria-label="Графік шансу виграти"><path d="M10 80H590" stroke="#35504b" stroke-width="2" stroke-dasharray="6 6"/><path d="M10 10H590M10 150H590" stroke="#35504b" stroke-width="1"/><path d="${line}" fill="none" stroke="#e0ad4c" stroke-width="3.5" stroke-linejoin="round"/><text x="12" y="28" font-size="17" fill="#a9bab3">100%</text><text x="12" y="98" font-size="17" fill="#a9bab3">50%</text></svg>
  <h2>Якість ходів</h2><table>${Object.keys(GN).map(k=>`<tr><td>${GN[k]}</td><td>${g[k]||0}</td></tr>`).join('')}</table>
  ${w.length?`<h2>Головний урок партії</h2><p><b>${C.THEMES[w[0]]}.</b> ${C.ADVICE[w[0]]}</p>`:''}
  ${worst.length?`<h2>Ходи, які варто переграти</h2>${worst.map((l,i)=>`<button class="row" data-w="${i}"><span>${l.dice.join('-')}: ${l.mv}</span><span class="${l.loss>=.1?'bad':'warn'}">${C.grade(l.loss).name}</span></button>`).join('')}`:''}
  <button class="p" id="go" style="width:100%;margin-top:14px">${net?'До онлайн-гри':'Нова партія'}</button></div>`;
    app.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{position(worst[+b.dataset.w],'Момент із партії','again',page);});on('#go',net?online.lobby:newGame);}
  page();}
/* ---------- puzzles & mistakes ---------- */
function position(q,title,mode,ret){run++;S={mode,me:q.me.slice(),op:q.op.slice(),dice:q.dice.slice(),intro:'<p><b>Знайди найсильніший хід.</b></p>',win:null,first:true,ret,q};shell(title);back=ret||home;beginMine();}
function puzzleDone(loss,best,show,again){const s=S,ok=loss<.02;if(s.first){s.first=false;if(s.mode==='puzzle'){stat.pz++;if(ok)stat.pzok++;save('stat',stat);}}
  if(ok&&s.mode==='errs'){const i=errs.indexOf(s.q);if(i>=0){errs.splice(i,1);save('errs',errs);$('#co').insertAdjacentHTML('beforeend','<p class="good">Позицію прибрано зі списку помилок.</p>');}}
  const nxt=s.mode==='puzzle'?['Наступна',puzzle,1]:s.mode==='errs'?(errs.length?['Наступна',()=>review(errs.includes(s.q)?(errs.indexOf(s.q)+1)%errs.length:0),1]:['Готово',home,1]):['До розбору',s.ret,1];
  acts(best?[nxt]:[['Кращий хід',show],['Ще раз',again],nxt]);}
function review(i){position(errs[i],`Мої помилки · ${errs.length}`,'errs');}
async function puzzle(){run++;const id=run;app.innerHTML=top('Задачі',home)+'<div class="scroll"><p class="dim">Шукаю цікаву позицію…</p></div>';
  for(let n=0;;n++){let a=start(),b=start();const stop=8+Math.floor(Math.random()*50);
    for(let t=0;t<90;t++){if(t%4===0){await wait(0);if(id!==run)return;}const d=[die(),die()],M=E.rank(a,b,...d).moves;
      if(t>=stop&&M.length>=5&&M[0].e-M[1].e>(n>12?.04:.07)&&Math.abs(M[0].e)<1.3){const D=E.rank(a,b,...d,{deep:true,width:5}).moves;
        if(D[0].e-D[1].e>(n>12?.04:.07)){return position({me:a,op:b,dice:d},'Задача','puzzle');}}
      let m=M[0],bv=-9;for(const x of M){const v=x.e+gauss()*.08;if(v>bv){bv=v;m=x;}}if(m.a[0]===15)break;const na=b;b=m.a;a=na;}}}
window.onBack=()=>{if(back){back();return true;}return false;};
const online=window.__online({S:()=>S,setS:v=>{S=v;},run:()=>run,bump:()=>++run,load,save,die,wait,app,top,home:()=>home(),shell,draw,say,acts,animate,beginMine,judge,over});
window.__t={get S(){return S;},errs:()=>errs};
home();
})();
