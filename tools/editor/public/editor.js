/* ============================================================
   CYOA 편집기 — 화면
   fs.js 가 고른 폴더에서 data/ 를 읽어 넘겨주고, 저장하면
   "처음 읽은 것과 달라진 키"만 골라 보낸다. core.js 가 원래 파일의
   그 자리만 고쳐 쓴다. 그래서 VS Code 로 다른 곳을 같이 고쳐도 덮어쓰지 않는다.
   ============================================================ */
"use strict";

const $ = s => document.querySelector(s);
const el = (tag, attrs, ...kids) => {
  const e = document.createElement(tag);
  if(attrs) Object.keys(attrs).forEach(k => {
    const v = attrs[k];
    if(v == null || v === false) return;
    if(k === "class") e.className = v;
    else if(k === "text") e.textContent = v;
    else if(k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if(k in e && typeof v !== "string") e[k] = v;
    else e.setAttribute(k, v === true ? "" : v);
  });
  kids.flat().forEach(k => { if(k != null && k !== false) e.append(k.nodeType ? k : String(k)); });
  return e;
};

/* ---------- 운반 ---------- */
const DEL = { $del:true };
const enc = (k, v) => v === Infinity ? { $inf:1 } : v === -Infinity ? { $inf:-1 } : v;
const dec = (k, v) => (v && typeof v === "object" && v.$inf) ? (v.$inf > 0 ? Infinity : -Infinity) : v;
const clone = v => JSON.parse(JSON.stringify(v, enc), dec);
const canon = v => JSON.stringify(v === undefined ? null : v, (k, x) => {
  x = enc(k, x);
  if(x && typeof x === "object" && !Array.isArray(x))
    return Object.keys(x).sort().reduce((o, kk) => (o[kk] = x[kk], o), {});
  return x;
});
const eq = (a, b) => canon(a) === canon(b);
const SAFE_ID = /^[A-Za-z0-9_\-]+$/;

let FSB = null;           /* 지금 쓰는 저장 방식 : FSBackend(폴더) 또는 GHBackend(GitHub) */

/* 그림 미리보기 : 고른 폴더의 파일을 읽어 blob 주소로 만든다.
   처음엔 "" 를 돌려주고, 다 읽으면 목록과 그림 칸을 다시 칠한다. */
const IMG_URL = {};
let imgTick;
function imgURL(path){
  if(/^(https?:|data:|blob:)/.test(path)) return path;
  const hit = IMG_URL[path];
  if(hit === "x") return "";
  if(hit) return hit;
  if(hit === undefined){
    IMG_URL[path] = null;
    FSB.imageURL(path).then(u => { IMG_URL[path] = u; }, () => { IMG_URL[path] = "x"; }).then(() => {
      clearTimeout(imgTick);
      imgTick = setTimeout(() => {
        if(!CUR || view.lint) return;
        const sc = $("#list").scrollTop; renderList(); $("#list").scrollTop = sc;
        const fr = document.querySelector(".img__frame[data-path]");
        const u = fr && IMG_URL[fr.dataset.path];
        if(u && u !== "x"){ fr.style.backgroundImage = "url(\"" + u + "\")"; fr.firstChild && fr.firstChild.nodeType === 3 && fr.firstChild.remove(); }
      }, 40);
    });
  }
  return "";
}
function forgetImage(path){
  const u = IMG_URL[path];
  if(u && u !== "x") URL.revokeObjectURL(u);
  delete IMG_URL[path];
}
function imgRel(c){
  if(!c) return "";
  if(c.img) return c.img.replace(/^\.?\//, "");
  const m = CUR.images.map[c.id];
  if(!m) return "";
  return /^(https?:|data:|blob:)/.test(m) ? m : (CUR.images.base || "") + m;
}

/* ---------- 상태 ---------- */
let BASE = null;     /* 폴더에서 마지막으로 읽은 것 */
let CUR = null;      /* 고치는 중인 것 */
const view = { part:0, sel:null, q:"", filter:"all", lint:false };
const pref = loadPref();

function loadPref(){
  try { return Object.assign({ webp:true, maxW:1200 }, JSON.parse(localStorage.getItem("cyoa-editor") || "{}")); }
  catch(e){ return { webp:true, maxW:1200 }; }
}
function savePref(){ try { localStorage.setItem("cyoa-editor", JSON.stringify(Object.assign(pref, { part:view.part, sel:view.sel }))); } catch(e){} }

/* ---------- 필드 설명서 ----------
   여기 없는 키도 편집은 된다 (기타 칸에 JSON 으로 나온다). */
const FIELDS = {
  id:          { label:"ID", sec:"basic", type:"id", w:4 },
  title:       { label:"이름", sec:"basic", type:"text", w:8 },
  cat:         { label:"분류", sec:"basic", type:"text", w:4, list:"cat" },
  sub:         { label:"부제", sec:"basic", type:"text", w:4 },
  role:        { label:"역할", sec:"basic", type:"text", w:4 },
  key:         { label:"육신 키", sec:"basic", type:"text", w:4, hint:"req.body 에서 이 이름으로 부른다" },
  zone:        { label:"역 이름(zone)", sec:"basic", type:"text", w:4 },

  quote:       { label:"인용", sec:"text", type:"area", rows:2 },
  desc:        { label:"카드 설명", sec:"text", type:"area", rows:3 },
  flavor:      { label:"상세 서술", sec:"text", type:"area", rows:7 },
  note:        { label:"보충(note)", sec:"text", type:"area", rows:3 },
  tags:        { label:"표시 라벨", sec:"text", type:"tags" },
  levels:      { label:"강별 서술", sec:"text", type:"levels" },
  by:          { label:"담당자별 대사", sec:"text", type:"bytext" },

  price:       { label:"가격 (포)", sec:"point", type:"num", w:3, hint:"음수 = 환급(결손)" },
  budget:      { label:"예산", sec:"point", type:"num", w:3 },
  rank:        { label:"급", sec:"point", type:"num", w:3 },
  max:         { label:"최대 개수", sec:"point", type:"num", w:3 },
  tier:        { label:"등급", sec:"point", type:"num", w:3 },
  slotOverride:{ label:"차지하는 슬롯", sec:"point", type:"num", w:3 },
  rankStart:   { label:"시작 격", sec:"point", type:"num", w:3, hint:"이 급까지 무료로 열린다" },
  bodyCap:     { label:"육신 상한", sec:"point", type:"num", w:3 },
  rankHalf:    { label:"격 비용 절반", sec:"point", type:"bool", w:3 },
  perk:        { label:"특전", sec:"point", type:"perk" },

  req:         { label:"요구 조건", sec:"cond", type:"req" },
  no:          { label:"같이 못 고르는 항목 (no)", sec:"cond", type:"ids" },
  lock:        { label:"고르면 잠그는 항목 (lock)", sec:"cond", type:"ids" },
  lockmsg:     { label:"잠금 문구", sec:"cond", type:"text" },
  unlock:      { label:"해금 조건 (화면에 보이는 문구)", sec:"cond", type:"area", rows:2 },
  hidden:      { label:"히든", sec:"cond", type:"bool", w:3 },
  secret:      { label:"비밀(secret)", sec:"cond", type:"bool", w:3 },
  std:         { label:"기성품(std)", sec:"cond", type:"bool", w:3 },
  defect:      { label:"결손(defect)", sec:"cond", type:"bool", w:3 },

  img:         { label:"그림 경로 직접 지정 (img)", sec:"img", type:"text", hint:"보통은 비워 두고 아래에서 올린다. 적으면 그림 목록보다 우선한다." }
};
const SECS = [
  ["basic", "기본"], ["text", "텍스트"], ["point", "포인트"], ["cond", "조건"], ["img", "그림"], ["etc", "기타"]
];
const HEAD_FIELDS = {
  code:{ label:"단계 표시", type:"text", w:3 }, title:{ label:"단계 이름", type:"text", w:5 },
  speaker:{ label:"담당자", type:"text", w:4 },
  desc:{ label:"설명", type:"area", rows:3 }, note:{ label:"안내(note)", type:"area", rows:3 },
  lead:{ label:"첫 대사(lead)", type:"area", rows:5 },
  mode:{ label:"방식", type:"select", w:3, opts:["single", "multi", "level", "count", "scene", "read"] },
  min:{ label:"최소", type:"numNull", w:3 }, max:{ label:"최대 (비우면 무제한)", type:"numNull", w:3 }
};
const PERK = { ac:"면식권", bond:"인연권", tie:"연줄권", relic:"유물", relicStd:"기성품 유물" };
const HELPERS = [
  ["has(\"id\")", "골랐는가"], ["lv(\"bd_cal\")", "육신 강 수"], ["tier(\"bn_x\")", "인연 등급 (1 면식 · 2 인연 · 3 연줄)"],
  ["rank()", "현재 급 (1~5, 작을수록 높다)"], ["left()", "남은 업"], ["coin()", "잔돈 개수"],
  ["defects()", "결손 개수"], ["powerCount()", "권능 수 (히든 제외)"], ["powersIn(\"계열\")", "그 분류의 권능 수"],
  ["bg()", "고른 생전배경 선택지"], ["STD_RELICS", "기성품 8종 id 목록"], ["BODY_KEYS", "육신 6항목 id 목록"]
];

/* ---------- 고르기 도우미 ---------- */
const curPart = () => CUR.parts[view.part];
const basePart = id => BASE.parts.find(p => p.header.id === id);
const findChoice = id => { for(const p of CUR.parts){ const c = p.choices.find(x => x.id === id); if(c) return { p, c }; } return null; };
const baseChoice = (pid, id) => { const p = basePart(pid); return p && p.choices.find(c => c.id === id); };
const allChoices = () => CUR.parts.flatMap(p => p.choices.map(c => ({ p, c })));
const imgPathOf = c => { const r = imgRel(c); return r ? imgURL(r) : ""; };
const isNew = (p, c) => !baseChoice(p.header.id, c.id);
const choiceDirty = (p, c) => {
  const b = baseChoice(p.header.id, c.id);
  if(!b) return true;
  if(!eq(b, c)) return true;
  if((BASE.images.map[c.id] || "") !== (CUR.images.map[c.id] || "")) return true;
  if(!eq(BASE.conditions[c.id], CUR.conditions[c.id])) return true;
  if(!eq(BASE.bondLines[c.id], CUR.bondLines[c.id])) return true;
  return false;
};
const partDirty = p => {
  const b = basePart(p.header.id);
  return !eq(b.header, p.header) || b.choices.map(c => c.id).join() !== p.choices.map(c => c.id).join()
      || p.choices.some(c => choiceDirty(p, c));
};
function todoOf(p, c){
  const t = [];
  const empty = v => v == null || String(v).trim() === "";
  if(empty(c.desc)) t.push("desc");
  const wantsFlavor = p.header.id !== "body" && !p.header.depart && !c.by;
  if(wantsFlavor && empty(c.flavor)) t.push("flavor");
  if(!p.header.noCat && p.header.mode !== "scene" && empty(c.cat)) t.push("cat");
  return t;
}

/* 말줄임표 규칙 : … 는 ... 로 */
function fixEllipsis(input){
  if(input.value.indexOf("…") < 0) return false;
  const pos = input.selectionStart;
  const before = input.value.slice(0, pos);
  const add = (before.match(/…/g) || []).length * 2;
  input.value = input.value.replace(/…/g, "...");
  try { input.setSelectionRange(pos + add, pos + add); } catch(e){}
  return true;
}

/* 비우면 키를 지운다 */
function setKey(obj, k, v){
  const empty = v === undefined || v === null || v === "" ||
    (Array.isArray(v) && !v.length) ||
    (v && typeof v === "object" && !Array.isArray(v) && !Object.keys(v).length);
  if(empty) delete obj[k]; else obj[k] = v;
}

/* ============================================================
   저장 보따리
   ============================================================ */
function buildPayload(){
  const out = { parts:{}, images:{}, conditions:{}, bondLines:{} };
  CUR.parts.forEach(p => {
    const b = basePart(p.header.id);
    const ch = { header:{}, edits:{}, added:[], deleted:[], order:null };
    const keys = (x, y) => Array.from(new Set(Object.keys(x).concat(Object.keys(y))));
    keys(b.header, p.header).forEach(k => {
      if(!eq(b.header[k], p.header[k])) ch.header[k] = (k in p.header) ? p.header[k] : DEL;
    });
    const bm = {}, cm = {};
    b.choices.forEach(c => bm[c.id] = c);
    p.choices.forEach(c => cm[c.id] = c);
    p.choices.forEach(c => {
      const o = bm[c.id];
      if(!o){ ch.added.push(clone(c)); return; }
      const e = {};
      keys(o, c).forEach(k => { if(!eq(o[k], c[k])) e[k] = (k in c) ? c[k] : DEL; });
      if(Object.keys(e).length) ch.edits[c.id] = e;
    });
    b.choices.forEach(c => { if(!cm[c.id]) ch.deleted.push(c.id); });
    const bo = b.choices.map(c => c.id).filter(id => cm[id]).join();
    const co = p.choices.map(c => c.id).filter(id => bm[id]).join();
    if(bo !== co || ch.added.length) ch.order = p.choices.map(c => c.id);
    if(Object.keys(ch.header).length || Object.keys(ch.edits).length || ch.added.length || ch.deleted.length || ch.order)
      out.parts[p.header.id] = ch;
    /* 새 선택지는 그림 목록에도 줄이 있어야 audit() 이 조용하다 */
    ch.added.forEach(c => { if(!(c.id in CUR.images.map)) CUR.images.map[c.id] = ""; });
  });
  const diffMap = (a, b, into) => {
    Array.from(new Set(Object.keys(a).concat(Object.keys(b)))).forEach(k => {
      if(!eq(a[k], b[k])) into[k] = (k in b) ? b[k] : DEL;
    });
  };
  diffMap(BASE.images.map, CUR.images.map, out.images);
  diffMap(BASE.conditions, CUR.conditions, out.conditions);
  diffMap(BASE.bondLines, CUR.bondLines, out.bondLines);
  return out;
}
function dirtyCount(){
  const p = buildPayload();
  let n = 0;
  Object.values(p.parts).forEach(ch => {
    n += Object.keys(ch.edits).length + ch.added.length + ch.deleted.length + (Object.keys(ch.header).length ? 1 : 0);
    if(ch.order && !ch.added.length && !ch.deleted.length) n++;
  });
  n += Object.keys(p.images).length + Object.keys(p.conditions).length + Object.keys(p.bondLines).length;
  return n;
}

async function doSave(){
  const errs = validate();
  if(errs.length){ showModal("저장할 수 없다", el("ul", null, errs.map(e => el("li", { text:e })))); return; }
  const payload = buildPayload();
  if(!dirtyCount()){ toast("바뀐 것이 없다"); return; }
  $("#btnSave").disabled = true;
  setStatus("저장 중...");
  try {
    const r = await FSB.save(clone(payload));
    await reload(true);
    toast(r.files.length ? "저장됨 · " + r.files.map(f => f.split("/").pop()).join(", ") : "바뀐 것이 없다");
  } catch(e){
    showModal("저장 실패 — 파일은 그대로다", el("div", null,
      el("ul", null, (e.list || [e.message]).map(x => el("li", { text:x }))),
      el("p", { class:"help", text:"VS Code 로 같은 곳을 고쳤다면 [되돌리기] 후 다시 고쳐 보라." })));
  } finally {
    $("#btnSave").disabled = false;
    refreshTop();
  }
}

function validate(){
  const errs = [];
  const seen = {};
  allChoices().forEach(({ p, c }) => {
    if(!c.id || !SAFE_ID.test(c.id)) errs.push(p.header.code + " · \"" + (c.title || "?") + "\" — id 는 영문·숫자·_·- 만 쓸 수 있다");
    if(seen[c.id]) errs.push("id 중복 · " + c.id + " (" + seen[c.id] + " / " + p.header.code + ")");
    seen[c.id] = p.header.code;
  });
  Object.keys(CUR.conditions).forEach(k => {
    const err = condError(CUR.conditions[k]);
    if(err) errs.push("조건식 " + k + " — " + err);
  });
  return errs;
}
function condError(code){
  try { new Function("return (" + code + ")"); return ""; }
  catch(e){ return e.message; }
}

async function reload(keep){
  const d = await FSB.loadAll();
  BASE = d;
  CUR = clone(d);
  $("#rootPath").textContent = (FSB === window.GHBackend ? "GitHub: " : "폴더: ") + d.root;
  if(!keep){
    view.part = Math.min(pref.part || 0, CUR.parts.length - 1);
    view.sel = pref.sel || null;
  }
  if(view.part >= CUR.parts.length) view.part = 0;
  if(view.sel && view.sel !== "__head" && !curPart().choices.some(c => c.id === view.sel)) view.sel = null;
  refreshIds();
  renderAll();
  if(!keep) setPane(view.sel ? "form" : "side");
}

/* ============================================================
   그리기
   ============================================================ */
function renderAll(){ renderSide(); renderList(); renderForm(); refreshTop(); }

/* 휴대폰 : 단계 → 목록 → 편집 을 한 화면씩 넘긴다 (넓은 화면에서는 아무 일도 안 한다) */
function setPane(p){ document.body.dataset.pane = p; window.scrollTo(0, 0); }
const backBtn = (label, to) => el("button", { class:"mback", onclick:() => setPane(to) }, "‹ " + label);

let topTimer;
function refreshTop(){
  clearTimeout(topTimer);
  topTimer = setTimeout(() => {
    const n = dirtyCount();
    $("#dirtyCount").textContent = n ? n : "";
    $("#btnRevert").disabled = !n;
    document.title = (n ? "● " : "") + "CYOA 편집기";
    const l = lint().filter(x => x.lv !== "info").length;
    $("#lintCount").textContent = l ? l : "";
    document.querySelectorAll(".side__it[data-i]").forEach(b => {
      const p = CUR.parts[+b.dataset.i];
      const dot = b.querySelector(".dot");
      if(dot) dot.style.visibility = partDirty(p) ? "visible" : "hidden";
    });
  }, 60);
}
let stTimer;
function setStatus(t){ $("#status").textContent = t; clearTimeout(stTimer); stTimer = setTimeout(() => $("#status").textContent = "", 4000); }

function renderSide(){
  const s = $("#side");
  s.innerHTML = "";
  s.append(el("div", { class:"side__h", text:"단계" }));
  CUR.parts.forEach((p, i) => {
    s.append(el("button", { class:"side__it", "data-i":String(i), "data-on":(!view.lint && i === view.part) ? "1" : "0",
      onclick:() => { view.part = i; view.sel = null; view.lint = false; savePref(); renderAll(); setPane("list"); } },
      el("small", { text:p.header.code || "" }), el("span", { text:p.header.title || p.header.id }),
      el("i", { class:"dot", style:"visibility:hidden" }), el("em", { text:String(p.choices.length) })));
  });
  s.append(el("div", { class:"side__h", text:"도구" }));
  s.append(el("button", { class:"side__it", "data-on":view.lint ? "1" : "0", onclick:() => { view.lint = true; renderAll(); setPane("form"); } },
    el("small", { text:"✓" }), el("span", { text:"점검" })));
}

function renderList(){
  if(drag){ drag.redraw = true; return; }
  const box = $("#list");
  box.innerHTML = "";
  if(view.lint){ box.append(el("div", { class:"empty", text:"오른쪽 표에서 줄을 누르면 그 항목으로 간다." })); return; }
  const p = curPart();
  box.append(el("button", { class:"li li--head", "data-on":view.sel === "__head" ? "1" : "0", onclick:() => select("__head") },
    el("div", { class:"li__img", text:"PART" }),
    el("div", { class:"li__body" }, el("div", { class:"li__t" }, el("b", { text:"단계 정보" })),
      el("div", { class:"li__s", text:p.file }))));
  const q = view.q.trim().toLowerCase();
  p.choices.forEach((c, i) => {
    if(q){
      const hay = [c.id, c.title, c.cat, c.desc, c.flavor, c.role, c.sub].join(" ").toLowerCase();
      if(hay.indexOf(q) < 0) return;
    }
    const todo = todoOf(p, c);
    if(view.filter === "noimg" && imgRel(c)) return;
    const img = imgPathOf(c);
    if(view.filter === "todo" && !todo.length) return;
    if(view.filter === "dirty" && !choiceDirty(p, c)) return;
    const pts = c.price != null ? c.price : c.budget != null ? c.budget : null;
    box.append(el("button", { class:"li", "data-id":c.id, "data-on":view.sel === c.id ? "1" : "0", onclick:() => select(c.id) },
      el("span", { class:"li__grip", title:"끌어서 순서 바꾸기", onpointerdown:e => startDrag(e, p), "aria-label":"끌어서 순서 바꾸기" }),
      el("div", { class:"li__img", style:img ? "background-image:url(\"" + img + "\")" : null, text:img ? "" : String(i + 1).padStart(2, "0") }),
      el("div", { class:"li__body" },
        el("div", { class:"li__t" }, el("b", { text:c.title || "(이름 없음)" }),
          isNew(p, c) ? el("span", { class:"tag tag--new", text:"NEW" }) : choiceDirty(p, c) ? el("span", { class:"tag tag--dirty", text:"수정" }) : null,
          todo.length ? el("span", { class:"tag tag--todo", title:"빈 칸 · " + todo.join(", "), text:"TODO" }) : null),
        el("div", { class:"li__s", text:c.id + (c.cat ? " · " + c.cat : "") })),
      pts != null ? el("div", { class:"li__p" + (pts < 0 ? " neg" : ""), text:String(pts) }) : null));
  });
  const on = box.querySelector("[data-on='1']");
  if(on) on.scrollIntoView({ block:"nearest" });
}

function refreshListItem(){
  /* 목록 한 줄만 다시 그리면 좋지만, 단계 하나가 많아야 수십 줄이라 통째로 다시 그린다 */
  const sc = $("#list").scrollTop;
  renderList();
  $("#list").scrollTop = sc;
  refreshTop();
}

function select(id){
  view.sel = id;
  view.lint = false;
  savePref();
  renderSide(); renderList(); renderForm();
  $(".form").scrollTop = 0;
  setPane("form");
}

/* ---------- 폼 ---------- */
function renderForm(){
  const f = $("#form");
  f.innerHTML = "";
  if(view.lint) return renderLint(f);
  const p = curPart();
  if(view.sel === "__head") return renderHead(f, p);
  const c = p.choices.find(x => x.id === view.sel);
  if(!c){
    f.append(backBtn("목록", "list"), el("div", { class:"empty" },
      el("p", { text:"왼쪽 목록에서 선택지를 고르거나, [단계 정보]를 눌러 단계 설명을 고친다." }),
      el("p", { class:"help", text:"저장: Ctrl+S · 저장하면 data/ 의 원래 파일에서 바뀐 값만 고쳐 쓰고, 원본은 _backup/editor/ 에 남긴다." })));
    return;
  }
  renderChoice(f, p, c);
}

function onEdit(){ refreshListItem(); }

/* 칸 하나 만들기. get/set 으로 어디에 쓸지 정한다 */
function field(def, key, get, set, extra){
  const w = def.w ? " f--" + def.w : "";
  const wrap = el("div", { class:"f" + w });
  const lab = el("label", null, el("span", { text:def.label }), el("code", { text:key }), el("span", { class:"sp" }));
  wrap.append(lab);
  const v = get();
  let input;
  const fire = () => { onEdit(); };
  switch(def.type){
    case "text": case "id":
      input = el("input", { type:"text", value:v == null ? "" : String(v), list:def.list ? "dl-" + def.list : null });
      input.addEventListener("input", () => { fixEllipsis(input); set(input.value); fire(); });
      break;
    case "area": {
      input = el("textarea", { rows:String(def.rows || 3) });
      input.value = v == null ? "" : String(v);
      const cnt = el("span", { class:"cnt", text:input.value.length + "자" });
      lab.append(cnt);
      const grow = () => { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight + 2, 640) + "px"; };
      input.addEventListener("input", () => { fixEllipsis(input); set(input.value); cnt.textContent = input.value.length + "자"; grow(); fire(); });
      requestAnimationFrame(grow);
      break;
    }
    case "num": case "numNull":
      input = el("input", { type:"number", step:"1", value:v == null ? "" : String(v) });
      input.addEventListener("input", () => {
        const t = input.value.trim();
        const n = Number(t);
        if(t === ""){ set(def.type === "numNull" ? null : undefined); input.classList.remove("bad"); }
        else if(isFinite(n)){ set(n); input.classList.remove("bad"); }
        else { input.classList.add("bad"); return; }
        fire();
      });
      break;
    case "select":
      input = el("select", null, (def.opts.includes(v) ? def.opts : def.opts.concat(v == null ? [] : [v])).map(o => el("option", { value:o, text:o, selected:o === v })));
      input.addEventListener("change", () => { set(input.value); fire(); });
      break;
    case "bool":
      wrap.innerHTML = "";
      input = el("input", { type:"checkbox", checked:!!v });
      input.addEventListener("change", () => { set(input.checked ? true : undefined); fire(); });
      wrap.append(el("label", { class:"check" }, input, el("span", { text:def.label }), el("code", { text:key, style:"color:var(--ink3);font:10px var(--mono)" })));
      break;
    case "tags": input = chipEditor(v || [], arr => { set(arr); fire(); }, false); break;
    case "ids": input = chipEditor(v || [], arr => { set(arr); fire(); }, true); break;
    case "req": input = reqEditor(v || {}, r => { set(r); fire(); }); break;
    case "perk": input = perkEditor(v || {}, r => { set(r); fire(); }); break;
    case "levels": input = levelsEditor(v || [], r => { set(r); fire(); }); break;
    case "bytext": input = byEditor(v || {}, r => { set(r); fire(); }); break;
    default: input = jsonEditor(v, r => { set(r); fire(); });
  }
  if(def.type !== "bool") wrap.append(input);
  if(def.hint) wrap.append(el("div", { class:"hint", text:def.hint }));
  if(extra) extra(wrap, input);
  return wrap;
}

function section(title, ...kids){
  const right = kids.length && kids[0] && kids[0].isRight ? kids.shift().node : null;
  return el("div", { class:"sec" }, el("h3", null, el("span", { text:title }), el("span", { class:"sp" }), right),
    el("div", { class:"sec__b" }, kids));
}

/* ---------- 단계 정보 ---------- */
function renderHead(f, p){
  const h = p.header;
  f.append(backBtn("목록", "list"), el("div", { class:"fh" }, el("h1", null, el("small", { text:p.file }), (h.code || "") + " · " + (h.title || h.id))));
  const set = k => v => { if(v === undefined) delete h[k]; else h[k] = v; renderSide(); };
  const rows = Object.keys(HEAD_FIELDS).filter(k => k in h || ["code", "title", "desc", "note", "speaker"].includes(k))
    .map(k => field(HEAD_FIELDS[k], k, () => h[k], k === "min" || k === "max" ? set(k) : v => { setKey(h, k, v); renderSide(); }));
  f.append(section("단계", ...rows));
  const rest = Object.keys(h).filter(k => !(k in HEAD_FIELDS) && k !== "id");
  if(rest.length){
    f.append(section("기타 설정", ...rest.map(k => typeof h[k] === "boolean"
      ? field({ label:k, type:"bool", w:3 }, k, () => h[k], v => setKey(h, k, v))
      : field({ label:k, type:"json", w:6 }, k, () => h[k], v => setKey(h, k, v)))));
  }
  f.append(el("p", { class:"help", text:"단계 id(" + h.id + ")와 진행 순서는 여기서 바꾸지 않는다. 단계를 새로 만들 때는 README 의 \"단계 하나 추가\"를 따른다." }));
}

/* ---------- 선택지 ---------- */
function renderChoice(f, p, c){
  const idx = p.choices.indexOf(c);
  const fresh = isNew(p, c);
  f.append(backBtn("목록", "list"), el("div", { class:"fh" },
    el("h1", null, el("small", { text:p.header.code + " · " + p.header.title + " · " + (idx + 1) + "/" + p.choices.length }), c.title || "(이름 없음)"),
    el("div", { class:"fh__acts" },
      el("button", { class:"btn btn--sm", title:"맨 위로", disabled:idx === 0, onclick:() => moveTo(p, idx, 0) }, "⤒"),
      el("button", { class:"btn btn--sm", title:"한 칸 위로", disabled:idx === 0, onclick:() => moveTo(p, idx, idx - 1) }, "▲"),
      posPicker(p, idx),
      el("button", { class:"btn btn--sm", title:"한 칸 아래로", disabled:idx === p.choices.length - 1, onclick:() => moveTo(p, idx, idx + 1) }, "▼"),
      el("button", { class:"btn btn--sm", title:"맨 아래로", disabled:idx === p.choices.length - 1, onclick:() => moveTo(p, idx, p.choices.length - 1) }, "⤓"),
      el("button", { class:"btn btn--sm", onclick:() => duplicate(p, c) }, "복제"),
      choiceDirty(p, c) && !fresh ? el("button", { class:"btn btn--sm", title:"이 선택지만 저장 전 상태로", onclick:() => revertChoice(p, c) }, "이것만 되돌리기") : null,
      el("button", { class:"btn btn--sm btn--danger", onclick:() => removeChoice(p, c) }, "삭제"))));

  /* 이 단계에서 쓰는 키 ∪ 이 선택지의 키 */
  const used = new Set();
  p.choices.forEach(x => Object.keys(x).forEach(k => used.add(k)));
  Object.keys(c).forEach(k => used.add(k));
  ["id", "title", "desc"].forEach(k => used.add(k));
  if(view.extra && view.extra[c.id]) view.extra[c.id].forEach(k => used.add(k));

  const bySec = {};
  const known = Object.keys(FIELDS).filter(k => used.has(k));
  known.forEach(k => (bySec[FIELDS[k].sec] = bySec[FIELDS[k].sec] || []).push(k));
  const unknown = Array.from(used).filter(k => !FIELDS[k] && !k.startsWith("_"));

  const mk = k => {
    const def = Object.assign({}, FIELDS[k]);
    if(k === "id"){
      def.hint = fresh ? "새 선택지라 아직 바꿀 수 있다. 저장하면 고정된다." : "저장된 id 는 바꾸지 않는다 (그림·조건·세이브가 id 로 이어져 있다).";
      return field(def, k, () => c.id, v => {
        const old = c.id;
        c.id = v.trim();
        view.sel = c.id;
        ["images", "conditions", "bondLines"].forEach(m => {
          const tbl = m === "images" ? CUR.images.map : CUR[m];
          if(old in tbl && !(c.id in tbl)){ tbl[c.id] = tbl[old]; delete tbl[old]; }
        });
        refreshIds();
      }, (wrap, input) => {
        if(!fresh) input.readOnly = true;
        else input.addEventListener("input", () => {
          const dup = allChoices().filter(x => x.c.id === input.value.trim()).length > 1;
          input.classList.toggle("bad", !SAFE_ID.test(input.value.trim()) || dup);
        });
      });
    }
    return field(def, k, () => c[k], v => setKey(c, k, v));
  };

  SECS.forEach(([sec, title]) => {
    const keys = bySec[sec] || [];
    const kids = keys.map(mk);
    if(sec === "cond") kids.push(...condBlock(p, c));
    if(sec === "text" && p.header.id === "bond") kids.push(...bondBlock(c));
    if(sec === "img"){ kids.unshift(imageBlock(p, c)); }
    if(sec === "etc") kids.push(...unknown.map(k => field({ label:k, type:"json", w:6 }, k, () => c[k], v => setKey(c, k, v))));
    if(!kids.length) return;
    f.append(section(title, ...kids));
  });

  /* 필드 추가 */
  const addable = Object.keys(FIELDS).filter(k => !used.has(k));
  const sel = el("select", null, el("option", { value:"", text:"+ 칸 추가..." }),
    addable.map(k => el("option", { value:k, text:FIELDS[k].label + " (" + k + ")" })),
    el("option", { value:"__custom", text:"직접 입력한 키..." }));
  sel.addEventListener("change", () => {
    let k = sel.value;
    if(k === "__custom"){ k = (prompt("키 이름 (영문)") || "").trim(); if(!/^[A-Za-z_$][\w$]*$/.test(k)) return renderForm(); }
    if(!k) return;
    view.extra = view.extra || {};
    (view.extra[c.id] = view.extra[c.id] || []).push(k);
    renderForm();
  });
  f.append(el("div", { style:"max-width:320px" }, sel));
}

/* 해금 조건식 (data/30-conditions.js) */
function condBlock(p, c){
  const has = c.id in CUR.conditions;
  const relevant = has || p.header.id === "inter" || (p.header.id === "bond" && c.hidden);
  if(!relevant) return [];
  const wrap = el("div", { class:"f" });
  wrap.append(el("label", null, el("span", { text:"해금 조건식" }), el("code", { text:"data/30-conditions.js · CONDITIONS." + c.id }), el("span", { class:"sp" }),
    has ? el("button", { class:"rm", onclick:() => { delete CUR.conditions[c.id]; onEdit(); renderForm(); } }, "조건식 지우기") : null));
  if(!has){
    wrap.append(el("button", { class:"btn btn--sm", onclick:() => { CUR.conditions[c.id] = "() => has(\"\")"; onEdit(); renderForm(); } }, "+ 조건식 만들기"));
    return [wrap];
  }
  const ta = el("textarea", { class:"code", rows:"4", spellcheck:false });
  ta.value = CUR.conditions[c.id];
  const err = el("div", { class:"err" });
  const refs = el("div", { class:"hint" });
  const check = () => {
    const e = condError(ta.value);
    err.textContent = e ? "문법 오류 · " + e : "";
    ta.classList.toggle("bad", !!e);
    const ids = Array.from(ta.value.matchAll(/(?:has|lv|tier)\(\s*["']([^"']+)["']\s*\)|["']((?:[a-z]{2})_[A-Za-z0-9_]+)["']/g)).map(m => m[1] || m[2]);
    const uniq = Array.from(new Set(ids));
    refs.innerHTML = "";
    if(uniq.length) refs.append("참조: ", ...uniq.map(id => {
      const hit = findChoice(id);
      return el("span", { class:"chip" + (hit ? "" : " unknown"), title:hit ? hit.p.header.code : "없는 id" }, el("code", { text:id }), hit ? " " + hit.c.title : " ?");
    }));
  };
  const grow = () => { ta.style.height = "auto"; ta.style.height = (ta.scrollHeight + 2) + "px"; };
  ta.addEventListener("input", () => { CUR.conditions[c.id] = ta.value; check(); grow(); onEdit(); });
  ta.addEventListener("keydown", e => {
    if(e.key === "Tab"){ e.preventDefault(); const s = ta.selectionStart; ta.setRangeText("  ", s, ta.selectionEnd, "end"); ta.dispatchEvent(new Event("input")); }
  });
  requestAnimationFrame(grow);
  /* id 끼워 넣기 */
  const pick = el("input", { type:"text", list:"allIds", placeholder:"id 를 골라 has(\"…\") 로 끼워 넣기" });
  pick.addEventListener("change", () => {
    const id = pick.value.split(" ")[0].trim();
    if(!id) return;
    const s = ta.selectionStart;
    ta.setRangeText("has(\"" + id + "\")", s, ta.selectionEnd, "end");
    pick.value = "";
    ta.focus();
    ta.dispatchEvent(new Event("input"));
  });
  wrap.append(ta, err, refs, el("div", { style:"display:flex;gap:8px;margin-top:4px" }, pick),
    el("details", { class:"help" }, el("summary", { text:"쓸 수 있는 도우미" }),
      el("div", null, HELPERS.map(([a, b]) => el("div", null, el("code", { text:a }), " — " + b)),
        el("div", null, "&& (그리고) · || (또는) · ! (아님) · === (같다) · <= >= (이하·이상)"))));
  check();
  return [wrap];
}

/* 인연 전언 (data/33-bond-lines.js) */
function bondBlock(c){
  const tiers = (BASE.meta.BOND_TIER || []);
  const lines = CUR.bondLines[c.id];
  const wrap = [];
  const head = el("div", { class:"f" }, el("label", null, el("span", { text:"인연 전언" }), el("code", { text:"data/33-bond-lines.js" })));
  wrap.push(head);
  if(!lines){
    head.append(el("button", { class:"btn btn--sm", onclick:() => { CUR.bondLines[c.id] = c.hidden ? { "3":{ lead:"", say:"", contact:"" } } : { "1":{ lead:"", say:"" }, "2":{ lead:"", say:"" }, "3":{ lead:"", say:"", contact:"" } }; onEdit(); renderForm(); } }, "+ 전언 만들기"));
    return wrap;
  }
  ["1", "2", "3"].forEach(t => {
    const box = el("div", { class:"tier" });
    const label = (tiers[+t] && tiers[+t].label) || t;
    const tl = lines[t];
    box.append(el("h4", null, el("span", { text:t + "등급 · " + label }), el("span", { class:"sp" }),
      tl ? el("button", { class:"rm", onclick:() => { delete lines[t]; onEdit(); renderForm(); } }, "이 등급 지우기")
         : el("button", { class:"btn btn--sm", onclick:() => { lines[t] = t === "3" ? { lead:"", say:"", contact:"" } : { lead:"", say:"" }; onEdit(); renderForm(); } }, "+ 추가")));
    if(tl){
      const keys = Array.from(new Set(["lead", "say"].concat(t === "3" ? ["contact"] : []).concat(Object.keys(tl))));
      const LBL = { lead:"아스타로트의 소개 (lead)", say:"본인의 전언 (say)", contact:"연락 수단 (contact)" };
      keys.forEach(k => box.append(field({ label:LBL[k] || k, type:"area", rows:k === "say" ? 4 : 2 }, k, () => tl[k],
        v => { if(v === "" && k === "contact") delete tl[k]; else tl[k] = v; })));
    }
    wrap.push(box);
  });
  return wrap;
}

/* 그림 */
function imageBlock(p, c){
  const box = el("div", { class:"f img" });
  const rel = imgRel(c);
  const url = imgPathOf(c);
  const frame = el("div", { class:"img__frame", "data-path":rel || null, style:url ? "background-image:url(\"" + url + "\")" : null },
    url ? null : (rel ? "" : "NO ART"),
    rel ? el("span", { class:"full", text:"카드 비율 1 : 0.62 로 잘린 모습" }) : null);
  const file = el("input", { type:"file", accept:"image/*", hidden:true });
  const drop = el("div", { class:"drop", onclick:() => file.click() }, "여기로 그림을 끌어다 놓거나 눌러서 고른다", el("br"),
    el("small", { style:"color:var(--ink3)" }, "→ " + (CUR.images.base || "") + p.header.id + "/" + c.id + "." + (pref.webp ? "webp" : "원래 확장자")));
  const webp = el("input", { type:"checkbox", checked:pref.webp, onchange:e => { pref.webp = e.target.checked; savePref(); renderForm(); } });
  const maxW = el("input", { type:"number", value:String(pref.maxW), min:"200", step:"100", onchange:e => { pref.maxW = Math.max(200, +e.target.value || 1200); savePref(); } });
  const mapVal = CUR.images.map[c.id];
  const right = el("div", null, drop,
    el("div", { class:"img__opts" }, el("label", { class:"check" }, webp, "WebP 로 변환"), el("label", null, "가로 최대 ", maxW, " px")),
    el("div", { class:"img__opts" },
      el("span", { class:"img__name", text:"그림 목록: " + (mapVal ? "\"" + mapVal + "\"" : "(비어 있음)") }),
      mapVal ? el("button", { class:"rm", onclick:() => { CUR.images.map[c.id] = ""; onEdit(); renderForm(); } }, "그림 빼기") : null),
    el("div", { class:"hint", text:"어떤 이름의 파일이든 위 경로로 이름을 바꿔 넣는다. 올리면 즉시 파일이 저장되고 그림 목록(data/02-images.js)도 바로 갱신된다. 예전 그림은 _backup/editor/ 로 옮겨진다." }), file);
  const go = f => uploadImage(p, c, f);
  file.addEventListener("change", () => file.files[0] && go(file.files[0]));
  [drop, frame].forEach(z => {
    z.addEventListener("dragover", e => { e.preventDefault(); z.dataset.over = 1; });
    z.addEventListener("dragleave", () => z.dataset.over = 0);
    z.addEventListener("drop", e => { e.preventDefault(); z.dataset.over = 0; const f = e.dataTransfer.files[0]; if(f) go(f); });
  });
  box.append(frame, right);
  return box;
}

async function uploadImage(p, c, f){
  if(isNew(p, c)){ toast("새 선택지는 먼저 저장(Ctrl+S)한 뒤에 그림을 올린다", "err"); return; }
  if(!/^image\//.test(f.type)){ toast("그림 파일이 아니다", "err"); return; }
  setStatus("그림 올리는 중...");
  try {
    let blob = f, ext = (f.name.split(".").pop() || "png").toLowerCase();
    const convertible = /^image\/(png|jpeg|webp|bmp|avif)$/.test(f.type);
    if(convertible && (pref.webp || pref.maxW)){
      const bmp = await createImageBitmap(f);
      const scale = Math.min(1, pref.maxW / bmp.width);
      if(pref.webp || scale < 1){
        const cv = document.createElement("canvas");
        cv.width = Math.round(bmp.width * scale); cv.height = Math.round(bmp.height * scale);
        const g = cv.getContext("2d");
        g.imageSmoothingQuality = "high";
        g.drawImage(bmp, 0, 0, cv.width, cv.height);
        const type = pref.webp ? "image/webp" : (f.type === "image/jpeg" ? "image/jpeg" : "image/png");
        blob = await new Promise(ok => cv.toBlob(ok, type, 0.9));
        if(!blob) throw new Error("이 브라우저는 변환을 못 한다");
        /* Safari 는 WebP 로 못 만들면 말없이 PNG 를 준다. 실제로 나온 형식을 따른다 */
        ext = (blob.type || type).split("/")[1].replace("jpeg", "jpg");
      }
    }
    const r = await FSB.upload(p.header.id, c.id, ext, blob);
    forgetImage((CUR.images.base || "") + r.path);
    BASE.images.map[c.id] = r.path;
    CUR.images.map[c.id] = r.path;
    toast("그림 저장됨 · " + r.path + " (" + Math.round(blob.size / 1024) + "KB)");
    renderList(); renderForm(); refreshTop();
  } catch(e){
    toast("그림 올리기 실패 · " + e.message, "err");
  }
}

/* ---------- 작은 편집기들 ---------- */
function chipEditor(arr, onChange, idMode){
  arr = arr.slice();
  const box = el("div", { class:"chips" });
  const input = el("input", { type:"text", list:idMode ? "allIds" : null, placeholder:idMode ? "id 또는 이름으로 찾아 Enter" : "입력 후 Enter" });
  const draw = () => {
    box.querySelectorAll(".chip").forEach(x => x.remove());
    arr.forEach((v, i) => {
      const hit = idMode ? findChoice(v) : null;
      const chip = el("span", { class:"chip" + (idMode && !hit ? " unknown" : ""), title:idMode ? (hit ? hit.p.header.code + " · " + hit.p.header.title : "없는 id") : "" },
        idMode ? el("code", { text:v }) : v, idMode && hit ? hit.c.title : null,
        el("button", { title:"빼기", onclick:() => { arr.splice(i, 1); draw(); onChange(arr.slice()); } }, "×"));
      box.insertBefore(chip, input);
    });
  };
  const add = () => {
    let v = input.value.trim();
    if(!v) return;
    if(idMode){
      v = v.split(" ")[0];
      if(!findChoice(v)){
        const byTitle = allChoices().find(x => x.c.title === input.value.trim());
        if(byTitle) v = byTitle.c.id;
      }
    } else v = v.replace(/…/g, "...");
    if(!arr.includes(v)) arr.push(v);
    input.value = "";
    draw(); onChange(arr.slice());
  };
  input.addEventListener("keydown", e => {
    if(e.key === "Enter"){ e.preventDefault(); add(); }
    if(e.key === "Backspace" && !input.value && arr.length){ arr.pop(); draw(); onChange(arr.slice()); }
  });
  if(idMode) input.addEventListener("change", () => { if(findChoice(input.value.split(" ")[0])) add(); });
  box.append(input);
  draw();
  return box;
}

function bodyKeys(){
  const b = CUR.parts.find(p => p.header.id === "body");
  return b ? b.choices.filter(c => c.key).map(c => ({ key:c.key, title:c.title })) : [];
}

function reqEditor(req, onChange){
  req = clone(req);
  const emit = () => {
    const out = {};
    if(req.rank) out.rank = req.rank;
    const body = {};
    Object.keys(req.body || {}).forEach(k => { if(req.body[k]) body[k] = req.body[k]; });
    if(Object.keys(body).length) out.body = body;
    if(req.has && req.has.length) out.has = req.has;
    Object.keys(req).forEach(k => { if(!["rank", "body", "has"].includes(k)) out[k] = req[k]; });
    onChange(out);
  };
  const box = el("div");
  const grid = el("div", { class:"req" });
  const rk = el("select", null, el("option", { value:"", text:"없음" }),
    [5, 4, 3, 2, 1].map(r => el("option", { value:String(r), text:r + "급 이상", selected:req.rank === r })));
  rk.addEventListener("change", () => { req.rank = rk.value ? +rk.value : undefined; emit(); });
  grid.append(el("div", { class:"f" }, el("label", null, el("span", { text:"요구 격" })), rk));
  bodyKeys().forEach(({ key, title }) => {
    const s = el("select", null, [0, 1, 2, 3, 4].map(n => el("option", { value:String(n), text:n ? n + "강 이상" : "—", selected:(req.body && req.body[key] || 0) === n })));
    s.addEventListener("change", () => { req.body = req.body || {}; req.body[key] = +s.value; emit(); });
    grid.append(el("div", { class:"f" }, el("label", null, el("span", { text:title }), el("code", { text:key })), s));
  });
  box.append(grid,
    el("div", { class:"f", style:"margin-top:8px" }, el("label", null, el("span", { text:"먼저 골라야 하는 항목 (has)" })),
      chipEditor(req.has || [], a => { req.has = a; emit(); }, true)));
  const other = Object.keys(req).filter(k => !["rank", "body", "has"].includes(k));
  if(other.length) box.append(el("div", { class:"hint", text:"그 밖의 요구: " + other.map(k => k + "=" + JSON.stringify(req[k])).join(", ") + " (기타 칸에서 JSON 으로 고친다)" }));
  return box;
}

function perkEditor(perk, onChange){
  perk = clone(perk);
  const grid = el("div", { class:"req" });
  const keys = Array.from(new Set(Object.keys(PERK).concat(Object.keys(perk))));
  keys.forEach(k => {
    const i = el("input", { type:"number", min:"0", step:"1", value:perk[k] ? String(perk[k]) : "" });
    i.addEventListener("input", () => { const n = +i.value; if(i.value === "" || !n) delete perk[k]; else perk[k] = n; onChange(clone(perk)); });
    grid.append(el("div", { class:"f" }, el("label", null, el("span", { text:PERK[k] || k }), el("code", { text:k })), i));
  });
  return grid;
}

function levelsEditor(lv, onChange){
  lv = lv.slice();
  const box = el("div", { class:"lv" });
  const n = Math.max(5, lv.length);
  for(let i = 0; i < n; i++){
    const ta = el("textarea", { rows:"2" });
    ta.value = lv[i] || "";
    const grow = () => { ta.style.height = "auto"; ta.style.height = (ta.scrollHeight + 2) + "px"; };
    ta.addEventListener("input", () => { fixEllipsis(ta); lv[i] = ta.value; onChange(lv.map(x => x || "")); grow(); });
    requestAnimationFrame(grow);
    box.append(el("b", { text:i + "강" }), ta);
  }
  return box;
}

function byEditor(by, onChange){
  by = clone(by);
  const box = el("div", { style:"display:grid;gap:8px" });
  Object.keys(by).forEach(k => {
    const ta = el("textarea", { rows:"3" });
    ta.value = by[k];
    ta.addEventListener("input", () => { fixEllipsis(ta); by[k] = ta.value; onChange(clone(by)); });
    box.append(el("div", { class:"f" }, el("label", null, el("span", { text:k })), ta));
  });
  return box;
}

function jsonEditor(v, onChange){
  const ta = el("textarea", { class:"code", rows:"2", spellcheck:false });
  ta.value = v === undefined ? "" : JSON.stringify(v, enc, 1).replace(/\{\s*"\$inf":\s*1\s*\}/g, "Infinity");
  ta.addEventListener("input", () => {
    const t = ta.value.trim();
    if(!t){ ta.classList.remove("bad"); onChange(undefined); return; }
    try { onChange(JSON.parse(t.replace(/\bInfinity\b/g, "{\"$inf\":1}"), dec)); ta.classList.remove("bad"); }
    catch(e){ ta.classList.add("bad"); }
  });
  return ta;
}

/* ---------- 선택지 다루기 ---------- */
function prefixOf(p){
  const cnt = {};
  p.choices.forEach(c => { const m = /^([a-z]+_)/.exec(c.id); if(m) cnt[m[1]] = (cnt[m[1]] || 0) + 1; });
  const best = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
  return best || p.header.id + "_";
}
function uniqueId(base){
  let id = base, n = 2;
  while(findChoice(id)) id = base + n++;
  return id;
}
function addChoice(){
  const p = curPart();
  const c = { id:uniqueId(prefixOf(p) + "new"), title:"새 선택지" };
  const cats = p.choices.map(x => x.cat).filter(Boolean);
  if(cats.length && !p.header.noCat) c.cat = cats[cats.length - 1];
  if(p.choices.some(x => "price" in x)) c.price = 0;
  const at = p.choices.findIndex(x => x.id === view.sel);
  p.choices.splice(at >= 0 ? at + 1 : p.choices.length, 0, c);
  refreshIds();
  select(c.id);
  refreshTop();
  setTimeout(() => { const i = document.querySelector(".form input[type=text]"); if(i){ i.focus(); i.select(); } }, 30);
}
function duplicate(p, c){
  const d = clone(c);
  d.id = uniqueId(c.id + "_copy");
  d.title = (c.title || "") + " (복제)";
  p.choices.splice(p.choices.indexOf(c) + 1, 0, d);
  refreshIds();
  select(d.id);
  refreshTop();
}
/* ---------- 순서 바꾸기 ---------- */
function moveTo(p, from, to){
  to = Math.max(0, Math.min(p.choices.length - 1, to));
  if(from === to || from < 0) return;
  const [c] = p.choices.splice(from, 1);
  p.choices.splice(to, 0, c);
  const sc = $("#list").scrollTop;
  renderList(); renderForm(); refreshTop();
  $("#list").scrollTop = sc;
  const row = document.querySelector('.li[data-id="' + c.id + '"]');
  if(row){ row.classList.add("moved"); setTimeout(() => row.classList.remove("moved"), 700); }
}
/* 몇 번째로 보낼지 고르는 칸. 옆 선택지 이름이 같이 보인다 */
function posPicker(p, idx){
  const s = el("select", { class:"pos", title:"이 위치로 옮기기" },
    p.choices.map((x, i) => el("option", { value:String(i), selected:i === idx,
      text:(i + 1) + " / " + p.choices.length + (i === idx ? "" : " · " + (x.title || x.id)) })));
  s.addEventListener("change", () => moveTo(p, idx, +s.value));
  return s;
}

/* 목록에서 손잡이(⠿)를 끌어 옮긴다. 마우스 · 터치 둘 다.
   검색이나 거르기로 일부만 보일 때는 보이는 이웃 기준으로 넣는다. */
let drag = null;
function startDrag(e, p){
  if(e.button !== undefined && e.button !== 0) return;
  e.preventDefault(); e.stopPropagation();
  const box = $("#list");
  const grip = e.currentTarget;
  const row = grip.closest(".li");
  const rows = Array.from(box.querySelectorAll(".li[data-id]"));
  const from = rows.indexOf(row);
  if(from < 0) return;
  const rects = rows.map(r => r.getBoundingClientRect());
  const h = rects[from].height;
  const bound = box.getBoundingClientRect();
  drag = { p, rows, rects, from, to:from, h, startY:e.clientY, y:e.clientY, startScroll:box.scrollTop, redraw:false };
  row.classList.add("dragging");
  document.body.classList.add("is-dragging");
  try { grip.setPointerCapture(e.pointerId); } catch(err){}

  const update = () => {
    const d = drag;
    const dy = d.y - d.startY + (box.scrollTop - d.startScroll);
    row.style.transform = "translateY(" + dy + "px)";
    const center = d.rects[d.from].top + h / 2 + dy;
    let to = d.from;
    d.rects.forEach((r, k) => {
      const mid = r.top + r.height / 2;
      if(k < d.from && center < mid) to = Math.min(to, k);
      if(k > d.from && center > mid) to = Math.max(to, k);
    });
    d.to = to;
    d.rows.forEach((r, k) => {
      if(k === d.from) return;
      const off = (k > d.from && k <= to) ? -h : (k < d.from && k >= to) ? h : 0;
      r.style.transform = off ? "translateY(" + off + "px)" : "";
    });
  };
  /* 목록 끝 근처에 가면 저절로 스크롤 */
  const tick = () => {
    if(!drag) return;
    const edge = 48;
    let v = 0;
    if(drag.y < bound.top + edge) v = -Math.ceil((bound.top + edge - drag.y) / 4);
    else if(drag.y > bound.bottom - edge) v = Math.ceil((drag.y - (bound.bottom - edge)) / 4);
    if(v){ box.scrollTop += v; update(); }
    requestAnimationFrame(tick);
  };
  const onMove = ev => { drag.y = ev.clientY; update(); };
  const onUp = () => {
    grip.removeEventListener("pointermove", onMove);
    grip.removeEventListener("pointerup", onUp);
    grip.removeEventListener("pointercancel", onUp);
    const d = drag;
    drag = null;
    document.body.classList.remove("is-dragging");
    d.rows.forEach(r => { r.style.transform = ""; r.classList.remove("dragging"); });
    const movedId = d.rows[d.from].dataset.id;
    if(d.to !== d.from){
      const all = d.p.choices;
      const fromIdx = all.findIndex(c => c.id === movedId);
      /* 옮길 것을 뺀 배열에서 대상의 자리를 찾고, 아래로 끌면 대상 뒤에 · 위로 끌면 대상 앞에 */
      const rest = all.filter(c => c.id !== movedId);
      let to = rest.findIndex(c => c.id === d.rows[d.to].dataset.id);
      if(d.to > d.from) to++;
      moveTo(d.p, fromIdx, to);
    } else if(d.redraw){
      const sc = box.scrollTop; renderList(); box.scrollTop = sc;
    }
    /* 끈 직후의 click 이 선택으로 이어지지 않게 */
    const stop = ev => { ev.stopPropagation(); ev.preventDefault(); };
    window.addEventListener("click", stop, { capture:true, once:true });
    setTimeout(() => window.removeEventListener("click", stop, { capture:true }), 0);
  };
  grip.addEventListener("pointermove", onMove);
  grip.addEventListener("pointerup", onUp);
  grip.addEventListener("pointercancel", onUp);
  update();
  requestAnimationFrame(tick);
}
function refsTo(id){
  const out = [];
  allChoices().forEach(({ p, c }) => {
    if(c.id === id) return;
    ["no", "lock"].forEach(k => { if((c[k] || []).includes(id)) out.push(p.header.code + " · " + c.title + " 의 " + k); });
    if(c.req && (c.req.has || []).includes(id)) out.push(p.header.code + " · " + c.title + " 의 req.has");
  });
  Object.keys(CUR.conditions).forEach(k => {
    if(k !== id && new RegExp("[\"']" + id + "[\"']").test(CUR.conditions[k])) out.push("조건식 " + k);
  });
  return out;
}
function removeChoice(p, c){
  const refs = refsTo(c.id);
  const fresh = isNew(p, c);
  const extras = [];
  if(c.id in CUR.conditions) extras.push("해금 조건식");
  if(c.id in CUR.bondLines) extras.push("인연 전언");
  if(CUR.images.map[c.id]) extras.push("그림 목록의 줄 (그림 파일은 남는다)");
  showModal("\"" + (c.title || c.id) + "\" 삭제", el("div", null,
    el("p", { text:fresh ? "아직 저장하지 않은 선택지다." : "저장하면 파일에서 지워진다. 원본은 _backup/editor/ 에 남는다." }),
    extras.length ? el("p", { class:"help", text:"같이 지워지는 것: " + extras.join(", ") }) : null,
    refs.length ? el("div", null, el("p", { class:"lv-warn", text:"이 id 를 참조하는 곳이 있다. 지우면 그쪽이 어긋난다:" }), el("ul", null, refs.map(r => el("li", { text:r })))) : null,
    el("p", { class:"help", text:"이미 나간 세이브·빌드 코드에 이 항목이 있으면 불러올 때 조용히 빠진다." })),
    [["취소", null], ["삭제", () => {
      p.choices.splice(p.choices.indexOf(c), 1);
      delete CUR.conditions[c.id];
      delete CUR.bondLines[c.id];
      delete CUR.images.map[c.id];
      view.sel = null;
      setPane("list");
      refreshIds(); renderAll();
    }, true]]);
}
function revertChoice(p, c){
  const b = baseChoice(p.header.id, c.id);
  const i = p.choices.indexOf(c);
  p.choices[i] = clone(b);
  const id = c.id;
  ["conditions", "bondLines"].forEach(m => { if(id in BASE[m]) CUR[m][id] = clone(BASE[m][id]); else delete CUR[m][id]; });
  if(id in BASE.images.map) CUR.images.map[id] = BASE.images.map[id]; else delete CUR.images.map[id];
  renderAll();
}

/* ---------- 점검 ---------- */
function lint(){
  const out = [];
  const push = (lv, where, what, go) => out.push({ lv, where, what, go });
  const seen = {};
  allChoices().forEach(({ p, c }) => {
    const where = p.header.code + " · " + (c.title || c.id);
    if(seen[c.id]) push("err", where, "id 중복 · " + c.id, c.id);
    seen[c.id] = 1;
    const refs = [].concat(c.no || [], c.lock || [], (c.req && c.req.has) || []);
    refs.forEach(r => { if(!findChoice(r)) push("err", where, "없는 id 를 참조 · " + r, c.id); });
    if(c.req && c.req.body) Object.keys(c.req.body).forEach(k => { if(!bodyKeys().some(b => b.key === k)) push("err", where, "없는 육신 키 · " + k, c.id); });
    const texts = [];
    const walk = (v, k) => { if(typeof v === "string") texts.push([k, v]); else if(v && typeof v === "object") Object.keys(v).forEach(kk => walk(v[kk], k + "." + kk)); };
    Object.keys(c).forEach(k => walk(c[k], k));
    if(CUR.bondLines[c.id]) walk(CUR.bondLines[c.id], "전언");
    texts.forEach(([k, t]) => {
      if(t.indexOf("…") >= 0) push("warn", where, k + " 에 … 가 있다 (... 로)", c.id);
      (t.match(/\.{4,}/g) || []).forEach(run => { if(run.length % 3) push("warn", where, k + " 에 점 " + run.length + "개 (3의 배수가 아니다)", c.id); });
    });
    const todo = todoOf(p, c);
    if(todo.length) push("info", where, "빈 칸 · " + todo.join(", "), c.id);
    if(p.header.id === "bond" && !CUR.bondLines[c.id]) push("warn", where, "인연 전언이 없다", c.id);
    if(p.header.id === "inter" && !(c.id in CUR.conditions)) push("warn", where, "해금 조건식이 없다", c.id);
  });
  Object.keys(CUR.conditions).forEach(k => {
    const e = condError(CUR.conditions[k]);
    if(e) push("err", "조건식 " + k, "문법 오류 · " + e, findChoice(k) ? k : null);
    if(!findChoice(k)) push("warn", "조건식 " + k, "이 id 의 선택지가 없다", null);
    Array.from(CUR.conditions[k].matchAll(/(?:has|lv|tier)\(\s*["']([^"']+)["']\s*\)/g)).forEach(m => {
      if(!findChoice(m[1])) push("err", "조건식 " + k, "없는 id · " + m[1], findChoice(k) ? k : null);
    });
  });
  Object.keys(CUR.images.map).forEach(id => { if(!findChoice(id)) push("warn", "그림 목록", "선택지가 없는 줄 · " + id, null); });
  return out;
}

function renderLint(f){
  const rows = lint();
  const noImg = allChoices().filter(({ c }) => !imgRel(c)).length;
  const order = { err:0, warn:1, info:2 };
  rows.sort((a, b) => order[a.lv] - order[b.lv]);
  const cnt = k => rows.filter(r => r.lv === k).length;
  f.append(backBtn("단계", "side"), el("div", { class:"fh" }, el("h1", null, el("small", { text:"저장 전 내용 기준" }), "점검")));
  f.append(el("p", { class:"help" },
    el("span", { class:"lv-err", text:"오류 " + cnt("err") }), " · ", el("span", { class:"lv-warn", text:"경고 " + cnt("warn") }), " · ",
    el("span", { class:"lv-info", text:"빈 칸 " + cnt("info") }), " · 그림 없음 " + noImg + " / " + allChoices().length,
    el("br"), "게임 쪽의 더 넓은 점검은 기존대로 브라우저 콘솔의 audit() 과 node tools/check.js 로 한다."));
  const tb = el("tbody");
  const LV = { err:"오류", warn:"경고", info:"빈 칸" };
  rows.forEach(r => tb.append(el("tr", { "data-go":r.go || null, onclick:r.go ? () => goTo(r.go) : null },
    el("td", { class:"lv-" + r.lv, text:LV[r.lv] }), el("td", { text:r.where }), el("td", { text:r.what }))));
  f.append(el("table", { class:"lint" }, el("thead", null, el("tr", null, el("th", { text:"" }), el("th", { text:"어디" }), el("th", { text:"무엇" }))), tb));
  if(!rows.length) f.append(el("div", { class:"empty", text:"걸리는 것이 없다." }));
}
function goTo(id){
  const i = CUR.parts.findIndex(p => p.choices.some(c => c.id === id));
  if(i < 0) return;
  view.part = i; view.lint = false; view.sel = id;
  savePref(); renderAll();
  setPane("form");
}

/* ---------- 공용 ---------- */
function refreshIds(){
  const dl = $("#allIds");
  dl.innerHTML = "";
  allChoices().forEach(({ p, c }) => dl.append(el("option", { value:c.id + " " + (c.title || ""), label:p.header.code })));
  /* 분류 목록 */
  let cat = document.getElementById("dl-cat");
  if(!cat){ cat = el("datalist", { id:"dl-cat" }); document.body.append(cat); }
  cat.innerHTML = "";
  Array.from(new Set(curPart().choices.map(c => c.cat).filter(Boolean))).forEach(v => cat.append(el("option", { value:v })));
}

let toastT;
function toast(msg, kind){
  const t = $("#toast");
  t.textContent = msg; t.dataset.on = 1; t.dataset.kind = kind || "";
  clearTimeout(toastT);
  toastT = setTimeout(() => t.dataset.on = 0, kind === "err" ? 5000 : 2400);
}
function showModal(title, body, buttons){
  const m = $("#modal");
  $("#modalTitle").textContent = title;
  const b = $("#modalBody"); b.innerHTML = ""; b.append(body);
  const foot = $("#modalFoot"); foot.innerHTML = "";
  (buttons || [["닫기", null]]).forEach(([label, fn, red]) => foot.append(el("button", { class:"btn" + (red ? " btn--red" : ""), onclick:() => { m.hidden = true; if(fn) fn(); } }, label)));
  m.hidden = false;
}

/* ---------- 시작 ---------- */
$("#btnSave").addEventListener("click", doSave);
$("#btnRevert").addEventListener("click", () => showModal("저장하지 않은 변경을 모두 버릴까?", el("p", { text:"마지막으로 저장(또는 불러온) 상태로 돌아간다. 이미 올린 그림은 그대로 남는다." }),
  [["취소", null], ["버리기", () => reload(true).then(() => toast("되돌렸다")), true]]));
$("#btnLint").addEventListener("click", () => { view.lint = true; renderAll(); setPane("form"); });
$("#btnAdd").addEventListener("click", addChoice);
$("#q").addEventListener("input", e => { view.q = e.target.value; renderList(); });
$("#filter").addEventListener("change", e => { view.filter = e.target.value; renderList(); });
document.addEventListener("keydown", e => {
  if((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s"){ e.preventDefault(); doSave(); }
  if(e.key === "Escape") $("#modal").hidden = true;
});
window.addEventListener("beforeunload", e => { if(CUR && dirtyCount()){ e.preventDefault(); e.returnValue = ""; } });

$("#btnReload").addEventListener("click", () => {
  const go = () => reload(true).then(() => toast("다시 읽었다"), e => toast("읽기 실패 · " + e.message, "err"));
  if(dirtyCount()) showModal("다시 읽을까?", el("p", { text:"저장하지 않은 변경은 버려진다. VS Code 로 고친 내용을 불러올 때 쓴다." }), [["취소", null], ["다시 읽기", go, true]]);
  else go();
});
$("#rootPath").addEventListener("click", () => {
  if(dirtyCount()){ toast("저장하지 않은 변경이 있다. 먼저 저장하거나 되돌린다.", "err"); return; }
  gate(true);
});

/* ============================================================
   연결 화면 : GitHub 저장소 또는 이 컴퓨터의 폴더
   ============================================================ */
const MODE_KEY = "cyoa-editor-mode";
const getMode = () => { try { return localStorage.getItem(MODE_KEY) || ""; } catch(e){ return ""; } };
const setMode = m => { try { localStorage.setItem(MODE_KEY, m); } catch(e){} };

async function gate(choose){
  const GH = window.GHBackend, FS = window.FSBackend;
  const g = $("#gate"), body = $("#gateBody");
  const show = (...kids) => { body.innerHTML = ""; body.append(...kids.filter(k => k != null && k !== false)); g.hidden = false; };
  const fail = e => { if(e && e.name === "AbortError") return; toast((e && e.message) || "실패", "err"); };
  const enter = async (backend, mode) => {
    FSB = backend;
    setMode(mode);
    show(el("p", { class:"help", text:"불러오는 중..." }));
    try { await reload(false); g.hidden = true; }
    catch(e){ show(el("p", { class:"err", text:"데이터를 읽지 못했다 · " + e.message }), el("div", { class:"gate__acts" }, el("button", { class:"btn", onclick:() => gate(true) }, "연결 다시 고르기"))); }
  };

  /* --- 고르기 --- */
  const chooser = () => show(
    el("p", { text:"어디에 있는 작품을 고칠지 고른다." }),
    el("div", { class:"gate__opts" },
      el("button", { class:"gate__opt", onclick:ghForm },
        el("b", { text:"GitHub 저장소" }), el("span", { text:"휴대폰·다른 PC 어디서든. 저장하면 바로 커밋된다." })),
      el("button", { class:"gate__opt", disabled:!FS.supported, onclick:fsFlow },
        el("b", { text:"이 컴퓨터의 폴더" }),
        el("span", { text:FS.supported ? "PC 의 Chrome / Edge. 저장하면 폴더의 파일을 바로 고친다 (커밋은 직접)." : "이 브라우저에서는 쓸 수 없다 (PC 의 Chrome / Edge 전용)." }))));

  /* --- GitHub --- */
  function ghForm(errMsg, typed){
    const saved = GH.saved() || {};
    typed = (typed && typeof typed === "object" && "token" in typed) ? typed : null;
    const guess = GH.guess() || {};
    const repo = el("input", { type:"text", value:typed ? typed.repo : (saved.owner && saved.repo) ? saved.owner + "/" + saved.repo : (guess.owner ? guess.owner + "/" + guess.repo : ""), placeholder:"아이디/저장소", autocapitalize:"off", spellcheck:false });
    const branch = el("input", { type:"text", value:typed ? typed.branch : (saved.branch || "main"), autocapitalize:"off", spellcheck:false });
    const token = el("input", { type:"password", value:typed ? typed.token : (saved.token || ""), placeholder:"github_pat_...", autocomplete:"off" });
    const go = el("button", { class:"btn btn--red", onclick:async () => {
      const [owner, name] = repo.value.trim().replace(/^https?:\/\/github\.com\//, "").replace(/\.git$/, "").split("/");
      go.disabled = true; go.textContent = "확인 중...";
      try { await GH.connect({ owner, repo:name, branch:branch.value, token:token.value }); await enter(GH, "gh"); }
      catch(e){ ghForm(e.message, { repo:repo.value, branch:branch.value, token:token.value }); }
    } }, "연결");
    show(
      el("p", { text:"GitHub 저장소에 연결한다. 이 기기에서 한 번만 하면 된다." }),
      typeof errMsg === "string" ? el("p", { class:"err", text:errMsg }) : null,
      el("div", { class:"f" }, el("label", null, el("span", { text:"저장소" })), repo),
      el("div", { class:"f" }, el("label", null, el("span", { text:"브랜치" })), branch),
      el("div", { class:"f" }, el("label", null, el("span", { text:"토큰" })), token),
      el("details", { class:"help" }, el("summary", { text:"토큰 만드는 법" }),
        el("ol", null,
          el("li", null, el("a", { href:"https://github.com/settings/personal-access-tokens/new", target:"_blank", rel:"noopener", text:"github.com → Settings → Developer settings → Fine-grained tokens → Generate new token" })),
          el("li", { text:"Repository access : Only select repositories → 이 저장소 하나만" }),
          el("li", { text:"Permissions → Repository permissions → Contents : Read and write" }),
          el("li", { text:"만들어진 github_pat_... 를 복사해 위 칸에 붙인다" })),
        el("p", { text:"토큰은 이 기기의 브라우저에만 저장된다. 남의 기기에서는 쓰고 나서 [토큰 지우기]를 누를 것." })),
      el("div", { class:"gate__acts" }, go,
        saved.token ? el("button", { class:"btn btn--ghost", onclick:() => { GH.forget(); setMode(""); ghForm("이 기기에서 토큰을 지웠다."); } }, "토큰 지우기") : null,
        el("button", { class:"btn btn--ghost", onclick:chooser }, "뒤로")));
  }

  /* --- 폴더 --- */
  async function fsFlow(){
    const mem = await FS.remembered();
    const pickBtn = label => el("button", { class:"btn" + (label ? "" : " btn--red"), onclick:() => FS.pick().then(() => enter(FS, "fs"), fail) }, label || "hcyoa 폴더 고르기");
    if(mem && mem.state === "granted"){
      try { await FS.use(mem.handle); return enter(FS, "fs"); } catch(e){}
    }
    if(mem){
      show(el("p", { text:"지난번 폴더 \"" + mem.name + "\" 로 이어서 연다. 브라우저가 편집 허용을 한 번 묻는다." }),
        el("div", { class:"gate__acts" },
          el("button", { class:"btn btn--red", onclick:() => FS.reopen(mem.handle).then(() => enter(FS, "fs"), fail) }, "\"" + mem.name + "\" 열기"),
          pickBtn("다른 폴더 고르기"), el("button", { class:"btn btn--ghost", onclick:chooser }, "뒤로")));
    } else {
      show(el("p", { text:"이 편집기가 고칠 프로젝트 폴더를 고른다." }),
        el("p", { class:"help", text:"hcyoa.html 이 들어 있는 폴더를 고르고, 브라우저가 묻는 \"파일 수정 허용\"에 동의한다. 다음부터는 버튼 한 번이면 된다." }),
        el("div", { class:"gate__acts" }, pickBtn(), el("button", { class:"btn btn--ghost", onclick:chooser }, "뒤로")));
    }
  }

  if(choose) return chooser();
  const mode = getMode();
  if(mode === "gh" && GH.saved()){
    show(el("p", { class:"help", text:"GitHub 에 연결하는 중..." }));
    try { await GH.connect(GH.saved()); return enter(GH, "gh"); }
    catch(e){ return ghForm(e.message); }
  }
  if(mode === "fs" && FS.supported) return fsFlow();
  if(GH.guess()) return ghForm();      /* GitHub Pages 로 열었으면 바로 GitHub */
  chooser();
}
gate();
