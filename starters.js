// National numbers from the local PokéAPI pokemon_species.csv snapshot.
const legendary = new Set([144, 145, 146, 150, 243, 244, 245, 249, 250, 377, 378, 379, 380, 381, 382, 383, 384, 480, 481, 482, 483, 484, 485, 486, 487, 488, 638, 639, 640, 641, 642, 643, 644, 645, 646, 716, 717, 718, 772, 773, 785, 786, 787, 788, 789, 790, 791, 792, 800, 888, 889, 890, 891, 892, 894, 895, 896, 897, 898, 905, 1001, 1002, 1003, 1004, 1007, 1008, 1014, 1015, 1016, 1017, 1024]);
const mythical = new Set([151, 251, 385, 386, 489, 490, 491, 492, 493, 494, 647, 648, 649, 719, 720, 721, 801, 802, 807, 808, 809, 893, 1025]);

// IDs carry catalog indexes, never positions in the filtered picker.
// Keep d.starters frozen for old IDs without a course policy.
const rosters = new WeakMap();
function catalog(d) {
  if (rosters.has(d)) return rosters.get(d);
  const keys = Object.values(d.catalog.species);
  const family = new Set(keys.filter(key => d.species[key] && !d.species[key].prevo));
  // Follow the actual progression graph. An alternate evolution with a
  // missing parent does not on its own introduce a new starter family.
  for (const key of family) {
    for (const next of d.species[key].evolutions) if (d.species[next]) family.add(next);
  }
  const entries = keys.flatMap(key => {
    const s=d.species[key];
    if (!s || !s.abilities[0] || ![1,2,3,4,5].some(level=>s.learn[level]?.length)) return [];
    const group = legendary.has(s.num) ? "legendary" : mythical.has(s.num) ? "mythical" : null;
    if (!group && !family.has(key)) return [];
    if (["kubfu","urshifu","urshifurapidstrike","smeargle"].includes(key)) return [];
    return [{key, group, basic:!s.prevo,
      total:s.base.reduce((a,b)=>a+b,0), types:s.types}];
  }).sort((a,b)=>d.species[a.key].name.localeCompare(d.species[b.key].name,"en"));
  rosters.set(d,entries);
  return entries;
}

// Replies from earlier releases must still pass the course policy that was
// encoded in the ID, even if that species has since left the visual picker.
export function replyStarterKeys(d, rules) {
  if (!rules) return Object.keys(d.starters); // Previously issued IDs.
  return catalog(d).filter(({basic,group,total,types}) =>
    (!rules.basicOnly || basic) && (!group || rules[group]) &&
    total<=rules.maxBaseTotal &&
    (!rules.allowedTypes?.length || types.some(t=>rules.allowedTypes.includes(t)))
  ).map(entry=>entry.key);
}

// The editor can take any branch depending on the student's ID. Check all
// forward paths, including intermediate forms, against the bundled GIF index.
function animatedLine(d,key) {
  const form=d.species[key];
  return !!form?.spriteid && d.sprites[key]===form.spriteid &&
    form.evolutions.every(next=>animatedLine(d,next));
}

export function starterKeys(d, rules) {
  return replyStarterKeys(d,rules).filter(key=>animatedLine(d,key));
}
