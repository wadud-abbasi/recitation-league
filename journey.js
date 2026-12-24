export const statNames = ["HP", "Atk", "Def", "SpA", "SpD", "Spe"];
export function stats(state, dex) {
  const [up, down] = dex.natures[state.temperament];
  return state.form.base.map((b, i) => {
    const v = Math.floor(
      ((2 * b + state.genes[i] + Math.floor(state.genes[i + 6] / 4)) *
        state.level) /
        100,
    );
    if (i === 0) return b === 1 ? 1 : v + state.level + 10;
    const k = statNames[i].toLowerCase();
    return Math.floor(
      ((v + 5) * (k === up ? 110 : k === down ? 90 : 100)) / 100,
    );
  });
}
export function choose(moves, newMove, answer) {
  const next = [...moves];
  if (answer === 0) return next;
  if (next.includes(newMove)) throw Error("Already learned");
  if (answer === 5 && next.length < 4) next.push(newMove);
  else if (
    next.length === 4 &&
    Number.isInteger(answer) &&
    answer >= 1 &&
    answer <= 4
  )
    next[answer - 1] = newMove;
  else throw Error("Invalid slot");
  return next;
}
export function rewards(steps) {
  const assignments = new Map();
  for (const s of steps)
    if (s.kind === "item" || s.kind === "tm") {
      if (!assignments.has(s.at)) assignments.set(s.at, []);
      assignments.get(s.at).push(s);
    }
  return [...assignments];
}
