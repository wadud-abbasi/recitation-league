import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {blank,encode,decode} from "../codec.js";
import {draw,weeklyRows,pairCount,rows,firstDoublesRow,isChange,needsChoice,resolvePrize,rewardTier,weeklyPair} from "../rewards.js";
import {play,validate} from "../rules.js";

const dex=JSON.parse(readFileSync(new URL("../data.json",import.meta.url)));
const index=(k,v)=>Object.values(dex.catalog[k]).indexOf(v);
function pokemon(owner="demo") {
  return {...blank(owner,"Practice",dex,null),species:index("species","pikachu"),
    xp:125000,xp_total:125000,ability:index("abilities","Static"),moves:[84,98,86,21]};
}
const changes=roll=>roll.prizes.filter(x=>isChange(x.kind)).length;
function example(row,n=1,name="Week 04") {
  for(let i=0;i<5000;i++) {
    const p=pokemon("sample"+i);
    const r=draw(p,dex,name,n,new Set());
    if(r.row===row) return [p,r];
  }
  throw Error("Unable to draw group "+row);
}

test("both group positions follow the approved chart and share one change limit",()=>{
  assert.deepEqual(rows.slice(firstDoublesRow).map(k=>k.join("+")),[
    "rare+item","epic+item","rare+vitamin","item+vitamin","rare","ability","mint","rare+rare"
  ]);
  assert.equal(pairCount,5100);
  let vitamins=0, abilities=0, mints=0;
  const counts=[Array(8).fill(0),Array(8).fill(0)];
  for(let i=0;i<pairCount;i++) {
    const pair=weeklyRows(i);
    assert(pair.flatMap(row=>rows[row]).filter(isChange).length<=1);
    const prizes=pair.flatMap(row=>rows[row]);
    assert(prizes.filter(k=>k==="vitamin").length<=1);
    vitamins+=Number(prizes.includes("vitamin"));
    abilities+=Number(prizes.includes("ability"));
    mints+=Number(prizes.includes("mint"));
    pair.forEach((row,n)=>counts[n][row-firstDoublesRow]++);
  }
  assert.equal(vitamins/pairCount,.50);
  assert.equal(abilities/pairCount,.14);
  assert.equal(mints/pairCount,.10);
  const expected=[35,15,15,10,10,7,5,3].map(tickets=>tickets*51);
  assert.deepEqual(counts,[expected,expected]);
});

test("all eight groups round-trip and validate at both thresholds",()=>{
  for(let row=firstDoublesRow;row<rows.length;row++)for(const n of [1,2]){
    const [p,r]=example(row,n);
    for(let i=1;i<=n;i++) p.rolls.push(draw(p,dex,r.name,i,new Set()));
    assert.deepEqual(p.rolls.at(-1),r);
    assert(p.rolls.reduce((sum,x)=>sum+changes(x),0)<=1);
    const source=encode(p);
    assert.deepEqual(decode(source,dex),p);
    assert.deepEqual(decode(encode(p,{legacy:true}),dex),p);
    const answers=p.rolls.flatMap(x=>x.prizes.filter(v=>needsChoice(v.kind)).map(()=>0));
    const reply=play(p,dex,null,answers),result=validate(source,reply,dex);
    const doses=p.rolls.filter(r=>r.prizes.some(x=>x.kind==="vitamin")).length;
    assert.equal(result.genes.slice(6).reduce((a,b)=>a+b,0),doses*10);
    assert.equal(result.nature,p.nature);
    assert.equal(result.ability,p.ability);
    assert(result.rolls.every(x=>x.done));
    assert.throws(()=>validate(reply,reply,dex));
    result.genes[6]+=10;
    assert.throws(()=>validate(source,encode(result),dex));
  }
});

test("legacy layouts retain their original bytes and decisions",()=>{
  // Synthetic inputs generated before the new chart was introduced.
  const simple="BERlbW-aBMjQB8jQBwi7AQAEVGJWFQEHV2VlayAwMYFV~test";
  assert.equal(encode(decode(simple,dex)),simple);
  const expanded="BERlbW-aBMjQB8jQBwi7AQAEVGJWFQACAAAQB1dlZWsgMDEAzQFYCAUHV2VlayAwMgEKaf8BBQdXZWVrIDAzAgalAQUHV2VlayAwNANhCRACB1dlZWsgMDUEYaEBpQEDB1dlZWsgMDYF8QFppgEEB1dlZWsgMDcGjwJYCgEHV2VlayAwOAfXAaEBwAOJAgEHV2VlayAwOQjiBFhqBQdXZWVrIDEwCVkXaQEHV2VlayAxMQrdBKUBCpcCAwdXZWVrIDEyC2Fp1wGlAQIHV2VlayAxMwy3AQkZ_wEEB1dlZWsgMTQNkQQJpgEFAQdXZWVrIDE1DmEJ4gSJAg8FB1dlZWsgMTYPcqUB6AFprQEC~test";
  const compact="AAMERGVtb5oEyNAHyNAHCLsBAARUYlYVAAAQAGZ4SEgAmYiCyRCmL5DCosCDDOMQEzjW6LcBFCZBEi0FisskJlZYk8BsKc6jQdgQ4DbMOfLiyDmIAQ~test";
  const original=decode(expanded,dex);
  assert.equal(encode(original,{legacy:true}),expanded);
  assert.equal(encode(original),compact);
  assert.deepEqual(decode(compact,dex),original);
  const old="AAMIUHJhY3RpY2WaBMjQB8jQBwi7AQAEVGJWFQAAAhIMYRBXqSIE~sample37";
  const p=decode(old,dex);
  const reply=play(p,dex,null,[0,6,0,0]);
  assert.equal(validate(old,reply,dex).nature,p.rolls[0].prizes[1].v);
  p.rolls.push(draw(p,dex,"Week 05",1,new Set()));
  assert.deepEqual(decode(encode(p),dex),p);
});

test("an earlier offer still counts after passing, completion or a grade correction",()=>{
  const old=decode("AAMERGVtb5oEyNAHyNAHCLsBAARUYlYVAAAQAGZ4SEgAmYiCyRCmL5DCosCDDOMQEzjW6LcBFCZBEi0FisskJlZYk8BsKc6jQdgQ4DbMOfLiyDmIAQ~test",dex);
  for(const target of [30,29]){
    const [p,second]=example(target,2);
    for(const previous of [old.rolls[0],old.rolls[4]])for(const done of [false,true]){
      const first={...previous,name:second.name,n:1,done};
      const corrected=draw(p,dex,second.name,2,new Set(),[first]);
      assert.equal(changes(corrected),0);
      const restored={...p,rolls:[first]};
      assert.deepEqual(draw(restored,dex,second.name,2,new Set()),corrected);
      assert.throws(()=>decode(encode({...p,rolls:[first,second]}),dex));
      assert.throws(()=>decode(encode({...p,rolls:[second,first]}),dex));
      restored.rolls.push(corrected);
      assert.deepEqual(decode(encode(restored),dex),restored);
      const earlierWeek={...first,name:"Week 03"};
      assert.deepEqual(draw(p,dex,second.name,2,new Set(),[earlierWeek]),second);
    }
  }
});

test("new changes require an explicit, verifiable choice",()=>{
  for(const row of [30,29]){
    const [p,offer]=example(row);
    p.rolls=[offer];
    const source=encode(p);
    assert.throws(()=>play(p,dex,null,[]));
    const accepted=validate(source,play(p,dex,null,[6]),dex);
    const key=row===30?"nature":"ability";
    assert.equal(accepted[key],offer.prizes[0].v);
    assert.notEqual(accepted[key],p[key]);
    accepted.choices=[];
    assert.throws(()=>validate(source,encode(accepted),dex));
  }
});

test("a saved vitamin blocks a new one in either order, even after a grade drop",()=>{
  const legacy=decode("AAQERGVtb5oEyNAHyNAHCLsBAARUYlYVAAAIKkBBYkQCSA6BTAdQwgxUYZQOi5RQcIVJjAY~test",dex);
  for(const n of [1,2])for(const row of [26,27]){
    const [p,offer]=example(row,n);
    const other={...legacy.rolls[0],name:offer.name,n:3-n,done:true};
    const corrected=draw(p,dex,offer.name,n,new Set(),[other]);
    assert(!corrected.prizes.some(x=>x.kind==="vitamin"));
    for(const rolls of [[offer,other],[other,offer]]){
      assert.throws(()=>decode(encode({...p,rolls}),dex));
    }
    assert.deepEqual(decode(encode({...p,rolls:[other,corrected]}),dex).rolls,[other,corrected]);
  }
});

test("older prizes use the original tier for acceptance and automatic replacement",()=>{
  const source="AAQERGVtb5oEyNAHyNAHCLsBAARUYlYVAAAIKkBBYkQCSA6BTAdQwgxUYZQOi5RQcIVJjAY~test";
  const p=decode(source,dex);
  assert.equal(encode(p),source);
  const roll=p.rolls.at(-1), prize=roll.prizes[0];
  assert.equal(prize.v,609);
  assert.equal(rewardTier(dex,609), "Epic");
  assert.equal(rewardTier(dex,609,roll.row), "Rare");
  assert.equal(resolvePrize(p,dex,prize,new Set(),true,roll.row).kind,"rare");
  assert.equal(resolvePrize(p,dex,prize,new Set(),true).kind,"special");
  p.rolls=[{...roll,row:31}];
  assert.throws(()=>decode(encode(p),dex));
  // Under the automatic editor, Thunder was protected from a Rare replacement.
  p.moves=[87,214,203,156];
  assert.equal(resolvePrize(p,dex,prize,new Set(),false,1).slot,1);
  assert.equal(rewardTier(dex,214,1),"Rare");
  assert.equal(rewardTier(dex,214),"Common");
});

test("eleven-week schedules approximate one in five without an ability ticket",()=>{
  let missed=0;
  for(let i=0;i<10000;i++){
    let seen=false;
    for(let w=1;w<=11;w++){
      const week=JSON.stringify([4,"Practice","sample"+i,"Week "+String(w).padStart(2,"0")]);
      if(weeklyRows(weeklyPair(week)).some(r=>rows[r].includes("ability"))) seen=true;
    }
    if(!seen)missed++;
  }
  assert(missed>1700 && missed<2100);
});

test("doubles ratings distinguish damage, speed control and targeted setup",()=>{
  const tiers=Object.fromEntries(Object.values(dex.moves).map(m=>[m.name,m.rarity]));
  for(const [tier,names] of Object.entries({
    Common:["Flame Wheel","Fire Fang","Harden","Work Up","Sleep Talk"],
    Rare:["Blaze Kick","Iron Defense","Fake Tears","Coaching","String Shot","After You"],
    Epic:["Flare Blitz","Heat Wave","Nuzzle","Tailwind","Nasty Plot","Wide Guard"]
  }))for(const name of names)assert.equal(tiers[name],tier,name);
  assert.equal(Object.keys(tiers).length,833);
});
