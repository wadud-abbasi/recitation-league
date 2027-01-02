// Build schedules from the editor's forward evolution links. The cache is
// per catalog and contains no student data or decisions.
const catalogs = new WeakMap();

export function startingMoves(form) {
  const ids = [1,2,3,4,5].flatMap(level => form.learn[level] || []);
  return [...new Set(ids)].slice(-4);
}

function straightLines(species) {
  const children = new Set(Object.values(species).flatMap(f => f.evolutions));
  const lines = new Map();
  for (const root of Object.keys(species)) {
    if (children.has(root) || !species[root].evolutions.length) continue;
    const line = [root];
    while (true) {
      const next = species[line.at(-1)].evolutions;
      if (!next.length) {
        for (const key of line) lines.set(key, line);
        break;
      }
      // A split anywhere, even before this form, excludes the entire family.
      if (next.length !== 1 || !species[next[0]] || line.includes(next[0])) break;
      line.push(next[0]);
    }
  }
  return lines;
}

// Reserve all native offers through level 100, including the outgoing stage's
// last move and the arriving stage's evolution and same-level moves. Only
// then fill gaps. An earlier stage must never advance a later native offer.
function schedule(species,line,start) {
  let stage = line.indexOf(start);
  const native = new Map(startingMoves(species[start]).map(id => [id,5]));
  const candidates = new Map(), stages = [];
  stages[5] = start;
  function reserve(key,level,at) {
    for (const id of species[key].learn[level] || [])
      if (!native.has(id)) native.set(id,at);
  }
  for (let at=6; at<=100; at++) {
    reserve(line[stage],at,at);
    const next = line[stage+1];
    if (next && at>=species[next].at) {
      stage++;
      reserve(next,0,at);
      reserve(next,at,at);
    }
    stages[at] = line[stage];
    for (let j=stage-1; j>=0; j--) {
      for (const id of species[line[j]].learn[at] || [])
        if (!candidates.has(id)) candidates.set(id,at);
    }
  }
  const extra = new Map();
  for (const [id,at] of candidates) {
    if (native.has(id)) continue;
    if (!extra.has(at)) extra.set(at,[]);
    extra.get(at).push(id);
  }
  return {stages,native,extra};
}

export function moveSchedule(data,key,starter,level) {
  const species = data.species;
  if (!catalogs.has(species))
    catalogs.set(species,{lines:straightLines(species),plans:new Map()});
  const {lines,plans} = catalogs.get(species);
  const line = lines.get(key);
  if (!line) return null;
  // Some earlier IDs omit the starter. Infer the earliest starting stage
  // consistent with the saved form and level, including direct evolved picks.
  for (const start of [starter,...line]) {
    if (!line.includes(start)) continue;
    if (!plans.has(start)) plans.set(start,schedule(species,line,start));
    const plan = plans.get(start);
    if (plan.stages[level]===key) return plan;
  }
  return null;
}
