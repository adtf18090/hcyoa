/* ============================================================
   빌드 이미지 (카드 일러스트 포함 풀버전)
   ============================================================ */
const SHEET_W = 1240;
const F_DISP = '"Black Han Sans","Noto Sans KR",sans-serif';
const F_BODY = '"Noto Sans KR",sans-serif';
const F_MONO = '"Space Mono",monospace';

function wrapLines(ctx, text, maxW, maxLines){
  if(!text) return [];
  const out = []; let line = "";
  for(const ch of String(text)){
    if(ch === "\n"){ out.push(line); line = ""; if(out.length >= maxLines) break; continue; }
    const t = line + ch;
    if(ctx.measureText(t).width > maxW && line){
      out.push(line); line = ch;
      if(out.length >= maxLines) break;
    } else line = t;
  }
  if(out.length < maxLines && line) out.push(line);
  return out;
}
function loadImg(src){
  return new Promise(res => {
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => res(im);
    im.onerror = () => {
      const j = new Image();
      j.onload = () => res(j); j.onerror = () => res(null); j.src = src;
    };
    im.src = src;
  });
}
function drawCover(ctx, img, x, y, w, h){
  const s = Math.max(w / img.width, h / img.height);
  const dw = img.width * s, dh = img.height * s;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  ctx.restore();
}
function paintDummyArt(ctx, x, y, w, h, no){
  const g = ctx.createLinearGradient(x, y, x + w * .4, y + h);
  g.addColorStop(0, "#26231F"); g.addColorStop(.58, "#131211"); g.addColorStop(1, "#210407");
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.globalAlpha = .075; ctx.strokeStyle = "#EDE8DC"; ctx.lineWidth = 11;
  for(let i = -h; i < w + h; i += 26){
    ctx.beginPath(); ctx.moveTo(x + i, y + h); ctx.lineTo(x + i + h * .5, y); ctx.stroke();
  }
  ctx.restore();
  ctx.font = `700 11px ${F_MONO}`; ctx.fillStyle = "rgba(237,232,220,.4)";
  ctx.fillText(UI.card.noArt, x + 14, y + 13);
  const t = String(no).padStart(2, "0");
  ctx.font = `56px ${F_DISP}`; ctx.lineWidth = 2; ctx.strokeStyle = "rgba(237,232,220,.45)";
  ctx.strokeText(t, x + (w - ctx.measureText(t).width) / 2, y + h / 2 - 30);
  ctx.fillStyle = "#E60012"; ctx.fillRect(x, y + h - 6, w * .46, 6);
}
/* 출력 규격 : 판형 수치만 여기 둔다.
   화면에 보이는 이름과 설명은 data/01-ui-text.js 의 UI.image.modes 에서 붙는다. */
const IMG_MODES = {
  light:    { key:"light",    cols:5, art:false, desc:false, ratio:0,   ts:18 },
  compact:  { key:"compact",  cols:4, art:true,  desc:false, ratio:.62, ts:19, flat:true },
  standard: { key:"standard", cols:4, art:true,  desc:false, ratio:.62, ts:19 },
  full:     { key:"full",     cols:2, art:true,  desc:true,  ratio:.5,  ts:26 }
};
Object.keys(IMG_MODES).forEach(k => Object.assign(IMG_MODES[k], (UI.image.modes || {})[k] || {}));

/* 규격 고르는 창은 위 목록에서 그대로 그린다 */
function renderImagePick(){
  $("#imgpickNote").textContent = UI.image.pickNote;
  $("#imgpickList").innerHTML = Object.keys(IMG_MODES).map(k => {
    const M = IMG_MODES[k];
    return `<button class="mitem" data-mode="${k}"><u>${esc(M.code || "")}</u>`
         + `<div><strong>${esc(M.label)}${M.rec ? ` <b class="rec">${esc(UI.image.rec)}</b>` : ""}</strong>`
         + `<em>${esc(M.note || "")}</em></div></button>`;
  }).join("");
}

function paintCard(ctx, c, x, y, w, img, no, badge, M, catText){
  const P0 = M.cols >= 4 ? 14 : 20, CUT = M.cols >= 4 ? 12 : 16;
  const artH = M.art ? Math.round(w * M.ratio) : 0;
  ctx.font = `${M.ts}px ${F_DISP}`;
  const tLines = wrapLines(ctx, c.title, w - P0 * 2, M.cols >= 4 ? 3 : 2);
  let dLines = [];
  if(M.desc){ ctx.font = `15px ${F_BODY}`; dLines = wrapLines(ctx, c.desc || "", w - P0 * 2, 4); }
  const lh = Math.round(M.ts * 1.24);
  const cat = catText != null ? catText : c.cat;
  const catRow = cat ? (M.cols >= 4 ? 17 : 20) : (badge && !artH ? 17 : 0);
  const h = artH + P0 + catRow + tLines.length * lh
          + (dLines.length ? 10 + dLines.length * 25 : 0) + P0;

  ctx.fillStyle = "#0A0A0A"; ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = "#EDE8DC"; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#0A0A0A";
  ctx.beginPath();
  ctx.moveTo(x + w - CUT, y + h); ctx.lineTo(x + w, y + h - CUT); ctx.lineTo(x + w, y + h);
  ctx.closePath(); ctx.fill();

  if(artH){
    if(img) drawCover(ctx, img, x, y, w, artH);
    else paintDummyArt(ctx, x, y, w, artH, no);
    ctx.fillStyle = "#0A0A0A"; ctx.fillRect(x, y + artH - 3, w, 3);
  }

  let cy = y + artH + P0;
  ctx.textBaseline = "top";
  if(catRow){
    ctx.font = `700 ${M.cols >= 4 ? 10 : 12}px ${F_MONO}`;
    ctx.fillStyle = "#E60012";
    if(cat) ctx.fillText(String(cat).toUpperCase(), x + P0, cy);
    if(badge && !artH){
      const bw = ctx.measureText(badge).width;
      ctx.fillText(badge, x + w - P0 - bw, cy);
    }
    cy += catRow;
  }
  ctx.font = `${M.ts}px ${F_DISP}`; ctx.fillStyle = "#0A0A0A";
  tLines.forEach(l => { ctx.fillText(l, x + P0, cy); cy += lh; });
  if(dLines.length){
    cy += 10; ctx.font = `15px ${F_BODY}`; ctx.fillStyle = "#3B3833";
    dLines.forEach(l => { ctx.fillText(l, x + P0, cy); cy += 25; });
  }
  if(badge && artH){
    ctx.font = `700 15px ${F_MONO}`;
    const bw = ctx.measureText(badge).width + 20;
    ctx.fillStyle = "#E60012"; ctx.fillRect(x + w - bw, y, bw, 30);
    ctx.fillStyle = "#fff"; ctx.fillText(badge, x + w - bw + 10, y + 7);
  }
  return h;
}
function paintSheet(ctx, groups, imgs, H, M){
  const PAD = 56, GAP = M.cols >= 4 ? 18 : 24;
  const CW = (SHEET_W - PAD * 2 - GAP * (M.cols - 1)) / M.cols;
  if(H){
    ctx.fillStyle = "#0A0A0A"; ctx.fillRect(0, 0, SHEET_W, H);
    const g = ctx.createRadialGradient(SHEET_W * .92, 0, 0, SHEET_W * .92, 0, SHEET_W * .95);
    g.addColorStop(0, "rgba(230,0,18,.42)"); g.addColorStop(1, "rgba(230,0,18,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, SHEET_W, Math.min(H, SHEET_W));
    ctx.save(); ctx.globalAlpha = .07; ctx.strokeStyle = "#EDE8DC"; ctx.lineWidth = 20;
    for(let x = -H; x < SHEET_W + H; x += 92){
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + H * .5, H); ctx.stroke();
    }
    ctx.restore();
  }
  ctx.textBaseline = "top";
  let y = PAD;
  ctx.font = `70px ${F_DISP}`;
  ctx.fillStyle = "#E60012"; ctx.fillText(META.title, PAD + 7, y + 7);
  ctx.fillStyle = "#EDE8DC"; ctx.fillText(META.title, PAD, y);
  y += 88;
  ctx.font = `15px ${F_MONO}`; ctx.fillStyle = "#7E7A72";
  ctx.fillText(META.sub, PAD, y); y += 32;

  let bx = PAD;
  ctx.font = `700 17px ${F_MONO}`;
  [[UI.sheet.budget, budget()], [UI.sheet.spent, spent()], [UI.sheet.left, left()],
   [UI.sheet.rank, rank() + UI.unit.rank], [UI.sheet.power, slotUsed() + "/" + slotMax()],
   [UI.sheet.bond, bondUsed() + "/" + bondMax()]].forEach(pair => {
    const t = pair[0] + " " + pair[1], w = ctx.measureText(t).width + 26;
    if(bx + w > SHEET_W - PAD){ bx = PAD; y += 50; }
    ctx.fillStyle = "#EDE8DC"; ctx.fillRect(bx, y, w, 40);
    ctx.fillStyle = "#0A0A0A"; ctx.fillText(t, bx + 13, y + 11);
    bx += w + 10;
  });
  y += 40 + 44;

  const badgeOf = (p, c) => {
    const n = cnt(c.id);
    if(p.id === "body") return n + UI.unit.grade;
    if(p.id === "bond") return BOND_TIER[n].label;
    return n > 1 ? "×" + n : null;
  };

  /* 컴프레스 : 단계 구분 없이 한 판에 이어 붙인다 */
  if(M.flat){
    const items = [];
    groups.forEach(g => g.list.forEach(c => items.push({ c:c, p:g.p })));
    ctx.fillStyle = "#E60012"; ctx.fillRect(PAD, y, SHEET_W - PAD * 2, 7);
    y += 7 + 24;
    const colY = []; for(let i = 0; i < M.cols; i++) colY.push(y);
    items.forEach(it => {
      let i = 0; for(let k = 1; k < M.cols; k++) if(colY[k] < colY[i]) i = k;
      const cx = PAD + i * (CW + GAP);
      const h = paintCard(ctx, it.c, cx, colY[i], CW, imgs[it.c.id],
                          it.p.choices.indexOf(it.c) + 1, badgeOf(it.p, it.c), M, it.p.title);
      colY[i] += h + GAP;
    });
    y = Math.max.apply(null, colY) + 30;
    ctx.font = `13px ${F_MONO}`; ctx.fillStyle = "#7E7A72";
    ctx.fillText(META.title + " · " + M.label + " · " + new Date().toLocaleString("ko-KR"), PAD, y);
    return y + 24 + PAD;
  }

  groups.forEach(g => {
    ctx.fillStyle = "#E60012"; ctx.fillRect(PAD, y, SHEET_W - PAD * 2, 7);
    y += 7 + 16;
    ctx.font = `12px ${F_MONO}`; ctx.fillStyle = "#7E7A72";
    ctx.fillText(String(g.p.code).toUpperCase(), PAD, y); y += 20;
    ctx.font = `38px ${F_DISP}`; ctx.fillStyle = "#EDE8DC";
    ctx.fillText(g.p.title, PAD, y); y += 54;

    const colY = []; for(let i = 0; i < M.cols; i++) colY.push(y);
    g.list.forEach(c => {
      let i = 0; for(let k = 1; k < M.cols; k++) if(colY[k] < colY[i]) i = k;
      const cx = PAD + i * (CW + GAP);
      const h = paintCard(ctx, c, cx, colY[i], CW, imgs[c.id],
                          g.p.choices.indexOf(c) + 1, badgeOf(g.p, c), M);
      colY[i] += h + GAP;
    });
    y = Math.max.apply(null, colY) + 26;
  });

  ctx.font = `13px ${F_MONO}`; ctx.fillStyle = "#7E7A72";
  ctx.fillText(META.title + " · " + M.label + " · " + new Date().toLocaleString("ko-KR"), PAD, y);
  return y + 24 + PAD;
}
async function exportImage(modeKey){
  const M = IMG_MODES[modeKey] || IMG_MODES.full;
  const groups = [];
  PARTS.forEach(p => {
    if(p.noExport) return;
    if(p.judge){
      const un = unlockedInterludes();
      if(un.length) groups.push({ p, list:un });
      return;
    }
    if(p.mode === "read") return;
    if(p.mode === "scene" && !p.select) return;
    let list = p.choices.filter(c => cnt(c.id));
    if(p.id === "rank" && list.length) list = [list.reduce((a, b) => a.rank <= b.rank ? a : b)];
    if(list.length) groups.push({ p, list });
  });
  if(!groups.length){ toast(UI.image.nothing); return; }
  toast(UI.image.making(M.label), true);
  try{ await document.fonts.ready; }catch(e){}

  const imgs = {};
  if(M.art){
    await Promise.all(groups.reduce((a, g) => a.concat(g.list), []).filter(c => imgOf(c))
      .map(c => loadImg(imgOf(c)).then(im => { if(im) imgs[c.id] = im; })));
  }

  /* 캔버스 한 변이 너무 길면 브라우저가 통째로 비워버린다.
     계산한 높이에 맞춰 배율을 낮춰서 그 한계 안으로 넣는다. */
  const MAXPX = 16000;   /* 캔버스 한 변의 안전 한계 */
  const MAXW  = 1600;    /* 가로 출력 상한 */
  let shrunk = false;
  const make = use => {
    const probe = document.createElement("canvas").getContext("2d");
    const H = Math.ceil(paintSheet(probe, groups, use ? imgs : {}, 0, M));
    let dpr = Math.min(2, window.devicePixelRatio || 1) || 1;
    dpr = Math.min(dpr, MAXW / SHEET_W, MAXPX / H, MAXPX / SHEET_W);
    if(!(dpr > 0)) dpr = 1;
    if(dpr < 1) shrunk = true;
    const cv = document.createElement("canvas");
    cv.width = Math.max(1, Math.round(SHEET_W * dpr));
    cv.height = Math.max(1, Math.round(H * dpr));
    const ctx = cv.getContext("2d");
    ctx.scale(dpr, dpr);
    paintSheet(ctx, groups, use ? imgs : {}, H, M);
    return cv;
  };
  const done = (blob, cv) => {
    if(!blob){ toast(UI.image.failData); return; }
    showImage(blob, groups.reduce((s, g2) => s + g2.list.length, 0), M, cv, shrunk);
  };
  try{
    let cv;
    try{
      cv = make(true);
      cv.toBlob(b => done(b, cv), "image/png");
    }catch(err){
      toast(UI.image.failCors, true);
      cv = make(false);
      cv.toBlob(b => done(b, cv), "image/png");
    }
  }catch(err){
    toast(UI.image.fail(err && err.message ? err.message : UI.image.failUnknown));
  }
}

/* 미리보기 → 저장 / 닫기 */
let imgBlob = null;
function showImage(blob, count, M, cv, shrunk){
  imgBlob = blob;
  /* blob: URL 을 <img> 로 거는 방식은 일부 뷰어의 보안 정책에서 막힌다.
     그려낸 캔버스를 그대로 붙여 넣으면 그런 제약을 타지 않는다. */
  const box = $("#imgvBox");
  box.innerHTML = "";
  cv.style.width = "100%";
  cv.style.height = "auto";
  cv.style.display = "block";
  box.appendChild(cv);
  const size = blob.size > 1048576 ? (blob.size / 1048576).toFixed(1) + " MB"
                                    : Math.round(blob.size / 1024) + " KB";
  $("#imgvNote").textContent = UI.image.meta(M.label, count, cv.width, cv.height, size)
                             + (shrunk ? UI.image.shrunk : "");
  $("#imgv").dataset.open = 1;
  toast(UI.image.ready(M.label));
}
function closeImage(){
  $("#imgv").dataset.open = 0;
  $("#imgvBox").innerHTML = "";
  imgBlob = null;
}
$("#imgvSave").addEventListener("click", () => {
  if(!imgBlob) return;
  download(fileBase() + ".png", imgBlob); toast(UI.image.saved);
});
$("#imgvClose").addEventListener("click", closeImage);
$("#imgpick").addEventListener("click", e => {
  if(e.target.id === "imgpick" || e.target.closest("[data-x]")){ $("#imgpick").dataset.open = 0; return; }
  const b = e.target.closest("[data-mode]"); if(!b) return;
  $("#imgpick").dataset.open = 0;
  exportImage(b.dataset.mode);
});
$("#imgv").addEventListener("click", e => { if(e.target.id === "imgv") closeImage(); });
