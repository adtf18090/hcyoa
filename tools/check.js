/* ============================================================
   손으로 고친 뒤 한 번 돌려 보는 점검기 (선택 사항)

     node tools/check.js

   브라우저의 audit() 이 못 잡는 것만 본다.
     · 문법 오류 (그 파일부터 통째로 안 뜬다)
     · 한 선택지 안에서 같은 키를 두 번 쓴 곳 (뒤엣것만 살아남는다)
     · id 중복
     · hcyoa.html 의 <script>/<link> 목록에서 빠진 파일
     · 그림 목록과 선택지가 어긋난 곳
   나머지(빈 칸, 인연 전언, data-ui 오타)는 브라우저에서 audit() 을 쳐라.
   ============================================================ */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const R = p => path.join(ROOT, p);
const rel = p => path.relative(ROOT, p).replace(/\\/g, "/");

let bad = 0;
const fail = (where, msg) => { bad++; console.log("  ✗ " + where + " — " + msg); };
const head = t => console.log("\n" + t);

/* --- 대상 파일 모으기 ------------------------------------------------ */
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e =>
  e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const jsFiles  = [...walk(R("js")), ...walk(R("data"))].filter(f => f.endsWith(".js"));
const cssFiles = walk(R("css")).filter(f => f.endsWith(".css"));

/* --- 1. 문법 -------------------------------------------------------- */
head("문법");
for (const f of jsFiles) {
  try { new vm.Script(fs.readFileSync(f, "utf8"), { filename: f }); }
  catch (e) { fail(rel(f), e.message); }
}
console.log("  " + jsFiles.length + "개 파일 검사");

/* --- 2. hcyoa.html 목록 --------------------------------------------- */
head("hcyoa.html 등록");
const html = fs.readFileSync(R("hcyoa.html"), "utf8");
for (const f of [...jsFiles, ...cssFiles]) {
  if (!html.includes('"' + rel(f) + '"')) fail(rel(f), "<script>/<link> 목록에 없다 (없는 셈 친다)");
}

/* --- 3. 데이터 읽기 -------------------------------------------------- */
head("데이터");
const ctx = { PARTS: [], console };
ctx.definePart = p => { ctx.PARTS.push(p); return p; };
vm.createContext(ctx);
let IMAGES = null, BOND_LINES = null;
try {
  for (const f of fs.readdirSync(R("data/parts")).sort())
    vm.runInContext(fs.readFileSync(R("data/parts/" + f), "utf8"), ctx, { filename: f });
  IMAGES = vm.runInContext(fs.readFileSync(R("data/02-images.js"), "utf8") + ";IMAGES;", ctx);
  BOND_LINES = vm.runInContext(fs.readFileSync(R("data/33-bond-lines.js"), "utf8") + ";BOND_LINES;", ctx);
} catch (e) {
  fail("data", e.message);
}
const choices = [];
ctx.PARTS.forEach(p => p.choices.forEach(c => choices.push({ p, c })));
console.log("  단계 " + ctx.PARTS.length + " · 선택지 " + choices.length);

/* --- 4. id 중복 ------------------------------------------------------ */
head("id 중복");
const seen = {};
choices.forEach(({ p, c }) => {
  if (seen[c.id]) fail(c.id, "이미 " + seen[c.id] + " 에 있다 — 나중 것이 앞 것을 덮는다");
  else seen[c.id] = p.code;
});

/* --- 5. 같은 키를 두 번 ---------------------------------------------- */
head("중복 키");
const KEYS = ["id","title","cat","sub","role","price","budget","desc","flavor","quote","img","tags",
              "req","no","lock","lockmsg","max","rank","slotOverride","hidden","secret","defect",
              "std","unlock","note","levels","perk","rankStart","rankHalf","bodyCap","tier","zone","by","voice"];
for (const f of fs.readdirSync(R("data/parts")).sort()) {
  const lines = fs.readFileSync(R("data/parts/" + f), "utf8").split("\n");
  const starts = [];
  lines.forEach((l, i) => { if (/^\s*\{\s*id:"/.test(l)) starts.push(i); });
  starts.forEach((s, k) => {
    const chunk = lines.slice(s, k + 1 < starts.length ? starts[k + 1] : lines.length).join("\n");
    const id = (chunk.match(/id:"([^"]+)"/) || [])[1];
    KEYS.forEach(key => {
      const m = chunk.match(new RegExp("(^|[{,\\s])" + key + "\\s*:", "g"));
      if (m && m.length > 1)
        fail("data/parts/" + f + " · " + id, key + " 가 " + m.length + "번 — 마지막 것만 남고 나머지는 버려진다");
    });
  });
}

/* --- 6. 그림 목록 ---------------------------------------------------- */
head("그림 목록");
if (IMAGES && IMAGES.map) {
  choices.forEach(({ c }) => {
    if (!(c.id in IMAGES.map)) fail(c.id, "data/02-images.js 에 줄이 없다");
  });
  Object.keys(IMAGES.map).forEach(id => {
    if (!(id in seen)) fail(id, "data/02-images.js 에만 있고 선택지가 없다");
  });
}

/* --- 7. 인연 전언 ---------------------------------------------------- */
head("인연 전언");
const bond = ctx.PARTS.find(p => p.id === "bond");
if (bond && BOND_LINES) {
  bond.choices.forEach(c => { if (!BOND_LINES[c.id]) fail(c.id, "data/33-bond-lines.js 에 전언이 없다"); });
  Object.keys(BOND_LINES).forEach(id => {
    if (!bond.choices.some(c => c.id === id)) fail(id, "전언만 있고 인연이 없다");
  });
}

/* --- 8. 말줄임표 표기 ------------------------------------------------- */
/* 말줄임표는 서술·UI 모두 점 세 개(...)로 통일했다. 긴 침묵은 3의 배수로
   늘린다(......). 걸리는 것은 두 가지다.
     · … (U+2026) — IME 자동 변환 등으로 다시 섞여 들어온 것
     · 점 개수가 3의 배수가 아닌 것 — 대개 "…." 처럼 마침표가 하나 더 붙은 실수 */
head("말줄임표 (... 로 통일)");
const prose = [...fs.readdirSync(R("data/parts")).sort().map(f => "data/parts/" + f),
               "data/01-ui-text.js",
               "data/31-depart.js", "data/32-interrupt.js", "data/33-bond-lines.js"];
for (const f of prose) {
  fs.readFileSync(R(f), "utf8").split("\n").forEach((l, i) => {
    const n = (l.match(/…/g) || []).length;
    if (n) fail(f + ":" + (i + 1), "… 가 " + n + "개 — ... 로 바꿀 것");
    (l.match(/\.{4,}/g) || []).forEach(run => {
      if (run.length % 3) fail(f + ":" + (i + 1), "점 " + run.length + "개 — 3의 배수가 아니다");
    });
  });
}

console.log("\n" + (bad ? "문제 " + bad + "곳" : "이상 없음"));
process.exit(bad ? 1 : 0);
