/* ============================================================
   MENU
   ============================================================ */
/* 서랍 내용은 UI.menu.groups 에서 그린다. data-do 값이 MENU 의 키가 된다. */
function renderMenu(){
  const body = $("#drawer .drawer__body");
  if(!body) return;
  body.innerHTML = (UI.menu.groups || []).map(g =>
    `<div class="mgroup">${esc(g.head)}</div>`
    + (g.items || []).map(it =>
        `<button class="mitem${it.danger ? " mitem--danger" : ""}" data-do="${esc(it.act)}">`
        + `<u>${esc(it.code)}</u>`
        + `<div><strong>${esc(it.title)}</strong><em>${esc(it.note || "")}</em></div>`
        + `</button>`
      ).join("")
  ).join("");
}

function setMenu(on){
  $("#drawer").dataset.on = on ? 1 : 0;
  $("#scrim").dataset.on  = on ? 1 : 0;
  $("#menuBtn").dataset.on = on ? 1 : 0;
  $("#menuBtn").setAttribute("aria-expanded", on ? "true" : "false");
  document.body.style.overflow = on && matchMedia("(max-width:820px)").matches ? "hidden" : "";
  if(!on) setTimeout(() => {
    if($("#drawer").dataset.on !== "1"){
      $("#drawer").style.height = ""; $("#scrim").style.opacity = "";
    }
  }, 300);
}
const menuOpen = () => $("#drawer").dataset.on === "1";
$("#menuBtn").addEventListener("click", () => setMenu(!menuOpen()));
$("#menuBtn2").addEventListener("click", () => setMenu(!menuOpen()));
$("#menuClose").addEventListener("click", () => setMenu(false));
$("#scrim").addEventListener("click", () => setMenu(false));
$("#drawer").addEventListener("click", e => {
  const b = e.target.closest("[data-do]"); if(!b) return;
  if(b.dataset.do !== "load") setMenu(false);
  MENU[b.dataset.do] && MENU[b.dataset.do]();
});

/* 바텀시트 드래그 : 위로는 최대높이까지 / 살짝 내리면 복귀 / 많이 내리면 닫힘 */
const drawerEl = $("#drawer");
const gripEl   = document.querySelector(".drawer__grip");
const isSheet   = () => matchMedia("(max-width:820px)").matches;
const sheetBase = () => Math.round(window.innerHeight * 0.72);
const sheetMax  = () => Math.round(window.innerHeight * 0.92);
let sheetDrag = null;
gripEl.addEventListener("pointerdown", e => {
  if(!isSheet() || !menuOpen()) return;
  sheetDrag = { y:e.clientY, h:drawerEl.getBoundingClientRect().height, last:e.clientY, lastT:performance.now(), v:0 };
  drawerEl.style.transition = "none";
  try{ gripEl.setPointerCapture(e.pointerId); }catch(err){}
  e.preventDefault();
});
gripEl.addEventListener("pointermove", e => {
  if(!sheetDrag) return;
  const now = performance.now(), dt = now - sheetDrag.lastT;
  if(dt > 0) sheetDrag.v = (e.clientY - sheetDrag.last) / dt;
  sheetDrag.last = e.clientY; sheetDrag.lastT = now;
  const h = Math.min(sheetMax(), Math.max(64, sheetDrag.h - (e.clientY - sheetDrag.y)));
  drawerEl.style.height = h + "px";
  $("#scrim").style.opacity = String(Math.max(.18, Math.min(1, h / sheetBase())));
});
function endSheetDrag(){
  if(!sheetDrag) return;
  const v = sheetDrag.v; sheetDrag = null;
  drawerEl.style.transition = ""; $("#scrim").style.opacity = "";
  const h = drawerEl.getBoundingClientRect().height, base = sheetBase();
  if(v > 0.7 || h < base * 0.62){ setMenu(false); return; }
  drawerEl.style.height = h < base ? "" : Math.min(h, sheetMax()) + "px";
}
gripEl.addEventListener("pointerup", endSheetDrag);
gripEl.addEventListener("pointercancel", endSheetDrag);
window.addEventListener("resize", () => { if(!isSheet()) drawerEl.style.height = ""; });
