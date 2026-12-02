/* ============================================================
   타이틀 화면
   ============================================================ */
function showCover(on){
  $("#cover").dataset.on = on ? 1 : 0;
  document.body.style.overflow = on ? "hidden" : "";
  if(!on) window.scrollTo({ top:0 });
}
$("#coverStart").addEventListener("click", () => { showCover(false); render(); });
$("#coverLoad").addEventListener("click", () => $("#fileIn").click());
$("#coverCode").addEventListener("click", () => { showCover(false); MENU.codein(); });

/* ============================================================
   메뉴 액션
   ============================================================ */
const MENU = {
  save: saveFile,
  load: () => $("#fileIn").click(),
  codeout: () => openIO({
    title:UI.io.codeTitle, label:UI.io.codeLabel, value:encodeBuild(), readonly:true,
    note:UI.io.codeOutNote,
    actions:[{ label:UI.io.copy, kind:"red", fn:v => copyText(v) }]
  }),
  codein: () => openIO({
    title:UI.io.codeInTitle, label:UI.io.codeLabel, value:"",
    note:UI.io.codeInNote,
    actions:[{ label:UI.io.apply, kind:"red", fn:v => {
      let d; try{ d = decodeBuild(v); }catch(e){ toast(UI.msg.badCode); return; }
      if(applyState(d, UI.io.codeName)) $("#io").dataset.open = 0;
    }}]
  }),
  text: () => openIO({
    title:UI.io.textTitle, label:UI.io.textLabel, value:buildText(), readonly:true,
    note:UI.io.textNote,
    actions:[
      { label:UI.io.copy, kind:"red", fn:v => copyText(v) },
      { label:UI.io.saveTxt, fn:v => { download(fileBase() + ".txt", v); toast(UI.msg.textSaved); } }
    ]
  }),
  image: () => { renderImagePick(); $("#imgpick").dataset.open = 1; },
  sheet: openSummary,
  cover: () => showCover(true),
  reset: askReset
};

