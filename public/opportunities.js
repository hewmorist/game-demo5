/* Jennifer's public-information tactical hints. No concealed hands or DDS input. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;root.DailyBridgeOpportunities=api;})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
const names=["spades","hearts","diamonds","clubs"],letters="23456789TJQKA";
function findFinesse(visible,plays,turn,trick,legal,trump,declarer){
 if(declarer%2!==0||!visible||!visible.dummy||!visible.south)return null;
 // A finesse needs a low card in the hand on lead and an AQ tenace opposite.
 // Only suggest when the low lead is currently legal; no guesses about the king.
 if(trick.length)return null;
 const from=turn===2?visible.south:turn===0?visible.dummy:null;
 const to=turn===2?visible.dummy:turn===0?visible.south:null;
 if(!from||!to)return null;
 const seen=new Set(plays.map(x=>x.c.id));
 for(let s=0;s<4;s++){
  const target=to.filter(c=>c.s===s),source=from.filter(c=>c.s===s);
  const has=r=>target.some(c=>c.r===letters.indexOf(r));
  const king= s*13+letters.indexOf("K");
  if(has("A")&&has("Q")&&!has("K")&&!seen.has(king)&&source.some(c=>c.r<=7)&&legal.some(c=>c.s===s&&c.r<=7)){
   return {kind:"finesse",suit:s,text:"There may be a "+names[s]+" finesse: we could lead a low "+names[s].slice(0,-1)+" toward the A–Q in the other hand. If the missing king is held by the defender who plays before the queen, the queen may win. It's a possibility, not a certainty."};
  }
 }
 return null;
}
function findOpportunity(context){
 const {visible,plays,turn,trick,legal,trump,declarer}=context;
 return findFinesse(visible,plays,turn,trick,legal,trump,declarer);
}
return {findOpportunity};
});