// Gmail compose links carry the two IDs, a text summary and the result link.
const subject = "Pokemon Request Change";

export function request(to, previous, code, p, data, values) {
  if (!/^[\w.%+-]+@[\w.-]+\.[a-z]{2,}$/i.test(to))
    throw Error("Instructor email is not configured");
  const link = new URL("./", location.href);
  link.hash = code;
  const text = [
    "Previous ID: " + previous,
    "New Request ID: " + code,
    "",
    p.form.name + "   Lv. " + p.level + "   " + p.form.types.join("  "),
    "Total XP: " + p.exp.toLocaleString("en-US"),
    p.temperament + "   " + data.catalog.abilities[p.ability] + "   " + (data.catalog.items[p.item] || "No item"),
    ["HP", "Atk", "Def", "SpA", "SpD", "Spe"].map((k,i)=>k+" "+values[i]).join("   "),
    p.moves.map(m=>data.moves[m].name).join("   "),
    "",
    "Open summary: " + link.href,
  ].join("\r\n");
  const query = new URLSearchParams({view:"cm",fs:"1",to,su:subject,body:text});
  return {url:"https://mail.google.com/mail/?" + query};
}
