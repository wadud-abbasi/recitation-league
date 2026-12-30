import { spriteSources } from "./sprites.js";
import { emblem } from "./art.js";
import { glyph } from "./icons.js";

// Warm only images needed for this verified run. Missing or broken files use local icons.
export async function loadMedia(data, report, forms, items) {
  const images = new Map(),
    fallback = new Map();
  const load = (key, url) => {
    if (images.has(key)) return;
    const img = new Image();
    img.referrerPolicy = "no-referrer";
    img.src = url;
    images.set(key, img);
  };
  const sprite = (id) => {
    const [url, retry] = spriteSources(data, forms[id]);
    const key = "species" + id;
    if (url) load(key, url);
    if (retry) fallback.set(key, retry);
  };
  const item = (id) => {
    const name = data.icons[items[id]];
    if (name)
      load("item" + id, "./sprites/items/" + encodeURIComponent(name) + ".png");
  };
  for (const roll of report.rolls || []) {
    if (roll.done) continue;
    for (const prize of roll.prizes) {
      if (prize.kind==="item" || prize.kind==="special") item(prize.v);
      if (prize.alt) item(prize.alt);
    }
  }
  sprite(report.species);
  item(report.item);
  for (const step of report.steps) {
    if (step.kind === "evolve") sprite(step.v);
    if (step.kind === "item") item(step.v);
  }
  if (["127.0.0.1", "localhost"].includes(location.hostname))
    load("menu", "./local-menu.png");
  await Promise.all(
    [...images].map(async ([key, img]) => {
      try {
        await img.decode();
      } catch {
        if (fallback.has(key)) {
          img.src = fallback.get(key);
          try {
            await img.decode();
            return;
          } catch {
            /* Fall back to emblem */
          }
        }
        images.delete(key);
      }
    }),
  );
  const menu = images.get("menu");
  if (menu?.naturalWidth === 256 && menu.naturalHeight === 384)
    document.body.classList.add("reference");
  return {
    sprite(id, type) {
      const image = images.get("species" + id);
      return image
        ? `<img referrerpolicy="no-referrer" alt="" class="species-sprite" src="${image.getAttribute("src")}">`
        : emblem(type);
    },
    item(id) {
      const image = images.get("item" + id);
      return image
        ? `<img alt="" class="glyph item-icon" src="${image.getAttribute("src")}">`
        : glyph("item", items[id]);
    },
  };
}
