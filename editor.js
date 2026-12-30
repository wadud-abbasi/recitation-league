import { spriteTag, watchSprites } from "./sprites.js";
import { view, play } from "./rules.js?v=rolls-2";
import {resolvePrize,applyPrize,vitamins,pendingRolls} from "./rewards.js";
import {glyph} from "./icons.js";
import { starterKeys } from "./starters.js";
import { loadMedia } from "./media.js?v=rolls-2";
import { levelUp } from "./effects.js";
import {
  renderScreen,
  drawExp,
  updateMeters,
  moveList,
  labels,
  moveTile,
} from "./summary.js";
import { installDetails, moveDetails, lookup, scrollDescriptions } from "./info.js?v=attack-icons-1";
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
const wait = ms => replay ? Promise.resolve() :
  new Promise(resolve => setTimeout(resolve, reduced ? 0 : ms));
const action = (id, text, cls = "") =>
  `<button class="${cls}" data-pick="${id}">${text}</button>`;
let source, data, config, report, forms, abilities, items, natures, p, curve;
let media;
const answers = [];
// On touch devices a discarded tab can reload after the ID fragment is gone.
// Replay only decisions that match the rebuilt prompts. Never restore derived stats.
const decisions = [];
let replay = null;
let recovering = false;
let revealed = 0;
function checkpoint(slot = null, preview = null) {
  if (!recovering) return;
  try {
    history.replaceState({ training: { code: source.code, decisions, slot, preview, revealed } }, "");
  } catch {
    // Some webviews restrict or throttle history writes. Keep training in memory.
    recovering = false;
  }
}
function clearCheckpoint() {
  recovering = false;
  try {
    if (history.state?.training) history.replaceState(null, "");
  } catch {
    // A restricted webview should still be able to display the result.
  }
}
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
  const saved = replay?.decisions?.[decisions.length];
  if (saved && saved.kind === kind && Number.isInteger(saved.pick) &&
      dialog.querySelector(`[data-pick="${saved.pick}"], [data-slot="${saved.pick}"]`)) {
    decisions.push(saved);
    return Promise.resolve(saved.pick);
  }
  if (kind === "learn" || kind === "tm") {
    recovering ||= navigator.maxTouchPoints > 0 || matchMedia("(max-width: 600px)").matches;
  } else {
    replay = null;
  }
  if(recovering) checkpoint();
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
        const pick = Number(target.dataset.pick);
        decisions.push({ kind, pick });
        checkpoint();
        resolve(pick);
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
  if (!reduced && !replay && end > start) {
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
function moveBox(id, slot, reward = false, replaced = false) {
  return `<div class="inspect${replaced ? " replaced" : ""}">${moveTile(data.moves[id], id, slot ?? null, reward)}</div>`;
}

// Keep the last pressed move visible between hover and keyboard previews.
function movePrompt(newMove) {
  const details = $("move-detail");
  const replace = $("replace");
  const tiles = dialog.querySelectorAll(".move-tile");
  // Keep just the current description in the DOM, even with a cached stylesheet.
  const panel = document.createElement("div");
  panel.setAttribute("data-visible", "");
  details.replaceChildren(panel);
  let pinned = newMove;
  let visible;

  function preview(id) {
    if (visible === id) return;
    visible = id;
    panel.replaceChildren(...moveDetails(data.moves[id]));
  }

  function select(cell) {
    for (const other of tiles) {
      if (other.dataset.slot) other.setAttribute("aria-pressed", String(other === cell));
    }
    dialog.querySelector("h2").textContent = "Press again or choose Replace";
    replace.disabled = false;
    replace.dataset.pick = cell.dataset.slot;
  }
  for (const cell of tiles) {
    const id = Number(cell.dataset.move);
    cell.onpointerenter = e => {
      if (e.pointerType !== "touch") preview(id);
    };
    cell.onpointerdown = e => {
      if (e.pointerType === "touch") recovering = true;
      preview(id);
    };
    cell.onpointerleave = e => {
      if (e.pointerType !== "touch") preview(pinned);
    };
    cell.onfocus = () => preview(id);
    cell.onblur = () => preview(pinned);
    cell.onclick = event => {
      pinned = id;
      preview(id);
      if (cell.getAttribute("aria-pressed") === "true") {
        event.stopPropagation();
        replace.click();
        return;
      }
      if (cell.dataset.slot) select(cell);
      checkpoint(replace?.dataset.pick, pinned);
    };
  }
  const selected = [...tiles].find(cell => cell.dataset.slot && cell.dataset.slot === replay?.slot);
  if (selected) select(selected);
  if ([...tiles].some(cell => Number(cell.dataset.move) === replay?.preview)) pinned = replay.preview;
  replay = null;
  preview(pinned);
  checkpoint(replace?.dataset.pick, pinned);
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
  if (dialog.open) movePrompt(step.v);
  const choice = await decision;
  p.moves = choose(p.moves, step.v, choice);
  document.querySelector(".summary").innerHTML = moveList(data, p);
  answers.push(choice);
  if (step.kind === "learn") phase("Stats");
}
// The reward reveal has no extra decision. Only the chest and ability buttons
// count as interactions. After a reload replay from the original ID, never from
// a partly trained copy.
async function reveal(title,body,kind="item",move=null) {
  if (replay && (decisions.length < replay.decisions.length || revealed < replay.revealed)) {
    revealed++;
    return;
  }
  phase("Rewards");
  hideInfo();
  dialog.dataset.kind=kind;
  dialog.innerHTML = `<div class="cap" id="question">${title}</div><div class="content">${body}</div>`;
  dialog.showModal();
  dialog.focus();
  dialog.scrollTop=0;
  dialog.dataset.reveal="";
  const panel=dialog.querySelector("#move-detail > div");
  const preview=id=>panel.replaceChildren(...moveDetails(data.moves[id]));
  if(move) preview(move);
  await new Promise(resolve=>{
    let timer;
    function close(){
      clearTimeout(timer);
      revealed++;
      checkpoint();
      delete dialog.dataset.reveal;
      dialog.onclick=dialog.onkeydown=null;
      dialog.close();
      resolve();
    }
    function start(){clearTimeout(timer);timer=setTimeout(close,move?4800:3200);}
    for(const tile of dialog.querySelectorAll(".move-tile")){
      const inspect=()=>preview(+tile.dataset.move);
      tile.onpointerenter=e=>{if(e.pointerType==="mouse"){inspect();start();}};
      tile.onpointerleave=e=>{if(e.pointerType==="mouse"){preview(move);start();}};
      tile.onfocus=()=>{inspect();start();};
      tile.onclick=e=>{e.stopPropagation();inspect();start();};
    }
    dialog.onclick=e=>{if(e.detail<=1)close();};
    dialog.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();close();}};
    start();
  });
}

async function compareAbility(title,event) {
  const card=(id,label)=>{
    const name=abilities[id];
    return `<section><h3>${label}</h3><h2>${esc(name)}</h2><p tabindex="0">${esc(data.abilities[name])}</p></section>`;
  };
  const arrow='<svg viewBox="0 0 16 12" shape-rendering="crispEdges" aria-hidden="true"><path fill="#ffe477" d="M7 0h2v2h2v2h2v1h2v2h-2v1h-2v2H9v2H7V8H0V4h7z"/></svg>';
  const decision=prompt(title+"<span>Ability Change</span>",
    `<div class="ability-pair">${card(p.ability,"CURRENT")}${arrow}${card(event.v,event.restore?"RESTORE":"NEW")}</div>
     <div class="actions">${action(6,"Replace","go")}${action(0,"Pass")}</div>`,"item");
  const stop=scrollDescriptions(dialog.querySelectorAll(".ability-pair p"));
  try { return await decision; } finally { stop(); }
}

const rewardLabels={rare:"Rare Move",epic:"Epic Move",special:"Rare Held Item",
  item:"Held Item",mint:"Nature Mint",vitamin:"Vitamin",ability:"Ability Change"};

async function revealRoll(roll,reserved) {
  const title=esc(roll.name);
  for(const prize of roll.prizes){
    const event=resolvePrize(p,data,prize,reserved);
    const {kind,v}=event;
    const heading=title+"<span>"+rewardLabels[kind]+"</span>";
    const before=stats(p,data),oldNature=p.temperament,held=p.item,oldMoves=[...p.moves];
    let answer;
    if(kind==="ability"){
      answer=await compareAbility(title,event);
      answers.push(answer);
    }
    applyPrize(p,event,reserved,answer);
    p.temperament=natures[p.nature];
    render();
    if(kind==="ability") continue;
    if(kind==="rare" || kind==="epic"){
      const change=event.previous ? esc(data.moves[v].name)+" replaced "+esc(data.moves[event.previous].name)
        : esc(p.form.name)+" learned "+esc(data.moves[v].name);
      const slots=oldMoves.map(id=>moveBox(id,null,false,id===event.previous)).join("");
      await reveal(heading,`<h2>${change}!</h2><div class="compare"><div class="slots">${slots}</div>
        <div class="new"><h3>NEW MOVE</h3>${moveBox(v,null,true)}</div></div>
        <div class="move-detail" id="move-detail" aria-live="polite"><div data-visible></div></div>`,"tm",v);
      continue;
    }
    let icon,name,description;
    if(kind==="vitamin"){
      name=vitamins[v];
      icon=`<img class="glyph item-icon" alt="" src="./sprites/items/${name.toLowerCase().replace(" ","-")}.png">`;
      const after=stats(p,data)[v],stat=labels[v];
      description=event.amount ? `${esc(p.form.name)} gained ${event.amount} ${stat} EVs.<br>`+
        (after!==before[v] ? `${stat} rose from ${before[v]} to ${after}.` : `${stat} stays at ${after} for now.`)
        : "EV limit reached. No EVs added.";
    }else if(kind==="mint"){
      name=p.temperament+" Mint";
      icon=glyph("leaf").replace('class="glyph"','class="glyph item-icon"');
      description=`${esc(oldNature)} changed to ${esc(p.temperament)}.<br>${esc(lookup("nature",{data,p,abilities,items,labels})[1])}`;
    }else{
      name=items[v];
      icon=media.item(v);
      description=held ? `${esc(name)} went into your Bag.<br>${esc(p.form.name)} is still holding ${esc(items[held])}.`
        : `${esc(p.form.name)} is now holding ${esc(name)}.<br>${esc(data.items[name])}`;
      if(event.instead)description=`${rewardLabels[event.instead]} unavailable.<br>`+description;
    }
    await reveal(heading,`<div class="reward"><div class="prize">${icon}</div><h2>${esc(name)}</h2><p>${description}</p></div>`);
  }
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
        p.ability = step.ability;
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
    if (!reduced && !replay) levelUp(level);
    updateStats(true);
    await wait(events[i]?.at === p.level || p.exp >= end ? 380 : 145);
  }
  p.ability = report.finalAbility;
  $("status").textContent = "Lv. " + p.level;
  // One chest per week, even when an older offer and a new roll coexist.
  const opened = new Set();
  async function openWeek(assignment) {
    if (opened.has(assignment)) return;
    const title = esc(assignment);
    await prompt(
      title,
      `<button class="chest" data-pick="1" aria-label="Open ${title} chest">${chest()}<b>Open chest</b></button>`,
      "chest",
    );
    opened.add(assignment);
  }
  for (const [assignment, steps] of rewards(report.steps)) {
    await openWeek(assignment);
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
  p.xp=p.exp;
  for (const {roll, reserved} of pendingRolls(report.rolls)) {
    await openWeek(roll.name);
    await revealRoll(roll, reserved);
  }
  render();
  await finish();
}
async function finish() {
  clearCheckpoint();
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
export async function start(verified, settings, dex, resume = null) {
  replay = resume;
  recovering = Boolean(resume) || verified.rolls.some(r=>!r.done);
  data = dex;
  config = settings;
  source=verified;
  const index=key=>Object.values(data.catalog[key]);
  forms=index("species"); abilities=index("abilities"); natures=index("natures"); items=index("items");
  report=view(source,data,source.species===1023 ? await pickStarter() : null);
  report.abilityNames=abilities;
  report.completed=source.species!==1023 && !report.remaining && !report.steps.length && !report.rolls.some(r=>!r.done);
  p = {
    ...structuredClone(report),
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
  if (!dialog.open) return choice;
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
