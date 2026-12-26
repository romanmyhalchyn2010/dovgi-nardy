'use strict';
/* Turns engine numbers into Ukrainian explanations. Every statement is computed from the two positions compared. */
const Coach=(()=>{const E=Engine;
const pl=(n,a,b,c)=>{const m=n%10,h=n%100;return m===1&&h!==11?a:m>=2&&m<=4&&(h<12||h>14)?b:c;};
const sh=n=>n+' '+pl(n,'шашка','шашки','шашок');
const pt=n=>n+' '+pl(n,'пункт','пункти','пунктів');
const f1=x=>x.toFixed(1).replace('.',',');
const pc=x=>{const v=x*100;return (v>0&&v<1?'<1':v>99&&v<100?'>99':Math.round(v))+'%';};
const THEMES={head:'Голова',wall:'Загородження',press:'Тиск на суперника',free:'Свобода ходу',spread:'Розстановка',race:'Дім і виведення',mars:'Марс'};
const ADVICE={head:'Поки шлях із голови відкритий, шукай хід, що знімає з неї шашку.',
 wall:'Перед кожним ходом шукай, чи можна подовжити ряд зайнятих пунктів перед шашками суперника.',
 press:'Дивись не лише на свої шашки: порахуй, які числа на кубиках ти забираєш у суперника.',
 free:'Залишай собі запасні ходи на великі числа, особливо на 5 і 6.',
 spread:'Не складай високих веж: три шашки на пункті зазвичай досить.',
 race:'Наприкінці не витрачай очки всередині дому, поки не всі шашки в ньому.',
 mars:'У поганій позиції стеж, щоб устигнути зняти хоча б одну шашку.'};
const grades=[[.02,'best','Найкращий хід','good'],[.05,'ok','Добрий хід','good'],[.1,'inacc','Неточність','warn'],[.2,'err','Помилка','bad'],[9,'blun','Груба помилка','bad']];
const grade=l=>{const g=grades.find(x=>l<x[0]);return{id:g[1],name:g[2],cls:g[3]};};
/* reasons why position x is better than y (same side, same opponent) */
function compare(x,y,b,ox,oy){const X=E.traits(x,b),Y=E.traits(y,b),r=[];const add=(th,w,t)=>r.push({th,w,t});
  const contact=E.far(x)+E.far(b)>24;
  let d=X.off-Y.off;if(d>0)add('race',d*1.5,`Знято ${X.off} ${pl(X.off,'шашку','шашки','шашок')} замість ${Y.off}.`);
  d=X.head-Y.head;if(d<0)add('head',-d*(contact?1.3:.5),`На голові лишається ${sh(X.head)}, а не ${Y.head}.`);
  if(contact){d=X.prime-Y.prime;if(d>0&&X.prime>=3)add('wall',d*(X.prime>=4?1.6:1),`Перед суперником стоїть ряд із ${X.prime} пунктів поспіль (${X.wall.slice().sort((p,q)=>q-p).join(', ')}), а не з ${Y.prime}.`);
   d=X.oppLost-Y.oppLost;if(d>.25)add('press',d*1.3,`Суперникові тісніше: з наступного кидка він утратить у середньому ${f1(X.oppLost)} очка замість ${f1(Y.oppLost)}.`);
   d=X.myLost-Y.myLost;if(d<-.25)add('free',-d*1.3,`Більше свободи: на такій розстановці кидок пропадає в середньому на ${f1(X.myLost)} очка, а не на ${f1(Y.myLost)}.`);
   d=X.q3-Y.q3;if(d>0)add('wall',d*.6,`Більше зайнятих пунктів у третій чверті (7–12), просто перед головою суперника: ${X.q3} замість ${Y.q3}.`);
   d=X.q2-Y.q2;if(d>0)add('spread',d*.4,`Більше опорних пунктів у другій чверті (13–18): ${X.q2} замість ${Y.q2}.`);}
  d=X.points-Y.points;if(d>0)add('spread',d*(contact?.55:.2),`Шашки займають ${pt(X.points)}, а не ${Y.points}.`);
  d=X.over-Y.over;if(d<0)add('spread',-d*.35,`Менше зайвих шашок у вежах: найвища має ${sh(X.tower)}${X.tower!==Y.tower?`, а не ${Y.tower}`:''}.`);
  d=X.home-Y.home;if(d>0&&!contact)add('race',d,`У домі вже ${sh(X.home)}, а не ${Y.home}.`);
  if(ox&&oy){d=ox[1]-oy[1];if(d>.04)add('mars',d*12,`Вищі шанси виграти марсом: ${pc(ox[1])} проти ${pc(oy[1])}.`);
   d=oy[2]-ox[2];if(d>.04)add('mars',d*12,`Менший ризик програти марсом: ${pc(ox[2])} проти ${pc(oy[2])}.`);}
  return r.sort((p,q)=>q.w-p.w);}
function sq(p,mine){return mine?p:E.OP(p);}
function notation(path,mine){if(!path.length)return 'пропуск';const s=[],u=path.slice();
  while(u.length){let c=u.shift(),from=c.p,to=c.p-c.d,i;while(to>0&&(i=u.findIndex(x=>x.p===to))>=0){to-=u[i].d;u.splice(i,1);}
    s.push(sq(from,mine)+(to>0?'→'+sq(to,mine):' зняти'));}
  const m=new Map();for(const x of s)m.set(x,(m.get(x)||0)+1);return[...m].map(([k,n])=>k+(n>1?' ×'+n:'')).join(', ');}
return{compare,grade,notation,pc,f1,pl,sh,THEMES,ADVICE};})();
