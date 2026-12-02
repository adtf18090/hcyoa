/* ============================================================
   키보드 · 토스트 · 부팅
   ============================================================ */
document.addEventListener("keydown", e => {
  if(e.key === "Escape"){
    if($("#ask").dataset.open === "1"){ $("#ask").dataset.open = 0; return; }
    if($("#io").dataset.open === "1"){ $("#io").dataset.open = 0; return; }
    if($("#imgpick").dataset.open === "1"){ $("#imgpick").dataset.open = 0; return; }
    if($("#imgv").dataset.open === "1"){ closeImage(); return; }
    if($("#detail").dataset.open === "1"){ closeDetail(); return; }
    if($("#modal").dataset.open === "1"){ $("#modal").dataset.open = 0; return; }
    if(menuOpen()) setMenu(false);
    return;
  }
  if($("#cover").dataset.on === "1"){
    if(e.key === "Enter" || e.key === " "){ e.preventDefault(); showCover(false); render(); }
    return;
  }
  if(/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) return;
  if(e.key.toLowerCase() === "m") setMenu(!menuOpen());
  if(e.key === "ArrowLeft")  step(-1);
  if(e.key === "ArrowRight") step(1);
});
/* 제목과 표지는 data/00-meta.js 의 META 에서 온다.
   {ITEMS} = 전체 선택지 수, {STAGES} = 단계 수 */
function paintMeta(){
  const put = (sel, text) => { const el = $(sel); if(el) el.textContent = text; };
  const fill = t => String(t || "")
    .replace(/\{ITEMS\}/g, ALL.length)
    .replace(/\{STAGES\}/g, PARTS.length);

  put("#brandTitle", META.title);
  put("#brandSub", META.sub);
  document.title = META.title + UI.docTitleSuffix;

  const cv = META.cover || {};
  put("#coverTag", cv.tag || META.sub);
  put("#coverTitle", META.title);
  const sub = $("#coverSub");
  if(sub) sub.innerHTML = (cv.sub || []).map(t => esc(fill(t))).join("<br>");
  const body = $("#coverBody");
  if(body) body.innerHTML = (cv.body || []).map(t => `<p>${esc(fill(t))}</p>`).join("");
  put("#coverFoot", fill(cv.foot));
}
paintUI();      /* 마크업의 data-ui 자리를 UI 문구로 채운다 */
renderMenu();   /* 메뉴 서랍을 UI.menu 에서 그린다 */
paintMeta();

const resumed = resume();
render();
if(resumed){
  showCover(false);
  toast(UI.nav.resume(PARTS[state.part].title));
} else {
  showCover(true);
}
window.addEventListener("beforeunload", () => {
  try{
    if(Object.keys(state.sel).length || state.max) localStorage.setItem(AUTOKEY, JSON.stringify(snapshot()));
  }catch(e){}
});
