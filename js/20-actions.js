/* ============================================================
   ENGINE — 조작
   ============================================================ */
function setVal(c, n){
  const p = partOf(c.id);
  n = Math.max(0, n);
  if(p.mode === "level"){
    if(p.id === "bond" && c.hidden) n = n > cnt(c.id) ? 3 : 0;
    else n = Math.min(n, p.id === "body" ? 4 : 3);
  } else if(p.mode === "count"){
    n = Math.min(n, c.max || 1);
  } else {
    n = Math.min(n, 1);
  }
  if(n === cnt(c.id)) return;
  const bad = canSet(c, n);
  if(bad && (n > cnt(c.id) || p.id === "rank")){ toast(bad); render(); return; }
  if(p.mode === "single" && n > 0) p.choices.forEach(x => delete state.sel[x.id]);
  if(n) state.sel[c.id] = n; else delete state.sel[c.id];
  clearBroken();
  render();
}
function toggle(c){
  const p = partOf(c.id);
  if(p.mode === "scene"){
    const wasOpen = !!state.open[c.id];
    if(wasOpen) delete state.open[c.id]; else state.open[c.id] = 1;
    if(p.select){
      p.choices.forEach(x => delete state.sel[x.id]);
      if(!wasOpen){                       // 펼친 것이 곧 선택
        p.choices.forEach(x => { if(x.id !== c.id) delete state.open[x.id]; });
        state.sel[c.id] = 1;
      }
    }
    render(); return;
  }
  if(p.mode === "read") { openDetail(c); return; }
  if(p.mode === "level"){
    if(cnt(c.id)) { setVal(c, 0); return; }          // 켜져 있으면 끈다
    setVal(c, (p.id === "bond" && c.hidden) ? 3 : 1);
    return;
  }
  setVal(c, cnt(c.id) ? 0 : 1);
}
function partPicked(p){
  if(p.mode === "read") return p.judge ? unlockedInterludes().length : 0;
  if(p.mode === "scene") return p.select ? p.choices.filter(c => cnt(c.id)).length
                                         : Object.keys(state.open).filter(k => partOf(k) === p).length;
  return p.choices.reduce((s, c) => s + (cnt(c.id) ? 1 : 0), 0);
}
function partOK(p){
  if(p.mode === "read" || p.mode === "scene") return true;
  return partPicked(p) >= (p.min || 0);
}
