/* New Year look: a winter night. Upper points are icicles, lower ones fir trees, checkers are a snowball and a mandarin.
   Shown by itself from 15 December to 14 January; the choice on the home screen overrides that. */
window.NewYear=function(cfg,save,toast){'use strict';
const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const PAL={
 std:{page:'#cfe0c4',field:'#c5d8b9',up:'#b3caa6',up2:'#b3caa6',dn:'#b3caa6',dn2:'#b3caa6',hit:'#7fb5a8',num:'#5a6650',mine:'#fbfaf3',mineS:'#8b9e82',op:'#7c2f3c',opS:'#cfe0c4',onMine:'#2a1712',onOp:'#ffffff',act:'#17766f',halo:'#eef5e8',onAct:'#ffffff',grid:'#8fa886',line:'#a01c34',txt:'#4f5644'},
 ny:{page:'#14263f',field:'#1a304e',up:'#33567a',up2:'#2b4a6b',dn:'#24594f',dn2:'#1f4c47',hit:'#4aa58f',num:'#9db3ca',mine:'#f3f7fb',mineS:'#9fb6cd',op:'#f0872b',opS:'#14263f',onMine:'#14263f',onOp:'#2a1405',act:'#35c79f',halo:'#14263f',onAct:'#0c1a2c',grid:'#4a6686',line:'#f0a04b',txt:'#a9bcd1'}};
const inSeason=(d=new Date())=>{const m=d.getMonth(),n=d.getDate();return(m===11&&n>=15)||(m===0&&n<=14);};
const on=()=>cfg().look?cfg().look==='ny':inSeason();
function choose(ny){const c=cfg();if(ny===inSeason())delete c.look;else c.look=ny?'ny':'std';save();apply();}
function apply(){const n=on(),c=n?'#0f1e34':'#cfe0c4';document.body.classList.toggle('ny',n);const m=document.querySelector('meta[name=theme-color]');if(m)m.content=c;try{window.NardyApp&&NardyApp.bar(n?'#0f1e34':'#2a1712');}catch(e){}return n?PAL.ny:PAL.std;}
/* a point of the board: x = middle, y = base, h = signed height, w = half width */
function point(x,y,h,w){if(!on())return `M${x-w} ${y}h${2*w}L${x} ${y+h}Z`;
  if(h>0)return `M${x-w} ${y}h${2*w}Q${x+w*.45} ${y+h*.42} ${x} ${y+h}Q${x-w*.45} ${y+h*.42} ${x-w} ${y}Z`;
  const t=[[.36,.42,.2],[.68,.72,.38],[1,1,0]];let r=`M${x} ${y+h}`,l='';for(const [k,a,b] of t){const q=y+h*(1-k);r+=`L${(x+w*a).toFixed(1)} ${q.toFixed(1)}`;l=`L${(x-w*a).toFixed(1)} ${q.toFixed(1)}`+l;if(b){r+=`L${(x+w*b).toFixed(1)} ${q.toFixed(1)}`;l=`L${(x-w*b).toFixed(1)} ${q.toFixed(1)}`+l;}}return r+l+'Z';}
const leaf=(x,y)=>on()?`<path d="M${x} ${y-14}q3 -11 15 -10q-2 11 -15 10Z" fill="#2f7d4f"/>`:'';
/* ---- countdown ---- */
const pl=(n,a,b,c)=>n%10===1&&n%100!==11?a:n%10>1&&n%10<5&&(n%100<12||n%100>14)?b:c;
function words(d=new Date()){const y=d.getFullYear();if(d.getMonth()===0&&d.getDate()<=14)return `З Новим ${y} роком!`;if(d.getMonth()!==11)return 'Зимовий настрій увімкнено';
  const s=Math.max(0,Math.ceil((new Date(y+1,0,1)-d)/1000)),days=Math.floor(s/86400),h=Math.floor(s/3600)%24,m=Math.floor(s/60)%60,z=n=>String(n).padStart(2,'0');
  return days?`До Нового року ${days} ${pl(days,'день','дні','днів')} ${h} год`:`До Нового року ${z(h)}:${z(m)}:${z(s%60)}`;}
const BULB=['#ffd76a','#f0872b','#5fe0bd','#9fd8f5','#ff8fa3'];
function header(){if(!on())return '';const W=Math.min(innerWidth,1240),n=Math.max(8,Math.round(W/38)),q=W/n;let w='M0 7',b='';for(let i=0;i<n;i++){w+=`q${(q/2).toFixed(1)} ${i%2?20:27} ${q.toFixed(1)} 0`;const x=((i+.5)*q).toFixed(1),y=i%2?17:20.5;
    b+=`<g class="lb" style="--d:${i%3}"><circle cx="${x}" cy="${y+9}" r="12" fill="${BULB[i%5]}" opacity=".22"/><rect x="${x-2.5}" y="${y-1}" width="5" height="5" fill="#6d86a3"/><ellipse cx="${x}" cy="${y+10}" rx="5" ry="6.5" fill="${BULB[i%5]}"/></g>`;}
  return `<svg class="garl" viewBox="0 0 ${W} 44" aria-hidden="true"><path d="${w}" fill="none" stroke="#6d86a3" stroke-width="1.6"/>${b}</svg>`;}
const count=()=>on()?`<button id="nyc" aria-label="Запустити салют"><span>${words()}</span><i aria-hidden="true">🎆</i></button>`:'';
/* ---- snow behind the home screen ---- */
let cv=null,raf=0,F=[];
function snow(){const want=on()&&!still()&&!document.hidden&&!!document.querySelector('.home');if(!want){if(raf){cancelAnimationFrame(raf);raf=0;}if(cv){cv.remove();cv=null;}return;}if(raf)return;
  cv=document.createElement('canvas');cv.id='snow';cv.setAttribute('aria-hidden','true');document.body.insertBefore(cv,document.body.firstChild);const g=cv.getContext('2d');let W=0,H=0,t0=0;
  const fit=()=>{const k=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*k;cv.height=H*k;g.setTransform(k,0,0,k,0,0);F=Array.from({length:Math.min(90,Math.round(W*H/7000))},()=>({x:Math.random()*W,y:Math.random()*H,r:.8+Math.random()*2.4,p:Math.random()*6}));};fit();
  const step=t=>{raf=requestAnimationFrame(step);if(t-t0<32)return;const dt=Math.min(100,t-t0||33)/1000;t0=t;if(W!==innerWidth||H!==innerHeight)fit();g.clearRect(0,0,W,H);g.fillStyle='#dcebfa';for(const f of F){f.y+=(12+f.r*13)*dt;f.x+=Math.sin(t/1700+f.p)*9*dt;if(f.y>H+4){f.y=-4;f.x=Math.random()*W;}g.globalAlpha=.25+f.r*.18;g.beginPath();g.arc(f.x,f.y,f.r,0,7);g.fill();}};raf=requestAnimationFrame(step);}
/* ---- fireworks: victory, midnight, or a tap on the countdown ---- */
let busy=false;
function fireworks(n){if(still()||busy)return;busy=true;const c=document.createElement('canvas');c.id='boom';c.setAttribute('aria-hidden','true');document.body.appendChild(c);const k=Math.min(2,devicePixelRatio||1),W=innerWidth,H=innerHeight,g=c.getContext('2d');c.width=W*k;c.height=H*k;g.scale(k,k);let P=[],shot=0,next=0,t0=performance.now();const s0=t0;
  const step=t=>{const dt=Math.min(50,t-t0)/1000;t0=t;if(shot<n&&t-s0>next){shot++;next+=380;const x=W*(.15+Math.random()*.7),y=H*(.12+Math.random()*.33),col=BULB[Math.floor(Math.random()*5)],m=46;for(let i=0;i<m;i++){const a=i/m*6.283,v=(i%2?95:165)*(.85+Math.random()*.3);P.push({x,y,u:Math.cos(a)*v,v:Math.sin(a)*v,l:1.35,c:i%5?col:'#ffffff'});}}
    g.clearRect(0,0,W,H);for(const p of P){p.l-=dt;p.v+=70*dt;p.u*=1-1.3*dt;p.v*=1-1.3*dt;const x=p.x,y=p.y;p.x+=p.u*dt;p.y+=p.v*dt;g.globalAlpha=Math.max(0,Math.min(1,p.l));g.strokeStyle=p.c;g.lineWidth=2.4;g.lineCap='round';g.beginPath();g.moveTo(x-p.u*.03,y-p.v*.03);g.lineTo(p.x,p.y);g.stroke();}P=P.filter(p=>p.l>0);
    if(P.length||shot<n)requestAnimationFrame(step);else{c.remove();busy=false;}};requestAnimationFrame(step);}
let year=new Date().getFullYear();
setInterval(()=>{if(!on())return;const y=new Date().getFullYear(),e=document.querySelector('#nyc span');if(e){const w=words();if(e.textContent!==w)e.textContent=w;}if(y>year){year=y;toast(`З Новим ${y} роком!`);fireworks(9);}},1000);
document.addEventListener('visibilitychange',snow);
function home(){const b=document.querySelector('#nyc');if(b)b.onclick=()=>fireworks(4);snow();}
return{on,choose,apply,point,leaf,header,count,home,snow,fireworks,words};
};
