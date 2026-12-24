// Original pixel emblems for installations without a supplied sprite pack.
const shapes = {
  Fire: `<path fill="#672d35" d="M16 1h3v3h3v4h2v6h3v3h2v9h-3v3h-4v2H10v-2H6v-3H3V15h3v-4h3V8h2v5h2V9h3z"/>
<path fill="#eb5831" d="M18 4h2v5h2v8h3v-1h1v4h1v5h-3v2h-4v2h-9v-2H8v-2H5v-8h3v-4h1v5h5v-5h2v-3h2z"/>
<path fill="#ffac27" d="M18 11h1v7h3v4h2v4h-4v3h-9v-3H8v-5h3v2h2v-5h3v-3h2z"/>
<path fill="#fff7b1" d="M16 20h2v4h2v4h-3v1h-4v-2h-2v-2h3v-2h2z"/>`,
  Steel: `<path fill="#222941" d="M12 1h8v4h4V3h3v3h2v4h-2v3h4v8h-4v2h2v4h-3v2h-4v-2h-2v4h-8v-4H9v2H5v-3H3v-4h2v-2H1v-8h4v-2H3V6h3V3h4v2h2z"/>
<path fill="#aec4d7" d="M14 3h4v4h6V6h2v3h-1v6h4v4h-4v5h1v2h-3v-1h-5v4h-4v-4H8v1H6v-3h1v-5H3v-4h4V8H6V6h3v1h5z"/>
<path fill="#53678a" d="M9 10h14v3h2v8h-3v3H10v-2H7v-9h2z"/>
<path fill="#e0f6fc" d="M10 10h12v2H10v9H8v-8h2z"/><path fill="#243249" d="M13 13h6v6h-6z"/><path fill="#57ecca" d="M14 14h4v4h-4z"/>`,
};
const svg = (v, html, cls) =>
  `<svg class="${cls}" viewBox="${v}" aria-hidden="true" shape-rendering="crispEdges">${html}</svg>`;
export function emblem(type) {
  return svg(
    "0 0 32 32",
    shapes[type] ||
      `<path fill="#1a273b" d="M13 1h6v3h5v4h4v4h3v8h-3v5h-4v3h-5v3h-6v-3H8v-3H4v-5H1v-8h3V8h4V4h5z"/><path fill="#14bead" d="M12 6h8v4h4v4h3v4h-4v4h-4v4h-6v-4H9v-4H5v-4h4v-4h3z"/><path fill="#eefde8" d="M15 6h2v7h3v2h5v2h-5v2h-3v7h-2v-7h-3v-2H7v-2h5v-2h3z"/>`,
    "emblem",
  );
}
