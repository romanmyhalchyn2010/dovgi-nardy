/* Long nardy rules + neural evaluation. Mirrors train/t.c.
   Position: {a,b}; a = side on roll. Index = distance to go (24 head .. 1), 0 = borne off. */
(function(G){
'use strict';
const NI=190,NH=80,NS=95;
const OP=p=>p>12?p-12:p+12;
const key=a=>String.fromCharCode.apply(null,a);
let W,BH,V,BO;
function load(buf){const f=new Float32Array(buf);let o=0;W=f.subarray(0,o=NI*NH);BH=f.subarray(o,o+=NH);V=f.subarray(o,o+=3*NH);BO=f.subarray(o,o+3);}
function far(a){let p=24;while(p>0&&!a[p])p--;return p;}
function okblock(a,b){const c=[0];for(let i=0;i<25;i++)c[i+1]=c[i]+b[i];let run=0;
  for(let q=1;q<=24;q++){if(a[OP(q)]){if(++run>=6&&c[q-5]===0)return false;}else run=0;}return true;}
function can(a,b,p,d,fr){if(!a[p])return false;const t=p-d;if(t>=1)return !b[OP(t)];if(fr>6)return false;return t===0||fr===p;}
function apply(a,p,d){const c=a.slice();c[p]--;c[p-d>0?p-d:0]++;return c;}
// one level of moves; nodes keep a parent link so the path can be shown
function expand(nodes,b,d,h0,lim,out){for(const nd of nodes){const a=nd.a,fr=far(a);
  for(let p=fr;p>=1;p--)if(can(a,b,p,d,fr)){if(p===24&&h0-a[24]>=lim)continue;
    const c=apply(a,p,d),k=key(c);if(!out.has(k))out.set(k,{a:c,prev:nd,p,d});}}return out;}
function filt(m,b){return [...m.values()].filter(n=>okblock(n.a,b));}
function gen1(a,b,d1,d2,lim){const h0=a[24],root={a:a.slice(),prev:null};
  if(d1===d2){let lv=[[root]],n=0;for(let k=1;k<=4;k++){const m=expand(lv[k-1],b,d1,h0,lim,new Map());if(!m.size)break;lv.push([...m.values()]);n=k;}
    for(;n>0;n--){const f=lv[n].filter(x=>okblock(x.a,b));if(f.length)return{n,list:f,lim};}return{n:0,list:[root],lim};}
  const hi=Math.max(d1,d2),lo=Math.min(d1,d2);
  const x=expand([root],b,hi,h0,lim,new Map()),y=expand([root],b,lo,h0,lim,new Map());
  const z=expand(x.values(),b,lo,h0,lim,new Map());expand(y.values(),b,hi,h0,lim,z);
  let f=filt(z,b);if(f.length)return{n:2,list:f,lim};f=filt(x,b);if(f.length)return{n:1,list:f,lim,only:hi};
  f=filt(y,b);if(f.length)return{n:1,list:f,lim,only:lo};return{n:0,list:[root],lim};}
function gen(a,b,d1,d2){let r=gen1(a,b,d1,d2,1);if(a[24]===15&&r.n<(d1===d2?4:2))r=gen1(a,b,d1,d2,2);return r;}
function path(n){const r=[];while(n.prev){r.unshift({p:n.p,d:n.d});n=n.prev;}return r;}
// Single steps (from the current partly played state) that can still be completed to a legal full move.
function steps(a,b,left,h0,lim,finals){const res=[],fr=far(a),seen=new Set();
  for(const d of left){if(seen.has(d))continue;seen.add(d);const rest=left.slice();rest.splice(rest.indexOf(d),1);
    for(let p=fr;p>=1;p--)if(can(a,b,p,d,fr)){if(p===24&&h0-a[24]>=lim)continue;const c=apply(a,p,d);
      if(reach(c,b,rest,h0,lim,finals,new Set()))res.push({p,d,a:c});}}return res;}
function reach(a,b,left,h0,lim,finals,seen){const k=key(a)+left.length+'|'+left.join();if(seen.has(k))return false;seen.add(k);
  const f=finals.get(left.length);if(f&&f.has(key(a)))return true;if(!left.length)return false;const fr=far(a),ds=new Set(left);
  for(const d of ds){const rest=left.slice();rest.splice(rest.indexOf(d),1);
    for(let p=fr;p>=1;p--)if(can(a,b,p,d,fr)){if(p===24&&h0-a[24]>=lim)continue;if(reach(apply(a,p,d),b,rest,h0,lim,finals,seen))return true;}}
  return false;}
function finalsOf(g,total){return new Map([[total-g.n,new Set(g.list.map(n=>key(n.a)))]]);}
const F=new Float32Array(NI),H=new Float32Array(NH);
function side(a,b,o){let i=o,pip=0,home=0;
  for(let p=1;p<=24;p++){const n=a[p];F[i++]=n>=1?1:0;F[i++]=n>=2?1:0;F[i++]=n>2?(n-2)/4:0;pip+=n*p;if(p<=6)home+=n;}
  F[i++]=a[0]/15;F[i++]=pip/180;F[i++]=(home+a[0])/15;F[i++]=home+a[0]===15?1:0;
  let run=0,best=0;const fb=far(b);for(let q=1;q<fb;q++){if(a[OP(q)]){if(++run>best)best=run;}else run=0;}
  for(let k=2;k<=6;k++)F[i++]=best>=k?1:0;F[i++]=b[24]/15*best/6;F[i++]=fb/24;const fa=far(a);
  for(let d=1;d<=6;d++){let c=0;for(let p=Math.min(fa,23);p>=1&&!c;p--)c=can(a,b,p,d,fa)?1:0;F[i++]=c;}
  for(let d=1;d<=6;d++)F[i++]=can(a,b,24,d,fa)?1:0;}
function net(a,b){side(a,b,0);side(b,a,NS);H.set(BH);
  for(let i=0;i<NI;i++){const x=F[i];if(x!==0){const o=i*NH;for(let j=0;j<NH;j++)H[j]+=x*W[o+j];}}
  const r=[0,0,0];for(let j=0;j<NH;j++)if(H[j]<0)H[j]*=.01;
  for(let k=0;k<3;k++){let s=BO[k];for(let j=0;j<NH;j++)s+=H[j]*V[k*NH+j];r[k]=1/(1+Math.exp(-s));}
  r[1]=Math.min(r[1],r[0]);r[2]=Math.min(r[2],1-r[0]);return r;}
const eq=o=>2*o[0]-1+o[1]-o[2];
const flip=o=>[1-o[0],o[2],o[1]];
// outcome probabilities [win, win mars, lose mars] for the side that just moved (a)
function after(a,b){if(a[0]===15)return[1,b[0]===0?1:0,0];return flip(net(b,a));}
function after2(a,b){if(a[0]===15)return after(a,b);const s=[0,0,0];
  for(let i=1;i<=6;i++)for(let j=i;j<=6;j++){const w=i===j?1/36:2/36,g=gen(b,a,i,j);let be=-9,bo;
    for(const n of g.list){const o=after(n.a,a),e=eq(o);if(e>be){be=e;bo=o;}}
    const m=flip(bo);for(let k=0;k<3;k++)s[k]+=w*m[k];}return s;}
/* Rank all legal moves. Every one gets the fast score; the top `width` (and `must`) are re-scored one roll deeper. */
function rank(a,b,d1,d2,opt){opt=opt||{};const g=gen(a,b,d1,d2);
  let L=g.list.map(n=>{const o=after(n.a,b);return{a:n.a,node:n,o,e:eq(o),deep:false};}).sort((x,y)=>y.e-x.e);
  if(opt.deep&&L.length>1){const w=opt.width||5,mk=opt.must?key(opt.must):null;
    const pick=L.filter((x,i)=>i<w&&x.e>L[0].e-.35||(mk&&key(x.a)===mk));
    for(const x of pick){x.o=after2(x.a,b);x.e=eq(x.o);x.deep=true;}
    const rest=L.filter(x=>!x.deep);pick.sort((x,y)=>y.e-x.e);L=pick.concat(rest);}
  for(const x of L)x.path=path(x.node),delete x.node;return{n:g.n,moves:L};}
/* Human-readable properties of a position for side a just after its move. */
function traits(a,b){const t={};let pip=0,pts=0,tower=0,over=0;for(let p=1;p<=24;p++){pip+=p*a[p];if(a[p]){pts++;if(p<24){tower=Math.max(tower,a[p]);over+=Math.max(0,a[p]-3);}}}
  t.pip=pip;t.head=a[24];t.points=pts;t.tower=tower;t.over=over;t.off=a[0];t.home=0;for(let p=0;p<=6;p++)t.home+=a[p];
  let run=0,best=0;const fb=far(b);t.wall=[];for(let q=1;q<fb;q++){if(a[OP(q)]){if(++run>best){best=run;t.wall=[];for(let k=q-run+1;k<=q;k++)t.wall.push(OP(k));}}else run=0;}t.prime=best;
  // average share of pips each side will be unable to use on its next roll
  const lost=(x,y)=>{let s=0;for(let i=1;i<=6;i++)for(let j=i;j<=6;j++){const w=i===j?1:2,g=gen(x,y,i,j);let used=0;
      if(i===j)used=g.n*i;else used=g.n===2?i+j:g.n===1?g.only:0;s+=w*((i===j?4*i:i+j)-used);}return s/36;};
  t.oppLost=lost(b,a);
  t.myLost=lost(a,b);
  t.headOpen=0;for(let d=1;d<=6;d++)if(!b[OP(24-d)])t.headOpen++;
  t.q2=0;for(let p=13;p<=18;p++)if(a[p])t.q2++;t.q3=0;for(let p=7;p<=12;p++)if(a[p])t.q3++;
  return t;}
G.Engine={load,gen,steps,finalsOf,rank,traits,net,after,after2,eq,flip,key,OP,far,can,apply,okblock,path};
})(typeof self!=='undefined'?self:globalThis);
