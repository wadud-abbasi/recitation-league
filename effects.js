// All six rows use the same absolute scale. Only the bar is capped.
export function statMeter(value, { max, colors }) {
  if (value > max) return { fill: max, color: "#ffbf17", overCap: true };
  const fill = value;
  const band = Math.min(
    colors.length - 1,
    Math.floor((fill * colors.length) / max),
  );
  return { fill, color: colors[band], overCap: false };
}

export function levelUp(level) {
  const green = "#008333";
  level.animate(
    [
      { color: green, transform: "scale(1.14)" },
      { color: green, offset: 0.7 },
      { color: "#494352", transform: "none" },
    ],
    360,
  );
  const box = level.getBoundingClientRect();
  const burst = document.createElement("div");
  burst.className = "level-burst";
  burst.ariaHidden = "true";
  burst.style.left = box.left + box.width / 2 + "px";
  burst.style.top = box.top + box.height / 2 + "px";
  document.body.append(burst);
  for (let i = 0; i < 12; i++) {
    const particle = document.createElement("i");
    burst.append(particle);
    const angle = (i * Math.PI) / 6;
    const x = Math.round(Math.cos(angle) * (box.width / 2 + 12 + (i % 3) * 3));
    const y = Math.round(Math.sin(angle) * (19 + (i % 2) * 5));
    particle.animate(
      [
        { opacity: 0, transform: `translate(${x * 0.76}px,${y * 0.72}px)` },
        { opacity: 1, offset: 0.2 },
        { opacity: 1, offset: 0.62 },
        { opacity: 0, transform: `translate(${x}px,${y}px) scale(.5)` },
      ],
      { duration: 340, easing: "steps(8)", fill: "both" },
    );
  }
  setTimeout(() => burst.remove(), 360);
}
