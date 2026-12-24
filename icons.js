// Small original 16-pixel pictograms. Names select a shape, never an asset URL.
const paths = {
  spark: "M7 0h2v4h2v2h4v3h-4v2H9v4H7v-4H5V9H1V6h4V4h2z",
  leaf: "M3 6h2V4h4V3h3V1h3v8h-2v3h-3v2H5v-2H3zm2 5H2v4h2v-2h1z",
  bolt: "M8 0h6l-5 6h5L4 16l2-7H1z",
  drop: "M7 1h2v3h2v3h2v6h-2v2H5v-2H3V7h2V4h2z",
  flame: "M5 2h2v2h2V0h2v4h2v3h2v6h-3v2H4v-2H2V5h2v3h2V5H5z",
  sword: "M12 1h3v4l-7 7h2v2H7v-1H5v2H1v-3h2v-2H2V7h2v2z",
  shield: "M1 2h5V1h4v1h5v8h-2v2h-2v2H9v1H7v-1H5v-2H3v-2H1z",
  heart: "M2 2h4v2h4V2h4v2h2v5h-2v2h-2v2h-2v2H6v-2H4v-2H2V9H0V4h2z",
  feather: "M1 1h8v2h4v2h2v5h-3V8H8v2h2v2H6v2H3v-4h2V8h2V6H4V4H1z",
  bottle: "M5 0h6v3h-1v2h2v2h2v7h-2v1H4v-1H2V7h2V5h2V3H5z",
  fruit: "M6 4h5v1h2v2h2v5h-2v2h-3v1H5v-1H3v-2H1V7h2V5h3z",
  lens: "M3 1h7v1h2v2h1v6h-2v1l4 3-2 2-4-4H3v-1H1V3h2zM4 4v5h6V4z",
  belt: "M1 4h14v8H1zM5 6v4h5V6z",
  orb: "M5 1h6v1h2v2h2v8h-2v2h-2v1H5v-1H3v-2H1V4h2V2h2z",
  paper: "M3 1h8v2h2v12H3zM5 6v1h6V6zm0 3v1h5V9z",
  band: "M1 5h3V3h8v2h3v6h-2v2h-3v-2H5v2H3v-2H1zM5 6v3h6V6z",
  disk: "M4 1h8v2h2v2h1v7h-2v2h-2v1H4v-2H2v-2H1V5h1V3h2zm2 5v4h4V6z",
  box: "M1 4h14v10H1zM3 6v6h10V6z",
};
const palette = [
  "#ff985e",
  "#9ac5fc",
  "#83dbc9",
  "#ffcd54",
  "#d4a4ff",
  "#ed839d",
  "#bde680",
];
export function glyph(kind, key = "") {
  let shape = kind;
  if (kind === "item") {
    shape = !key
      ? "box"
      : /Berry|Leftovers/.test(key)
        ? "fruit"
        : /Lens|Glasses|Goggles/.test(key)
          ? "lens"
          : /Herb/.test(key)
            ? "leaf"
            : /Band|Sash/.test(key)
              ? "band"
              : /Belt/.test(key)
                ? "belt"
                : /Claw/.test(key)
                  ? "sword"
                  : /Helmet|Vest/.test(key)
                    ? "shield"
                    : /Powder/.test(key)
                      ? "bottle"
                      : /Policy/.test(key)
                        ? "paper"
                        : /Bell|Metronome/.test(key)
                          ? "spark"
                          : "orb";
  }
  const index = Array.from(key || kind).reduce(
    (n, c) => n + c.charCodeAt(0),
    0,
  );
  const color = palette[index % palette.length];
  const path = paths[shape] || paths.spark;
  return `<svg class="glyph" viewBox="-1 -1 18 18" shape-rendering="crispEdges" aria-hidden="true"><path d="${path}" fill-rule="evenodd" fill="${color}" stroke="#212537" stroke-width="1.5" paint-order="stroke"/>${shape === "fruit" ? '<path fill="#7dd569" d="M6 5V1h3v2h3V1h3v3h-4v2z"/>' : ""}<path fill="#ffffffbc" d="M4 5h3v2H4z"/></svg>`;
}
