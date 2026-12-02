/* ============================================================
   화면 문구
   ------------------------------------------------------------
   프레임워크가 찍는 말은 전부 여기 있다. 작품 서술(선택지 설명·플레이버·
   대사)은 data/parts/*.js 와 data/3*.js 쪽이고, 여기는 "버튼에 뭐라고
   써 있는가" 만 담당한다.

   · 값은 전부 그냥 글자다. 태그(<b> 같은 것)를 넣지 말 것 — 마크업은
     프레임워크가 붙인다. 넣으면 그대로 글자로 보인다.
   · 함수로 된 항목은 숫자·이름을 받아 문장을 만든다. 인자 순서만
     지키면 문장은 마음대로 바꿔도 된다.
   · 인연 등급 이름(면식/인연/연줄)은 여기 없다. data/00-meta.js 의
     BOND_TIER 한 곳에서만 정하고 전부 거기서 끌어다 쓴다.
   ============================================================ */

const UI = {

  /* 공통 단위 */
  unit:{ grade:"강", rank:"급", slot:"칸", coin:"닢", item:"항목", card:"장", voucher:"권" },

  /* 화면 껍데기의 고정 문구.
     hcyoa.html 의 data-ui="chrome.xxx" 자리에 그대로 들어간다. */
  chrome:{
    menuBtn:"MENU",
    search:"SEARCH", searchPh:"이름·설명·태그 검색", onlySel:"선택한 것만",
    prev:"◀ 이전", menuFoot:"≡ 메뉴", summary:"결과", next:"다음 ▶",
    coverStart:"입장", coverLoad:"이어하기", coverCode:"빌드 코드"
  },

  /* ----------------------------------------------------------
     메뉴 서랍
     act 는 js/90-cover.js 의 MENU 에 있는 이름이어야 한다.
     여기서 줄을 지우면 그 메뉴가 사라지고, 순서를 바꾸면 그대로 바뀐다.
     ---------------------------------------------------------- */
  menu:{
    aria:"메뉴", label:"MENU", title:"신청서 관리", close:"닫기 ✕",
    groups:[
      { head:"FILE", items:[
        { act:"save",    code:"SAVE", title:"저장 (파일)",       note:".cyoa.json 내려받기" },
        { act:"load",    code:"LOAD", title:"불러오기 (파일)",   note:"저장한 .json 열기" }
      ]},
      { head:"BUILD CODE", items:[
        { act:"codeout", code:"EXP",  title:"빌드 코드 내보내기", note:"한 줄 문자열 · 세이브" },
        { act:"codein",  code:"IMP",  title:"빌드 코드 불러오기", note:"코드 붙여넣기 · 로드" }
      ]},
      { head:"EXPORT", items:[
        { act:"text",    code:"TXT",  title:"빌드 텍스트",       note:"선택지 이름만 정리" },
        { act:"image",   code:"IMG",  title:"빌드 이미지 저장",   note:"일러스트 포함 풀버전 PNG" },
        { act:"sheet",   code:"RES",  title:"결과 시트 열기",     note:"자원 · 선택 전체 보기" },
        { act:"cover",   code:"TOP",  title:"타이틀 화면",       note:"선택은 그대로 둔 채 표지로" }
      ]},
      { head:"DANGER", items:[
        { act:"reset",   code:"RST",  title:"초기화",            note:"선택 전부 삭제 · 되돌릴 수 없음", danger:true }
      ]}
    ]
  },

  /* 상단 게이지 */
  gauge:{ karma:"업 · KARMA", power:"권능", bond:"인연", noBudget:"—" },

  /* 단계 이동 레일 · stripCode 는 단계 번호에서 떼어낼 꼬리말 ("0단계" → "0") */
  rail:{ locked:"잠김", lockedMark:"?", stripCode:"단계" },

  /* 단계 헤더의 규칙 칩 */
  head:{
    single:"1개 선택", level:"단계 선택", count:"수량 선택", multi:"복수 선택",
    free:"무료",
    min:"이상", max:"최대",
    bodyCap:"한계", slot:"슬롯", bondSlot:"칸", voucher:"무료권", rankNow:"현재"
  },

  /* 분류 필터 */
  cats:{ all:"전체" },

  /* 카드에 붙는 가격 칩 */
  price:{ budget:"예산", free:"무료", cum:"누적", listPrice:"정가", next:"다음" },

  /* 카드 */
  card:{
    noArt:"NO ART",
    todo:"TODO",                 /* 아직 안 채운 칸이 있는 카드에 붙는 표 */
    pick:"선택", picked:"선택됨", cantPick:"선택 불가",
    unlocked:"해금됨", locked:"잠김",
    detail:"상세",
    minus:"감소", plus:"증가",
    empty:"조건에 맞는 선택지가 없습니다. 검색어나 분류를 바꿔보세요.",
    veilTitle:"？？？",
    veilInter:"조건을 만족하면 열린다.",
    veilBond:"명단에는 올라 있다. 그 이상은 적혀 있지 않다.",
    noRoom:"남은 칸이 없다"
  },

  /* 못 고르는 이유 */
  lock:{
    conflict:      list  => "충돌 : " + list,
    req:           list  => "요구 : " + list,
    reqRank:       r     => "격 " + r + "급 이상",
    reqBody:       (t,n) => t + " " + n + "강",
    hiddenPower:   "1급 전용 · 히든 권능",
    openRankFirst: r     => r + "급을 먼저 연다",
    closeRankFirst:r     => r + "급을 먼저 내린다",
    bondNotYet:    "아직 닿지 않았다",
    bodyCap:       (r,cap) => "격 " + r + "급의 육신 한계는 " + cap + "강",
    onlyOneHidden: "히든 권능은 하나만",
    slotShort:     m => "권능 슬롯 부족 · " + m + "칸",
    bondShort:     m => "인연 슬롯 부족 · " + m + "칸",
    karmaShort:    over => "업 부족 · " + over + " 초과",
    partMax:       m => "이 단계는 최대 " + m + "개",

    /* 드롭다운 안에 들어가는 짧은 사유 */
    shortRoom:"칸 부족", shortKarma:"업 부족", shortCap:"한계 초과", shortNo:"불가"
  },

  /* 조건이 깨져 자동으로 풀릴 때 */
  auto:{
    bodyAdjust:(t,cap) => t + " · 격 한계에 맞춰 " + cap + "강으로 조정",
    dropCond:  t => t + " 해제됨 · 조건 불충족",
    dropSlot:  t => t + " 해제됨 · 슬롯 초과",
    dropKarma: t => t + " 해제됨 · 업 초과"
  },

  /* 단계/등급 드롭다운 */
  level:{ none:"—", freeMark:"무료", cum:"누적", nextStep:"다음 단계", cost:"소모" },

  /* 컷씬 */
  scene:{ pick:"선택", picked:"선택됨" },

  /* 출항 */
  depart:{
    noBalance:"회수할 잔액이 없다. 절차는 여기서 끝난다.",
    undo:"접으면 다시 고를 수 있다.",
    exitMark:"퇴장", finaleMark:"마무리",
    fin:"FIN.", finNote:"특례 입사 건 · 종결"
  },

  /* 결손 인터럽트 */
  interrupt:{ defect:"결손", answer:"답한다" },

  /* 하단바 */
  foot:{
    unlocked:"해금",
    interHas:"조건을 만족한 항목이 있습니다",
    interNone:"해금된 항목이 없으면 건너뜁니다",
    scenePicked:"선택 완료", sceneNone:"미선택", sceneRead:"열람",
    last:"마지막 단계입니다", pickOne:"하나를 고르면 됩니다", readOn:"읽고 넘어갑니다",
    picked:"선택", needMore:n => n + "개 더 필요", ok:"조건 충족",
    infinite:"∞"
  },

  /* 단계 이동 */
  nav:{
    notOpen:"아직 열리지 않은 단계입니다",
    needMin:(title, min) => title + " · " + min + "개 이상 선택해야 합니다",
    resume:title => "이어서 진행합니다 · " + title
  },

  /* 상세 창 */
  detail:{
    flavorLabel:"FLAVOR", sceneLabel:"SCENE",
    veiled:"아직 열리지 않았다.",
    noFlavor:"플레이버 텍스트가 아직 작성되지 않았습니다.",
    no:"NO.",

    unlockCond:"해금 조건", req:"요구", conflict:"충돌", locks:"잠금",
    multi:"다중", multiFree:"개수 제한 없음", multiMax:n => "최대 " + n + "개",

    perk:"특전", perkNone:"없음",
    relic:"무료 유물", relicStd:"무료 유물(기성품)",
    rankStart:r => r + "급 시작", rankHalf:"격 비용 반값",
    bodyCapPerk:n => "육신 상한 " + n + "강",
    bond:"인연", bondBase:n => "기본 " + n + "칸",
    bondVoucher:t => " + 무료권 " + t + " (해당 등급에만 사용)",

    stepCost:"이 단계", cost:n => n + " 소모", free:"무료",
    cum:"누적", listPrice:n => " · 정가 " + n + " (생전배경 보정)",
    bodyLimit:"육신 한계", powerSlot:"권능 슬롯",
    nextStep:"다음 단계", note:"비고",

    relayWho:"아스타로트",       /* 인연 전언을 대신 전해 주는 사람 */
    itemMark:"물건", sayMark:"전언", contact:"연락 수단",

    release:"해제", pick:"선택", cantPick:"선택 불가", close:"닫기"
  },

  /* 브라우저 탭 제목 : META.title 뒤에 붙는다 */
  docTitleSuffix:" · CYOA",

  /* 결과 시트 */
  summary:{
    title:"BUILD SHEET", close:"닫기",
    times:"×",                 /* 유물을 여러 개 샀을 때 "이름 ×3" */
    groupMark:"■ ",            /* 빌드 텍스트에서 단계 앞에 붙는 표 */
    inter:"막간",
    budget:"예산", spent:"소모", left:"잔여 업",
    rank:"격", power:"권능", bond:"인연",
    freeVoucher:"무료권",
    empty:"아직 선택한 것이 없습니다."
  },

  /* 저장 · 불러오기 · 코드 */
  io:{
    codeTitle:"BUILD CODE", codeLabel:"CODE",
    codeOutNote:"이 코드 한 줄이 세이브입니다. 자유기재까지 함께 들어갑니다.",
    codeInTitle:"CODE LOAD",
    codeInNote:"내보낸 빌드 코드를 붙여넣으세요. 현재 선택은 전부 대체됩니다.",
    textTitle:"BUILD TEXT", textLabel:"TEXT",
    textNote:"선택지 이름만 정리한 텍스트입니다. 출항 단계는 익스포트에서 제외됩니다.",
    copy:"복사", apply:"적용", saveTxt:".txt 저장", close:"닫기",
    codeName:"빌드 코드",

    askTitle:"확인", cancel:"취소", confirm:"실행",

    resetTitle:"전체 초기화",
    resetBody:n => "선택한 " + n + "항목과 진행 단계가 모두 사라집니다. 되돌릴 수 없으니 백업을 권합니다.",
    resetYes:"초기화",

    /* 빌드 텍스트 머리말 */
    textStat:(bud, sp, lf, r, name) =>
      `예산 ${bud}   소모 ${sp}   잔여 ${lf}   격 ${r}급 ${name}`,
    textSlot:(su, sm, bu, bm) => `권능 ${su}/${sm}   인연 ${bu}/${bm}`
  },

  /* 빌드 이미지 위쪽 수치 띠 */
  sheet:{
    budget:"예산", spent:"소모", left:"잔여",
    rank:"격", power:"권능", bond:"인연"
  },

  /* 빌드 이미지 */
  image:{
    title:"BUILD IMAGE", save:"저장", close:"닫기",
    pickNote:"어떤 규격으로 뽑을지 고릅니다. 선택이 많을수록 풀은 세로로 길어집니다.",
    rec:"권장",
    making:label => label + " 이미지 만드는 중...",
    ready:label => label + " 이미지 준비됨",
    nothing:"선택한 항목이 없습니다",
    failData:"이미지 생성 실패 · 데이터를 만들지 못했습니다",
    failCors:"외부 이미지 보안 제한 · 일러스트 없이 다시 그립니다",
    fail:msg => "이미지 생성 실패 · " + msg,
    failUnknown:"알 수 없는 오류",
    saved:"이미지 저장됨",
    shrunk:" · 세로가 너무 길어 축소했습니다. 스탠다드나 라이트가 더 선명합니다.",
    meta:(label, count, w, h, size) =>
      label + " · 카드 " + count + "장 · " + w + "×" + h + " · " + size,

    /* 규격 이름과 설명. cols/art/desc 같은 판형 수치는 js/85-image.js 에 있다 */
    modes:{
      light:   { code:"LT", label:"라이트",   note:"이름만 · 가로 5장 · 가장 가볍다" },
      compact: { code:"CP", label:"컴프레스", note:"일러스트와 이름 · 단계 구분 없음 · 가로 4장", rec:true },
      standard:{ code:"ST", label:"스탠다드", note:"일러스트와 이름 · 단계별로 끊음 · 가로 4장" },
      full:    { code:"FL", label:"풀",       note:"설명까지 전부 · 가로 2장" }
    }
  },

  /* 토스트 */
  msg:{
    copied:"복사됨",
    copyFail:"복사 실패 · 직접 선택해 주세요",
    noBuild:"빌드 데이터를 찾을 수 없습니다",
    loaded:(label, n, unknown) =>
      label + " 불러옴 · " + n + "항목" + (unknown ? " (미확인 " + unknown + " 제외)" : ""),
    saved:n => "저장됨 · " + n + "항목",
    badJson:"JSON 형식이 아닙니다",
    readFail:"파일을 읽지 못했습니다",
    badCode:"코드 형식이 올바르지 않습니다",
    textSaved:"텍스트 저장됨",
    reset:"초기화됨"
  }
};
