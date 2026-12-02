/* ============================================================
   조건 판정 — 막간 12종 · 히든 인연 6종
   engine 의 헬퍼(has/lv/rank/left/bg/coin/relicsIn/powersIn)를 쓴다.
   ============================================================ */
const CONDITIONS = {
  /* 히든 인연 */
  bn_titivillus: () => STD_RELICS.every(has),
  bn_minos: () => has("rl_luci_watch") && has("rl_mam_weight") && has("rl_sto_orrery")
                && has("rl_eli_spear"),
  bn_karon: () => has("rl_karon_pass") && has("rl_clock") && coin() === 13,
  bn_leviathan_true: () => has("rl_lev_scale") && has("pw_tide") && has("tr_water")
                && has("tr_nobreath") && has("tr_cold"),
  bn_raguel: () => has("rl_feather") && has("rl_holywater") && has("lk_halo") && rank() <= 2,
  bn_cassiel: () => has("rl_cage") && has("rl_key") && has("tr_notrace"),

  /* 막간 */
  il_666: () => left() === 666,
  il_meal: () => ["rl_apple","rl_pome","rl_pill","rl_hag_bottle","rl_asm_cup", "rl_gre_cup","rl_holywater"].every(has),
  il_cult: () => ["rl_ring","rl_sword","rl_bead","rl_sit_ear","rl_mar_neck","rl_for_plate"].every(has)
                && has("tr_fly") && !has("lk_wing"),
  il_angel: () => has("bg_devote") && has("lk_halo") && has("lk_wing") && has("rl_feather")
                && has("rl_holywater") && has("rl_horn") && !has("pw_charm") && defects() === 0,
  il_master: () => rank() === 2 && BODY_KEYS.every(k => lv(k) === 4) && defects() === 0
                && has("rl_pen") && has("rl_suit"),
  il_noble: () => has("bg_vanity") && rank() === 1 && BODY_KEYS.every(k => lv(k) === 3)
                && has("hd_absorb") && !STD_RELICS.some(has) && !has("rl_coin"),
  il_isekai: () => has("bg_early") && has("hd_link") && tier("bn_karon") === 3 && defects() === 1,
  il_detective: () => lv("bd_cal") === 4 && has("tr_wide") && has("tr_lie")
                && has("rl_dant_mirror") && has("rl_beli_ribbon") && has("rl_pen"),
  il_alive: () => has("df_eye") && has("df_ear") && has("df_voice") && lv("bd_kar") === 4
                && has("lk_shadow") && has("tr_notrace") && has("tr_fly")
                && has("pw_invis") && has("tr_still"),
  il_hellfire: () => has("bg_passion") && has("tr_burn") && has("tr_hot") && has("pw_fire")
                && has("rl_fen_fan") && has("rl_eli_spear") && has("lk_temp"),
  il_idol: () => has("bg_wander") && has("tr_glow") && has("tr_loud") && has("pw_charm")
                && has("rl_pai_crown") && has("lk_sound"),
  il_contract: () => has("bg_obsess") && rank() === 1
                && powersIn("계약") === 6 && powerCount() === 6 && has("rl_mam_weight")
};
