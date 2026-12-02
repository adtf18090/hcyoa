/* ============================================================
   ENGINE — 렌더
   ============================================================ */
function renderGauges(){
  const l = left(), b = budget();
  const su = slotUsed(), sm = slotMax();
  const bu = bondUsed(), bm = bondMax();
  const bar = (label, val, sub, pct, warn) => `<div class="gauge ${warn ? "gauge--warn" : ""}">
    <div class="gauge__label">${label}</div>
    <div class="gauge__val">${val}<small>${sub}</small></div>
    <div class="gauge__track"><div class="gauge__fill" style="width:${Math.max(0, Math.min(100, pct))}%"></div></div>
  </div>`;
  $("#gauges").innerHTML =
      bar(UI.gauge.karma, l, "/" + (b || UI.gauge.noBudget), b ? l / b * 100 : 0, l < 0)
    + bar(UI.gauge.power, su, "/" + sm, sm ? su / sm * 100 : 0, su > sm)
    + bar(UI.gauge.bond, bu, "/" + bm + (voucherLeftText() ? " +" : ""), bm ? bu / bm * 100 : 0, bu > bm);
}
function renderRail(){
  $("#rail").innerHTML = PARTS.map((p, i) => {
    if(p.judge && !unlockedInterludes().length && state.part !== i) return "";
    const locked = i > state.max;
    const n = partPicked(p);
    const done = !locked && (p.mode === "scene" ? n > 0 : (n >= (p.min || 0) && n > 0));
    return `<button class="rail__btn" data-i="${i}" data-on="${i === state.part ? 1 : 0}"
      data-done="${done ? 1 : 0}" data-lock="${locked ? 1 : 0}">
      <b>${locked ? UI.rail.lockedMark : p.code.replace(UI.rail.stripCode, "")}</b><i>${locked ? UI.rail.locked : p.title}</i>${!locked && n ? `<u>${n}</u>` : ""}
    </button>`;
  }).join("");
}
function renderHead(){
  const p = PARTS[state.part];
  $("#pNo").textContent = p.code.replace(UI.rail.stripCode, "").replace(".", "·");
  $("#pCode").textContent = p.code + (p.speaker ? " · " + p.speaker : "");
  $("#pTitle").textContent = p.title;
  $("#pDesc").textContent = p.desc || "";
  const bits = [];
  if(p.mode === "single") bits.push(`<span>${UI.head.single}</span>`);
  else if(p.mode === "level") bits.push(`<span>${UI.head.level}</span>`);
  else if(p.mode === "count") bits.push(`<span>${UI.head.count}</span>`);
  else bits.push(`<span>${UI.head.multi}</span>`);
  if(p.free) bits.push(`<span>${UI.head.free}</span>`);
  if(p.min)  bits.push(`<span><em>${p.min}</em> ${UI.head.min}</span>`);
  if(p.max != null && p.mode !== "read") bits.push(`<span>${UI.head.max} <em>${p.max}</em></span>`);
  if(p.id === "body") bits.push(`<span>${UI.head.bodyCap} <em>${bodyCap()}</em>${UI.unit.grade}</span>`);
  if(p.id === "power") bits.push(`<span>${UI.head.slot} <em>${slotUsed()}</em> / ${slotMax()}</span>`);
  if(p.id === "bond"){
    bits.push(`<span>${UI.head.bondSlot} <em>${bondUsed()}</em> / ${bondMax()}</span>`);
    const vt = voucherLeftText();
    if(vt) bits.push(`<span>${UI.head.voucher} <em>${vt}</em></span>`);
  }
  if(p.id === "rank") bits.push(`<span>${UI.head.rankNow} <em>${rank()}</em>${UI.unit.rank} · ${RANK_NAME[rank()]}</span>`);
  $("#pRule").innerHTML = bits.join("<i>·</i>");
  $("#pNote").innerHTML = p.note ? p.note : "";
  $("#pNote").style.display = p.note ? "" : "none";
}

/* 카드 가시성 : 히든 권능은 1급 전에는 목록에 없고,
   레비아탄 본체(secret) 는 조건을 만족하기 전까지 존재 자체가 없다 */
function visible(c){
  const p = partOf(c.id);
  if(p.id === "power" && c.hidden && rank() !== 1) return false;
  if(c.secret && !condOK(c.id)) return false;
  return true;
}
/* 가려진 카드 : 막간(전체) / 히든 인연(이름과 직함만) */
function veiled(c){
  const p = partOf(c.id);
  if(p.judge) return !condOK(c.id);
  if(p.id === "bond" && c.hidden) return !condOK(c.id);
  return false;
}
function catsOf(p){
  const list = p.choices.filter(c => visible(c));
  return ["ALL", ...Array.from(new Set(list.map(c => c.cat).filter(Boolean)))];
}
function renderCats(){
  const p = PARTS[state.part];
  const cats = catsOf(p);
  if(!cats.includes(state.cat)) state.cat = "ALL";
  $("#cats").innerHTML = cats.map(c =>
    `<button class="chip" data-cat="${c}" data-on="${state.cat === c ? 1 : 0}"><span>${c === "ALL" ? UI.cats.all : c}</span></button>`
  ).join("");
  $("#tools").style.display = (p.mode === "scene" || p.noCat || p.choices.length <= 6) ? "none" : "";
}
function priceChip(c){
  const p = partOf(c.id);
  if(p.free || p.mode === "read") return "";
  if(p.id === "bg")   return `<span class="cost cost--gain">${UI.price.budget} ${c.budget}</span>`;
  if(p.id === "rank"){
    const cum = rankCumCost(c.rank);
    return `<span class="cost">${rankStepCost(c.rank) === 0 ? UI.price.free : "−" + rankStepCost(c.rank)}</span>`
         + `<span class="tag">${UI.price.cum} ${cum}${cum !== RANK_CUM[c.rank] ? ` (${UI.price.listPrice} ${RANK_CUM[c.rank]})` : ""}</span>`;
  }
  if(p.id === "body"){
    const n = cnt(c.id);
    const nx = n < bodyCap() ? BODY_CUM[n + 1] - BODY_CUM[n] : null;
    return `<span class="cost">${UI.price.cum} ${BODY_CUM[n]}</span>` + (nx ? `<span class="tag">${UI.price.next} −${nx}</span>` : "");
  }
  if(p.id === "bond") return "";   /* 등급과 칸 수는 아래 드롭다운이 보여준다 */
  if(c.price == null) return "";
  return `<span class="cost ${c.price < 0 ? "cost--gain" : ""}">${c.price < 0 ? "+" + (-c.price) : "−" + c.price}</span>`;
}
function artHTML(c, i){
  const src = imgOf(c);
  if(src) return `<div class="card__art"><img src="${esc(src)}" alt="" loading="lazy"></div>`;
  return `<div class="card__art card__art--dummy"><i>${UI.card.noArt}</i><b>${String(i + 1).padStart(2, "0")}</b></div>`;
}
/* 아직 안 채운 칸이 있는 카드에 붙는 표 */
function todoTag(c){
  if(!PLACEHOLDER.mark || !c._todo || !c._todo.length) return "";
  const show = c._todo.filter(f => (PLACEHOLDER.markFields || []).indexOf(f) >= 0);
  if(!show.length) return "";
  return `<span class="tag tag--todo" title="${esc(show.join(", "))}">${UI.card.todo}</span>`;
}

function levelSelect(c, p, n){
  let opts = "";
  if(p.id === "body"){
    const cap = bodyCap();
    for(let k = 0; k <= 4; k++){
      const bad = k === n ? null : (k > cap ? UI.lock.shortCap : canSet(c, k));
      opts += `<option value="${k}" ${k === n ? "selected" : ""} ${bad ? "disabled" : ""}>`
            + `${k}${UI.unit.grade}${k ? " · " + UI.level.cum + " " + BODY_CUM[k] : ""}${bad ? " (" + shortWhy(bad) + ")" : ""}</option>`;
    }
  } else {
    const free = bondFree(c.id);
    const tiers = c.hidden ? [0, 3] : [0, 1, 2, 3];
    tiers.forEach(k => {
      const slot = k ? (c.slotOverride || BOND_TIER[k].slot) : 0;
      const bad = k === n ? null : canSet(c, k);
      opts += `<option value="${k}" ${k === n ? "selected" : ""} ${bad ? "disabled" : ""}>`
            + `${k ? BOND_TIER[k].label + " · " + slot + UI.unit.slot + (k === n && free ? ` (${UI.level.freeMark})` : "") : UI.level.none}`
            + `${bad ? " (" + shortWhy(bad) + ")" : ""}</option>`;
    });
  }
  return `<label class="lvsel ${n ? "lvsel--on" : ""}">
      <select data-lv="${c.id}">${opts}</select>
    </label>`;
}
/* 드롭다운 안에 들어갈 만큼 짧게 줄인 사유 */
function shortWhy(msg){
  if(msg.indexOf(UI.unit.slot) >= 0) return UI.lock.shortRoom;
  if(msg.indexOf(UI.lock.shortKarma) >= 0) return UI.lock.shortKarma;
  if(msg.indexOf(UI.head.bodyCap) >= 0) return UI.lock.shortCap;
  return UI.lock.shortNo;
}
/* 어떤 등급도 고를 수 없으면 카드 자체를 잠근다 */
const AFFORD_PARTS = ["rank", "trait", "power", "relic"];
function bondBlocked(c){
  if(cnt(c.id)) return false;
  return (c.hidden ? [3] : [1, 2, 3]).every(k => !!canSet(c, k));
}
function renderGrid(){
  const p = PARTS[state.part];
  if(p.mode === "scene"){ renderScene(p); return; }
  $("#grid").classList.remove("grid--scene");
  const q = state.q.trim().toLowerCase();
  const list = p.choices.filter(c => {
    if(!visible(c)) return false;
    if(state.cat !== "ALL" && c.cat !== state.cat) return false;
    if(state.onlySel && !cnt(c.id)) return false;
    if(!q) return true;
    if(veiled(c)) return false;
    return (c.title + " " + (c.desc || "") + " " + (c.flavor || "") + " " +
            (c.tags || []).join(" ") + " " + (c.cat || "") + " " + (c.sub || ""))
      .toLowerCase().includes(q);
  });
  if(!list.length){
    $("#grid").innerHTML = `<div class="empty">${UI.card.empty}</div>`;
    return;
  }
  $("#grid").innerHTML = list.map(c => {
    const i = p.choices.indexOf(c);
    const n = cnt(c.id);
    let lock = lockOf(c);
    if(!lock && p.id === "bond" && bondBlocked(c)) lock = UI.card.noRoom;
    /* 업이나 슬롯이 모자라 아직 집을 수 없는 것도 잠가서 보여준다 */
    if(!lock && !n && AFFORD_PARTS.indexOf(p.id) >= 0) lock = canSet(c, 1);
    const locked = lock && !n;
    const veil = veiled(c);
    const open = p.judge && !veil;

    let foot;
    if(p.judge){
      foot = `<div class="pick"><span>${veil ? UI.card.locked : UI.card.unlocked}</span></div>`;
    } else if(veil){
      foot = `<div class="pick"><span>${UI.card.cantPick}</span></div>`;
    } else if(p.mode === "level"){
      foot = levelSelect(c, p, n);
    } else if(p.mode === "count" && (c.max || 1) > 1){
      foot = `<div class="step" data-step="${c.id}">
          <button data-d="-1" aria-label="${UI.card.minus}">−</button><b>${c.max === Infinity ? n + " " + UI.unit.coin : n + " / " + c.max}</b><button data-d="1" aria-label="${UI.card.plus}">+</button>
        </div>`;
    } else {
      foot = `<div class="pick"><span>${n ? UI.card.picked : UI.card.pick}</span></div>`;
    }

    const isBondVeil = veil && p.id === "bond";
    const title = (veil && p.judge) ? UI.card.veilTitle : esc(c.title);
    const desc  = p.judge && veil ? UI.card.veilInter
                : isBondVeil ? UI.card.veilBond
                : esc(c.desc || "");
    const lvTxt = (p.id === "body" && c.levels && n) ? `<div class="card__lv">${esc(c.levels[n])}</div>` : "";
    const sub = p.noCat ? "" : [c.cat, c.sub, c.role].filter(Boolean).map(esc).join(" · ");

    return `<div class="card" data-id="${c.id}" data-on="${n ? 1 : 0}" data-lock="${locked && !veil ? 1 : 0}"
       data-veil="${veil ? 1 : 0}" data-open="${open ? 1 : 0}"
       role="button" tabindex="0" aria-pressed="${n ? "true" : "false"}">
      <div class="card__no">${String(i + 1).padStart(2, "0")}</div>
      ${artHTML(c, i)}
      ${sub ? `<div class="card__cat">${sub}</div>` : ""}
      <div class="card__title">${title}</div>
      ${c.quote && !veil ? `<div class="card__quote">${esc(c.quote)}</div>` : ""}
      <div class="card__desc">${desc}</div>
      ${lvTxt}
      <div class="card__meta">${veil ? "" : priceChip(c)}${veil ? "" : (c.tags || []).map(t => `<span class="tag">${esc(t)}</span>`).join("")}${veil ? "" : todoTag(c)}${
        locked && !veil ? `<span class="lockmsg">${esc(lock)}</span>` : ""
      }</div>
      <div class="card__foot">
        ${foot}
        ${veil ? "" : `<button class="detail" data-detail="${c.id}"><span>${UI.card.detail}</span></button>`}
      </div>
    </div>`;
  }).join("");
}

/* 컷씬 : 누르면 아래로 펼쳐진다 */
function sceneRow(c, i, p){
  const on = !!state.open[c.id], sel = cnt(c.id) > 0;
  return `<div class="scene" data-on="${on ? 1 : 0}" data-sel="${sel ? 1 : 0}">
    <button class="scene__row" data-scene="${c.id}">
      <span class="scene__no">${String(i + 1).padStart(2, "0")}</span>
      <b>${esc(c.title)}</b>
      ${p.select ? `<u>${sel ? UI.scene.picked : UI.scene.pick}</u>` : ""}
      <i>${on ? "−" : "+"}</i>
    </button>
    ${on ? `<div class="scene__body">${c.desc ? `<p class="scene__lead">${esc(c.desc)}</p>` : ""}<div class="scene__text">${esc(sceneText(c, p))}</div></div>` : ""}
  </div>`;
}
function sceneText(c, p){
  if(p.depart && c.by) return c.by[departWho().key];
  return c.flavor || "";
}
function departWho(){
  const n = left();
  const d = DEPART.none;
  if(n <= 0) return { key:d.key, who:d.who, lead:d.lead, zero:true };
  const b = DEPART.brackets.find(x => n <= x.max);
  return { key:b.key, who:b.who, lead:b.lead.replace("{N}", n) };
}
function speech(who, text, cls){
  return `<div class="say ${cls || ""}"><b>${esc(who)}</b><div>${esc(text)}</div></div>`;
}
function renderScene(p){
  $("#grid").classList.add("grid--scene");
  if(p.depart) return renderDepart(p);
  const lead = p.lead ? speech(p.speaker || "", p.lead, "say--lead") : "";
  $("#grid").innerHTML = lead + p.choices.map((c, i) => sceneRow(c, i, p)).join("");
}
function renderDepart(p){
  const w = departWho();
  /* 펼쳐 둔 동안에만 반대쪽이 사라진다. 접으면 둘 다 돌아온다. */
  const chosen = p.choices.find(c => state.open[c.id]);
  let out = speech(w.who, w.lead, "say--lead");

  if(w.zero){
    out += `<div class="scene__skip">${UI.depart.noBalance}</div>`;
  } else {
    const list = chosen ? [chosen] : p.choices;
    out += list.map(c => sceneRow(c, p.choices.indexOf(c), p)).join("");
    if(chosen) out += `<div class="scene__undo">${UI.depart.undo}</div>`;
  }

  if(w.zero || chosen){
    out += `<div class="finale">`;
    out += `<div class="finale__mark">${UI.depart.exitMark}</div>`;
    out += DEPART.exit.map(x => speech(x.who, x.text)).join("");
    const zc = P("zone").choices.find(c => cnt(c.id));
    const fixed = zc && zc.zone;
    const zone = fixed ? zc.zone : "";
    /* 미정이면 순환선의 첫 정차역으로 향한다 */
    const next = fixed ? zone : DEPART.karon.firstStop;
    const body = (fixed ? DEPART.karon.text : DEPART.karon.none)
      .replace(/\{ZONE\}/g, zone).replace(/\{NEXT\}/g, next);
    out += `<div class="finale__mark">${UI.depart.finaleMark}</div>`;
    out += speech(DEPART.karon.who, body, "say--karon");
    out += `<div class="fin"><b>${UI.depart.fin}</b><span>${UI.depart.finNote}</span></div>`;
    out += `</div>`;
  }
  $("#grid").innerHTML = out;
}

/* 결손 인터럽트 : 그리드 아래에 붙는 짧은 장면 */
function renderAfter(){
  const el = $("#after");
  const p = PARTS[state.part];
  const n = p.id === "trait" ? defects() : 0;
  if(n < 3){
    if(state.open.df_reply) delete state.open.df_reply;
    el.innerHTML = "";
    return;
  }
  const on = !!state.open.df_reply;
  el.innerHTML = `<div class="interrupt">
    <div class="interrupt__mark">${esc(INTERRUPT.mark(n))} · ${UI.interrupt.defect} ${n}</div>
    ${speech(INTERRUPT.who, INTERRUPT.ask(n))}
    <div class="scene" data-on="${on ? 1 : 0}">
      <button class="scene__row" data-ask="1">
        <span class="scene__no">＊</span><b>${UI.interrupt.answer}</b><i>${on ? "−" : "+"}</i>
      </button>
      ${on ? `<div class="scene__body"><div class="scene__text">${esc(INTERRUPT.reply(n))}</div></div>` : ""}
    </div>
  </div>`;
}
function renderFoot(){
  const p = PARTS[state.part];
  const n = partPicked(p);
  if(p.judge){
    const un = unlockedInterludes().length;
    $("#fStat").textContent = un + " / " + p.choices.length + " " + UI.foot.unlocked;
    $("#fHint").textContent = un ? UI.foot.interHas : UI.foot.interNone;
  } else if(p.mode === "scene"){
    $("#fStat").textContent = p.select ? (n ? UI.foot.scenePicked : UI.foot.sceneNone) : UI.foot.sceneRead;
    $("#fHint").textContent = p.depart ? UI.foot.last : (p.select ? UI.foot.pickOne : UI.foot.readOn);
  } else {
    $("#fStat").textContent = n + " / " + (p.max != null ? p.max : UI.foot.infinite) + " " + UI.foot.picked;
    $("#fHint").textContent = n < (p.min || 0) ? UI.foot.needMore(p.min - n) : UI.foot.ok;
  }
  $("#prev").disabled = state.part === 0;
  $("#next").disabled = state.part === PARTS.length - 1;
}
function render(){
  renderGauges(); renderRail(); renderHead();
  renderCats(); renderGrid(); renderAfter(); renderFoot();
  if($("#detail").dataset.open === "1") renderDetail();
  if(typeof autoSave === "function") autoSave();
}
