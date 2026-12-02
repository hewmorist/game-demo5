// Adapter for Emscripten MODULARIZE=1 ES6 output built by GitHub Actions.
const suits={S:0,H:1,D:2,C:3,N:4};
const ranks="--23456789TJQKA";
export async function createDDS(){
  const {default: makeModule}=await import("./dds-native.mjs");
  const mod=await makeModule({locateFile:path=>new URL(path,import.meta.url).href});
  const solve=mod.cwrap("bridge_dds_solve","number",["number","number","number","number","number","number","number"]);
  return {async solve(position){
    const {hands,trump,turn,trick=[]}=position;
    if(!Array.isArray(hands)||hands.length!==4||!(trump in suits)||!Number.isInteger(turn)||turn<0||turn>3||trick.length>3)
      throw new Error("Invalid DDS position");
    const leader=(turn-trick.length+4)%4;
    const masks=new Uint32Array(16), ts=new Int32Array(3),tr=new Int32Array(3);
    const seen=new Set();
    const parse=card=>{
      if(typeof card!=="string"||card.length!==2||!(card[0] in suits)||card[0]==="N"||ranks.indexOf(card[1])<2)
        throw new Error("Invalid card "+card);
      if(seen.has(card))throw new Error("Duplicate card "+card);
      seen.add(card);
      return [suits[card[0]],ranks.indexOf(card[1])];
    };
    hands.forEach((hand,p)=>hand.forEach(card=>{
      const [s,r]=parse(card);masks[p*4+s]|=1<<r;
    }));
    trick.forEach((play,i)=>{
      if(play.seat!==(leader+i)%4)throw new Error("Invalid partial-trick seat order");
      const [s,r]=parse(play.card);ts[i]=s;tr[i]=r;
    });
    if(seen.size%4!==0)throw new Error("Invalid remaining card count");
    const a=mod._malloc(12),b=mod._malloc(12),c=mod._malloc(64),d=mod._malloc(224);
    try{
      // The build explicitly exports these heap views. Re-read them after
      // native execution in case ALLOW_MEMORY_GROWTH replaces the buffer.
      if(!mod.HEAP32 || !mod.HEAPU32)
        throw new Error("DDS WebAssembly heap views not exported");
      mod.HEAP32.set(ts,a>>2);mod.HEAP32.set(tr,b>>2);
      mod.HEAPU32.set(masks,c>>2);
      const status=solve(suits[trump],leader,trick.length,a,b,c,d);
      if(status!==1)throw new Error("Native DDS returned status "+status);
      const output=Array.from(mod.HEAP32.subarray(d>>2,(d>>2)+56));
      const choices=[];
      for(let i=0;i<output[2];i++){
        const s=output[4+i],r=output[17+i];
        if(s<0||s>3||r<2||r>14)throw new Error("Invalid DDS result card");
        choices.push({card:"SHDC"[s]+ranks[r],value:output[43+i],equals:output[30+i]});
      }
      return {exact:true,choices,nodes:output[1]};
    }finally{mod._free(a);mod._free(b);mod._free(c);mod._free(d);}
  }};
}
