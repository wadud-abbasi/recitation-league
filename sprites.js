const base = "https://play.pokemonshowdown.com/sprites/gen5ani/";

export function spriteSources(data, key) {
  const sid = data.species[key]?.spriteid;
  if (!/^[a-z0-9-]+$/.test(sid || "")) return [];
  const file = sid + ".gif";
  const sources = data.sprites[key] ? ["./sprites/gen5ani/" + file] : [];
  if (data.showdown?.includes(sid)) sources.push(base + file);
  return sources;
}

// Capture image errors in both the document and manager shadow roots.
export function watchSprites(root) {
  root.addEventListener(
    "error",
    ({ target }) => {
      if (
        !(target instanceof HTMLImageElement) ||
        !target.hasAttribute("data-sprite")
      )
        return;
      const retry = target.dataset.retry;
      delete target.dataset.retry;
      if (retry) target.src = retry;
      else target.hidden = true;
    },
    true,
  );
}

export function spriteTag(data, key, css = "") {
  const [src, retry] = spriteSources(data, key);
  return src
    ? `<img loading="lazy" referrerpolicy="no-referrer" data-sprite class="${css}" src="${src}" ${retry ? `data-retry="${retry}"` : ""} alt="">`
    : "";
}
