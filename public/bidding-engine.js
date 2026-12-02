/* Daily Bridge bidding engine v0.1.
   Deterministic, browser-compatible, no DDS and no dependencies.
   Simplified five-card-major natural system; NOT full Standard American.
   Hands: {N:[ "SA","S2",... ], E:..., S:..., W:...} or PBN suit strings
   (e.g. {S:"AK32",H:"Q73",D:"J82",C:"T64"}).
*/
(function(root,factory){
  const api=factory();
  if(typeof module==="object" && module.exports) module.exports=api;
  root.DailyBridgeBidding=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
  "use strict";
  const seats=["N","E","S","W"], suits=["C","D","H","S","N"];
  const value={A:4,K:3,Q:2,J:1};
  function parseHand(hand){
    if(Array.isArray(hand)){
      const o={S:"",H:"",D:"",C:""};
      for(const card of hand){const s=card[0],r=card.slice(1).toUpperCase();if(!o.hasOwnProperty(s)||!r)throw Error("Invalid card");o[s]+=r;}
      hand=o;
    }
    const h={};for(const s of "SHDC")h[s]=(hand[s]||"").toUpperCase().replace(/10/g,"T");
    if(Object.values(h).reduce((n,x)=>n+x.length,0)!==13)throw Error("Each hand must contain 13 cards");
    return h;
  }
  function evaluate(hand){
    const h=parseHand(hand);
    const lengths=Object.fromEntries("SHDC".split("").map(s=>[s,h[s].length]));
    const hcp=Object.values(h).join("").split("").reduce((n,r)=>n+(value[r]||0),0);
    const shape=Object.values(lengths).sort((a,b)=>b-a).join("-");
    const balanced=["4-3-3-3","4-4-3-2","5-3-3-2"].includes(shape);
    return {hcp,lengths,balanced,shape};
  }
  function rank(bid){return bid.level*5+suits.indexOf(bid.strain);}
  function legalBid(bid,history){
    if(bid.type==="pass")return true;
    if(bid.type!=="bid"||!Number.isInteger(bid.level)||bid.level<1||bid.level>7||!suits.includes(bid.strain))return false;
    const previous=history.filter(x=>x.type==="bid").at(-1);
    return !previous||rank(bid)>rank(previous);
  }
  function bid(level,strain){return {type:"bid",level,strain};}
  function pass(){return {type:"pass"};}
  function lowest(strain,history,minLevel=1){
    for(let level=minLevel;level<=7;level++){const b=bid(level,strain);if(legalBid(b,history))return b;}
    return pass();
  }
  function partner(seat){return seats[(seats.indexOf(seat)+2)%4];}
  function side(seat){return "NS".includes(seat)?"NS":"EW";}
  function keycards(hand,trump){
    const h=parseHand(hand);
    return "SHDC".split("").reduce((n,s)=>n+(h[s].includes("A")?1:0),0)+(h[trump].includes("K")?1:0);
  }
  function staymanCalls(history,seat){
    const calls=history.filter(call=>call.type==="bid");
    const first=calls[0];
    if(first?.level!==1||first.strain!=="N"||calls.some(call=>side(call.seat)!==side(seat)))return [];
    const ask=calls[1];
    if(ask&&(ask.seat!==partner(first.seat)||ask.level!==2||ask.strain!=="C"))return [];
    return calls;
  }
  function staymanConvention(call,history){
    if(call.type!=="bid"||call.level!==2)return null;
    const calls=staymanCalls(history,call.seat);
    if(calls.length===1&&call.seat===partner(calls[0].seat)&&call.strain==="C")return "stayman";
    if(calls.length===2&&call.seat===calls[0].seat&&"DHS".includes(call.strain))return "stayman-reply";
    return null;
  }
  function staymanBid(e,seat,history){
    const calls=staymanCalls(history,seat),[opening,,reply,raise]=calls;
    if(!opening)return null;
    const responder=partner(opening.seat);
    const major=["H","S"].find(strain=>e.lengths[strain]>=4);
    if(calls.length===1&&seat===responder&&major&&e.hcp>=8){
      return {...bid(2,"C"),convention:"stayman"};
    }
    if(calls.length===2&&seat===opening.seat){
      return {...bid(2,major||"D"),convention:"stayman-reply"};
    }
    if(reply?.level!==2||reply.seat!==opening.seat||!"DHS".includes(reply.strain))return null;
    if(calls.length===3&&seat===responder){
      if("HS".includes(reply.strain)&&e.lengths[reply.strain]>=4){
        return lowest(reply.strain,history,e.hcp>=10?4:3);
      }
      const longMajor=["S","H"].find(strain=>strain!==reply.strain&&e.lengths[strain]>=5);
      if(longMajor&&e.hcp>=10)return lowest(longMajor,history,3);
      return lowest("N",history,e.hcp>=10?3:2);
    }
    if(calls.length===4&&seat===opening.seat&&raise.seat===responder&&raise.level===3&&
       "HS".includes(reply.strain)&&raise.strain===reply.strain){
      return e.hcp>=16?lowest(reply.strain,history,4):pass();
    }
    // A new major at the three level shows five cards and game-going strength.
    if(calls.length===4&&seat===opening.seat&&raise.seat===responder&&raise.level===3&&
       "HS".includes(raise.strain)&&raise.strain!==reply.strain){
      return e.lengths[raise.strain]>=3?lowest(raise.strain,history,4):lowest("N",history,3);
    }
    if(calls.length===5&&seat===responder&&raise.seat===responder&&raise.level===3&&
       "HS".includes(raise.strain)&&raise.strain!==reply.strain&&
       calls[4].seat===opening.seat&&calls[4].level===3&&calls[4].strain==="N")return pass();
    if(calls.length===4&&seat===opening.seat&&raise.seat===responder&&raise.level===2&&raise.strain==="N"){
      return e.hcp>=16?lowest("N",history,3):pass();
    }
    return null;
  }
  // Simplified RKCB 3014: 5C=0/3, 5D=1/4, 5H=2 without trump Q,
  // 5S=2 with trump Q. This is deliberately a limited uncontested auction.
  function choose(hand,seat,history){
    const e=evaluate(hand), own=side(seat);
    const last=history.filter(x=>x.type==="bid").at(-1);
    const allied=history.filter(x=>x.type==="bid"&&side(x.seat)===own);
    const enemy=history.filter(x=>x.type==="bid"&&side(x.seat)!==own);
    const first=allied[0];
    // A deliberately conservative baseline: no competitive overcalls yet.
    if(!last){
      // Rule of 20 for first/second seat: HCP plus the two longest suits.
      // Require at least 10 HCP; retain the conservative 12-HCP threshold
      // in third/fourth seat until those opening styles are tested separately.
      const suitLengths=Object.values(e.lengths).sort((a,b)=>b-a);
      const ruleOf20=history.length<2&&e.hcp>=10&&e.hcp+suitLengths[0]+suitLengths[1]>=20;
      if(e.hcp<12&&!ruleOf20)return pass();
      if(e.balanced&&e.hcp>=15&&e.hcp<=17)return bid(1,"N");
      if(e.lengths.S>=5||e.lengths.H>=5){
        const major=e.lengths.S>=e.lengths.H?"S":"H";
        return bid(1,major);
      }
      return bid(1,e.lengths.D>=4&&e.lengths.D>=e.lengths.C?"D":"C");
    }
    if(!first||enemy.length)return pass();
    const stayman=staymanBid(e,seat,history);
    if(stayman)return stayman;
    const lastAlly=allied.at(-1);
    const asking=allied.find(x=>x.level===4&&x.strain==="N");
    if(asking&&lastAlly===asking&&asking.seat===partner(seat)){
      const tr=allied.find(x=>"SH".includes(x.strain))?.strain;
      if(tr){
        const n=keycards(hand,tr),q=parseHand(hand)[tr].includes("Q");
        if(n===0||n===3)return bid(5,"C");
        if(n===1||n===4)return bid(5,"D");
        return bid(5,q?"S":"H");
      }
    }
    if(asking&&asking.seat===seat&&lastAlly!==asking&&lastAlly.level===5&&["C","D","H","S"].includes(lastAlly.strain)){
      const tr=allied.find(x=>"SH".includes(x.strain))?.strain;
      if(tr){
        const own=keycards(hand,tr);
        const options=lastAlly.strain==="C"?[0,3]:lastAlly.strain==="D"?[1,4]:[2];
        const plausible=options.filter(n=>own+n<=5);
        const confirmed=plausible.length===1&&own+plausible[0]>=4;
        return lowest(tr,history,confirmed?6:5);
      }
    }
    const opening=first;
    if(opening.seat===partner(seat)&&allied.length===1){
      if(opening.strain==="N"){
        if(e.hcp>=10&&e.balanced)return lowest("N",history,3);
        if(e.hcp>=8&&e.balanced)return lowest("N",history,2);
        return pass();
      }
      const fit=e.lengths[opening.strain]+(opening.strain==="S"||opening.strain==="H"?5:3);
      if("SH".includes(opening.strain)&&fit>=8){
        if(e.hcp>=12&&e.hcp<=16&&e.lengths[opening.strain]>=4)return lowest(opening.strain,history,3);
        if(e.hcp>=12)return lowest(opening.strain,history,4);
        if(e.hcp>=10)return lowest(opening.strain,history,3);
        // Long trump support and shortness add distributional value.
        const support=e.hcp+(e.lengths[opening.strain]>=5?2:0)+
          Object.entries(e.lengths).filter(([s])=>s!==opening.strain)
            .reduce((n,[,length])=>n+(length===0?3:length===1?2:length===2?1:0),0);
        if(e.hcp>=6||support>=8)return lowest(opening.strain,history,2);
      }
      // Show a four-card (or longer) major over a minor before considering 1NT.
      // A balanced hand may still have a valuable 4-4 or 5-4 major fit.
      const major=["S","H"].find(s=>e.lengths[s]>=4&&s!==opening.strain);
      if(e.hcp>=6&&"CD".includes(opening.strain)&&major)return lowest(major,history);
      if(e.hcp>=13&&e.balanced)return lowest("N",history,3);
      if(e.hcp>=6&&e.balanced)return lowest("N",history,1);
      if(e.hcp>=6&&major)return lowest(major,history);
      return pass();
    }
    // Opener's rebid after a single response: raise an agreed major to game
    // with sufficient combined expected strength, otherwise accept the contract.
    if(opening.seat===seat&&allied.length===2){
      const response=allied[1];
      // When responder introduces a major after our minor opening, support
      // a known four-card major with four of our own. Avoid a speculative
      // game bid on ordinary opening values.
      if("CD".includes(opening.strain)&&"SH".includes(response.strain)&&response.level===1&&e.lengths[response.strain]>=4){
        if(e.hcp>=19)return lowest(response.strain,history,4);
        if(e.hcp>=16)return lowest(response.strain,history,3);
        return lowest(response.strain,history,2);
      }
      if("SH".includes(opening.strain)&&response.strain===opening.strain&&response.level===3&&e.hcp>=20&&keycards(hand,opening.strain)>=2)
        return lowest("N",history,4);
      if("SH".includes(opening.strain)&&response.strain===opening.strain){
        if(response.level===2&&e.hcp>=18)return lowest(opening.strain,history,4);
        if(response.level===3&&e.hcp>=15)return lowest(opening.strain,history,4);
      }
      // A strong six-card major should not be abandoned after a 1NT response.
      // A jump rebid invites game, leaving responder to judge the fit.
      if(response.strain==="N"&&response.level===1&&"SH".includes(opening.strain)&&e.lengths[opening.strain]>=6){
        if(e.hcp>=16)return lowest(opening.strain,history,3);
        return lowest(opening.strain,history,2);
      }
      if(response.strain==="N"&&response.level===1&&e.balanced&&e.hcp>=18)return lowest("N",history,3);
      return pass();
    }
    // Responder: after opener shows a strong six-card major with a jump rebid,
    // two-card support completes an eight-card fit. Game is reasonable with
    // constructive values; weak responders may pass the invitation.
    if(opening.seat===partner(seat)&&allied.length===3){
      const rebid=allied[2];
      // Following a simple major raise, invite game with substantial extras;
      // accept a three-level invitation only with a strong responding hand.
      if("CD".includes(opening.strain)&&"SH".includes(allied[1].strain)&&rebid.strain===allied[1].strain&&rebid.seat===partner(seat)){
        if(rebid.level===2&&e.hcp>=13)return lowest(rebid.strain,history,4);
        if(rebid.level===2&&e.hcp>=11)return lowest(rebid.strain,history,3);
        if(rebid.level===3&&e.hcp>=10)return lowest(rebid.strain,history,4);
      }
      if("SH".includes(opening.strain)&&rebid.seat===partner(seat)&&rebid.strain===opening.strain&&rebid.level===3){
        if(e.lengths[opening.strain]>=2&&e.hcp>=7)return lowest(opening.strain,history,4);
      }
    }
    return pass();
  }
  function auction(hands,dealer="N"){
    if(!seats.includes(dealer))throw Error("Invalid dealer");
    const history=[];let i=seats.indexOf(dealer),passes=0,contract=null;
    for(let turn=0;turn<100;turn++){
      const seat=seats[i],choice=choose(hands[seat],seat,history);
      if(!legalBid(choice,history))throw Error("Engine made illegal bid");
      history.push({seat,...choice});
      if(choice.type==="pass")passes++;else{passes=0;contract={...choice,seat};}
      if((contract&&passes===3)||(!contract&&passes===4))break;
      i=(i+1)%4;
    }
    if(history.length>=100)throw Error("Auction did not terminate");
    if(!contract)return {history,contract:null,declarer:null};
    const winningSide=side(contract.seat);
    const declarer=history.find(x=>x.type==="bid"&&x.strain===contract.strain&&side(x.seat)===winningSide).seat;
    return {history,contract:{level:contract.level,strain:contract.strain,side:winningSide},declarer};
  }
  return {evaluate,choose,auction,legalBid,parseHand,staymanConvention};
});
