/* ============================================================
   편집기 — GitHub 저장소 읽기 · 커밋 (휴대폰에서도 된다)
   ------------------------------------------------------------
   fs.js 와 같은 모양(loadAll / save / upload / imageURL)을 내놓는다.
   · 읽기 : 브랜치 최신 커밋 기준으로 필요한 파일만 받는다
   · 저장 : 바뀐 파일을 커밋 하나로 묶어 올린다 (백업 폴더 대신 커밋 기록)
   · 그 사이 다른 기기가 먼저 커밋했으면 새로 받아 다시 계산한 뒤 올린다.
     편집기는 "바꾼 키"만 보내므로 남이 고친 다른 곳은 덮어쓰지 않는다
   토큰은 이 기기의 localStorage 에만 둔다. 전역에는 GHBackend 하나만 남긴다.
   ============================================================ */
(function(){
"use strict";
const C = window.EditorCore;
const IMG_EXT = ["webp", "png", "jpg", "jpeg", "gif", "svg", "avif"];
const KEY = "cyoa-editor-gh";
const API = "https://api.github.com";
let cfg = null;           /* { owner, repo, branch, token } */
let lastSha = "";         /* 마지막으로 읽거나 올린 커밋 (그림 미리보기용) */

function loadCfg(){ try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch(e){ return null; } }
function saveCfg(c){ try { localStorage.setItem(KEY, JSON.stringify(c)); } catch(e){} }

const encPath = p => p.split("/").map(encodeURIComponent).join("/");

async function gh(path, opt){
  opt = opt || {};
  const r = await fetch(API + path, {
    method:opt.method || "GET",
    cache:"no-store",
    headers:Object.assign({
      "Accept":opt.raw ? "application/vnd.github.raw+json" : "application/vnd.github+json",
      "Authorization":"Bearer " + cfg.token,
      "X-GitHub-Api-Version":"2022-11-28"
    }, opt.body ? { "Content-Type":"application/json" } : {}),
    body:opt.body ? JSON.stringify(opt.body) : undefined
  });
  if(!r.ok){
    let msg = "";
    try { msg = (await r.json()).message || ""; } catch(e){}
    const why = r.status === 401 ? "토큰이 틀렸거나 만료됐다"
      : r.status === 403 ? "권한이 없다 (토큰에 Contents 쓰기 권한이 있는지 확인)"
      : r.status === 404 ? "찾을 수 없다 (저장소 이름 · 토큰의 저장소 범위 확인)"
      : "GitHub 오류 " + r.status;
    throw Object.assign(new Error(why + (msg ? " · " + msg : "")), { status:r.status });
  }
  if(opt.blob) return r.blob();
  if(opt.raw) return r.text();
  return r.status === 204 ? null : r.json();
}
const repoPath = () => "/repos/" + encodeURIComponent(cfg.owner) + "/" + encodeURIComponent(cfg.repo);

async function headSha(){
  const ref = await gh(repoPath() + "/git/ref/heads/" + encodeURIComponent(cfg.branch));
  return ref.object.sha;
}
async function readAt(sha, path){
  return gh(repoPath() + "/contents/" + encPath(path) + "?ref=" + sha, { raw:true });
}
async function snapshot(){
  const sha = await headSha();
  lastSha = sha;
  const html = await readAt(sha, C.F.html);
  const files = { [C.F.html]:html };
  const list = C.neededFiles(html).filter(f => !(f in files));
  const got = await Promise.all(list.map(f => readAt(sha, f)));
  list.forEach((f, i) => files[f] = got[i]);
  return { sha, files };
}
async function listDir(sha, dir){
  try {
    const r = await gh(repoPath() + "/contents/" + encPath(dir.replace(/\/$/, "")) + "?ref=" + sha);
    return Array.isArray(r) ? r.map(x => x.path) : [];
  } catch(e){ if(e.status === 404) return []; throw e; }
}

function b64(buf){
  const bytes = new Uint8Array(buf);
  let s = "";
  for(let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

/* changes = [{ path, text } | { path, blob } | { path, del:true }] → 새 커밋.
   브랜치가 그 사이 움직였으면 false (다시 계산해야 한다) */
async function commit(parent, changes, message){
  const base = await gh(repoPath() + "/git/commits/" + parent);
  const tree = [];
  for(const ch of changes){
    if(ch.del){ tree.push({ path:ch.path, mode:"100644", type:"blob", sha:null }); continue; }
    if(ch.blob){
      const b = await gh(repoPath() + "/git/blobs", { method:"POST", body:{ content:b64(await ch.blob.arrayBuffer()), encoding:"base64" } });
      tree.push({ path:ch.path, mode:"100644", type:"blob", sha:b.sha });
    } else {
      tree.push({ path:ch.path, mode:"100644", type:"blob", content:ch.text });
    }
  }
  const t = await gh(repoPath() + "/git/trees", { method:"POST", body:{ base_tree:base.tree.sha, tree } });
  const c = await gh(repoPath() + "/git/commits", { method:"POST", body:{ message, tree:t.sha, parents:[parent] } });
  try {
    await gh(repoPath() + "/git/refs/heads/" + encodeURIComponent(cfg.branch), { method:"PATCH", body:{ sha:c.sha, force:false } });
    lastSha = c.sha;
    return true;
  } catch(e){
    if(e.status === 422 || e.status === 409) return false;
    throw e;
  }
}

const short = files => files.length <= 2 ? files.map(f => f.split("/").pop()).join(", ")
  : files[0].split("/").pop() + " 외 " + (files.length - 1) + "개";

/* 저장소 주소를 Pages 주소에서 짐작한다 : 아이디.github.io/저장소/ */
function guess(){
  const m = /^([^.]+)\.github\.io$/i.exec(location.hostname);
  if(m) return { owner:m[1], repo:(location.pathname.split("/")[1] || m[1] + ".github.io") };
  return null;
}

const GH = {
  supported: typeof fetch === "function",
  get name(){ return cfg ? cfg.owner + "/" + cfg.repo : ""; },
  saved(){ return loadCfg(); },
  guess,

  async connect(c){
    const next = {
      owner:String(c.owner || "").trim(), repo:String(c.repo || "").trim(),
      branch:String(c.branch || "main").trim() || "main", token:String(c.token || "").trim()
    };
    if(!next.owner || !next.repo || !next.token) throw new Error("저장소와 토큰을 모두 적어 달라");
    const prev = cfg;
    cfg = next;
    try {
      const sha = await headSha();
      await readAt(sha, C.F.html);
      const info = await gh(repoPath());
      if(info.permissions && !info.permissions.push) throw new Error("이 토큰으로는 저장소에 쓸 수 없다 (Contents: Read and write 필요)");
    } catch(e){ cfg = prev; throw e; }
    saveCfg(next);
  },
  forget(){ cfg = null; try { localStorage.removeItem(KEY); } catch(e){} },

  async loadAll(){
    const s = await snapshot();
    return Object.assign({ root:GH.name + " · " + cfg.branch }, C.with(s.files).loadAll());
  },

  async save(body){
    for(let tryNo = 0; tryNo < 3; tryNo++){
      const s = await snapshot();
      const r = C.with(s.files).planSave(body);
      if(!r.ok) throw Object.assign(new Error(r.errors.join("\n")), { list:r.errors });
      if(!r.files.length) return { ok:true, files:[] };
      const ok = await commit(s.sha, r.files.map(f => ({ path:f, text:r.out[f] })), "편집기: " + short(r.files));
      if(ok) return { ok:true, files:r.files };
    }
    throw new Error("다른 곳에서 계속 커밋이 들어와 저장하지 못했다. 잠시 뒤 다시 시도.");
  },

  async upload(part, id, ext, blob){
    if(!C.SAFE_ID.test(part || "") || !C.SAFE_ID.test(id || "")) throw new Error("단계/선택지 id 가 이상하다");
    ext = String(ext || "").toLowerCase();
    if(ext === "jpeg") ext = "jpg";
    if(!IMG_EXT.includes(ext)) throw new Error("받지 않는 형식 · " + ext);
    for(let tryNo = 0; tryNo < 3; tryNo++){
      const s = await snapshot();
      const core = C.with(s.files);
      const base = (core.loadAll().images.base || "assets/img/").replace(/\/?$/, "/");
      const dir = base + part + "/";
      const name = part + "/" + id + "." + ext;
      const changes = [];
      /* 같은 선택지의 예전 그림(확장자만 다른 것)은 지운다. 커밋 기록에 남는다 */
      (await listDir(s.sha, dir)).forEach(p => {
        const m = /([^/]+)\.([a-z0-9]+)$/i.exec(p);
        if(m && m[1] === id && IMG_EXT.includes(m[2].toLowerCase()) && p !== dir + id + "." + ext) changes.push({ path:p, del:true });
      });
      changes.push({ path:dir + id + "." + ext, blob });
      const r = core.planSave({ images:{ [id]:name } });
      if(!r.ok) throw new Error(r.errors.join(" / "));
      r.files.forEach(f => changes.push({ path:f, text:r.out[f] }));
      if(await commit(s.sha, changes, "편집기: 그림 " + name)) return { ok:true, path:name };
    }
    throw new Error("다른 곳에서 계속 커밋이 들어와 그림을 올리지 못했다.");
  },

  async imageURL(path){
    const sha = lastSha || await headSha();
    const b = await gh(repoPath() + "/contents/" + encPath(path) + "?ref=" + sha, { raw:true, blob:true });
    return URL.createObjectURL(b);
  }
};
window.GHBackend = GH;
})();
