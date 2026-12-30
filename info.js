import { moveMetrics, categoryArt } from "./move-art.js";
// Populate the slide-out from the already loaded USUM bundle. No network or storage.
const statDescriptions = [
  "Health points. Damage lowers HP. At zero HP the Pokémon faints.",
  "Raises the damage dealt by physical moves.",
  "Reduces damage taken from physical moves.",
  "Raises the damage dealt by special moves.",
  "Reduces damage taken from special moves.",
  "Faster Pokémon usually move first when moves have equal priority.",
];
const names = {
  atk: "Attack",
  def: "Defense",
  spa: "Special Attack",
  spd: "Special Defense",
  spe: "Speed",
};
function moveEffect(m) {
  return m.description === "No additional effect." && m.power
        ? m.category === "Physical"
          ? "Deals damage using Attack against the target’s Defense."
          : "Deals damage using Special Attack against the target’s Special Defense."
        : m.description;
}

export function moveDetails(m) {
  const head = document.createElement("div");
  head.className = "move-head";
  const title = document.createElement("b");
  title.textContent = m.name;
  const flag = document.createElement("span");
  flag.classList.add("type",m.type);
  flag.textContent = m.type;
  const values = document.createElement("span");
  values.className = "move-metrics";
  values.textContent = moveMetrics(m);
  head.append(title,flag,categoryArt(m.category),values);
  const text = document.createElement("div");
  text.className = "move-effect";
  text.textContent = moveEffect(m);
  return [head,text];
}

export function lookup(key, { data, p, abilities, items, labels }) {
  const [kind, index] = key.split(":");
  if (kind === "move") {
    const m = data.moves[index];
    return [m.name, moveEffect(m), [m.type], m.category];
  }
  if (kind === "stat") return [labels[index], statDescriptions[index]];
  if (kind === "ability")
    return [abilities[p.ability], data.abilities[abilities[p.ability]]];
  if (kind === "nature") {
    const [up, down] = data.natures[p.temperament];
    return [
      p.temperament,
      up
        ? "Raises " +
          names[up] +
          " by 10% and lowers " +
          names[down] +
          " by 10%."
        : "This nature leaves all stats unchanged.",
    ];
  }
  if (kind === "item") {
    const name = items[index ?? p.item];
    const counts=new Map();
    for(const id of p.bag || [])counts.set(id,(counts.get(id)||0)+1);
    const bag = [...counts].map(([id,n])=>items[id]+(n>1?" ×"+n:""));
    return name
      ? [name, data.items[name] + (bag.length ? " Bag · " + bag.join(", ") : "")]
      : [
          "No held item",
          "A weekly score of 4 or higher unlocks a reward chest.",
        ];
  }
  if (kind === "form") {
    const weak = Object.keys(data.chart).filter(
      (t) => p.form.types.reduce((x, v) => x * data.chart[v][t], 1) > 1,
    );
    return [
      p.form.name,
      weak.length ? "Weak to " + weak.join(", ") + "." : "No type weaknesses.",
      p.form.types,
    ];
  }
  return [
    "Experience",
    "Available EXP comes from coursework. Each full bar advances one level.",
  ];
}
// Scroll overflowing descriptions independently. Keep the first and last
// lines still for reading and jump directly back to the top on each loop.
export function scrollDescriptions(nodes) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return ()=>{};
  const start=performance.now();
  let frame;
  function tick(now) {
    for (const node of nodes) {
      const distance=node.scrollHeight-node.clientHeight;
      if(distance<=0 || node.matches(":focus-visible"))continue;
      const duration=distance*55;
      const elapsed=(now-start)%(duration+3600);
      node.scrollTop=Math.min(distance,Math.max(0,(elapsed-1800)/55));
    }
    frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
  return ()=>cancelAnimationFrame(frame);
}
export function installDetails(getState, dialog) {
  const tip = document.createElement("aside");
  tip.id = "info";
  tip.setAttribute("role", "tooltip");
  tip.setAttribute("popover", "manual");
  let current = null;
  let stopScroll;
  function hide() {
    if (!current) return;
    stopScroll?.();
    stopScroll=null;
    current.removeAttribute("aria-describedby");
    current.classList.remove("inspecting");
    tip.hidePopover?.();
    tip.remove();
    current = null;
  }
  function show(el) {
    if (!el || el === current) return;
    hide();
    current = el;
    const state = getState();
    const key = el.dataset.info;
    const move = key.startsWith("move:");
    if (move) {
      tip.replaceChildren(...moveDetails(state.data.moves[key.split(":")[1]]));
    } else {
      const [title, text, facts = []] = lookup(key, state);
      const heading = document.createElement("b");
      heading.textContent = title;
      const desc = document.createElement("div");
      // Only the two offensive stat descriptions use inline category art.
      const category = { "stat:1": "Physical", "stat:3": "Special" }[key];
      if (category) {
        const start = text.indexOf(category.toLowerCase());
        const phrase = document.createElement("span");
        phrase.className = "attack-kind";
        const icon = categoryArt(category);
        icon.alt = "";
        icon.removeAttribute("title");
        phrase.append(icon, text.slice(start));
        desc.append(text.slice(0, start), phrase);
      } else {
        desc.textContent = text;
      }
      const chips = facts.map((f) => {
        const chip = document.createElement("span");
        chip.textContent = f;
        chip.classList.add("type", f);
        return chip;
      });
      tip.replaceChildren(heading, ...chips, desc);
    }
    tip.classList.toggle("move-detail",move);
    (dialog.open ? dialog : document.body).append(tip);
    tip.showPopover?.();
    if (key==="ability" || key==="item") {
      const desc=tip.querySelector("div");
      desc.classList.add("long-description");
      stopScroll=scrollDescriptions([desc]);
    }
    current.classList.add("inspecting");
    current.setAttribute("aria-describedby", "info");
    const bounds = (
      dialog.open ? dialog : document.querySelector(".terminal")
    ).getBoundingClientRect();
    // Prefer empty space outside the controls. On short screens use the opposite side of the hovered row.
    const rect =
      Math.max(bounds.top, innerHeight - bounds.bottom) >= tip.offsetHeight + 12
        ? bounds
        : el.getBoundingClientRect();
    const bottom = innerHeight - rect.bottom;
    const below = bottom >= tip.offsetHeight + 12 || bottom > rect.top;
    const top = below ? rect.bottom + 7 : rect.top - tip.offsetHeight - 7;
    const anchor = el.getBoundingClientRect();
    const left = Math.max(
      8,
      Math.min(
        innerWidth - tip.offsetWidth - 8,
        anchor.left + (anchor.width - tip.offsetWidth) / 2,
      ),
    );
    tip.style.left = left + "px";
    tip.style.top =
      Math.max(6, Math.min(innerHeight - tip.offsetHeight - 6, top)) + "px";
    tip.className = (move ? "move-detail " : "") + (
      el.getBoundingClientRect().left > innerWidth / 2
        ? "from-right"
        : "from-left");
  }
  const entry = (e) => e.target.closest?.("[data-info]");
  document.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse" && entry(e)) show(entry(e));
  });
  document.addEventListener("pointerout", (e) => {
    if (
      e.pointerType === "mouse" &&
      current === entry(e) &&
      current &&
      !current.contains(e.relatedTarget)
    )
      hide();
  });
  document.addEventListener("focusin", (e) => {
    if (e.target.matches(":focus-visible") && entry(e)) show(entry(e));
  });
  document.addEventListener("focusout", (e) => {
    if (current && current.contains(e.target)) hide();
  });
  document.addEventListener("pointerdown", (e) => {
    const target = entry(e);
    if (!target) hide();
    else if (e.pointerType !== "mouse") current === target ? hide() : show(target);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") hide();
    if (
      (e.key === "Enter" || e.key === " ") &&
      entry(e) &&
      !e.target.closest("[data-pick]")
    ) {
      e.preventDefault();
      show(entry(e));
    }
  });
  window.addEventListener("resize", hide);
  document.addEventListener("scroll", e=>{ if (!tip.contains(e.target)) hide(); }, true);
  return hide;
}
