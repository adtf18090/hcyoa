/* ============================================================
   편집기 — 폴더 읽기 · 쓰기 (서버 없음)
   ------------------------------------------------------------
   Chrome / Edge 의 폴더 접근 기능(File System Access API)으로
   사용자가 고른 hcyoa 폴더를 직접 읽고 쓴다.
   · 고른 폴더는 IndexedDB 에 기억해 두므로, 다음부터는 버튼 한 번
     (브라우저가 "편집 허용"을 다시 묻는다)이면 바로 들어간다
   · 저장 전 원본은 _backup/editor/<시각>/ 에 복사한다 (최근 40개만 유지)
   · 그림은 assets/img/<단계id>/<선택지id>.<확장자> 로 저장한다
   전역에는 FSBackend 하나만 남긴다.
   ============================================================ */
(function(){
"use strict";
const C = window.EditorCore;
const IMG_EXT = ["webp", "png", "jpg", "jpeg", "gif", "svg", "avif"];
let root = null;          /* FileSystemDirectoryHandle */

/* ---------- 고른 폴더 기억 (IndexedDB) ---------- */
function db(){
  return new Promise((ok, no) => {
    const r = indexedDB.open("cyoa-editor", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("kv");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
}
async function kv(key, val){
  const d = await db();
  return new Promise((ok, no) => {
    const tx = d.transaction("kv", val === undefined ? "readonly" : "readwrite");
    const st = tx.objectStore("kv");
    const r = val === undefined ? st.get(key) : st.put(val, key);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
}

/* ---------- 경로 다루기 ---------- */
const split = p => p.split("/").filter(Boolean);
async function dirOf(path, create){
  let d = root;
  for(const name of split(path)) d = await d.getDirectoryHandle(name, { create:!!create });
  return d;
}
async function fileHandle(path, create){
  const parts = split(path);
  const name = parts.pop();
  const d = await dirOf(parts.join("/"), create);
  return d.getFileHandle(name, { create:!!create });
}
async function exists(path){
  try { await fileHandle(path); return true; } catch(e){ return false; }
}
async function readText(path){ return (await (await fileHandle(path)).getFile()).text(); }
async function readBlob(path){ return (await fileHandle(path)).getFile(); }
async function write(path, data){
  const w = await (await fileHandle(path, true)).createWritable();
  await w.write(data);
  await w.close();
}
async function remove(path){
  const parts = split(path);
  const name = parts.pop();
  await (await dirOf(parts.join("/"))).removeEntry(name);
}

function stamp(){
  const d = new Date(), z = n => String(n).padStart(2, "0");
  return d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()) + "-" + z(d.getHours()) + z(d.getMinutes()) + z(d.getSeconds());
}
async function backup(files, tag){
  for(const f of files){
    if(!(await exists(f))) continue;
    const to = "_backup/editor/" + tag + "/" + f;
    if(await exists(to)) continue;
    await write(to, await readBlob(f));
  }
  /* 오래된 백업은 최근 40개만 남긴다 */
  try {
    const base = await dirOf("_backup/editor");
    const names = [];
    for await (const [name, h] of base.entries()) if(h.kind === "directory" && /^\d{8}-\d{6}/.test(name)) names.push(name);
    names.sort();
    for(const n of names.slice(0, Math.max(0, names.length - 40))) await base.removeEntry(n, { recursive:true });
  } catch(e){}
}

/* ---------- 묶음 읽기 ---------- */
async function snapshot(){
  const html = await readText(C.F.html);
  const files = { [C.F.html]:html };
  for(const f of C.neededFiles(html)) if(!(f in files)) files[f] = await readText(f);
  return files;
}

/* ---------- 바깥에 보이는 것 ---------- */
const FS = {
  supported: typeof window.showDirectoryPicker === "function",
  get name(){ return root ? root.name : ""; },

  /* 기억해 둔 폴더. 권한이 이미 있으면 "granted" */
  async remembered(){
    try {
      const h = await kv("root");
      if(!h) return null;
      return { handle:h, name:h.name, state:await h.queryPermission({ mode:"readwrite" }) };
    } catch(e){ return null; }
  },
  /* 반드시 버튼 클릭 안에서 부를 것 (브라우저 규칙) */
  async reopen(h){
    const st = await h.requestPermission({ mode:"readwrite" });
    if(st !== "granted") throw new Error("편집 허용을 받지 못했다");
    await FS.use(h);
  },
  async pick(){
    const h = await window.showDirectoryPicker({ id:"cyoa-root", mode:"readwrite" });
    await FS.use(h);
  },
  async use(h){
    const prev = root;
    root = h;
    try {
      await fileHandle(C.F.html);
      await dirOf("data/parts");
    } catch(e){
      root = prev;
      throw new Error("\"" + h.name + "\" 에는 " + C.F.html + " 와 data/parts 가 없다. hcyoa 프로젝트 폴더를 골라 달라.");
    }
    try { await kv("root", h); } catch(e){}
  },

  async loadAll(){
    const files = await snapshot();
    return Object.assign({ root:root.name }, C.with(files).loadAll());
  },

  async save(body){
    const files = await snapshot();
    const r = C.with(files).planSave(body);
    if(!r.ok) throw Object.assign(new Error(r.errors.join("\n")), { list:r.errors });
    if(r.files.length){
      await backup(r.files, stamp());
      for(const f of r.files) await write(f, r.out[f]);
    }
    return { ok:true, files:r.files };
  },

  async upload(part, id, ext, blob){
    if(!C.SAFE_ID.test(part || "") || !C.SAFE_ID.test(id || "")) throw new Error("단계/선택지 id 가 이상하다");
    ext = String(ext || "").toLowerCase();
    if(!IMG_EXT.includes(ext)) throw new Error("받지 않는 형식 · " + ext);
    if(ext === "jpeg") ext = "jpg";
    const files = await snapshot();
    const core = C.with(files);
    const base = core.loadAll().images.base || "assets/img/";
    const dir = base.replace(/\/?$/, "/") + part + "/";
    /* 같은 선택지의 예전 그림(확장자만 다른 것 포함)은 백업으로 옮긴다 */
    const tag = stamp();
    for(const x of IMG_EXT){
      const old = dir + id + "." + x;
      if(await exists(old)){
        await write("_backup/editor/" + tag + "/" + old, await readBlob(old));
        await remove(old);
      }
    }
    const name = part + "/" + id + "." + ext;
    await write(dir + id + "." + ext, blob);
    const r = core.planSave({ images:{ [id]:name } });
    if(!r.ok) throw new Error(r.errors.join(" / "));
    for(const f of r.files){ await backup([f], tag); await write(f, r.out[f]); }
    return { ok:true, path:name };
  },

  /* 그림 미리보기용 주소 (고른 폴더 안의 파일을 직접 읽는다) */
  async imageURL(path){
    return URL.createObjectURL(await readBlob(path));
  }
};
window.FSBackend = FS;
})();
