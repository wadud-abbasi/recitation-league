import {choose} from "./journey.js";
// Rows 0–15 are fixed by already-issued IDs. Never draw from them again.
const historical = [
  ["rare", "mint"], ["rare", "item"], ["mint", "item"],
  ["ability", "mint"], ["ability", "item"], ["epic", "special"], ["epic", "mint"],
  ["rare", "rare"], ["rare", "special"], ["special", "mint", "item"],
  ["rare", "mint", "item"], ["ability", "rare"], ["epic", "mint", "item"],
  ["rare", "special", "mint"], ["ability", "rare", "mint"], ["epic", "rare", "item"],
];
// Each entry has a stable wire ID, a ticket count and the prizes before its vitamin.
export const firstCurrentRow = historical.length;
const chart = [
  [30, "rare"],
  [20, "item"],
  [ 7, "epic"],
  [ 6, "mint"],
  [ 4, "ability"],
  [20, "rare", "item"],
  [ 8, "epic", "item"],
  [ 4, "rare", "rare"],
];
export const rows = [...historical, ...chart.map(([, ...kinds])=>kinds)]
  .map(kinds=>[...kinds,"vitamin"]);
const tickets = chart.flatMap(([weight],i)=>Array(weight).fill(firstCurrentRow+i));
export const isChange = kind => kind==="ability" || kind==="mint";
const changes = row => rows[row].some(isChange);
const ordinary = tickets.filter(row=>!changes(row));
export const vitamins = ["HP Up", "Protein", "Iron", "Calcium", "Zinc"];
export const rareItems = ["Focus Sash", "Life Orb", "Leftovers", "Rocky Helmet", "Expert Belt", "Air Balloon"];
export const hasFallback = kind => ["ability", "rare", "epic"].includes(kind);
export function branch(seed,n){
  let h=2166136261;
  for(const c of seed) h=Math.imul(h^c.charCodeAt(0),16777619);
  return (h>>>0)%n;
}
// The ten change tickets are contiguous. Separate paired draws by 10–89
// places, wrapping at 99. Each position still has all 99 tickets equally
// represented, and no pair can land in that block twice.
const gap = tickets.length - ordinary.length;
const offsets = tickets.length - 2*gap + 1;
export const pairCount = tickets.length * offsets;
export function weeklyRows(pair) {
  const first=pair%tickets.length;
  const second=(first+gap+Math.floor(pair/tickets.length))%tickets.length;
  return [tickets[first],tickets[second]];
}
const index = (list, name) => Object.values(list).indexOf(name);
const formOf = (p,d) => d.species[d.catalog.species[p.species]];
const names = (p,d) => formOf(p,d).abilities;
const effective = (d,n) => d.natures[d.catalog.natures[n]].join("/");
const rank = {Common:0, Rare:1, Epic:2};
const moveTier = kind => kind === "epic" ? "Epic" : "Rare";

export function compatible(p,d) {
  const form = formOf(p,d);
  const level = d.curves[form.growth].findLastIndex(x => x <= p.xp);
  const moves = new Set(form.tms);
  const seen = new Set([form]);
  let prev = form;
  while (prev.prevo) {
    prev = d.species[prev.prevo.toLowerCase().replace(/[^a-z0-9]/g, "")];
    if (!prev || seen.has(prev)) break;
    seen.add(prev);
    for (const [at, ids] of Object.entries(prev.learn))
      if (+at <= level) for (const id of ids) moves.add(id);
  }
  return [...moves].filter(id => rank[d.moves[id]?.rarity] > 0);
}

export function evolvedAbility(p,d,next) {
  const before = names(p,d), after = d.species[d.catalog.species[next]].abilities;
  const current = d.catalog.abilities[p.ability];
  const slot = before.H === current ? "H" : before[1] === current ? 1 : 0;
  return index(d.catalog.abilities, after[slot] || after[p.regular ?? 0] || after[0]);
}
function room(p,i) {
  const total = p.genes.slice(6).reduce((a,b) => a+b, 0);
  return Math.max(0, Math.min(10, 252-p.genes[6+i], 510-total));
}
const usable = p => vitamins.map((_,i) => i).filter(i => room(p,i)>0);
const mintOptions = (p,d) => Object.values(d.catalog.natures).map((_,i)=>i)
  .filter(i => effective(d,i) !== effective(d,p.nature));

// Only the workbook draws prizes. Store concrete IDs, including the alternate
// item if the Pokémon evolves or learns a pending move before opening the chest.
export function draw(p,d,name,n,reserved,saved=[]) {
  const week = JSON.stringify([4,p.course,p.owner,name]);
  const seed = week+":"+n;
  let row = weeklyRows(branch(week,pairCount))[n-1];
  // A grade correction can add a group beside an older saved one. Count
  // the offer even if it was passed, completed or temporarily out of view.
  if(changes(row) && [p.rolls,saved].some(rolls=>rolls.some(r=>
      r.name===name && r.n!==n && r.prizes.some(prize=>isChange(prize.kind))))) {
    row=ordinary[branch(seed+":ordinary",ordinary.length)];
  }
  const taken = new Set([p.item]);
  const thisRoll = new Set();
  const moves = new Set([...p.moves,...reserved]);
  const prizes = rows[row].map((kind,i) => {
    const pick = pool => pool[branch(seed+":"+i+":"+kind,pool.length)];
    function item(rare) {
      const pool = Object.values(d.catalog.rewards).filter(x=>x && (!rare || rareItems.includes(x)))
        .map(x=>index(d.catalog.items,x));
      const fresh = pool.filter(x=>!taken.has(x));
      const unique = pool.filter(x=>!thisRoll.has(x));
      const v = pick(fresh.length ? fresh : unique.length ? unique : pool);
      taken.add(v);
      thisRoll.add(v);
      return v;
    }
    if (kind === "item") return {kind,v:item(false)};
    if (kind === "mint") return {kind,v:pick(mintOptions(p,d))};
    if (kind === "vitamin") {
      const options = usable(p);
      return {kind,v:pick(options.length ? options : [0,1,2,3,4])};
    }
    const alt = item(true);
    if (kind === "ability") return {kind,v:index(d.catalog.abilities,names(p,d).H),alt};
    const pool = compatible(p,d).filter(id => !moves.has(id) && d.moves[id].rarity===moveTier(kind));
    const v = pool.length ? pick(pool) : 0;
    moves.add(v);
    return {kind,v,alt};
  });
  return {name,n,row,done:false,prizes};
}

// Protect the earlier roll's moves even if the second entitlement was
// added in a later email. Expire that protection at the next assignment.
export function* pendingRolls(rolls) {
  const protectedMoves=new Map();
  for(const roll of rolls){
    if(!protectedMoves.has(roll.name)) protectedMoves.set(roll.name,new Set());
    const reserved=protectedMoves.get(roll.name);
    if(!roll.done) yield {roll,reserved};
    else for(const {kind,v} of roll.prizes)
      if((kind==="rare" || kind==="epic") && v) reserved.add(v);
  }
}

// Resolve against the actual post-level-up state. Both the display and replay
// call this function; it never mutates the incoming Pokémon.
export function resolvePrize(p,d,prize,reserved,interactive=false) {
  const {kind,v,alt} = prize;
  const substitute = {kind:"special",v:alt};
  if (kind === "ability") {
    const a = names(p,d), current = d.catalog.abilities[p.ability];
    if (!a.H || v<0) return substitute;
    const restore = a.H === current;
    const regular = restore ? p.regular ?? 0 : Number(current === a[1]);
    const target = restore ? a[regular] || a[0] : a.H;
    return {kind,v:index(d.catalog.abilities,target),regular,restore};
  }
  if (kind === "rare" || kind === "epic") {
    if (!v || p.moves.includes(v) || reserved.has(v) || !compatible(p,d).includes(v)
        || d.moves[v].rarity!==moveTier(kind)) return substitute;
    if (interactive) return {kind,v};
    // Only historical automatic replies and the workbook projection use a
    // computed slot. Current students always choose a slot or pass.
    let slot = p.moves.length;
    if (slot===4) {
      const candidates = p.moves.map((id,i)=>({id,i,rank:rank[d.moves[id].rarity] ?? 0}))
        .filter(x=>!reserved.has(x.id) && x.rank<=rank[d.moves[v].rarity])
        .sort((a,b)=>a.rank-b.rank || a.i-b.i);
      if (!candidates.length) return substitute;
      slot = candidates[0].i;
    }
    return {kind,v,slot,previous:p.moves[slot]};
  }
  if (kind === "vitamin") {
    const options = usable(p);
    const stat = options.includes(v) || !options.length ? v : options[v%options.length];
    return {kind,v:stat,amount:room(p,stat)};
  }
  if (kind === "mint" && effective(d,v)===effective(d,p.nature)) {
    const pool = mintOptions(p,d);
    return {kind,v:pool[v%pool.length]};
  }
  return {kind,v};
}

export function needsChoice(kind) {
  return ["rare","epic","ability","mint","item","special"].includes(kind);
}

export function applyPrize(p,event,reserved,answer,interactive=false) {
  const {kind,v} = event;
  switch (kind) {
    case "ability":
      if (answer!==0 && answer!==6) throw Error("Choose Replace or Pass.");
      if (answer===6) {
        p.regular = event.restore ? null : event.regular;
        p.ability = v;
      }
      break;
    case "mint":
      if (interactive && answer!==0 && answer!==6) throw Error("Choose Replace or Pass.");
      if (!interactive || answer===6) p.nature=v;
      break;
    case "vitamin": p.genes[6+v] += event.amount; break;
    case "rare": case "epic":
      if (interactive) p.moves=choose(p.moves,v,answer);
      else p.moves[event.slot] = v;
      reserved.add(v);
      break;
    case "item": case "special":
      if (answer===0) break;
      if (answer!==6 || p.item===v) throw Error("Choose Equip, Swap or Pass.");
      p.item=v;
      break;
    default: throw Error("Unknown reward.");
  }
}
