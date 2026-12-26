import { spriteTag, watchSprites } from "./sprites.js";
import { view, play } from "./rules.js";
import { starterKeys } from "./starters.js";
import { loadMedia } from "./media.js";
import { levelUp } from "./effects.js";
import {
  renderScreen,
  drawExp,
  updateMeters,
  moveList,
  labels,
  moveTile,
} from "./summary.js";
import { installDetails, moveDetails } from "./info.js";
import { request } from "./token.js";
import { snapshot } from "./snapshot.js";
import { choose, stats, rewards } from "./journey.js";
import { chest, openChest } from "./chest.js";

const $ = (id) => document.getElementById(id);
const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const fmt = (n) => n.toLocaleString("en-US");
watchSprites(document);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms) =>
  new Promise((resolve) => setTimeout(resolve, reduced ? 0 : ms));
const action = (id, text, cls = "") =>
  `<button class="${cls}" data-pick="${id}">${text}</button>`;
let source, data, config, report, forms, abilities, items, natures, p, curve;
let media;
const answers = [];
const dialog = $("prompt");
const hideInfo = installDetails(
  () => ({ data, p, abilities, items, labels }),
  dialog,
);
dialog.oncancel = (e) => e.preventDefault();
function phase(label) {
  const mode = $("mode");
  if (mode.textContent !== label) {
    mode.textContent = label;
    mode.animate?.(
      reduced
        ? []
        : [
            { opacity: 0, transform: "translateX(18px)" },
            { opacity: 1, transform: "none" },
          ],
      { duration: 180, easing: "steps(6)" },
    );
  }
  for (const tile of $("steps").children)
    tile.classList.toggle("active", tile.dataset.page === label);
}
phase("Report");
function prompt(title, body, kind) {
  hideInfo();
  phase(
    kind === "learn"
      ? "Moves"
      : kind === "evolve" || kind === "nature"
        ? "Stats"
        : "Rewards",
  );
  dialog.dataset.kind = kind;
  dialog.innerHTML = `<div class="cap" id="question">${title}</div><div class="content">${body}</div>`;
  dialog.showModal();
  dialog.focus();
  dialog.scrollTop = 0;
  return new Promise((resolve) => {
    dialog.onclick = (e) => {
      const target = e.target.closest("[data-pick]");
      if (!target || e.detail > 1) return;
      dialog.onclick = null;
      const close = () => {
        hideInfo();
        dialog.close();
        resolve(Number(target.dataset.pick));
      };
      if (kind === "chest" && !reduced) {
        openChest(dialog).finally(close);
      } else close();
    };
  });
}
function render() {
  hideInfo();
  renderScreen(
    document,
    data,
    p,
    abilities,
    items,
    media,
    stats(p, data),
    curve,
  );
}
function draw(amount) {
  drawExp(document, p, curve, amount);
}
function updateStats(animate) {
  updateMeters(document, stats(p, data), data, animate);
}
async function slide(end) {
  const start = p.exp;
  if (!reduced && end > start) {
    const duration = report.remaining > 40000 ? 275 : 475;
    await new Promise((done) => {
      const begin = performance.now();
      function frame(t) {
        const fraction = Math.min(1, Math.max(0, (t - begin) / duration));
        draw(start + Math.floor((end - start) * fraction));
        if (fraction < 1) requestAnimationFrame(frame);
        else done();
      }
      requestAnimationFrame(frame);
    });
  }
  draw(end);
  p.exp = end;
  await wait(70);
}
function moveBox(id, slot, reward = false) {
  return `<div class="inspect">${moveTile(data.moves[id], id, slot ?? null, reward)}</div>`;
}

// Keep the last pressed move visible between hover and keyboard previews.
function movePrompt(newMove) {
  const details = $("move-detail");
  const replace = $("replace");
  const tiles = dialog.querySelectorAll(".move-tile");
  const descriptions = new Map();
  let pinned = newMove;
  let visible;

  function preview(id) {
    const next = descriptions.get(id);
    if (next === visible) return;
    visible?.removeAttribute("data-visible");
    next.setAttribute("data-visible", "");
    visible = next;
  }

  for (const cell of tiles) {
    const id = Number(cell.dataset.move);
    const panel = document.createElement("div");
    panel.append(...moveDetails(data.moves[id]));
    details.append(panel);
    descriptions.set(id, panel);

    cell.onpointerenter = e => {
      if (e.pointerType !== "touch") preview(id);
    };
    cell.onpointerdown = () => preview(id);
    cell.onpointerleave = e => {
      if (e.pointerType !== "touch") preview(pinned);
    };
    cell.onfocus = () => preview(id);
    cell.onblur = () => preview(pinned);
    cell.onclick = event => {
      pinned = id;
      preview(id);
      if (!cell.dataset.slot) return;
      if (cell.getAttribute("aria-pressed") === "true") {
        event.stopPropagation();
        replace.click();
        return;
      }
      for (const other of tiles) {
        if (other.dataset.slot) other.setAttribute("aria-pressed", String(other === cell));
      }
      dialog.querySelector("h2").textContent = "Press again or choose Replace";
      replace.disabled = false;
      replace.dataset.pick = cell.dataset.slot;
    };
  }
  preview(newMove);
}
async function learn(step) {
  const full = p.moves.length === 4;
  const current = p.moves
    .map((v, i) => moveBox(v, full ? i + 1 : null))
    .join("");
  const title =
    step.kind === "tm"
      ? `${esc(step.at)}<span>TM</span>`
      : `${esc(p.form.name)}<span>Lv. ${p.level}</span>`;
  const decision = prompt(
    title,
    `<h2>${full ? "Which move will you replace?" : "Learn a new move?"}</h2>
 <div class="compare"><div class="slots">${current}</div>
 <div class="new"><h3>NEW MOVE</h3>${moveBox(step.v, null, true)}
 <div class="decision">${full ? '<button id="replace" disabled>Replace</button>' : action(5, "Learn", "go")}${action(0, "Pass")}</div></div></div>
 <div class="move-detail" id="move-detail" aria-live="polite"></div>`,
    step.kind,
  );
  movePrompt(step.v);
  const choice = await decision;
  p.moves = choose(p.moves, step.v, choice);
  document.querySelector(".summary").innerHTML = moveList(data, p);
  answers.push(choice);
  if (step.kind === "learn") phase("Stats");
}
async function train() {
  const end = p.exp + report.remaining;
  const events = report.steps.filter(
    (s) => s.kind === "learn" || s.kind === "evolve",
  );
  let i = 0;
  phase("Stats");
  $("status").textContent = "+" + fmt(report.remaining) + " EXP";
  render();
  $("stage").classList.add("intro");
  await wait(1250);
  $("stage").classList.remove("intro");
  while (true) {
    while (i < events.length && events[i].at <= p.level) {
      const step = events[i++];
      if (step.kind === "evolve") {
        const previous = p.form.name;
        p.species = step.v;
        p.form = data.species[forms[p.species]];
        p.ability =
          step.v === report.steps.filter((s) => s.kind === "evolve").at(-1).v
            ? report.finalAbility
            : abilities.indexOf(p.form.abilities["0"]);
        render();
        await prompt(
          "Evolution",
          `<h2>${esc(previous)} evolved into ${esc(p.form.name)}</h2>${action(1, "Continue", "go")}`,
          "evolve",
        );
      } else await learn(step);
    }
    if (p.exp >= end) break;
    const next = curve[p.level + 1];
    await slide(next ? Math.min(next, end) : end);
    if (!next || p.exp < next) break;
    p.level++;
    draw(p.exp);
    const level = $("level");
    level.textContent = "Lv. " + p.level;
    if (!reduced) levelUp(level);
    updateStats(true);
    await wait(events[i]?.at === p.level || p.exp >= end ? 380 : 145);
  }
  p.ability = report.finalAbility;
  $("status").textContent = "Lv. " + p.level;
  for (const [assignment, steps] of rewards(report.steps)) {
    phase("Rewards");
    await prompt(
      esc(assignment),
      `<button class="chest" data-pick="1" aria-label="Open ${esc(assignment)} chest">${chest()}<b>Open chest</b></button>`,
      "chest",
    );
    for (const step of steps) {
      if (step.kind === "tm") {
        if (p.moves.includes(step.v)) continue;
        await learn(step);
        continue;
      }
      const take = await prompt(
        esc(assignment) + "<span>Held item</span>",
        `<div class="reward"><div class="prize">${media.item(step.v)}</div><h2>${esc(items[step.v])}</h2><p>${esc(data.items[items[step.v]])}</p></div><div class="actions">${step.v === p.item ? "" : p.item ? `<button data-pick="6" class="go">Swap ${media.item(p.item)}${esc(items[p.item])}</button>` : action(6, "Equip", "go")}${action(0, "Pass")}</div>`,
        "item",
      );
      answers.push(take);
      if (take) p.item = step.v;
      render();
    }
  }
  render();
  await finish();
}
async function finish() {
  phase("Result");
  $("status").textContent = "Lv. " + p.level;
  const box = $("finish");

  const code = report.completed ? source.code : play(source,data,report.starter,answers);
  box.insertAdjacentHTML(
    "beforeend",
    `<div class="send">
      <label for="code">New Poke ID</label>
      <textarea id="code" rows="1" spellcheck="false" readonly>${code}</textarea>
      <a class="go" id="request" target="_blank" rel="noopener noreferrer">Request ID Change</a>
      <div class="mail-tools"><a id="tile-save" hidden download="summary.png">Save tile</a></div>
    </div>`,
  );
  const sizeCode = () => {
    $("code").style.height = "auto";
    $("code").style.height = $("code").scrollHeight + 5 + "px";
  };
  sizeCode();
  window.addEventListener("resize", sizeCode);
  box.scrollIntoView({ block: "nearest" });
  try {
    const mail=request(config.recipient,source.code,code,p,data,stats(p,data));
    $("request").href=mail.url;
    snapshot().then(png=>{
      $("tile-save").href=png;
      $("tile-save").hidden=false;
    }).catch(()=>{$("status").textContent="Image unavailable. Gmail includes text and a link.";});
  } catch {
    $("request").remove();
    $("status").textContent="Email unavailable. Keep your New Poke ID.";
  }
}
export async function start(verified, settings, dex) {
  data = dex;
  config = settings;
  source=verified;
  const index=key=>Object.values(data.catalog[key]);
  forms=index("species"); abilities=index("abilities"); natures=index("natures"); items=index("items");
  report=view(source,data,source.species===1023 ? await pickStarter() : null);
  report.abilityNames=abilities;
  report.completed=source.species!==1023 && !report.remaining && !report.steps.length;
  p = {
    ...report,
    form: data.species[forms[report.species]],
    temperament: natures[report.nature],
  };
  curve = data.curves[p.form.growth];
  document.body.classList.add("verified");
  media = await loadMedia(data, report, forms, items);
  if (report.completed) {
    render();
    await finish();
  } else await train();
}
async function pickStarter() {
  const available = starterKeys(data, source.starterRules);
  if (!available.length) throw Error("No eligible starters. Ask your instructor for an updated Poke ID.");
  const options = available
    .map((k) => {
      const name = esc(data.species[k].name);
      return action(
        forms.indexOf(k),
        `${spriteTag(data, k)}<span>${name}</span>`,
        "starter",
      );
    })
    .join("");
  const choice = prompt(
    "Choose your Pokémon",
    `<input type="search" id="find-starter" placeholder="Search" aria-label="Search Pokémon"><div class="starters">${options}</div>`,
    "starter",
  );
  const search = $("find-starter");
  search.oninput = () => {
    for (const b of dialog.querySelectorAll(".starter"))
      b.hidden = !b.textContent
        .toLowerCase()
        .includes(search.value.trim().toLowerCase());
    dialog.querySelector(".starters").scrollTop = 0;
  };
  return await choice;
}
