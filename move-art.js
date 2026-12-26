// One ink with transparent cutouts. The adjacent type flag provides the name.
const shapes = {
  Normal:
    "M6 15Q12 5 18 15C23 23 16 21 12 20C8 21 1 23 6 15ZM2 11a2 2.8 -25 1 1 4 0a2 2.8 -25 1 1-4 0M7 6a2 3 0 1 1 4 0a2 3 0 1 1-4 0M13 6a2 3 0 1 1 4 0a2 3 0 1 1-4 0M18 11a2 2.8 25 1 1 4 0a2 2.8 25 1 1-4 0",
  Fire: "M11 1C12 7 5 9 7 13Q5 12 5 8C0 15 5 22 11 22C7 19 11 15 13 12Q13 15 15 17Q17 20 14 22C23 20 22 10 17 6Q18 10 16 11Q17 5 11 1Z",
  Water:
    "M12 1C10 5 4 11 4 15a8 8 0 0 0 16 0C20 11 14 5 12 1ZM7 14Q7 20 13 20Q8 18 9 14Z",
  Grass:
    "M3 21Q4 18 6 16C2 6 12 6 21 2C22 13 18 22 8 18L5 22ZM7 17L18 7Q11 10 7 17Z",
  Electric: "M12 1H21L13 10H20L5 23L10 13H3Z",
  Ice: "M11 1H13V5L16 3V5L13 7V10L16 8V5L18 4V7L21 5L22 7L19 9L22 10V12L17 10L14 12L17 14L22 12V14L19 15L22 17L21 19L18 17V20L16 19V16L13 14V17L16 19V21L13 19V23H11V19L8 21V19L11 17V14L8 16V19L6 20V17L3 19L2 17L5 15L2 14V12L7 14L10 12L7 10L2 12V10L5 9L2 7L3 5L6 7V4L8 5V8L11 10V7L8 5V3L11 5Z",
  Fighting:
    "M3 10V7a1.8 1.8 0 0 1 3.6 0v3H8V4a1.7 1.7 0 0 1 3.4 0v6H13V5a1.7 1.7 0 0 1 3.4 0v6H18V7a1.6 1.6 0 0 1 3.2 0v7l-4 7H7L3 16v-3a1.5 1.5 0 0 1 1.5-1.5H12q0 3-4 3v2q6 0 6-6.5Z",
  Poison:
    "M6 16C-1 14 1 2 12 2S25 14 18 16V21H15V18H13V21H11V18H9V21H6ZM5 10a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0M14 10a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0",
  Ground: "M1 18L10 3H14L23 18H18L12 8L6 18ZM9 18L12 13L15 18ZM2 20H22V22H2Z",
  Flying:
    "M2 20Q2 8 10 6L23 2Q22 7 16 9L10 11L20 10Q18 14 13 15L8 16L15 17Q11 22 2 20Z",
  Psychic:
    "M1 12Q12-4 23 12Q12 28 1 12ZM6.5 12a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0-11 0M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0",
  Bug: "M6 1L10 4Q12 3 14 4L18 1L19 2L16 6Q18 7 18 9H6Q6 7 8 6L5 2ZM5 11H11V22Q6 21 5 17L2 20L1 18L4 15H1V13H4L1 10L3 9ZM19 11H13V22Q18 21 19 17L22 20L23 18L20 15H23V13H20L23 10L21 9Z",
  Rock: "M1 15L6 6L12 3L15 8L8 18H3ZM10 19L16 10L23 14L19 21H13ZM15 4L20 6L23 12L17 8Z",
  Ghost:
    "M3 22V11a9 9 0 0 1 18 0V22L16 19L12 22L8 19ZM7 11a1.7 2.5 0 1 0 3.4 0a1.7 2.5 0 1 0-3.4 0M14 11a1.7 2.5 0 1 0 3.4 0a1.7 2.5 0 1 0-3.4 0",
  Dragon:
    "M2 22Q4 16 10 14L5 15L2 11L8 6L7 1L13 5L21 1L17 7L23 8L19 11L23 15L19 15Q21 18 20 22H12Q17 15 12 14Q9 19 2 22ZM8 9L13 8L10 11Z",
  Dark: "M15 2A10.2 10.2 0 1 0 22 16A9 9 0 0 1 15 2ZM18 4L19 7L22 8L19 9L18 12L17 9L14 8L17 7Z",
  Steel:
    "M6 2H18L24 12L18 22H6L0 12ZM6.5 12a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0-11 0",
  Fairy:
    "M10 2Q11 11 20 13Q11 15 10 23Q8 15 0 13Q8 11 10 2ZM18 0L19.5 4.5L24 6L19.5 7.5L18 12L16.5 7.5L12 6L16.5 4.5ZM19 16L20 18L22 19L20 20L19 22L18 20L16 19L18 18Z",
};

const image = (width, height, body) =>
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`,
  );
export const splash = `<svg aria-hidden="true" class="paint" viewBox="0 0 150 100">
<path d="M14 19C24 22 30 29 35 22C39 18 23 5 31 3C39 0 36 18 47 16C52 15 51 9 54 9C59 9 54 17 61 18C70 20 77 4 82 8C88 13 68 21 72 27C75 33 92 19 94 24C96 29 78 30 81 36C83 41 92 34 96 39C100 45 86 44 86 48C86 54 116 52 115 58C115 64 92 55 87 58C78 63 94 70 88 74C84 76 78 66 74 71C68 78 93 91 86 96C80 100 72 78 65 79C59 80 66 88 61 90C56 92 58 77 50 81C45 83 44 96 38 94C32 91 41 83 37 79C31 74 19 91 15 85C11 79 28 72 22 66C18 62 11 71 7 65C3 58 23 60 17 54C13 49 0 53 1 46C2 41 14 47 17 42C21 36 7 33 9 30C11 26 18 34 22 31C26 27 10 24 14 19Z"/>
<g>
<circle cx="119" cy="69" r="1.6"/><circle cx="121" cy="83" r="2"/><circle cx="132" cy="79" r=".8"/><circle cx="113" cy="77" r="1.25"/><circle cx="117" cy="29" r="1.2"/><circle cx="131" cy="16" r="2"/><circle cx="101" cy="12" r=".8"/>
<circle cx="23" cy="12" r="2.7"/><circle cx="16" cy="8" r="1.2"/><circle cx="65" cy="7" r="2.4"/><circle cx="92" cy="4" r="1.4"/><circle cx="92" cy="16" r="2.4"/>
<circle cx="106" cy="20" r="3.7"/><circle cx="114" cy="16" r="1.3"/><circle cx="99" cy="31" r="1.5"/><circle cx="105" cy="43" r="2.5"/><circle cx="118" cy="39" r="1.2"/>
<circle cx="125" cy="60" r="3.3"/><circle cx="139" cy="62" r="1.4"/><circle cx="106" cy="67" r="1.3"/><circle cx="103" cy="82" r="3.7"/><circle cx="113" cy="88" r="1.4"/><circle cx="95" cy="88" r="1.6"/><circle cx="70" cy="91" r="2.1"/><circle cx="26" cy="90" r="2.1"/><circle cx="10" cy="75" r="1.8"/><circle cx="8" cy="37" r="1.3"/>
<path d="M65 23C71 21 84 10 88 6Q91 2 94 5Q96 9 90 10Q79 12 65 23M76 62Q84 67 94 69C100 70 99 75 96 75Q93 75 91 72Z"/>
</g></svg>`;

export function moveMetrics(m) {
  const power = m.category === "Status" || !m.power ? "—" : m.power;
  const accuracy = typeof m.accuracy === "number" ? m.accuracy + "%" : "—";
  return `PWR ${power}  ACC ${accuracy}`;
}
export function typeArt(type) {
  if (!Object.hasOwn(shapes, type)) return "";
  return `<svg class="type-art" aria-hidden="true" viewBox="0 0 24 24"><path fill-rule="evenodd" d="${shapes[type]}"/></svg>`;
}
// Colored adaptations of the category symbols from the supplied interface.
const categories = {
  Physical:
    '<path d="M1 8l7-2-2-5 6 3 3-4 2 5 9-3-5 5 6 4-8-1 2 5-6-3-4 4-1-5-7 3 4-5zM11 6l4-2 2 3 3 1-4 1-2 3-2-3-4-1z" fill-rule="evenodd"/>',
  Special:
    '<g stroke="#e4f3ef" stroke-width="1.4" fill="none"><ellipse cx="14" cy="8" rx="11" ry="6"/><ellipse cx="14" cy="8" rx="7" ry="4"/></g><ellipse cx="14" cy="8" rx="3" ry="2"/>',
  Status:
    '<circle cx="14" cy="8" r="6" stroke="#e4f3ef" stroke-width="1.6" fill="none"/><circle cx="14" cy="8" r="3.6"/>',
};
export function categoryArt(category) {
  const img = document.createElement("img");
  img.className = "category-art " + category;
  img.alt = category;
  img.title = category;
  const ink = category === "Physical" ? "#ffe266" : "#f2f6ff";
  img.src = image(28, 16, `<g fill="${ink}">${categories[category]}</g>`);
  return img;
}
