/* ============================================================
   상세 시트
   ============================================================ */
let detailId = null;
function openDetail(c){ if(!c) return; detailId = c.id; renderDetail(); $("#detail").dataset.open = 1; }
function closeDetail(){ $("#detail").dataset.open = 0; detailId = null; }
/* 서술 블록.
   육신은 levels 표가, 출항은 담당자 대사가 서술을 대신하므로
   비어 있다고 해서 미작성 안내를 띄우지 않는다. */
function flavorBlock(c, p, n, veil){
  const wrap = (label, text) => `<div class="dt__flavor"><i>${label}</i>${esc(text)}</div>`;
  const label = p.judge ? UI.detail.sceneLabel : UI.detail.flavorLabel;
  if(veil) return wrap(label, UI.detail.veiled);
  if(p.depart && c.by) return wrap(UI.detail.sceneLabel, c.by[departWho().key]);
  if(c.flavor) return wrap(label, c.flavor);
  if(p.id === "body") return "";                 /* 단계 서술이 위에 있다 */
  return wrap(UI.detail.flavorLabel, UI.detail.noFlavor);
}
/* 인연 : 등급별 전언. 아스타로트가 전하고, 본인 말이 뒤따른다 */
function bondLines(c, n){
  if(typeof BOND_LINES === "undefined" || !n) return "";
  const src = BOND_LINES[c.id] || {};
  /* 아직 안 쓴 인연은 플레이스홀더 전언이 대신 들어간다 */
  const t = src[String(n)] || (PLACEHOLDER.on ? PLACEHOLDER.bond : null);
  if(!t) return "";
  const relay = x => `<div class="dt__relay"><b>${esc(UI.detail.relayWho)}</b><div>${esc(x)}</div></div>`;
  const said  = x => `<div class="dt__voice"><b>${esc(c.title)}</b><div>${esc(x)}</div></div>`;
  let out = `<div class="dt__mark">${esc(BOND_TIER[n].label)} · ${UI.detail.sayMark}</div>`;
  if(t.lead) out += relay(t.lead);
  if(t.say)  out += said(t.say);
  if(t.item){
    out += t.itemLead ? relay(t.itemLead) : `<div class="dt__mark">${UI.detail.itemMark}</div>`;
    out += said(t.item);
  }
  if(t.tail) out += relay(t.tail);
  if(n === 3 && src.extras) src.extras.forEach(x => {
    const w = BOND_EXTRA_WHEN[x.when];
    if(!w || !w()) return;
    out += `<div class="dt__mark">${esc(x.label)}</div>`;
    if(x.text) out += `<p class="dt__desc">${esc(x.text)}</p>`;
    if(x.say)  out += said(x.say);
  });
  if(t.contact) out += `<div class="dt__contact"><b>${UI.detail.contact}</b>${esc(t.contact)}</div>`;
  return out;
}
function renderDetail(){
  if(!detailId) return;
  const c = byId(detailId); if(!c) return closeDetail();
  const p = partOf(c.id);
  const i = indexIn(p, c);
  const n = cnt(c.id), lock = lockOf(c), locked = lock && !n;
  const veil = veiled(c);

  const rel = [];
  if(c.unlock) rel.push(`<b>${UI.detail.unlockCond}</b> ${esc(c.unlock)}`);
  if(c.req) rel.push(`<b>${UI.detail.req}</b> ${esc(reqText(c.req))}`);
  if(c.no) rel.push(`<b>${UI.detail.conflict}</b> ${c.no.map(id => (byId(id) || {}).title).join(", ")}`);
  if(c.lock) rel.push(`<b>${UI.detail.locks}</b> ${c.lock.map(id => (byId(id) || {}).title).join(", ")}`);
  if(c.max > 1) rel.push(`<b>${UI.detail.multi}</b> ${c.max === Infinity ? UI.detail.multiFree : UI.detail.multiMax(c.max)}`);
  if(p.id === "bg"){
    const k = c.perk || {};
    const t = [];
    /* 무료권은 인연 등급 하나에만 쓰이므로 이름을 BOND_TIER 에서 그대로 가져온다 */
    const vc = { 1:k.ac || 0, 2:k.bond || 0, 3:k.tie || 0 };
    [1, 2, 3].forEach(g => { if(vc[g]) t.push(BOND_TIER[g].label + UI.unit.voucher + " " + vc[g]); });
    if(k.relic) t.push(UI.detail.relic + " " + k.relic);
    if(k.relicStd) t.push(UI.detail.relicStd + " " + k.relicStd);
    if(c.rankStart) t.push(UI.detail.rankStart(c.rankStart));
    if(c.rankHalf) t.push(UI.detail.rankHalf);
    if(c.bodyCap) t.push(UI.detail.bodyCapPerk(c.bodyCap));
    rel.push(`<b>${UI.detail.perk}</b> ${t.length ? t.join(" · ") : UI.detail.perkNone}`);
    const vt = [3, 2, 1].filter(g => vc[g]).map(g => BOND_TIER[g].label + " " + vc[g]).join(" · ");
    rel.push(`<b>${UI.detail.bond}</b> ${UI.detail.bondBase(BOND_BASE)}${vt ? UI.detail.bondVoucher(vt) : ""}`);
  }
  if(p.id === "rank"){
    const cum = rankCumCost(c.rank);
    rel.push(`<b>${UI.detail.stepCost}</b> ${rankStepCost(c.rank) === 0 ? UI.detail.free : UI.detail.cost(rankStepCost(c.rank))}`);
    rel.push(`<b>${UI.detail.cum}</b> ${cum}${cum !== RANK_CUM[c.rank] ? UI.detail.listPrice(RANK_CUM[c.rank]) : ""}`);
    rel.push(`<b>${UI.detail.bodyLimit}</b> ${RANK_BODY[c.rank]}${UI.unit.grade} · <b>${UI.detail.powerSlot}</b> ${RANK_SLOT[c.rank]}`);
  }

  let levels = "";
  if(p.id === "body" && c.levels){
    levels = `<div class="dt__levels">
      <div class="lvrow" data-on="1"><b>${n}${UI.unit.grade}</b><span>${esc(c.levels[n])}</span><u>${UI.level.cum} ${BODY_CUM[n]}</u></div>
      ${n < bodyCap() ? `<div class="lvrow lvrow--next"><b>${n + 1}${UI.unit.grade}</b><span>${UI.level.nextStep} · ${BODY_CUM[n + 1] - BODY_CUM[n]} ${UI.level.cost}</span><u>${UI.level.cum} ${BODY_CUM[n + 1]}</u></div>` : ""}
    </div>`;
  }
  if(p.id === "bond"){
    /* 등급 설명은 data/00-meta.js 의 BOND_TIER 에 있다 */
    levels = `<div class="dt__levels">
      <div class="lvrow" data-on="1"><b>${BOND_TIER[n].label}</b><span>${esc(BOND_TIER[n].desc)}</span><u>${c.slotOverride && n ? c.slotOverride : BOND_TIER[n].slot}${UI.unit.slot}</u></div>
    </div>`;
  }

  $("#dtBody").innerHTML = `
    ${artHTML(c, i)}
    <div class="dt__cat">${esc(p.code)}${c.cat ? " · " + esc(c.cat) : ""}${c.role ? " · " + esc(c.role) : ""} · ${UI.detail.no}${String(i + 1).padStart(2, "0")}</div>
    <h2>${veil ? UI.card.veilTitle : esc(c.title)}</h2>
    ${c.quote && !veil ? `<div class="dt__quote">${esc(c.quote)}</div>` : ""}
    <div class="card__meta">${veil ? "" : priceChip(c)}${veil ? "" : (c.tags || []).map(t => `<span class="tag">${esc(t)}</span>`).join("")}${veil ? "" : todoTag(c)}</div>
    ${c.desc && !veil ? `<p class="dt__desc">${esc(c.desc)}</p>` : ""}
    ${levels}
    ${flavorBlock(c, p, n, veil)}
    ${veil || !c.voice ? "" : `<div class="dt__voice"><b>${esc(c.voice.who)}</b><div>${esc(c.voice.text)}</div></div>`}
    ${p.id === "bond" && !veil ? bondLines(c, n) : ""}
    ${c.note ? `<div class="dt__rel"><b>${UI.detail.note}</b> ${esc(c.note)}</div>` : ""}
    ${rel.length && !veil ? `<div class="dt__rel">${rel.join("<br>")}</div>` : ""}
    ${locked && !veil ? `<div class="lockmsg">${esc(lock)}</div>` : ""}
  `;

  let act = "";
  if(p.mode === "read"){
    act = "";
  } else if(p.mode === "level"){
    act = levelSelect(c, p, n);
  } else if(p.mode === "count" && (c.max || 1) > 1){
    const label = c.max === Infinity ? n + " " + UI.unit.coin : n + " / " + c.max;
    act = `<div class="step" data-step="${c.id}">
        <button data-d="-1">−</button><b>${label}</b><button data-d="1">+</button>
      </div>`;
  } else if(locked){
    act = `<button class="btn" disabled><span>${UI.detail.cantPick}</span></button>`;
  } else {
    act = `<button class="btn ${n ? "btn--ghost" : "btn--red"}" data-toggle="${c.id}"><span>${n ? UI.detail.release : UI.detail.pick}</span></button>`;
  }
  $("#dtFoot").innerHTML = act + `<button class="btn btn--ghost" data-close><span>${UI.detail.close}</span></button>`;
}
$("#dtFoot").addEventListener("click", e => {
  if(e.target.closest("[data-close]")){ closeDetail(); return; }
  const step2 = e.target.closest("[data-step]");
  if(step2){
    const btn = e.target.closest("button[data-d]"); if(!btn) return;
    const c = byId(step2.dataset.step);
    setVal(c, cnt(c.id) + Number(btn.dataset.d));
    return;
  }
  const t = e.target.closest("[data-toggle]");
  if(t) toggle(byId(t.dataset.toggle));
});
$("#detail").addEventListener("click", e => { if(e.target.id === "detail") closeDetail(); });
