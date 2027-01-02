import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {blank,encode,decode} from "../codec.js";
import {view,play,validate} from "../rules.js";
import {moveSchedule,startingMoves} from "../inheritance.js";

const d=JSON.parse(readFileSync(new URL("../data.json",import.meta.url)));
const keys=Object.values(d.catalog.species);
const xp=(key,level)=>d.curves[d.species[key].growth][level];
const learned=p=>view(p,d).steps.filter(x=>x.kind==="learn");
function start(key,level=5,end=100) {
  const form=d.species[key], species=keys.indexOf(key);
  return {...blank("demo","Study",d,null),species,starter:species,
    ability:Object.values(d.catalog.abilities).indexOf(form.abilities[0]),
    xp:xp(key,level),xp_total:xp(key,end),moves:startingMoves(form)};
}

// Frozen synthetic source and reply from d5a86a3, before the extra prompts.
const source="BVN0dWR5ggWW7gHaxAlIqAEABCE3bqQDAIIF~demo";
const legacy="BVN0dWR5dNrECdrECcioAQAEIc0CbqQDAIIFAQI~demo";

test("a pending ID uses the new prompts and its previously submitted reply still validates",()=>{
  assert.equal(encode(validate(source,legacy,d)),legacy);
  const p=decode(source,d);
  assert.equal(encode(p),source);
  assert.deepEqual(learned(p).map(e=>[e.at,d.moves[e.v].name]),[
    [30,"Icicle Spear"],[32,"Razor Shell"],[36,"Iron Defense"],
    [40,"Ice Beam"],[44,"Shell Smash"],[48,"Hydro Pump"]
  ]);
  const choices=[0,0,0,0,2,0];
  assert.throws(()=>play(p,d,null,[2]));
  const reply=play(p,d,null,choices);
  const result=validate(source,reply,d);
  assert.equal(encode(result),reply);
  assert.equal(d.moves[result.moves[1]].name,"Shell Smash");
  assert.deepEqual(result.choices,choices);
  for(const edit of [q=>q.choices.pop(),q=>q.choices[4]=0,q=>q.moves[1]=85,
    q=>delete q.inheritance,q=>q.choices.push(0)]){
    const q=structuredClone(result); edit(q);
    assert.throws(()=>validate(source,encode(q),d));
  }
  // A legacy return cannot be re-used after this slot adopts the new rules.
  result.xp_total=xp("cloyster",55);
  const next=decode(play(result,d,null,[]),d);
  assert.equal(encode(validate(encode(result),encode(next),d)),encode(next));
  delete next.inheritance;
  assert.throws(()=>validate(encode(result),encode(next),d));
});

test("a compact ID keeps its held item choice, EVs and weekly completion in sync",()=>{
  const p=decode(source,d);
  p.rolls=[{name:"Week 03",row:27,n:1,done:false,
    prizes:[{kind:"item",v:283},{kind:"vitamin",v:1}]}];
  const before=encode(p);
  const answers=[0,0,0,0,2,0,6];
  const reply=play(p,d,null,answers);
  const result=validate(before,reply,d);
  assert.equal(result.item,283);
  assert.equal(result.genes[7],10);
  assert.equal(result.rolls[0].done,true);
  assert.deepEqual(result.rolls[0].prizes,p.rolls[0].prizes);
  assert.equal(result.moves[1],504);
  assert.throws(()=>validate(reply,reply,d));
  assert.throws(()=>validate(before,encode({...result,item:0}),d));
  assert.throws(()=>validate(before,encode({...result,choices:answers.slice(1)}),d));
});

test("no catch-up, known move repeat, early moves or changes to split families",()=>{
  const p=start("cloyster",37,48);
  p.starter=null;
  p.moves=[58,33,55,110];
  assert.deepEqual(learned(p).map(e=>e.at),[44,48]);
  const flame=learned(start("charmander"));
  assert.deepEqual(flame.filter(e=>e.v===53).map(e=>e.at),[30]);
  assert.deepEqual(flame.filter(e=>e.v===394).map(e=>e.at),[62]);
  const sewaddle=learned(start("sewaddle"));
  assert.deepEqual(sewaddle.filter(e=>e.v===564).map(e=>e.at),[31]);
  for(const key of ["eevee","raichu","raichualola","gloom","lilligant","stunfisk"])
    assert.equal(moveSchedule(d,key,null,30),null,key);
  assert.deepEqual(learned(start("raichu",31)),[]);
});

test("a newly selected starter can learn inherited moves in an open slot",()=>{
  const p=blank("demo","Study",d);
  p.xp_total=xp("shellder",32)-xp("shellder",5);
  const starter=keys.indexOf("shellder");
  const events=view(p,d,starter).steps.filter(x=>x.kind==="learn");
  assert.equal(events.at(-1).v,534);
  const choices=events.map((_,i)=>i===events.length-1?5:0);
  const reply=play(p,d,starter,choices);
  assert.equal(validate(encode(p),reply,d).moves.at(-1),534);
});

test("all straight lines match the study and repeated weekly claims never duplicate an offer",()=>{
  const children=new Set(keys.flatMap(k=>d.species[k].evolutions));
  let families=0,stages=0,totals=0,extra=0,improved=0;
  for(const root of keys){
    if(children.has(root) || !d.species[root].evolutions.length) continue;
    const path=[root];
    while(d.species[path.at(-1)].evolutions.length===1)
      path.push(d.species[path.at(-1)].evolutions[0]);
    if(d.species[path.at(-1)].evolutions.length) continue;
    families++;
    for(const key of path){
      stages++;
      let p=start(key);
      const full=learned(p);
      const unique=new Set([...p.moves,...full.map(x=>x.v)]);
      assert.equal(unique.size,p.moves.length+full.length,key);
      if(key===root){
        const plan=moveSchedule(d,key,key,5);
        totals+=full.length;
        const additions=full.filter(e=>!plan.native.has(e.v)).length;
        extra+=additions;
        if(additions) improved++;
      }
      const weekly=[];
      for(let level=10;level<=100;level+=5){
        p.xp_total=xp(key,level);
        const offers=learned(p);
        weekly.push(...offers);
        const result=play(p,d,null,offers.map(()=>0));
        p=validate(encode(p),result,d);
      }
      assert.deepEqual(weekly,full,key);
    }
  }
  assert.deepEqual({families,stages,totals,extra,improved},
    {families:293,stages:684,totals:3587,extra:253,improved:69});
});
