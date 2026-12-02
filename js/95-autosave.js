/* ============================================================
   자동 저장 · 이어서 하기
   ------------------------------------------------------------
   진행 상황을 브라우저에 남겨두고, 다음에 열면 표지를 건너뛰고
   마지막 위치에서 재개한다. 초기화하면 함께 지워진다.
   ============================================================ */
const AUTOKEY = "hellcyoa.autosave.v1";
let autoTimer = null;

function snapshot(){
  return { v:1, at:Date.now(), part:state.part, max:state.max,
           picks:state.sel, open:state.open };
}
function autoSave(){
  clearTimeout(autoTimer);
  autoTimer = setTimeout(() => {
    try{
      if(!Object.keys(state.sel).length && !state.max && !Object.keys(state.open).length){
        localStorage.removeItem(AUTOKEY);
      } else {
        localStorage.setItem(AUTOKEY, JSON.stringify(snapshot()));
      }
    }catch(e){}
  }, 250);
}
function autoClear(){ try{ localStorage.removeItem(AUTOKEY); }catch(e){} }
function autoLoad(){
  try{
    const raw = localStorage.getItem(AUTOKEY);
    if(!raw) return null;
    const d = JSON.parse(raw);
    if(!d || !d.picks) return null;
    if(!Object.keys(d.picks).length && !d.max) return null;
    return d;
  }catch(e){ return null; }
}
function resume(){
  const d = autoLoad();
  if(!d) return false;
  const next = {}; 
  for(const id in d.picks){
    const c = byId(id), n = Math.max(0, Math.floor(Number(d.picks[id]) || 0));
    if(c && n) next[id] = n;
  }
  state.sel = next;
  state.open = (d.open && typeof d.open === "object") ? d.open : {};
  state.max = Math.max(0, Math.min(PARTS.length - 1, Number(d.max) || 0));
  state.part = Math.max(0, Math.min(state.max, Number(d.part) || 0));
  clearBroken();
  return true;
}
