import { glyph } from "./icons.js";
import { statMeter } from "./effects.js";
import "./rarity.js";
import { typeArt, categoryArt, splash } from "./move-art.js";
const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const fmt = (n) => n.toLocaleString("en-US");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const badge = (type) => `<span class="type ${esc(type)}">${esc(type)}</span>`;
export function moveTile(m, id, slot = undefined, reward = false) {
  const rarity = m.rarity === "Rare" || m.rarity === "Epic" ? m.rarity : "Common";
  const decorated = rarity !== "Common";
  const pixels = layer => `<move-pixels aria-hidden="true" class="move-${layer}"></move-pixels>`;
  const choice = Number.isInteger(slot);
  const tag = choice ? "button" : "span";
  const attrs = choice ? `data-slot="${slot}" aria-pressed="false"`
    : slot === null ? "" : `data-info="move:${id}"`;
  return `<${tag} tabindex="0" class="move-tile tone-${esc(m.type)}" data-move="${id}" data-rarity="${rarity}" ${attrs}>
    ${reward && decorated ? pixels("mist") : ""}
    <span class="move-face">${splash}${typeArt(m.type)}${decorated ? pixels("sky") : ""}
      <span class="move-flags">${badge(m.type)}${categoryArt(m.category).outerHTML}</span>
      <span class="move-titles">
        <span class="move-name">${esc(m.name)}</span>
        ${decorated ? `<span class="move-facts">${rarity}</span>` : ""}
      </span>
    </span></${tag}>`;
}
export const labels = [
  "HP",
  "Attack",
  "Defense",
  "Sp. Atk",
  "Sp. Def",
  "Speed",
];
function chart() {
  return `<div class="chart" aria-label="Stats">${labels.map((label, i) => `<div class="column" tabindex="0" data-info="stat:${i}"><span>${label}</span><progress class="bar" aria-label="${label}"></progress><strong></strong></div>`).join("")}</div>`;
}

export function updateMeters(root, values, data, animate = false) {
  root.querySelectorAll(".column").forEach((col, idx) => {
    const bar = col.querySelector("progress"),
      number = col.querySelector("strong");
    const value = values[idx];
    if (animate && !reduced && Number(number.textContent) !== value)
      number.animate(
        [
          { color: "#06796e", transform: "translateY(-4px)" },
          { color: "inherit", transform: "none" },
        ],
        220,
      );
    const meter = statMeter(value, data.statScale);
    number.textContent = value;
    bar.max = data.statScale.max;
    bar.value = meter.fill;
    bar.style.setProperty("--color", meter.color);
    bar.classList.toggle("over-cap", meter.overCap);
    bar.setAttribute("aria-valuetext", String(value));
  });
}
export function moveList(data, p) {
  return Array.from({ length: 4 }, (_, i) => {
    const m = data.moves[p.moves[i]];
    return m
      ? moveTile(m, p.moves[i])
      : `<span class="empty" aria-label="Empty slot"></span>`;
  }).join("");
}
export function renderScreen(
  root,
  data,
  p,
  abilities,
  items,
  media,
  values,
  curve,
) {
  const $ = (id) => root.querySelector("#" + id);
  const form = p.form;
  const icon = media.sprite(p.species, form.types[0]);
  $("stage").innerHTML = `<div class="screens">
    <section class="upper">
    <div class="traits"><div tabindex="0" data-info="ability">${glyph("spark")}Ability <b>${esc(abilities[p.ability])}</b></div><div tabindex="0" data-info="nature">${glyph("leaf")}Nature <b>${esc(p.temperament)}</b></div></div>
    ${chart()}
    <div class="exp" tabindex="0" data-info="exp"><div class="row"><b>Exp. Points <span id="amount"></span></b><span id="left"></span></div><div class="track">EXP<progress id="meter" aria-label="EXP"></progress></div></div>
    </section>
    <section class="lower">
    <div class="identity"><h1><i class="ball"></i>${esc(form.name)}</h1><b id="level">Lv. ${p.level}</b></div>
    <div class="summary">${moveList(data, p)}</div>
    <div class="portrait" tabindex="0" data-info="form"><div class="orbit">${icon}</div><div>${form.types.map(badge).join(" ")}</div></div>
    <div class="item" tabindex="0" data-info="item">Item <b>${media.item(p.item)}${esc(items[p.item] || "None")}</b></div>
    </section>
    </div>
    <div id="finish"></div>`;
  updateMeters(root, values, data);
  drawExp(root, p, curve, p.exp);
}
export function drawExp(root, p, curve, amount) {
  const $ = (id) => root.querySelector("#" + id);
  const floor = curve[p.level],
    next = curve[p.level + 1],
    bar = $("meter");
  bar.max = next ? next - floor : 1;
  bar.value = next ? amount - floor : 1;
  $("amount").textContent = fmt(amount);
  $("left").textContent = next
    ? `${fmt(next - amount)} to Lv. ${p.level + 1}`
    : "MAX";
}
