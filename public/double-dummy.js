/* Jennifer's exact, perfect-information endgame solver.
   Returns null beyond maxCards; never labels heuristic play as optimal. */
(function(){
"use strict";
function solve(hands, trick, turn, trump, targetSide, maxCards=12){
 const count=hands.reduce((n,h)=>n+h.length,0);
 if(count+trick.length>maxCards||count===0)return null;
 const memo=new Map(),work=hands.map(h=>h.slice());
 function winner(t){
  const led=t[0].c.s;let best=t[0];
  for(let i=1;i<t.length;i++){
   const x=t[i];
   if((x.c.s===best.c.s&&x.c.r>best.c.r)||
      (x.c.s===trump&&best.c.s!==trump)||
      (best.c.s!==trump&&best.c.s!==led&&x.c.s===led))best=x;
  }
  return best.p;
 }
 function options(p,t){
  const h=work[p];if(!t.length)return h;
  const follow=h.filter(c=>c.s===t[0].c.s);
  return follow.length?follow:h;
 }
 function visit(p,t){
  if(work.every(h=>h.length===0)&&!t.length)return 0;
  const key=p+"|"+t.map(x=>x.p+":"+x.c.id).join(",")+"|"+work.map(h=>h.map(c=>c.id).sort((a,b)=>a-b).join(",")).join("/");
  if(memo.has(key))return memo.get(key);
  const maximizing=p%2===targetSide;
  let best=maximizing?-Infinity:Infinity;
  for(const card of options(p,t)){
   const idx=work[p].indexOf(card);work[p].splice(idx,1);
   const next=[...t,{p,c:card}];
   let value;
   if(next.length===4){
    const w=winner(next);
    value=(w%2===targetSide?1:0)+visit(w,[]);
   }else value=visit((p+1)%4,next);
   work[p].splice(idx,0,card);
   best=maximizing?Math.max(best,value):Math.min(best,value);
  }
  memo.set(key,best);return best;
 }
 const opts=options(turn,trick),maximize=turn%2===targetSide;
 let best=maximize?-Infinity:Infinity,chosen=null,choices=[];
 for(const card of opts){
  const idx=work[turn].indexOf(card);work[turn].splice(idx,1);
  const next=[...trick,{p:turn,c:card}];
  let value;
  if(next.length===4){
   const w=winner(next);value=(w%2===targetSide?1:0)+visit(w,[]);
  }else value=visit((turn+1)%4,next);
  work[turn].splice(idx,0,card);
  choices.push({card,value});
  if(chosen===null||(maximize?value>best:value<best)){best=value;chosen=card}
 }
 return {chosen,guaranteedTricks:best,choices,exact:true,positions:memo.size};
}
window.JenniferDoubleDummy={solve};
})();