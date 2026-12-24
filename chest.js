// Pixel frames project the front edge up past the rear hinge. The inside
// of the lid only becomes visible after that edge clears the hinge.
const frames = [
  // front edge Y, exterior height
  [46, 24],
  [45, 24],
  [43, 24],
  [39, 23],
  [34, 22],
  [29, 20],
  [23, 17],
  [18, 13],
  [14, 10],
  [11, 7],
  [9, 6],
  [10, 6],
  [12, 7],
  [11, 7],
];

export function chest() {
  return `<svg viewBox="0 0 88 78" class="treasure" aria-hidden="true" shape-rendering="crispEdges">
 <defs><clipPath id="opening-well"><path d="M20 34H68V37H71V44H17V37H20Z"/></clipPath></defs>
 <path fill="#101022" d="M15 69h58v2h7v4H8v-4h7z"/>
 <g class="box">
   <path fill="#22172b" d="M13 41v-5h4v-5h54v5h4v5h2v25h-4v5H15v-5h-4V41z"/>
   <path fill="#cf8024" d="M19 33h50v4h4v8H15v-8h4z"/>
   <path fill="#421c2b" d="M20 34H68V37H71V44H17V37H20Z"/>
   <g clip-path="url(#opening-well)">
    <g class="well-light" opacity="0">
     <path fill="#ff951f" d="M14 33h60v14H14z"/>
     <path fill="#ffdc48" d="M16 39h8v-3h9v2h4v-3h9v3h8v-2h8v3h12v7H16z"/>
     <path fill="#fffcbb" d="M20 42h12v-2h9v-2h7v2h10v2h9v4H20z"/>
    </g>
   </g>
   <g class="hinge-inner" visibility="hidden">
    <path fill="#21192e" d="M12 0h64v24H12z"/>
    <path fill="#c47b27" d="M15 1h58v21H15z"/>
    <path fill="#5a2431" d="M18 3h52v16H18z"/>
    <path fill="#843427" d="M21 6h46v11H21z"/>
    <path fill="#682233" d="M22 10h44v2H22z"/>
    <path fill="#ffcd52" d="M15 1h58v2H15zm1 19h56v2H16z"/>
    <path fill="#4b2433" d="M20 20h7v4h-7zm41 0h7v4h-7z"/>
   </g>
   <g class="lid" transform="translate(0 46)">
    <path fill="#241731" d="M11 0v-14h3v-6h5v-4h50v4h5v6h3V0z"/>
    <path fill="#9a382b" d="M14-3v-11h3v-5h5v-2h44v2h5v5h3v11z"/>
    <path fill="#ed7140" d="M17-14v-4h5v-3h44v3h4v4zM15-11h59v3H15z"/>
    <path fill="#ffd059" d="M15-5h58v3H15zM18-6v-10h4v-5h7v3h-4v4h-2v8zm47 0v-8h-2v-4h-4v-3h7v4h4v11z"/>
    <path fill="#fff6b0" d="M24-21h39v2H24zm-6 7h3v7h-3zm47 0h3v7h-3zm-49 9h52v1H16z"/>
    <path fill="#382034" d="M39-9h10v8H39z"/><path fill="#fff386" d="M41-7h6v5h-6z"/>
   </g>
   <path fill="#ad4428" d="M14 46h60v18H14z"/>
   <path fill="#6e2931" d="M16 50h56v3H16zm0 9h56v3H16z"/>
   <path fill="#d48328" d="M15 46h8v21h-8zm50 0h8v21h-8zM16 64h56v4H16z"/>
   <path fill="#ffdf64" d="M16 47h4v16h-4zm49 0h4v16h-4zM21 64h45v2H21zM15 44h58v2H15z"/>
   <path fill="#402340" d="M35 40h18v15H35z"/><path fill="#e59c27" d="M37 42h14v11H37z"/><path fill="#ffea82" d="M37 42h14v3H40v6h-3z"/>
   <path fill="#3c243a" d="M42 45h4v4h-1v2h-2v-2h-1z"/>
 </g>
 <g fill="#ffe590"><path class="star" d="M7 12h2v4h4v2H9v4H7v-4H3v-2h4z"/><path class="star two" d="M78 4h2v5h4v2h-4v5h-2v-5h-4V9h4z"/><path class="star three" d="M79 43h2v3h3v2h-3v3h-2v-3h-3v-2h3z"/></g></svg>`;
}

export function pose(box, index) {
  const [edge, height] = frames[index];
  const interior = box.querySelector(".hinge-inner");
  box
    .querySelector(".lid")
    .setAttribute("transform", `translate(0 ${edge}) scale(1 ${height / 24})`);
  interior.setAttribute("visibility", edge < 34 ? "visible" : "hidden");
  if (edge < 34)
    interior.setAttribute(
      "transform",
      `translate(0 ${edge}) scale(1 ${(34 - edge) / 24})`,
    );
  box
    .querySelector(".well-light")
    .setAttribute("opacity", Math.max(0, Math.min(1, (42 - edge) / 17)));
}

export async function openChest(dialog) {
  dialog.classList.add("opening");
  const box = dialog.querySelector(".treasure");
  const button = dialog.querySelector(".chest");
  button.setAttribute("aria-disabled", "true");
  button.querySelector("b").textContent = "Opened!";
  try {
    for (let i = 0; i < frames.length; i++) {
      pose(box, i);
      await new Promise((resolve) =>
        setTimeout(resolve, i === frames.length - 1 ? 300 : 38),
      );
    }
  } finally {
    dialog.classList.remove("opening");
  }
}
