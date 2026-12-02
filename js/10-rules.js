/* --- 예산 / 소모 --- */
function budget(){ return bg() ? bg().budget : 0; }

/* 한 단계를 여는 데 드는 값 (배경 특전 반영) */
function rankStepCost(r){
  const b = bg(), start = (b && b.rankStart) || 5;
  if(r >= start) return 0;
  let v = RANK_CUM[r] - RANK_CUM[r + 1];
  if(b && b.rankHalf) v = Math.ceil(v / 2);
  return v;
}
/* 이 빌드 기준의 누적 소모 (배경 특전 반영) */
function rankCumCost(r){
  let s = 0;
  for(let k = 5; k >= r; k--) s += rankStepCost(k);
  return s;
}
function rankTotal(sel){
  sel = sel || state.sel;
  return P("rank").choices.reduce((s, c) => s + (sel[c.id] ? rankStepCost(c.rank) : 0), 0);
}
function bodyCap(){
  const c = RANK_BODY[rank()];
  const b = bg();
  return Math.min(c, (b && b.bodyCap) || 4);
}
/* 유물 : 배경 무료 유물권 적용 후 합계 */
function relicCost(sel){
  const units = [];
  P("relic").choices.forEach(c => {
    const n = sel[c.id] || 0;
    for(let i = 0; i < n; i++) units.push({ p:c.price, std:!!c.std });
  });
  units.sort((a, b2) => b2.p - a.p);
  const b = bg(), perk = (b && b.perk) || {};
  let vStd = perk.relicStd || 0, vAny = perk.relic || 0;
  let sum = 0;
  units.forEach(u => {
    if(vStd && u.std){ vStd--; return; }
    if(vAny){ vAny--; return; }
    sum += u.p;
  });
  return sum;
}
function spent(sel){
  sel = sel || state.sel;
  let s = rankTotal(sel);
  P("body").choices.forEach(c => { s += BODY_CUM[Math.min(4, sel[c.id] || 0)]; });
  P("trait").choices.forEach(c => { if(sel[c.id]) s += c.price; });
  P("power").choices.forEach(c => { if(sel[c.id]) s += c.price; });
  s += relicCost(sel);
  return s;
}
function left(sel){ return budget() - spent(sel); }

/* --- 슬롯 --- */
function slotMax(){ return RANK_SLOT[rank()]; }
function slotUsed(sel){
  sel = sel || state.sel;
  return P("power").choices.filter(c => sel[c.id]).length;
}
function slotGeneralMax(){ return RANK_SLOT[rank()]; }
/* 인연 : 기본 7칸 고정.
   생전배경 특전은 칸이 아니라 '해당 등급 전용 무료권' 이다.
   요절의 연줄 1장은 연줄에만 쓰이고 면식 넷으로 쪼갤 수 없다. */
function bondMax(){ return BOND_BASE; }
function bondVouchers(){
  const k = (bg() || {}).perk || {};
  return { 1:k.ac || 0, 2:k.bond || 0, 3:k.tie || 0 };
}
/* 등급별로, 칸을 많이 먹는 쪽부터 무료권을 태운다 */
function bondBreakdown(sel){
  sel = sel || state.sel;
  const v = bondVouchers();
  const rows = [];
  P("bond").choices.forEach(c => {
    const t = sel[c.id] || 0;
    if(!t) return;
    rows.push({ id:c.id, tier:t, slot:c.slotOverride || BOND_TIER[t].slot, free:false });
  });
  [3, 2, 1].forEach(t => {
    rows.filter(r => r.tier === t).sort((a, b) => b.slot - a.slot).forEach(r => {
      if(v[t] > 0){ v[t]--; r.free = true; }
    });
  });
  return { rows, left:v, used:rows.reduce((s, r) => s + (r.free ? 0 : r.slot), 0) };
}
function bondUsed(sel){ return bondBreakdown(sel).used; }
function bondFree(id){
  const r = bondBreakdown().rows.find(x => x.id === id);
  return r ? r.free : false;
}
const voucherList = v => [3, 2, 1]
  .filter(k => v[k])
  .map(k => BOND_TIER[k].label + " " + v[k])
  .join(" · ");
function voucherText(){ return voucherList(bondVouchers()); }
function voucherLeftText(){ return voucherList(bondBreakdown().left); }

/* --- 조건 판정 --- */
function condOK(id){
  const f = CONDITIONS[id];
  if(!f) return true;
  try { return !!f(); } catch(e){ return false; }
}
function unlockedInterludes(){
  return P("inter").choices.filter(c => condOK(c.id));
}

/* --- 잠금 --- */
function defectLock(id){
  const hit = P("trait").choices.find(c => c.defect && cnt(c.id) && (c.lock || []).includes(id));
  return hit ? hit.lockmsg : null;
}
function reqText(r){
  const out = [];
  if(r.rank) out.push(UI.lock.reqRank(r.rank));
  if(r.body) for(const k in r.body){
    const c = P("body").choices.find(x => x.key === k);
    out.push(UI.lock.reqBody(c ? c.title : k, r.body[k]));
  }
  if(r.has) r.has.forEach(id => out.push((byId(id) || {}).title || id));
  return out.join(" · ");
}
function lockOf(c){
  const p = partOf(c.id);

  if(p.id === "trait" || p.id === "power"){
    const d = defectLock(c.id);
    if(d) return d;
  }
  if(c.no && c.no.some(id => cnt(id)))
    return UI.lock.conflict(c.no.filter(id => cnt(id)).map(id => (byId(id) || {}).title).join(", "));

  if(c.hidden && p.id === "power" && rank() !== 1) return UI.lock.hiddenPower;
  if(p.id === "rank" && c.rank < 5 && !rankOpened(c.rank + 1)) return UI.lock.openRankFirst(c.rank + 1);
  if(c.hidden && p.id === "bond" && !condOK(c.id)) return UI.lock.bondNotYet;

  if(c.req){
    const r = c.req, miss = [];
    if(r.rank && rank() > r.rank) miss.push(UI.lock.reqRank(r.rank));
    if(r.body) for(const k in r.body){
      const bc = P("body").choices.find(x => x.key === k);
      if(cnt(bc.id) < r.body[k]) miss.push(UI.lock.reqBody(bc.title, r.body[k]));
    }
    if(r.has) r.has.forEach(id => { if(!cnt(id)) miss.push((byId(id) || {}).title || id); });
    if(miss.length) return UI.lock.req(miss.join(" · "));
  }
  return null;
}
/* 다음 단계 값이 가능한가 */
function canSet(c, n){
  const p = partOf(c.id);
  const cur = cnt(c.id);
  if(n === cur) return null;
  if(n > 0 && lockOf(c)) return lockOf(c);

  const test = Object.assign({}, state.sel);
  if(p.mode === "single" && n > 0) p.choices.forEach(x => delete test[x.id]);
  if(n) test[c.id] = n; else delete test[c.id];

  if(p.id === "rank" && n === 0 && c.rank > 1 && rankOpened(c.rank - 1))
    return UI.lock.closeRankFirst(c.rank - 1);
  if(p.id === "body"){
    if(n > bodyCap()) return UI.lock.bodyCap(rank(), bodyCap());
  }
  if(p.id === "power" && n > 0){
    const list = P("power").choices.filter(x => test[x.id]);
    if(c.hidden && list.filter(x => x.hidden).length > 1) return UI.lock.onlyOneHidden;
    if(list.length > slotMax()) return UI.lock.slotShort(slotMax());
  }
  if(p.id === "bond" && n > 0){
    if(bondUsed(test) > bondMax()) return UI.lock.bondShort(bondMax());
  }
  if(!p.free && spent(test) > budget())
    return UI.lock.karmaShort(spent(test) - budget());

  if(p.max != null && p.mode !== "single"){
    const total = p.choices.reduce((s, x) => s + (test[x.id] || 0), 0);
    if(total > p.max) return UI.lock.partMax(p.max);
  }
  return null;
}
/* 조건이 깨진 선택 자동 해제 */
function clearBroken(){
  let loop = true, guard = 0;
  while(loop && guard++ < 30){
    loop = false;
    for(const id in state.sel){
      const c = byId(id); if(!c) { delete state.sel[id]; continue; }
      const p = partOf(id);
      let bad = null;
      if(lockOf(c)) bad = c.title;
      if(!bad && p.id === "body" && cnt(id) > bodyCap()){
        state.sel[id] = bodyCap();
        if(!state.sel[id]) delete state.sel[id];
        toast(UI.auto.bodyAdjust(c.title, bodyCap()));
        loop = true; continue;
      }
      if(!bad && p.id === "power"){
        const gen = P("power").choices.filter(x => cnt(x.id));
        if(gen.length > slotMax() && gen[gen.length - 1].id === id) bad = c.title;
      }
      if(bad){
        delete state.sel[id];
        toast(UI.auto.dropCond(bad));
        loop = true;
      }
    }
    if(!loop && bondUsed() > bondMax()){
      const list = P("bond").choices.filter(c => cnt(c.id));
      const last = list[list.length - 1];
      if(last){ delete state.sel[last.id]; toast(UI.auto.dropSlot(last.title)); loop = true; }
    }
    if(!loop && spent() > budget()){
      const order = ["relic","power","trait","body","rank"];
      for(const pid of order){
        const list = P(pid).choices.filter(c => cnt(c.id));
        if(list.length){
          const last = list[list.length - 1];
          if(pid === "relic" && cnt(last.id) > 1) state.sel[last.id]--;
          else delete state.sel[last.id];
          toast(UI.auto.dropKarma(last.title));
          loop = true; break;
        }
      }
    }
  }
}
