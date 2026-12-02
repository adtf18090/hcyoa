/* ============================================================
   편집기 — 핵심 (읽기 · 저장 계획)
   ------------------------------------------------------------
   파일을 직접 만지지 않는다. read(경로) 로 글을 받아 계산만 하고,
   "어느 파일을 어떤 글로 바꿀지"를 돌려준다. 실제 읽기·쓰기는
   편집기 화면(fs.js)이 브라우저의 폴더 접근 기능으로 한다.
   ES 모듈이 아니라 그냥 스크립트다. 전역에는 EditorCore 하나만 남긴다.
   ============================================================ */
(function(){
"use strict";
const J = (typeof module !== "undefined" && module.exports) ? require("./jsedit") : window.JSEdit;

const F = {
  html:"hcyoa.html",
  images:"data/02-images.js",
  conds:"data/30-conditions.js",
  bond:"data/33-bond-lines.js",
  meta:"data/00-meta.js"
};
const SAFE_ID = /^[A-Za-z0-9_\-]+$/;

/* 읽기 함수는 create() 가 갈아 끼운다 */
let read = () => { throw new Error("read 가 없다"); };

/* ---------- JSON 운반 : Infinity 와 삭제 표시 ---------- */
const enc = (k, v) => v === Infinity ? { $inf:1 } : v === -Infinity ? { $inf:-1 } : v;
const dec = (k, v) => (v && typeof v === "object" && v.$inf) ? (v.$inf > 0 ? Infinity : -Infinity) : v;
const canon = v => JSON.stringify(v, (k, x) => {
  x = enc(k, x);
  if(x && typeof x === "object" && !Array.isArray(x))
    return Object.keys(x).sort().reduce((o, kk) => (o[kk] = x[kk], o), {});
  return x;
});

/* ---------- 읽기 ---------- */

function partFiles(){
  const html = read(F.html);
  const list = [];
  const re = /<script\s+src="(data\/parts\/[^"]+\.js)"/g;
  let m;
  while((m = re.exec(html))) list.push(m[1]);
  return list;
}

function evalPart(src, file){
  const got = [];
  try { new Function("definePart", src)(p => { got.push(p); return p; }); }
  catch(e){ throw new Error(file + " : " + e.message); }
  if(got.length !== 1) throw new Error(file + " : definePart 가 " + got.length + "번 불렸다 (1번이어야 함)");
  return JSON.parse(JSON.stringify(got[0], enc), dec);
}

function locatePart(src){
  const at = src.indexOf("definePart(");
  if(at < 0) throw new Error("definePart( 를 찾지 못했다");
  const open = J.skipWs(src, at + "definePart(".length);
  return J.parseObject(src, open);
}

function locateConst(src, name){
  const m = new RegExp("const\\s+" + name + "\\s*=\\s*").exec(src);
  if(!m) throw new Error(name + " 을 찾지 못했다");
  return J.parseObject(src, J.skipWs(src, m.index + m[0].length));
}

function evalConst(src, name, file){
  try { return new Function(src + "\n;return (" + name + ");")(); }
  catch(e){ throw new Error(file + " : " + e.message); }
}
function syntaxCheck(src, file){
  try { new Function(src); } catch(e){ throw new Error(file + " 문법 오류 : " + e.message); }
}

function loadImages(){
  const src = read(F.images);
  const obj = evalConst(src, "IMAGES", F.images);
  return { base:obj.base || "", placeholder:obj.placeholder || "", map:Object.assign({}, obj.map) };
}

function loadConditions(){
  const src = read(F.conds);
  const obj = locateConst(src, "CONDITIONS");
  const out = {};
  obj.entries.forEach(e => out[e.key] = src.slice(e.valStart, e.valEnd));
  return out;
}

function loadAll(){
  const parts = partFiles().map(file => {
    const p = evalPart(read(file), file);
    const choices = p.choices || [];
    delete p.choices;
    return { file, header:p, choices };
  });
  const meta = evalConst(read(F.meta), "({ BOND_TIER, RANK_NAME, BODY_CUM, BODY_KEYS, STD_RELICS })", F.meta);
  return {
    parts,
    images:loadImages(),
    conditions:loadConditions(),
    bondLines:evalConst(read(F.bond), "BOND_LINES", F.bond),
    meta:JSON.parse(JSON.stringify(meta))
  };
}

/* ---------- 쓰기 ---------- */

/* 단계 파일 하나에 바뀐 것을 반영한 새 글을 만든다.
   ch = { header:{k:v|DEL}, edits:{id:{k:v|DEL}}, added:[choice], deleted:[id], order:[id]|null } */
function patchPartText(src, ch){
  const root = locatePart(src);
  const edits = [];

  /* 단계 머리 */
  const hdr = Object.assign({}, ch.header || {});
  delete hdr.choices; delete hdr.id;
  if(Object.keys(hdr).length){
    const text = src.slice(root.open, root.close + 1);
    /* choices 안쪽은 건드리지 않도록, choices 값을 잠깐 빈 칸으로 비우고 고친 뒤 되돌린다 */
    const ce = J.entryOf(root, "choices");
    const a = ce.valStart - root.open, b = ce.valEnd - root.open;
    const hole = "[]";
    const shell = text.slice(0, a) + hole + text.slice(b);
    const patched = J.patchObject(shell, hdr, { insertBefore:"choices" });
    const at = J.parseObject(patched, 0);
    const ce2 = J.entryOf(at, "choices");
    const full = patched.slice(0, ce2.valStart) + text.slice(a, b) + patched.slice(ce2.valEnd);
    edits.push({ start:root.open, end:root.close + 1, text:full, header:true });
  }

  /* 선택지 */
  const ce = J.entryOf(root, "choices");
  const arr = J.parseArray(src, ce.valStart);
  const items = arr.items.map(it => {
    const t = src.slice(it.start, it.end);
    const o = J.parseObject(t, 0);
    const ie = J.entryOf(o, "id");
    const id = ie ? JSON.parse(t.slice(ie.valStart, ie.valEnd).replace(/^'|'$/g, '"')) : null;
    return { id, start:it.start, end:it.end, text:t };
  });
  const indent = items.length ? J.indentAt(src, items[0].start) : J.indentAt(src, ce.keyStart) + "  ";
  const byId = {};
  items.forEach(it => byId[it.id] = it);

  let changed = false;
  Object.keys(ch.edits || {}).forEach(id => {
    const it = byId[id];
    if(!it) throw new Error("선택지 " + id + " 가 파일에 없다 (다른 곳에서 지웠나?)");
    const c = ch.edits[id];
    if(!Object.keys(c).length) return;
    it.text = J.patchObject(it.text, c, { indent:J.indentAt(src, it.start) });
    changed = true;
  });

  const deleted = new Set(ch.deleted || []);
  const added = ch.added || [];
  added.forEach(c => {
    if(byId[c.id]) throw new Error("선택지 id 중복 · " + c.id);
    byId[c.id] = { id:c.id, text:J.serChoice(c, indent), fresh:true };
  });
  const structural = deleted.size || added.length || (ch.order && ch.order.join() !== items.map(i => i.id).join());

  if(structural){
    let order = (ch.order || items.map(i => i.id).concat(added.map(c => c.id))).filter(id => byId[id] && !deleted.has(id));
    items.forEach(i => { if(!order.includes(i.id) && !deleted.has(i.id)) order.push(i.id); });
    added.forEach(c => { if(!order.includes(c.id)) order.push(c.id); });
    const sepBefore = {};
    for(let k = 1; k < items.length; k++) sepBefore[items[k].id] = src.slice(items[k - 1].end, items[k].start);
    const defSep = ",\n" + indent;
    let inner;
    if(items.length){
      const prefix = src.slice(arr.open + 1, items[0].start);
      const tail = src.slice(items[items.length - 1].end, arr.close);
      inner = prefix + order.map((id, k) => (k ? (sepBefore[id] || defSep) : "") + byId[id].text).join("") + tail;
      if(!order.length) inner = "\n" + J.indentAt(src, ce.keyStart);
    } else {
      const close = J.indentAt(src, ce.keyStart);
      inner = order.length ? "\n" + indent + order.map(id => byId[id].text).join(defSep) + "\n" + close : "";
    }
    edits.push({ start:arr.open + 1, end:arr.close, text:inner });
  } else if(changed){
    items.forEach(it => {
      if(it.text !== src.slice(it.start, it.end)) edits.push({ start:it.start, end:it.end, text:it.text });
    });
  }

  /* 머리 편집은 단계 전체를 덮으므로, 선택지 편집이 있으면 그 안에 끼워 넣는다 */
  const head = edits.find(e => e.header);
  if(head && edits.length > 1){
    let base = src;
    base = J.applyEdits(base, edits.filter(e => !e.header));
    /* 선택지를 먼저 반영한 글 위에서 머리를 다시 고친다 */
    return patchPartText(base, { header:ch.header });
  }
  return J.applyEdits(src, edits);
}

/* 기대하는 결과를 메모리에서 만든다 (검증용) */
function expectPart(before, ch){
  const p = JSON.parse(JSON.stringify(before, enc), dec);
  Object.keys(ch.header || {}).forEach(k => {
    if(J.isDel(ch.header[k])) delete p[k]; else p[k] = ch.header[k];
  });
  const map = {};
  p.choices.forEach(c => map[c.id] = c);
  Object.keys(ch.edits || {}).forEach(id => {
    const c = map[id], e = ch.edits[id];
    Object.keys(e).forEach(k => { if(J.isDel(e[k])) delete c[k]; else c[k] = e[k]; });
  });
  (ch.added || []).forEach(c => map[c.id] = c);
  const del = new Set(ch.deleted || []);
  let order = ch.order || p.choices.map(c => c.id).concat((ch.added || []).map(c => c.id));
  order = order.filter(id => map[id] && !del.has(id));
  p.choices.forEach(c => { if(!order.includes(c.id) && !del.has(c.id)) order.push(c.id); });
  (ch.added || []).forEach(c => { if(!order.includes(c.id)) order.push(c.id); });
  p.choices = order.map(id => map[id]);
  return p;
}

function diffWhere(a, b){
  const out = [];
  Object.keys(Object.assign({}, a, b)).forEach(k => {
    if(k === "choices") return;
    if(canon(a[k]) !== canon(b[k])) out.push("머리." + k);
  });
  const ac = a.choices || [], bc = b.choices || [];
  if(ac.map(c => c.id).join() !== bc.map(c => c.id).join()) out.push("선택지 순서/구성");
  ac.forEach((c, i) => {
    const d = bc[i];
    if(!d || c.id !== d.id) return;
    Object.keys(Object.assign({}, c, d)).forEach(k => { if(canon(c[k]) !== canon(d[k])) out.push(c.id + "." + k); });
  });
  return out;
}

/* ---- 그림 목록 ---- */
function patchImagesText(src, changes, parts){
  const img = locateConst(src, "IMAGES");
  const me = J.entryOf(img, "map");
  const map = J.parseObject(src, me.valStart);
  const edits = [];
  const lineEnd = i => { const n = src.indexOf("\n", i); return n < 0 ? src.length : n; };
  const titleOf = {};
  const partOf = {};
  parts.forEach(p => p.choices.forEach(c => { titleOf[c.id] = c.title; partOf[c.id] = p; }));
  const pending = {};

  Object.keys(changes).forEach(id => {
    const v = changes[id];
    const e = J.entryOf(map, id);
    if(e && J.isDel(v)){
      const ls = J.lineStart(src, e.keyStart);
      edits.push({ start:ls, end:lineEnd(e.valEnd) + 1, text:"" });
    } else if(e){
      edits.push({ start:e.valStart, end:e.valEnd, text:J.strText(v) });
    } else if(!J.isDel(v)){
      /* 같은 단계의 마지막 줄 뒤에 넣는다 */
      const p = partOf[id];
      const sib = p ? p.choices.map(c => c.id).filter(x => J.entryOf(map, x)) : [];
      const anchor = sib.length ? J.entryOf(map, sib[sib.length - 1]) : map.entries[map.entries.length - 1];
      const key = ("\"" + id + "\":").padEnd(22);
      const line = "    " + key + J.strText(v) + ",  /* " + String(titleOf[id] || "").replace(/\*\//g, "* /") + " */";
      if(anchor){
        const at = lineEnd(anchor.valEnd);
        const needComma = src[J.scanValue(src, anchor.valStart).end] !== ",";
        if(needComma) edits.push({ start:anchor.valEnd, end:anchor.valEnd, text:"," });
        (pending[at] = pending[at] || []).push(line);
      } else {
        (pending[map.open + 1] = pending[map.open + 1] || []).push(line);
      }
    }
  });
  Object.keys(pending).forEach(at => {
    edits.push({ start:+at, end:+at, text:"\n" + pending[at].join("\n") });
  });
  return J.applyEdits(src, edits);
}

/* ---- 조건식 ---- */
function patchCondText(src, changes){
  const obj = locateConst(src, "CONDITIONS");
  const text = src.slice(obj.open, obj.close + 1);
  const raw = {};
  Object.keys(changes).forEach(k => raw[k] = J.isDel(changes[k]) ? J.DEL : { $raw:String(changes[k]).trim() });
  const patched = patchCondObject(text, raw);
  return src.slice(0, obj.open) + patched + src.slice(obj.close + 1);
}
/* 조건식은 새 키를 항상 맨 끝 새 줄에 넣는다 */
function patchCondObject(text, raw){
  const obj = J.parseObject(text, 0);
  const add = {}, rest = {};
  Object.keys(raw).forEach(k => (J.entryOf(obj, k) || J.isDel(raw[k]) ? rest : add)[k] = raw[k]);
  let t = J.patchObject(text, rest);
  if(Object.keys(add).length){
    const o = J.parseObject(t, 0);
    const last = o.entries[o.entries.length - 1];
    const ins = Object.keys(add).map(k => J.keyText(k) + ": " + add[k].$raw).join(",\n  ");
    if(last) t = t.slice(0, last.valEnd) + ",\n  " + ins + t.slice(last.valEnd);
    else t = "{\n  " + ins + "\n}";
  }
  return t;
}

/* ---- 인연 전언 : JSON 모양 그대로라 통째로 다시 써도 글자가 같다 ---- */
function patchBondText(src, changes){
  const obj = locateConst(src, "BOND_LINES");
  const cur = evalConst(src, "BOND_LINES", F.bond);
  Object.keys(changes).forEach(id => {
    if(J.isDel(changes[id])) delete cur[id]; else cur[id] = changes[id];
  });
  return src.slice(0, obj.open) + JSON.stringify(cur, null, 1) + src.slice(obj.close + 1);
}


function planSave(body){
  const out = {};          /* 파일 → 새 글 */
  const parts = partFiles().map(file => ({ file, src:read(file) }));
  parts.forEach(x => { x.part = evalPart(x.src, x.file); });
  const errors = [];

  Object.keys(body.parts || {}).forEach(pid => {
    const x = parts.find(q => q.part.id === pid);
    if(!x) return errors.push("단계 " + pid + " 를 찾지 못했다");
    const ch = body.parts[pid];
    (ch.added || []).forEach(c => {
      if(!SAFE_ID.test(c.id || "")) errors.push("쓸 수 없는 id · " + c.id);
      parts.forEach(q => { if(q.part.choices.some(d => d.id === c.id)) errors.push("이미 있는 id · " + c.id + " (" + q.part.code + ")"); });
    });
    if(errors.length) return;
    try {
      const text = patchPartText(x.src, ch);
      syntaxCheck(text, x.file);
      const got = evalPart(text, x.file);
      const want = expectPart(x.part, ch);
      const where = diffWhere(got, want);
      if(where.length) throw new Error("다시 읽은 결과가 의도와 다르다 · " + where.slice(0, 6).join(", "));
      out[x.file] = text;
      x.part = got;
    } catch(e){ errors.push(x.file + " — " + e.message); }
  });

  const allParts = parts.map(x => x.part);

  if(body.images && Object.keys(body.images).length){
    try {
      const src = read(F.images);
      const text = patchImagesText(src, body.images, allParts);
      const got = evalConst(text, "IMAGES", F.images).map;
      Object.keys(body.images).forEach(id => {
        const v = body.images[id];
        if(J.isDel(v) ? (id in got) : got[id] !== v) throw new Error("그림 줄 반영 실패 · " + id);
      });
      out[F.images] = text;
    } catch(e){ errors.push(F.images + " — " + e.message); }
  }

  if(body.conditions && Object.keys(body.conditions).length){
    try {
      const src = read(F.conds);
      const text = patchCondText(src, body.conditions);
      syntaxCheck(text, F.conds);
      const obj = locateConst(text, "CONDITIONS");
      Object.keys(body.conditions).forEach(k => {
        const e = J.entryOf(obj, k), v = body.conditions[k];
        if(J.isDel(v) ? e : (!e || text.slice(e.valStart, e.valEnd) !== String(v).trim()))
          throw new Error("조건식 반영 실패 · " + k);
      });
      out[F.conds] = text;
    } catch(e){ errors.push(F.conds + " — " + e.message); }
  }

  if(body.bondLines && Object.keys(body.bondLines).length){
    try {
      const text = patchBondText(read(F.bond), body.bondLines);
      evalConst(text, "BOND_LINES", F.bond);
      out[F.bond] = text;
    } catch(e){ errors.push(F.bond + " — " + e.message); }
  }

  if(errors.length) return { ok:false, errors };
  const files = Object.keys(out).filter(f => out[f] !== read(f));
  return { ok:true, files, out };
}


/* 계산에 필요한 파일 목록 (hcyoa.html 을 먼저 읽어야 단계 파일을 안다) */
function neededFiles(html){
  const list = [F.html, F.meta, F.images, F.conds, F.bond];
  const re = /<script\s+src="(data\/parts\/[^"]+\.js)"/g;
  let m;
  while((m = re.exec(html))) list.push(m[1]);
  return list;
}

const API = {
  F, SAFE_ID, enc, dec, canon, neededFiles,
  /* files = { 경로: 글 } 로 읽기를 고정한 묶음을 돌려준다 */
  with(files){
    read = f => { if(!(f in files)) throw new Error(f + " 를 읽지 못했다"); return files[f]; };
    return { loadAll, planSave, patchImagesText };
  }
};
if(typeof module !== "undefined" && module.exports) module.exports = API;
else window.EditorCore = API;
})();
