/* ============================================================
   FRAMEWORK — 코어
   ------------------------------------------------------------
   데이터보다 먼저 읽힌다. 여기에는 작품 내용이 하나도 없어야 한다.
   · DOM 단축키 / 문자 이스케이프 / 토스트
   · 단계 등록기 (definePart)  ← data/parts/*.js 가 이걸로 등록한다
   · 진행 상태 state
   · 빈 칸을 플레이스홀더로 메우는 정규화 + audit()
   ============================================================ */

const $  = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));

function esc(s){ return String(s == null ? "" : s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }

/* sticky 를 주면 다음 안내가 올 때까지 사라지지 않는다.
   오래 걸리는 작업이 조용히 실패했을 때 화면에 흔적이 남도록. */
let tTimer;
function toast(msg, sticky){
  const el = $("#toast");
  if(!el) return;
  el.querySelector("span").textContent = msg;
  el.dataset.on = 1;
  el.dataset.busy = sticky ? 1 : 0;
  clearTimeout(tTimer);
  if(!sticky) tTimer = setTimeout(() => { el.dataset.on = 0; el.dataset.busy = 0; }, 2200);
}

/* ============================================================
   data-ui 자리 채우기
   ------------------------------------------------------------
   마크업에 글자를 적는 대신 자리만 표시해 두고, 여기서 UI 에서 꺼내 채운다.

     <span data-ui="chrome.search"></span>        → 글자
     <input data-ui-ph="chrome.searchPh">         → placeholder
     <aside data-ui-aria="menu.aria">             → aria-label

   경로는 data/01-ui-text.js 의 UI 를 점으로 따라간다. 없는 경로면
   그냥 건너뛰므로, 오타를 내면 그 자리만 빈 채로 남는다.
   ============================================================ */
function uiText(path){
  return String(path || "").split(".").reduce((o, k) => (o == null ? o : o[k]), UI);
}
function paintUI(root){
  const scope = root || document;
  const fill = (attr, apply) => scope.querySelectorAll("[" + attr + "]").forEach(el => {
    const v = uiText(el.getAttribute(attr));
    if(typeof v === "string") apply(el, v);
  });
  fill("data-ui",      (el, v) => el.textContent = v);
  fill("data-ui-ph",   (el, v) => el.setAttribute("placeholder", v));
  fill("data-ui-aria", (el, v) => el.setAttribute("aria-label", v));
}

/* ============================================================
   단계 등록기
   ------------------------------------------------------------
   data/parts/*.js 가 definePart({...}) 를 부르는 순서가 곧 진행 순서다.
   단계를 추가하려면 파일을 만들고 hcyoa.html 의 <script> 목록에 넣는다.
   ============================================================ */
const PARTS = [];
function definePart(part){
  if(!part || !part.id) throw new Error("definePart : id 가 없는 단계");
  if(PARTS.some(p => p.id === part.id)) throw new Error("definePart : id 중복 · " + part.id);
  if(!Array.isArray(part.choices)) part.choices = [];
  PARTS.push(part);
  return part;
}

/* 진행 상태. part=현재 단계, max=열어 본 최대 단계, sel=선택, open=펼친 컷씬 */
const state = { part:0, max:0, sel:{}, open:{}, q:"", cat:"ALL", onlySel:false };

/* ============================================================
   빈 칸 정규화
   ------------------------------------------------------------
   안 쓴 칸은 화면에서 그냥 안 보이기 때문에 잊어버리기 쉽다.
   PLACEHOLDER.on 이면 문구를 대신 넣고, 어디를 안 썼는지는 _todo 에 남긴다.
   _todo 가 있는 카드에는 TODO 표가 붙는다 (PLACEHOLDER.mark).
   ============================================================ */

/* 이 단계의 선택지에 서술(flavor)이 필요한가.
   육신은 강별 levels 표가, 출항은 담당자별 by 대사가 서술을 대신한다. */
function wantsFlavor(p, c){
  if(p.id === "body") return false;
  if(p.depart || c.by) return false;
  return true;
}
function wantsCat(p, c){
  if(p.noCat || p.mode === "scene") return false;
  return true;
}

function fillChoice(p, c){
  const todo = [];
  const put = (key, want, text) => {
    if(!want) return;
    if(c[key] != null && String(c[key]).trim() !== "") return;
    todo.push(key);
    if(PLACEHOLDER.on && text) c[key] = text;
  };
  put("desc",   true,               PLACEHOLDER.desc);
  put("flavor", wantsFlavor(p, c),  PLACEHOLDER.flavor);
  put("quote",  false,              PLACEHOLDER.quote);   /* 인용은 선택 사항 */
  put("cat",    wantsCat(p, c),     PLACEHOLDER.cat);
  if(!imgOf(c)) todo.push("img");
  c._todo = todo;
}

function applyPlaceholders(){
  PARTS.forEach(p => {
    const todo = [];
    if(!p.desc){ todo.push("desc"); if(PLACEHOLDER.on) p.desc = PLACEHOLDER.partDesc; }
    if(p.mode === "scene" && !p.depart && !p.lead){
      todo.push("lead"); if(PLACEHOLDER.on) p.lead = PLACEHOLDER.lead;
    }
    p._todo = todo;
    p.choices.forEach(c => fillChoice(p, c));
  });
}

/* ============================================================
   audit() — 콘솔에서 치는 점검표
   ------------------------------------------------------------
   1) 아직 안 채운 칸
   2) 손으로 고치다 어긋나기 쉬운 곳 (그림 목록 · 인연 전언 · data-ui 오타)
   손댄 뒤에 한 번 쳐 보면 조용히 빠진 것이 드러난다.
   ============================================================ */
function audit(){
  const rows = [];
  PARTS.forEach(p => {
    if(p._todo && p._todo.length) rows.push({ 단계:p.code, id:p.id, 이름:p.title, 빈칸:p._todo.join(", ") });
    p.choices.forEach(c => {
      if(c._todo && c._todo.length)
        rows.push({ 단계:p.code, id:c.id, 이름:c.title, 빈칸:c._todo.join(", ") });
    });
  });
  const byField = {};
  rows.forEach(r => r.빈칸.split(", ").forEach(f => byField[f] = (byField[f] || 0) + 1));
  console.log("%c빈 칸 " + rows.length + "곳", "font-weight:700", byField);
  if(console.table) console.table(rows); else console.log(rows);

  const warn = auditLinks();
  if(warn.length){
    console.log("%c어긋난 곳 " + warn.length + "건", "font-weight:700;color:#E60012");
    if(console.table) console.table(warn); else console.log(warn);
  } else {
    console.log("%c어긋난 곳 없음", "color:#2a7");
  }
  return rows;
}

/* 파일끼리 짝이 안 맞는 곳을 찾는다 */
function auditLinks(){
  const out = [];
  const ids = {};
  PARTS.forEach(p => p.choices.forEach(c => {
    if(ids[c.id])
      out.push({ 곳:"data/parts", 무엇:"id 중복", id:c.id, 비고:"먼저 있던 " + ids[c.id] + " 을 덮는다" });
    ids[c.id] = p.code + " · " + c.title;
  }));

  if(typeof IMAGES !== "undefined" && IMAGES.map){
    Object.keys(ids).forEach(id => {
      if(!(id in IMAGES.map))
        out.push({ 곳:"data/02-images.js", 무엇:"목록에 없는 선택지", id:id, 비고:ids[id] });
    });
    Object.keys(IMAGES.map).forEach(id => {
      if(!(id in ids))
        out.push({ 곳:"data/02-images.js", 무엇:"선택지가 없는 줄", id:id, 비고:"id 를 바꿨거나 지웠다" });
    });
  }

  const bond = PARTS.find(p => p.id === "bond");
  if(bond && typeof BOND_LINES !== "undefined"){
    bond.choices.forEach(c => {
      if(!BOND_LINES[c.id])
        out.push({ 곳:"data/33-bond-lines.js", 무엇:"전언이 없는 인연", id:c.id, 비고:c.title });
    });
    Object.keys(BOND_LINES).forEach(id => {
      if(!bond.choices.some(c => c.id === id))
        out.push({ 곳:"data/33-bond-lines.js", 무엇:"인연이 없는 전언", id:id, 비고:"id 를 바꿨거나 지웠다" });
    });
  }

  ["data-ui", "data-ui-ph", "data-ui-aria"].forEach(attr => {
    document.querySelectorAll("[" + attr + "]").forEach(el => {
      const path = el.getAttribute(attr);
      if(typeof uiText(path) !== "string")
        out.push({ 곳:"hcyoa.html", 무엇:"UI 에 없는 " + attr, id:path, 비고:el.tagName.toLowerCase() });
    });
  });

  const acts = (UI.menu && UI.menu.groups || []).reduce((a, g) => a.concat(g.items || []), []);
  acts.forEach(it => {
    if(typeof MENU === "undefined" || !MENU[it.act])
      out.push({ 곳:"data/01-ui-text.js", 무엇:"동작이 없는 메뉴", id:it.act, 비고:it.title });
  });

  return out;
}
