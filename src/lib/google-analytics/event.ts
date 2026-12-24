// ------- GA 이벤트 목록 ------
// 공유 → 초대 유입 → 테스트 → 케미 → 결제 흐름을 보는 데 필요한 것만 둔다.
//
// - GA 기본 화면에는 action 만 보이므로, 따로 보고 싶은 행동은 action 이름을 나눈다.
// - 같은 행동의 위치나 종류는 label 로 나눈다. GA4 에서는 event_label 을
//   맞춤 측정기준으로 등록해야 보인다.
// - 문항은 question_view / question_complete와 고정 question_id로 비교한다.
// - 결제 완료는 GA4 기본 이벤트라 trackPurchase 로 보낸다.
export const GA_EVENTS = {
  REPORT_SHARE: {
    OPEN: { action: "report_share_open", category: "report_share" },
    UPDATE: { action: "report_share_update", category: "report_share" },
    CREATE: { action: "report_share_create", category: "report_share" },
    SEND: { action: "report_share_send", category: "report_share" },
    REVOKE: { action: "report_share_revoke", category: "report_share" },
    VIEW: { action: "report_share_view", category: "report_share" },
  },
  MAP: {
    IMAGE_SAVE: { action: "chemi_map_image_save", category: "chemi_map" },
    VIEW: { action: "chemi_map_view", category: "chemi_map", label: "ready" },
    EMPTY_VIEW: { action: "chemi_map_view", category: "chemi_map", label: "empty" },
    SHORTCUT: { action: "chemi_map_shortcut", category: "chemi_map" },
    AREA_OPEN: { action: "chemi_map_area_open", category: "chemi_map" },
    FRIEND_OPEN: { action: "chemi_map_friend_open", category: "chemi_map" },
    FRIEND_CLICK: { action: "chemi_map_friend_click", category: "chemi_map" },
    SHARE: { action: "chemi_map_share", category: "chemi_map" },
    LANDING: { action: "chemi_map_landing", category: "chemi_map" },
    INVITE: { action: "chemi_map_invite", category: "chemi_map" },
    INVITE_LANDING: { action: "chemi_map_invite_landing", category: "chemi_map" },
  },
  GACHA: {
    VIEW: { action: "gacha_view", category: "gacha", label: "ready" },
    EMPTY_VIEW: { action: "gacha_view", category: "gacha", label: "empty" },
    DRAW: { action: "gacha_draw", category: "gacha" },
    OPEN: { action: "gacha_open", category: "gacha" },
    REDRAW: { action: "gacha_redraw", category: "gacha" },
    REOPEN: { action: "gacha_reopen", category: "gacha" },
    FRIEND_CLICK: { action: "gacha_friend_click", category: "gacha" },
    RANKING_OPEN: { action: "gacha_ranking_open", category: "gacha" },
    SHARE: { action: "gacha_share", category: "gacha" },
    LANDING: { action: "gacha_landing", category: "gacha" },
  },
  MISSION: {
    VIEW: { action: "mission_view", category: "mission" },
    CHANGE: { action: "mission_change", category: "mission" },
    SHARE: { action: "mission_share", category: "mission" },
    LANDING: { action: "mission_landing", category: "mission" },
    OPEN: { action: "mission_open", category: "mission" },
    DRAW_CLICK: { action: "mission_draw_click", category: "mission" },
    DETAIL_CLICK: { action: "mission_detail_click", category: "mission" },
  },
  SHARE: {
    RESULT_LANDING: { action: "result_share_landing", category: "share" },
    COMPATIBILITY_LANDING: { action: "compatibility_share_landing", category: "share" },
    COPY_SUCCESS: { action: "share_copy_success", category: "share" },
    COPY_FAIL: { action: "share_copy_fail", category: "share" },
    SYSTEM_COMPLETE: { action: "share_system_complete", category: "share" },
    SYSTEM_CANCEL: { action: "share_system_cancel", category: "share" },
    SYSTEM_FAIL: { action: "share_system_fail", category: "share" },
  },
  ONBOARDING: {
    HOME_VIEW: { action: "home_view", category: "onboarding" },
    INVITE_PREVIEW_VIEW: { action: "invite_preview_view", category: "onboarding" },
    INTRO_VIEW: { action: "intro_view", category: "onboarding" },
    NAME_INPUT_VIEW: { action: "name_input_view", category: "onboarding" },
    NAME_INPUT_COMPLETE: { action: "name_input_complete", category: "onboarding" },

    // 친구가 보낸 링크(?friend=)를 열고 밖에서 들어왔을 때. 탭마다 친구별로 한 번만 센다.
    INVITE_LANDING: {
      action: "invite_landing",
      category: "onboarding",
      label: "친구초대링크",
    },
    // label 은 OnboardingPage 에서 시작한 위치로 덮어쓴다.
    TEST_START: {
      action: "test_start",
      category: "onboarding",
      label: "",
    },
  },

  QUESTION: {
    SUBMIT_COMPLETE: {
      action: "test_submit_complete",
      category: "question",
      label: "장난감_배송하기_성공",
    },
    SUBMIT_FAIL: {
      action: "test_submit_fail",
      category: "question",
      label: "장난감_배송하기_실패",
    },
  },

  RESULT: {
    // label 은 ResultPage 에서 내결과 / 남의결과로 덮어쓴다. 탭마다 결과별로 한 번만 센다.
    VIEW: {
      action: "result_view",
      category: "result",
      label: "",
    },
    // 결과지를 읽는 중 화면 아래에 떠 있는 케미 버튼.
    FLOATING_CHEMI_CLICK: {
      action: "result_floating_chemi_click",
      category: "result",
      label: "결과페이지_플로팅_케미버튼",
    },
    // label 은 호출부에서 내결과 / 남의결과로 덮어쓴다.
    LINK_COPY: {
      action: "result_link_copy",
      category: "result",
      label: "",
    },
    // 휴대폰에서는 저장 대신 공유 시트가 열린다.
    IMAGE_SAVE: {
      action: "result_image_save",
      category: "result",
      label: "사용설명서_이미지저장",
    },
  },

  // 친구에게 케미 테스트 보내기. label 은 호출부에서 위치와 방법으로 덮어쓴다.
  CHEMI_SHARE: {
    OPEN: {
      action: "chemi_test_open",
      category: "share",
      label: "",
    },
    SHARE: {
      action: "chemi_share",
      category: "share",
      label: "",
    },
  },

  COMPATIBILITY: {
    // label 은 CompatibilityPage 에서 들어온 길로 덮어쓴다. 탭마다 두 사람 조합별로 한 번만 센다.
    VIEW: {
      action: "compatibility_view",
      category: "compatibility",
      label: "",
    },
    RESULT_SHARE: {
      action: "compatibility_result_share",
      category: "compatibility",
      label: "궁합페이지_공유",
    },

    // ------- 맞춤 관계 설명서(유료) ------
    // 이미 구매한 쌍의 "바로 보기"는 구매 의사가 아니므로 아래 클릭에 넣지 않는다.
    // 궁합 페이지의 결제 카드가 화면에 들어왔을 때.
    RELATIONSHIP_GUIDE_CARD_VIEW: {
      action: "relationship_guide_card_view",
      category: "compatibility",
      label: "관계설명서_결제카드노출",
    },
    RELATIONSHIP_GUIDE_PURCHASE_CLICK: {
      action: "relationship_guide_purchase_click",
      category: "compatibility",
      label: "관계설명서_결제버튼",
    },
    // "함께 있을 때 기억해주세요" 팁 안의 "이어서 보기".
    RELATIONSHIP_GUIDE_TIPS_CLICK: {
      action: "relationship_guide_tips_click",
      category: "compatibility",
      label: "관계설명서_팁버튼",
    },
    // "서운함을 다루는 방식은?" 항목 안의 "이 패턴 멈추는 법 보기".
    RELATIONSHIP_GUIDE_CONFLICT_CLICK: {
      action: "relationship_guide_conflict_click",
      category: "compatibility",
      label: "관계설명서_화해법버튼",
    },
    // 결제 버튼 아래 "설명서 예시 보기". 예시를 본 사람이 결제까지 가는지 비교한다.
    RELATIONSHIP_GUIDE_SAMPLE_CLICK: {
      action: "relationship_guide_sample_click",
      category: "compatibility",
      label: "관계설명서_예시보기",
    },
    RELATIONSHIP_GUIDE_INPUT_OPEN: {
      action: "relationship_guide_input_open",
      category: "compatibility",
    },
    RELATIONSHIP_GUIDE_INTRO_VIEW: {
      action: "relationship_guide_intro_view",
      category: "compatibility",
    },
    RELATIONSHIP_GUIDE_LOGIN_START: {
      action: "relationship_guide_login_start",
      category: "compatibility",
    },
    RELATIONSHIP_GUIDE_LOGIN_COMPLETE: {
      action: "relationship_guide_login_complete",
      category: "compatibility",
    },
    RELATIONSHIP_GUIDE_CHECKOUT_VIEW: {
      action: "relationship_guide_checkout_view",
      category: "compatibility",
    },
    RELATIONSHIP_GUIDE_INTRO_CLICK: {
      action: "relationship_guide_intro_click",
      category: "compatibility",
      label: "관계설명서_소개페이지버튼",
    },
    // 성별 바텀시트에서 두 사람의 성별을 고르고 누른 다음 버튼.
    RELATIONSHIP_GUIDE_GENDER_COMPLETE: {
      action: "relationship_guide_gender_complete",
      category: "compatibility",
      label: "관계설명서_성별선택완료",
    },
    // 결제 화면에서 약관에 동의하고 누른 카카오페이 결제 버튼.
    RELATIONSHIP_GUIDE_PAY_CLICK: {
      action: "relationship_guide_pay_click",
      category: "compatibility",
      label: "관계설명서_카카오페이결제버튼",
    },
  },
} as const;
