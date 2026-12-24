// A compose URL carries text. The optional mail file also embeds the rendered tile.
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
  return {to, text, link:link.href, url:"https://mail.google.com/mail/?" + query};
}

const wrap = base64 => base64.match(/.{1,76}/g).join("\r\n");
const encoded = text => wrap(btoa(String.fromCharCode(...new TextEncoder().encode(text))));
export function draft({to, text, link}, png) {
  const escaped=text.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
  const html='<div style="white-space:pre-wrap;overflow-wrap:anywhere">'+escaped+
    '</div><p><a href="'+link+'">View in Recitation League</a></p>'+
    '<img src="cid:tile" style="max-width:100%;height:auto" alt="Summary tile">';
  const lines=[
    "X-Unsent: 1", "To: "+to,"Subject: "+subject,"MIME-Version: 1.0",
    'Content-Type: multipart/alternative; boundary="choices"', "",
    "--choices","Content-Type: text/plain; charset=utf-8","Content-Transfer-Encoding: base64","",encoded(text),
    "--choices",'Content-Type: multipart/related; boundary="tilepart"', "",
    "--tilepart","Content-Type: text/html; charset=utf-8","Content-Transfer-Encoding: base64","",encoded(html),
    "--tilepart","Content-Type: image/png","Content-Transfer-Encoding: base64",
    "Content-ID: <tile>",'Content-Disposition: inline; filename="summary.png"', "",wrap(png.split(",")[1]),
    "--tilepart--","--choices--",""
  ];
  return new Blob([lines.join("\r\n")],{type:"message/rfc822"});
}
