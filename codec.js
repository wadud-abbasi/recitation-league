// Portable student state. Only the workbook's local replay authorizes a change.
import {rows, firstCurrentRow, firstDoublesRow, rewardTier, isChange, hasFallback, vitamins, rareItems} from "./rewards.js?v=doubles-1";
import {canPack, packRewards, unpackRewards} from "./compact.js?v=doubles-1";
const utf8 = new TextEncoder(), text = new TextDecoder("utf-8",{fatal:true});
// Counts through 2048 were valid in all previous versions. This bit tags
// the level-up schedule only when the choice sequence changes.
const inheritedMoves = 4096;
const defaults = [31,31,31,31,31,31,0,0,0,0,0,0];
export function check(ok){if(!ok) throw Error("Invalid Poke ID or unavailable choice.");}
// Fixed order for the optional type bitmask. Never derive wire indexes from the menu.
export const starterTypes = Object.freeze([
  "Bug","Dark","Dragon","Electric","Fairy","Fighting","Fire","Flying","Ghost",
  "Grass","Ground","Ice","Normal","Poison","Psychic","Rock","Steel","Water"
]);
export const starterDefaults = Object.freeze({
  maxBaseTotal:400, basicOnly:true, legendary:false, mythical:false, allowedTypes:Object.freeze([])
});
function ruleBits(rules) {
  const {maxBaseTotal,basicOnly,legendary,mythical}=rules;
  check(Number.isInteger(maxBaseTotal) && maxBaseTotal>=1 && maxBaseTotal<=1023);
  check([basicOnly,legendary,mythical].every(x=>typeof x==="boolean"));
  return maxBaseTotal*8 + Number(basicOnly) + 2*Number(legendary) + 4*Number(mythical);
}
export function blank(owner, course, data, starterRules = starterDefaults) {
  return {owner,course,starterRules,species:1023,nature:Object.values(data.catalog.natures).indexOf("Hardy"),
    ability:0,item:0,moves:[],genes:[...defaults],rolls:[],regular:null,xp:0,xp_total:0,prizes:[],choices:[],starter:null};
}
export function encode(p,{legacy=false}={}){
  const packed=!legacy && canPack(p);
  // Preserve the original bytes until the first new group is added.
  const extended=p.rolls?.some(r=>r.row>=firstCurrentRow);
  const rowBits=extended?5:4;
  const bytes=[];
  function num(n){
    check(Number.isSafeInteger(n)&&n>=0&&n<=0xffffffff);
    while(n>=128){bytes.push(128|(n&127)); n=Math.floor(n/128);}
    bytes.push(n);
  }
  function word(s){const b=utf8.encode(s);check(b.length>0 && b.length<=1024);num(b.length);bytes.push(...b);}
  check(/^[a-zA-Z0-9._%+-]{1,64}$/.test(p.owner));
  // No historical ID starts with zero (a course name is never empty).
  if(packed) bytes.push(0,extended?4:3);
  word(p.course);
  num(p.species);num(p.xp);num(p.xp_total);
  const custom=p.genes.some((x,i)=>x!==defaults[i]);
  const decisions=p.choices.length>0 || p.inheritance;
  check(p.choices.length<=2048 && (!p.inheritance || p.species!==1023));
  bytes.push(p.nature|(custom?32:0)|(p.starter!=null?64:0)|(decisions?128:0));
  if(custom && packed) {
    const mask=p.genes.reduce((m,x,i)=>m | ((x!==defaults[i])<<i),0);
    num(mask);
    p.genes.forEach((x,i)=>{if(mask & (1<<i))bytes.push(x);});
  } else if(custom)bytes.push(...p.genes);
  if(p.species!==1023){
    num(p.ability);num(p.item);
    bytes.push(p.moves.length);for(const m of p.moves)num(m);
  }
  num(p.prizes.length);
  for(const r of p.prizes){
    if(packed)num(Number(r.name.slice(5)));else word(r.name);
    bytes.push(r.item|(r.itemDone?32:0)|(r.tmDone?64:0)|(r.tm?128:0));
    if(r.tm)num(r.tm);
  }
  if(p.starter!=null)num(p.starter);
  if(decisions){
    num(p.choices.length+(p.inheritance?inheritedMoves:0));
    let v=0,n=0;
    for(const x of p.choices){
      check(Number.isInteger(x)&&x>=0&&x<=6);v|=x<<n;n+=3;
      if(n>=8){bytes.push(v&255);v>>=8;n-=8;}
    }
    if(n)bytes.push(v);
  }
  // Null forms alone carry a starter policy. No suffix means a legacy ID.
  if (p.starterRules) {
    check(p.species===1023);
    num(ruleBits(p.starterRules));
    const types=p.starterRules.allowedTypes??[];
    check(Array.isArray(types)&&types.every(type=>starterTypes.includes(type)));
    if(types.length) num(types.reduce((mask,type)=>mask | (1<<starterTypes.indexOf(type)),0));
  }
  // Only selected Pokémon can carry the versioned extension. An empty
  // extension is omitted so existing IDs keep their exact byte representation.
  if(packed) {
    check(p.species!==1023);
    num((p.regular ?? -1)+1);
    num(p.rolls.length);
    packRewards(p,bytes,check,rowBits);
  } else if (p.rolls?.length || p.legacyBag?.length || p.regular!=null) {
    check(p.species!==1023);
    num(extended?4:2);
    num((p.regular ?? -1)+1);
    // Retain old IDs byte-for-byte until the next confirmed training result.
    num(p.legacyBag?.length || 0);
    for(const id of p.legacyBag || []) num(id);
    num(p.rolls.length);
    for(const roll of p.rolls) {
      word(roll.name);
      num(roll.row | ((roll.n-1)<<rowBits) | (Number(roll.done)<<(rowBits+1)));
      for(const prize of roll.prizes) {
        num(prize.v+1);
        if(hasFallback(prize.kind)) num(prize.alt);
      }
    }
  }
  check(bytes.length<=6000);
  return btoa(String.fromCharCode(...bytes)).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"")+"~"+p.owner;
}
export function decode(code,data){
  check(code.length<8200 && /^[A-Za-z0-9_-]+~[A-Za-z0-9._%+-]{1,64}$/.test(code));
  const [content,owner]=code.split("~");
  const b=Uint8Array.from(atob(content.replaceAll("-","+").replaceAll("_","/")),c=>c.charCodeAt(0));
  let i=0;
  function byte(){check(i<b.length);return b[i++];}
  function num(){let n=0;for(let j=0;j<5;j++){const x=byte();n+=(x&127)*2**(7*j);if(x<128)return n;}check(false);}
  function word(){const n=num();check(n>0&&n<=1024&&i+n<=b.length);i+=n;return text.decode(b.slice(i-n,i));}
  const packed=b[0]===0;
  let version;
  if(packed){byte();version=byte();check(version===3 || version===4);}
  const p=blank(owner,word(),data,null);
  p.species=num();p.xp=num();p.xp_total=num();
  const flags=byte();p.nature=flags&31;
  check(data.catalog.natures[p.nature]);
  if(flags&32){
    const mask=packed?num():4095;
    check(mask<=4095);
    p.genes=defaults.map((value,j)=>{
      const x=mask&(1<<j)?byte():value;
      check(x<=(j<6?31:252));
      return x;
    });
  }
  if(p.species!==1023){
    p.ability=num();p.item=num();
    check(data.catalog.species[p.species]&&data.catalog.abilities[p.ability]&&data.catalog.items[p.item]!=null);
    const n=byte();check(n>=1&&n<=4);
    for(let j=0;j<n;j++){const m=num();check(data.moves[m]&&!p.moves.includes(m));p.moves.push(m);}
  }
  const count=num();check(count<=512);
  for(let j=0;j<count;j++){
    const name=packed?"Week "+String(num()).padStart(2,"0"):word();
    const f=byte(), item=f&31,tm=f&128?num():0;
    check(data.catalog.rewards[item]!=null&&(!tm||data.moves[tm]));
    p.prizes.push({name,item,tm,itemDone:!!(f&32),tmDone:!!(f&64)});
  }
  if(flags&64)p.starter=num();
  if(flags&128){
    let n=num();
    if(n>=inheritedMoves){p.inheritance=true;n-=inheritedMoves;}
    check(n<=2048);
    let v=0,k=0;
    for(let j=0;j<n;j++){if(k<3){v|=byte()<<k;k+=8;}p.choices.push(v&7);v>>=3;k-=3;}
  }
  if(p.species===1023 && i<b.length){
    const rules=num();
    const mask=i<b.length?num():0;
    check(mask<2**starterTypes.length);
    p.starterRules={maxBaseTotal:Math.floor(rules/8), basicOnly:!!(rules&1), legendary:!!(rules&2), mythical:!!(rules&4),
      allowedTypes:starterTypes.filter((_,index)=>mask & (1<<index))};
  }
  if(p.species!==1023 && i<b.length) {
    if(!packed){version=num();check(version===2 || version===4);}
    const rowBits=version===4?5:4;
    const slot=num();
    check(slot<=2);
    if(slot) p.regular=slot-1;
    const validItems = new Set(Object.values(data.catalog.rewards).filter(Boolean));
    const isRare = v => rareItems.includes(data.catalog.items[v]);
    if(!packed) {
      const size=num();
      check(size<=2048);
      if(size) p.legacyBag=[];
      for(let j=0;j<size;j++) {
        const id=num();
        check(validItems.has(data.catalog.items[id]));
        p.legacyBag.push(id);
      }
    }
    const length=num(), seen=new Set();
    const stream=packed?unpackRewards(byte,check,rowBits):null;
    const changeWeeks=new Map(), vitaminWeeks=new Map();
    check(length<=1024);
    for(let j=0;j<length;j++){
      let name,row,n,done;
      if(packed) ({name,row,n,done}=stream.header());
      else {
        name=word();
        const bits=num();
        check(bits<2**(rowBits+2));
        row=bits & ((1<<rowBits)-1);
        n=1+((bits>>rowBits)&1);
        done=!!(bits>>(rowBits+1));
      }
      const key=JSON.stringify([name,n]);
      check(!seen.has(key));
      seen.add(key);
      check(rows[row]);
      // Historical groups can contain multiple changes. Never add a new
      // change to such a week, in either serialization order.
      if(rows[row].some(isChange)){
        const current=row>=firstCurrentRow;
        check(!changeWeeks.has(name) || (!current && !changeWeeks.get(name)));
        changeWeeks.set(name,current);
      }
      // Keep two old vitamins valid, including on mixed legacy formats.
      if(rows[row].includes("vitamin")){
        const capped=row>=firstDoublesRow;
        check(!vitaminWeeks.has(name) || (!capped && !vitaminWeeks.get(name)));
        vitaminWeeks.set(name,capped);
      }
      const prizes=rows[row].map(kind=>{
        const v=packed?stream.value(kind):num()-1;
        if(kind==="mint") check(data.catalog.natures[v]);
        if(kind==="vitamin") check(vitamins[v]);
        if(kind==="item" || kind==="special")
          check(validItems.has(data.catalog.items[v]) && (row>=firstCurrentRow || isRare(v)===(kind==="special")));
        if(!hasFallback(kind)) return {kind,v};
        const alt=packed?stream.fallback():num();
        check(isRare(alt));
        if(kind==="ability") check(v===-1 || data.catalog.abilities[v]);
        else check(v===0 || rewardTier(data,v,row)===(kind==="epic"?"Epic":"Rare"));
        return {kind,v,alt};
      });
      p.rolls.push({name,n,row,done,prizes});
    }
  }
  check(i===b.length&&encode(p,{legacy:!packed})===code);
  return p;
}
