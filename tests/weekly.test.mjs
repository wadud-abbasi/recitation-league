import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {blank,encode,decode} from "../codec.js";
import {draw,weeklyRows,pairCount,rows,firstCurrentRow,isChange,needsChoice} from "../rewards.js";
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
  assert.deepEqual(rows.slice(firstCurrentRow).map(k=>k.join("+")),[
    "rare+vitamin","item+vitamin","epic+vitamin","mint+vitamin","ability+vitamin",
    "rare+item+vitamin","epic+item+vitamin","rare+rare+vitamin"
  ]);
  assert.equal(pairCount,7920);
  const counts=[Array(8).fill(0),Array(8).fill(0)];
  for(let i=0;i<pairCount;i++) {
    const pair=weeklyRows(i);
    assert(pair.flatMap(row=>rows[row]).filter(isChange).length<=1);
    pair.forEach((row,n)=>counts[n][row-firstCurrentRow]++);
  }
  const expected=[30,20,7,6,4,20,8,4].map(tickets=>tickets*80);
  assert.deepEqual(counts,[expected,expected]);
});

test("all eight groups round-trip and validate at both thresholds",()=>{
  for(let row=firstCurrentRow;row<rows.length;row++)for(const n of [1,2]){
    const [p,r]=example(row,n);
    for(let i=1;i<=n;i++) p.rolls.push(draw(p,dex,r.name,i,new Set()));
    assert.deepEqual(p.rolls.at(-1),r);
    assert(p.rolls.reduce((sum,x)=>sum+changes(x),0)<=1);
    const source=encode(p);
    assert.deepEqual(decode(source,dex),p);
    assert.deepEqual(decode(encode(p,{legacy:true}),dex),p);
    const answers=p.rolls.flatMap(x=>x.prizes.filter(v=>needsChoice(v.kind)).map(()=>0));
    const reply=play(p,dex,null,answers),result=validate(source,reply,dex);
    assert.equal(result.genes.slice(6).reduce((a,b)=>a+b,0),n*10);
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
  for(const target of [19,20]){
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
  for(const row of [19,20]){
    const [p,offer]=example(row);
    p.rolls=[offer];
    const source=encode(p);
    assert.throws(()=>play(p,dex,null,[]));
    const accepted=validate(source,play(p,dex,null,[6]),dex);
    const key=row===19?"nature":"ability";
    assert.equal(accepted[key],offer.prizes[0].v);
    assert.notEqual(accepted[key],p[key]);
    accepted.choices=[];
    assert.throws(()=>validate(source,encode(accepted),dex));
  }
});
