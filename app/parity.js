const fs=require('fs');require('./assets/engine.js');const E=globalThis.Engine;
const b=fs.readFileSync(process.argv[2]);E.load(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));
let n=0,bad=0,worst=0;for(const l of fs.readFileSync(process.argv[3],'utf8').trim().split('\n')){const r=JSON.parse(l);n++;
 const g=E.gen(r.a,r.b,...r.d);let s=0;for(const x of g.list){let h=7;for(const v of x.a)h=(Math.imul(h,31)+v)>>>0;s=(s+h)>>>0;}
 if(g.list.length!==r.n||g.n!==r.used||s!==r.sum)bad++;const o=E.net(r.a,r.b);for(let k=0;k<3;k++)if(k==0)worst=Math.max(worst,Math.abs(o[k]-r.o[k]));
 // the step UI must reach exactly the legal finals
 if(n%9===0){const tot=r.d[0]===r.d[1]?4:2,left=tot===4?Array(4).fill(r.d[0]):r.d.slice(),f=E.finalsOf(g,tot);const seen=new Set(),fin=new Set();
  (function go(a,left){const k=E.key(a)+left.join();if(seen.has(k))return;seen.add(k);const st=E.steps(a,r.b,left,r.a[24],g.lim,f);if(!st.length){fin.add(E.key(a));return;}
   for(const s of st){const q=left.slice();q.splice(q.indexOf(s.d),1);go(s.a,q);}})(r.a,left);
  if(fin.size!==g.list.length||g.list.some(x=>!fin.has(E.key(x.a)))){bad++;console.log('step mismatch',l)}}}
console.log({n,bad,worst});
let t=Date.now(),c=0;for(const l of fs.readFileSync(process.argv[3],'utf8').trim().split('\n').slice(0,60)){const r=JSON.parse(l);E.rank(r.a,r.b,...r.d,{deep:true});c++;}console.log('deep rank ms',(Date.now()-t)/c);
