# Pakit 유입과 재공유 분석

GA4 관리 → 맞춤 정의에서 아래 이벤트 범위 측정기준의 등록 여부를 확인하고, 없는 항목만 추가한다. 새 이벤트와 분류를 포함하는 배포 이후 구간만 별도로 비교한다.

| 이벤트 매개변수 | 용도 |
| --- | --- |
| funnel_source | 첫 문서 유입 경로. invite, paid, standard |
| event_label | 테스트 시작 위치, 결과 소유 여부, 공유 위치 등 |
| question_id | 고정 문항 ID 또는 mbti |
| question_order | 화면 번호 |
| question_order_version | 표시 순서 버전. v2 첫 화면은 step2.q03 |
| entry_type | 기존 문항 이벤트의 친구 문맥. 광고도 친구 코드가 없으면 standard |
| message_variant | 케미 초대 문구 공유 시 고정 ID `chicken` |
| share_method | copy_text, copy_link, system |

## 탐색에서 확인할 순서

같은 세션에서 순서대로 진행한 사용자 기준으로 비교한다. 중간에 다른 이벤트가 들어와도 허용한다. 뒤로 가기나 재시도가 있어 단순 이벤트 건수 차이는 이탈자 수가 아니다.

- 초대는 invite_landing → invite_preview_view → test_start. 링크 유입은 기존처럼 탭에서 친구별 최초 1회이며, 이미 결과가 있어 compatibility_view로 직행하는 사람은 별도 경로로 본다.
- 일반과 광고는 home_view → test_start. 시작 링크로 바로 진입하면 home_view를 거치지 않는다.
- 공통은 test_start → intro_view → name_input_view → name_input_complete → question_view(1) → test_submit_complete. test_submit_fail은 재시도 성공 여부와 함께 본다.
- 문항 이탈은 동일 버전과 ID의 question_view → question_complete → 다음 번호 question_view를 본다. 마지막 mbti 완료는 제출 성공 시점이다.
- 초대 완료자의 재공유는 funnel_source가 invite인 test_submit_complete → compatibility_view → chemi_test_open → chemi_share 순으로 본다. 결과지에서 바로 공유하는 경로는 compatibility_view 조건을 제외한다. `chemi_message_change`는 문구 고정 이전에만 수집했다.
- chemi_share는 링크나 문구 복사 성공 또는 시스템 공유 시도다. 시스템 시트 취소가 포함될 수 있다. 개인별 실제 전송, 특정 문구를 받은 사람의 방문 또는 세대별 바이럴 계수는 이 이벤트만으로 확정할 수 없다.

## 분류 기준

홈의 유효한 형식의 friend 파라미터를 우선한다. 그 외 gclid 또는 유료 utm_medium(예시 paid_social, cpc, cpm)이 있으면 paid다. 광고 링크에는 `?utm_source=instagram&utm_medium=paid_social&utm_campaign=winter`처럼 명시한다. fbclid만 있거나 출처가 불분명하면 standard다. 케미 결과 URL의 friend는 초대로 분류하지 않는다. SPA 이동 중 분류를 유지하고 새로고침과 문항 복귀 등에서는 탭 저장소를 사용한다.

개발 서버에서는 GA 스크립트를 로드하지 않는다. 로컬 테스트는 gtag를 대체해 매개변수와 순서를 확인한다. 운영에서 직접 수행한 테스트는 자동으로 제외되지 않는다.

## 뽑기통·미션 공유 분석

기존 funnel_source는 그대로 둔다. GA4에서 이벤트 범위로 `source_detail`, `gacha_owner`, `mission_id`를 추가하고, `event_label`과 `share_method`도 등록 여부를 확인한다. 미션 ID는 링크에 쓰는 고정 번호다. 질문 본문과 닉네임을 이벤트 매개변수로 추가하지 않는다.

| source_detail | 공유 링크 | 방문 이벤트 |
| --- | --- | --- |
| invite | 기존 친구 초대 | invite_landing |
| gacha_invite | 뽑기통에서 보낸 친구 초대, via=gacha | invite_landing |
| result_share | 개인 결과지, via=result | result_share_landing |
| compatibility_share | 둘의 케미 결과, via=compatibility | compatibility_share_landing |
| gacha_share | 뽑기통, via=gacha와 #chemi-gacha | gacha_landing |
| mission_share | 유효한 mission 번호가 있는 케미 링크 | mission_landing |

그 외에는 paid 또는 standard 등 기존 분류를 따른다. 새 링크 표시는 배포 이후에 복사한 링크부터 붙는다. 표시가 없는 예전 결과지·케미·뽑기통 주소는 직접 방문과 구분할 수 없다. 메신저 종류는 알 수 없다. 미션을 열고 내 뽑기통으로 이동해도 유입은 mission_share로 유지된다.

초대 외 네 가지 방문 이벤트는 문서 첫 진입 시 전송한다. SPA 내부 이동, 새로고침, 뒤로 가기는 제외한다. 발신자 본인의 재방문과 별도 탭에서 다시 연 방문은 포함될 수 있다. 방문 이벤트는 링크가 열린 시점이므로 실제 화면 표시나 미션 개봉과 구분한다.

### 지표별 탐색 순서

- 뽑기통 노출·조작, 미션 카드와 해당 공유 결과의 gacha_owner는 브라우저 또는 계정에 보관된 내 결과면 own, 그 외에는 other다. 동일인이 다른 기기에서 로그아웃 상태로 열면 other로 집계될 수 있다.
- 뽑기 이용률은 gacha_view 중 event_label이 ready인 사용자 → gacha_draw로 본다. empty는 친구가 없어 뽑을 수 없는 상태다. 화면 상단 절반에 섹션이 들어오면 탭·결과·상태별로 한 번 센다.
- gacha_draw → gacha_open → mission_view → mission_share → share_copy_success 순으로 본다. 마지막 이벤트의 event_label은 mission으로 제한한다. gacha_redraw는 다시 뽑기, gacha_reopen은 배출구에서 이전 카드 다시 보기다.
- mission_change에는 교체 전 번호가, 다음 mission_view에는 새 번호가 찍힌다. 배출구에서 다시 열어도 mission_view가 기록된다. 질문별 반응은 mission_id별 노출 사용자 대비 공유 시도 사용자를 비교한다.
- gacha_friend_click의 event_label은 capsule, ranking, mission으로 상세 페이지 진입 버튼을 구분한다. gacha_ranking_open은 all과 tier로 전체 순위와 조합별 순위를 구분한다.
- 수신자 행동은 mission_landing → mission_open → mission_detail_click 또는 mission_draw_click 순으로 본다. mission_draw_click의 event_label은 gacha 또는 test다.
- 뽑기통 공유 버튼은 gacha_share, 뽑기통에서 친구를 초대하는 버튼은 chemi_test_open의 케미뽑기통 라벨로 본다. 기존 결과지의 케미 도전장 보내기는 결과지 라벨을 유지한다.
- share_copy_success와 share_copy_fail은 클립보드 결과다. share_system_complete, share_system_cancel, share_system_fail은 시스템 공유 API의 처리 결과다. 취소는 AbortError 기준이다. 복사 후 공유창을 여는 버튼에서는 두 결과가 모두 기록될 수 있어 합산하지 않는다.
- 발신과 수신은 서로 다른 사용자의 행동이다. 링크에 발송별 식별자가 없으므로 같은 사용자 퍼널로 연결하거나 실제 메시지 전송 건수로 해석하지 않는다.

## 케미 지도 배포 이후

- 지도 이용률은 chemi_map_view (event_label이 ready인 사용자) → chemi_map_friend_open (장난감 선택) 또는 chemi_map_area_open (구역 목록) → chemi_map_friend_click (케미 상세 이동)으로 본다. 배치 가능한 친구가 없으면 empty다. chemi_map_shortcut은 상단 바로가기다. map_owner는 own 또는 other다.
- chemi_map_share는 지도 공유 시도다. share_copy_success 또는 share_system_complete의 map 라벨로 처리 여부를 보고 chemi_map_landing (source_detail=map_share)으로 유입을 확인한다.
- chemi_map_invite는 초대창 열기다. chemi_share의 케미지도 접두 라벨과 chemi_map_invite_landing (source_detail=map_invite)으로 초대 공유와 유입을 본다. 이전 뽑기통 링크 유입은 gacha_landing으로 유지한다.

## 구매 소개 우선 흐름

- 하단 카드는 relationship_guide_purchase_click → relationship_guide_input_open (event_label=card), 잠금 콘텐츠는 relationship_guide_intro_view → relationship_guide_intro_click → relationship_guide_input_open (event_label=intro)으로 구분한다. 입력창부터 결제 클릭까지 guide_entry (card 또는 intro)를 이벤트 범위 맞춤 측정기준으로 등록해 비교한다.
- 공통 단계는 relationship_guide_input_open → relationship_guide_gender_complete → relationship_guide_checkout_view → relationship_guide_pay_click → purchase 순으로 본다. 이전 입력 우선 흐름과 분리한다.
- 로그인이 필요한 경우에만 입력 이후 relationship_guide_login_start → relationship_guide_login_complete가 추가된다. 완료는 같은 탭에서 30분 내 같은 조합 결제 화면으로 돌아와 인증이 확인된 경우다. 로그인 단계는 전체 구매 경로의 필수 단계로 지정하지 않는다.
- 입력 완료부터 결제 버튼까지 event_label은 friend_0, romantic_21-50 같은 관계와 고민 구간 조합이다. GA4에서 개별 분석하려면 이벤트 범위 맞춤 측정기준으로 relationship_kind (friend, romantic), concern_written (yes, no), concern_length_bucket (0, 1-20, 21-50, 51+), map_owner를 등록한다. 고민은 앞뒤 공백을 제외하고 구간만 전송한다.

### 유료 관계 설명서 선택 공유

구매자가 선택 창을 열면 `report_share_open`, 링크를 만들면 `report_share_create`(event_label에 선택 개수), 기존 링크의 범위 저장에 성공하면 `report_share_update`(event_label에 선택 개수), 복사나 시스템 공유가 성공하면 `report_share_send`(share_method는 copy_link 또는 system), 삭제하면 `report_share_revoke`를 기록한다. `report_share_view`는 공개 페이지의 본문 로드 성공이며 본인 열람과 재열람도 포함한다. 상대에게 전달됐는지는 공유 동작만으로 판정하지 않는다. 토큰, 이름, 본문은 이벤트에 포함하지 않는다.

## 개인 비밀 사용 설명서 (990원)

GA4에서 상품 ID `personal-report-v1`로 케미 주문과 분리한다. 아래 매개변수는 이벤트 범위 맞춤 측정기준으로 등록한다.

- `product_code` 상품 구분, `offer_variant` 연말(year_end) / 기본(standard)
- `teaser_area` 마음(mind) / 주의사항(warning). 노출과 클릭은 해당 영역, 이후 이벤트는 마지막 클릭 영역이다.
- `sample_seen` 예시 열람 여부, `purchase_entry` 마지막 구매 버튼 위치(card / sample)
- `reader_type` 예시(sample) / 구매본(paid), `chapter_number` 직접 펼친 번호. 기본 펼침과 전체 펼치기는 제외한다.

광고 링크 예시 `https://pakit.kr/?utm_source=instagram&utm_medium=paid_social&utm_campaign=personal_winter&utm_content=reel_01`. 소재마다 content를 바꾸고 개인 식별값은 넣지 않는다. 세션 소스/매체, 세션 캠페인, 세션 수동 광고 콘텐츠와 기기별로 분해한다. 카카오 로그인·결제 도메인이 새 추천 유입으로 잡히는지도 확인한다.

| 구간 | 이벤트 순서 |
| --- | --- |
| 무료 결과에서 관심 | personal_teaser_view → personal_teaser_click → view_item (판매 카드가 화면에 들어옴) |
| 예시 경유 (선택) | personal_sample_click → personal_sample_view → personal_chapter_open |
| 구매 의향 | personal_buy_click → begin_checkout (주문 가능 화면) → personal_agree_complete |
| 비로그인만 | personal_login_start → personal_login_complete |
| 승인과 열람 | personal_pay_click → add_payment_info (카카오페이 준비 성공) → purchase (서버 승인 확인) → personal_report_view |
| 이탈 원인 | personal_ready_error, personal_pay_canceled, personal_pay_failed, personal_verify_error, personal_report_error |

같은 세션에서 순서대로 도달한 사용자 수로 나눈다. 카드로 바로 이동하거나 예시에서 되돌아올 수 있어 선택 경로는 필수 단계에서 뺀다. 노출·주문 화면·동의·열람은 탭에서 결과 또는 주문별로 한 번, 클릭은 매번 기록한다. 유입 버튼과 예시 열람 맥락은 같은 탭에서 마지막 활동 후 30분간 유지한다. 예시 열람자와 미열람자의 차이는 선택 편향이 있을 수 있다.

- 영역 클릭률 = 영역 클릭 사용자 / 영역 노출 사용자. 카드 구매 전환율 = 카드 노출 후 구매 사용자 / 카드 노출 사용자.
- 결제 완료율 = 승인 사용자 / 결제창 준비 성공 사용자. 결과 도달률 = 승인 후 열람 사용자 / 승인 사용자.
- 매출은 purchase만 합산한다. 거래 ID는 개인 주문번호의 SHA-256이다. Meta Purchase와 GA 매출은 합치지 않는다. 브라우저 차단, 이탈, 탭 변경으로 누락될 수 있어 서버 승인 내역과 대조한다.
- 광고 CTR = 클릭 / 노출, CPC = 광고비 / 클릭, CPA = 광고비 / 귀속 승인 건수, CAC = 광고비 / 신규 구매자 수, ROAS = 귀속 매출 / 광고비 × 100. 광고비·노출·클릭은 광고 플랫폼, 신규 여부와 환불은 주문 데이터가 필요하다. 집계 기간과 귀속 기준을 맞춘다.

## 광고와 친구 초대 성과 확인

내 결과지의 케미 초대 영역은 충전 방법 아래로 옮겼다. 초대 버튼이 절반 이상 보이면 탭·결과별로 한 번 `result_early_invite_view`를 기록한다. 기존 `chemi_test_open`의 `결과지`와 `chemi_share`의 `결과지_링크복사` 또는 `결과지_문구공유` 라벨은 유지한다. 플로팅 버튼은 기존처럼 결과지 라벨을 쓰며, 별도 클릭 이벤트로 구분한다.

광고 링크 예시로 `/?utm_source=instagram&utm_medium=paid_social&utm_campaign=winter&utm_content=video_a`를 사용한다.
소재마다 utm_content를 바꾸고 광고 관리자 지출과 같은 기간·캠페인·소재로 맞춘다.
GA4의 세션 소스/매체·캠페인으로 광고를 구분한다. 앱의 funnel_source는 paid, standard, invite로 구분하며 fbclid만으로 유료라고 판단하지 않는다.
GA 탐색에서 세분화하려면 이벤트 범위 맞춤 측정기준에 funnel_source, source_detail, product_code, relationship_kind, share_method, event_label 등록 여부를 확인한다.

| 확인할 것 | 순서와 집계 기준 |
| --- | --- |
| 테스트 | test_start → question_view / question_complete → test_submit_complete. 문항별로 question_order와 question_order_version을 함께 본다. |
| 지도 | chemi_map_view → chemi_map_empty_invite 또는 chemi_map_button_invite. 두 위치 모두 chemi_map_invite에도 기록되므로 합산하지 않는다. 친구 상세 클릭은 chemi_map_friend_click이다. |
| 단톡방 | friend_chat_view → friend_chat_kakao_attempt → friend_chat_kakao_success → friend_chat_complete. 마지막은 세 번째 해제다. 성공은 share에도 찍히므로 합산하지 않는다. |
| 카카오 수신자 | friend_chat_invite_landing → test_start → friend_chat_invite_complete. source_detail은 friend_chat_invite다. 일반 invite_landing과 test_submit_complete에도 포함된다. |
| 결제 | view_item → begin_checkout → add_payment_info → purchase. product_code가 personal-report-v1이면 개인, romantic-report-v1이면 케미다. 결제 버튼은 personal_pay_click과 relationship_guide_pay_click으로 구분한다. |
| 결과 열람 | personal_report_view, relationship_guide_report_view. 결제 승인과 생성 성공은 별도로 본다. |

전환율은 같은 기간에 순서대로 단계를 통과한 사용자 기준으로 계산한다.
공유 성공 건수는 이 브라우저의 최근 24시간 이내 마지막 10개 시도 중 서버가 새로 인정한 요청만 센다.
같은 방 중복과 취소는 성공에 포함하지 않는다. 성공은 결과별 최대 3건이며 수신자 수를 의미하지 않는다.
앱 전환 후 돌아오지 않거나 추적이 차단되면 누락될 수 있다. 수신자와 발신자를 개인 단위로 연결하지 않는다.
구매는 결제 복귀 시 승인 확인 후 전송한다. 매출은 어드민 결제 내역의 승인·취소와 대조한다.
케미 상품도 이번 변경부터 주문번호를 SHA-256으로 변환해 transaction_id로 사용한다. 배포 전후 동일 주문의 결제 복귀가 반복되면 별도 거래로 집계될 수 있다.
