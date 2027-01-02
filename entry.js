import { decode } from "./codec.js?v=doubles-1";
const button = document.querySelector("#open");
const error = document.querySelector("#error");
async function open(raw, checkpoint = null) {
  if (button.disabled) return;
  button.disabled = true;
  error.textContent = "";
  try {
    const settings = await (
      await fetch("./settings.json", { cache: "no-store" })
    ).json();
    const code = raw.replace(/\s/g, "");
    const [{ start }, dex] = await Promise.all([
      import("./editor.js?v=doubles-1"),
      fetch("./data.json?v=doubles-1", { cache: "no-cache" }).then((r) => r.json()),
    ]);
    await start({...decode(code,dex),code}, settings, dex, checkpoint);
  } catch (e) {
    if (checkpoint) history.replaceState(null, "");
    error.textContent = e.message;
    button.disabled = false;
  }
}
button.onclick = () => open(document.querySelector("#token").value);
window.addEventListener("hashchange", () => {
  if (location.hash.length > 1) location.reload();
});
if (location.hash.length > 1) {
  const raw = location.hash.slice(1);
  history.replaceState(null, "", location.pathname);
  open(raw);
} else if (history.state?.training) {
  const checkpoint = history.state.training;
  open(checkpoint.code, checkpoint);
}
