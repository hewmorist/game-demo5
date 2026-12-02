/* Public-information card tracker for Daily Bridge.
   Only cards played and the player's visible cards are inputs.
   No access to hidden hands or double-dummy data. */
(function(root,factory){
 const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;
 root.DailyBridgeTracker=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
 "use strict";
 const suitNames=["spades","hearts","diamonds","clubs"],honors=["A","K","Q","J"];
 function analyze(plays,visibleHands){
   const played=[new Set(),new Set(),new Set(),new Set()];
   const visible=[new Set(),new Set(),new Set(),new Set()];
   const voids=Array.from({length:4},()=>new Set());
   const events=[];
   let led=null,position=0;
   for(const x of plays){
     if(!x||!x.c||!Number.isInteger(x.p)||x.p<0||x.p>3||x.c.s<0||x.c.s>3)continue;
     if(position===0)led=x.c.s;
     else if(x.c.s!==led&&!voids[x.p].has(led)){
       voids[x.p].add(led);events.push({seat:x.p,suit:led});
     }
     played[x.c.s].add(x.c.r);position=(position+1)%4;
   }
   for(const c of (visibleHands||[]).flat())if(c&&c.s>=0&&c.s<4)visible[c.s].add(c.r);
   const suits=suitNames.map((name,s)=>{
     const unseenHonors=honors.filter(r=>!played[s].has("23456789TJQKA".indexOf(r))&&!visible[s].has("23456789TJQKA".indexOf(r)));
     return {name,played:played[s].size,remaining:13-played[s].size,
       unknown:13-new Set([...played[s],...visible[s]]).size,
       unseenHonors};
   });
   return {suits,voids:voids.map(x=>[...x].map(s=>suitNames[s])),events,totalPlayed:plays.length};
 }
 return {analyze};
});
