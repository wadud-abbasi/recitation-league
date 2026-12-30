// Compact Poke IDs. These are fixed catalog IDs in wire order, independent of display
// order. Every prize (including its fallback) is explicit. No random draws here.
const rare = [105, 165, 161, 265, 88, 9];
const items = [...rare, 283, 334, 250, 35, 204, 336, 278, 339, 153, 193, 289,
  172, 333, 189, 104, 236, 274, 219, 164, 254];

export function canPack(p) {
  const weekly = r => /^Week (?!00)[0-9]{2}$/.test(r.name);
  return !p.legacyBag?.length && p.rolls?.length > 0 && p.rolls.every(weekly) && p.prizes.every(weekly);
}

function writer(bytes, check) {
  let buffer=0, used=0;
  function put(value,width) {
    check(Number.isInteger(value) && value>=0 && value<2**width);
    buffer |= value << used;
    used += width;
    while (used>=8) {
      bytes.push(buffer & 255);
      buffer >>>= 8;
      used -= 8;
    }
  }
  return {put, finish() {if (used) bytes.push(buffer);}};
}
function reader(byte) {
  let buffer=0, used=0;
  return width=>{
    while (used<width) {
      buffer |= byte() << used;
      used += 8;
    }
    const result=buffer & ((1<<width)-1);
    buffer >>>= width;
    used-=width;
    return result;
  };
}

// 0 = next week's first set, 1 = same week's second set. Other dates
// carry the absolute week number so skipped weeks and corrections survive.
export function packRewards(p,bytes,check,rowBits) {
  const {put,finish}=writer(bytes,check);
  let week=0, ability;
  for(const roll of p.rolls) {
    const next=Number(roll.name.slice(5));
    if(next===week+1 && roll.n===1) put(0,2);
    else if(next===week && roll.n===2) put(1,2);
    else {
      put(2,2);
      put(next,7);
      put(roll.n-1,1);
    }
    week=next;
    put(roll.row,rowBits);
    put(Number(roll.done),1);
    for(const {kind,v,alt} of roll.prizes) {
      switch(kind) {
        case "vitamin": put(v,3); break;
        case "mint": put(v,5); break;
        case "item": put(items.indexOf(v),5); break;
        case "special": put(rare.indexOf(v),3); break;
        case "ability":
          put(Number(ability===v),1);
          if(ability!==v) put(v+1,9);
          ability=v;
          put(rare.indexOf(alt),3);
          break;
        case "rare": case "epic":
          put(v,10);
          put(rare.indexOf(alt),3);
          break;
        default: check(false);
      }
    }
  }
  finish();
}

export function unpackRewards(byte,check,rowBits) {
  const take=reader(byte);
  let week=0, ability;
  return {
    header(){
      const tag=take(2);
      check(tag!==3);
      if(tag===0) week++;
      if(tag===2) week=take(7);
      check(week>=1 && week<=99);
      const n=tag===2?take(1)+1:tag+1;
      const row=take(rowBits), done=!!take(1);
      return {name:"Week "+String(week).padStart(2,"0"),n,row,done};
    },
    value(kind){
      switch(kind) {
        case "vitamin": return take(3);
        case "mint": return take(5);
        case "item": return items[take(5)];
        case "special": return rare[take(3)];
        case "ability":
          if(!take(1)) ability=take(9)-1;
          return ability;
        case "rare": case "epic": return take(10);
        default: check(false);
      }
    },
    fallback:()=>rare[take(3)],
  };
}
