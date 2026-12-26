// Small, hard-edged layers for rated moves. All visible tiles share one clock.
const colors = {
  Rare: ["#290f22", "#64122d", "#aa1433", "#fa3442", "#ff8274", "#fff0bd"],
  Epic: ["#190f36", "#381061", "#641cbd", "#a343f8", "#e88cff", "#fff3ff"],
};
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const { sin, cos, floor, round, PI } = Math;
const cycle = 2 * PI;
const fraction = n => n - floor(n);
const noise = n => fraction(sin(n * 42.16 + 8) * 9371.32);
const falloff = n => Math.exp(-n * n);

function pixel(ctx, x, y, color, opacity = 1) {
  ctx.globalAlpha = opacity;
  ctx.fillStyle = color;
  ctx.fillRect(round(x), round(y), 1, 1);
}

// A centre square and four neighbours. Never resize or rotate the arms.
function sparkle(ctx, x, y, color, opacity) {
  const alpha = round(opacity * 8) / 8;
  if (!alpha) return;
  pixel(ctx, x, y, "#fffce2", alpha);
  pixel(ctx, x - 1, y, color, alpha);
  pixel(ctx, x + 1, y, color, alpha);
  pixel(ctx, x, y - 1, color, alpha);
  pixel(ctx, x, y + 1, color, alpha);
}

function galaxy(ctx, palette, t) {
  const { width, height } = ctx.canvas;
  const cx = .59 + .045 * sin(t);
  const cy = .27 + .045 * cos(2 * t);
  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const dx = u - cx;
      const dy = v - cy + dx * .65 + .06 * sin(12 * dx + t);
      const gas = sin(x * .44 + y * .39 + t) + .6 * cos(x * .29 - y * .82 - t);
      const band = falloff(dx * 1.9) * falloff(dy * 2.9);
      const light = 1 + band * (1.85 + .48 * gas)
        + 1.6 * falloff(dy * 9) * falloff(dx * 3) + .6 * noise(x + y * width);
      pixel(ctx, x, y, palette[Math.min(5, floor(light))], 1 - .78 * v * v);
    }
  }
  for (let i = 0; i < width; i++) {
    const x = noise(i) * width;
    const y = noise(i + 180) * height;
    pixel(ctx, x, y, palette[5], (.38 + .34 * sin(t * 3 + i)) * (1 - y / height));
  }
  sparkle(ctx, cx * width, cy * height, palette[4], .75 + .25 * sin(3 * t));
  sparkle(ctx, width * .78, height * .18, palette[5], .55 + .4 * cos(4 * t));
  sparkle(ctx, width * .32, height * .34, palette[5], .55 + .4 * sin(2 * t));
}

function mist(ctx, palette, t) {
  const { width, height } = ctx.canvas;
  const pad = 5;
  for (let y = 0; y < height; y++) {
    const dy = Math.min(y, height - 1 - y);
    const bevel = Math.max(0, Math.ceil((height / 2 - dy - 2) * .4));
    for (let x = 0; x < width; x++) {
      const distance = pad - Math.min(dy, width - 1 - x - bevel);
      if (distance < -1 || distance > pad) continue;
      const drift = sin(.36 * x + t * 2) + cos(.56 * y + t);
      const curl = sin(.6 * x - .35 * y + drift + t) + .5 * sin(x + y - t * 3);
      const density = Math.min(1, 1 - distance / pad + .22 * curl + .1 * drift);
      if (density > .15) {
        pixel(ctx, x, y, palette[1 + floor(density * 3)], floor(density * 6) / 6);
      }
    }
  }
  // Alternate edges and stagger the fading so the stars do not flash in unison.
  const count = width < 40 ? 6 : 10;
  for (let i = 0; i < count; i++) {
    const x = (width - pad) * (.19 + .78 * (i + .5) / count) + sin(t + i);
    const y = (i % 2 ? height - 3 : 2) + sin(t * 2 + i);
    sparkle(ctx, x, y, "#ffdb28", (.5 + .5 * sin(t * (2 + i % 2) + i * 2.4)) ** 1.2);
  }
}

const active = new Set();
let pending = 0;
let previous = -Infinity;
function tick(now) {
  pending = 0;
  if (now - previous >= 1000 / 15) {
    previous = now;
    for (const layer of active) layer.draw(now);
  }
  if (active.size && !reduced.matches) pending = requestAnimationFrame(tick);
}
function refresh() {
  if (pending) cancelAnimationFrame(pending);
  previous = -Infinity;
  tick(performance.now());
}
reduced.addEventListener("change", refresh);

const sizes = new ResizeObserver(entries => {
  for (const { target, contentRect } of entries) {
    if (!target.isConnected || !contentRect.width || !contentRect.height) {
      active.delete(target);
      continue;
    }
    active.add(target);
    if (!pending && !reduced.matches) pending = requestAnimationFrame(tick);
    const canvas = target.ctx.canvas;
    canvas.width = Math.max(1, round(contentRect.width / 3));
    canvas.height = Math.max(1, round(contentRect.height / 3));
    target.draw(performance.now());
  }
});

class MovePixels extends HTMLElement {
  connectedCallback() {
    const tier = this.closest(".move-tile").dataset.rarity;
    this.palette = colors[tier];
    this.paint = this.classList.contains("move-mist") ? mist : galaxy;
    const canvas = document.createElement("canvas");
    this.replaceChildren(canvas);
    this.ctx = canvas.getContext("2d");
    sizes.observe(this);
  }

  draw(now) {
    const { width, height } = this.ctx.canvas;
    this.ctx.clearRect(0, 0, width, height);
    this.paint(this.ctx, this.palette, reduced.matches ? 1.2 : now * cycle / 6000);
  }

  disconnectedCallback() {
    sizes.unobserve(this);
    active.delete(this);
  }
}
customElements.define("move-pixels", MovePixels);
