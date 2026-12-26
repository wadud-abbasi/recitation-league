// Capture just the visible summary. All fonts and local art stay in this browser.
async function inline(path) {
  const res=await fetch(path);
  if(!res.ok) throw Error("Missing asset");
  const blob=await res.blob();
  return new Promise((resolve,reject)=>{
    const r=new FileReader();
    r.onload=()=>resolve(r.result);
    r.onerror=reject;
    r.readAsDataURL(blob);
  });
}

export async function snapshot() {
  const tile=document.querySelector(".screens");
  const clone=tile.cloneNode(true);
  // Canvas pixels are not copied by cloneNode or serialized by foreignObject.
  const layers = tile.querySelectorAll("move-pixels canvas");
  clone.querySelectorAll("move-pixels canvas").forEach((copy, index) => {
    const still = new Image();
    still.alt = "";
    still.src = layers[index].toDataURL();
    copy.replaceWith(still);
  });
  const width=tile.offsetWidth,height=tile.offsetHeight;
  const [rules,font]=await Promise.all([fetch("./style.css").then(r=>r.text()),inline("./vt323.woff2")]);
  await Promise.all([...clone.querySelectorAll("img")].map(async img=>{
    if(img.src.startsWith("data:image/"))return;
    if(new URL(img.src).origin!==location.origin){img.remove();return;}
    try{img.src=await inline(img.src);}catch{img.remove();}
  }));
  const styles=document.createElement("style");
  styles.textContent=rules.replace("url(vt323.woff2)",'url("'+font+'")').replaceAll("url(local-menu.png)","none")+
    "\n*{animation:none!important;transition:none!important}body{display:block;min-height:0;margin:0}.screens{width:"+width+"px}";
  const body=document.createElement("body");
  body.className="verified";
  body.append(styles,clone);
  const markup=new XMLSerializer().serializeToString(body);
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+
    '"><foreignObject width="100%" height="100%">'+markup+'</foreignObject></svg>';
  const img=new Image();
  img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
  await img.decode();
  const canvas=document.createElement("canvas");
  canvas.width=width*2;canvas.height=height*2;
  canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
  return canvas.toDataURL("image/png");
}
