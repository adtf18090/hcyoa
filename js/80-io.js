/* ============================================================
   유틸
   ============================================================ */
function download(name, data, mime){
  const blob = data instanceof Blob ? data : new Blob([data], { type:mime || "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function stamp(){
  const d = new Date(), p = n => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
}
function fileBase(){ return (META.title || "CYOA").replace(/[^\w가-힣]+/g, "_") + "_" + stamp(); }
async function copyText(t){
  try{ await navigator.clipboard.writeText(t); toast(UI.msg.copied); }
  catch(e){
    const ta = document.createElement("textarea");
    ta.value = t; document.body.appendChild(ta); ta.select();
    try{ document.execCommand("copy"); toast(UI.msg.copied); }catch(e2){ toast(UI.msg.copyFail); }
    ta.remove();
  }
}
const picked = () => Object.keys(state.sel).length;

function applyState(src, label){
  if(!src || typeof src !== "object"){ toast(UI.msg.noBuild); return false; }
  const picks = src.picks || src.sel || src;
  const next = {}; let unknown = 0;
  for(const id in picks){
    const c = byId(id), n = Math.max(0, Math.floor(Number(picks[id]) || 0));
    if(!c){ unknown++; continue; }
    if(n) next[id] = n;
  }
  state.sel = next;
  state.open = (src.open && typeof src.open === "object") ? Object.assign({}, src.open) : {};
  state.max = Math.max(0, Math.min(PARTS.length - 1, Number(src.max) || 0));
  clearBroken(); render();
  toast(UI.msg.loaded(label, picked(), unknown));
  return true;
}

/* 저장 / 불러오기 */
function saveFile(){
  download(fileBase() + ".cyoa.json", JSON.stringify({
    app:"hell-cyoa", version:1, title:META.title, savedAt:new Date().toISOString(),
    part:state.part, max:state.max, picks:state.sel, open:state.open,
    summary:{ budget:budget(), spent:spent(), left:left(), rank:rank() },
    code:encodeBuild()
  }, null, 2), "application/json");
  toast(UI.msg.saved(picked()));
}
$("#fileIn").addEventListener("change", e => {
  const f = e.target.files && e.target.files[0];
  e.target.value = ""; if(!f) return;
  const r = new FileReader();
  r.onload = () => {
    let d = null;
    try{ d = JSON.parse(String(r.result)); }catch(err){ toast(UI.msg.badJson); return; }
    if(applyState(d, f.name)){
      setMenu(false); showCover(false);
      if(Number.isInteger(d.part)) go(Math.min(d.part, PARTS.length - 1));
    }
  };
  r.onerror = () => toast(UI.msg.readFail);
  r.readAsText(f);
});

/* 빌드 코드 */
const b64enc = s => btoa(String.fromCharCode.apply(null, new TextEncoder().encode(s)));
const b64dec = s => new TextDecoder().decode(Uint8Array.from(atob(s), ch => ch.charCodeAt(0)));
function encodeBuild(){
  const picks = Object.keys(state.sel).filter(id => state.sel[id])
    .map(id => state.sel[id] > 1 ? id + "*" + state.sel[id] : id).join(";");
  const body = picks + "|" + state.max;
  if(!body) return "HELL1-";
  return "HELL1-" + b64enc(body).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
}
function decodeBuild(code){
  let s = String(code).trim().replace(/\s+/g, "");
  if(!/^HELL1-/.test(s)) throw new Error("prefix");
  s = s.slice(6).replace(/-/g, "+").replace(/_/g, "/");
  if(!s) return { picks:{}, text:{} };
  while(s.length % 4) s += "=";
  const raw = b64dec(s).split("|");
  const picks = {};
  (raw[0] || "").split(";").filter(Boolean).forEach(tk => {
    const a = tk.split("*"); picks[a[0]] = Math.max(1, Number(a[1] || 1));
  });
  return { picks, max:Number(raw[1]) || 0 };
}

/* 빌드 텍스트 */
function buildText(){
  const L = [META.title + " · " + META.sub, "─".repeat(34)];
  L.push(UI.io.textStat(budget(), spent(), left(), rank(), RANK_NAME[rank()]));
  L.push(UI.io.textSlot(slotUsed(), slotMax(), bondUsed(), bondMax()));
  summaryLines().forEach(g => {
    L.push("", UI.summary.groupMark + g.head);
    g.items.forEach(it => L.push("   · " + it.t));
  });
  return L.join("\n");
}

/* 공용 IO 시트 */
function openIO(o){
  $("#ioTitle").textContent = o.title;
  $("#ioNote").textContent = o.note || "";
  $("#ioLabel").textContent = o.label || "DATA";
  const ta = $("#ioText");
  ta.value = o.value || ""; ta.readOnly = !!o.readonly;
  $("#ioFoot").innerHTML = o.actions.map((a, i) =>
    `<button class="btn ${a.kind === "red" ? "btn--red" : ""}" data-a="${i}"><span>${a.label}</span></button>`
  ).join("") + `<button class="btn btn--ghost" data-a="close"><span>${UI.io.close}</span></button>`;
  $("#ioFoot").onclick = e => {
    const b = e.target.closest("[data-a]"); if(!b) return;
    if(b.dataset.a === "close"){ $("#io").dataset.open = 0; return; }
    o.actions[Number(b.dataset.a)].fn(ta.value);
  };
  $("#io").dataset.open = 1;
  if(!o.readonly) setTimeout(() => ta.focus(), 60);
}
$("#io").addEventListener("click", e => { if(e.target.id === "io") $("#io").dataset.open = 0; });

/* 확인 시트 */
let askFn = null;
function ask(title, body, yes, fn){
  $("#askTitle").textContent = title; $("#askBody").textContent = body;
  $("#askYes").querySelector("span").textContent = yes;
  askFn = fn; $("#ask").dataset.open = 1;
}
$("#askNo").addEventListener("click", () => $("#ask").dataset.open = 0);
$("#ask").addEventListener("click", e => { if(e.target.id === "ask") $("#ask").dataset.open = 0; });
$("#askYes").addEventListener("click", () => {
  $("#ask").dataset.open = 0; const f = askFn; askFn = null; f && f();
});
function askReset(){
  ask(UI.io.resetTitle,
    UI.io.resetBody(picked()),
    UI.io.resetYes,
    () => {
      state.sel = {}; state.open = {}; state.max = 0; state.part = 0;
      state.onlySel = false; $("#onlySel").dataset.on = 0;
      if(typeof autoClear === "function") autoClear();
      render(); showCover(true); toast(UI.msg.reset);
    });
}
