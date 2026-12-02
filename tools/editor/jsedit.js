/* ============================================================
   편집기 — 소스 정밀 수정기
   ------------------------------------------------------------
   data/*.js 를 통째로 다시 쓰지 않는다. 객체 리터럴을 훑어서
   "키 하나의 값이 차지하는 글자 범위"를 찾고, 바뀐 값만 그 자리에
   갈아 끼운다. 주석 · 줄바꿈 · 들여쓰기 · 손으로 맞춘 배치는 그대로 남는다.
   ============================================================ */

(function(){
"use strict";

/* ---------- 훑기 ---------- */

function isWs(ch){ return ch === " " || ch === "\t" || ch === "\n" || ch === "\r"; }

function skipWs(s, i){
  while(i < s.length){
    const ch = s[i];
    if(isWs(ch)){ i++; continue; }
    if(ch === "/" && s[i + 1] === "/"){ const n = s.indexOf("\n", i); i = n < 0 ? s.length : n; continue; }
    if(ch === "/" && s[i + 1] === "*"){ const n = s.indexOf("*/", i + 2); if(n < 0) throw new Error("닫히지 않은 주석"); i = n + 2; continue; }
    break;
  }
  return i;
}

function skipString(s, i){
  const q = s[i]; i++;
  while(i < s.length){
    const ch = s[i];
    if(ch === "\\"){ i += 2; continue; }
    if(q === "`" && ch === "$" && s[i + 1] === "{"){ i = scanValue(s, i + 2).end + 1; continue; }
    if(ch === q) return i + 1;
    i++;
  }
  throw new Error("닫히지 않은 문자열");
}

/* 값 하나를 끝까지 훑는다. end = 값을 끝낸 , 또는 닫는 괄호의 위치,
   last = 값의 마지막 의미 있는 글자 바로 뒤 (뒤따르는 공백·주석 제외) */
function scanValue(s, i){
  let depth = 0, last = i;
  while(i < s.length){
    const ch = s[i];
    if(isWs(ch)){ i++; continue; }
    if(ch === "/" && (s[i + 1] === "/" || s[i + 1] === "*")){ i = skipWs(s, i); continue; }
    if(ch === '"' || ch === "'" || ch === "`"){ i = skipString(s, i); last = i; continue; }
    if(ch === "(" || ch === "[" || ch === "{"){ depth++; i++; last = i; continue; }
    if(ch === ")" || ch === "]" || ch === "}"){
      if(depth === 0) return { end:i, last };
      depth--; i++; last = i; continue;
    }
    if(ch === "," && depth === 0) return { end:i, last };
    i++; last = i;
  }
  throw new Error("값이 끝나지 않는다");
}

function readKey(s, i){
  const ch = s[i];
  if(ch === '"' || ch === "'"){
    const e = skipString(s, i);
    const raw = s.slice(i, e);
    return { key: ch === '"' ? JSON.parse(raw) : raw.slice(1, -1), end:e };
  }
  const m = /^[A-Za-z0-9_$]+/.exec(s.slice(i, i + 200));
  if(!m) throw new Error("키를 읽을 수 없다 · " + JSON.stringify(s.slice(i, i + 30)));
  return { key:m[0], end:i + m[0].length };
}

/* { ... } 하나를 키 단위로 쪼갠다 */
function parseObject(s, open){
  if(s[open] !== "{") throw new Error("{ 가 아니다");
  const entries = [];
  let i = open + 1;
  for(;;){
    i = skipWs(s, i);
    if(s[i] === "}") return { open, close:i, entries };
    const keyStart = i;
    const k = readKey(s, i);
    i = skipWs(s, k.end);
    if(s[i] !== ":") throw new Error("':' 가 없다 · " + k.key);
    const valStart = skipWs(s, i + 1);
    const v = scanValue(s, valStart);
    entries.push({ key:k.key, keyStart, valStart, valEnd:v.last });
    i = v.end;
    if(s[i] === ",") i++;
  }
}

/* [ ... ] 하나를 원소 단위로 쪼갠다 */
function parseArray(s, open){
  if(s[open] !== "[") throw new Error("[ 가 아니다");
  const items = [];
  let i = open + 1;
  for(;;){
    i = skipWs(s, i);
    if(s[i] === "]") return { open, close:i, items };
    const v = scanValue(s, i);
    items.push({ start:i, end:v.last });
    i = v.end;
    if(s[i] === ",") i++;
  }
}

function entryOf(obj, key){ return obj.entries.find(e => e.key === key); }

/* ---------- 쓰기 (집 서식) ---------- */

const IDENT = /^[A-Za-z_$][A-Za-z0-9_$]*$/;
const keyText = k => IDENT.test(k) ? k : JSON.stringify(k);

const LS = new RegExp("\u2028", "g"), PS = new RegExp("\u2029", "g");
function strText(v){
  return JSON.stringify(v).replace(LS, "\\u2028").replace(PS, "\\u2029");
}

/* 한 줄로 쓴 모양 */
function flat(v){
  if(v === Infinity) return "Infinity";
  if(v === -Infinity) return "-Infinity";
  if(v === null || v === undefined) return "null";
  if(typeof v === "string") return strText(v);
  if(typeof v === "number" || typeof v === "boolean") return String(v);
  if(Array.isArray(v)) return "[" + v.map(flat).join(",") + "]";
  return "{" + Object.keys(v).map(k => keyText(k) + ":" + flat(v[k])).join(", ") + "}";
}

/* indent = 그 값이 놓인 줄의 들여쓰기 */
function ser(v, indent){
  const f = flat(v);
  if(v === null || typeof v !== "object" || f.length <= 70) return f;
  const inner = indent + "  ";
  if(Array.isArray(v))
    return "[\n" + v.map(x => inner + ser(x, inner)).join(",\n") + "\n" + indent + "]";
  return "{\n" + Object.keys(v).map(k => inner + keyText(k) + ":" + ser(v[k], inner)).join(",\n") + "\n" + indent + "}";
}

function isLong(v, txt){
  return txt.indexOf("\n") >= 0 || (typeof v === "string" && v.length > 24);
}

/* 새 선택지 하나를 이 프로젝트 모양으로 */
function serChoice(c, indent){
  const cont = indent + "  ";
  const lines = [];
  let cur = "{ ";
  let first = true;
  Object.keys(c).forEach(k => {
    if(c[k] === undefined) return;
    const txt = keyText(k) + ":" + ser(c[k], cont);
    const long = k !== "id" && k !== "title" && isLong(c[k], txt);
    if(long || (!first && cur.length + txt.length > 96)){
      if(!first) cur += ",";
      lines.push(cur);
      cur = cont + txt;
    } else {
      cur += (first ? "" : ", ") + txt;
    }
    first = false;
  });
  lines.push(cur + " }");
  return lines.join("\n");
}

/* ---------- 글자 범위 고치기 ---------- */

function lineStart(s, i){ return s.lastIndexOf("\n", i - 1) + 1; }
function indentAt(s, i){ const ls = lineStart(s, i); return /^[ \t]*/.exec(s.slice(ls))[0]; }
function applyEdits(s, edits){
  edits.sort((a, b) => b.start - a.start);
  for(let k = 1; k < edits.length; k++)
    if(edits[k].end > edits[k - 1].start) throw new Error("수정 범위가 겹친다");
  edits.forEach(e => { s = s.slice(0, e.start) + e.text + s.slice(e.end); });
  return s;
}

/* 객체 리터럴 한 덩어리(text) 안에서 키를 고친다.
   changes = { key: 값 | DEL }. 문자열 그대로 넣을 값은 { $raw:"..." } */
const DEL = { $del:true };
const isDel = v => v && typeof v === "object" && v.$del === true;
const isRaw = v => v && typeof v === "object" && typeof v.$raw === "string";

function patchObject(text, changes, opt){
  opt = opt || {};
  const obj = parseObject(text, 0);
  const edits = [];
  const es = obj.entries;
  const firstLineEnd = text.indexOf("\n") < 0 ? text.length : text.indexOf("\n");
  const contEntry = es.find(e => lineStart(text, e.keyStart) > 0 && /^\s*$/.test(text.slice(lineStart(text, e.keyStart), e.keyStart)));
  const cont = contEntry ? indentAt(text, contEntry.keyStart) : (opt.indent || "") + "  ";
  const before = opt.insertBefore ? entryOf(obj, opt.insertBefore) : null;
  const valText = (k, v, ind) => isRaw(v) ? v.$raw : ser(v, ind);

  Object.keys(changes).forEach(k => {
    const v = changes[k];
    const e = entryOf(obj, k);
    const idx = es.indexOf(e);
    if(e && isDel(v)){
      const ls = lineStart(text, e.keyStart);
      const ownLine = ls > 0 && /^[ \t]*$/.test(text.slice(ls, e.keyStart));
      if(ownLine && idx < es.length - 1){
        /* 제 줄을 혼자 쓰는 키는 줄째 지운다. 앞의 주석은 남는다 */
        let end = scanValue(text, e.valStart).end;
        if(text[end] === ",") end++;
        const nl = text.indexOf("\n", end);
        if(nl >= 0 && /^[ \t]*$/.test(text.slice(end, nl))) edits.push({ start:ls, end:nl + 1, text:"" });
        else edits.push({ start:e.keyStart, end:skipWs(text, end), text:"" });
      }
      else if(idx > 0) edits.push({ start:es[idx - 1].valEnd, end:e.valEnd, text:"" });
      else if(es.length > 1) edits.push({ start:e.keyStart, end:es[1].keyStart, text:"" });
      else edits.push({ start:e.keyStart, end:e.valEnd, text:"" });
    } else if(e){
      edits.push({ start:e.valStart, end:e.valEnd, text:valText(k, v, indentAt(text, e.keyStart)) });
    } else if(!isDel(v)){
      if(before){
        edits.push({ start:before.keyStart, end:before.keyStart,
                     text:keyText(k) + ":" + valText(k, v, cont) + ",\n" + indentAt(text, before.keyStart) });
        return;
      }
      const txt = keyText(k) + ":" + valText(k, v, cont);
      if(!es.length){ edits.push({ start:1, end:1, text:" " + txt + " " }); return; }
      const headLast = es.filter(x => x.valEnd <= firstLineEnd).pop();
      if(!isRaw(v) && !isLong(v, txt) && headLast){
        edits.push({ start:headLast.valEnd, end:headLast.valEnd, text:", " + txt });
      } else {
        const last = es[es.length - 1];
        edits.push({ start:last.valEnd, end:last.valEnd, text:",\n" + cont + txt });
      }
    }
  });
  /* 같은 지점에 여러 개를 넣을 때 순서를 지키려고 합친다 */
  const merged = [];
  edits.forEach(e => {
    const m = merged.find(x => x.start === x.end && e.start === e.end && x.start === e.start);
    if(m) m.text += e.text; else merged.push(e);
  });
  return applyEdits(text, merged);
}

const API = {
  skipWs, skipString, scanValue, parseObject, parseArray, entryOf,
  flat, ser, serChoice, keyText, strText, patchObject, applyEdits,
  lineStart, indentAt, DEL, isDel, isRaw
};
if(typeof module !== "undefined" && module.exports) module.exports = API;
else window.JSEdit = API;
})();
