/* The strongest player: every roll of the opponent's reply and of the own next move, plus an exact bear-off table.
   Mirrors the search measured in C. Work is cut into slices so the page never freezes. */
(function(G){
'use strict';
const E=G.Engine,BR=24,N=54264;
const C=[];for(let n=0;n<24;n++){C.push(new Int32Array(8));for(let k=0;k<8;k++)C[n][k]=k===0?1:n===0?0:C[n-1][k-1]+C[n-1][k];}
const ix=a=>{let s=0,r=0;for(let p=6;p>=1;p--){s+=a[p];r+=C[s+6-p][7-p];}return r;};
let D=null,X=null,ready=false,job=null;
const pause=()=>new Promise(r=>setTimeout(r,0)),clock=()=>performance.now();
/* chance to finish in exactly n rolls for all 54 264 ways to stand on points 1–6 */
function prepare(){if(job)return job;return job=(async()=>{
  const P=Array.from({length:91},()=>[]),a=[0,0,0,0,0,0,0];
  (function fill(p,left,pip){if(p>6){P[pip].push(a.slice());return;}for(let n=0;n<=left;n++){a[p]=n;fill(p+1,left-n,pip+n*p);}a[p]=0;})(1,15,0);
  const d=new Float32Array(N*BR),x=new Float32Array(N);let t=clock(),bv,bi;
  const move=(a,v,left,nx)=>{let f=6;while(f&&!a[f])f--;if(!f||!left){const i=ix(a);if(x[i]<bv){bv=x[i];bi=i;}return;}
    for(let p=f;p>=1;p--)if(a[p]&&(p>=v||p===f)){a[p]--;if(p>v)a[p-v]++;move(a,nx,left-1,nx);a[p]++;if(p>v)a[p-v]--;}};
  for(const L of P)for(const s of L){const i=ix(s);if(!s.some(n=>n)){d[i*BR]=1;continue;}let e=1;
    for(let u=1;u<=6;u++)for(let v=u;v<=6;v++){bv=99;bi=0;if(u===v)move(s,u,4,u);else{move(s,v,2,u);move(s,u,2,v);}
      const w=(u===v?1:2)/36;e+=w*bv;for(let k=1;k<BR;k++)d[i*BR+k]+=w*d[bi*BR+k-1];}
    x[i]=e;if(clock()-t>10){await pause();t=clock();}}
  D=d;X=x;ready=true;})();}
const exact=(a,b)=>ready&&a[0]&&b[0]&&E.far(a)<=6&&E.far(b)<=6;
/* equity of a, who has just moved; b is on roll */
function race(a,b){if(a[0]===15)return 1;const p=ix(a)*BR,q=ix(b)*BR;let w=0,c=0;for(let k=1;k<BR;k++){c+=D[q+k];w+=D[p+k]*(1-c);}return 2*w-1;}
const ev=(a,b)=>a[0]===15?(b[0]===0?2:1):exact(a,b)?race(a,b):E.eq(E.after(a,b));
function reply(a,b,i,j){let v=-9,m;for(const n of E.gen(b,a,i,j).list){const e=ev(n.a,a);if(e>v){v=e;m=n.a;}}return[v,m];}
function one(a,b){if(a[0]===15||exact(a,b))return ev(a,b);let s=0;for(let i=1;i<=6;i++)for(let j=i;j<=6;j++)s-=(i===j?1:2)/36*reply(a,b,i,j)[0];return s;}
async function best(a,b,d1,d2,opt){opt=opt||{};const g=E.gen(a,b,d1,d2),end=clock()+(opt.ms||9000);let t=clock();
  const slice=async()=>{if(clock()-t>12){await pause();t=clock();}};
  let L=g.list.map(n=>({a:n.a,node:n,e:ev(n.a,b)})).sort((x,y)=>y.e-x.e);const by=(x,y)=>y.e-x.e;
  if(L.length>1&&!exact(a,b)){L=L.slice(0,8);for(const m of L){m.e=one(m.a,b);await slice();}L.sort(by);
    const top=L[0].e,K=L.filter((m,i)=>i<5&&m.e>top-.08);
    if(K.length>1){const full=[];for(const m of K){if(clock()>end)break;let s=0,ok=true;
        if(m.a[0]===15||exact(m.a,b))s=ev(m.a,b);else for(let i=1;i<=6&&ok;i++)for(let j=i;j<=6;j++){const [v,r]=reply(m.a,b,i,j);s-=(i===j?1:2)/36*(r[0]===15?v:one(r,m.a));await slice();if(clock()>end){ok=false;break;}}
        if(ok)full.push(Object.assign({},m,{e:s}));}
      if(full.length>1)L=full.sort(by);}}
  return{n:g.n,e:L[0].e,a:L[0].a,path:E.path(L[0].node)};}
G.Master={prepare,best,ready:()=>ready,rolls:a=>X[ix(a)]};
})(typeof self!=='undefined'?self:globalThis);
