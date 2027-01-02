import { starterKeys, replyStarterKeys } from "./starters.js?v=roster-2";
import {check,encode,decode} from "./codec.js?v=moves-1";
import {startingMoves,moveSchedule} from "./inheritance.js";
import {choose,stats} from "./journey.js";
import {firstCurrentRow,branch,evolvedAbility,resolvePrize,applyPrize,pendingRolls,needsChoice} from "./rewards.js?v=doubles-1";
export {branch};
export function view(s,d,starter=null){
  return buildView(s,d,starter,starterKeys);
}
function buildView(s,d,starter,allowed,inherit=true){
  const keys=Object.values(d.catalog.species), abilities=Object.values(d.catalog.abilities);
  const p=structuredClone(s);
  if(p.species===1023){
    check(Number.isInteger(starter) && allowed(d,p.starterRules).includes(keys[starter]));
    delete p.starterRules;
    p.species=starter;p.starter=starter;
    const form=d.species[keys[starter]];
    p.ability=abilities.indexOf(form.abilities[0]);
    p.moves=startingMoves(form);
    // A pending partner can already have the shared starter allowance.
    const start=d.curves[form.growth][5];
    p.xp_total+=Math.max(0,start-p.xp);
    p.xp=start;
  }
  let key=keys[p.species], form=d.species[key];
  const curve=d.curves[form.growth],level=curve.findLastIndex(x=>x<=p.xp);
  check(level>=5);
  const steps=[],seen=new Set(p.moves);
  let finalAbility=p.ability, currentSpecies=p.species;
  const plan=inherit && curve[level+1]<=p.xp_total
    ? moveSchedule(d,key,keys[p.starter],level) : null;
  function learn(at,moves,inherited=false){
    for(const v of moves||[])if(!seen.has(v)){
      seen.add(v);
      // A passed native move can otherwise reappear after a weekly reload.
      if(plan && plan.native.get(v)<at) {
        p.inheritance=true;
        continue;
      }
      if(inherited) p.inheritance=true;
      steps.push({kind:"learn",at,v});
    }
  }
  for(let at=level+1;at<=100&&curve[at]<=p.xp_total;at++){
    learn(at,form.learn[at]);
    const evos=form.evolutions.filter(k=>d.species[k]);
    const target=evos.length ? evos[branch(p.owner+":"+key,evos.length)] : null;
    if(target && at>=d.species[target].at){
      key=target;form=d.species[key];
      const next=keys.indexOf(key);
      finalAbility=evolvedAbility({species:currentSpecies,ability:finalAbility,regular:p.regular},d,next);
      currentSpecies=next;
      steps.push({kind:"evolve",at,v:next,ability:finalAbility});
      learn(at,form.learn[0]);learn(at,form.learn[at]);
    }
    if(plan) learn(at,plan.extra.get(at),true);
  }
  for(const r of p.prizes){
    if(r.item&&!r.itemDone)steps.push({kind:"item",at:r.name,v:Object.values(d.catalog.items).indexOf(d.catalog.rewards[r.item])});
    if(r.tm&&!r.tmDone)steps.push({kind:"tm",at:r.name,v:r.tm});
  }
  return {...p,exp:p.xp,level,steps,remaining:Math.max(0,p.xp_total-p.xp),
    finalAbility,finalSpecies:currentSpecies};
}
export function play(source,d,starter,answers){
  return replay(source,d,starter,answers,true,starterKeys);
}
function replay(source,d,starter,answers,interactive,allowed,verifyPrevious=false,inherit=true){
  const p=buildView(source,d,starter,allowed,inherit);
  if(interactive) delete p.legacyBag;
  let i=0;
  for(const step of p.steps){
    if(step.kind==="evolve"){p.species=step.v;continue;}
    if(step.kind==="tm"&&p.moves.includes(step.v))continue;
    const a=answers[i++];check(Number.isInteger(a));
    if(step.kind==="item"){
      check(a===0||(a===6&&p.item!==step.v));if(a)p.item=step.v;
    }else p.moves=choose(p.moves,step.v,a);
  }
  for(const r of p.prizes){r.itemDone=!!r.item;r.tmDone=!!r.tm;}
  p.ability=p.finalAbility;p.xp=Math.max(p.xp,p.xp_total);
  // Earlier compact replies confirmed every mint without a separate choice.
  // Every other offer (including a fallback item) takes exactly one answer.
  const fixedMints=verifyPrevious && interactive && answers.length-i===
    p.rolls.filter(r=>!r.done).reduce((n,r)=>n+r.prizes.filter(x=>x.kind!=="mint" && needsChoice(x.kind)).length,0);
  for(const {roll,reserved} of pendingRolls(p.rolls)) {
    for(const prize of roll.prizes) {
      const event=resolvePrize(p,d,prize,reserved,interactive,roll.row);
      // Verify already-issued automatic replies using their historical bytes.
      if(!interactive && (event.kind==="special" || event.kind==="item")) {
        if(p.item) (p.legacyBag??=[]).push(event.v);
        else p.item=event.v;
        continue;
      }
      const decision=interactive ? needsChoice(event.kind) : event.kind==="ability";
      const answer=fixedMints && event.kind==="mint" ? 6 : decision?answers[i++]:undefined;
      applyPrize(p,event,reserved,answer,interactive);
    }
    roll.done=true;
  }
  check(i===answers.length);
  p.choices=answers;
  return encode(p);
}
export function validate(source,code,d){
  const s=decode(source,d),p=decode(code,d);
  const result=encode(p);
  check(encode(s)!==result && s.owner===p.owner && s.course===p.course);
  check(s.species===1023 || s.xp<s.xp_total || s.rolls.some(r=>!r.done) || s.prizes.some(r=>r.item&&!r.itemDone||r.tm&&!r.tmDone));
  // A reply created before inheritance must replay its original prompts.
  // Once a slot uses the new schedule it cannot revert to the old rules.
  check(!s.inheritance || p.inheritance);
  const historical=!p.inheritance && s.rolls.every(r=>r.row<firstCurrentRow);
  const automatic=historical && s.rolls.some(r=>!r.done) && code===encode(p,{legacy:true}) &&
    source===encode(s,{legacy:true}) && (code!==result || p.legacyBag?.length);
  const expected=replay(s,d,p.starter,p.choices,!automatic,replyStarterKeys,historical,!!p.inheritance);
  check(expected===result);
  return p;
}
export function summary(p,d){
  if(p.species===1023)return null;
  const key=d.catalog.species[p.species],form=d.species[key],temperament=d.catalog.natures[p.nature];
  const level=d.curves[form.growth].findLastIndex(x=>x<=p.xp);
  return {name:form.name,sprite:form.spriteid,types:form.types,level,xp:p.xp,temperament,ability:d.catalog.abilities[p.ability],
    item:d.catalog.items[p.item],evs:p.genes.slice(6),moves:p.moves.map(m=>d.moves[m].name),stats:stats({...p,form,level,temperament},d)};
}
