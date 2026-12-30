import { starterKeys } from "./starters.js";
import {check,encode,decode} from "./codec.js?v=rolls-2";
import {choose,stats} from "./journey.js";
import {branch,evolvedAbility,resolvePrize,applyPrize,pendingRolls} from "./rewards.js";
export {branch};
export function view(s,d,starter=null){
  const keys=Object.values(d.catalog.species), abilities=Object.values(d.catalog.abilities);
  const p=structuredClone(s);
  if(p.species===1023){
    check(Number.isInteger(starter) && starterKeys(d,p.starterRules).includes(keys[starter]));
    delete p.starterRules;
    p.species=starter;p.starter=starter;
    const form=d.species[keys[starter]];
    p.ability=abilities.indexOf(form.abilities[0]);
    p.moves=[...new Set([1,2,3,4,5].flatMap(l=>form.learn[l]||[]))].slice(-4);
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
  function learn(at,l){
    for(const v of form.learn[l]||[])if(!seen.has(v)){
      steps.push({kind:"learn",at,v});seen.add(v);
    }
  }
  for(let at=level+1;at<=100&&curve[at]<=p.xp_total;at++){
    learn(at,at);
    const evos=form.evolutions.filter(k=>d.species[k]);
    if(!evos.length)continue;
    const target=evos[branch(p.owner+":"+key,evos.length)];
    if(at<d.species[target].at)continue;
    key=target;form=d.species[key];
    const next=keys.indexOf(key);
    finalAbility=evolvedAbility({species:currentSpecies,ability:finalAbility,regular:p.regular},d,next);
    currentSpecies=next;
    steps.push({kind:"evolve",at,v:next,ability:finalAbility});
    learn(at,0);learn(at,at);
  }
  for(const r of p.prizes){
    if(r.item&&!r.itemDone)steps.push({kind:"item",at:r.name,v:Object.values(d.catalog.items).indexOf(d.catalog.rewards[r.item])});
    if(r.tm&&!r.tmDone)steps.push({kind:"tm",at:r.name,v:r.tm});
  }
  return {...p,exp:p.xp,level,steps,remaining:Math.max(0,p.xp_total-p.xp),
    finalAbility,finalSpecies:currentSpecies};
}
export function play(source,d,starter,answers){
  const p=view(source,d,starter);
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
  for(const {roll,reserved} of pendingRolls(p.rolls)) {
    for(const prize of roll.prizes) {
      const event=resolvePrize(p,d,prize,reserved);
      applyPrize(p,event,reserved,event.kind==="ability"?answers[i++]:undefined);
    }
    roll.done=true;
  }
  check(i===answers.length);
  p.choices=answers;
  return encode(p);
}
export function validate(source,code,d){
  const s=decode(source,d),p=decode(code,d);
  check(source!==code && s.owner===p.owner && s.course===p.course);
  check(s.species===1023 || s.xp<s.xp_total || s.rolls.some(r=>!r.done) || s.prizes.some(r=>r.item&&!r.itemDone||r.tm&&!r.tmDone));
  check(play(s,d,p.starter,p.choices)===code);
  return p;
}
export function summary(p,d){
  if(p.species===1023)return null;
  const key=d.catalog.species[p.species],form=d.species[key],temperament=d.catalog.natures[p.nature];
  const level=d.curves[form.growth].findLastIndex(x=>x<=p.xp);
  return {name:form.name,sprite:form.spriteid,types:form.types,level,xp:p.xp,temperament,ability:d.catalog.abilities[p.ability],
    item:d.catalog.items[p.item],bag:p.bag.map(i=>d.catalog.items[i]),evs:p.genes.slice(6),moves:p.moves.map(m=>d.moves[m].name),stats:stats({...p,form,level,temperament},d)};
}
