/* ============================================================
   결과 시트
   ============================================================ */
function summaryLines(){
  const out = [];
  PARTS.forEach(p => {
    if(p.noExport) return;
    if(p.mode === "read" && !p.judge) return;
    if(p.mode === "scene" && !p.select) return;
    if(p.judge){
      const un = unlockedInterludes();
      if(un.length) out.push({ head:UI.summary.inter, items:un.map(c => ({ t:c.title, s:c.cat })) });
      return;
    }
    let picks = p.choices.filter(c => cnt(c.id));
    if(p.id === "rank" && picks.length) picks = [picks.reduce((a, b) => a.rank <= b.rank ? a : b)];
    if(!picks.length) return;
    out.push({
      head:p.title,
      items:picks.map(c => {
        const n = cnt(c.id);
        let s = [c.cat, c.sub].filter(Boolean).join(" · ");
        if(p.id === "body") return { t:c.title + " " + n + UI.unit.grade, s:UI.level.cum + " " + BODY_CUM[n] };
        if(p.id === "bond") return { t:c.title, s:BOND_TIER[n].label + " · " + (bondFree(c.id) ? UI.summary.freeVoucher : (c.slotOverride || BOND_TIER[n].slot) + UI.unit.slot) };
        if(p.id === "relic" && n > 1) return { t:c.title + " " + UI.summary.times + n, s:s };
        return { t:c.title, s:s };
      })
    });
  });
  return out;
}
function openSummary(){
  $("#sumRes").innerHTML = [
    [UI.summary.budget, budget()], [UI.summary.spent, spent()], [UI.summary.left, left()],
    [UI.summary.rank, rank() + UI.unit.rank + " " + RANK_NAME[rank()]],
    [UI.summary.power, slotUsed() + " / " + slotMax()],
    [UI.summary.bond, bondUsed() + " / " + bondMax()]
  ].map(([k, v]) => `<div>${k} ${v}</div>`).join("");
  $("#sumBody").innerHTML = summaryLines().map(g =>
    `<h3>${g.head}</h3><ul class="sumlist">` +
    g.items.map(it => `<li><b>${esc(it.t)}</b><em>${esc(it.s)}</em></li>`).join("") + `</ul>`
  ).join("") || `<p class="note">${UI.summary.empty}</p>`;
  $("#modal").dataset.open = 1;
}
$("#summary").addEventListener("click", openSummary);
$("#close").addEventListener("click", () => $("#modal").dataset.open = 0);
$("#modal").addEventListener("click", e => { if(e.target.id === "modal") $("#modal").dataset.open = 0; });
