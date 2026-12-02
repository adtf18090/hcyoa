/* ============================================================
   그림 목록
   ------------------------------------------------------------
   카드 한 장 = 여기 한 줄. 값이 비어 있으면 그림 없이 "NO ART" 더미가
   대신 그려진다. 파일을 assets/img/ 에 넣고 파일명만 적으면 된다.

     "bg_passion": "bg/passion.webp"      →  assets/img/bg/passion.webp
     "bg_passion": "https://…/x.png"      →  그 주소 그대로
     "bg_passion": ""                     →  NO ART 더미 (기본)

   base 를 바꾸면 전부 한 번에 옮길 수 있다.
   placeholder 에 파일을 지정하면 빈 줄이 전부 그 그림으로 채워진다.
   비워 두면 지금처럼 번호가 찍힌 더미 아트가 나온다.

   ※ 빌드 이미지(PNG 내보내기)는 캔버스로 그리므로, 외부 주소의 그림은
      브라우저 보안 정책 때문에 빠질 수 있다. 되도록 파일로 받아 둘 것.
   ============================================================ */
const IMAGES = {
  base:"assets/img/",
  placeholder:"",          /* 예: "assets/img/_placeholder.svg" */

  map:{

    /* 0단계 · 추락 */
    "fall_q1":            "",  /* 「여기가 어디입니까」 */
    "fall_q2":            "",  /* 「나한테 무슨 일이 있었던 겁니까」 */
    "fall_q3":            "",  /* 「왜 그렇게 된 겁니까」 */
    "fall_q4":            "",  /* 「내 몸은 어디 갔습니까」 */
    "fall_q5":            "",  /* 「그럼 정상 절차를 밟으면 되지 않습니까」 */
    "fall_q6":            "",  /* 「예산이라는 게 뭡니까」 */
    "fall_q7":            "",  /* 「당신은 누굽니까」 */
    "fall_q8":            "",  /* 「거절하면 어떻게 됩니까」 */

    /* 1단계 · 생전배경 */
    "bg_passion":         "",  /* 격정 */
    "bg_long":            "",  /* 장수 */
    "bg_unlucky":         "",  /* 비운 */
    "bg_wander":          "",  /* 유랑 */
    "bg_plain":           "",  /* 무난 */
    "bg_devote":          "",  /* 헌신 */
    "bg_obsess":          "",  /* 집착 */
    "bg_diligent":        "",  /* 근면 */
    "bg_genius":          "",  /* 재사 */
    "bg_pleasure":        "",  /* 향락 */
    "bg_penal":           "",  /* 형벌 */
    "bg_early":           "",  /* 요절 */
    "bg_cheat":           "",  /* 치트 */
    "bg_reincarnation":   "",  /* 환생 */
    "bg_blank":           "",  /* 공백 */
    "bg_vanity":          "",  /* 허식 */

    /* 2단계 · 격 */
    "rank5":              "",  /* 5급 · 말단급 */
    "rank4":              "",  /* 4급 · 하위악마급 */
    "rank3":              "",  /* 3급 · 중위악마급 */
    "rank2":              "",  /* 2급 · 고위악마급 */
    "rank1":              "",  /* 1급 · 대악마급 */

    /* 3단계 · 외형 */
    "lk_horn":            "",  /* 각(角) */
    "lk_ear":             "",  /* 이(耳) */
    "lk_halo":            "",  /* 환(環) */
    "lk_mask":            "",  /* 면(面) */
    "lk_crown":           "",  /* 관(冠) */
    "lk_fang":            "",  /* 아(牙) */
    "lk_wing":            "",  /* 익(翼) */
    "lk_tail":            "",  /* 미(尾) */
    "lk_back":            "",  /* 배(背) */
    "lk_float":           "",  /* 부(浮) */
    "lk_claw":            "",  /* 조(爪) */
    "lk_hoof":            "",  /* 제(蹄) */
    "lk_rev":             "",  /* 역(逆) */
    "lk_limb":            "",  /* 지(肢) */
    "lk_pros":            "",  /* 의(義) */
    "lk_scale":           "",  /* 린(鱗) */
    "lk_fur":             "",  /* 모(毛) */
    "lk_mark":            "",  /* 문(紋) */
    "lk_clear":           "",  /* 투(透) */
    "lk_scar":            "",  /* 흔(痕) */
    "lk_eyes":            "",  /* 다(多) */
    "lk_pupil":           "",  /* 동(瞳) */
    "lk_odd":             "",  /* 색(色) */
    "lk_noeye":           "",  /* 무(無) */
    "lk_beast":           "",  /* 수(獸) */
    "lk_snake":           "",  /* 사(蛇) */
    "lk_fish":            "",  /* 어(魚) */
    "lk_bug":             "",  /* 충(蟲) */
    "lk_plant":           "",  /* 식(植) */
    "lk_shadow":          "",  /* 영(影) */
    "lk_sound":           "",  /* 음(音) */
    "lk_scent":           "",  /* 향(香) */
    "lk_temp":            "",  /* 온(溫) */
    "lk_trace":           "",  /* 적(跡) */
    "lk_image":           "",  /* 상(像) */

    /* 4단계 · 육신 */
    "bd_out":             "",  /* 출력 */
    "bd_spd":             "",  /* 속행 */
    "bd_sen":             "",  /* 경계 */
    "bd_reg":             "",  /* 재생 */
    "bd_cal":             "",  /* 연산 */
    "bd_kar":             "",  /* 감응 */

    /* 5단계 · 특이체질 */
    "tr_fly":             "",  /* 비행 */
    "tr_wall":            "",  /* 벽면보행 */
    "tr_water":           "",  /* 수중활동 */
    "tr_squeeze":         "",  /* 협착통과 */
    "tr_silent":          "",  /* 무음보행 */
    "tr_terrain":         "",  /* 지형무시 */
    "tr_leap":            "",  /* 단거리도약 */
    "tr_night":           "",  /* 야간시야 */
    "tr_wide":            "",  /* 광역시야 */
    "tr_heat":            "",  /* 열감지 */
    "tr_echo":            "",  /* 반향정위 */
    "tr_compass":         "",  /* 방위감각 */
    "tr_smell":           "",  /* 후각추적 */
    "tr_vib":             "",  /* 진동감지 */
    "tr_lie":             "",  /* 거짓포착 */
    "tr_nobreath":        "",  /* 호흡불요 */
    "tr_nofood":          "",  /* 식사불요 */
    "tr_nosleep":         "",  /* 수면불요 */
    "tr_hot":             "",  /* 열내성 */
    "tr_cold":            "",  /* 냉내성 */
    "tr_poison":          "",  /* 독내성 */
    "tr_press":           "",  /* 압력내성 */
    "tr_tireless":        "",  /* 불면불휴 */
    "tr_flex":            "",  /* 유연 */
    "tr_hard":            "",  /* 경질 */
    "tr_light":           "",  /* 경량 */
    "tr_grip":            "",  /* 악력강화 */
    "tr_size":            "",  /* 가변체구 */
    "tr_detach":          "",  /* 부위분리 */
    "tr_multi":           "",  /* 다중조작 */
    "tr_burn":            "",  /* 상시연소 */
    "tr_freeze":          "",  /* 상시빙결 */
    "tr_wet":             "",  /* 상시습윤 */
    "tr_fluid":           "",  /* 특이체액 */
    "tr_glow":            "",  /* 발광 */
    "tr_floatctl":        "",  /* 부유물 조작 */
    "tr_notrace":         "",  /* 무흔 */
    "tr_loud":            "",  /* 고성량 */
    "tr_still":           "",  /* 부동화 */
    "df_eye":             "",  /* 실명 */
    "df_ear":             "",  /* 실청 */
    "df_voice":           "",  /* 실성 */
    "df_frail":           "",  /* 취약 */
    "df_arm":             "",  /* 결손 · 팔 */
    "df_leg":             "",  /* 결손 · 다리 */

    /* 6단계 · 권능 */
    "pw_fire":            "",  /* 발화 */
    "pw_ice":             "",  /* 동결 */
    "pw_tide":            "",  /* 조류 */
    "pw_wind":            "",  /* 기류 */
    "pw_weight":          "",  /* 중량 */
    "pw_bolt":            "",  /* 뇌전 */
    "pw_rot":             "",  /* 부식 */
    "pw_stop":            "",  /* 정지 */
    "pw_mimic":           "",  /* 의태 */
    "pw_invis":           "",  /* 은형 */
    "pw_ghost":           "",  /* 영체화 */
    "pw_clone":           "",  /* 분신 */
    "pw_beast":           "",  /* 수화(獸化) */
    "pw_giant":           "",  /* 거대화 */
    "pw_shadow":          "",  /* 암영전이 */
    "pw_illusion":        "",  /* 환영 */
    "pw_charm":           "",  /* 매료 */
    "pw_fear":            "",  /* 외포 */
    "pw_hypno":           "",  /* 최면 */
    "pw_read":            "",  /* 독심 */
    "pw_memory":          "",  /* 기억간섭 */
    "pw_word":            "",  /* 언령 */
    "pw_oath":            "",  /* 서약 */
    "pw_sigil":           "",  /* 각인 */
    "pw_collect":         "",  /* 징수 */
    "pw_proxy":           "",  /* 대리 */
    "pw_break":           "",  /* 파기 */
    "pw_pledge":          "",  /* 담보 */
    "pw_bind":            "",  /* 연대 */
    "pw_scan":            "",  /* 판독 */
    "pw_refine":          "",  /* 정련 */
    "pw_burnk":           "",  /* 소각 */
    "pw_seal":            "",  /* 봉인 */
    "pw_cut":             "",  /* 절단 */
    "pw_press":           "",  /* 응축 */
    "pw_move":            "",  /* 전이 */
    "hd_revert":          "",  /* 환원 */
    "hd_link":            "",  /* 접속 */
    "hd_absorb":          "",  /* 귀속 */
    "hd_name":            "",  /* 명명 */
    "hd_absent":          "",  /* 부재 */

    /* 7단계 · 유물 */
    "rl_pen":             "",  /* 마르지 않는 펜 */
    "rl_suit":            "",  /* 맞춤 제복 */
    "rl_lamp":            "",  /* 구역등 */
    "rl_glove":           "",  /* 작업장갑 */
    "rl_boots":           "",  /* 방수화 */
    "rl_case":            "",  /* 보관함 */
    "rl_bell":            "",  /* 호출종 */
    "rl_clock":           "",  /* 정류장 시계 */
    "rl_coin":            "",  /* 잔돈 */
    "rl_luci_watch":      "",  /* 루시퍼의 회중시계 */
    "rl_beli_ribbon":     "",  /* 벨리알의 리본 */
    "rl_dant_mirror":     "",  /* 단탈리온의 손거울 */
    "rl_gre_cup":         "",  /* 그레모리의 찻잔 */
    "rl_sit_ear":         "",  /* 시트리의 귀걸이 */
    "rl_asm_cup":         "",  /* 아스모데우스의 술잔 */
    "rl_bee_mask":        "",  /* 베엘제붑의 마스크 */
    "rl_fen_fan":         "",  /* 페넥스의 깃털부채 */
    "rl_hag_bottle":      "",  /* 하겐티의 술병 */
    "rl_vep_scalpel":     "",  /* 베파르의 메스 */
    "rl_for_plate":       "",  /* 포르네우스의 명패 */
    "rl_lev_scale":       "",  /* 레비아탄의 비늘 */
    "rl_mam_weight":      "",  /* 마몬의 저울추 */
    "rl_baal_keys":       "",  /* 바알의 열쇠꾸러미 */
    "rl_bune_veil":       "",  /* 부네의 베일 */
    "rl_eli_spear":       "",  /* 엘리고스의 창 */
    "rl_mar_neck":        "",  /* 마르코시아스의 목걸이 */
    "rl_and_feather":     "",  /* 안드라스의 깃털 */
    "rl_bel_cushion":     "",  /* 벨페고르의 방석 */
    "rl_sto_orrery":      "",  /* 스톨라스의 성반 */
    "rl_pai_crown":       "",  /* 파이몬의 금관 */
    "rl_glove_one":       "",  /* 한쪽만 남은 장갑 */
    "rl_broken_watch":    "",  /* 고장난 시계 */
    "rl_karon_pass":      "",  /* 카론 정기권 */
    "rl_cage":            "",  /* 빈 새장 */
    "rl_key":             "",  /* 맞지 않는 열쇠 */
    "rl_feather":         "",  /* 새하얀 깃털 */
    "rl_holywater":       "",  /* 성수 한 병 */
    "rl_horn":            "",  /* 부러진 나팔 */
    "rl_thread":          "",  /* 실타래 */
    "rl_pome":            "",  /* 석류 */
    "rl_mirror":          "",  /* 거울 */
    "rl_apple":           "",  /* 황금사과 */
    "rl_ring":            "",  /* 저물기(儲物器) */
    "rl_sword":           "",  /* 비검 */
    "rl_pill":            "",  /* 대환단 */
    "rl_bead":            "",  /* 여우구슬 */

    /* 8단계 · 인연 */
    "bn_lucifer":         "",  /* 루시퍼 */
    "bn_belial":          "",  /* 벨리알 */
    "bn_dantalion":       "",  /* 단탈리온 */
    "bn_asmodeus":        "",  /* 아스모데우스 */
    "bn_gremory":         "",  /* 그레모리 */
    "bn_sitri":           "",  /* 시트리 */
    "bn_beelzebub":       "",  /* 베엘제붑 */
    "bn_phenex":          "",  /* 페넥스 */
    "bn_hagenti":         "",  /* 하겐티 */
    "bn_leviathan":       "",  /* 레비아탄 */
    "bn_vepar":           "",  /* 베파르 */
    "bn_forneus":         "",  /* 포르네우스 */
    "bn_mammon":          "",  /* 마몬 */
    "bn_baal":            "",  /* 바알 */
    "bn_bune":            "",  /* 부네 */
    "bn_eligos":          "",  /* 엘리고스 */
    "bn_marchosias":      "",  /* 마르코시아스 */
    "bn_andras":          "",  /* 안드라스 */
    "bn_belphegor":       "",  /* 벨페고르 */
    "bn_stolas":          "",  /* 스톨라스 */
    "bn_paimon":          "",  /* 파이몬 */
    "bn_titivillus":      "",  /* 티티빌루스 */
    "bn_minos":           "",  /* 미노스 */
    "bn_karon":           "",  /* K.A.R.O.N. */
    "bn_leviathan_true":  "",  /* 레비아탄 · 본체 */
    "bn_raguel":          "",  /* 라구엘 */
    "bn_cassiel":         "",  /* 카시엘 */

    /* 8.5단계 · 막간 */
    "il_666":             "",  /* 666 */
    "il_meal":            "",  /* 잘 먹겠습니다 */
    "il_cult":            "",  /* 수선자 */
    "il_angel":           "",  /* 천사가 아닙니다 */
    "il_master":          "",  /* 걸작 */
    "il_noble":           "",  /* 귀족님 */
    "il_isekai":          "",  /* 전생했더니 지옥이었던 건에 관하여 */
    "il_detective":       "",  /* 돋보기가 어디 갔더라 */
    "il_alive":           "",  /* ...살아 계신가요? */
    "il_hellfire":        "",  /* 지옥불 */
    "il_idol":            "",  /* 국민 아이돌 */
    "il_contract":        "",  /* 광기의 계약자 */

    /* 9단계 · 배속 */
    "zn_6":               "",  /* 6구역 · 분노 */
    "zn_1":               "",  /* 1구역 · 오만 */
    "zn_3":               "",  /* 3구역 · 색욕 */
    "zn_5":               "",  /* 5구역 · 폭식 */
    "zn_4":               "",  /* 4구역 · 질투 */
    "zn_2":               "",  /* 2구역 · 탐욕 */
    "zn_7":               "",  /* 7구역 · 나태 */
    "zn_none":            "",  /* 목적지 미설정 */

    /* 10단계 · 출항 */
    "dp_give":            "",  /* 건넨다 */
    "dp_keep":            "",  /* 건네지 않는다 */
  }
};
