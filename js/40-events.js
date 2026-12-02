/* ============================================================
   ENGINE — 이벤트
   ============================================================ */
$("#grid").addEventListener("click", e => {
  const sc = e.target.closest("button[data-scene]");
  if(sc){ toggle(byId(sc.dataset.scene)); return; }
  const det = e.target.closest("[data-detail]");
  if(det){ openDetail(byId(det.dataset.detail)); return; }
  const step = e.target.closest("[data-step]");
  if(step){
    const btn = e.target.closest("button[data-d]"); if(!btn) return;
    const c = byId(step.dataset.step);
    setVal(c, cnt(c.id) + Number(btn.dataset.d) * (partOf(c.id).id === "bond" && c.hidden ? 3 : 1));
    return;
  }
  if(e.target.closest(".lvsel")) return;
  const card = e.target.closest(".card");
  if(card) toggle(byId(card.dataset.id));
});
$("#after").addEventListener("click", e => {
  if(!e.target.closest("[data-ask]")) return;
  if(state.open.df_reply) delete state.open.df_reply; else state.open.df_reply = 1;
  render();
});
document.addEventListener("change", e => {
  const s = e.target.closest("[data-lv]"); if(!s) return;
  setVal(byId(s.dataset.lv), Number(s.value));
});
$("#grid").addEventListener("keydown", e => {
  if(e.key !== "Enter" && e.key !== " ") return;
  const card = e.target.closest(".card");
  if(!card || e.target !== card) return;
  e.preventDefault(); toggle(byId(card.dataset.id));
});
$("#rail").addEventListener("click", e => {
  const b = e.target.closest("[data-i]"); if(!b) return;
  const i = Number(b.dataset.i);
  if(i > state.max){ toast(UI.nav.notOpen); return; }
  go(i);
});
$("#cats").addEventListener("click", e => {
  const b = e.target.closest("[data-cat]"); if(!b) return;
  state.cat = b.dataset.cat; renderCats(); renderGrid();
});
$("#onlySel").addEventListener("click", () => {
  state.onlySel = !state.onlySel;
  $("#onlySel").dataset.on = state.onlySel ? 1 : 0;
  renderGrid();
});
$("#q").addEventListener("input", e => { state.q = e.target.value; renderGrid(); });
$("#prev").addEventListener("click", () => step(-1));
$("#next").addEventListener("click", () => {
  const p = PARTS[state.part];
  if(!partOK(p)){ toast(UI.nav.needMin(p.title, p.min)); return; }
  step(1);
});
function step(d){
  let i = state.part + d;
  while(i > 0 && i < PARTS.length){
    const p = PARTS[i];
    if(p.judge && !unlockedInterludes().length){ i += d; continue; }   // 막간 자동 통과
    break;
  }
  if(d > 0) state.max = Math.max(state.max, Math.min(i, PARTS.length - 1));
  go(i);
}
function go(i){
  if(i < 0 || i >= PARTS.length) return;
  if(i > state.max){ toast(UI.nav.notOpen); return; }
  closeDetail();
  state.part = i; state.cat = "ALL"; state.q = "";
  $("#q").value = "";
  render();
  window.scrollTo({ top:0, behavior:"smooth" });
}
