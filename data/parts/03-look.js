/* ============================================================
   3단계 · 외형 (전면 무료)
   ============================================================ */
definePart({
  id:"look", code:"3단계", title:"외형", mode:"multi", min:0, max:null, free:true,
  speaker:"아자젤",
  desc:"전면 무료. 아무것도 고르지 않으면 인간형 골격에 특이사항 없음. 뿔도 꼬리도 없는 평범한 사람 모습이다.",
  note:"여기서 정하는 것은 어떻게 생겼는지다. 무엇을 할 수 있는지는 다음 단계에서 정한다. 날개를 달았다고 날 수 있는 것은 아니고, 날개가 없어도 날 수 있다.",
  choices:[
    { id:"lk_horn", title:"각(角)", cat:"두부", desc:"뿔. 개수·형태·방향 자유. 부러진 채로 두어도 되고, 한쪽만 있어도 된다." },
    { id:"lk_ear",  title:"이(耳)", cat:"두부", desc:"짐승 귀, 긴 귀, 지느러미형 귀, 귀가 없는 형태." },
    { id:"lk_halo", title:"환(環)", cat:"두부", desc:"머리 위에 뜬 고리. 천사의 것과 형태가 같다.",
      flavor:"지옥에서 이걸 달고 다니는 건 취향이거나 도발이거나 둘 중 하나다." },
    { id:"lk_mask", title:"면(面)", cat:"두부", desc:"얼굴 일부 또는 전부를 가면·붕대·베일로 가림. 벗을 수 있는지는 자유." },
    { id:"lk_crown",title:"관(冠)", cat:"두부", desc:"뿔이나 머리에 자라난 결정·산호·가지 형태." },
    { id:"lk_fang", title:"아(牙)", cat:"두부", desc:"입 밖으로 자란 엄니. 송곳니든 어금니든, 개수와 길이는 자유. 다물어지지 않아도 된다." },

    { id:"lk_wing", title:"익(翼)", cat:"배면", desc:"날개. 박쥐형·조류형·곤충형·기하학형. 개수 자유. 날 수는 없다." },
    { id:"lk_tail", title:"미(尾)", cat:"배면", desc:"꼬리. 개수 자유. 촉수형·창끝형·짐승형·물고기형." },
    { id:"lk_back", title:"배(背)", cat:"배면", desc:"등에 난 갈기, 가시열, 지느러미, 등딱지." },
    { id:"lk_float",title:"부(浮)", cat:"배면", desc:"몸 주변에 떠 있는 것. 조각, 사슬, 빛 알갱이, 종이.",
      tags:["부유물 조작 해금"],
      flavor:"몸에서 떨어져 있지만 따라다닌다. 따라다니기만 하고, 뜻대로 움직이려면 특이체질 부유물 조작을 사야 한다." },

    { id:"lk_claw", title:"조(爪)", cat:"사지", desc:"손발톱이 길고 단단함. 짐승형 손발." },
    { id:"lk_hoof", title:"제(蹄)", cat:"사지", desc:"발굽. 손발 끝이 굳은 뿔질로 덮여 있다." },
    { id:"lk_rev",  title:"역(逆)", cat:"사지", desc:"다리 관절이 짐승처럼 뒤로 굽는다. 발굽이 없어도 되고, 팔 쪽만 그래도 된다." },
    { id:"lk_limb", title:"지(肢)", cat:"사지", desc:"팔이나 다리가 넷 이상. 여분의 팔은 짧거나 얇아도 된다." },
    { id:"lk_pros", title:"의(義)", cat:"사지", desc:"신체 일부가 금속·목재·결정 등 다른 재질. 이음매가 보임." },

    { id:"lk_scale",title:"린(鱗)", cat:"표면", desc:"비늘. 부분적이어도 전신이어도 됨." },
    { id:"lk_fur",  title:"모(毛)", cat:"표면", desc:"털. 부분적이어도 전신이어도 됨." },
    { id:"lk_mark", title:"문(紋)", cat:"표면", desc:"피부에 각인·문신·회로·균열 무늬." },
    { id:"lk_clear",title:"투(透)", cat:"표면", desc:"피부나 몸 일부가 반투명하거나 유리질." },
    { id:"lk_scar", title:"흔(痕)", cat:"표면", desc:"오래된 흉터, 봉합선, 화상, 결손부." },

    { id:"lk_eyes", title:"다(多)", cat:"안구", desc:"눈이 셋 이상. 위치 자유(이마·손바닥·목덜미)." },
    { id:"lk_pupil",title:"동(瞳)", cat:"안구", desc:"동공이 세로·가로·십자·다중·없음." },
    { id:"lk_odd",  title:"색(色)", cat:"안구", desc:"좌우 색이 다름." },
    { id:"lk_noeye",title:"무(無)", cat:"안구", desc:"눈이 없거나 항상 가려져 있음. 그래도 보인다." },

    { id:"lk_beast",title:"수(獸)", cat:"골격", desc:"수인 골격. 얼굴·손발·체모가 짐승 쪽. 정도는 자유.",
      no:["lk_snake","lk_fish","lk_bug","lk_plant"] },
    { id:"lk_snake",title:"사(蛇)", cat:"골격", desc:"하반신이 뱀. 라미아형.",
      no:["lk_beast","lk_fish","lk_bug","lk_plant"] },
    { id:"lk_fish", title:"어(魚)", cat:"골격", desc:"몸의 일부가 물고기·해양생물. 인어, 혹은 어인형.",
      no:["lk_beast","lk_snake","lk_bug","lk_plant"] },
    { id:"lk_bug",  title:"충(蟲)", cat:"골격", desc:"하반신 또는 부분이 절지류. 외골격.",
      no:["lk_beast","lk_snake","lk_fish","lk_plant"] },
    { id:"lk_plant",title:"식(植)", cat:"골격", desc:"몸 일부가 식물·산호 등. 뿌리나 가지가 뻗음.",
      no:["lk_beast","lk_snake","lk_fish","lk_bug"] },

    { id:"lk_shadow",title:"영(影)", cat:"부수현상", desc:"그림자가 형태와 다르거나, 없거나, 너무 진하다." },
    { id:"lk_sound", title:"음(音)", cat:"부수현상", desc:"움직일 때 소리가 남. 사슬, 종, 물소리, 날갯짓." },
    { id:"lk_scent", title:"향(香)", cat:"부수현상", desc:"특정한 냄새가 남. 재, 꽃, 쇠, 비." },
    { id:"lk_temp",  title:"온(溫)", cat:"부수현상", desc:"체온이 극단적. 닿으면 뜨겁거나 차갑다." },
    { id:"lk_trace", title:"적(跡)", cat:"부수현상", desc:"지나간 자리에 흔적이 남음. 서리, 재, 물기, 꽃." },
    { id:"lk_image", title:"상(像)", cat:"부수현상", desc:"거울이나 물에 비친 모습이 실물과 다르다." }
  ]
});
