/* ============================================================
   FRAMEWORK — 색인
   ------------------------------------------------------------
   data/ 가 전부 읽힌 다음에 실행된다. 빈 칸을 메우고, 선택지를
   id 로 바로 찾을 수 있게 색인을 만들고, 조건식에서 쓸 헬퍼를 연다.
   ============================================================ */

/* 카드에 쓸 그림 경로. 데이터에 직접 적은 img 가 최우선이고,
   없으면 data/02-images.js 의 목록, 그것도 비면 플레이스홀더다.
   전부 비면 "" 을 돌려주고, 화면에는 번호가 찍힌 더미 아트가 그려진다. */
function imgOf(c){
  if(!c) return "";
  if(c.img) return c.img;
  const m = (typeof IMAGES !== "undefined" && IMAGES.map) ? IMAGES.map[c.id] : "";
  if(m) return /^(https?:|data:|blob:|\/|\.)/.test(m) ? m : (IMAGES.base || "") + m;
  return (typeof IMAGES !== "undefined" && IMAGES.placeholder) || "";
}

applyPlaceholders();

const ALL = PARTS.flatMap(p => p.choices.map(c => ({ ...c, _part:p.id })));
const IDX = {}; ALL.forEach(c => IDX[c.id] = c);
const byId   = id => IDX[id];
const P      = id => PARTS.find(p => p.id === id);
const partOf = id => P((IDX[id] || {})._part);
const cnt    = id => state.sel[id] || 0;
/* byId 는 사본을 돌려주므로 indexOf 로는 원본에서 못 찾는다. 번호는 id 로 센다. */
const indexIn = (p, c) => p.choices.findIndex(x => x.id === c.id);

/* --- 조건 헬퍼 (data/30-conditions.js 에서 사용) --- */
const has  = id => cnt(id) > 0;
const lv   = id => cnt(id);
const tier = id => cnt(id);
const coin = () => cnt("rl_coin");
const bg   = () => P("bg").choices.find(c => cnt(c.id)) || null;
const rank = () => {
  const r = P("rank").choices.filter(c => cnt(c.id));
  return r.length ? Math.min.apply(null, r.map(c => c.rank)) : 5;
};
const rankOpened = r => cnt("rank" + r) > 0;
const BOND_EXTRA_WHEN = { sen2: () => lv("bd_sen") >= 2, cage: () => has("rl_cage") };
const defects   = () => P("trait").choices.filter(c => c.defect && cnt(c.id)).length;
const powerList = () => P("power").choices.filter(c => cnt(c.id));
const powerCount= () => powerList().filter(c => !c.hidden).length;
const powersIn  = k => powerList().filter(c => c.cat === k).length;
