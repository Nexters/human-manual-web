export const GA_EVENTS = {
  // 온보딩 관련 GA 이벤트
  ONBOARDING: {
    // label은 호출부(OnboardingPage.tsx handleStartTest)에서 진입 목적별로 항상 덮어써서 전송됨
    TEST_START: {
      action: "test_start",
      category: "onboarding",
      label: "테스트_시작",
    },
    COMPATIBILITY_START: {
      action: "compatibility_start",
      category: "onboarding",
      label: "궁합_확인_시작",
    },
    MY_RESULT_OPEN: {
      action: "my_result_open",
      category: "onboarding",
      label: "내결과지_코드로_보기",
    },
    // 모달을 연 것과 달리, 코드 검증까지 통과해 결과지로 실제 이동할 때만 전송됨
    MY_RESULT_CODE_VERIFIED: {
      action: "my_result_code_verified",
      category: "onboarding",
      label: "내결과지_코드입력_성공",
    },
  },

  // 문항 진행 관련 GA 이벤트
  QUESTION: {
    // label은 호출부(QuestionPage.tsx)에서 문항 순번으로 덮어써서 전송됨.
    // order가 바뀔 때마다(앞으로/뒤로/진행바 이동 모두) 매번 전송되어
    // 같은 순번에 여러 번 찍힐 수 있지만, 문항별 도달 이탈 지점 분석에는
    // 세션당 도달 여부만 보면 되므로 중복 자체는 문제되지 않음
    VIEW: {
      action: "question_view",
      category: "question",
      label: "",
    },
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
    RESET: {
      action: "test_reset",
      category: "question",
      label: "검사_다시하기",
    },
    // 1번 문항에서 뒤로가기(테스트 자체 이탈)만 전송됨. 2~21번 사이 일반
    // 뒤로가기는 노이즈가 커서 의도적으로 제외함
    EXIT: {
      action: "test_exit",
      category: "question",
      label: "1번_문항에서_뒤로가기",
    },
  },

  // 배송/언박싱 관련 GA 이벤트
  UNBOXING: {
    DELIVERY_CONFIRM: {
      action: "unboxing_delivery_confirm",
      category: "unboxing",
      label: "택배_확인하기",
    },
    OPEN_CONFIRM: {
      action: "unboxing_open_confirm",
      category: "unboxing",
      label: "장난감_확인하기",
    },
  },

  // 결과 페이지 관련 GA 이벤트
  RESULT: {
    // label은 호출부(ResultPage.tsx)에서 결과 캐릭터명으로 덮어써서 전송되며,
    // 같은 결과 코드에 대해서는 refetch가 일어나도 1회만 전송됨
    VIEW: {
      action: "result_view",
      category: "result",
      label: "결과_페이지_조회",
    },
    INVITE_OPEN: {
      action: "compatibility_invite_open",
      category: "result",
      label: "친구_궁합_자세히보기",
    },
    INVITE_CODE_COPY: {
      action: "compatibility_invite_code_copy",
      category: "result",
      label: "친구초대_코드복사",
    },
    INVITE_LINK_SHARE: {
      action: "compatibility_invite_link_share",
      category: "result",
      label: "친구초대_링크공유",
    },
    CHEMI_TEST_OPEN: {
      action: "chemi_test_open",
      category: "result",
      label: "친구_케미_테스트_열기",
    },
    CHEMI_TEST_SHARE: {
      action: "chemi_test_share",
      category: "result",
      label: "친구_케미_테스트_문구공유",
    },
    // 결과지를 읽는 중 화면 아래에 떠 있는 케미 버튼. 케미 섹션 버튼과 위치별 클릭을 비교한다.
    FLOATING_CHEMI_CLICK: {
      action: "result_floating_chemi_click",
      category: "result",
      label: "결과페이지_플로팅_케미버튼",
    },
    RETRY: {
      action: "result_retry",
      category: "result",
      label: "결과페이지_테스트_새로보기",
    },
  },

  // 궁합 페이지 관련 GA 이벤트
  COMPATIBILITY: {
    RESULT_SHARE: {
      action: "compatibility_result_share",
      category: "compatibility",
      label: "궁합페이지_결과지공유",
    },
    RESULT_SAVE: {
      action: "compatibility_result_save",
      category: "compatibility",
      label: "궁합페이지_이미지저장",
    },
    // GA 기본 화면에서는 label 이 안 보여, 버튼마다 action 이름을 다르게 둔다.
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
    // 성별 선택 뒤 설명서 소개 페이지의 결제 버튼.
    RELATIONSHIP_GUIDE_INTRO_CLICK: {
      action: "relationship_guide_intro_click",
      category: "compatibility",
      label: "관계설명서_소개페이지버튼",
    },
    // 결제 화면에서 약관에 동의하고 누른 카카오페이 결제 버튼.
    RELATIONSHIP_GUIDE_PAY_CLICK: {
      action: "relationship_guide_pay_click",
      category: "compatibility",
      label: "관계설명서_카카오페이결제버튼",
    },
  },
} as const;
