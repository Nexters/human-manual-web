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
| message_variant | 문구 변경 후 또는 공유 시 선택된 문구 ID |
| share_method | copy_text, copy_link, system |

## 탐색에서 확인할 순서

같은 세션에서 순서대로 진행한 사용자 기준으로 비교한다. 중간에 다른 이벤트가 들어와도 허용한다. 뒤로 가기나 재시도가 있어 단순 이벤트 건수 차이는 이탈자 수가 아니다.

- 초대는 invite_landing → invite_preview_view → test_start. 링크 유입은 기존처럼 탭에서 친구별 최초 1회이며, 이미 결과가 있어 compatibility_view로 직행하는 사람은 별도 경로로 본다.
- 일반과 광고는 home_view → test_start. 시작 링크로 바로 진입하면 home_view를 거치지 않는다.
- 공통은 test_start → intro_view → name_input_view → name_input_complete → question_view(1) → test_submit_complete. test_submit_fail은 재시도 성공 여부와 함께 본다.
- 문항 이탈은 동일 버전과 ID의 question_view → question_complete → 다음 번호 question_view를 본다. 마지막 mbti 완료는 제출 성공 시점이다.
- 초대 완료자의 재공유는 funnel_source가 invite인 test_submit_complete → compatibility_view → chemi_test_open → chemi_share 순으로 본다. 결과지에서 바로 공유하는 경로는 compatibility_view 조건을 제외한다. chemi_message_change는 선택 사항이다.
- chemi_share는 링크나 문구 복사 성공 또는 시스템 공유 시도다. 시스템 시트 취소가 포함될 수 있다. 개인별 실제 전송, 특정 문구를 받은 사람의 방문 또는 세대별 바이럴 계수는 이 이벤트만으로 확정할 수 없다.

## 분류 기준

홈의 유효한 형식의 friend 파라미터를 우선한다. 그 외 gclid 또는 유료 utm_medium(예시 paid_social, cpc, cpm)이 있으면 paid다. 광고 링크에는 `?utm_source=instagram&utm_medium=paid_social&utm_campaign=winter`처럼 명시한다. fbclid만 있거나 출처가 불분명하면 standard다. 케미 결과 URL의 friend는 초대로 분류하지 않는다. SPA 이동 중 분류를 유지하고 새로고침과 문항 복귀 등에서는 탭 저장소를 사용한다.

개발 서버에서는 GA 스크립트를 로드하지 않는다. 로컬 테스트는 gtag를 대체해 매개변수와 순서를 확인한다. 운영에서 직접 수행한 테스트는 자동으로 제외되지 않는다.
