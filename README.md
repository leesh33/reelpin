# 📍 릴스핀 (Reelspin) — iOS 앱 풀소스 v2.41.0

> **v2.51.0 (2026-12-15)** **📲 공유 시트로 바로 저장 · 🏅 동네 정복 스탬프 · 📍 앱을 꺼도 근처 500m 알림 (빌드 25)** — 상훈 님 지시(고도화 1·6번)로 네이티브에 필요한 세 가지를 한 번에 올렸습니다. **① 📲 공유 시트(1번)** — 인스타그램·유튜브·네이버/카카오 지도에서 `공유 → 릴스핀`을 누르면 앱이 열리자마자 그 링크가 **저장 화면에 채워지고 바로 추출**이 시작됩니다. iOS 는 **공유 확장 타깃**(`expo-share-intent` 2.7.0 · 공유 시트 이름 `릴스핀` · `ReelpinShare` 타깃 · App Group `group.com.odol.reelpin`), Android 는 **`ACTION_SEND` + `text/*`** 인텐트 필터이며, 웹은 **PWA Web Share Target**(`manifest.json` `share_target` GET · `?shared_url=`)과 `?tab=paste`(홈 화면 바로가기)로 같은 흐름을 탑니다. 링크·문구 해석은 [`src/services/shareIntent.js`](src/services/shareIntent.js) 한 곳(첫 링크 추림·끝 문장부호 제거·출처 이름·요청 만들기), 네이티브 다리는 [`src/services/shareIntentNative.js`](src/services/shareIntentNative.js) 가 **웹에서 모듈을 부르지 않게** 나눠 두었습니다. **② 🏅 동네 정복 스탬프(6번 앞)** — 저장한 핀(그리고 `가봤어요`)을 **동(없으면 구)별로 묶어** 컬렉션 탭 맨 위 카드로 보여 줍니다: 요약 한 줄(`을지로동·성수동 등 · 5개 동네 · 10곳 중 4곳`), 달성률 막대, 동네 타일(🏅 정복 · 🧭 단골 동네(3곳 이상) · 🌱 첫 발 · 🔒 안 가봄), **[전체 보기]** 로 모든 동네. 계산은 [`src/utils/stamps.js`](src/utils/stamps.js)(예시 핀 제외 · 동네는 `area`→주소의 동→구 순 · **2곳 이상 저장한 동네를 전부 가야 '정복'**), 화면은 [`src/components/StampCard.js`](src/components/StampCard.js). **③ 📍 앱을 꺼도 근처 500m 알림(6번 뒤)** — `내 정보 › 알림 설정` 에 **기본 OFF 토글**을 두고, 켤 때만 알림·위치(항상) 권한을 묻습니다. `expo-location` 백그라운드 업데이트 + `expo-task-manager` 헤드리스 + `expo-notifications` 로컬 알림([`src/services/backgroundNearby.js`](src/services/backgroundNearby.js))이며 **같은 곳은 24시간에 한 번**, 위치는 **판단에만** 쓰고 서버로 보내지 않습니다. 웹은 켤 수 없다고 안내만 하고 모든 함수가 조용히 `{ok:false, reason:'web'}` 으로 돌아갑니다. iOS `NSLocationAlwaysAndWhenInUseUsageDescription`(한국어, 500m·서버 전송 없음 명시) · `UIBackgroundModes: location` · Android `ACCESS_BACKGROUND_LOCATION`·전경 서비스 권한을 `app.json` 에 넣었고 **마이크 권한은 그대로 꺼져 있습니다**(5.1.1 반려 이력). **버전** `2.40.1 → 2.41.0` · iOS `buildNumber 24 → 25` · Android `versionCode 18 → 19`. **공유 확장 때문에 새로 생긴 빌드 요구** — `com.odol.reelpin.share-extension` 타깃의 배포 프로비저닝 프로파일이 필요합니다(EAS 가 Apple 계정으로 만듭니다). **검증** `npm test` **ALL_TESTS_OK**(3,876항목 · 스모크 **875/875** · 신규 [`test/share-intent-test.mjs`](test/share-intent-test.mjs) 36 · [`test/stamps-test.mjs`](test/stamps-test.mjs) 29 · [`test/nearby-bg-test.mjs`](test/nearby-bg-test.mjs) 33) · `npx expo prebuild --no-install`(iOS·Android) **에러 0건** — 공유 확장 타깃·Info.plist 한국어 문구·`UIBackgroundModes`·Android 인텐트 필터·마이크 권한 제거를 생성물에서 확인(`xcode` 3.0.1 의 `correctForPath` null 참조는 [`scripts/patch-xcode-share-extension.js`](scripts/patch-xcode-share-extension.js) postinstall 패치로 해결) · `npm run export:web` 에러 0건 · **390×844 라이브 22/22**(`https://reelpin.vercel.app` · 공유 링크 `?shared_url=` 로 저장 탭 자동 추출 `바른갈치` 결과 · 스탬프 `5개 동네 · 10곳 중 4곳 · 44% · 🏅 정복 1곳` · `앱을 꺼도 알림` 안내 · 가로 넘침 0 · 콘솔 오류 0, `reelpin-verify-v2.41.0/`). **EAS 빌드 제출은 보류** — 이 작업 환경의 EAS 세션이 만료돼(`eas whoami` → `Not logged in`) Expo 계정 로그인이 필요합니다. **스토어 스크린샷 최신화** `downloads/reelpin-store-screenshots/`(App Store 1290×2796 6장 · Google Play 1080×1920 6장 · 모아보기 시트 · README 에 규격·업로드 위치).

> **v2.50.0 (2026-12-15)** **🤝 공동 컬렉션 · 🗳️ 맛집 투표** — 상훈 님 지시(고도화 4번)로 "친구·연인과 공동 컬렉션 & 맛집 투표"를 붙였습니다. **① 🤝 공동 컬렉션(보드)** — 컬렉션 상세의 **[친구와 함께 고르기]** 를 누르면 그 컬렉션의 핀이 **공동 보드**가 되고, **참여 코드 6자리**(헷갈리는 I·O·0·1 을 뺀 32글자)와 링크 `https://reelpin.vercel.app/?board=CODE` 가 만들어집니다. 컬렉션 탭 위 **[코드로 참여]** 에 코드를 넣거나 링크를 열면 **로그인 없이** 보드가 열리고, 참여한 보드는 그 기기 목록에 남습니다. 보드에는 **이름·분류·동네·주소·좌표**만 담고 한줄 메모·전화번호·릴스 주소는 보내지 않습니다. **② 🗳️ 맛집 투표** — 참여자는 **닉네임**(한 번 적으면 그 기기가 기억)을 적고 장소마다 **👍 한 표**, 다시 누르면 취소됩니다. 목록은 **득표 많은 순**(같으면 담은 순)이고 1위에 **👑·`1위`** 배지, 장소마다 득표수와 투표자 이름, 위에 **`3곳 · 투표 5표 · 2명 참여`** 가 보입니다. **[🔄 새로고침]** 이 서버의 표를 받아 내 기기 표와 합칩니다(아직 못 올린 내 표는 유지). **③ 이어지는 흐름** — **[내 지도에 담기]**(이미 저장한 곳은 빼고 그대로 컬렉션으로) · **[상위 득표로 코스]**(득표 2곳 이상이면 지도 **동선 짜기**가 그 장소들로 바로 시작) · **[＋ 내 핀에서 장소 더 담기]**(기존 장소·표는 그대로) · **[이 기기 목록에서 빼기]**(서버 보드는 그대로 — 코드로 다시 들어올 수 있음). **④ 저장·오프라인** — 보드·닉네임·투표자 id 는 기기(localStorage/AsyncStorage — `reelpin.boards.v1` · `reelpin.boardNick.v1` · `reelpin.boardVoterId.v1`)에 **먼저** 저장하고 서버가 있으면 그 위에 합칩니다. 서버에 못 올라간 보드는 **`이 기기에만 있어요` + [다시 올리기]** 로 안내하고, 표도 기기에 남겼다가 서버 응답이 오면 서버 기준으로 맞춥니다. **⑤ 서버** — 새 파일 [`supabase/collab.sql`](supabase/collab.sql): `public.reelpin_boards` · `public.reelpin_board_votes` 두 테이블(RLS 를 켜고 정책을 만들지 않음 → anon·authenticated 직접 접근 회수)과 공개 함수 4개(`reelpin_board_create` · `reelpin_board_get` · `reelpin_board_vote` · `reelpin_board_add_places`, 모두 security definer). `service_role` 키는 쓰지 않고 anon 에는 **함수 실행만** 줍니다. 한 사람·한 장소 한 표는 기본키가 막고, 보드당 4,000표 · 장소 40곳 · 닉네임 12자 · 제목 28자 상한을 두었습니다. **검증** `npm test` **ALL_TESTS_OK**(스모크 **875/875** · 신규 [`test/boards-test.jsx`](test/boards-test.jsx) **91/91**, `npm run test:boards` — 코드/링크 · 장소 키 · 보드 만들기 · 투표/순위 · 서버 병합 · 보드 시트·컬렉션 탭 SSR · SQL 권한 · App/MapScreen 배선) · `npm run export:web` 에러 0건 · **390×844 실화면 20/20**(보드 생성 → 참여 코드 → 👍 투표/취소 → 득표·1위 배지 → 새로고침 → 내 지도에 담기 → 상위 득표 코스 · 가로 넘침 0 · 콘솔·페이지 오류 0 · 스크립트 `downloads/reelpin-collab-vote/verify-boards.mjs`, 스크린샷 `downloads/reelpin-collab-vote/shots/`). 화면 버전 표기는 웹 기능 추가라 **v2.40.1 그대로**(앱스토어 빌드는 이번에 올리지 않았습니다).
> **v2.50.0 라이브 검증 (2026-12-15, 배포 후)** 커밋 `b7e234b` → 레이아웃 정리 `af3506c` → Vercel 프로덕션 반영(`AppEntry-4666126…js` 에 `reelpin_board_create`·`board-sheet`·`boardsTitleRow` 포함). DB는 운영 프로젝트(`zdcdvjlssncsawpqsjwe`)에 [`supabase/collab.sql`](supabase/collab.sql) 실행 → **`Success. No rows returned`**. **권한 실제 확인** — anon 키로 `reelpin_boards` 를 직접 select/insert 하면 **401 `permission denied`**, `reelpin_board_payload` 실행도 **401**, 닉네임 없는 표는 **400 `nickname required`**, 보드에 없는 장소는 **400 `place not found in board`**, 엉뚱한 코드는 `{"ok": false, "error": "not-found"}`. **390×844 · iPhone UA · 실제 터치 · `https://reelpin.vercel.app` 26/26**: 컬렉션 상세 [친구와 함께 고르기] → 보드 생성·**참여 코드 6자리**(`S3PESC`)·서버 id 발급·localStorage 저장 → 보드 시트 요약(`3곳 · 투표 0표`) → 닉네임 `상훈` → 첫 장소 👍 1표·**👑 1위** → 둘째 장소 1표 → `투표 2표 · 1명 참여` → 다시 눌러 취소(0표) → 새로고침 뒤에도 2표 유지 → **다른 기기(새 컨텍스트)에서 공유 링크 `/?board=S3PESC`** → 보드 시트·같은 코드 → 닉네임 `희연` → 첫 장소 2표·`투표 3표 · 2명 참여` → 둘째 장소도 투표 → **만든 쪽 새로고침 → `투표 4표 · 2명 참여`**, 동률(2:2)이면 **담은 순서대로 1위 👑** → [내 지도에 담기] 중복 없이 그대로 4곳 → [상위 득표로 코스] → 지도 **동선 짜기 `2 / 5곳`** 에 베통 성수·을지로 국수(6.2km)가 담김 · **가로 넘침 0(390px) · 콘솔·페이지 오류 0**. 검증으로 만든 보드 5개(`5JJ2KF`·`HU4QKL`·`PUBVYJ`·`DTRVV7`·`S3PESC`)는 끝낸 뒤 지워 **보드·표 테이블을 빈 상태로 되돌렸습니다**. 스크린샷 `downloads/reelpin-collab-vote/live-shots/`(배포본 · 공동 컬렉션 카드 `11` · 보드 `12`) · `downloads/reelpin-collab-vote/shots/`(로컬 dist 20/20) · `downloads/reelpin-collab-vote/live-report.json` · 검증 스크립트 `downloads/reelpin-collab-vote/verify-boards.mjs`.
>
> **v2.49.0 (2026-12-14)** **📷 릴스 원본 썸네일 · ✨ 분위기 자동 태그 · 📖 재방문 로그북** — 상훈 님 지시(고도화 3단계 5번)로 세 가지를 붙였습니다. **① 원본 썸네일** — 저장할 때 읽어 둔 og:image(릴스·쇼츠·블로그)·유튜브 썸네일·사진으로 찾기에서 올린 사진을 **[`src/utils/pinMedia.js`](src/utils/pinMedia.js)** 가 다듬어 핀의 `thumbnail` 에 남기고(너무 큰 data URL 은 200KB 에서 버립니다 — 기기 저장 공간 보호), 핀 상세 시트 맨 위에 **16:9(158px) 그림**이 서며 누르면 원본 릴스가 열립니다. 그림이 없고 **유튜브 링크**면 영상 id 로 `i.ytimg.com/vi/<id>/hqdefault.jpg` 를 만들어 예전에 저장한 핀도 그림이 보이고, 인스타 릴스는 로그인 없이 주소를 만들 수 없어 **지어내지 않고** 자리를 비웁니다(그림이 없으면 회색 빈 상자를 그리지 않음 — ‘가게명으로 찾기’ 핀들). 목록 행에는 46px 썸네일 타일이 서고, 그림이 없으면 분류 색 틴트 + 분류 아이콘 타일입니다(깨진 CDN 주소도 같은 타일로 내려앉습니다). **② 자동 태그** — [`src/utils/pinTags.js`](src/utils/pinTags.js) 가 **적혀 있는 것만** 태그로 바꿉니다: 메모·핀 메모·추출된 메뉴/특징 태그·방문 기록(동행·한줄평)에서 `#데이트 #주차편한 #웨이팅 #디저트 #가성비 #아기의자 #가족모임 #조용한 #뷰맛집 #혼밥 #브런치 #노포 #포장` 13가지 규칙에 걸리는 낱말을 찾아 상세 시트에 ✨ 줄로, 목록 행에는 `#태그` 세 개까지(추출된 메뉴 태그와 겹치지 않게) 보여 줍니다. 근거가 없으면 아무 태그도 붙지 않습니다. **③ 📖 재방문 로그북** — 기존 `✅ 가봤어요` 한 번 체크를 방문 기록 여러 개로 넓혔습니다([`src/utils/visitLog.js`](src/utils/visitLog.js) · [`src/components/VisitLogbookCard.js`](src/components/VisitLogbookCard.js)). 핀 상세에서 **[방문 기록 남기기]** 를 누르면 그 자리에서 편집기가 펼쳐져 **방문 날짜**(오늘 기본 · `◀ 2026.12.14 ▶` · 오늘/어제/그저께 · 미래는 오늘로 당김) · **한줄평**(80자) · **누구와**(연인/친구/가족/혼자) · **또 가고 싶나요**(👍 또 갈래요 / 쏘쏘)를 남기고, 기록이 쌓이면 `2회 방문 (최근 2026.12.14)` 요약과 **최근이 위인 타임라인**(날짜·동행·재방문 배지·한줄평)이 됩니다. 기록 한 줄은 ✕ → `이 기록을 지울까요?` 한 번 더 확인 뒤 지우고, **마지막 기록을 지우면 방문 표시도 함께 해제**됩니다. 기록이 있는 핀은 단순 체크 카드 대신 로그북 카드가 서고(그 자체가 방문 완료), 목록 방문 줄에 **`📖 로그북`** 칩이 더해져 **기록을 남긴 곳만** 모아 볼 수 있으며(칩이 켜지면 `방문` 머리말이 자리를 비켜 안내 문구가 잘리지 않게), 로그북 한줄평도 검색에 걸립니다. 지도 상단 방문 칩은 자리 때문에 예전 세 칸 그대로이고, 지도·동선 짜기·지금 영업 중 필터는 손대지 않았습니다. **저장 위치** — 로그북·썸네일은 **기기 저장**(localStorage/AsyncStorage)입니다. 클라우드 `pins` 스키마에 컬럼이 없어 영업시간(`hours`)과 같은 방식으로 두었고, **방문 여부(`visited`/`visitedAt`)만 클라우드로** 갑니다(다른 기기에서도 ✓ 로 보임). 동기화 병합에서 클라우드 핀이 더 최근이어도 기기의 로그북·그림을 지우지 않게 `fillPin` 을 손봤습니다. **검증** `npm test` **ALL_TESTS_OK**(**3,683항목/42묶음** · 스모크 **875/875** · 신규 [`test/logbook-test.jsx`](test/logbook-test.jsx) **54/54**, `npm run test:logbook` — 썸네일 저장·유튜브 주소 생성·큰 사진 버리기 · 태그 근거/중복/최대 6개 · 날짜 검사·미래 당김 · 추가·정렬·요약·삭제(마지막 기록 = 방문 해제) · 로그북 필터·칩 숫자·한줄평 검색 · 저장 화면 썸네일 전달 · 동기화 보존 · 상세/목록 SSR DOM · App·MapScreen·PasteScreen 배선) · `npm run export:web` 에러 0건 · **390×844 라이브 검증 29/29**(`https://reelpin.vercel.app` · 헤드리스 Chromium · iPhone UA · 실제 터치): 목록 썸네일 4행·로그북 한 줄(`📖 2회 방문 · 최근 12.02 · 연인`)·자동 태그 → `📖 로그북` 칩으로 1곳만 → 상세 원본 썸네일/태그/타임라인 2줄 → 편집기에서 오늘·혼자·👍 또 갈래요·한줄평 저장 → **`3회 방문 (최근 2026.12.14)` 3줄**·localStorage 반영 → 목록에 `3회 방문 · 최근 12.14` → 그림 없는 핀은 썸네일 자리 없음 + 분류 아이콘 타일 → 분류 필터·`지금 영업 중` 필터 켜고 끄기 정상 · **가로 넘침 0(390px) · 콘솔·페이지 오류 0** (스크린샷 `downloads/reelpin-logbook/shots/`(로컬 빌드) · `downloads/reelpin-logbook/live-shots/`(배포본) · `result.json`, 검증 스크립트 `downloads/reelpin-logbook/verify-logbook.mjs`) · 배포 커밋 [`63e181c`](https://github.com/leesh33/reelpin/commit/63e181c) → [`891c025`](https://github.com/leesh33/reelpin/commit/891c025)(목록 행 자동 태그) → Vercel 프로덕션 반영(`AppEntry-1f942758…js`). 화면 버전 표기는 웹 기능 추가라 **v2.40.1 그대로**(앱스토어 빌드는 이번에 올리지 않았습니다).
>
> **빌드 23 (2026-11-26)** **⚖️ App Store 5.1.1 반려(Privacy – Data Collection and Storage) 해결 — 마이크 권한 문구 제거 · 재심사 제출** — Apple이 `NSMicrophoneUsageDescription: "Allow app to access your microphone"`(Expo 기본 영문 플레이스홀더)를 문제 삼아 반려했습니다. **원인은 `expo-image-picker` 의 자동 config plugin** — `app.json` `ios.infoPlist` 에 마이크 문구가 없어도 플러그인 기본값이 `Info.plist` 에 넣고 있었습니다(빌드 22 `.ipa` 추출로 확인). 릴스핀은 사진 보관함에서 **이미지만** 고르고(`ImagePicker.launchImageLibraryAsync`, `MediaTypeOptions.Images`) 마이크를 전혀 쓰지 않으므로, `app.json` 에 **`expo-image-picker` 플러그인**(`microphonePermission:false` · 사진/카메라 한국어 문구)과 **`expo-location` 플러그인**(`locationAlwaysPermission:false` · `locationAlwaysAndWhenInUsePermission:false` · `locationWhenInUsePermission` 한국어)을 명시했습니다. 같은 경로로 새어 나오던 **`NSLocationAlwaysUsageDescription: "Allow app to access your location"`** 도 함께 사라졌고(앱은 `expo-location` 을 foreground 전용으로만 사용 — `requestForegroundPermissionsAsync`·`getCurrentPositionAsync`·`watchPositionAsync`, 백그라운드 위치·지오펜싱 없음), `infoPlist` 에서 앱이 쓰지 않는 Always 문구도 제거했습니다. **검증** `npx expo config --type introspect` 최종 `Info.plist` — 권한 문구는 사진 보관함·카메라·사진 저장·위치(사용 중) 4종 모두 한국어이고 **`Allow …` 영문 플레이스홀더 0건**, 마이크·Always 키 없음 · `npm run test:fonts` **ALL_TESTS_OK**(마이크 키 부재·플레이스홀더 부재 검증 추가) · `ios.buildNumber` **22 → 23**(버전 `2.40.0` 유지) · EAS 빌드 [`b21ed0eb`](https://expo.dev/accounts/leesh33/projects/reelpin/builds/b21ed0eb-bd14-42a3-ad7b-d6b841f813ed) → Apple **VALID**(빌드 id `4d52ea6f`) · 내려받은 `.ipa` `Info.plist` `CFBundleVersion 23`·`CFBundleShortVersionString 2.40.0`·마이크/Always 키 없음 확인 · 버전 2.40.0 에 빌드 23 연결 후 **재심사 제출 → `WAITING_FOR_REVIEW`**. 함께, 2026-11-16 ASC 개편으로 생긴 **중국 본토 AIGC·보안평가 선언**(`PENDING_COLLECT`)이 제출을 막아 **중국 본토 배포만 해제(175 → 174개 지역)** 했습니다(상훈 님 선택).
>
> **v2.43 빌드 22 (2026-11-24)** **🗺️ 지도 핀/이름표 세로 잘림 · 30분 이상 백그라운드 후 복귀 까만 화면 수정** — 상훈 님이 TestFlight `2.40.0 (21)` 에서 ① 핀 아래 이름표(`검단 아라뱃…`)의 **오른쪽 절반이 잘려 보이고**(`IMG_9335`) ② 30분 넘게 백그라운드에 두었다 돌아오면 지도 자리에 **까만 화면(`#0F172A`)만 남고 `+ / −` 버튼만 살아 있는** 상태(`IMG_9336`)를 제보하셔서(`#28784`) 둘 다 고쳤습니다. ① **원인은 [`src/components/mapEmbedHtml.js`](src/components/mapEmbedHtml.js) 마커 content 의 정렬 방식** — `width: max-content` + `transform: translateX(-50%)` 로 스스로 가로 중심을 맞추고 `anchor` 는 `new nv.Point(0, size / 2)` 였는데, iOS WKWebView 의 네이버 지도 마커 상자에서는 `translateX` 로 상자 밖으로 밀려 나간 절반이 잘렸습니다. 이제 마커는 **라벨 최대 폭(112px)보다 넉넉한 고정 폭 박스(`EMBED_PIN_BOX_WIDTH = 112 + 16 = 128px`)** 안에서 `display:flex;flex-direction:column;align-items:center` 로 가운데 정렬하고 **`anchor` 도 박스 가운데(`new nv.Point(width / 2, size / 2)`)**, 꾹 눌러 찍은 자리 핀(`dropIcon`)도 고정 폭 `72px` + `anchor(36, 11)` 로 맞췄습니다. 라벨의 `max-width:112px`·`text-overflow:ellipsis` 규칙은 그대로이고, 박스의 빈 여백은 `pointer-events:none`(동그라미·이름표만 `auto`)으로 두어 128px 투명 영역이 옆 핀 탭이나 지도 꾹 누르기를 가로채지 않게 했습니다. ② **원인은 [`src/components/RealMapView.js`](src/components/RealMapView.js) 에 iOS 콜백이 없던 것** — iOS 가 백그라운드에서 WKWebView 프로세스를 종료해도 Android 전용 `onRenderProcessGone` 만 있어 아무것도 다시 그리지 못했습니다. **`onContentProcessDidTerminate={retry}`** 를 새로 연결하고 `onRenderProcessGone` 도 `retry` 로 바꿔, 프로세스가 죽으면 `retry` 가 `setReloadKey(n => n+1)` 로 WebView(key)를 다시 띄워 지도를 자동 재로딩합니다(재로딩 뒤 RN 이 `state` 를 다시 보내 핀·선택·내 위치가 복원됩니다). **검증** `npm test` **ALL_TESTS_OK**(신규 [`test/build22-test.mjs`](test/build22-test.mjs) 19항목 · `npm run test:build22` — 생성된 지도 페이지 스크립트를 node `vm` 에서 실제로 부팅해 마커를 그려 content 가 `width:128px`·`translateX` 없음·라벨 112px 말줄임인지, `anchor` 가 일반 (64, 9)·선택 (64, 13)·꾹 누른 핀 (36, 11) 인지, `onContentProcessDidTerminate`/`onRenderProcessGone` 이 모두 `retry` 인지) · `npm run export:web` 에러 0건 · `ios.buildNumber` **21 → 22**(버전 `2.40.0` 유지) · EAS 빌드 [`cc3655fc`](https://expo.dev/accounts/leesh33/projects/reelpin/builds/cc3655fc-2044-457d-81ff-9b3f3c4aa9d1) → Apple **VALID**(빌드 id `9724bc69`) · 내려받은 `.ipa` 확인 — `Info.plist` `CFBundleVersion 22`·`CFBundleShortVersionString 2.40.0`·`CFBundleIdentifier com.odol.reelpin`, `main.jsbundle`(Hermes) 에 `anchor: new nv.Point(PIN_BOX_WIDTH / 2, size / 2)`·`anchor: new nv.Point(DROP_BOX_WIDTH / 2, 11)`·`pointer-events:none`·`onContentProcessDidTerminate`·`onRenderProcessGone` 이 모두 있고 **`width:max-content;transform:translateX(-50%)` 는 0건**(빌드 21 코드 제거 확인) · TestFlight 그룹 `Team (Expo)`(내부 · 빌드 22 포함) `internalBuildState = IN_BETA_TESTING`. **앱스토어 버전 2.40.0 은 `WAITING_FOR_REVIEW`(빌드 21 연결) 그대로** — 심사 대기 빌드는 취소하지 않았고 빌드 22 는 TestFlight 전용입니다.
>
> **v2.43 빌드 21 (2026-11-23)** **🔑 소셜 로그인 세 버튼(카카오·구글·Apple)이 눌러도 무반응이던 문제 수정** — 상훈 님이 TestFlight `2.40.0 (20)` 에서 세 버튼을 모두 눌러 봤지만 **아무 일도 일어나지 않는다**고 제보(`#28574`). 원인은 [`src/services/cloudSync.js`](src/services/cloudSync.js) `signInWithOAuth()` 의 **웹/네이티브 판정** — `const web = typeof window !== 'undefined' && !!window;` 로 되어 있는데 **React Native(iOS·Android)에도 전역 `window` 는 있습니다**(`window.document` 만 없음). 그래서 앱이 스스로를 브라우저로 착각해 `skipBrowserRedirect:false` 가 되고, Supabase 는 페이지를 넘기지도 인증 세션을 열지도 않은 채 **아무 일 없이 `{ ok:true, redirected:true }`** 로 끝나 버렸습니다 → 세 버튼 모두 무반응. [`src/services/supabase.js`](src/services/supabase.js) 의 **`isBrowser()`**(`typeof window !== 'undefined' && !!window && typeof window.document !== 'undefined'`)로 판정을 바꿔, 앱에서는 **`skipBrowserRedirect:true` → `expo-web-browser` 의 `openAuthSessionAsync` 인증 세션 → 돌아온 `reelpin://auth-callback?code=…` → `exchangeCodeForSession`** 경로를 실제로 탑니다. 앱인데 Supabase 가 로그인 주소를 안 주면 예전처럼 조용히 성공한 척하지 않고 `로그인 주소를 받지 못했어요` 로 알립니다. **함께 전수 확인** ① `typeof window !== 'undefined'` 만으로 웹/네이티브를 가르는 곳을 `src/` 전체 grep — 나머지(`window.location`·`window.Notification`·`Platform.OS === 'web'`·DOM 노드 검사)는 RN 에서 해당 속성이 없어 이미 안전했고 **실제 오판은 이 한 곳**이었습니다. ② `expo-web-browser ~13.0.3` 설치됨 · `app.json` `"scheme": "reelpin"` 있음. ③ Supabase `auth/v1/authorize` 를 실제로 호출해 **세 프로바이더 모두 켜져 있고 `redirect_to=reelpin://auth-callback` 이 허용**됨을 확인(카카오 → `kauth.kakao.com` · 구글 → `accounts.google.com` · Apple → `appleid.apple.com` 으로 **302**, `redirect_uri` 는 `…/auth/v1/callback`). EAS `production` 환경변수에 `EXPO_PUBLIC_AUTH_REDIRECT_URL` 이 없어 앱의 복귀 주소는 `reelpin://auth-callback` 그대로입니다. **검증** `npm test` **ALL_TESTS_OK**(스모크 873/873 · 새 [`test/stubs/expo-web-browser.js`](test/stubs/expo-web-browser.js) 스텁 + `test:cloud` 에 **RN 처럼 `window = {}`(document 없음)** 인 환경에서 세 프로바이더가 모두 `skipBrowserRedirect:true` 로 인증 세션을 열고 돌아온 code 를 세션으로 바꾸는지, 창을 닫으면 조용히 취소되는지, 진짜 브라우저에서는 예전처럼 페이지를 넘기는지, 소스가 다시 `typeof window` 로 판정하지 않는지 20여 항목 추가) · `npm run export:web` 에러 0건 · `ios.buildNumber` **20 → 21** · EAS 빌드 [`0c17f3c2`](https://expo.dev/accounts/leesh33/projects/reelpin/builds/0c17f3c2-a3ed-4d6b-93f0-f6fe7e54d11a) → Apple **VALID**(빌드 id `31b3f48e`) · 내려받은 `.ipa` 확인 — `main.jsbundle` 에 `openAuthSessionAsync`·`exchangeCodeForSession`·`reelpin://auth-callback`·`zdcdvjlssncsawpqsjwe.supabase.co` 가 모두 있고, 앱 바이너리에 `ExpoWebBrowser`/`ASWebAuthenticationSession` 이 링크됨 · `Info.plist` `CFBundleURLSchemes = [reelpin, com.odol.reelpin]` · `CFBundleVersion 21` · TestFlight 그룹 `Team (Expo)`(내부 · `hasAccessToAllBuilds`) 에 올라감. **앱스토어 버전 2.40.0 은 `WAITING_FOR_REVIEW`(빌드 20) 그대로** — 빌드 21 은 TestFlight 에만 있고 심사 제출 취소/재제출은 상훈 님 승인 뒤에.
>
> **v2.42 빌드 20 (2026-11-23)** **📱 지도 탭 맨 아래 흰 띠 제거(화면 끝까지 풀블리드) · 지도 `−` 버튼이 잘려 보이던 문제 수정** — 빌드 19 를 아이폰에서 열어 보니(상훈 님 스크린샷 `IMG_9332`) ① 지도 맨 아래 **홈 인디케이터 자리에 흰 띠(`#F7F7F9`)** 가 남아 있고 ② 지도 오른쪽 `+ −` 박스의 **`−` 버튼이 잘린 것처럼** 보였습니다. ① **원인은 앱 루트의 `SafeAreaView`** — 아래 안전 영역(아이폰 34pt)을 잘라 낸 채 그려서 지도가 화면 바닥 34pt 위에서 끝났습니다(실측: 945×2048 스크린샷에서 흰 띠 83px = 34pt). 루트를 **`View` 로 바꿔 위(노치)만 `insets.top`(안드로이드는 상태바 높이)만큼 비우고 화면 끝까지** 그리게 했고, 바닥에 붙던 UI 는 새 훅 [`src/utils/safeArea.js`](src/utils/safeArea.js) 의 **`useBottomLift()`(= `insets.bottom`)** 만큼 **스스로 올라갑니다** — 플로팅 탭바(`TabBar`) · `내 위치` FAB · 반경 500m 패널 · 왼쪽 도구 메뉴(`MapToolsMenu`) · `+ −` 박스 · 토스트 · 목록(`PinListView`)·핀 상세 시트 본문·저장/컬렉션/내 정보 스크롤 끝 여백 · 레이어 시트 발끝 버튼(`[담기]`·`[저장]`). **값이 0 이면(안전 영역 없는 기기·웹) 스타일이 한 픽셀도 달라지지 않도록** 조건부로만 덧붙였고, 노치 처리는 예전과 같습니다. ② **원인은 네이티브 `RealMapView.js` 의 확대/축소 스타일** — 위 버튼에만 위쪽 모서리 라운드(`borderTopLeftRadius`·`borderTopRightRadius`)를 주고 **아래(`−`) 버튼은 각진 사각형**이라 잘린 것처럼 보였습니다(웹 `RealMapView.web.js` 는 이미 둥근 박스 구조). 웹과 같은 **하나의 둥근 박스**(`borderRadius: 10` · `overflow: hidden` · 1px 구분선 · 버튼 높이 `mapControls.controlSize` 34)로 통일해 위·아래 모서리가 모두 둥글게 보입니다. **검증** `npm test` **ALL_TESTS_OK**(신규 [`test/bottom-safe-test.mjs`](test/bottom-safe-test.mjs) 17항목 — 빌드번호·루트 구조·bottomLift 적용 지점·둥근 박스 · `npm run test:bottom`) · `npm run export:web` 에러 0건 · `ios.buildNumber` **19 → 20** · EAS 빌드 [`3f03ca1f`](https://expo.dev/accounts/leesh33/projects/reelpin/builds/3f03ca1f-c575-4cfe-9b34-56af035d7e1e) → Apple **VALID** · TestFlight 그룹 `Team (Expo)`(내부 · `hasAccessToAllBuilds`) · 앱스토어 버전 **2.40.0** 에 **빌드 20 연결**.
>
> **v2.41 빌드 19 (2026-11-23)** **🔍 빌드 18 의 .ipa 를 열어 보니 — `EXPO_PUBLIC_` 값이 번들에 0건** — 빌드 18 은 EAS 로그에 `Environment variables … loaded from the production environment on EAS: … EXPO_PUBLIC_SUPABASE_URL …` 를 찍고도, 내려받은 `.ipa` 의 `Payload/app.app/main.jsbundle` 에 `zdcdvjlssncsawpqsjwe.supabase.co` 가 **한 글자도 없었습니다**. 원인은 [`src/services/supabase.js`](src/services/supabase.js) 의 `readEnvConfig()` — `const env = process.env` 로 받아 **`env.EXPO_PUBLIC_SUPABASE_URL`(동적 접근)** 으로 읽고 있어서 Expo 의 정적 치환이 적용되지 않았습니다(웹은 `/api/auth-config` 폴백 덕에 가려져 있었음). **`process.env.EXPO_PUBLIC_SUPABASE_URL` · `process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY` 직접 표기**로 바꿔 빌드 시점에 값이 번들에 박히도록 했고(`authRedirectUrl` 의 `EXPO_PUBLIC_AUTH_REDIRECT_URL` 도 같이), `test/cloud-test.mjs` 에 **동적 접근 금지 검사**를 추가했습니다. 같은 수정을 로컬 `npx expo export --platform ios` 로 확인 — 이제 번들에 `https://zdcdvjlssncsawpqsjwe.supabase.co` · anon key 가 실제로 들어갑니다. 즉 **빌드 18 은 네이티브 절대 주소 폴백만으로** 설정을 받아 오고(첫 실행 네트워크 필요), **빌드 19 는 환경변수가 번들에 박혀** 네트워크와 상관없이 바로 켜집니다. **검증** `npm test` **ALL_TESTS_OK**(스모크 873/873) · `npm run export:web` 에러 0건 · `ios.buildNumber` **18 → 19**.
>
> **v2.41 빌드 18 — 1차 수정 (2026-11-23)** **🔌 네이티브에서 Supabase 설정·서버 프록시가 실제로 붙게 수정** — 빌드 17 을 아이폰에서 열면 `계정 · 클라우드 동기화` 가 **꺼짐**이고 로그인을 누르면 `Supabase 설정이 아직 없어요 — 지금은 기기에만 저장됩니다` 토스트만 떴습니다. 원인은 두 가지였습니다. ① **`eas.json` `production` 프로필에 `"environment": "production"` 이 없어** EAS 에 등록해 둔 `EXPO_PUBLIC_SUPABASE_URL` · `EXPO_PUBLIC_SUPABASE_ANON_KEY` 가 **빌드에 주입되지 않았습니다**(`.env` 는 `.gitignore` 라 업로드에도 없음) → 프로필에 `environment: "production"` 을 넣었고, `eas env:list --environment production` 으로 두 값이 실제로 등록돼 있는 것을 확인했습니다. ② 네이티브에는 **같은 출처가 없는데** 설정 폴백이 상대 경로 `/api/auth-config` 만 불러 실패했습니다 → 새 파일 [`src/utils/apiOrigin.js`](src/utils/apiOrigin.js) 에 **`API_ORIGIN = https://reelpin.vercel.app`** · `isNativeRuntime()`(`navigator.product === 'ReactNative'`) · `apiUrl()` · `apiBaseUrl()` 을 두고, [`src/services/supabase.js`](src/services/supabase.js) 의 `loadSupabaseConfig()` 가 **웹은 상대 경로 / 네이티브는 `https://reelpin.vercel.app/api/auth-config`** 로 부르게 했습니다(웹·SSR 동작·`not-web` 규칙·`service_role` 비노출 원칙 그대로). 같은 규칙으로 [`src/services/placeInfo.js`](src/services/placeInfo.js)(영업시간·추천 메뉴) · [`src/services/reversePlace.js`](src/services/reversePlace.js)(꾹 누른 자리 → 주소·주변 장소)도 **네이티브에서 절대 주소로 부르도록** 열었습니다(실패하면 예전처럼 조용히 `web-only` 폴백). [`src/services/extractor.js`](src/services/extractor.js) 는 이미 네이티브가 카카오·네이버·유튜브를 **직접** 부르고 Gemini 만 웹 전용(서버 키)이라 손대지 않았습니다. **검증** `npm test` **ALL_TESTS_OK**(스모크 873/873 · `cloud` 에 네이티브 절대 주소·`hours` 에 매장 조회 네이티브 주소 검사 추가) · `npm run export:web` 에러 0건 · `ios.buildNumber` **17 → 18**.

> **v2.41 빌드 17 (2026-11-23)** **📱 아이폰·안드로이드에서 웹 기능이 빠져 있던 곳 전수 조사·수정** — 빌드 16 을 아이폰에서 열어 보니 ① 지도가 실제 네이버 지도가 아니라 v1.x **도식 격자 지도**였고 ② 맨 위 **상태바가 흰 배경 + 흰 글씨**라 시계·배터리가 안 보였고 ③ 저장 화면의 **`📸 사진으로 찾기` 탭이 아예 없었습니다**. ① **실제 네이버 지도** — `react-native-webview` 를 넣고 [`src/components/RealMapView.js`](src/components/RealMapView.js) 가 `mapEmbedHtml.js` 의 페이지를 띄웁니다(`baseUrl=https://reelpin.vercel.app` → NCP 등록 도메인 통과). 핀(분류 색·라벨·선택 26px)·클러스터(22px 임계·배지 탭 확대)·내 위치 파란 점 + 반경 원·꾹 누른 자리 핀·확대/축소 버튼이 **웹과 같은 규칙**이고, RN 과는 `postMessage` 로만 주고받습니다. 지도를 못 불러오면 예전 도식 지도로 조용히 내려갑니다. ② **상태바** — `react-native-safe-area-context` 로 **위쪽 안전 영역만** `#0F172A` 로 칠하고 `StatusBar style="light"` + Android `backgroundColor` 를 지정(아래쪽은 그대로). ③ **사진으로 찾기** — `expo-image-picker` + `expo-image-manipulator` 로 사진 보관함에서 골라 **긴 변 1280px · JPEG 0.82** 로 줄여 기존 `/api/gemini` 파이프라인에 그대로 넘깁니다(`canUsePhoto = true`). ④ **그 밖에 전수 점검에서 같이 고친 것** — **위치**: `expo-location` 이 없어 네이티브에서 `navigator.geolocation` 이 비어 있어 [내 위치]·주변 500m 알림이 동작하지 않았습니다 → 브라우저와 같은 모양의 shim 추가(이미 허용한 사람만 앱을 열 때 조용히 위치를 잡음) · **소셜 로그인 복귀**: 예전에는 `Linking.openURL` 로 창만 열고 **돌아온 `reelpin://auth-callback?code=…` 를 아무도 처리하지 않아** 아이폰에서 로그인이 안 됐습니다 → `expo-web-browser` `openAuthSessionAsync` + `exchangeCodeForSession` + 앱 딥링크 구독으로 세션을 만듭니다. ⑤ **검증** `npm test` **ALL_TESTS_OK**(`test:apple` 에 복귀 주소 파싱·배선 검사 추가) · `npm run export:web` 에러 0건 · `ios.buildNumber` **16 → 17**.

> **v2.41 (2026-11-23)** **🍎 Sign in with Apple 켜짐** — Apple Developer Program(Team `LH82P8DQ96`)에 App ID `com.odol.reelpin`(Sign in with Apple capability)·Services ID `com.odol.reelpin.signin`(domain `zdcdvjlssncsawpqsjwe.supabase.co` · return URL `/auth/v1/callback`)·Key `53NM8MDYHR`(`.p8`, 저장소 밖 보관)를 만들고 Supabase Apple Provider 를 켰습니다(비밀키 JWT 를 Apple `/auth/token` 에 던져 `invalid_grant` 로 유효 확인). 앱 스위치 `SHOW_APPLE_SIGNIN` 을 `true` 로 — 로그인 카드의 Apple 버튼이 활성이고 `signInWithOAuth({provider:'apple'})` 로 넘어갑니다(`test:apple` 17건·스모크 3건 기대값을 켜짐 상태로 갱신). 켠 순서·값·6개월 만료 주의는 아래 **「6. 🍎 Apple 로그인 켜기」** 에 갱신해 두었습니다.
> **브랜드 표기** **릴스핀 · Reelspin** 으로 통일 (앱 로고·문서·패키지 설명). `reelpin.vercel.app`·`reelpin://`·`com.odol.reelpin`·`reelpin.*` 저장 키 같은 **기술 식별자는 그대로** 둡니다 (로그인·데이터 유지).

> **기획** 이상훈 (@odol) · **개발** 오돌
> **스택** React Native + Expo SDK 51 · AsyncStorage · **Supabase(로그인·클라우드 동기화)** · expo-clipboard · React Native Web · Vercel Serverless Functions · **네이버 지도(NAVER Maps Dynamic Map v3)** + Leaflet 폴백

> **v2.41 (2026-11-22)** **📊 어드민 접속자 통계 — 오늘 · 전체 · 일별 추이(14/30일)** — 상훈 님이 "접속자 통계를 보고 싶다"고 요청하셨습니다(릴스핀·인생 한 턴 공통). **버전 번호는 사용자 화면이 바뀌지 않은 어드민 전용 추가라 v2.40.0 그대로**이고, 문서·코드에는 v2.41 로 적습니다. **① DB (같은 Supabase `zdcdvjlssncsawpqsjwe`)** 새 파일 [`supabase/app_visits.sql`](supabase/app_visits.sql) — `public.app_visits`(`app_id` `'reelpin'`·`'life-turn'` · **KST 날짜** · `visitor_id` · `views`, PK = 앱+날짜+방문자, RLS 켜고 정책 없음 → 직접 select/insert 불가) · `app_visit_track(p_app_id, p_visitor_id)` (**비로그인 포함** anon 실행 가능 · 같은 사람·같은 날은 한 줄에 `views` 만 +1 · 잘못된 앱 id·방문자 id 는 22023 으로 거부) · `app_visit_stats(p_app_id, p_days default 14)` (**관리자만** — 기존 `reelpin_is_admin()` 과 같은 `auth.jwt() ->> 'email'` 화이트리스트, 아니면 42501 `forbidden`). 통계는 `today_visitors` · `today_views` · `total_visitors`(누적 **서로 다른** visitor_id) · `total_views` · `daily`(**최근 p_days 일, 기록 없는 날은 0 으로 채움** · 1~90일 클램프)를 돌려줍니다. **service_role 키는 쓰지 않고**, 테이블·통계 함수 실행 권한은 anon·authenticated 에서 회수했습니다. SQL SHA-256 `c732b521e7d204e73b68fe55bc6e394f006378468e2e65ef95b1231887343712`. **② 앱** [`src/services/visits.js`](src/services/visits.js) — 이 기기에서 처음 만든 **임의 UUID**(`reelpin.visitor.id`, 웹 localStorage·앱 AsyncStorage)를 저장해 다시 열어도 같은 사람으로 세고, 앱을 열 때(`App.js` 의 ready 이후) **세션당 한 번만** `app_visit_track('reelpin', …)` 를 부릅니다. 설정이 없거나(로컬 전용) 네트워크·RPC 가 실패하면 **조용히 넘어갑니다** — 앱 사용에는 영향이 없습니다. 이메일·위치·기기 정보는 보내지 않습니다. **③ 어드민 `/admin` → 📊 대시보드** 요약 아래에 **`접속자`** 절: **오늘 접속자 · 전체 접속자** 카드와 **14일 / 30일** 전환, **일별 막대 그래프**(외부 차트 라이브러리 없이 View 높이로 · 값·날짜 라벨). 데이터는 새 `GET /api/admin?view=visits&days=14|30` → `app_visit_stats` 로만 받습니다(관리자 본인 토큰 · 7·14·30 이외는 400 · 통계가 실패해도 나머지 대시보드는 그대로). `?preview=1` 에도 모의 접속자 14일이 들어 있습니다. **④ 검증** `npm test` **ALL_TESTS_OK**(화면 스모크 **873/873** · 신규 `visits` **57/57** — SQL 권한·RLS·빈 날 0 채움·방문자 id 재사용·앱 실행당 1회·401/403·503 안내 · `npm run test:visits`) · **390×844 라이브 검증 25/25**(2026-11-22 · `https://reelpin.vercel.app/admin` · 관리자 실계정): 오늘/전체 접속자 카드 · **14일 막대 14개 · 30일 막대 30개**(날짜 라벨 `10.24`~`11.22`, 잘림 0) · 가로 넘침 **390/390**(초과 요소 0) · 콘솔·페이지 오류 **0**. 스크린샷 `downloads/visitor-stats-verify/reelpin-admin-14d-390x844.png` · `reelpin-admin-30d-390x844.png`, 배포 커밋 `74de331` → `3d16a13` → `7809580` → `772e149` → `50d92c3`. 검증 중 만들어진 방문 행은 모두 지워 **실제 접속분만** 남겼습니다(검증 시점 각 앱 4명 · 각 1회). 
> **2026-11-21 🛡️ VibeAiClub 소유 인증 라이브 검증 (배포 후)** 커밋 `b637fb8` → `main` push(`3949c34..b637fb8`) → Vercel 프로덕션 자동 배포. **① `https://reelpin.vercel.app/` 200, `<head>` 49번째 줄** `<meta name="vibeaiclub-verify" content="vac-4ODYOLDHpDauAQOUPmdQgXej" />` **1개(중복 없음)** — 실제 브라우저 DOM 에서도 `querySelector('meta[name="vibeaiclub-verify"]').content` 가 같은 코드, 지도 화면 정상(`20 / 20 핀 표시 중`). **② `https://reelpin.vercel.app/.well-known/vibeaiclub-verify.txt` 200** (content-type `text/plain; charset=utf-8` · content-length **28** · content-disposition `inline`) · 본문 `vac-4ODYOLDHpDauAQOUPmdQgXej` **개행 없이 코드와 완전 일치** · GET 5회·HEAD 5회 반복 모두 200·같은 본문(첫 HEAD 1회만 404 — 배포 직후 엣지 부정 캐시, 이내 HIT 200). **③** Vercel SPA rewrite 는 `.` 포함 경로를 index.html 로 넘기지 않아 `.well-known` 이 정적 파일로 서빙됨(같은 조건의 `manifest.json` · `privacy.html` · `icon-192.png` 도 200). 인증 코드 한 글자도 다른 곳에 복제하지 않았습니다(`VIBEAICLUB_VERIFY_CODE` 한 곳 + 정적 파일 본문, CLI 가 빌드 때 일치 검사).

> **2026-11-21 🛡️ VibeAiClub 사이트 소유 인증** (버전 번호는 화면 변경이 아니라 **v2.40.0 그대로**) — VibeAiClub 이 발급한 인증 코드 `vac-4ODYOLDHpDauAQOUPmdQgXej` 를 **두 방법 모두** 넣었습니다. **① 방법 1 — 첫 화면 `<head>` 의 meta** `scripts/patch-web-html.mjs` 의 `PWA_HEAD_TAGS` 에 `vibeaiclub-verify` 항목을 더해, 빌드(`npm run export:web` · Vercel `buildCommand`)마다 `dist/index.html` 에 `<meta name="vibeaiclub-verify" content="vac-4ODYOLDHpDauAQOUPmdQgXej" />` 가 **한 번만**(idempotent) 들어갑니다. 코드 값은 파일 맨 위 `VIBEAICLUB_VERIFY_CODE` 한 곳에 있습니다. **② 방법 2 — 정적 파일** `public/.well-known/vibeaiclub-verify.txt`(본문은 코드만 · 28바이트) — Expo 가 `public/` 의 **숨김 폴더까지** `dist/` 로 복사하는 것을 확인했고, 혹시 빠지면 `ensureWellKnownFiles()` 가 다시 복사하며, CLI 가 마지막에 **본문이 코드와 같은지** 검사하고 다르면 빌드를 실패시킵니다. `vercel.json` 의 SPA catch-all 은 `.` 이 들어간 경로를 넘기지 않아 `/.well-known/...` 은 정적 파일로 그대로 서빙됩니다. **검증** `npm test` **ALL_TESTS_OK**(스모크 **868/868** — 신규 `소유 인증` 4건: meta 존재·content 일치·정적 파일 본문 일치·중복 없음, `PWA_REQUIRED_MARKERS` 에도 추가되어 빌드가 스스로 확인) · `npm run export:web` **에러 0건**(dist `index.html` meta 1개 · `dist/.well-known/vibeaiclub-verify.txt` 존재).

> **v2.40.0 (2026-11-21)** **🚀 앱스토어 심사 전 최종 정비 — ① 앱 안 회원탈퇴 ② Apple 로그인 스위치 ③ 네이티브 Gmarket Sans · 사진/카메라 권한** — Apple App Store 심사에서 걸리는 세 곳을 한 번에 맞췄습니다. **① 🗑️ 회원탈퇴 (심사 지침 5.1.1(v))** — `내 정보` 설정 목록 **맨 끝(어드민 다음)** 에 `회원탈퇴` 행을 두고(로그인한 계정에만 보입니다), 누르면 **두 단계 확인 창**이 뜹니다: 1단계는 **무엇이 지워지는지**(계정 이메일 · `클라우드에 저장한 핀 N개` · `제안 · 버그 제보` · `공유한 컬렉션 링크`)를 숫자와 함께 보여 주고 `취소` / `탈퇴 계속`, 2단계는 **빨간 `탈퇴하기`** 하나로 마지막 확인을 받습니다(요청 중에는 `탈퇴 중…` 으로 잠금 · 실패 문구는 창 안에도 표시). 지우는 일은 서버가 합니다 — 새 파일 [`supabase/account-deletion.sql`](supabase/account-deletion.sql) 의 **`public.delete_my_account()`** (`security definer` · `search_path` 고정 · `auth.uid()` 가 **없으면 아무것도 지우지 않고 예외**)가 **본인 행만** 지웁니다: `pins`(user_id) → `reelpin_feedback`(내 이메일) → `reelpin_shared_collections`(owner_id) → **`auth.users`**(계정 자체). 실행 권한은 `authenticated` 에만 주고 `anon`·`public` 은 회수했습니다. 앱은 `cloudSync.deleteMyAccount()` 가 RPC 를 부른 뒤 기기 세션을 정리하고, **이 기기에 저장된 핀은 그대로** 둡니다(로그아웃과 같은 원칙 · 창에서 미리 안내). 실패 문구는 다음에 할 일이 분명하게 — `로그인이 풀렸어요 · 다시 로그인한 뒤 탈퇴해 주세요` / `회원탈퇴가 서버에 아직 준비되지 않았어요`(SQL 미실행) / 네트워크. **② 🍎 Sign in with Apple (심사 지침 4.8)** — Apple Developer 계정이 아직 없어 Provider(Service ID·Key)를 켤 수 없으므로, **깨진 버튼을 내보내지 않는 스위치** `SHOW_APPLE_SIGNIN`(`src/services/cloudSync.js`, 지금 **`false`**)을 두었습니다. 꺼져 있으면 Apple 버튼은 `준비 중` 배지로 보이고 눌러도 **Supabase 를 부르지 않고** 안내 토스트만(`provider-pending`), 켜면 같은 버튼이 활성으로 바뀌어 `signInWithOAuth({ provider: 'apple' })` 로 넘어갑니다 — 목록은 `buildOAuthProviders(showApple)` 하나로 만들어져 **두 상태 모두 테스트**합니다(`test/apple-signin-test.jsx`). 켜는 순서는 아래 **「6. 🍎 Apple 로그인 켜기」** 에 그대로 적었습니다. **③ 🔤 Gmarket Sans 네이티브** — v2.38.0 은 웹(PWA)만 바꿨고 Expo 빌드는 시스템 글꼴이었습니다. 이제 **`assets/fonts/GmarketSansMedium.otf`(1.2MB) · `GmarketSansBold.otf`(1.2MB)** 를 앱에 넣고(웹이 쓰는 woff2 와 **같은 원본**을 OTF 로 푼 것), `app.json` 의 **expo-font 플러그인**이 빌드에 넣으며, 앱이 켜질 때 `expo-font` `loadAsync` 로 한 번 더 확인합니다(실패해도 시스템 글꼴로 그대로 뜸). RN 은 `fontWeight` 로 글꼴 파일을 고르지 못해서 **`src/components/AppText.js`** 가 스타일의 굵기를 읽어 **700 이상 → Bold · 그 전 → Medium** 을 붙입니다 — 32개 파일의 `Text`·`TextInput` import 를 `AppText` 로 바꿔 **지도·시트·화면 글자가 모두 같은 글꼴**이고, **웹은 스타일을 하나도 더하지 않아 DOM 이 그대로**(@font-face 유지)이며 **아이콘(Ionicons)은 손대지 않아** 네모(□)가 생기지 않습니다. **④ 📷 iOS 권한 설명** — `app.json` `ios.infoPlist` 에 `NSCameraUsageDescription` · `NSPhotoLibraryUsageDescription` · `NSPhotoLibraryAddUsageDescription` 을 한국어로 추가(사진으로 찾기·지도 저장), `buildNumber` 15→**16** · Android `versionCode` 17→**18**. **검증** `npm test` **ALL_TESTS_OK**(스모크 868/868 · 신규 `account-deletion` 39 · `apple-signin` 17 · `fonts` 30) · `npm run export:web` 에러 0건 · 커밋 `40ee563` · `4e17ef9` → `main` push · **라이브 390×844 검증**은 아래 줄에.

> **2026-11-21 🙈 `내 정보` 릴스핀 프로(PRO) 결제 카드 숨김** (버전 번호는 화면에서 카드 하나를 감춘 변경이라 **v2.39.0 그대로**) — 상훈 님이 스크린샷(`IMG_9294`)으로 요청하셨습니다: `내 정보` 맨 아래, `기획 이상훈 · 개발 오돌` 바로 위에 붙어 있던 **`PRO · 릴스핀 프로 / 월 2,900원 · 연 24,900원(28% 할인) / 친구와 함께 쓰는 공동 편집 지도 · 여러 기기 실시간 동기화 · 방문 기록 · 메모 백업 / [프로 시작하기]`** 카드를 감췄습니다. **① 지운 코드가 아니라 스위치** — `src/screens/ProfileScreen.js` 에 **`export const SHOW_PRO_CARD = false;`** 한 줄을 두고 카드 JSX 를 `{SHOW_PRO_CARD ? (…) : null}` 로 감쌌습니다(컬렉션 탭 `SHOW_CURATED_FEED` 와 같은 방식). 앱스토어 인앱결제를 붙일 때 **한 줄만 `true`** 로 바꾸면 카드가 예전 그대로(가격·혜택 3줄·버튼 포함) 돌아옵니다. **② 실화면에서 완전히 빠짐** — `false` 인 동안 DOM 에 카드 글자(`릴스핀 프로` · `월 2,900원` · `프로 시작하기`)와 `profile-pro-card` 자체가 없습니다(테스트가 글자·요소·소스 세 가지로 확인). **③ 다른 화면에도 없음** — 프로 카드를 그리는 곳은 `ProfileScreen` 한 곳뿐이고(☰ 내 정보 시트는 이 컴포넌트의 `panel` 모드), 설정 서브 페이지 4개(분류 관리 · 지오펜스 알림 반경 · 알림 설정 · 앱 정보) · 저장 · 컬렉션 · 어드민에는 카드가 없어 함께 숨길 곳은 없었습니다. **④ 그대로 둔 것** — 로그인 카드의 플랜 칩(`FREE`/`PRO`)과 `@odol · 무료 플랜` 줄은 **현재 플랜 표시**라 남겼고, 설정 행 7개 순서 · `내 지도 공유하기` · 저장 요약 · `기획 이상훈 · 개발 오돌` 푸터도 그대로입니다. 카드가 빠진 자리는 **마지막 행(`앱 정보`) → 푸터 34px** 로, 빈 구멍 없이 자연스럽게 이어집니다. **검증** `npm test` **ALL_TESTS_OK**(스모크 **868/868** — 카드 존재를 기대하던 3개 검사를 `없음`으로 갱신 · 신규 `test/pro-card-hidden-test.jsx` **23/23**, `npm run test:procard` — 스위치 값·카드 JSX 보존·패널/시트 양쪽 DOM 미노출·`isPro` 사용자도 미노출·행 7개·푸터·서브 페이지 4개·카드 문구가 `ProfileScreen.js` 한 곳에만 있는지) · `npm run export:web` **에러 0건**.
> **v2.40.0 라이브 검증 (2026-11-21, 배포 후)** 커밋 `40ee563` → Vercel 프로덕션 반영(`AppEntry-8a6743f4…js` 에 `2.40.0`) · 레이아웃 수정 `4e17ef9` → 새 번들 `AppEntry-100b81a1…js`. **390×844 · iPhone UA · `https://reelpin.vercel.app` · 실제 터치 18/18 · 콘솔·페이지 오류 0**:
> - **로그아웃**: ☰ `내 정보` 설정 행 **7개**(분류 · 반경 · 알림 · 제보 · 개인정보 · 약관 · 앱 정보) 그대로, **`회원탈퇴` 행 없음**(로그인한 계정에만) · Apple `준비 중` 배지 + 안내 줄 유지 · `앱 정보` = `릴스핀 v2.40.0` · 상단 카드 `게스트` · `document.fonts` **Gmarket Sans 500·800 loaded**(이름 요소 `font-family` 도 Gmarket).
> - **로그인(테스트 계정)**: `클라우드 동기화 켜짐 · 4개 저장됨` · 설정 행 **8개**로 늘고 맨 끝이 **`profile-row-delete-account`**(빨간 아이콘·`회원탈퇴` / `계정과 클라우드에 저장한 데이터를 지웁니다`).
> - **1단계**: 창 `346×408`(390 폭 안, x=22) · `탈퇴하면 … 되돌릴 수 없습니다` · 목록 `계정 <이메일>` · `클라우드에 저장한 핀 4개` · `제안 · 버그 제보 — 내 이메일로 남긴 글` · `공유한 컬렉션 링크 — 받는 사람도 못 엽니다` · `이 기기에 저장된 핀은 그대로 남아요…` · 버튼 `취소`/`탈퇴 계속`.
> - **2단계**: `정말 탈퇴할까요?` + `마지막 확인이에요…다시 로그인할 수 없고` + 계정 줄(자기 줄에서 말줄임) · 버튼은 **빨간 `탈퇴하기`(rgb(220,38,38)) 하나**.
> - **탈퇴 실행**: RPC `delete_my_account` **200** `{"ok":true,"pins":4,"feedback":0,"shared_collections":0}` → 창 닫힘 · 계정 카드 **게스트** 복귀 · `회원탈퇴` 행 사라짐 · 토스트 **`탈퇴했어요 · 계정과 클라우드 데이터를 지웠습니다`**.
> - **DB 반영 확인(운영 프로젝트 `zdcdvjlssncsawpqsjwe`)**: `supabase/account-deletion.sql` 을 SQL Editor 에서 실행 → `Success. No rows returned` · anon 키로 RPC 호출은 **401 `permission denied for function delete_my_account`**(authenticated 전용) · 테스트 계정 **3개**(`reelpin.delete.test{,2,3}.20261121@mailinator.com`)로 실제 탈퇴를 3회 실행해 `pins` 개수(`5`→`5`→`4`)·`feedback`(`1`→`1`)까지 보고 삭제 확인 · 지운 계정은 **비밀번호 로그인이 400 `invalid_credentials`** 로 막히고 **Auth → Users 가 2명**(원래 두 계정)으로 복귀 · `pins` 테이블 66행 모두 원래 두 사용자 소유(테스트 행 0) · `reelpin_feedback` 공개 목록 비어 있음. ⚠️ **상훈 님 두 계정·기존 핀은 건드리지 않았습니다.**
> - 화면 캡처: `reelpin-verify-v2.40.0/live-01-guest-menu-390x844.png` · `live-02-signed-in-menu-bottom-390x844.png` · `live-03-delete-account-step1-390x844.png` · `live-04-delete-account-step2-390x844.png` · `live-05-toast-after-delete-390x844.png` · `live-06-after-delete-390x844.png` · `live-report.json` · 스크립트 `live-check.mjs`. (첫 실측에서 390 폭에 긴 이메일·라벨이 상자 밖으로 넘쳐 **`4e17ef9` 로 수정** — 라벨 `flexShrink:0`, 값 `flex:1·minWidth:0`, 2단계 계정은 자기 줄 말줄임. 수정 후 재측정 18/18.)
> - **네이티브 빌드 배선 확인**: `npx expo config --type introspect` → iOS `UIAppFonts` 에 **`GmarketSansMedium.otf` · `GmarketSansBold.otf`** 가 들어가는 것을 확인했습니다(설정 플러그인이 정상 동작). 실제 EAS 빌드·시뮬레이터 실행은 이 작업 범위 밖(Apple Developer 계정 필요)이며, 앱은 켜질 때 `expo-font` 로딩이 실패해도 시스템 글꼴로 그대로 뜹니다.

> **2026-11-21 라이브 검증 (배포 후)** 커밋 `3618d5c` → Vercel 프로덕션 반영 확인(`AppEntry-12538f04…js`, 이전 `b5cd8400…js` 는 교체). **390×844 · iPhone UA · `https://reelpin.vercel.app`**: ☰ `내 정보` 시트에 **`profile-pro-card` 요소 없음**, 화면 글자에 **`릴스핀 프로` · `월 2,900원` · `연 24,900원` · `프로 시작하기` 0건** · 설정 행 **7개 순서 그대로**(`profile-row-categories` → `-radius` → `-alerts` → `-feedback` → `-privacy` → `-terms` → `-about`) · 시트를 끝까지 스크롤하면 마지막이 `앱 정보`(`릴스핀 v2.39.0 · com.odol.reelpin`) → **`기획 이상훈 · 개발 오돌`** 이고 그 사이 카드·빈 여백 없음(행 바닥 → 푸터 **34px**) · 서브 페이지 4개(분류 관리 · 지오펜스 알림 반경 · 알림 설정 · 앱 정보)에도 프로 카드 **0** · 콘솔·페이지 오류 **0** · 저장·삭제 등 데이터 변경 없음 · 브라우저 세션 종료. (스크린샷 `reelpin-verify-pro-card-hidden/` — `live-01-profile-top-390x844.png` · `live-02-profile-bottom-390x844.png` · `live-03-sub-{categories,radius,alerts,about}-390x844.png` · `live-report.json` · 검증 스크립트 `live-check.mjs`)
> **v2.39.0 (2026-11-21)** **📋 ☰ `내 정보` 시트 메뉴 정리** — 상훈 님이 스크린샷(`IMG_9293`)으로 두 가지를 요청하셨습니다. **① 하단 고정 푸터 제거** — 시트 맨 아래에 늘 붙어 있던 `릴스핀 v2.38.0` / `개인정보처리방침 · 이용약관` 줄을 없앴습니다(`LayerSheet` 의 `footer` 슬롯을 비우고 전용 스타일 5개 삭제). **② 메뉴 순서** — 분류 관리 → 지오펜스 알림 반경 → 알림 설정 → **제안 · 버그 제보** → **개인정보처리방침** → **이용약관** → **앱 정보** → (관리자면) 어드민. 법적 고지 두 문서는 발끝의 작은 글자 링크 대신 **다른 설정 행과 똑같은 메뉴 행**이 되어(아이콘 · 이름 · 한 줄 설명 · `›`), 누르면 각각 `/privacy` · `/terms` 가 열립니다 — 주소·이름은 로그인 카드와 같은 `src/utils/legal.js` 한 곳에서 오고(v2.39.0 에서 한 줄 설명 `desc` 추가), `앱 정보` 는 그 아래로 내려가 버전(`릴스핀 v2.39.0 · com.odol.reelpin`)을 계속 보여 줍니다. **검증** `npm test` **ALL_TESTS_OK**(스모크 **868/868**, 신규 `test/menu-order-test.jsx` 17건 — 행 순서·행 이름·`menu-version`/`menu-legal` 부재·개인정보처리방침→`/privacy`·이용약관→`/terms` 주소·관리자 행 맨 끝·일반 사용자에게 어드민 없음, legal·feedback·ssr 스모크의 순서 검사도 새 순서로 갱신) · `npm run export:web` 에러 0건 · 버전 v2.39.0 동기화(메뉴·앱 정보·제보·package·app.json).
> **v2.39.0 라이브 검증 (2026-11-21, 배포 후)** 커밋 `b66f076` → Vercel 프로덕션 반영 확인(`AppEntry-b5cd8400…js` 에 `v2.39.0`, 이전 `9759a680…js` 는 404). **390×844 · iPhone UA · `https://reelpin.vercel.app`**: ☰ `내 정보` 시트를 열어 **DOM 행 순서 = `profile-row-categories` → `-radius` → `-alerts` → `-feedback` → `-privacy` → `-terms` → `-about`**(글자도 `분류 관리` … `앱 정보` 그대로), **`menu-version` · `menu-legal` 요소 없음**(하단 고정 푸터 0), 화면 전체에서 버전 문자열은 **`릴스핀 v2.39.0` 하나**(`v2.38.0` 0건)로 `앱 정보` 행 설명줄에만 · 시트를 끝까지 스크롤해도 마지막은 `기획 이상훈 · 개발 오돌` 뒤 여백(고정 줄 없음) · **`개인정보처리방침` 행 클릭 → `/privacy`**(제목 `개인정보처리방침 · 릴스핀`, 본문 2,991자, 문의처 `andy.leesh33@gmail.com`) · **`이용약관` 행 클릭 → `/terms`**(2,451자) · `앱 정보` 서브 페이지에 `릴스핀 v2.39.0` · `com.odol.reelpin` · `‹ 뒤로` · 콘솔·페이지 오류 **0** · 데이터 변경 없음 · 브라우저 세션 종료. (스크린샷 `reelpin-verify-v2.39.0/live-01-profile-menu-390x844.png` · `live-02a-profile-rows-top` · `live-02-profile-bottom` · `live-03-privacy` · `live-04-terms` · `live-05-about` · `live-report.json` · 검증 스크립트 `live-check.mjs`)
> **v2.38.0 (2026-11-21)** **🔤 앱 전체 글꼴을 Gmarket Sans 로** — 상훈 님이 앱 내부 폰트 시안 4종 중 **2번(Gmarket Sans)** 을 고르셨습니다("앱 안에 폰트들" → 두 앱에 적용). 본문은 **Medium 500**, 제목·버튼은 **Bold 700/800**. **① 폰트는 앱이 직접 갖고 있습니다(self-host)** — `public/fonts/GmarketSans-Medium.woff2`(418KB) · `GmarketSans-Bold.woff2`(427KB) + 예비 `.woff`. CDN 을 부르지 않으므로 **아이폰 홈 화면 앱·오프라인·중국 등 CDN 이 막힌 망에서도** 같은 글꼴이 나오고, 첫 화면에서 `preload` 로 먼저 받되 `font-display:swap` 이라 느린 회선에서는 시스템 글꼴로 먼저 그리고 도착하면 바꿉니다. **Light 300 은 넣지 않았습니다** — 앱이 쓰는 굵기가 500·600·700·800·900 뿐이라 560KB 를 그냥 버리게 됩니다(필요해지면 파일만 추가). **② 굵기는 한 굵기씩 @font-face 6개** — `400·500·600 = Medium`, `700·800·900 = Bold`. 굵기 범위(`font-weight:400 600`) 대신 하나씩 찍은 이유는 아이폰 구형 Safari 가 범위 선언을 무시할 수 있어서이고, 이렇게 하면 브라우저가 **합성 볼드로 흉내내지 않고 실제 파일**을 씁니다. **③ 적용은 `index.html` 한 곳에서** — 이 앱은 react-native-web 이라 모든 Text 가 `.css-146c3p1`(`font: 14px -apple-system, …`) 클래스를 달고 나옵니다. 스타일 파일 30여 개를 고치는 대신 `scripts/patch-web-html.mjs` 가 `#root [dir="auto"], #root .css-146c3p1, #root .css-11aywtz` 규칙 하나를 넣어 **Text 기본 글꼴만** 덮습니다(Text 루트는 늘 `dir="auto"` 를 갖습니다). **④ 아이콘이 네모(□)로 깨지지 않게** — `@expo/vector-icons` 는 `style="font-family: ionicons"` **인라인**으로 그리므로 클래스 선택자보다 세고, 그래서 이 규칙에는 **`!important` 를 쓰지 않았습니다**(쓰면 인라인을 이겨 아이콘이 깨집니다 — 테스트가 `!important` 부재를 검사). 실측: 화면의 아이콘 22개가 모두 `ionicons` 로 계산되고 글자 폭·높이가 교체 전과 같았습니다. **⑤ 넓어진 글자 보정** — Gmarket Sans 는 시스템 글꼴보다 약 **6.7% 넓어**, 상세 시트의 릴스 주소(`https://www.instagram.com/reel/…`, 40자)가 한 줄에서 `…` 로 잘렸습니다. 데이터(`pin.sourceUrl`)는 그대로 두고 **화면에 그리는 글자만** `https://www.` 를 뺀 형태(`instagram.com/reel/C6aRaCafe9`)로 바꿔 전체가 보이게 했습니다(`shortUrlForDisplay` · 누르면 원래 주소로 열림). 그 밖에 지도·검색 패널·목록 보기·핀 상세 4곳·알림·내 정보·로그인·저장·컬렉션 **390×844 실측에서 새로 잘리거나 두 줄로 밀린 글자 0건**(교체 전/후 같은 화면을 글자 단위로 비교 — 잘림은 교체 전에도 있던 지도 핀 이름 `연남동 딸기 케이크 맛집` 한 곳뿐). **⑥ 아직 웹만** — 이번 적용은 **웹(PWA · vercel.app)** 기준입니다. Expo **iOS 네이티브 빌드는 아직 시스템 글꼴**이라, 앱스토어에 올릴 빌드에도 같은 글꼴을 쓰려면 폰트 TTF 를 `assets/` 에 넣고 `expo-font` 로 등록한 뒤 굵기별 `fontFamily`(Medium/Bold)를 스타일 토큰에 매핑하는 별도 작업이 필요합니다(상훈 님과 상의 후). **검증** `npm test` **ALL_TESTS_OK**(스모크 **865/865** · 신규 폰트 검사 9개 — 주입 표식·@font-face 6개·Medium/Bold 파일·swap·`!important` 없음·idempotent·WOFF 매직넘버, 주소 표기 4개 — `https://www.` 제거·`youtu.be` 유지·빈 값) · `npm run export:web` 에러 0건 · 버전 v2.38.0 동기화(메뉴·앱 정보·제보·package·app.json).
> **v2.38.0 라이브 검증 (2026-11-21, 배포 후)** 커밋 `c049300` → Vercel 프로덕션 반영 확인(`AppEntry-9759a680…js` · `index.html` 에 `id="reelpin-font"` · `/fonts/*.woff2` **200 · font/woff2**). **390×844 · iPhone UA · `https://reelpin.vercel.app`**: `document.fonts` 에서 **Gmarket Sans 400·500·600·700·800 = loaded**(900 은 앱이 안 써서 unloaded), `document.fonts.check('500 14px')` · `check('800 19px')` **둘 다 true**, 같은 문장 폭이 **Gmarket 151px vs serif 124px** 로 실제 글리프로 그림 · **아이콘 21/21 이 `ionicons` 글꼴**(전부 인라인 `font-family: ionicons`), 화면에 보이는 12개 모두 폭·높이 > 0(16×17 ~ 22×24) → **네모 □ 0건** · **화면별 잘림/두 줄**: 지도(글자 23) 0 · 검색(30) 0 · 목록(48) 0 · 상세 4곳(각 66) 0 · 알림(42) 0 · 내 정보(94) 0 · 로그인(94) 0 — 교체 전에도 잘리던 지도 핀 이름 `연남동 딸기 케이크 맛집` 한 곳만 남고 **새로 잘린 글자 없음** · 상세 시트 4곳 **넘침 0px** · 릴스 주소가 `instagram.com/reel/C6aRaCafe9` 처럼 **`…` 없이 전부** 보임(`youtube.com/shorts/9Xk2mQpLz7A` 포함) · 내 정보 발끝 **`릴스핀 v2.38.0`** · 콘솔·페이지 오류 **0** · 저장·삭제 등 데이터 변경 없음(샘플 4곳 그대로) · 브라우저 세션 종료. (스크린샷 `reelpin-verify-v2.38.0/live-01~07` · `live-report.json` · 검증 스크립트 `live-check.mjs`)
> **v2.37.0 (2026-11-21)** **🐛 장소 상세 시트 잘림 · 목록 `전체 N` 중복 · 상세 분류 칩 선택 표시 수정** — 앱스토어 미리보기 캡처에서 발견한 UI 버그 3건(상훈 님 `"바로 고쳐줘"`). **① 상세 시트가 첫 줄부터 끝까지** — `PinDetailSheet` 의 `maxHeight` 를 **86% → 92%**(390×844 에서 750px), 헤더 위 여백 10→8 · 아래 14→12, 본문 위 12→10 · 아래 28→24, 카카오·네이버 줄·영업 줄·가봤어요·메모·분류·버튼 간격을 1~2px 씩 줄여 **본문 686px 이 시트 안에 그대로 들어옵니다**(예전엔 713px 이 656px 칸에 넘쳐 57px 스크롤). 본문은 헤더 아래 **남은 높이만** 차지하도록 `flexBasis:auto · minHeight:0` 을 명시했고(넘칠 때는 그 안에서만 스크롤 · 첫 줄이 헤더에 걸리지 않음), **다른 핀으로 바뀔 때 본문 스크롤을 실제로 맨 위로**(`scrollTo({y:0})`) 되돌립니다 — 예전에는 `scrollYRef` 값만 0 으로 바꿔 앞 핀에서 내려 둔 위치가 남아 첫 줄(분류·`영업시간 미확인`)이 가려졌습니다. 토스트 위치 상수도 새 시트(92% · 헤더 66px → 390×844 에서 `top 146`)에 맞췄습니다. **② 목록 보기 `전체 N` 중복 제거** — 분류 줄과 방문 줄에 똑같이 보이던 `전체 4` 를, 방문 줄은 **`방문` 머리말 + `○ 안 가본 곳 N` · `✓ 가본 곳 N`** 두 칩만 남겼습니다(`VisitFilterChips` `showAll={false}` · 표시 문구만 바꾸고 저장값 `전체/미방문/가봤어요` 는 그대로). 켜진 칩을 **한 번 더 누르면 전체**로 돌아가고 그 자리에 `다시 누르면 전체` 안내가 뜹니다(지도 왼쪽 도구의 `가본 곳만 보기` 스위치와 같은 동작). **③ 상세 분류 칩이 켜지지 않던 문제** — 옛 업종 이름 `베이커리`·`디저트` 핀은 배지에 그 이름이 그대로 나오고 어느 칩도 선택되지 않았습니다. 이제 `mapLegacyCategory` 로 **지도·목록과 똑같이 `맛집`** 으로 보여 주고 **`맛집` 칩이 선택 상태**(분류 색 배경 + ✓)로 표시됩니다. 내 분류 목록에 없는 이름(공유·다른 기기에서 온 핀)도 칩을 뒤에 붙여 선택된 채로 보입니다. **검증** `npm test` **ALL_TESTS_OK**(스모크 **865/865** — v2.37 검사 6개 신규: 시트 92%·`minHeight:0`·`scrollTo`, 베이커리→맛집 칩 선택, 미등록 분류 칩, 목록 방문 줄, 토스트 146 · 다른 스위트의 버전·시트 기대값 동기화) · `npm run export:web` **에러 0건**.
> **v2.37.0 라이브 검증 (2026-11-21, 배포 후)** 커밋 `a0bb8ee` → Vercel 프로덕션 반영 확인(`AppEntry-7e1a7b17…js` 에 `2.37.0`). **390×844 · iPhone UA · 실제 터치**: **목록 보기** 분류 줄 `전체 4 · 맛집 3 · 카페 1 · 가볼곳 0` 한 번만, 방문 줄 `방문 | ○ 안 가본 곳 4 | ✓ 가본 곳 0` (전체 칩 없음) → `안 가본 곳` 누르면 `다시 누르면 전체` 안내 + 목록 4곳 유지 → 한 번 더 누르면 안내 사라지고 전체 복귀 · **상세 시트**: 4개 샘플 핀 모두 시트 `752px`(92% · 헤더 `66px`), 본문 `686/686` **넘침 0px**, `영업시간` 줄 `y 201` 이 헤더 바닥 `158` 아래에서 시작, 마지막 `핀 삭제` 까지 스크롤 없이 보임 · **옛 업종 핀(성수동 소금빵집 `베이커리`)**: 배지 `맛집` · 분류 칩 `맛집` 만 `rgb(13,148,136)` 배경 + ✓, 다른 칩 배경 없음 · **375×667**(넘치는 경우): 본문 넘침 `138px` · 스크롤 `0` 에서 시작하고 `영업시간` 줄이 헤더 아래(`162 > 119`) → 끝까지 스크롤(`138/138`)해 `핀 삭제`까지 닿음 · **430×932**: 넘침 0 · 콘솔·페이지 오류 **0** · 데이터 변경 없음(샘플 4곳 그대로) · **상훈 님 실제 핀 20곳**으로도 확인: 분류 줄 `전체 20` 한 번 · 방문 줄 `방문 | 안 가본 곳 14 | ✓ 가본 곳 6` · 옛 업종 핀(뚜레쥬르 마포연남점 `베이커리`) 상세 → 배지 `맛집`, `분류 맛집` 칩에 ✓(선택). 단, 전화·영업시간·태그 4개·메모·가봤어요가 모두 있는 **필드 최대 핀**은 390×844 에서 본문이 **39px** 만 넘쳐 살짝 스크롤이 필요합니다(첫 줄은 헤더 아래에서 시작 · 끝까지 스크롤 가능 · 375×667 처럼 작은 화면도 같은 방식). (스크린샷 `reelpin-verify-v2.37.0/` — `live-01` 목록 칩 · `live-02` 방문 필터 켜짐 · `live-03-0~2` 상세 · `live-09` 베이커리 핀 상세 · `live-07/08` 375×667 위/아래 · `live-report.json`)
> **v2.36.2 (2026-11-21)** **🎨 분류를 추가할 때 색까지 고른다** — 상훈 님 요청: "혹시 분류 추가할 때 색상도 지정하게 할 수 있을까?". **① 어디서나 같은 팔레트 10색** — `components/CategoryColorPicker.js` 하나를 저장 화면 · 핀 상세(`CategoryPicker` 의 [분류 추가])와 내 정보 → 분류 관리가 같이 씁니다. 30px 스와치 10개(#8B5CF6 보라 · #F97316 주황 · #EC4899 핑크 · #22C55E 초록 · #84CC16 라임 · #6366F1 인디고 · #EF4444 빨강 · #0EA5E9 하늘 · #A16207 갈색 · #475569 슬레이트), 고른 색은 **링 + 흰 체크**로 표시하고 읽어 주는 이름도 색 이름으로 붙입니다. **② 그냥 추가해도 예전 그대로** — 팔레트 **앞 6색이 예전 자동 배정 순서 그대로**이고, [분류 추가]를 열면 그 분류가 받았을 색이 미리 골라져 있어, 색을 건드리지 않으면 지금과 완전히 같은 색입니다(테스트가 이 동등성을 확인). **③ 한 곳에서 앱 전체로** — 고른 색은 `utils/categories.js` 의 '분류 이름 → 색' 표(`reelpin.categoryColors.v1` 에 저장)에 들어가고, 지도 상단 분류 칩 · 지도 핀 마커(클러스터 포함) · 저장/상세 분류 배지 · 분류 관리 점이 모두 같은 `getCategoryColor` 를 거치므로 어디서나 같은 색입니다. 기본 3색(딥 틸 · 앰버 · 블루)은 표에 들어가지 않아 절대 바뀌지 않습니다. **④ 이름 변경·삭제도 함께** — 분류 이름을 바꾸면 색도 새 이름으로 따라가고, 지우면 색도 지워집니다. **⑤ 저장 경로** — 웹 localStorage · 앱 AsyncStorage 같은 코드(분류는 원래 기기 저장이고 클라우드는 핀만 동기화합니다). 핀에는 분류 이름만 실리므로 다른 기기에서도 같은 이름이면 같은 규칙으로 칠해집니다. **검증** `npm test` **ALL_TESTS_OK**(스모크 **859/859** · 신규 `test/category-color-test.mjs` **46개** — 팔레트 · 색 표 · 자동 배정 유지 · getCategoryColor · 화면 · 저장 배선 · 버전, `npm run test:color`) · `npm run export:web` **에러 0건**.
> **v2.36.1 + v2.36.2 라이브 검증 (2026-11-21, 배포 후)** 커밋 `588c8aa` → Vercel 프로덕션 반영 확인(`AppEntry-5513b9a7…js` 에 `color-row-` · `릴스핀 v2.36.2`). **390×844 · iPhone UA · 실제 터치 23/23**: 배포본 `릴스핀 v2.36.2` · **내 정보** 헤더 맨 위 그립 막대 `42×4` · 시트 가운데(`cx 195 / 시트 cx 195`) · 헤더 줄 위(`y 126`, 헤더 `y 118`) · `rgba(255,255,255,0.45)` → 막대를 잡고 끌면 시트 `translateY 112px` 로 따라오고 170px 내리면 접혀 닫힘 · **알림 모음**(`translateY 120`) · **목록 보기**(`translateY 120`)도 막대 `42×4` 로 같은 방식으로 닫힘 · **분류 색** — 내 정보 → 분류 관리에 10색 팔레트(5+5), 처음엔 자동 배정색 하나만 체크 → `색테스트` 이름 + 빨강 스와치 선택(`aria-checked` 빨강만 true) → [추가] 후 분류 관리 점 `rgb(239,68,68)` · 지도 상단 칩 점 `rgb(239,68,68)` · 핀 상세 헤더 `rgb(239,68,68)` · 분류 배지 `rgba(239,68,68,0.13)` · 지도 핀 마커 원 `rgb(239,68,68)` · 콘솔·페이지 오류 **0** · 마지막에 테스트 핀 분류를 맛집으로 되돌리고 테스트 분류를 삭제(칩·점 0)한 뒤 브라우저 세션 종료. (스크린샷 `reelpin-verify-v2.36.2/live-01~13` — `live-01-menu-handle` · `live-02` 드래그 · `live-04` 알림 · `live-05` 목록 · `live-06` 팔레트 · `live-07` 빨강 선택 · `live-08` 추가됨 · `live-09` 지도 칩 · `live-10` 상세 배지 · `live-11` 핀 마커 · `live-13` 상세 [분류 추가] 팔레트, 390×844 · `live-report.json`)
> **v2.36.1 (2026-11-21)** **🟰 레이어 팝업(목록 보기 · 알림 모음 · 내 정보) 상단에 「쓸어내려 닫힘」을 알려 주는 그립 막대** — 상훈 님 요청: "레이어팝업 상단에도 핸들바(그립 막대)를 넣어 달라". **① 장소 상세 시트와 같은 모양** — `PinDetailSheet` 의 handle 과 **같은 값**(42×4 · 둥글기 2 · 반투명 흰색 `rgba(255,255,255,0.45)` · 가운데 정렬 · 아래 여백 12)을 `LayerSheet` 의 `styles.handle` 에 그대로 넣었습니다. 테스트가 두 파일의 스타일 값이 **완전히 같은지** 비교하므로, 한쪽만 바뀌어 모양이 어긋날 수 없습니다. **② 위치** — 다크 차콜 헤더 판 안, 헤더 줄(아이콘 + 제목 + ✕) **바로 위**. 막대도 같은 `headerPanHandlers` 안에 있어서 **막대를 잡고 아래로 끌어도 그대로 닫힙니다**(웹 `touch-action:none` · `cursor:grab` 도 막대까지 덮습니다). **③ 한 곳만 고치면 모두** — 목록 보기 · 알림 모음 · 내 정보 + 같은 틀을 쓰는 기획전 미리보기 · 꾹 눌러 등록 · 제보 게시판이 `LayerSheet` 하나를 쓰므로 화면 코드는 한 줄도 바꾸지 않았습니다. **④ 헤더 높이** — 막대가 들어간 만큼 위 여백을 14 → 8 로 줄여 헤더가 툭 커지지 않게 했습니다. **검증** `npm test` **ALL_TESTS_OK**(스모크 **855/855** · `test/layer-sheet-swipe-test.mjs` **54개** — 막대 모양·위치·제스처 영역 검사 추가, `npm run test:layersheet`) · `npm run export:web` **에러 0건**.
> **v2.36.0 (2026-11-21)** **👇 레이어 팝업(목록 보기 · 알림 · 내 정보)도 헤더를 아래로 쓸어내리면 접혀 닫힘** — 상훈 님 요청: "목록 보기 알림 내 정보는 레이어팝업 형태로 띄우는 거니까 헤더를 아래로 스와이프 했을 때 아래로 접히는 걸로 하자". **① 손맛은 한 곳에서** — 판정 규칙은 장소 상세 시트(v2.34.0)와 **같은 `utils/sheetDismiss.js`** 를 쓰고, 그 위에 `components/useSheetSwipeDismiss.js` 훅 하나로 묶었습니다: 96px 이상 내리면 닫힘 · 24px 이상 + 0.5px/ms 플릭도 닫힘 · 모자라면 스프링 복귀 · 아주 큰 시트는 높이 40%까지. **② 세 팝업이 같은 틀** — `목록 보기`(MapScreen → PinListView embedded) · `알림 모음`(AlertInbox) · `내 정보`(MenuDrawerModal → ProfileScreen panel)는 모두 `LayerSheet` 하나를 쓰므로, **그 헤더 줄(아이콘 + 제목 + ✕)에 제스처를 한 번 붙여** 셋이 어긋날 수 없습니다(같은 틀을 쓰는 기획전 미리보기 · 꾹 눌러 등록 · 제보 게시판도 함께). 헤더를 6px 넘게 세로로 끌면 `translateY` 로 손가락을 따라 내려오고, ✕ 탭(움직임 0)은 그대로 눌립니다. **③ 본문도 스크롤 맨 위에서** — 본문 `ScrollView` 가 `useSheetBodyScroll()` 로 위치를 알려 주어, 맨 위(오차 1px)에서 12px 넘게 세로로 당기면 같은 방식으로 닫힙니다. 스크롤이 내려가 있으면 스크롤에 양보하고, 가로 스와이프(분류 칩 · 탭)와 탭은 건드리지 않습니다. **④ 웹** — 헤더에만 `touch-action:none` + `cursor:grab`(아이폰 사파리에서 브라우저 스크롤·줌이 먼저 가로채지 않게). **⑤ 그대로 둔 것** — ✕ 닫기 · 바깥 어두운 곳 탭 닫기, 내부 스크롤 · 탭 · 서브 페이지 이동. **검증** `npm test` **ALL_TESTS_OK**(스모크 **853/853** · 신규 `test/layer-sheet-swipe-test.mjs` **43개** — 임계값 · 훅 배선 · LayerSheet · 세 팝업 · 버전, `npm run test:layersheet`) · `npm run export:web` **에러 0건**.
> **v2.36.0 라이브 검증 (2026-11-21, 배포 후)** 커밋 `c2f3286` → Vercel 프로덕션 반영 확인(`AppEntry-44543696…js` 에 `v2.36.0`). **390×844 · iPhone UA · 실제 터치** **23/23**: 배포본 `릴스핀 v2.36.0` · **내 정보** 헤더 `touch-action:none · cursor:grab` · 170px 드래그 중 시트 `translateY 141.7px` 로 손가락을 따라 내려옴 → 놓으면 접혀 닫힘 · 60px 짧은 드래그는 `translateY 0` 으로 복귀(열린 채) · 본문 245px 스크롤한 뒤 당기면 `translateY 0`(스크롤에 양보) · ✕ 그대로 닫힘 · **알림 모음** 141.7px 따라옴 → 닫힘 · 짧은 드래그 복귀 · ✕ 닫힘 · **목록 보기** 141.7px 따라옴 → 닫힘 · 짧은 드래그 복귀 · **본문(스크롤 맨 위) 당기면 닫힘** · ✕ 닫힘(지도 복귀) · 콘솔·페이지 오류 **0** · 데이터 그대로(`4 / 4 핀 표시 중`). (스크린샷·실측값 `reelpin-verify-v2.36.0/` — `live-01~10`.png · `live-report.json`)
> **v2.35.0 (2026-11-21)** **🔍 지도 상단 통합 검색창 — 내 핀 결과 + ‘검색어’ 가게명으로 찾아 등록하기** — 상훈 님: "써보다보니 바로 검색하고 싶으면 몇 단계 찾아 들어가는 게 좀 불편하긴 하네" → 지도 화면 **카테고리 칩 바로 위**에 상시 노출되는 얇은 알약형 검색창을 두고, 헤더 🔍(검색 레이어)를 없앴습니다. **① 검색창(`components/MapSearchBar.js`)** — 높이 **42px**(요구 40~44) · 좌우 16px · 흰색 반투명 `rgba(255,255,255,0.96)` + 얇은 테두리·그림자(아래 분류 칩과 같은 유리결 · 웹은 `backdrop-filter: blur(8px)`) · placeholder **`내 핀 · 새 장소 검색`** · 입력이 있을 때만 우측 `✕` 한 번에 지우기. 390×844 실측 **검색창 `16,66 358×42` → 칩 줄 `y 120` = 12px 간격**, 칩 줄 bottom **157px** 로 지도를 거의 가리지 않습니다. **② 헤더(`AppHeader`)** — 🔍 돋보기를 **완전히 제거**(`HEADER_ACTIONS = ['alerts','menu']`, 지도·저장·컬렉션 세 탭 공통)하고 🔔·☰ 만 남겼습니다. 같은 검색이 두 곳에 있으면 헷갈리기 때문입니다. **③ 통합 검색(`components/MapSearchPanel.js`)** — 입력하는 즉시(디바운스 없이) `내 핀`에서 매칭되는 결과를 **기존 `PinSearchResults`** 로 그대로 보여 줍니다(분류 색 점 · 이름 · `분류 · 동네 · 주소` · 행을 누르면 지도 이동 + 상세 시트 · [전체 N곳] → 목록 보기). 지도와 **같은 규칙**(분류 칩 · 방문 필터 · 검색어 AND)이라 지도에 꽂히는 핀과 결과가 어긋나지 않습니다. 결과 아래에는 **내 핀 결과가 있을 때도, 0곳일 때도** `‘검색어’ 가게명으로 찾아 등록하기` 버튼이 한 덩어리로 붙습니다(0곳이면 `내 핀에는 없어요 · 아래에서 새로 찾아보세요`, [전체 0곳] 버튼은 숨김). **④ 새 장소 찾기 = 저장 탭 즉시 실행** — 버튼을 누르면 `pasteSearchRequest()`(`{mode:'search', query, auto:true}`)로 저장 탭 `가게명 찾기`를 열고 **넘기자마자 그 검색어로 카카오·네이버 조회를 실행**합니다(v2.34.0 정확도 → 내 위치 가까운 순 · 거리 배지 그대로. 예전 돋보기 팝업은 검색어만 채우고 한 번 더 눌러야 했음). **⑤ 닫기** — 검색창 바깥(지도)을 누르거나 `✕` 를 누르면 드롭다운이 닫히고 검색어가 비며 **지도 보기로 복귀**합니다(지도 영역 전체를 덮는 투명 막 → 검색창·결과 카드는 그 위). 검색용 `SEARCH_RESULT_PADDING.top` 은 210 → **260** 으로 늘려 결과 여러 곳을 맞출 때도 검색창에 가리지 않습니다. **⑥ 0곳 안내 중복 제거** — 드롭다운이 `내 핀에는 없어요`를 보여 주므로 `‘검색어’ 검색 결과가 없어요` 토스트는 띄우지 않습니다. **검증** `npm test` **ALL_TESTS_OK**(스모크 **853/853** · 신규 `test/map-search-test.mjs` **35개** — 높이·문구·배치·드롭다운 규칙·0곳/버튼·auto 요청·닫기·버전 · `npm run test:mapsearch`) · `npm run export:web` **에러 0건** · **라이브 390×844 실측 21/21**(iPhone UA · 실제 터치 · NAVER 지도 · `reelpin.vercel.app`): 배포본 `릴스핀 v2.35.0` → 헤더 🔍 **없음** · 검색창 `16,66 358×42` → 칩 `y 120` · `베통` 입력 → `‘베통’ 검색 · 1곳` + 행 + **[‘베통’ 네이버/카카오에서 새 장소 찾기]** · 행 탭 → 상세 시트(베통 성수) → 닫으면 결과로 복귀 · `없는가게zzz` → `0곳` + `내 핀에는 없어요` + 버튼(전체 0곳 없음) · 버튼 탭 → 저장 탭 `가게명 찾기`에 `베통`이 채워진 채 **자동 조회 → `찾은 가게 4곳`(카카오·네이버 실시간 확인)** · `이니야` → 1/20 핀으로 지도 이동 + 결과 카드 · 바깥 탭 · `✕` 모두 드롭다운 닫고 `20 / 20 핀`으로 복귀 · 콘솔·페이지 오류 **0**. 테스트 데이터 없음(저장·삭제 없이 기존 핀 20곳 그대로), 브라우저 세션 종료. (스크린샷·실측값 `reelpin-verify-v2.35.0/` — `live-01~07`.png · `live-report.json`)
> **v2.35.0 문구 폴리시 (2026-11-21, 같은 날 배포 후)** **버튼 문구를 `‘검색어’ 네이버/카카오에서 새 장소 찾기` → `‘검색어’ 가게명으로 찾아 등록하기`** 로 바꿨습니다. 상훈 님 요청 — 어디서(네이버·카카오) 가져오는지보다 **"가게명으로 찾아 등록"** 이라는 결과를 앞세우는 쪽이 누르기 전에 무슨 일이 일어나는지 분명합니다. **한 곳만 고치면 되도록** 문구는 처음부터 `utils/mapSearch.js` 의 `newPlaceSearchLabel()` 한 함수에 모아 두었고, 이번에도 그 함수 문자열 하나(과 그 주석·테스트 기대값)만 바꿨습니다 — 화면(`MapSearchPanel` · `MapSearchBar` · 저장 탭 auto 실행)과 배치는 그대로입니다. **검증** `npm test` **ALL_TESTS_OK**(스모크 **853/853** · `test/map-search-test.mjs` 35개 — 기대 문구 동기화) · `npm run export:web` **에러 0건** · Vercel 배포 완료(커밋 `8c5673b`) · **라이브 390×844 실측 13/13**(iPhone UA · 실제 터치 · NAVER 지도): `베통` → `‘베통’ 검색 · 0곳` + **[‘베통’ 가게명으로 찾아 등록하기]** · 이전 문구 화면에 없음 · `없는가게zzz` → 0곳 안내 + **[‘없는가게zzz’ 가게명으로 찾아 등록하기]** · 버튼 탭 → 저장 탭 `가게명 찾기`에 `베통` 채워진 채 **자동 조회 → `찾은 가게 4곳`** · 콘솔·페이지 오류 **0** · 브라우저 세션 종료. (스크린샷 `reelpin-verify-v2.35.0/live-08~10`.png · `live-report-v2351.json`)
>
> **2026-11-20** **📄 개인정보처리방침(`/privacy`) · 이용약관(`/terms`) 공개 페이지** — 앱 스토어·Google OAuth 심사에 낼 **공개 주소**를 만들었습니다(버전 번호는 앱 기능 변경이 아니라 2.33.4 그대로). **① 문서** `public/privacy.html` · `public/terms.html` — 릴스핀 결(흰 바탕 + 딥 틸 `#0D9488` · 680px 한 줄 · 390/320px 가로 스크롤 0 · 다크모드 대응 · 상단 `릴스핀`/`앱 열기` 홈 링크 · 발끝 두 문서 상호 링크 · `canonical`)의 정적 페이지. 방침은 **10절** — 수집 항목(Google·카카오 로그인 이메일·이름, 이메일·매직링크, 저장한 링크·장소 핀·컬렉션·한 줄 메모, 위치(서버 미저장), 사진, 자동 생성 정보) · 이용 목적(장소 추출·컬렉션 관리·지도 저장·백업) · 보관/파기(계정·데이터 삭제 시 **지체 없이 파기**) · 처리 위탁(**Supabase · Vercel · Google/Gemini · 네이버·카카오**) · 이용자 권리 · 안전성 조치 · 쿠키 · 방침 변경 · 문의처(`andy.leesh33@gmail.com`). 약관은 **11절** — 목적 · 서비스 내용 · 계정 · **외부 콘텐츠·저작권** · 금지 행위 · 변경·중단 · **면책** · 개인정보 · 약관 변경 · 준거법 · 문의처. **② 배선** `vercel.json` rewrite 두 줄(`/privacy` → `/privacy.html` · `/terms` → `/terms.html`)을 SPA catch-all **앞**에 두었고(Expo 가 `public/` 를 `dist/` 로 그대로 복사), 기존 `/admin`·`/`·`/api/*` 라우팅은 그대로입니다. **③ 앱 안 링크** `src/utils/legal.js` 한 곳(주소·문구)을 ① ☰ 내 정보 발끝(버전 줄 아래 `개인정보처리방침 · 이용약관` 두 글자 링크, `testID` `menu-legal-privacy|terms`)과 ② 로그인 카드(`계속하면 릴스핀의 이용약관과 개인정보처리방침에 동의하는 것으로 봅니다`, `testID` `login-legal-consent`)가 함께 씁니다 — 웹은 같은 탭, 앱은 브라우저. **검증** `npm test` **ALL_TESTS_OK**(스모크 **820/820** · 신규 `test/legal-test.mjs` **48개** — rewrite 순서·문서 필수 고지·태그 균형·앱 링크 배선 · `npm run test:legal`) · `npm run export:web` 에러 0건(dist 에 두 html 복사 확인) · **라이브 390×844 iPhone UA 실측 28/28**(`reelpin.vercel.app`): `/privacy` 200 · h1·절 10개 · 가로 스크롤 0(390/390) · `/terms` 200 · 절 11개 · 가로 스크롤 0 · 발끝 `이용약관` 눌러 `/terms` 이동 · ☰ 내 정보 발끝 두 링크(y 815 한 줄) · 로그인 카드 동의 안내 · `개인정보처리방침` 눌러 `/privacy` 이동 · 콘솔·페이지 오류 0 · 데스크톱 1280 카드 640px · `/privacy.html`·`/terms.html`·`/admin`·`/` 모두 200. (검증 스크립트 `legal-verify/verify_live.py`, 스크린샷 `legal-verify/live-*.png`)
> **v2.34.0 (2026-11-21)** **📍 가게명 찾기 = 정확한 이름 → 내 위치에서 가까운 순 · 상세 시트는 헤더를 아래로 쓸어내려 닫기** — 상훈 님 요청 두 가지(`IMG_9273`·`IMG_9274`): "중복 명칭이 검색 될 때는 첫번째는 제일 정확한 명칭, 두번째는 나한테 제일 가까운 곳부터 상위에 노출 했으면 좋겠어" · "장소 상세 화면에서 헤더 부근을 아래로 쓸어 내리면 닫히게 해 줘". **① 정렬(`utils/placeRanking.js`)** — 후보를 **이름 정확도 등급**(완전 일치 0 → 검색어로 시작하는 지점명 1 → 부분 일치 2 → 무관 3)으로 나누고, 같은 등급 안에서 **Haversine 거리(m) 오름차순**으로 정렬합니다(카카오가 `sort=distance` 로 재 준 `distanceM` 이 있으면 그 값을 우선). 정확도가 다르면 **먼 곳이라도 정확한 이름이 먼저** 옵니다. 자르기(15곳)는 **정렬한 뒤**로 옮겨, 예전처럼 정확도 응답 순서에 밀려 정확한 이름이 합치기 단계에서 잘리지 않습니다. **② 내 주변 지점 끌어오기** — 위치를 알면 카카오에 **반경 20km `sort=distance`** 로 **한 번 더** 물어(`DIRECT_SEARCH_NEARBY_RADIUS_M`) 정확도 상위 15곳 밖에 있던 내 주변 지점을 합칩니다(같은 id·이름+80m 중복 제거). 위치는 ①지도 탭이 잡아 둔 현재 위치(`App` → `myCoords`) ②이미 허용된 브라우저 위치(`softCurrentPosition`, 권한 팝업 없음) 순서로 쓰고, 둘 다 없으면 예전처럼 정확도 순서로만 보여 줍니다. **③ 화면** — 결과 줄에 `· 내 위치에서 가까운 순`, 카드 주소 앞에 작은 거리 배지(`📍 450m`·`1.3km`)를 붙여 가까운 순서가 한눈에 보입니다(위치를 모르면 배지를 그리지 않음). **④ 상세 시트(`utils/sheetDismiss.js`)** — 시트 루트를 `Animated.View` 로 감싸 `translateY` 로 손가락을 따라 내려오게 하고, **헤더(핸들·가게 이름·✕)** 와 **본문이 스크롤 맨 위(`scrollTop 0`)일 때**의 세로 드래그를 `PanResponder` 로 받습니다. **96px 이상** 내리거나 **24px 이상 + 0.5px/ms 이상 플릭**, 또는 시트 높이의 40% 를 넘기면 **내려간 뒤 닫히고**, 모자라면 **스프링으로 제자리**(120~320ms). 움직임이 6px(본문 12px) 전에는 제스처를 잡지 않아 **✕ 탭·본문 스크롤은 그대로**이고, 웹 아이폰 사파리에서는 헤더에 `touch-action:none` 을 두어 브라우저 스크롤이 먼저 가로채지 않습니다. **검증** `npm test` **ALL_TESTS_OK**(스모크 **830/830** · 신규 `test/search-rank-test.mjs` **55개** — 등급·Haversine·`distanceM` 우선·정렬 안정성·15곳 자르기·20km 2차 조회·중복 합치기 · 신규 `test/sheet-dismiss-test.mjs` **28개** — 임계값·플릭·높이 40%·따라 내려가기·배선 · `npm run test:rank`·`test:sheet`) · `npm run export:web` 에러 0건 · **라이브 390×844 실측 31/31**(iPhone UA · 실제 터치 · geolocation = 인천 검단 당하동 `37.5828,126.7141` · `reelpin.vercel.app`): 배포본 `릴스핀 v2.34.0` → **`김밥천국`** 검색 → 15곳 전부 이름이 정확히 `김밥천국`, **4.1 → 4.7 → 5.1 → 5.1 → 8.6 → … → 33km** 오름차순(1위 경기 김포 4.1km) · **`명동칼국수`** → 이름이 정확히 `명동칼국수`인 **6.8km** 곳이 1위, 더 가까운 `명동칼국수샤브샤브 검단신도시점` **1.2km** 는 15위(정확도 우선) · **`버거리`** → **1.3(인천검단) → 7.9(청라) → 8.5(김포운양) → 8.5(삼산) → 9.9(부천시청) → …** 로, 예전 15곳 밖이던 내 주변 지점이 상위에 등장 · 요청 로그에 **정확도 조회 + `x=126.7141&y=37.5828&radius=20000&sort=distance` 2차 조회**가 실제로 나감 · 상세 시트 헤더를 실제 터치로 내리면 **top 118.2 → 255.3px 로 따라 내려온 뒤 닫힘**, 40px 만 내리면 **118.2 → 118.2** 로 제자리, ✕ 버튼·본문 맨 위 당기기도 그대로 동작. 콘솔·페이지 오류 0. (검증 스크립트 `scripts/verify_reelpin_v234.py` · `scripts/shot_reelpin_v234_top.py`, 스크린샷 `reelpin-verify-v2.34.0/`)
> **v2.33.4 (2026-11-18)** **✅ 저장 화면(`릴스·쇼츠로 찾기` · `사진으로 찾기` · `가게명 찾기`)에도 `가봤어요`** — 상훈 님 요청: "저장 화면(링크·사진·가게명)에도 가봤어요 추가". **① 카드** 결과 카드의 `저장할 분류` **바로 위**에 꾹 눌러 등록 시트·상세 시트와 같은 결의 ✅ `가봤어요` 카드(`src/components/VisitedToggleCard.js`) — 기본은 미체크(`가봤어요` · `다녀왔으면 눌러서 체크해 두세요` · `체크`), 누르면 **초록 박스 + `가봤어요 (방문 완료)` + `저장하면 방문 완료로 표시돼요` + `해제`**. 글은 세 화면이 `utils/longPressPlace.visitedToggleText` 한 곳을 쓰므로 문구가 갈라지지 않습니다. **② 여백** 카드가 스스로 위아래 **14px** 을 갖고, 바로 아래 분류 카드의 위 여백을 0 으로 두어 **카드 ↔ `저장할 분류` 사이 = 정확히 14px**(라벨까지는 35px = 14 + 카드 padding 10 + 칩 줄 위 10 + 글자선) — v2.33.3 에서 고쳤던 "붙는" 회귀를 되풀이하지 않습니다. **③ 저장** 저장 페이로드를 **`utils/saveResult.buildResultPins`** 한 곳으로 모아 **세 탭이 같은 규칙**을 씁니다. 체크하면 **이번에 저장하는 모든 핀**이 `visited: true` + `visitedAt`(한 묶음 같은 시각)로 저장되고, 한 묶음의 `id` 도 순번을 붙여 겹치지 않습니다(예전에는 같은 밀리초에 두 곳을 만들면 `id` 가 같아질 수 있었음). **④ 이미 지도에 있는 곳**을 체크해 저장하면 새 핀을 만들지 않고 **그 핀만 미방문 → 방문 완료**로 바꿉니다(`App.handleSavedMany` · 꾹 눌러 등록과 같은 결, 체크를 풀어 저장해도 기존 기록은 지우지 않음 · 토스트 `N곳은 가봤어요로 표시`). **⑤ 초기화** 새 링크 추출·가게명 검색·사진 분석을 시작할 때, 탭을 옮길 때, 저장한 뒤, 검색 레이어에서 넘어올 때 모두 미체크로 돌아갑니다. **검증** `npm test` **ALL_TESTS_OK**(스모크 **820/820** · 신규 `test/paste-visited-test.mjs` **26개** — visited/visitedAt·id 고유·탭별 링크/플랫폼/분류/메모·초기화 배선 · ssr-smoke v2.33.4 **10개** — 카드 렌더·배치·저장 페이로드·중복 표시) · `npm run export:web` 에러 0건 · **라이브 390×844 실측 25/25**(iPhone UA · 실제 터치 · `reelpin.vercel.app`): 배포본 `릴스핀 v2.33.4` → `+ 저장` → `가게명 찾기` → `"블루스모크"` → 결과 카드에 카드(top 290 · h 58 · 폭 322) **카드 아래 14px**·위 22px → 눌러서 `가봤어요 (방문 완료)` → 저장 → 상세 시트 `가봤어요 (방문 완료)` · 로컬 `visited:true`(`visitedAt 2026-11-18T14:06:49Z` · `platform: search`) → 지도 마커 `✓ 블루스모크` → 다시 검색하면 토글 미체크 → `베통 성수`를 **체크 없이** 저장(미방문) 후 다시 찾아 체크해 저장하면 **핀 6→6(새 핀 없음)** · 그 핀만 `visited:true` 로 바뀜. 콘솔·페이지 오류 0. (검증 스크립트 `scripts/verify_reelpin_v2334.py`, 스크린샷 `reelpin-verify-v2.33.4/`)
> **v2.33.3 (2026-11-18)** **📐 꾹 눌러 등록 시트 — `가봤어요` 카드와 `분류` 라벨 사이에 14px 여백** — 상훈 님 제보(화면 캡처 `IMG_9163`): `이 위치에 장소 등록` 시트에서 **✅ 가봤어요 카드 아래에 `분류` 라벨이 0px 로 딱 붙어** 있었습니다. **원인** 카드(`visitBtn`)는 `marginTop: 14` 만 있고 `marginBottom` 이 없는데, 바로 아래 분류 칩(`CategoryPicker` 는 `compact` 라 `wrapCompact: marginTop: 0`)은 위 여백이 0 이라 — 위(이름 칸 → 카드)는 14px 인데 아래(카드 → `분류`)만 **0px** 이었습니다. **고침** `visitBtn` 에 **`marginBottom: 14`** 를 더해, 같은 시트의 다른 구역(`section: marginTop 14` — `한줄 메모`·`컬렉션`)과 **같은 14px 간격**으로 맞췄습니다. 순서(이름 → 가봤어요 → 분류 → 한줄 메모)와 카드·칩 모양, 체크 동작은 그대로입니다. **검증** `npm test` **ALL_TESTS_OK**(스모크 **810/810** · v2.33.3 검사 3개 신규 — 카드 아래 여백 = 다른 구역과 같은 14px, 순서 유지, 버전) · `npm run export:web` 에러 0건 · **라이브 390×844 실측 12/12**(iPhone UA · 실제 터치 · `reelpin.vercel.app`): 배포본 `릴스핀 v2.33.3` → 꾹 누르면 등록 시트 → **카드 bottom 778.2 → `분류` 라벨 top 792.2 = 14.0px**(같은 시트 `한줄 메모` 라벨 앞 여백도 **14.0px**, 카드 위 여백도 **14.0px**) → 시트 끝까지 스크롤한 뒤에도 **14.0px 그대로**, 콘솔·페이지 오류 0. (검증 스크립트 `scripts/verify_reelpin_v2333.py`, 스크린샷 `reelpin-verify-v2.33.3/` — 수정 전후 비교 `live-00-before-after.png`)
> **v2.33.2 (2026-11-18)** **✅ 지도에서 꾹 눌러 등록할 때 `가봤어요` 체크도 함께** — 상훈 님 요청: "꾹 눌러서 등록할 때 '가봤어요' 체크도 같이 할 수 있게". **① 시트** `이 위치에 장소 등록` 의 `이름` 칸 아래에 상세 시트와 같은 결의 **✅ 가봤어요 카드** — 기본은 미체크(빈 체크박스 + `가봤어요` + `다녀왔으면 눌러서 체크해 두세요` + `체크`), 누르면 **초록 박스 + `가봤어요 (방문 완료)` + `저장하면 방문 완료로 표시돼요` + `해제`**, 새 자리를 꾹 누를 때마다 다시 풀립니다(`LongPressPlaceSheet` · 글은 `utils/longPressPlace.visitedToggleText`). **② 저장** `buildLongPressPin` 이 `visited` 를 핀에 담아 `visitedAt`(저장 시각)까지 채우고, 기존 저장 흐름(`App.handleSavedPlace` → `pushPinsToCloud` → Supabase `visited` 컬럼)을 그대로 타므로 로컬·클라우드에 모두 방문 완료로 남습니다. 저장 직후 열리는 상세 시트가 `가봤어요 (방문 완료)`(예: `2026.11.18 체크`)로 체크되어 있고, 지도 마커에도 `✓` 가 붙습니다. **③ 이미 저장한 자리**에 체크해 저장하면 새 핀을 만들지 않고 그 핀을 방문 완료로만 바꿉니다(체크를 풀어 저장해도 기존 기록은 지우지 않음). **검증** `npm test` **ALL_TESTS_OK**(스모크 807/807 · `test/longpress-test.mjs` 에 방문/미방문·visitedAt·`pinToRow`/`rowToPin` 검사 8개, `test/ssr-smoke.jsx` 에 시트 토글·위치·핀·버전 검사 7개 신규) · `npm run export:web` · **라이브 390×844 실측 20/20**(iPhone UA · 실제 터치 · `reelpin.vercel.app`): 배포본 `릴스핀 v2.33.2` → 꾹 누르면 토글 기본 미체크(`가봤어요` · aria-checked=false · 시트 y=253·h=591 로 화면 안) → 누르면 `가봤어요 (방문 완료)` · `해제` → 저장하면 시트가 닫히고 상세가 `가봤어요 (방문 완료)`(로컬 저장값 `visited:true` · `visitedAt 2026-11-18T13:27:31Z`) → 마커 `✓ 홍대놀이터` → 새 자리에서 토글 다시 미체크 → 체크 없이 저장하면 미방문(`visited:false`) → 같은 자리에 체크해 저장하면 핀 4→4(새 핀 없음) · 그 핀이 `visited:true`. 콘솔·페이지 오류 0. (검증 스크립트 `scripts/verify_reelpin_v2332.py`, 스크린샷 `reelpin-verify-v2.33.2/`)
> **v2.33.1 (2026-11-18)** **🎯 지도를 옮긴 뒤 꾹 누르면 그 자리 장소를 못 찾던 버그 수정** — 상훈 님 신고: "지도를 이동해서 꾹 누르면 그 장소 인식을 못하는거같아. 즉, 내 위치 반경 500미터 이내의 장소만 꾹 눌렀을 때 정확한 주소를 인식하여 불러오는거같아". **원인** 네이버 지도 v3 의 `projection.fromOffsetToCoord(p)` 는 지도 컨테이너의 픽셀이 아니라 `offset = 컨테이너 픽셀 − containerTopLeft` 인 **offset 좌표계**를 받는데(그 값은 지도를 끌 때마다 `panBy` 가 쌓아 둡니다), 컨테이너 픽셀을 그대로 넣어서 **옮기기 전 화면(마지막 줌 변경 시점) 자리**의 좌표가 나왔습니다 — 그래서 내 위치 근처에서만 주소가 맞고, 멀리 옮기면 엉뚱한 동네가 나왔습니다. **고침** 화면 한가운데 픽셀의 offset(`fromCoordToOffset(지도 중심)`) 을 기준으로 `누른 픽셀 − 화면 크기/2` 만큼만 옮긴 offset 을 넘깁니다 — 지도를 얼마나 옮겼든 **손가락 아래 자리 그대로**가 나옵니다(`naverCoordAtPress` · `utils/longPressPlace.pressOffsetPoint`). Leaflet 폴백(`containerPointToLatLng`)은 컨테이너 기준이라 그대로 정상임을 확인해 손대지 않았습니다. **검증** `npm test` **ALL_TESTS_OK**(스모크 800/800 · `test/longpress-test.mjs` 에 옮긴 지도 회귀 11개 신규 — SDK 의 `containerTopLeft` 누적까지 흉내 낸 모형에서 "예전 방식은 누른 자리에서 700px 밖, 고친 방식은 정확히 그 자리") · `npm run export:web` · **라이브 390×844 실측**(iPhone UA · 실제 터치): 홍대(내 위치)에서 지도를 옮기지 않고 꾹 누르면 핀이 손가락 아래(0.0px) · 주소 `마포구 동교동 193-1`(기존과 동일). 지도를 용산·이촌 쪽으로 옮긴 뒤 같은 픽셀을 꾹 누르면 **핀이 손가락 바로 아래(0.0px)** 에 찍히고 주소가 `서울 용산구 용산동5가 19-781` 로, 더 옮겨 누르면 `서울 용산구 한강로2가 312-3` ＋ 주변 3곳(화로가 34m · 산동 35m · 마포홍대포 신용산직영점 42m)으로 나옵니다. 수정 전 같은 조건에서 핀은 손가락에서 357.8px 떨어진 곳에 찍히고 주소는 `서대문구 연희동`(처음 화면 자리)이 나왔습니다. 콘솔·페이지 오류 0.
> 
> **v2.33.0 (2026-11-18)** **📍 지도에서 꾹 누르면 그 자리 장소 이름이 뜨고 바로 등록됩니다** — 상훈 님 요청: "지도상에서 꾹 누르면 해당 위치의 장소를 등록 하는 기능" · "꾹 누르면 해당장소의 장소명칭 나오면서 등록가능하게". **① 꾹 누르기(0.55초)** — 네이버 지도·Leaflet 폴백 **둘 다** 포인터 이벤트로 같은 규칙을 씁니다(`src/components/longPressGesture.js`): 손가락이 12px 넘게 움직이면(지도 끌기) 취소되고, 두 손가락(핀치)·핀 탭·줌 버튼은 그대로라 **기존 지도 조작을 방해하지 않습니다**. 꾹 누른 자리에는 **떨어진 핀(딥 틸 점 + 물결 + `여기`)** 이 찍혀 어디를 눌렀는지 한눈에 보이고, 시트를 닫으면 그 핀도 함께 지워집니다. **② 좌표 → 주소 + 주변 장소** — 새 서버 프록시 **`/api/reverse-place`**(카카오 키는 서버에만)가 `coord2address`(도로명·지번·**건물명**)와 반경 **60m** 업종 검색(**FD6 음식점 · CE7 카페 · AT4 관광명소 · CT1 문화시설**)을 **동시에** 불러 가까운 순으로 합쳐 줍니다(같은 장소 중복 제거 · 4초 타임아웃 · 하나가 실패해도 나머지로 답). **③ `이 위치에 장소 등록` 시트(높이 70% · 다른 레이어와 같은 다크 차콜 헤더, 부제 없음)** — 위쪽에 꾹 누른 자리의 **주소**와 `꾹 누른 자리` 칩, 그 아래 **주변 장소 3곳**(분류 색 점 · 업종 · `24m`). 한 줄을 누르면 이름·분류·전화·카카오 링크가 그대로 채워지고, 목록에 없거나 개인 장소면 **이름 칸에 직접 적어** 저장합니다. 분류(맛집·카페·가볼곳 또는 내 분류) · 한줄 메모 · **컬렉션**까지 고르고 **[내 지도에 저장]** — 저장은 App 의 기존 흐름(`handleSavedPlace`)이라 **중복 판정(이름+동네·placeId)·클라우드 동기화·토스트**가 그대로 동작합니다(이미 있는 곳이면 새 핀을 만들지 않고 그 핀을 열어 줍니다). **④ 지도도 함께 움직입니다** — 시트가 열리면 그 자리가 화면 위쪽(15%)에 오도록 지도를 옮겨, 시트에 가리지 않고 핀이 보입니다(네이버는 세계 좌표·2^zoom, Leaflet 은 project/unproject 로 같은 규칙). **⑤ 실패해도 저장은 됩니다** — 조회가 실패하면 `주변 장소를 확인하지 못했어요 · 이름을 직접 적어 저장할 수 있어요` + `[다시]` 를 보여 주고, 이름만 적으면 그 좌표에 핀이 꽂힙니다. **검증** `npm test` **ALL_TESTS_OK**(스모크 **799/799** · 신규 `test/longpress-test.mjs` **62개** — 꾹 누르기 판정·거리·이름/분류 제안·핀 만들기·API 5요청/합치기/실패·요청 경로) · `npm run export:web` 에러 0건 · 로컬·라이브 390×844 **실제 터치**로 꾹 눌러 주소·주변 장소·저장·직접 입력·팬 취소까지 확인.
> **v2.32.2 (2026-11-18)** **🧹 레이어 팝업 헤더의 부텍스트 전부 제거 — 제목 + ✕ 만** — 상훈 님 요청: "레이어 팝업에 있는 그런 텍스트들은 다 빼자". **검색(`내 핀 N곳에서 찾기 · …`) · 알림 모음(반경 안 N곳) · 목록 보기(저장한 곳 N곳 · …) · 내 정보/☰ 메뉴(계정 · 동기화 · 설정 · 서브 페이지 안내) · 제안·버그 제보 · 기획전·공유 컬렉션 미리보기(배지 · N곳) · 저장 화면(릴스·쇼츠 링크…) · 인앱 매장 정보(동네 · 네이버 플레이스)** 의 헤더 보조줄을 **아예 그리지 않습니다** — `LayerSheet`·`OverlayHeader` 에서 `sub` 슬롯 자체를 없앴습니다(다시 생길 수 없게). **장소 상세 시트(`PinDetailSheet`)의 분류·주소·영업시간·한줄 메모 등 본문 정보는 그대로**입니다. **함께 ①** 🔔 반경 500m 알림 토스트 `GEOFENCE_TOAST_MS` 를 **3.2초 → 6초**로 연장(상훈 님: "3.2초는 너무 빨리 사라져서"). **함께 ②** `내 컬렉션` 위에 **📢 광고(스폰서) 배너 슬롯** 신설 — `SHOW_CURATED_FEED`(기획전)는 `false` 그대로 두고 `SHOW_AD_BANNER = true` 로 배너만 노출합니다. `/admin` `📌 기획전·배너` 에서 켠 배너가 그 자리에 뜨고(App 은 배너를 **항상** 조회), 켜 둔 배너가 0개면 `AD · 스폰서 배너 영역` 점선 슬롯이 자리를 지킵니다. **검증** `npm test` **ALL_TESTS_OK**(스모크 767/767 · `v2.32.2` 검사 신규) · `npm run export:web` · 라이브 390×844 캡처.
> **v2.32.1 (2026-11-18)** **🙈 컬렉션 탭은 `내 컬렉션`만 — 운영자 추천 · 기획전 피드 숨김(스위치 한 줄)** — 상훈 님 요청: "컬렉션 탭에서는 내 컬렉션만 보이게, 운영자 추천·기획전은 숨겨 줘". `src/screens/CollectionsScreen.js` 에 **`export const SHOW_CURATED_FEED = false;`** 한 줄을 두고 **사진형 포스터 카드 · ⚡ 빠른 테마 칩 · 📌 슬림 배너**를 그리지 않습니다(테마 칩은 계산도 하지 않고, App 은 `fetchPublicBanners`/`fetchPublicCurated` 를 **부르지도 않습니다** — 헛된 요청·로딩 없음). 지운 코드가 아니라 **스위치로 감싼 것**이라 `true` 로 바꾸면 그대로 돌아옵니다. **`/admin` 의 `📌 기획전·배너` 탭(등록·수정·켜기/끄기)과 DB·API, `?col=` 로 받은 공유 컬렉션 미리보기·[내 지도에 한 번에 담기], 내 컬렉션 [공유] 링크는 100% 그대로**입니다. **검증** `npm test` **ALL_TESTS_OK**(스모크 **759/759** · `v2.32.1` 검사 12개 신규 — 숨김 상태 렌더에 포스터·칩·배너가 없고 `내 컬렉션`만 남는지, /admin·공유가 그대로인지) · `npm run export:web` · 라이브 `https://reelpin.vercel.app` 390×844 확인.
> **v2.32.0 (2026-11-18)** **🖼️ 컬렉션 탭을 사진형 큐레이션 피드로 — 매거진형 포스터 카드 · ⚡ 테마 칩 · 📌 한 줄 배너 · 어드민 썸네일** — 상훈 님 요청: 컬렉션 탭·`/admin` `📌 기획전·배너` 를 `IMG_9129` 처럼 **군더더기 걷어낸 사진 위주 화면**으로. **① 운영자 추천 · 기획전 = 사진형 포스터 카드** — 글자 위주 박스 카드 대신 **썸네일(142px 폭 · 156px 높이 · 라운드 16) + 배지 + 2줄 굵은 제목 + 한 줄 부제(`3곳 · 경복궁 외`)** 의 세로 카드를 좌우로 넘겨 봅니다(390px 에서 **2.46장**이 보여 스와이프가 바로 눈에 띔 · `snapToInterval` 로 한 장씩). 사진 주소(`imageUrl`)가 없으면 **기획전 포인트 색 + 큰 이모지로 그린 기본 커버**로 비지 않게 그리고, 카드를 누르면 장소 미리보기 → **[내 지도에 한 번에 담기]**. **② ⚡ 빠른 테마 칩** — 흰 알약(테두리 `#E5E7EB` · radius 999)을 **최대 6개 = 두 줄**로. 운영자가 정한 칩 이름(`chip`)을 쓰고, 없으면 **제목 앞 두 낱말**(`서울 도심 산책 코스` → `서울 도심`)로 줄이며, 누르면 그 기획전의 장소가 열립니다. **③ 📌 슬림 배너** — 맨 위 큰 배너 카드를 걷어내고 **아래쪽 한 줄 슬림 슬롯**(배지 · 제목 + 흐린 부제 인라인 · 링크가 있으면 화살표)으로. 순서는 **포스터 → 테마 칩 → 슬림 배너 → 내 컬렉션**. **④ `/admin` · `📌 기획전·배너`** — `새 기획전`/`기획전 수정` 모달에 **썸네일 이미지 URL(500자)** 과 **빠른 테마 칩 이름(10자)** 입력 + **앱과 같은 포스터 카드·칩 미리보기**, `새 배너` 모달에는 썸네일 이미지 URL + 한 줄 미리보기. 켜기/끄기 저장에도 `imageUrl`·`chip` 을 함께 보내 사진이 지워지지 않습니다. **⑤ DB** — `supabase/curation.sql` 에 **`alter table … add column if not exists image_url / chip`**(다시 실행해도 안전)와 공개·어드민 함수의 `imageUrl`·`chip` 반환/저장, 예전 저장 함수 시그니처 `drop` → 새로 생성(PostgREST 가 두 함수 중 고르지 못하는 문제 방지). **아직 열이 없는 DB 에서도 관리자 저장이 막히지 않게** 서버가 `PGRST202` 를 받으면 **예전 인자로 한 번 더 저장**하고 화면에는 “사진은 DB 준비 후 저장됩니다”라고 알립니다. **검증** `npm test` **ALL_TESTS_OK**(스모크 747/747 · `v2.32` 검사 17개 + curation 테스트 26개 신규) · `npm run export:web`.
> **v2.31.1 (2026-11-18)** **🎨 컬렉션 탭 다듬기 — 기획전 제목 크기 통일 · `1개` 개수 삭제 · 좌우 스와이프 · `· N곳 담김` 삭제** — 상훈 님 피드백 `IMG_9128` 그대로: `"1) 폰트 크기를 \"내 컬렉션\" 크기와 동일하게 해줘 2) 1개 라는 개수 텍스트는 빼주고, 좌우 스와이프 가능하게 해줘 3) 내 컬렉션 에서는 2곳 담김 이라는건 빼줘"`. **①** `운영자 추천 · 기획전` 제목이 `내 컬렉션`과 **같은 `styles.title`**(19px · 800 · -0.4)을 쓰도록 통일 — 렌더 결과 두 제목의 스타일 클래스가 완전히 같습니다. **②** 제목 오른쪽 `1개` 개수 텍스트와 그 스타일(`sectionCount`)을 삭제. **③** 기획전 카드 줄은 가로 `ScrollView`(스크롤바 숨김 · `flexGrow:0` · 넘친 카드는 옆으로 밀어서) — 카드가 2개 이상이면 좌우 스와이프. **④** `내 컬렉션` 아래 요약은 `2개 컬렉션 · 2곳 담김` → **`2개 컬렉션`**. **검증** `npm test` **ALL_TESTS_OK**(스모크 731/731 · `v2.31.1` 5개 검사 신규) · `npm run export:web`.
> **v2.31.0 (2026-11-18)** **🗂️ 컬렉션 기획전·공유 + 📌 어드민 배너 관리** — 상훈 님 요청 `"컬렉션 탭에서 내 컬렉션을 자랑(공유)할 수 있게, 운영자는 기획전·스폰서 배너를 올리고 /admin 에서 관리"`. **① 컬렉션 탭 맨 위 📌 배너 슬롯** — 켜 둔 배너(제목·부제·`기획전`/`스폰서` 배지·선택 링크)를 가로 스크롤 카드로 보여 주고, **켜 둔 배너가 없으면 영역 자체를 그리지 않습니다**. 링크는 `http(s)` 만 엽니다. **② 🗂️ 운영자 추천 · 기획전** — 기획전 카드(이모지·배지·스폰서 표기·`N곳`·장소 미리보기)를 누르면 **같은 LayerSheet 틀의 미리보기**가 열리고, **[내 지도에 한 번에 담기]** 로 중복 없이 담깁니다 — 이미 저장한 곳(이름+200m·같은 placeId)은 새 핀을 만들지 않고 그 핀을 컬렉션에 넣으며, 담은 핀은 **같은 이름의 컬렉션**으로 묶입니다(없으면 새로 생성). **③ 🔗 내 컬렉션 공유(자랑하기)** — `[공유]` 가 스냅샷을 Supabase 에 저장하고 **`https://reelpin.vercel.app/?col=<shareId>`** 링크를 만들어 공유 시트/클립보드로 건넵니다. 받는 사람은 링크만 열면 **공유받은 컬렉션 미리보기**(제목·설명·장소 목록)를 보고 `[내 지도에 담기]` 를 누를 수 있습니다(서버 저장이 안 되면 기존 `?share=` 링크로 조용히 대체). 공유 스냅샷에는 **이름·분류·동네·주소·좌표만** 담고 한줄 메모·전화번호는 보내지 않습니다. **④ 🛡️ `/admin` 5번째 탭 `📌 기획전·배너`** — 배너 **만들기·수정·켜기/끄기·삭제**(제목·부제·배지·링크·순서), 기획전 **만들기·수정·켜기/끄기·삭제**(제목·설명·스폰서·배지·이모지·색·순서·장소)이며, 장소는 **저장된 핀에서 검색해 고르거나 직접 추가**(좌표 비우면 지도에 안 찍힌다고 표시)할 수 있습니다. **⑤ DB (`supabase/curation.sql`)** — 같은 프로젝트(`zdcdvjlssncsawpqsjwe`)에 `reelpin_banners` · `reelpin_curated_collections` · `reelpin_shared_collections` 테이블(RLS 켜고 **정책 없음** = 표 직접 접근 차단), 공개 함수 4개(`reelpin_public_banners` · `reelpin_public_curated` · `reelpin_share_collection` · `reelpin_shared_collection`)와 어드민 함수 6개(`reelpin_admin_banners|save_banner|delete_banner|curated|save_curated|delete_curated`) — 모두 `auth.jwt()` 로 관리자를 **DB 안에서 다시** 확인하고 service_role 키는 쓰지 않습니다. **⑥ 첫 화면 확인용 예시** — SQL 을 실행하면 테이블이 **비어 있을 때만** 배너 1개(`서울 도심 산책 코스`)와 기획전 1개(경복궁·광화문광장·청계광장)가 들어가, 붙여넣기 한 번으로 컬렉션 탭에서 바로 보입니다(지우기는 `/admin` → `📌 기획전·배너`). **검증** — `npm test` **ALL_TESTS_OK**(스모크 723/723 · 신규 `test/curation-test.mjs`) · `npm run export:web` 에러 0건.
> **v2.30.0 (2026-11-18)** **📍 상세 시트 상단의 `카카오` · `네이버` 배지가 곧 지도 링크 — 하단 보조 칩 삭제** — 상훈 님 요청 `"상단 카카오·네이버 배지를 누르면 각 지도로 열리게, 하단 칩은 없애 줘."`. **① 상단 배지가 눌립니다** — 영업 상태 줄 바로 아래의 작은 브랜드 배지 두 개(`[카카오 ↗]` 노랑 `#FEE500` · `[네이버 ↗]` 초록 `#03C75A`)를 `Pressable` 로 바꿔, 누르면 `handleMap('kakao'|'naver')` → `openMap(pin, provider)` 로 각 지도 앱(웹은 새 창)을 엽니다. 크기는 **글자 9px·높이 19px·라운드 5px** 로 작게 유지하고, 오른쪽에 **9px `open-outline`**(앱 밖으로 나감) 아이콘만 붙였습니다. **② 영업시간이 없어도 늘 보입니다** — `⚪ 영업시간 미확인` 인 매장이나 출처(`providers`)가 없는 사진 저장 핀에서도 두 배지는 그대로 보이고 그대로 눌립니다(`otherProviders` 로 카카오·네이버 외 출처만 뒤에 회색 배지로 덧붙임). **③ 하단 칩은 완전 삭제** — `exitRow`/`exitChip`/`exitDot` 스타일과 JSX 를 모두 지워, 바닥에는 **`🗺️ 지도에서 보기`(다크 차콜 · 높이 46)** 와 **`핀 삭제`** 만 남았습니다. `accessibilityLabel`(`카카오맵 열기` · `네이버지도 열기`)과 `testID`(`pin-open-kakao` · `pin-open-naver`)는 그대로라 기존 습관·자동 검사가 깨지지 않습니다. 390×844 실측 상단 배지 `20,260 46×19` / `70,260 46×19` (한 줄 · `elementFromPoint` = 자기 자신), 영업 상태 줄 아래 **260**, `가봤어요` 위 **289**, `지도에서 보기` 아래엔 `핀 삭제` 뿐(다른 버튼 0개). **검증** — `npm test` **2437건 통과**(스모크 702/702 · ALL_TESTS_OK) · `npm run export:web` 에러 0건 · 실서버 `VERIFY_OK 16/16` · 콘솔 오류 0 · 두 배지 모두 실제로 카카오맵(`map.kakao.com/link/search/…`)·네이버지도(`m.map.naver.com/appLink.naver…`)를 새 창으로 열었습니다.
> **v2.29.0 (2026-11-18)** **🧭 상세 시트의 `네이버지도` · `카카오맵` 을 조용한 보조 칩으로** — 예전엔 `#03C75A` 초록 · `#FEE500` 노랑의 **꽉 찬 큰 버튼(높이 44 · 14px 굵은 글씨)** 이 `🗺️ 지도에서 보기`(다크 차콜)와 **같은 무게**라, 앱 **밖으로 나가는** 동작이 주 동작처럼 보였습니다. 이제 `지도에서 보기` 아래에 **높이 32 알약 칩** 두 개(`바탕 #F3F4F6 · 테두리 #E5E7EB · 11.5px 회색 글씨 · 999 라운드`)만 조용히 놓고, 칩 안에는 **작은 브랜드 글자 배지(N 초록 · K 노랑, 15px)** 와 **바깥으로 나감을 알리는 10px 아이콘** 하나만 남겼습니다. 순서는 **주 동작(지도에서 보기) → 보조 칩 → 핀 삭제** 그대로이고, `accessibilityLabel`(`네이버지도 열기` · `카카오맵 열기`)·`handleMap`·`openMap` 동작은 손대지 않았습니다(`testID` `pin-open-naver` · `pin-open-kakao` 추가). 390×844 실측 칩 `20,751 109×32` · `135,751 98×32` · `지도에서 보기 20,697 350×46`, 둘 다 `elementFromPoint` 가 자기 자신(가려짐 0). **검증** — `npm test` **2432건 통과**(스모크 697/697) · `npm run export:web` 에러 0건 · 실서버 `VERIFY_OK 16/16` · 콘솔 오류 0 · 두 칩 모두 실제로 카카오맵·네이버지도로 나감(새 창 주소 확인).
> **v2.28.0 (2026-11-18)** **🫥 상세 시트·레이어가 열리면 하단 탭바를 숨김 · 🔔 반경 500m 알림은 3초 한 줄 토스트** — 상훈 님 요청 `"핀 상세 시트를 열면 하단 탭바가 바닥 버튼(지도에서 보기 · 네이버지도 열기 · 카카오맵 열기) 위에 떠 있어요"` · 결정 `"큰 배너 대신 3초짜리 한 줄 토스트 + 헤더 🔔 뱃지만"`. **① 하단 탭바** — `TabBar` 를 **조건부로만 그립니다**(`src/utils/tabBarVisibility.js`). 장소 상세 시트(`PinDetailSheet`) · 목록 보기 · 새 컬렉션 시트 · 🔍 검색 · 🔔 알림 모음 · ☰ 메뉴 · 💬 제보 중 **하나만 열려 있어도 알약이 사라지고**, 닫으면 지도·저장·컬렉션 화면에서 그대로 돌아옵니다. 지도 탭이 아닐 때는 남아 있는 `selectedPinId` 로 숨기지 않습니다. 탭바가 없어져 상세 시트 본문 끝 여백도 76px → **28px**(`paddingBottom`)로 정리했습니다. **② 반경 500m 알림** — 지도를 덮던 큰 카드(`GeofenceBanner`, 스와이프 닫기 · 영업 상태 뱃지)를 **지도에서 걷어냈습니다**. 위치가 잡히거나 반경 500m 안에 저장한 곳이 생기면 **상단 분류 칩 바로 아래 한 줄 토스트** `● 반경 500m 안에 N곳 있어요 [보기]` 가 **3.2초** 떴다 사라지고(같은 묶음은 세션에 한 번, `[내 위치]`를 누르면 다시), 계속 남는 표시는 **헤더 🔔 숫자 뱃지** 하나입니다. `[보기]` 는 알림 모음을 엽니다. 좌하단 🎛·우하단 `내 위치` 버튼과 겹치지 않고(390×844 실측 토스트 `82,121 · 226×42` · 두 버튼 `706~752`), `[내 위치]` 를 눌러도 `주변 500m` 패널을 저절로 열지 않아 지도가 가려지지 않습니다. **검증** — `npm test` **2424건 통과**(스모크 689/689 · ALL_TESTS_OK) · `npm run export:web` 에러 0건 · 390×844 실서버 검증 스크린샷 10장.
> **v2.27.0 (2026-11-18)** **🎨 브랜드 색을 코랄 → 딥 틸 `#0D9488` 로 통일** — 상훈 님 `"우리 아이덴티티 색상을 아예 바꿔보는건 어떨까?"` · `"캐치테이블이랑 색상이 좀 유사해보이네"`. 홈화면 아이콘(1024) · PWA 아이콘(512·192·180) · `manifest.theme_color` · 앱 안 포인트 색(`colors.brand`)까지 **딥 틸 하나**로 맞췄습니다. **① 토큰** — `theme.js` 에 `brand`(#0D9488) · `brandDark`(#0F766E) · `brandSoft`(#E6F7F5) · `brandSoft2`(#CCFBF1) 를 두고, 화면 26개 파일의 `colors.coral*` 참조를 `colors.brand*` 로 정리(예전 이름은 같은 값을 가리키는 **호환 별칭**으로 유지). **② 분류 색** — `맛집` 코랄 → **딥 틸**, `카페` 민트 → **앰버 `#D97706`**(민트 #14B8A6 은 딥 틸과 거의 같은 색이라 지도에서 구분되지 않음), `가볼곳` 블루 그대로. `가봤어요` 초록은 `#0FA968` → **`#16A34A`**(딥 틸과의 RGB 거리 38 → 64). 섞인 클러스터 헤일로는 코랄 대신 **슬레이트 그레이 `#64748B`**. **③ 아이콘** — 딥 틸 바탕 + 흰 위치 핀(핀 구멍도 딥 틸), 안드로이드 adaptive 아이콘은 **핀만 남긴 투명 PNG** + 배경 `#0D9488`. **검증** — `npm test` **2428건 통과**(스모크 690/690 · ALL_TESTS_OK), `npm run export:web` 에러 0건, `dist/index.html` 의 `theme-color` = `#0D9488`.
> **v2.26.0 (2026-11-17)** **📸 사진으로 찾기: 지역 필터·간판 숫자 보존·사진 위치 반영** — 상훈 님 제보. 영등포 `3일 한우국밥` 간판 사진을 올렸는데 AI 가 `한우국밥` + `영등포로36길` 로 읽고, `영등포로36길 한우국밥` 검색이 0건이 되자 **지역어를 무시한 전국 결과**(경주 `고유한우국밥` · 평택 `장수본가해장국` · 일산 `참숯한우천국`)가 후보 1~3위로 떴습니다. **① 지역어 검증** — 사진/영상에서 읽은 도로명·세부 지명에서 **핵심 구·동**(`영등포로36길` → `영등포`, `강남대로` → `강남`, `성수동2가` → `성수동`)을 뽑아 검색어를 `지역+상호 → 핵심지역+상호 → 상호` 순서로 다시 만들고(`geminiQueryList`), 후보 주소·동네가 그 지역과 **전혀 맞지 않으면 걸러냅니다**(`candidateInArea`/`splitCandidatesByArea`). 지역 안에서 하나도 못 찾으면 **타지역 결과를 띄우지 않고** 사진에서 읽은 상호를 좌표 없는 후보로 남깁니다. **② 간판 숫자 보존** — 사진 분석 프롬프트(`api/gemini.js`)에 *숫자·기간이 붙은 상호는 떼지 말고 통째로(`3일 한우국밥`·`24시 국밥`·`1988`)*, *흐리거나 가장자리에 작게 붙은 숫자도 읽기*, *스크린샷 안의 매장 사진을 우선 읽기*, *도로명까지 area 에* 규칙을 넣었습니다. **③ 사진 위치 활용** — 촬영 위치(EXIF GPS)를 원본에서 먼저 읽고(`readExifGps`), 없으면 **이미 허용된** 브라우저 위치만 조용히 씁니다(권한 팝업 없음, `softCurrentPosition`). 위치를 알면 후보마다 거리를 계산해 **1km 이내 +0.06 · 3km +0.04 · 20km +0.02 · 그 밖 −0.04** 가중치를 주고, 지역 안에서 못 찾았을 때는 카카오 `sort=distance&x&y&radius=5000` 으로 **찍은 자리 5km 안**을 한 번 더 찾습니다(`/api/kakao-local` 이 `x·y·radius·sort` 를 전달). **④ 실측(실서버 API)** — `영등포로36길 한우국밥` → 5건 전부 지역 불일치로 제외 → `영등포 한우국밥` → **`3일한우국밥`(영등포로 204) 1위** · `한우국밥`+위치 → **29m 거리 1위**. 테스트 **26개 추가**(`npm test` 690/690), `npm run export:web` 통과.
> **v2.25.0 (2026-11-17)** **🗺️ 장소 상세 `지도에서 보기` 버튼** — 상세 시트에서 앱 **안의** 지도로 바로 넘어갑니다. `매장 정보 보기` 아래 · `네이버지도 / 카카오맵 열기` 바로 위에 **다크 차콜 버튼**을 두고(`🗺️ 지도에서 보기` + `상세를 닫고 이 위치로 지도를 옮겨요`), 누르면 **①** 상세 시트와 앞서 떠 있던 레이어(🔍 검색 · 🔔 알림 · ☰ 메뉴 · 💬 제보 · 📋 목록)를 함께 닫고 **②** 지도 탭으로 돌아가 **③** 그 핀 좌표로 중심·줌을 맞춥니다(`setFocus` → 줌 **16 이상**, 부드럽게 0.5초). 분류·검색·방문·컬렉션 필터에 가려진 장소에서 눌렀다면 **필터는 건드리지 않고 그 핀만** 지도에 함께 띄웁니다. 입력 중이던 한줄 메모는 닫기 전에 자동 저장되고, 마지막에 `○○ 위치로 지도를 옮겼어요` 토스트가 뜨니다.
> **v2.24.0 (2026-11-17)** **📋 목록 보기: 닫아도 보던 지도 그대로 · 시트 안 `지도 보기` 버튼 제거** — 상훈 님 요청 두 가지. **①** 목록 보기를 닫으면 지도가 **전국으로 튀던** 문제를 고쳤습니다. 원인은 `MapScreen` 의 `toggleView` 가 목록을 닫을 때(v2.6) 보이는 핀 **전체에 `fit` 을 다시 걸던 것** — 지도는 목록 레이어 뒤에 그대로 살아 있는데, 닫는 순간 `fitBounds` 가 한 번 더 돌아 사용자가 확대해 보던 동네가 사라졌습니다. 이제 닫을 때는 **화면만 지도로 되돌리고**(`setView('map')`) 지도의 중심·줌은 **손대지 않습니다**. 목록에서 **특정 장소를 눌러 이동하는 경우만** 예외로 그 핀으로 확대합니다(`openPinFromList` → `focus`). **②** 목록 시트 헤더의 **`지도 보기` 버튼을 없앴습니다** — 시트 헤더 `✕` 나 바깥(딤) 탭을 누르면 바로 지도로 돌아가므로 같은 일을 하는 버튼이 둘이었습니다. 요약 줄(`4곳 · 최신순`)은 그대로 남습니다.
> **v2.23.0 (2026-11-17)** **💬 제안 · 버그 제보 게시판 · 어드민 `제보` 탭** — 상훈 님 요청 "제안/버그 제보 게시판 있으면 좋겠다". **① 게시판**: 내 정보(☰ 시트) 의 **앱 정보 바로 아래 `제안 · 버그 제보`** 행을 누르면, 다른 레이어 팝업과 **같은 틀(`LayerSheet`, 높이 86% · 다크 차콜 헤더)** 의 게시판이 열립니다 — **💡 기능 제안 | 🐛 버그 제보** 2탭, **최신순 | 공감순**, 카드마다 **상태 배지(접수됨/반영됨/수정됨) · 작성자 · 상대 시각 · 앱 버전 · 👍 공감**. **✍️ 글쓰기**는 제목 2~80자 · 내용 5~1200자 · 닉네임(로그인하면 이름이 미리 채워지고 비우면 `익명`) · **30초 연속 작성 쿨다운**이며 앱 버전(`2.23.0`)이 자동으로 붙습니다. 공감은 기기마다 한 번입니다. **② DB**: 같은 Supabase 프로젝트(`zdcdvjlssncsawpqsjwe`)에 `public.reelpin_feedback` — 공개 읽기 + 공개 쓰기(`likes=0` · `status='open'` · 길이 제한을 **DB RLS 가 강제**), 수정·삭제 정책 없음, 공감은 `increment_reelpin_feedback_like` RPC 로만 +1, `user_email` 은 **컬럼 권한에서 빠져** 공개 조회에 나가지 않습니다(`supabase/feedback.sql`). **③ 어드민** `/admin` 에 4번째 탭 **`제보`** — 유형(전체/제안/버그)·상태(전체/접수됨/반영됨/수정됨) 필터, 글마다 **상태 변경**(접수됨 ↔ 반영됨 ↔ 수정됨)과 **확인 모달 후 삭제**, `?preview=1` 모의 데이터. 권한은 기존과 같이 서버(`/api/admin`)와 DB 함수(`auth.jwt()`)가 두 번 확인합니다.
> **v2.22.0 (2026-11-17)** **🔍 추출 로직 전체 점검 (Precision-first)** — 상훈 님 제보 `"이 영상만 고쳐서 될 건 아닌거 같고, 전체적인 로직 점검을 1번 해 봐야 될 거 같애"`. 쇼츠 제목 `닭 1마리 80,000원?! 솥뚜껑 닭볶음탕?!` 에서 **`1마리`·`솥뚜껑`·`닭볶음탕`·`인스타`·`휴가` 같은 메뉴·수량·수식어·채널명**이 검색어가 되어 **충남 공주의 다른 가게(`솥뚜껑매운탕`)** 가 저장되던 문제를 뿌리부터 고쳤습니다. 이제 검색어를 **상호 근거 유무**로 나눠(`classifyQuery`) — **①** 상호로 쓸 만한 낱말이 있는 검색어만 지도 1위를 믿고, **②** 지도가 돌려준 이름이 그 상호와 **맞지 않으면**(`candidateMatchesQuery`) 저장하지 않고 **Gemini 영상 분석**(`gemini-3.5-flash-lite`)으로 넘어갑니다. **③** 작성자가 적은 **명확한 상호 표기(`📍`·`상호:`·`[가게]`)** 가 있으면 그대로 신뢰해 **AI 없이 0.5초대**에 끝나고, **④** AI 도 못 찾으면 엉뚱한 가게를 저장하는 대신 **`가게 이름 없이 “가평 솥뚜껑 닭볶음탕” 으로 찾은 비슷한 곳이에요 · 저장 전에 확인해 주세요`** 라고 밝힌 채 보여 줍니다. **⑤** 업로더 **고정댓글은 설명글과 같은 '강한 근거'**, 시청자 댓글은 **이름이 똑같을 때만** 쓰는 약한 근거로 분리했고, **⑥** 채널 이름(`미니로운생활`)은 상호에서 빼고, **⑦** `동대문`·`쌍문`·`이문` 같은 **동네 이름 60여 곳**을 지역으로 인식해 `동대문디자인플라자` 같은 오탐을 막았습니다. **실서버 검증(390×844)**: `994t_EyrIiA` → **산골농원(가평)** · `LPLE_SH2b9U` → **착한부대찌개(쌍문동)** · `2QZPPEle9IY` → **엄마손횟집(연동, AI 없이 즉시)**
> > **v2.21.0 (2026-11-17)** **🛡️ 어드민(/admin) · 가게명 찾기 15곳 · `1마리` 오탐 수정 · 알림 모음 헤더 · 링크 입력 ✕** — 상훈 님 요청 다섯 가지. **① 어드민**: `https://reelpin.vercel.app/admin` 에 **회원·장소·지표 관리 화면**(데스크톱 왼쪽 내비 / 390px 상단 탭). `📊 대시보드`(전체 회원·최근 7일 신규·전체 핀·오늘 추가 핀 + **인기 장소 TOP 10**), `👥 회원 관리`(닉네임·이메일·가입 경로·가입일·최근 로그인·핀 수·플랜, 검색, **무료↔프로 변경**, 확인 모달 후 삭제), `📍 장소 관리`(전체 핀·주소·분류·소유자·가봤어요·저장일, 검색·분류 필터, 상호·분류 수정, 확인 모달 후 삭제). 권한은 **서버(`/api/admin`)가 Supabase `auth/v1/user` 로 토큰을 검증**하고 관리자 이메일(`andy.leesh33@gmail.com`·`shhy@kakao.com`·`ADMIN_EMAILS`)만 통과(미인증 401·비관리자 403). DB 접근은 **관리자 본인 토큰 + anon key 로 RPC(`reelpin_admin_*`)만** 호출하며, 함수가 `auth.jwt()` 로 한 번 더 확인합니다 — **service_role 키는 어디에도 쓰지 않습니다**(`supabase/admin.sql` 한 번 실행). 어드민 진입점은 ☰ 메뉴에 **관리자 계정으로 로그인했을 때만** 보입니다. **②** 가게명 찾기 결과를 **최대 15곳**까지(카카오 `size=15`, 네이버는 규격 상한 `display=5`). **③** `닭 1마리 80,000원?!` 같은 제목에서 **숫자+수량·가격 토큰(`1마리`·`2인분`·`80,000원`)을 상호·검색어로 쓰지 않습니다**(`광어1마리15000원` 오탐 수정) — 상호가 없으면 Gemini 영상 분석 폴백. **④** 알림 모음 레이어 팝업 헤더의 **🔔 이모지를 제거**하고 `알림 모음` 텍스트만. **⑤** 릴스·쇼츠 링크 입력칸에 **✕ 한 번에 지우기** 버튼.
> **v2.20.2 (2026-11-17)** **🍜 빈 국수 배너 미노출 · 토스트 위치 · `내 장소 검색` · 클러스터 22px** — 상훈 님 요청 네 가지를 그대로 반영했습니다. **①** 가게명 찾기 결과에서 유튜브 썸네일·올린 사진 같은 **실제 사진이 없으면 상단 큰 배너(베이지 타일 + 🍜)를 아예 그리지 않습니다** — 사진이 있는 결과(릴스 썸네일·사진으로 찾기)에서는 예전처럼 사진 배너가 그대로 나옵니다. **②** `지도에 핀을 꽂았어요` 토스트가 **핀 상세 시트의 분류 색 헤더와 겹치던 문제** — 시트가 열려 있으면 시트 높이(86%)를 계산해 **헤더 바로 아래(390×844 실측 top 200px)** 에 띄웁니다(헤더 끝 188.2px + 11.8px). **③** 헤더 돋보기 팝업 타이틀을 **`내 장소 검색`** 으로. **④** 지도 핀 클러스터 기준을 **46px → 22px** 로 줄여, **핀 동그라미(18px)가 거의 완전히 포개진 경우에만** `2` 로 묶고 조금만 떨어져 있으면 각자의 핀 + 이름 라벨로 보입니다.
> **v2.20.1 (2026-11-17)** **✅ 핀 위 초록 체크 배지 제거 · 로그아웃은 `게스트` · Apple 로그인 `준비 중`** — 상훈 님 요청 세 가지를 그대로 반영했습니다. **①** 지도에서 `가봤어요` 핀의 **동그라미 오른쪽 위 초록 원형 `✓` 배지**를 없애고, **아래 가게 이름 라벨의 초록 글씨 · 초록 테두리 · `✓ `** 만 남겼습니다(웹 네이버지도·Leaflet·네이티브 도식 지도 모두). **②** 로그아웃 상태인데 「내 정보」 상단에 `이상훈 / @odol` 이 뜨던 문제 — 원인은 `App.js`·`MenuDrawerModal.js` 가 `cloudUser` 가 없을 때도 기본값 `'이상훈'`·`'odol'` 을 넘기던 것이었습니다. 이제 이름의 출처는 **로그인한 계정 하나**뿐이라 로그아웃이면 **`게스트` + `로그인하면 핀이 클라우드에 동기화돼요`**(사람 아이콘 아바타, 플랜 칩 숨김), 로그인하면 **실제 계정 이름·이메일 앞자리 핸들**이 뜹니다. **③** 카카오 로그인은 연동이 끝나 정상 동작하지만 **Apple 로그인은 유료 Apple Developer 계정(연 129,000원) 전까지 보류** — Apple 버튼은 **흐리게 + `준비 중`** 으로 바뀌고, 누르면 Supabase 오류 페이지로 넘어가지 않고 **`Apple 로그인은 준비 중이에요. 구글이나 카카오 로그인을 이용해 주세요.`** 안내만 뜹니다(카카오·구글은 그대로).
> **v2.20.0 (2026-11-17)** **🕒 영업 중·브레이크타임·휴무일 · 📝 AI 한줄 메모 자동 채우기** — 상훈 님 요청 `"1번 2번 좋은거같네 한번 해봐줄래!?"` 그대로 두 가지를 넣었습니다. **①** 저장한 가게의 **지금 영업 상태**를 실제 데이터로 계산해 핀 상세 시트에는 **`🟢 영업 중` · `🟠 브레이크타임 (17:00까지)` · `🔴 오늘 휴무` · `⚪ 영업 종료`** 배지 + `오늘 11:30~21:30 · 브레이크 15:30~17:00 · 라스트오더 21:00` 요약을, 반경 500m 알림 배너에는 작은 상태 뱃지(`영업 중`/`브레이크타임`/`오늘 휴무`)를 띄워 **헛걸음을 막습니다**. 데이터는 새 서버 함수 **`/api/kakao-place`**(카카오맵 장소 패널 — 카카오로 찾은 핀 대부분) · **`/api/naver-place`**(네이버 플레이스 상세 — 네이버 링크로 저장한 핀)가 **요일별 영업시간·브레이크·라스트오더·정기휴무**를 실제로 읽어 옵니다. 영업시간이 확인되지 않은 가게는 **절대 추측해 지어내지 않고** `⚪ 영업시간 미확인` 한 줄만 둡니다. **②** 릴스·쇼츠·사진을 추출해 후보가 뜨면 **한줄 메모를 자동으로 채웁니다** — Gemini 응답에 `추천 메뉴 · 주차 · 아기/웨이팅` 항목을 추가하고(`api/gemini.js`), 설명글에 `추천 메뉴:` `주차 불가` `아기의자` 같은 표식이 있으면 그것도 초안으로 뽑아(`utils/memoDraft.js`) 예: **`추천: 소금빵 · 주차 불가 · 아기의자 있음`** 을 미리 채워 두고, 그대로 `[저장]`만 눌러도 되고 한 글자 고쳐도 됩니다(확인되지 않은 항목은 빼고 만들지 않습니다)
> **v2.19.3 (2026-11-17)** **지도 좌우 하단 버튼 하단 정렬** — 상훈 님 지적대로 왼쪽 `🎛️`(지도 도구) 원형 버튼이 오른쪽 `내 위치` 파란 FAB 보다 **16px 더 내려와** 좌우가 비대칭이었습니다. 왼쪽은 `tabBar.controlsBottom`(76) · **44px**, 오른쪽은 `mapControls.actionBottom`(92) · **46px** 로 서로 다른 값을 쓰고 있었기 때문입니다. 이제 `theme.mapControls` 의 **한 값(`toolsToggleBottom` = `actionBottom`) · 한 크기(`toolsToggleSize` = `fabSize` 46)** 을 둘 다 쓰므로, 390×844 에서 두 원형 버튼의 `top` **706.0** · `bottom` **752.0** 이 **차이 0.00px** 로 정확히 한 줄에 놓입니다. `N / N 핀 표시 중` 알약과 펼친 카드도 8px 간격으로 버튼 위로 함께 올라가 겹침 0, 플로팅 하단바 위 26px·NAVER 로고와의 간격도 그대로입니다.
> **v2.19.2 (2026-11-17)** **상세 헤더 = 분류 색 · `‹` 만 남긴 뒤로 · 지도 버튼 자리 교체** — 장소 상세 시트의 헤더 배경을 고정 주황에서 **그 핀의 분류 색**(`getCategoryColor`: 맛집 코랄 `#FF5A36` · 카페 민트 `#14B8A6` · 가볼곳 블루 `#3B82F6` · 커스텀 분류도 각 색)으로 바꿔, 지도 핀·필터 칩·분류 배지와 **한 화면에서 같은 색**이 되게 했습니다. 시트 안에서 분류를 바꾸면 헤더 색도 즉시 따라 바뀌고(흰 이름 + 얇은 그림자 · 반투명 흰 원 `✕` 유지), 시트 본문 끝 여백을 플로팅 하단바 높이만큼(`tabBar.floatTop + 10`) 확보해 맨 아래 `네이버지도 / 카카오맵 열기` 가 하단 알약에 가리지 않습니다. 레이어 팝업(내 정보 · 돋보기 · 알림 모음 · 목록 보기) 서브 페이지의 뒤로 버튼은 한글 `뒤로` 를 지우고 **`‹` 하나**만(읽어 주는 이름 `aria-label="뒤로"` 는 유지), 마지막으로 지도 오른쪽 아래 스택을 뒤집어 **위 = `+ / −` · 아래 = `내 위치`** 로 바꿨습니다(오른쪽 끝선 378px · 겹침 0 · 하단바 위 26px).
> **v2.19.1 (2026-11-17)** **팝업 3종 통일 · `가봤어요` 체크 · 알림 설정 · 시군구동** — `돋보기` · `알림 모음` · `목록 보기` 를 **`내 정보` 시트와 똑같은 레이어 팝업**으로 통일했습니다. 네 화면이 새 `LayerSheet` 한 컴포넌트를 함께 쓰므로 **높이 86% · 딤(`rgba(15,23,42,0.55)`) · 위쪽 둥근 모서리(28) · 다크 차콜 헤더(코랄 원 아이콘 + ✕) · 바깥 탭 닫기**가 구조적으로 같습니다. 지도의 `☰ 목록` 은 전체 화면을 갈아끼우지 않고 **지도 위 레이어 팝업**으로 열리고(`✕`/바깥 탭 = 지도 복귀), 장소 상세의 `가봤어요` 는 **체크박스**로 바뀌어 미방문에도 **빈 박스 + `가봤어요`**, 체크하면 **초록 박스 + `가봤어요 (방문 완료)`** 로 보입니다(저장값 `visited` 는 그대로 — 지도·목록 `✓` 와 항상 일치). `내 정보` 에는 **`알림 설정 ›`** 이 추가되어 서브 페이지에서 **반경 내 알림 ON/OFF**(켜면 알림 권한을 그 자리에서 한 번 묻고, 권한이 없으면 앱 안 배너로 알린다고 사실대로 안내)와 **지오펜스 알림 반경**을 함께 조절하고, `저장한 장소` · `내 지도 공유하기` 는 **설정 목록 위로** 올라갔습니다. 마지막으로 장소 검색의 추천·결과 지역 표기가 `당하동` → **`인천 서구 당하동`** 처럼 **시·군·구·동**까지 나옵니다(`utils/areaLabel.js`).
> **v2.19.0 (2026-11-16)** **컴팩트 아이콘 하단바 · ☰ = 내 정보 · 📂 컬렉션 탭** — 하단바를 **`지도 · ＋(저장) · 컬렉션` 3칸 아이콘 전용**으로 바꾸고 한글 라벨을 모두 지웠습니다(접근성 이름은 유지). 폭은 예전 358px 의 절반 남짓인 **190px 가운데 정렬 알약**(높이 54 · 바닥 12px)으로 줄여 지도 좌/우 하단 컨트롤과 겹침이 0입니다. `내 정보` 탭은 없어지고 **헤더 ☰ 시트 하나로 머지** — 시트 안에 이름·플랜 + 계정·클라우드 동기화 카드, **설정 3행(`분류 관리` · `지오펜스 알림 반경` · `앱 정보`)**, 저장 요약(저장된 핀 / 가본 곳 / 안 가본 곳), `내 지도 공유`, 프로 안내가 들어가고, 3행은 **시트 안 서브 페이지**로 열려 `‹ 뒤로` 로 돌아옵니다. 그리고 새 **`컬렉션` 탭** — 저장한 핀을 테마·코스별로 묶어(이름 · 한 줄 설명 · 테마 이모지 · 포인트 색) 카드로 보고, **`[지도에서 보기]`** 로 그 묶음만 지도에 띄우며(상단 `📂 컬렉션명 N곳 ×` 해제 칩), **`[공유]`** 로 제목+장소 목록+지도 링크를 건넵니다. 체크박스로 여러 핀을 한 번에 담고/빼고, 핀을 지우면 컬렉션에서도 자동으로 정리됩니다(기기 저장 `reelpin.collections.v1`)
> **v2.18.0 (2026-11-16)** **플로팅 하단바 · 내 정보 서브 페이지 · 저장 헤더 통일 · 지도 흰 칩** — 하단 탭바를 화면 바닥에 붙은 직사각형 대신 **바닥에서 12px 뜬 둥근 알약**(`rgba(255,255,255,0.92)` + 은은한 그림자 + 웹 `backdropFilter: blur(12px)` + `borderRadius: 999`)으로 바꾸고, 선택된 탭은 **연한 코랄 알약**(`rgba(255,90,54,0.12)`) + 코랄 아이콘으로 강조합니다. 알약이 지도 아래 끝을 덮으므로 지도 컨트롤을 전부 `theme.tabBar` 만큼 위로 올려 — 왼쪽 하단 🎛·`N / N 핀 표시 중` 알약, 오른쪽 `내 위치`·`+ / -`, 지도가 스스로 그리는 `NAVER` 로고까지 **겹침 0**입니다. 그리고 지도 상단 분류 칩을 **네이버 지도처럼 흰색 반투명 알약**(`rgba(255,255,255,0.90)` + 어두운 글씨, 선택 시 코랄/분류색)으로 바꾸고, 오른쪽 하단 주황 `목록 보기` 버튼을 없애 **칩 줄 맨 앞 아이콘 버튼**으로 옮겼습니다. `내 정보` 는 **이름 카드 + 계정·클라우드 동기화 카드를 하나의 상단 카드**로 합치고, 그 아래 **설정 3행**(분류 관리 · 지오펜스 알림 반경 · 앱 정보)을 두어 각각 **상단 `‹ 뒤로` 헤더가 있는 별도 서브 페이지**에서 설정합니다. `저장` 화면은 🔍 장소 검색과 **같은 헤더 컴포넌트**(다크 차콜 · 코랄 원 아이콘 · ✕)로 통일하고, 첫 탭 이름을 **`릴스·쇼츠로 찾기`** 로 바꿨으며 **원탭 테스트 영역과 `클립보드에서 붙여넣기` 버튼을 없앴습니다**(붙여넣기는 입력창 길게 누르기)
> **v2.17.1 (2026-11-16)** **핀 상세는 레이어 팝업 · `주변 500m` 도 왼쪽 하단 메뉴로** — 핀 상세 시트를 **화면 최상위 레이어**로 올려 열리면 `Reelspin` 헤더·카테고리 칩·500m 배너까지 **어둡고 흐릿하게**(`rgba(0,0,0,0.45)` + 웹 `blur(2px)`) 가라앉고 바깥을 탭하면 닫힙니다(☰ 메뉴와 같은 결). 오른쪽 스택의 `주변 500m` 도 **왼쪽 하단 🎛 메뉴 카드 안**(`가본 곳만 보기` → `주변 500m 보기` → `지도 공유하기`)으로 들어가 오른쪽은 `목록 보기`·`내 위치` 두 칸만 남았습니다. 그리고 `가본 곳만 보기` 를 켜면 **지도가 곧바로 가본 곳으로 이동**하고(`가본 곳만 보는 중 · N곳`) 가본 곳이 0곳이면 빈 지도 대신 이유와 `전체 핀 보기` 를 보여 줍니다 — 필터 규칙 자체(`visited === true` 핀만)는 v2.17과 같고, `ON` 인데 화면이 그대로라 반대로 보이던 문제를 없앴습니다
> **v2.17 (2026-11-16)** **지도 여백 정리** — 반경 500m 안내 배너는 **진짜 500m 안에 들어왔을 때만**(`mode === 'near'`) 뜨고, 밖에서는 지도를 가리지 않게 **숨깁니다**(가까운 곳은 헤더 🔔 알림 모음·`주변 500m` 패널에서). 지도 상단은 **분류 칩 한 줄**만 남기고 `전체/미방문/가봤어요` 2번째 줄을 걷어냈으며, 오른쪽 스택의 `지도 공유` 도 없앴습니다. 그 두 기능은 **지도 왼쪽 하단 버튼(🎛)** 하나로 모아 — 누르면 위로 카드가 펼쳐지며 **`가본 곳만 보기` Y/N 스위치**(켜면 방문한 핀만 · 알약이 `가본 곳만 N / M`)와 **`지도 공유하기`** 가 나옵니다. 알약·카드·버튼은 세로로 쌓아 **겹침 0**(12px·16px 여백), 메뉴 밖 지도를 누르면 접힙니다
> **v2.16 (2026-11-16)** **상단 헤더를 호갱노노처럼** — 왼쪽 `Reelspin` 로고 · 탭 뱃지, 오른쪽 **🔍 돋보기 · 🔔 알림 · ☰ 짝대기 3개** 세 아이콘(예전 `👤 로그인` 알약/아바타는 **☰ 메뉴 안으로 통합**). 🔍 을 누르면 **저장 화면과 같은 형태의 검색 레이어 팝업**(다크 차콜 헤더 `장소 검색` + `✕`)이 열리고 안에 ① **검색 인풋**(내 핀 실시간 검색 · 행을 누르면 지도 탭으로 그 핀 상세) ② **추천 장소**(내 위치 기준 가까운 저장 장소 / 아직 안 가본 곳) ③ **요즘 인기 검색 장소**(`베통 성수 · 소금빵` · `영화장 · 고추삼선간짜장` … 내 핀에 있으면 바로 그 핀으로, 없으면 `[저장 탭에서 찾기]` 로 이어짐)가 있습니다. ☰ 은 **계정·동기화 카드 + 분류 관리 + 지도 공유 + 저장 N곳·가본 M곳 + 릴스핀 v2.16.0** 메뉴 시트. 지도 위를 가리던 검색창은 **헤더 🔍 로 올라가 지도가 넓어졌고**, 상단에는 **분류·방문 필터 칩 바**만 남아 알림 배너는 그 아래에 뜨니다
> **v2.15 (2026-11-16)** **전 탭 상단이 같은 다크 헤더** — `지도` · `저장` · `내 정보` 세 탭이 모두 저장 탭에 있던 **다크 차콜(`#1C1C1E`) `Reelspin` 헤더**를 씁니다(주황 핀 + 로고 + 지금 탭 뱃지). 헤더 오른쪽에는 **🔔 알림 모음**(현재 위치 반경 **500m 안** 저장 장소 수만큼 주황 숫자 뱃지)과 **(v2.16에서 ☰ 안으로 옮긴) 계정**이 붙고, 저장 탭에는 `✕`(지도로)까지 390px 한 줄에 들어갑니다. 🔔 을 누르면 **반경 500m 안 저장 장소를 가까운 순으로(자리가 남으면 밖에서 가까운 곳으로 채워 최대 5곳)** 모은 시트가 열리고, 장소를 누르면 **지도 탭으로 이동해 그 핀의 상세 시트**가 열립니다 — 위쪽 배너를 스와이프로 닫았어도 여기서 언제든 다시 볼 수 있고, 위치를 모르면 시트 안 `[내 위치 켜기]` 로 바로 잡습니다. 지도 탭은 **헤더 아래 별도 영역**에 지도·오버레이를 그려 검색창·분류 칩·알림 배너가 헤더와 **겹치지 않습니다**
> **v2.14.1 (2026-11-16)** **상단 알림 배너는 위로 스와이프해서 닫습니다** — 손가락을 따라 배너가 위로 밀려 올라가고, **위로 32px 이상** 끌거나 **빠르게 튕기면(12px+ · 0.5px/ms)** 부드럽게 사라집니다(살짝 끌면 원위치 스냅백). 웹(아이폰 사파리)은 **DOM 터치(onTouchStart/Move/End) + 포인터 드래그**, 네이티브는 `PanResponder` 로 처리해 사파리에서도 그대로 동작합니다. 한 번 닫은 배너는 **같은 가게·같은 상태에서는 다시 뜨지 않고**, 다른 가게로 바뀌거나 **`내 위치`를 새로 누르면** 다시 보입니다. 그리고 **핀 상세 시트 헤더를 릴스핀 브랜드 주황(`#FF5A36`)으로** — 흰 가게 이름 · 반투명 흰 원(`0.22`) + 흰 ✕ · 핸들 `rgba(255,255,255,0.45)`(86% 높이·헤더 고정·본문 스크롤은 그대로)
> **v2.14 (2026-11-16)** **저장 화면 상단을 3탭으로** — `🔗 릴스 링크` | `📸 사진으로 찾기` | `🔍 가게명 찾기`. 사진 찾기가 링크 탭에 끼어 있던 좁은 버튼에서 **자기 탭**으로 나오면서, 사진 탭은 **점선 업로드 카드**(`📸 인스타 캡처·스크린샷 올리기` + "사진 속 가게 이름과 동네를 AI가 읽어 카카오·네이버 지도에서 찾아드려요.") 와 큰 오렌지 버튼 **`사진·캡처 고르기`**(분석 중엔 `AI 사진 분석 중…`)를 갖습니다. 링크 탭에는 `[클립보드에서 붙여넣기]` 하나만 남고, 사진 안내 문구는 사진 탭으로 옮겼습니다. 390px 화면에서 3탭이 줄바꿈·잘림 없이 한 줄(탭당 110px, 라벨 11.5px), 탭을 옮기면 이전 결과·에러는 지워집니다(늦게 도착한 이전 탭 결과는 폐기). 사진 탭은 웹 전용이라 네이티브는 예전처럼 2탭
> **v2.13 (2026-11-16)** **📸 인스타 캡처·사진을 올리면 AI(Gemini)가 사진 속 가게를 읽어 저장 후보로** — 웹에서만(키는 서버) · **✕ 가 화면 밖으로 밀리던 핀 상세 시트**는 높이 상한 86% + 헤더 고정으로 수정
> **v2.12 (2026-11-16)** **카카오만 찾고 네이버가 비었으면 주소로 네이버를 교차 확인합니다** — `동대문 영화장` 처럼 **광역/구 단위 검색어**로는 카카오만 뜨고 네이버 지역검색이 `items: []` 를 주던 경우, 카카오 후보의 **실제 주소**(`서울 동대문구 휘경로 3-8`)에서 뽑은 `휘경로 영화장` · `동대문구 영화장` 으로 네이버를 **1~2회 보강 조회**합니다. 합치는 조건은 **이름 정규화 일치/포함 + 좌표 200m 이내 또는 도로명·지번 일치** — 주소·좌표가 어긋나는 동명이인은 **절대 합치지 않고**, 확인된 곳에만 `naver` 배지가 붙습니다(보강 요청은 검색당 최대 4건·건당 3.5초 한도)
> **v2.11 (2026-11-16)** **오른쪽 위 `✕` 가 있는 화면은 모두 다크 차콜 헤더(`#1C1C1E`)** — 저장 화면(`Reelspin` 로고 · `저장` 뱃지 · `✕`)과 핀 상세 시트(가게 이름 · `✕`)를 인앱 매장 정보 모달과 **같은 다크 차콜 헤더**로 통일했습니다. 헤더 위 글자는 흰색, `✕` 는 반투명 흰 원 + 흰 아이콘(v1.8 모달 규칙 그대로)이고, 상세 시트는 위쪽 둥근 모서리(`borderTopLeftRadius`/`borderTopRightRadius`)까지 다크 헤더가 물려받습니다. 저장 화면은 다크 헤더 아래로 본문이 스크롤되며 살짝 가려지는 느낌이 나도록 상단 여백을 뒀습니다
> **v2.10 (2026-11-16)** **✅ 가봤어요 · 📝 한줄 메모 · 🔓 무료 10개 한도 해제** — 저장한 곳을 `[가봤어요]` 한 번으로 방문 완료 표시(지도 핀에 **초록 ✓**, 목록에 **`✓ 방문완료`**, 상단 **전체/미방문/가봤어요** 필터로 '안 가본 곳만' 보기), **한줄 메모**는 상세 시트·저장 화면에서 적고 **검색에도 걸립니다**("아기의자" → 메모에 적어 둔 핀). 그리고 **무료 10개 핀 제한을 없애** 이제 몇 개든 저장됩니다(잠금 배너·`N / 10건` 문구 제거 → `저장된 장소 N곳`)
> **v2.9 (2026-11-16)** **유튜브 쇼츠는 Gemini 가 영상을 직접 보고 가게를 찾습니다** — 제목·설명글·댓글 + 카카오/네이버 지도로 **실매장을 못 찾았을 때만** 서버 프록시 `/api/gemini` 가 영상의 **음성·화면 자막**을 읽어 상호·동네·메뉴를 뽑고, 그 이름으로 지도를 **한 번 더** 조회합니다. 찾으면 저장 화면에 **`AI 영상 분석으로 찾았어요 · “가게명” (동네)`** 한 줄 근거를 띄웁니다 (Gemini 키는 Vercel 서버에만 — 웹 번들 노출 0건)
> **v2.8 (2026-11-16)** **긴 줄글 설명글은 '여러 가게'로 갈라지지 않습니다 · 저장 화면은 영상 썸네일을 배경으로** — `extractCandidatesFromText` 가 번호·불릿(`1.` `•` `✅` `📍`) 같은 **명시적 목록 표식**을 먼저 보고, 표식 없는 줄은 **세 낱말 이하 + 이름 자리가 상호일 때만** 목록 줄로 인정(조사·서술어·감탄·가격·영업시간 줄은 배제)해서 `youtube.com/shorts/2QZPPEle9IY` 설명글(줄글 40여 줄)이 `설명글에서 찾은 가게 7곳`으로 오인되던 문제를 없앴습니다 — 이제 `엄마손횟집` **1곳**. 저장 화면 히어로 카드에는 **영상 썸네일이 배경 사진**으로 깔리고(없으면 분류 이모지 타일), 라벨 칩은 사진 위에서도 읽히게 스크림·그림자를 답니다
> **v2.7 (2026-11-16)** **해시태그 상호(`#디오디아`)를 살리고 댓글 감상어(`좋다`)를 걸러냅니다** — 제목 끝 해시태그로만 적힌 가게 이름을 **첫 검색어**로(`강남 디오디아`), `럭셔리`·`프리미엄`·`유명한` 같은 수식어와 `좋다`·`맛있다`·`귀엽다` 같은 형용사 기본형은 검색어·키워드에서 제외, 댓글 폴백이 **다른 동네(울산)** 후보를 1순위로 올리지 않게 제목에서 확정한 동네 기준으로 방어, 설명글의 광고 문의 메일 주소(`@naver.com`) 제거
> **v2.6 (2026-11-16)** **검색하면 지도가 그 핀으로 이동 · 여러 곳이면 결과 목록** — 검색 결과가 **정확히 1곳**이면 그 핀으로 지도가 부드럽게 이동·확대(목록 보기였다면 지도 보기로 전환), **2곳 이상**이면 검색창 아래 **콤팩트 결과 목록**(최대 4행 + `[전체 N곳]`, 행을 누르면 지도로 그 핀 확대 + 상세 시트), **0곳**이면 지도는 그대로 두고 안내만. 한글 조합 중 지도가 튀지 않도록 300ms 디바운스, `✕` 로 지우면 원래 지도 상태(내 위치 또는 핀 전체)로 복귀, 목록 `[지도 보기]` 는 결과 핀이 **모두 보이게 fitBounds**
> **v2.5 (2026-11-15)** **내 핀 검색 · 목록 보기 · 줌 겹침 방지(클러스터링)** — 지도 위 얇은 검색창(가게명·지역·주소·분류·메뉴태그, 대소문자/띄어쓰기 무시, 분류 필터와 AND) · `[목록 보기]`/`[지도 보기]` 전환 카드 리스트(**내 위치가 있으면 가까운 순**, 없으면 최신순, 분류 색 점 + 배지 + 이름 + 지역/주소 + 거리, 탭하면 상세 시트) · 화면 46px 안에 겹치는 핀은 **숫자 배지 클러스터**로 묶고 탭하면 그 무리로 확대(네이버 지도·Leaflet 폴백 동일 규칙)
> **v2.3 (2026-11-15)** **지도 핀 아래에 가게 이름 라벨** — 핀 동그라미 바로 아래에 `한성치킨` 처럼 이름이 붙은 흰 알약 배지(11px 굵은 글씨·얇은 테두리·미세한 그림자), 긴 이름은 `112px` 에서 말줄임(…) 처리, **탭하면 그 핀의 상세 시트**가 그대로 열리고 선택한 핀의 라벨은 코랄로 강조, 라벨 폭과 상관없이 **동그라미 중심이 정확히 위경도**에 오도록 anchor 정리
> **v2.2 (2026-11-15)** **분류(카테고리) 직접 고르기 · 만들기 · 관리** — 저장 전에 `맛집`·`카페`·`가볼곳` 또는 **내가 만든 분류**를 칩으로 선택, `[분류 추가]` 로 그 자리에서 새 분류 생성, **내 정보 → 분류 관리** 에서 **이름 변경(핀 일괄 반영)·삭제(핀은 맛집으로 안전 이동)**, 지도 상단 필터가 커스텀 분류까지 이어서 표시(핀 개수 포함), 커스텀 분류 핀은 이름마다 고정된 색
> **v2.1 (2026-11-15)** **Supabase 계정 로그인**(이메일·비밀번호 / 매직링크 / 카카오·구글·Apple) + **클라우드 핀 동기화**(로그인 시 기기 핀과 자동 병합, 핀 추가·삭제·일괄 저장·공유 지도 가져오기 모두 백그라운드 반영) · **아이폰 사파리 '저장' 탭 진입마다 뜨던 붙여넣기 팝업 제거**(클립보드는 버튼을 누를 때만 읽음)
> **v2.0 (2026-11-15)** **쇼츠 '맛집 5곳' 여러 가게 한 번에 저장**(후보 체크박스·전체 선택·중복 건너뛰기) · **네이버 지도 링크 → 플레이스 상세 직행**(`naverPlaceId`, `/api/resolve-url` SSRF 화이트리스트) · 상세 시트 **전화 원탭(tel:)·주소 원탭 복사** · **홈 화면 아이콘(PWA)** + **`?share=` 내 맛집 지도 공유 링크**
> **v1.8 (2026-11-15)** 인앱 모달 **헤더를 다크 차콜(`#1C1C1E`)** 로 — 흰 배경 네이버 플레이스 화면과 한 줄로 붙어 보이던 문제 해결 · 가게명 흰색 · 동네 연회색(`#A1A1AA`) · `[새 창으로 열기]` 반투명 필 · 닫기 흰 `✕`
> **v1.7 (2026-11-15)** `[매장 정보 보기]` 가 카카오맵 **바깥으로 나가지 않고** 앱 안 **네이버 플레이스 모달**(iframe)로 열림 — 헤더 `[새 창으로 열기]`·`[닫기]`, 차단 감지 시 `[네이버 지도로 열기]` 원탭 폴백
> **v1.6 (2026-11-15)** 웹 지도를 **네이버 지도**로 교체 — `ncpKeyId` 규격, 카테고리 색 핀·내 위치 파란 점·반경 500m 원·확대축소·`fitBounds`/`morph`, **인증 실패 시 안내 배너 + Leaflet 자동 폴백**
> **v1.5 (2026-11-15)** **실제 지도(Leaflet·OpenStreetMap)** + **내 위치(GPS)** + **반경 500m 주변 맛집 알림** — 핀마다 `320m`·`2.4km` 실제 거리, 500m 안에 들어오면 배너·브라우저 알림
> **v1.4 (2026-11-15)** **Vercel 무료 웹 배포** — PC 없이 아이폰·아이패드 사파리('홈 화면에 추가')에서 그대로 사용 · `api/*` **서버리스 프록시**로 웹에서도 네이버 지역검색·카카오 로컬·유튜브 설명글/댓글 동작 · **웹 번들에 API 키 0건**
> **v1.3 (2026-11-15)** 유튜브 **설명글(description)·댓글(고정/상위)** 파싱 · 동네 판별(`연동`)·업종 단어·불용어 보강 · `연동 엄마손횟집` 회귀 케이스
> v1.2 유튜브 무인증 oEmbed · 공유 텍스트+링크 혼합 입력 · OG 메타 · 한국어 키워드 정제기

릴스·쇼츠에서 본 맛집과 장소를 **링크 한 번**으로 내 지도에 핀으로 꽂아 두고,
그 동네에 도착하면 **"반경 300m 앞, 저장한 맛집이 있어요"** 로 알려 주는 앱입니다.

---

## 1. 10초 안에 내 아이폰에서 띄우기 (Expo Go)

```bash
cd reelpin-app
npm install
npx expo start
```

터미널에 뜬 **QR 코드**를 아이폰 카메라로 비추면 Expo Go가 열리며 실제 앱이 뜹니다.

## 2. PC 브라우저에서 바로 보기 (`w`)

```bash
npm install
npx expo start --web      # 또는 npm run web
```

브라우저가 열리면 지도·저장·내 정보 3탭을 그대로 눌러 볼 수 있습니다.
(웹에서 네이버·카카오 딥링크는 각 사의 **웹 지도**로 열립니다.)

## 3. 빌드 검증 (에러 0건 확인용)

```bash
npx expo export --platform web
```

## 4. Vercel 무료 웹 배포 — PC 없이 아이폰·아이패드에서 쓰기 ⭐

아이폰 **사파리로 주소만 열면** 릴스핀이 그대로 뜨고, 공유 → **홈 화면에 추가**를 누르면 앱처럼 아이콘이 생깁니다.
PC를 켜 둘 필요도, Expo Go를 설치할 필요도 없습니다.

### 4-1. 배포 (처음 5분)

1. [vercel.com](https://vercel.com) → GitHub 계정으로 로그인
2. **Add New… → Project** → `leesh33/reelpin` **Import**
3. **Environment Variables** 에 **서버 전용 이름**으로 키를 넣습니다 (아래 표). `EXPO_PUBLIC_` 은 **넣지 않습니다.**
4. **Deploy** → `https://reelpin-xxxx.vercel.app` 주소가 나옵니다
5. 아이폰 사파리에서 그 주소 열기 → 공유 버튼 → **홈 화면에 추가**

`vercel.json` 이 빌드·출력·라우팅을 이미 잡아 두었습니다.

| 설정 | 값 |
| --- | --- |
| Build Command | `npx expo export --platform web` (vercel.json) |
| Output Directory | `dist` (vercel.json) |
| `/api/*` | `api/*.js` 서버리스 함수 (자동) |
| 나머지 경로 | `index.html` (SPA 라우팅, vercel.json) |

### 4-2. Vercel 환경변수 (서버 전용 이름)

| 변수 | 쓰는 곳 | 없으면 |
| --- | --- | --- |
| `KAKAO_REST_API_KEY` | `/api/kakao-local` | 카카오 결과 없음(나머지 지도사로 계속) |
| `NAVER_HUB_CLIENT_ID` / `NAVER_HUB_CLIENT_SECRET` | `/api/naver-local` | 네이버 결과 없음 |
| `NAVER_CLIENT_ID` / `NAVER_CLIENT_SECRET` | 위 함수의 구 규격 폴백 | (선택) |
| `YOUTUBE_API_KEY` | `/api/youtube` (설명글·댓글) | 제목·썸네일만(oEmbed) |
| `GEMINI_API_KEY` | **`/api/gemini`** (유튜브 영상 분석) | 영상 분석 폴백 없이 기존 1차 추출만 |
| `GOOGLE_MAPS_API_KEY` | (아직 없음 — 구글 Places는 네이티브에서 직접 호출) | 구글 결과 없음 |
| `EXPO_PUBLIC_NAVER_MAP_CLIENT_ID` | **웹 지도(네이버 지도)** — 빌드 시점 주입 | 기본값 `a1mxcz4n34` 사용 |
| `SUPABASE_URL` / `SUPABASE_ANON_KEY` | **`/api/auth-config`** → 웹 앱이 로그인 설정을 받아 감 | 계정 카드가 '꺼짐'으로 표시되고 **기기 로컬 전용**으로 동작 |

> ⚠️ **`EXPO_PUBLIC_...` 이름으로는 넣지 마세요.** Expo는 그 이름의 값을 **빌드 시점에 JS 번들에 박아 넣습니다.**
> 그러면 브라우저에서 소스 보기로 키가 보입니다. 서버 함수는 위 표의 **접두사 없는 이름**을 먼저 읽습니다.
> (로컬 `.env` 는 그대로 `EXPO_PUBLIC_...` 을 써도 됩니다 — 앱 빌드용이고, 프록시는 그 이름도 읽습니다.)
>
> 예외 — **네이버 지도 클라이언트 ID(`a1mxcz4n34`)** 는 원래 웹 JS 스크립트에 노출되는 **공개 ID**입니다(도메인 제한용).
> 그래서 `.env`/Vercel 어디에도 넣지 않으면 코드에 박힌 기본값을 씁니다. 지도가 뜨지 않으면 NCP 콘솔의 **Web 서비스 URL** 에 도메인을 등록했는지 먼저 확인하세요(아래 표).

### 4-3. 배포 확인 (2줄)

```text
https://<내주소>/api/naver-local?query=성수%20소금빵   → {"items":[...]} 이 나오면 성공
https://<내주소>/api/youtube?id=2QZPPEle9IY&hl=ko      → {"title":"...","description":"..."}
```

### 4-4. 웹에서 되는 것 / 안 되는 것

- ✅ **네이버 지역검색** — 예전에는 CORS로 웹에서 늘 막혔지만, 이제 `/api/naver-local` 프록시가 서버 키로 호출합니다.
- ✅ **카카오 로컬** — `/api/kakao-local` 프록시로 동작 (키는 브라우저에 없음).
- ✅ **유튜브 쇼츠** — `/api/youtube` 가 제목·설명글·상위/업로더 댓글을 읽어 검색어를 만듭니다. 키가 없거나 프록시가 없으면 oEmbed 제목으로 폴백합니다.
- ✅ **가게명으로 찾기·핀 저장** — 모두 그대로 (저장은 브라우저 localStorage/AsyncStorage).
- ✅ **실제 지도(네이버 지도)** — NCP **Maps Dynamic Map v3**(`ncpKeyId`)로 확대·축소·드래그, 카테고리 색 핀, 내 위치 파란 점 + **반경 500m 원(`naver.maps.Circle`)**. 도메인 미등록 등으로 인증이 실패하면 **안내 배너 + Leaflet(OSM) 임시 지도**로 자동 폴백합니다(하얀 화면 없음).
- ✅ **내 위치·500m 알림** — 사파리가 위치를 허용하면 실제 거리와 500m 진입 알림. 알림창은 iOS 16.4+ **홈 화면에 추가한 웹 앱**에서 동작하고, 그 전에는 앱 안 배너로 알려줍니다.
- ⚠️ **인스타 릴스 캡션** — 인스타는 로그인 월로 막혀 있어 웹·앱 모두 못 읽습니다. 공유할 때 복사되는 **문구+링크를 같이 붙여넣으면** 그 문구로 찾습니다.
- ⚠️ **매장 정보 열기** — 웹에서는 각 사의 **웹 지도**(네이버지도·카카오맵)로 열립니다.
- ⚠️ **로컬 개발(`npx expo start --web`)** — 개발 서버에는 `/api` 함수가 없어 네이버는 건너뜁니다. 프록시까지 로컬에서 시험하려면 `npx vercel dev` 를 쓰세요.

### 4-5. 프록시가 하는 일 (보안)

| 함수 | 입력 | 하는 일 |
| --- | --- | --- |
| `api/youtube.js` | `?id=<videoId>` | `videos?part=snippet` + `commentThreads?order=relevance&maxResults=5` 병렬 호출 → `{ title, description, thumbnail, comments, channelId }`. 키가 없으면 oEmbed만 |
| `api/kakao-local.js` | `?query=..&size=..` | 카카오 키워드 검색 → 카카오 응답 그대로 |
| `api/naver-local.js` | `?query=..&display=..` | 네이버 지역검색(HUB/구 규격) → 네이버 응답 그대로 |
| `api/gemini.js` | `POST { url, title, description }` | 유튜브 URL을 Gemini(`gemini-3.5-flash-lite`)에 `fileData.fileUri` 로 넘겨 영상의 말·화면 자막에서 `{ storeName, area, menu, category, places[] }` 추출. 유튜브가 아니거나 못 찾으면 **200 + 빈 결과**, 키가 없으면 `503 gemini-not-configured` |

- 빈 검색어 → `400`, 허용하지 않는 메서드 → `405`, 업스트림 실패 → `502`, 4초 타임아웃 → `504`
- **실패 응답에 키·업스트림 본문을 담지 않습니다.** (로그에도 키를 찍지 않음)
- CORS 헤더를 열지 않아 **우리 사이트에서만** 호출됩니다 (다른 사이트가 우리 키로 검색하지 못함).
- 공용 도우미는 `server/http.js` 에 두었습니다 (Vercel이 `api/` 안의 파일만 함수로 배포하므로 안전).

---

## 5. Supabase 로그인 · 클라우드 동기화 켜기 (5분)

v2.1은 **설정이 없어도 그냥 동작합니다**(기기 로컬 전용). 아래를 채우면 '내 정보 → 계정 · 클라우드 동기화' 카드가 켜집니다.

1. **[supabase.com](https://supabase.com)** → New project → 생성 후 **Project Settings → API** 에서 두 값을 복사
   - `Project URL` (예: `https://abcdxyz.supabase.co`)
   - `anon` `public` key (브라우저에 있어도 되는 **공개 키**입니다)
2. **SQL Editor** 에 저장소의 [`supabase/schema.sql`](supabase/schema.sql) 을 통째로 붙여 넣고 **Run**
   - 회원탈퇴(App Store 5.1.1(v))까지 쓰려면 [`supabase/account-deletion.sql`](supabase/account-deletion.sql) 도 한 번 실행하세요 — 아래 **「7. 🗑️ 회원탈퇴 — DB 설치」**
   - `public.pins` 테이블 + **RLS**(`auth.uid() = user_id`) + `updated_at` 트리거 + 인덱스가 한 번에 만들어집니다. 여러 번 실행해도 안전합니다.
3. **Authentication → Providers**
   - **Email**: 그대로 사용(비밀번호 로그인 + 매직링크). 'Confirm email' 을 켜 두면 가입 후 메일함에서 링크를 눌러야 로그인됩니다.
   - **카카오 / 구글**: 각 콘솔에서 OAuth 앱을 만들고 Client ID·Secret 을 넣어 켜면 앱의 소셜 버튼이 동작합니다. (안 켜져 있으면 버튼을 눌렀을 때 '아직 서버에서 켜지지 않았어요' 안내가 뜨고, 앱은 그대로 쓸 수 있습니다)
   - **Apple**: **켜짐** — Team ID `LH82P8DQ96` · Services ID `com.odol.reelpin.signin` · Key `53NM8MDYHR` 로 Supabase Provider 를 켜 두었고 앱의 Apple 버튼도 활성입니다. 켠 순서·값은 아래 **「6. 🍎 Apple 로그인 켜기」** 참고 (v2.41.0 — 스위치 `SHOW_APPLE_SIGNIN` 이 `true`)
   - **Authentication → URL Configuration → Redirect URLs** 에 `https://reelpin.vercel.app/` 와 앱용 `reelpin://auth-callback` 을 추가 (매직링크·소셜 로그인이 돌아올 주소)
4. **Vercel → Project → Settings → Environment Variables**
   - `SUPABASE_URL`, `SUPABASE_ANON_KEY` (접미 없는 이름 — `/api/auth-config` 가 읽어 웹 앱에 전달합니다)
   - ❌ **`SUPABASE_SERVICE_ROLE_KEY` 는 절대 넣지 마세요.** 넣더라도 `/api/auth-config` 는 그 값을 **응답에 담지 않고**, anon 자리에 들어 있으면 503으로 거부합니다.
   - 휴대폰 Expo Go 로도 쓰려면 로컬 `.env` 에 `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_ANON_KEY` 를 넣습니다(빌드 시점 주입).
5. **확인** — 내 정보 탭 → 계정 카드에 이메일을 넣고 [로그인] → `클라우드 동기화 켜짐 · N개 저장됨` 이 뜨고, 다른 기기에서 같은 계정으로 로그인하면 두 기기의 핀이 **중복 없이 합쳐집니다**.

> **보안**: `anon` key 는 공개 값이고, 실제 문은 **RLS**가 지킵니다(내 핀만 읽고/쓰고/지움).
> 앱과 `/api/auth-config` 는 **service_role 키를 쓰지 않습니다.**

## 6. 🍎 Apple 로그인 켜기 (Apple Developer 가입 후 · 심사 지침 4.8)

다른 소셜 로그인(카카오·구글)을 제공하는 앱은 **Apple 로그인도 함께** 제공해야 합니다(심사 지침 4.8).
**v2.41.0(2026-11-23) 현재 켜져 있습니다** — 아래 순서는 그때 한 일의 기록이자, 키를 다시 만들 때
다시 밟을 순서입니다.

> 지금 값 — **Team ID** `LH82P8DQ96` · **Services ID** `com.odol.reelpin.signin` · **Key ID** `53NM8MDYHR`
> · Return URL `https://zdcdvjlssncsawpqsjwe.supabase.co/auth/v1/callback` · 앱 스위치 `SHOW_APPLE_SIGNIN = true`
> · `.p8` 은 저장소 밖(`secrets/apple/`, `.gitignore` 의 `*.p8`)에만 두고 **절대 커밋하지 않습니다**.

1. **Apple Developer** → Certificates, Identifiers & Profiles
   - **App ID**(`com.odol.reelpin`) 에 **Sign in with Apple** capability 추가
   - **Services ID**(Service ID) 새로 만들기(`com.odol.reelpin.signin`) → **Sign in with Apple** 켜고
     **Domains and Subdomains** `zdcdvjlssncsawpqsjwe.supabase.co` · **Return URLs**
     `https://zdcdvjlssncsawpqsjwe.supabase.co/auth/v1/callback` 추가
     (Supabase 대시보드 → Authentication → Providers → Apple 이 보여 주는 주소 그대로)
   - **Keys** → `+` → **Sign in with Apple** → `.p8` 내려받기 (한 번만 받을 수 있음) · **Key ID** · **Team ID** 기록
2. **Supabase** → Authentication → Providers → **Apple** → Enable
   - **Client IDs** 에 Services ID · **Secret Key (for OAuth)** 에 `.p8`·Key ID·Team ID 로 만든 **6개월짜리 JWT** 를 넣고 Save
     (Apple 이 그 비밀키를 받아 주는지는 `curl` 로 `/auth/token` 에 한 번 던져 `invalid_grant` 가 오는지로 확인합니다 — `invalid_client` 면 키가 틀린 것)
3. **앱 스위치** — `src/services/cloudSync.js` 의 한 줄이 `true` 입니다
   ```js
   export const SHOW_APPLE_SIGNIN = true;
   ```
   Apple 버튼이 `준비 중` 배지 없이 활성으로 나오고, 누르면
   `supabase.auth.signInWithOAuth({ provider: 'apple' })` 로 넘어갑니다.
   → 다시 잠그려면 이 값을 `false` 로 (버튼이 `준비 중` 으로 돌아가고 Supabase 를 부르지 않습니다).
4. **확인** — `npm run test:apple` (꺼짐/켜짐 두 상태) → `npm run export:web` → `main` push → 라이브에서
   Apple 버튼을 눌러 Apple 로그인 화면이 뜨는지 확인합니다.
   ※ iOS **네이티브 빌드**에서는 `app.json` 에 `expo-apple-authentication` 을 쓰지 않고
     **OAuth(브라우저) 방식**이라 별도 네이티브 모듈이 필요 없습니다.
   ⚠️ **6개월마다** Secret Key(JWT)가 만료됩니다 — 만료되면 웹 Apple 로그인이 실패하므로 그때 위 2번을 다시 합니다.

## 7. 🗑️ 회원탈퇴 — DB 설치 (한 번만)

`내 정보` › `회원탈퇴` 는 Supabase 함수 `delete_my_account()` 를 부릅니다. 운영 프로젝트
(`zdcdvjlssncsawpqsjwe`)에 **한 번** 아래를 실행해 두면 됩니다(다시 실행해도 안전).

1. Supabase 대시보드 → **SQL Editor** → [`supabase/account-deletion.sql`](supabase/account-deletion.sql) 붙여넣고 **Run**
   → `Success. No rows returned`
2. 확인 — `select proname, prosecdef from pg_proc where proname = 'delete_my_account';` (`prosecdef = true`)
3. 앱에서 **테스트 계정**으로 로그인 → `회원탈퇴` → 두 단계 확인 → 계정이 사라지고 다시 로그인되지 않는지 확인
   (⚠️ 되돌릴 수 없습니다 — **반드시 테스트 계정**으로)

> SQL 을 실행하지 않은 채 앱에서 탈퇴를 누르면 창 안에
> `회원탈퇴가 서버에 아직 준비되지 않았어요 · 잠시 뒤 다시 시도해 주세요` 가 뜨고 아무 것도 지워지지 않습니다.

## v2.30.0에서 달라진 점 (2026-11-18) — 📍 상단 `카카오` · `네이버` 배지 = 지도 링크 (하단 칩 삭제)

상훈 님 요청: "상세 시트 위쪽에 있는 카카오·네이버 배지를 누르면 각 지도로 열리게 해 주고, 아래 `네이버지도 / 카카오맵` 칩은 없애 줘." — 외부 지도로 나가는 길은 **시트 맨 위 작은 배지 하나**로 모으고, 바닥은 주 동작 하나로 정리했습니다.

### 1. 바뀐 것 (`src/components/PinDetailSheet.js`)

| | v2.29 | v2.30 |
|---|---|---|
| 외부 지도 위치 | 바닥 보조 칩 두 개(`지도에서 보기` 아래) | **상단 메타 영역**, 영업 상태 줄 바로 아래 |
| 모양 | 높이 32 회색 알약 + `N`·`K` 글자 점 + `네이버지도`/`카카오맵` | **브랜드 색 작은 배지** `[카카오 ↗]` · `[네이버 ↗]` (높이 19 · 글자 9px · 라운드 5px) |
| 누르면 | `openMap(pin,'naver'|'kakao')` | **같음** (앱 딥링크 → 웹 지도 폴백 · 실패 토스트) |
| 영업시간 미확인 매장 | 칩은 있었지만 시트 아래를 스크롤해야 보임 | **스크롤 없이 시트 첫 화면에서 늘 보이고 늘 눌림** |
| 바닥 | `지도에서 보기` → 칩 2개 → `핀 삭제` | **`지도에서 보기` → `핀 삭제`** (칩 스타일·JSX 삭제) |
| 그 밖 출처 | 출처 배지 줄(카카오·네이버·구글·오프라인) | 카카오·네이버는 지도 배지가 겸하고, **구글·오프라인만** 뒤에 작은 회색 배지 |

- 새 스타일: `mapBadgeRow` · `mapBadge` · `mapBadgePressed`(opacity 0.62) · `mapBadgeText`(9px · 800). 지운 스타일: `exitRow` · `exitChip` · `exitChipPressed` · `exitDot` · `exitDotText` · `exitChipText` · `badgeRow`.
- `testID` `pin-open-kakao` · `pin-open-naver`, 접근성 이름 `카카오맵 열기` · `네이버지도 열기` 는 그대로입니다.
- 두 배지는 `hitSlop={6}` 으로 손끝 여백을 조금 더 줬습니다(작은 배지라도 누르기 쉽게).

### 2. 버전

`2.30.0` — `package.json` · `app.json` · 메뉴/앱 정보 표기(`릴스핀 v2.30.0`) · 제보 첨부값 모두 함께. iOS `buildNumber` 14 · Android `versionCode` 16.

### 3. 검증 (390×844 · iPhone UA · 실서버 `https://reelpin.vercel.app`)

| 항목 | 실측 |
|---|---|
| 배포 | 커밋 `597b128` → Vercel **success** · 번들 `AppEntry-45f0c23a….js` · ☰ 메뉴 표기 `릴스핀 v2.30.0` |
| `카카오` 배지 | `20,260 46×19` · 바탕 `rgb(254,229,0)` · 글씨 `rgb(60,30,30)` 9px/800 · 라운드 5px |
| `네이버` 배지 | `70,260 46×19` · 바탕 `rgb(3,199,90)` · 글씨 흰색 9px/800 · 두 배지 `y` 동일 · 사이 4px |
| 자리 | 영업 상태 줄 아래 끝 **252** → 배지 위 **260** → `가봤어요` 위 **289** (시트 첫 화면) |
| 영업시간 미확인 | `⚪ 영업시간 미확인` 매장(검단 아라뱃길 뷰 카페)에서도 배지 보임 · `elementFromPoint` = 자기 자신 |
| 바닥 | `지도에서 보기` 아래 끝 **783** → `핀 삭제` **795** · 그 아래 다른 버튼 **0개**(네이버지도·카카오맵 칩 없음) |
| 누르면 | 카카오 → 새 창 `map.kakao.com/link/search/검단 아라뱃길 뷰 카페` · 네이버 → 새 창 `m.map.naver.com/appLink.naver?query=…` |
| 콘솔/페이지 오류 | **0** · `VERIFY_OK 16/16` |

스크린샷: `reelpin-verify-v2.30/live-00-map-390x844.png` · `live-01-detail-sheet-top-badges-390x844.png` · `live-02-detail-sheet-bottom-390x844.png` · `live-03-top-badges-zoom-390x844.png` · `live-05-menu-version-390x844.png`

## v2.29.0에서 달라진 점 (2026-11-18) — 🧭 네이버지도 · 카카오맵 = 조용한 보조 칩 (주 동작은 `지도에서 보기` 하나)

상훈 님 지적: 상세 시트 바닥의 **초록 `네이버지도 열기` · 노랑 `카카오맵 열기`** 가 `🗺️ 지도에서 보기` 와 **같은 무게**라, 앱 안에서 지도를 옮기는 주 동작보다 **앱 밖으로 나가는 동작**이 더 눈에 띄었습니다.

### 1. 바뀐 것 (`src/components/PinDetailSheet.js`)

| | v2.28 | v2.29 |
|---|---|---|
| 모양 | 2분할 **큰 버튼** (높이 44 · 14px · 굵기 800) | **작은 알약 칩** (높이 32 · 11.5px · 굵기 700 · 999 라운드) |
| 색 | `#03C75A` 초록 · `#FEE500` 노랑 **꽉 찬 바탕** | `#F3F4F6` 연한 회색 바탕 + `#E5E7EB` 1px 테두리, 글씨 `#6B7280` |
| 브랜드 표시 | 없음(바탕색 전체가 브랜드) | **작은 글자 배지** — `N` 초록 원 15px · `K` 노랑 원 15px |
| 나감 표시 | 없음 | 칩 오른쪽 **10px `open-outline` 아이콘** |
| 문구 | `네이버지도 열기` · `카카오맵 열기` | **`네이버지도` · `카카오맵`** (읽어 주는 이름은 예전 그대로) |
| 자리 | `지도에서 보기` 아래 · `핀 삭제` 위 | **같음** — 주 동작 → 보조 칩 → 삭제 |

- 스타일 이름도 뜻이 드러나게 바꿨습니다: `btnRow`/`mapBtn`/`mapBtnText` → **`exitRow`/`exitChip`/`exitChipText`** (+ `exitChipPressed` · `exitDot` · `exitDotText`). `exitRow` 는 `flexWrap` 이라 아주 좁은 화면에서도 넘치지 않고 다음 줄로 내려갑니다.
- 누르면 하던 일은 그대로입니다 — `handleMap('naver' | 'kakao')` → `openMap(pin, provider)` (앱 딥링크가 없으면 웹 지도로 폴백, 실패 시 토스트).
- 접근성 이름 `네이버지도 열기` · `카카오맵 열기` 유지(화면 낭독기·자동 검사가 쓰던 이름), `testID` `pin-open-naver` · `pin-open-kakao` 추가.
- `지도에서 보기` 는 그대로 **다크 차콜(`#1C1C1E`) · 높이 46** 의 유일한 주 버튼입니다.

### 2. 버전

`2.29.0` — `package.json` · `app.json` · 메뉴/앱 정보 표기(`릴스핀 v2.29.0`) · 제보 첨부값 모두 함께. iOS `buildNumber` 13 · Android `versionCode` 15.

### 3. 검증 (390×844 · iPhone UA · 실서버 `https://reelpin.vercel.app`)

| 항목 | 실측 |
|---|---|
| 배포 | 커밋 `81db278` → Vercel **success** · 번들 `AppEntry-1589c108….js` · ☰ 메뉴 표기 `릴스핀 v2.29.0` |
| `지도에서 보기` (주 동작) | `20,697 350×46` · 바탕 `rgb(28,28,30)` · `elementFromPoint` = 자기 자신 |
| `네이버지도` 칩 | `20,751 109×32` · 바탕 `rgb(243,244,246)` · 테두리 `rgb(229,231,235)` 1px · 라운드 999px · 글씨 11.5px `rgb(107,114,128)` |
| `카카오맵` 칩 | `135,751 98×32` · 같은 바탕·테두리 · 두 칩 `y` 동일(한 줄) · 사이 6px |
| 순서 | `지도에서 보기` 아래 끝 **743** → 칩 위 **751** → 그 아래 `핀 삭제` |
| 큰 초록·노랑 버튼 | 높이 40+ · `#03C75A`/`#FEE500` 바탕 요소 **0개** |
| 누르면 | `카카오맵` → 새 창 `map.kakao.com/link/search/검단 아라뱃길 뷰 카페` · `네이버지도` → 새 창 `m.map.naver.com/appLink…` (앱으로 갈 때 쓰던 주소 그대로) |
| 콘솔 · 페이지 오류 | **0건** (`VERIFY_OK 16/16`) |

- 스크린샷 `reelpin-verify-v2.29/live-01-detail-sheet-chips-390x844.png` (시트 전체) · `live-02-footer-zoom-390x844.png` (바닥 확대 — 주 버튼 + 두 칩) · `live-00-map-390x844.png` · `live-03-menu-version-390x844.png`(버전 표기). 같은 화면을 내보낸 번들로도 한 번 더 확인(`local-*.png`).
- 비교용 BEFORE: `reelpin-verify-v2.28/live-03-detail-sheet-no-tabbar-390x844.png` — 초록·노랑 큰 버튼 두 개가 나란히 있던 화면.
- `npm test` **2432건 통과** — 스모크 `SMOKE_OK 697/697` (v2.29 보조 칩 검사 8개 추가: 큰 버튼 제거 · 32px 회색 알약 · `pin-open-*` · N/K 배지 · 접근성 이름 · 동작 유지 · 순서 · 주 버튼 하나)
- `npm run export:web` **에러 0건**
- 검증 스크립트 `scripts/verify_reelpin_v229.py` (`python3 scripts/verify_reelpin_v229.py https://reelpin.vercel.app live`)

## v2.28.0에서 달라진 점 (2026-11-18) — 🫥 상세 시트가 열리면 하단 탭바 숨김 · 🔔 3초 반경 500m 토스트

상훈 님: **"핀 상세를 열면 하단 탭바가 `지도에서 보기` · `네이버지도 열기` · `카카오맵 열기` 버튼 위에 떠 있어요"**
그리고 **"반경 500m 알림은 지도를 가리지 않게, 큰 배너 말고 3초짜리 한 줄 토스트 + 헤더 🔔 뱃지만"** (옵션 2).

### 1. 하단 탭바 — 레이어가 떠 있는 동안은 그리지 않습니다 (`src/utils/tabBarVisibility.js`)

| 화면 상태 | 탭바 | `hiddenBy` |
|---|---|---|
| 지도 · 저장 · 컬렉션 (레이어 없음) | **보임** | — |
| 장소 상세 시트 (`PinDetailSheet`) | 숨김 | `pinDetail` |
| 목록 보기 (`LayerSheet`) | 숨김 | `listSheet` |
| 새 컬렉션 시트 (`CollectionsScreen`) | 숨김 | `collection` |
| 🔍 검색 레이어 · 🔔 알림 모음 · ☰ 메뉴 · 💬 제보 | 숨김 | `search` · `alerts` · `menu` · `feedback` |

- 판단은 **한 곳**에서 합니다 — `tabBarVisibility({ tab, pinDetail, listSheet, collection, search, alerts, menu, feedback })` → `{ visible, hiddenBy }`.
  예전에는 각 화면이 따로 열어서(지도 안 시트 · App 안 레이어) 하단바만은 누구도 전체를 몰랐습니다.
- `App.js` 는 규칙 결과로 **`{tabBarState.visible ? <TabBar …/> : null}`** — 숨김일 때는 **DOM 에서 아예 빠집니다**(딤 아래로 비쳐 보이거나, 시트가 열린 채 알약으로 탭이 바뀌는 일도 없음).
- 지도 탭이 아니면 `selectedPinId` 가 남아 있어도 세지 않습니다(탭을 옮겼다 돌아오면 그때 다시 숨김).
- `MapScreen` 은 `onListSheetChange`, `CollectionsScreen` 은 `onCreateSheetChange` 로 **자기 화면의 바닥 레이어만** 위로 알립니다.
- 상세 시트 본문 끝 여백은 탭바 높이(`tabBar.floatTop + 10` = 76px)에 묶여 있던 것을 **28px** 로 줄였습니다 — 알약이 사라져 그만큼 비울 이유가 없어졌습니다. 390×844 실측: `카카오맵 열기` 아래 끝 **783px**, 화면 아래 **61px** 여유 · 세 버튼 모두 `elementFromPoint` 가 자기 자신.

### 2. 반경 500m 알림 — 큰 배너 → 3초 한 줄 토스트 (`src/components/GeofenceToast.js`)

| | v2.27 | v2.28 |
|---|---|---|
| 지도 위 모습 | 큰 카드(다크 차콜 · 아이콘 · 제목/부제 · `지금` 배지) — 지도 상단을 덮음 | **한 줄 알약** `● 반경 500m 안에 N곳 있어요 [보기]` (분류 칩 바로 아래 · 226×42) |
| 사라짐 | 직접 위로 스와이프해야 닫힘 | **3.2초 뒤 자동으로** (`GEOFENCE_TOAST_MS`) |
| 다시 보임 | 다른 가게가 가까워질 때 | 같은 가게 묶음은 **세션에 한 번**, `[내 위치]`를 누르면 다시 한 번 |
| 남는 표시 | 배너가 계속 떠 있음 | **헤더 🔔 숫자 뱃지**(반경 500m 안 개수) 하나 |
| 영업 상태 | 배너 부제에 작은 뱃지 | **장소 상세 시트의 `🟢 영업 중` · `🟠 브레이크타임` …** 이 그대로 담당(토스트는 개수만 — 한 줄 유지) |
| 누르면 | 그 핀이 열림 | **`[보기]` → 🔔 알림 모음**(같은 위치 기준 목록) |

- 지도는 가리지 않습니다 — 토스트는 **상단 칩 줄 아래**(390×844 실측 `82,121 · 226×42`), 좌하단 `🎛`(`12,706 · 46×46`)·우하단 `내 위치`(`332,706 · 46×46`)와 **겹침 0**.
- `[내 위치]` 를 눌렀을 때 **`주변 500m` 패널을 저절로 열던 동작을 없앴습니다** — 같은 내용을 두 곳에서 알리던 데다 지도 오른쪽을 가렸습니다. 반경 안에 아무 곳도 없을 때만 `현재 위치 확인 · 가장 가까운 곳은 …` 토스트가 뜹니다.
- 걷어낸 것: `src/components/GeofenceBanner.js`(큰 카드 · 위로 스와이프 닫기 · 영업 상태 뱃지), `utils/openingStatus.js` 의 `bannerOpeningBadge()`. 🔔 알림 모음 아래 안내도 `배너를 위로 스와이프해 닫아도…` → **`반경 500m 알림은 잠깐 떴다 사라져도 여기서는 언제든 다시 볼 수 있어요`** 로 고쳤습니다.

### 3. 버전

`2.28.0` — `package.json` · `app.json` · 메뉴/앱 정보 표기(`릴스핀 v2.28.0`) · 제보 첨부값 모두 함께. iOS `buildNumber` 12 · Android `versionCode` 14.

### 4. 검증 (390×844 · iPhone UA · 실서버 `https://reelpin.vercel.app`)

| 항목 | 실측 |
|---|---|
| 배포 | 커밋 `39f1f44` → Vercel **success** · 번들 `AppEntry-3e55df91….js` · ☰ 메뉴 표기 `릴스핀 v2.28.0` |
| 탭바 (지도·저장·컬렉션) | `x0 y778 · 390×54` · 알약 `190×54` 가운데 · `elementFromPoint` = 알약 자신(눌림) |
| 상세 시트 | `[data-testid="tab-bar"]` **DOM 0개** · `지도에서 보기` `20,683 350×46` · `네이버지도 열기` `20,739 171×44` · `카카오맵 열기` `199,739 171×44` — 셋 다 `elementFromPoint` 가 자기 자신, 화면 아래 끝과 **61px** 여유 |
| 시트를 닫으면 | `tab-bar` 다시 1개 · 지도 그대로 |
| 🔍 검색 · 🔔 알림 · ☰ 메뉴 · 목록 보기 · 새 컬렉션 시트 | 각각 열면 `tab-bar` **0개**, 닫으면 **1개** |
| 반경 500m 토스트 | `82,121 · 226×42` · `반경 500m 안에 1곳 있어요 [보기]` · 좌하단 `🎛 12,706 46×46` · 우하단 `내 위치 332,706 46×46` 와 **겹침 0** |
| 토스트 사라짐 | 3.2초 뒤 DOM 에서 사라짐 · 헤더 🔔 뱃지 `1` 은 그대로 |
| 큰 배너 | `[data-testid="geofence-banner"]` **0개** (GeofenceBanner 파일 삭제) |
| 콘솔 · 페이지 오류 | **0건** (30/30 통과 · `VERIFY_OK 30/30`) — 최종 배포(`AppEntry-3e55df91…`)에서 한 번 더 확인 |

- 스크린샷 `reelpin-verify-v2.28/live-*.png` 10장 — 01 토스트 · 02 토스트가 사라진 뒤(🔔 뱃지만) · 03 상세 시트(탭바 없음) · 04 ☰ 메뉴 · 05 🔍 검색 · 06 🔔 알림 · 07 목록 보기 · 08 저장 탭 · 09 새 컬렉션 시트 · 10 지도 최종.
- 비교용 BEFORE `reelpin-verify-v2.28/00-before-detail-390x844.png` — v2.27 에서는 시트 흰 바닥 위에 알약이 그대로 떠 있었습니다.
- `npm test` **2424건 통과** — 스모크 `SMOKE_OK 689/689` (v2.28 탭바 검사 13개 + 토스트 규칙 4개 추가, 걷어낸 배너 검사 25개 정리)
- `npm run export:web` **에러 0건**

## v2.27.0에서 달라진 점 (2026-11-18) — 🎨 브랜드 색: 코랄 → 딥 틸(#0D9488)

상훈 님: **"우리 아이덴티티 색상을 아예 바꿔보는건 어떨까?"** · **"캐치테이블이랑 색상이 좀 유사해보이네"**
→ 맛집 앱이 주황(캐치테이블 `#FF3D00`)에 몰려 있어, 홈화면에서도 갈라지는 **딥 틸 `#0D9488`** 로 앱 아이콘·앱 안 포인트 색·PWA 메타를 한 번에 통일했습니다.

### 1. 브랜드 토큰 (`src/theme.js`)

| 토큰 | 값 | 쓰는 곳 |
|---|---|---|
| `colors.brand` | **`#0D9488`** | 주 버튼 · 선택 탭 · 배지 · 로고 포인트 · 저장 `＋` |
| `colors.brandDark` | `#0F766E` | 눌림 · 연한 배경 위 진한 글씨 (흰 배경 대비 5.5:1) |
| `colors.brandSoft` · `brandSoft2` | `#E6F7F5` · `#CCFBF1` | 틴트 배경 · 테두리 |

- 화면 26개 파일의 `colors.coral` / `coralDark` / `coralSoft` / `coralSoft2` 참조를 **`colors.brand*` 로 정리**했습니다.
  예전 이름(`coral*`)은 **같은 딥 틸을 가리키는 호환 별칭**으로 남겨, 문서·옛 코드·테스트가 그대로 불러도 같은 색이 나옵니다.
- 코랄 시절의 rgba 틴트도 함께 교체 — `rgba(255,90,54,…)` → `rgba(13,148,136,…)`(반경 배너 테두리 · 탭 알약 · 지도 도구 토글), `rgba(232,70,31,0.92)` → `rgba(15,118,110,0.92)`(지도 강조 버튼), `hexToRgba` 의 잘못된 값 기본색까지.

### 2. 분류 색 — 지도에서 한눈에 갈라지게 (`src/utils/categories.js`)

| 분류 | v2.26 | v2.27 | 이유 |
|---|---|---|---|
| 맛집 | 코랄 `#FF5A36` | **딥 틸 `#0D9488`** | 브랜드 색과 같은 색. 지도에서 가장 많은 핀이 앱 색을 그대로 입습니다 |
| 카페 | 민트 `#14B8A6` | **앰버 `#D97706`** | 민트는 딥 틸과 사실상 같은 색 → 지도에서 맛집과 구분되지 않아 색상환 반대편(따뜻한 캐러멜)으로 |
| 가볼곳 | 블루 `#3B82F6` | 그대로 | |
| 가봤어요 | 초록 `#0FA968` | **초록 `#16A34A`** | 딥 틸과의 RGB 거리 38 → **64**. (체크 표시 · 라벨과 함께 쓰여 색만으로 판단하지 않습니다) |

- **커스텀 분류 팔레트** — 새 기본색과 겹치던 `#F59E0B` → `#F97316`, `#06B6D4` → `#84CC16` 으로 교체(기본 3색과 겹치지 않는다는 규칙 유지).
- **클러스터 헤일로** — 한 분류면 그 분류 색, 섞인 무리는 예전 코랄 대신 **슬레이트 그레이 `#64748B`**(`CLUSTER_MIXED_COLOR`). 브랜드가 딥 틸이 되면서 섞인 무리가 맛집 무리와 같은 색이 되는 것을 막았습니다.
- 상세 시트 헤더 · 필터 칩 · 분류 배지 · 컬렉션 기본 카드 색(`COLLECTION_COLORS[0]`)도 같은 값으로 따라갑니다.

### 3. 아이콘 · PWA 메타

| 파일 | 내용 |
|---|---|
| `assets/icon.png` | 1024×1024 — 딥 틸 바탕 + 흰 위치 핀(핀 구멍도 딥 틸) |
| `assets/adaptive-icon.png` | 안드로이드 adaptive **foreground** — 핀만 남긴 투명 PNG(가운데 55%) · 배경은 `app.json` 의 `#0D9488` |
| `public/icon-512.png` · `icon-192.png` · `apple-touch-icon.png` | 위 아이콘을 512 · 192 · 180 으로 리샘플 |
| `public/manifest.json` · `scripts/patch-web-html.mjs` | `theme_color` · `PWA_THEME_COLOR` = `#0D9488` |

### 4. 버전

`2.27.0` — `package.json` · `app.json` · 메뉴/앱 정보 표기(`릴스핀 v2.27.0`) · 제보 첨부값 모두 함께. iOS `buildNumber` 11 · Android `versionCode` 13.

### 검증

`npm test` **2428건 통과** (스모크 `SMOKE_OK 690/690` · `ALL_TESTS_OK`) · `npm run export:web` 에러 0건 · `dist/index.html` 의 `theme-color` = `#0D9488`, `dist/` 안에 옛 코랄 값 0건.

## v2.26.0에서 달라진 점 (2026-11-17) — 📸 사진으로 찾기: 지역 필터 · 간판 숫자 · 사진 위치

영등포 `3일 한우국밥` 간판 사진을 올렸는데 **경주 `고유한우국밥` · 평택 `장수본가해장국` · 일산 `참숯한우천국`** 이 후보 1~3위로 떴습니다. 사진에서 읽은 지역(`영등포로36길`)으로 검색하면 결과가 0~엉동한 곳이라, 지역어가 무시된 전국 결과가 그대로 올라온 것이 원인이었습니다.

### 1. 지역어 검증 — 도로명에서 핵심 동네를 뽑고, 타지역은 뺀다

| 단계 | 내용 |
|---|---|
| 핵심 지역어 | `영등포로36길` → **`영등포`** · `강남대로` → `강남` · `성수동2가` → `성수동` · `강남역` → `강남` · `제주 연동` → `연동` (`coreAreaOf`) |
| 검색어 순서 | `지역+상호` → **`핵심지역+상호`** → `상호` (`영등포로36길 한우국밥` → **`영등포 한우국밥`** → `한우국밥`) |
| 후보 검증 | 후보의 주소·동네에 그 지역어가 없으면 **탈락**(`candidateInArea` · `splitCandidatesByArea`). 주소가 없는 후보는 판단 보류로 남기고, `서울` 처럼 넓은 시·도 단서로는 거르지 않습니다 |
| 결과 없을 때 | 타지역 결과를 보여 주지 않고 **사진에서 읽은 상호를 좌표 없는 후보**로 남깁니다 |
| 화면 안내 | `AI 사진 분석으로 찾았어요 · “3일 한우국밥” (영등포로36길) · 주소가 ‘영등포’와 다른 1곳은 뺐어요` |

### 2. 간판 숫자 보존 (사진 분석 프롬프트 · `api/gemini.js`)

- **숫자·기간이 붙은 상호는 떼지 말고 통째로** — `3일 한우국밥`(× `한우국밥`) · `24시 국밥` · `1988` · `3대째 손칼국수`
- 간판이 흐리거나 일부가 가려져도 **보이는 글자를 모두 이어 붙여** 읽기 · 가장자리에 작게 붙은 숫자도 놓치지 않기
- **화면 캡처 안의 매장 사진**을 먼저 읽기 (앱 UI 글자는 상호가 아님)
- `area` 에는 **도로명까지** 그대로 (`영등포로36길`)

### 3. 사진 위치(EXIF GPS · 이미 허용된 브라우저 위치)

| 단서 | 내용 |
|---|---|
| ① 촬영 위치 | 업로드한 **원본**에서 EXIF GPS 를 먼저 읽음(`readExifGps` — canvas 축소본에는 EXIF 가 없음) |
| ② 브라우저 위치 | **이미 허용된 경우에만** 조용히 읽음(`softCurrentPosition` · 권한 팝업 강제 없음) |
| ③ 순위 | 후보마다 거리를 계산해 **1km 이내 +0.06 · 3km +0.04 · 20km +0.02 · 그 밖 −0.04** 가중치 (`distanceM`) |
| ④ 지역 안에 없을 때 | 카카오 `sort=distance&x&y&radius=5000` 으로 **찍은 자리 5km 안**을 한 번 더 조회 (`/api/kakao-local` 이 `x·y·radius·sort` 전달) |

### 4. 📱 라이브 검증 (`https://reelpin.vercel.app` · `390×844` · iPhone UA · 커밋 `ed33b8b`)

| 확인 | 결과 |
|---|---|
| 실제 간판 사진(영등포 3일한우국밥) 업로드 | AI가 **`3일한우국밥`** 으로 읽음 (숫자 보존) |
| 1위 후보 | **`3일한우국밥` 서울 영등포구 영등포로 204** (카카오+네이버) |
| 2·3위 | `3일한우국밥 홍대입구점` · `3일한우국밥 문래직영점` |
| 경주·평택·일산 결과 | **없음** |
| 지역까지 읽힌 사진(3일 한우국밥 + 영등포로36길) | `영등포로36길 한우국밥` 으로 먼저 찾고 → **`영등포 3일 한우국밥` 으로 재검색** · 화면: `주소가 ‘영등포’와 다른 1곳은 뺐어요` |
| 위치 허용 상태 | 같은 결과(지도에 거리 가중치만 더해짐) |
| 서버 함수 | `/api/kakao-local?...&x&y&radius=5000&sort=distance` → 가까운 순(0m · 103m · 428m) |
| 지역 밖만 나오는 경우 | 후보를 비우고 사진에서 읽은 상호를 좌표 없는 후보로 (`경주·평택·일산` 노출 0) |

| 파일 | 내용 |
|---|---|
| `v226-no-location-top.png` | 사진으로 찾기 결과 — `3일한우국밥` 1위(영등포로 204) |
| `v226-with-location.png` | 위치 허용 상태 — 같은 결과 |
| `v226-area-hint-top.png` | 지역(`영등포로36길`)까지 읽힌 사진 — `영등포 3일 한우국밥` 재검색 + `1곳은 뺐어요` 안내 |

> ⚠️ 상훈 님이 주신 `IMG_9107…jpg` 는 **간판 사진이 아니라 그 오류 화면의 스크린샷**입니다(안에 `고유한우국밥 · 경주` 결과 카드와 작은 간판 사진이 함께 있음). 그래서 이 파일을 그대로 올리면 AI 는 화면에 크게 적힌 `고유한우국밥 / 경상북도 경주시` 를 읽고, 지역 검증도 그에 맞춰 **경주 결과를 그대로** 보여 줍니다(사진이 실제로 그것을 가리키므로 일관된 동작). 검증은 스크린샷 안의 **간판 사진 부분과 `영등포로36길` 안내 줄**을 잘라 만든 두 장으로 했습니다.

### 5. ✅ 검증 · 📁 바뀜 파일

- `npm test` → `ALL_TESTS_OK` (추출기 `v2.26` 26건 + API 7건 추가 · 화면 스모크 690/690)
- `npm run export:web` → 정상(`dist` + PWA 주입)
- 바뀐 파일: `src/services/extractor.js`(지역어 검증·EXIF GPS·거리 가중치·검색어 재구성) · `api/gemini.js`(사진 프롬프트) · `api/kakao-local.js`(`x·y·radius·sort`) · `test/extractor-test.mjs` · `test/api-test.mjs` · 버전 5곳 · `README.md`

## v2.25.0에서 달라진 점 (2026-11-17) — 🗺️ 장소 상세 `지도에서 보기` 버튼

장소 상세 시트에서 **앱 안의 지도**로 바로 넘어가는 버튼을 추가했습니다. (네이버지도·카카오맵 버튼은 지도 **앱을 밖에서** 여는 것이라 그대로 둡니다.)

### 1. 버튼

| 항목 | 내용 |
|---|---|
| 위치 | `매장 정보 보기` 바로 아래 · `네이버지도 / 카카오맵 열기` 바로 위 |
| 생김새 | 다크 차콜(`#1C1C1E`) 46px 버튼 · `🗺️ 지도에서 보기` + `상세를 닫고 이 위치로 지도를 옮겨요` · 오른쪽 `>` |
| 검사용 이름 | `testID="pin-show-on-map"` · `accessibilityLabel="지도에서 보기"` |
| 내 핀 / 공유받은 핀 | 둘 다 (읽기 전용 핀에서도 위치 보기는 됩니다) |

### 2. 누르면 하는 일

| 순서 | 동작 |
|---|---|
| ① | 입력 중이던 **한줄 메모를 먼저 저장**(따로 저장을 안 눌러도 글을 잃지 않음) |
| ② | 🔍 검색 · 🔔 알림 · ☰ 메뉴 · 💬 제보 레이어를 함께 닫고(`App.dismissOverlaysForMap`) 지도 탭으로 |
| ③ | 📋 목록 보기 레이어 · 주변 500m 패널 · 지도 도구 메뉴도 닫음 |
| ④ | 상세 시트를 닫고 **그 핀 좌표로 `setFocus`** — 지도 중심 + 줌 16 이상으로 부드럽게 이동 |
| ⑤ | 분류·검색·방문·컬렉션 필터에 가려지던 핀이면 **필터는 그대로** 두고 그 핀만 지도에 함께 표시(`revealPinId`) |
| ⑥ | `○○ 위치로 지도를 옮겼어요` 토스트 |

- 좌표가 없는 핀은 지도로 옮길 수 없으므로 시트만 닫고 `이 핀은 좌표가 없어 지도에 표시할 수 없어요` 라고 밝힙니다.
- 지도 이동은 지도 화면(`MapScreen.showPinOnMap`)이, 레이어 닫기는 `App.dismissOverlaysForMap` 이 맡아 **역할이 섞이지 않습니다**(시트는 "무엇을 할지"만 알립니다).

### 3. 📱 라이브 검증 (`https://reelpin.vercel.app` · `390×844` · iPhone UA · 커밋 `d837716`)

| 확인 | 결과 |
|---|---|
| 시트 안 버튼 | 있음(`pin-show-on-map` 1개) · 화면 좌표 `x=20, y=635, 350×46` · **다른 요소에 가리지 않고 눌림**(elementFromPoint = 버튼) |
| 버튼 순서 | `지도에서 보기`(본문 277번째 글자) < `네이버지도 열기`(308번째) — 지도 이동 버튼들 바로 위 |
| 핀 마커로 연 상세에서 누름 | 시트 닫힘 · 지도가 그 핀을 **가로 오차 0.0px**, 중심에서 **133.0px → 21.5px**(세로 21.5px 는 핀 아래 이름표 몫) |
| 줌 | 핀 두 곳의 이름표 사이 픽셀 거리 **61.47배**(기본 줌 → 16) |
| 지도 화면 | 누르기 전/후 픽셀 차이 **65.3%** (실제로 이동) |
| 📋 목록에서 연 상세 | 레이어 닫힘 · 누르면 시트 닫힘 · 그 장소가 화면 가운데(가로 0.0px) |
| 🔍 검색에서 연 상세 | 검색 레이어가 함께 닫힘 · 누르면 시트·레이어 모두 닫히고 지도 |
| ☰ 메뉴 → 앱 정보 | **릴스핀 v2.25.0** (배포 반영) |
| 콘솔·페이지 에러 | **0 / 0** |

| 파일 | 내용 |
|---|---|
| `01-menu-version-390x844.png` | ☰ 메뉴 — `릴스핀 v2.25.0` |
| `02-map-before-390x844.png` | 버튼을 누르기 전 지도(기본 줌) |
| `03-detail-sheet-show-on-map-390x844.png` | 장소 상세 시트 — `🗺️ 지도에서 보기` 버튼 |
| `04-map-after-show-on-map-390x844.png` | 누른 뒤 — 그 핀으로 중심·줌(줌 16) 이동 |
| `05-list-detail-show-on-map-390x844.png` | 목록에서 연 상세(같은 버튼) |
| `06-map-after-list-detail-390x844.png` | 목록 경로에서 누른 뒤 지도 |
| `07-search-detail-show-on-map-390x844.png` | 🔍 검색에서 연 상세 |
| `08-map-after-search-detail-390x844.png` | 검색 경로에서 누른 뒤 — 레이어까지 모두 닫힘 |
| `09-menu-version-final-390x844.png` | 마지막 버전 확인 |

### 4. ✅ 검증 · 📁 바뀜 파일

- `npm test` → `ALL_TESTS_OK` (화면 스모크 **690/690** — v2.25 항목 13개 추가: 버튼 렌더·읽기 전용 핀·버튼 순서·`onShowOnMap(pin)`·메모 먼저 저장·지도에서 레이어 닫고 `setFocus`·시트 닫기·`revealPinId`·App 레이어 닫기 콜백·버전)
- `npm run export:web` → 정상(`dist` + PWA 주입)
- 검증 스크립트: `scripts/verify_reelpin_v225.py` (`LIVE_VERIFY_OK`, 25/25 단계 통과)

- `src/components/PinDetailSheet.js` — `🗺️ 지도에서 보기` 버튼·스타일·`handleShowOnMap`(메모 먼저 저장 → `onShowOnMap(pin)`)
- `src/screens/MapScreen.js` — `showPinOnMap`(레이어 닫기 · 지도 탭 · `setFocus`/`focusKey` · 시트 닫기 · 토스트) · `revealPinId` 로 필터에 가린 핀만 함께 표시 · `onDismissOverlays` prop
- `App.js` — `dismissOverlaysForMap`(검색·알림·메뉴·제보 닫고 지도 탭) → `MapScreen` 에 전달
- `test/ssr-smoke.jsx` — v2.25 항목 13개
- `package.json` · `app.json` · `src/components/MenuDrawerModal.js` · `src/screens/ProfileScreen.js` · `src/services/feedback.js` — 버전 2.25.0

## v2.24.0에서 달라진 점 (2026-11-17) — 📋 목록 보기를 닫아도 보던 지도 그대로 · `지도 보기` 버튼 제거

상훈 님 요청 두 가지입니다.

1. 목록 보기를 닫으면 지도가 **전국**으로 잡힙니다. 닫아도 **보던 위치·줌** 그대로 있게 해 주세요.
2. 목록 보기 레이어 팝업 안의 **`지도 보기` 버튼은 없애 주세요.** (`✕`·바깥 탭으로 닫으면 바로 지도로 돌아옵니다)

### 1. 원인 — 닫을 때마다 핀 전체에 `fit` 을 다시 걸었습니다

`src/screens/MapScreen.js` 의 `toggleView` 는 **v2.6** 에서 "목록에서 지도로 돌아올 때는 지금 보이던 핀이 모두 한눈에 들어오게" 만들어진 함수입니다. 지도는 목록 레이어 팝업 **뒤에 계속 살아 있는데도**, 닫는 순간마다 보이는 핀 전체의 `mapCoordsOf(filtered)` 로 `setFit(...)`·`setFitKey(...)` 를 호출했습니다. 핀이 전국에 축치 있어 있으니 닫을 때마다 지도가 **대한민도 전체**로 맞춰졌습니다.

### 2. 고친 내용

| 구분 | 전 | 후 |
|---|---|---|
| 목록 닫기(`✕`·바깥 탭) | `setView('map')` + **`fit`/`focus` 재실행** | **`setView('map')` 만** — 지도의 중심·줌 그대로 |
| 목록에서 장소를 눌러 이동 | 그 핀으로 `focus` + 상세 시트 | 그대로 (유일한 예외 · `openPinFromList`) |
| 목록 시트 헤더 요약 줄 오른쪽 | `지도 보기` 버튼(갈색 알약) | 없음 (요약 줄만 · `✕`/바깥 탭으로 닫힘) |

- `PinListView` 에서 `지도 보기` 버튼과 그 `onToggleView` prop·스타일(`mapBtn`)을 지우고, 요약 줄에는 `pin-list-meta` 이름만 남겼습니다.
- 지도를 맞추는 기능은 그대로 남아 있습니다 — `가본 곳만 보기` 를 켜면 가본 곳에 맞추고, 검색 결과가 1곳이면 그 핀으로 이동합니다. **목록 닫기만** 지도를 건드리지 않습니다.

### 3. 📱 라이브 검증 (`https://reelpin.vercel.app` · `390×844` · iPhone UA · 커밋 `91cb344`)

지도를 **확대 4회 + 드래그** 해서 '내가 보던 동네'를 만든 뒤, 목록 보기를 열고 닫으며 **지도에 그려진 지명·핀 라벨의 화면 좌표**와 **지도 화면 픽셀**을 전후로 비교했습니다.

| 확인 | 결과 |
|---|---|
| 시트 안 `지도 보기` 버튼 | **없음** (`지도 보기` 텍스트·`view-toggle-list` 요소 **0개**), 요약 줄 `4곳 · 최신순` 만 |
| `✕` 로 닫은 뒤 지도 | 핀 라벨 4개의 좌표 **이동 0.0px**, 지도 화면 픽셀 차이 **0.00%** (기준 흔들림 0.00%) |
| 바깥(딤) 탭으로 닫은 뒤 지도 | **이동 0.0px**, 픽셀 차이 **0.00%** |
| 목록에서 `검단 아라뱃길 뷰 카페` 행을 누를 때 | 그 핀으로 지도 이동(라벨 좌표 최대 14,983px 변화) + 상세 시트 열림 — **예외 동작 정상** |
| ☰ 메뉴 → 앱 정보 | **릴스핀 v2.24.0** (배포 반영) |
| 콘솔·페이지 에러 | **0 / 0** |

| 파일 | 내용 |
|---|---|
| `01-map-before-open-390x844.png` | 목록을 열기 전 — 확대 4회 + 드래그한 보던 지도 |
| `02-list-sheet-no-map-button-390x844.png` | 목록 보기 시트 — 요약 줄 오른쪽에 **`지도 보기` 버튼 없음** |
| `03-map-after-close-390x844.png` | `✕` 로 닫은 뒤 — **중심·줌 그대로** (01과 픽셀 차이 0.00%) |
| `04-map-after-backdrop-390x844.png` | 바깥 탭으로 닫은 뒤 — 역시 그대로 |
| `05-pin-row-to-map-detail-390x844.png` | 목록 행을 누르면 그 핀으로 이동 + 상세 시트 |
| `06-menu-version-390x844.png` | ☰ 메뉴 — `릴스핀 v2.24.0` |

### 4. ✅ 검증 · 📁 바뀐 파일

- `npm test` → `ALL_TESTS_OK` (화면 스모크 **677/677** — v2.24 항목 8개 추가: 버튼 미노출·소스에서 버튼/`onToggleView` 제거·`toggleView` 가 `setFit`/`setFocus` 를 부르지 않음·지도는 목록 뒤에 그대로·행을 누를 때만 그 핀으로)
- `npm run export:web` → 정상(`dist` + PWA 주입)
- 기존 `검색 결과 → 지도 이동` 테스트 중 "목록 → 지도 전환 시 범위 맞추기" 항목을 새 규칙(`목록 닫기는 지도 유지`)으로 교체
- 검증 스크립트: `scripts/verify_reelpin_v224.py` (`LIVE_VERIFY_OK`)

- `src/screens/MapScreen.js` — `toggleView` 가 목록을 닫을 때 지도를 건드리지 않게, `PinListView` 에 `onToggleView` 를 넘기지 않음
- `src/components/PinListView.js` — `지도 보기` 버튼·스타일 제거, `pin-list-meta` 이름 추가
- `test/ssr-smoke.jsx` · `test/search-nav-test.mjs` — v2.24 항목 추가·규칙 갱신
- `package.json` · `app.json` · `src/components/MenuDrawerModal.js` · `src/screens/ProfileScreen.js` · `src/services/feedback.js` — 버전 2.24.0

## v2.23.0에서 달라진 점 (2026-11-17) — 💬 제안 · 버그 제보 게시판 · 어드민 `제보` 탭

상훈 님 요청입니다.

> "릴스핀도 제안/버그 제보 게시판 있으면 좋겠다"
> "사용자들이 올린 제안·버그를 내가 보고 반영/수정 상태를 바꿀 수 있어야겠지"

### 1. 앱 — 내 정보 > 💬 제안 · 버그 제보

| 위치 | 내용 |
|---|---|
| 진입 | 내 정보(☰ 시트) 설정 목록의 **앱 정보 바로 아래** `제안 · 버그 제보` 행 |
| 모달 | 다른 레이어 팝업과 **같은 틀**(`LayerSheet` · 높이 86% · 딤 · 다크 차콜 헤더 · 바깥 탭 닫기) |
| 탭 | **💡 기능 제안** / **🐛 버그 제보** (탭마다 글 개수 표시) |
| 정렬 | **최신순** / **공감순** |
| 카드 | 상태 배지(**접수됨** · **반영됨** · **수정됨**) · 작성자 · 상대 시각(`방금`·`3시간 전`) · 앱 버전(`v2.23.0`) · **👍 공감** |
| 글쓰기 | 제목 2~80자 · 내용 5~1200자 · 닉네임(로그인하면 이름이 미리 채워지고 **비우면 `익명`**), 앱 버전 자동 첨부 |
| 도배 방지 | 빈 글·너무 긴 글·제목=내용 차단, **30초 연속 작성 쿨다운**, 공감은 **기기마다 한 번** |

### 2. DB — `public.reelpin_feedback` (`supabase/feedback.sql` · 재실행 안전)

- 컬럼 `id` · `kind`(`idea`/`bug`) · `title` · `content` · `author`(기본 `익명`) · `user_email`(선택) · `app_version` · `likes`(≥0) · `status`(`open`/`applied`/`fixed`) · `created_at`
- RLS: **누구나 읽기**, **누구나 쓰기** — 단 `likes=0` · `status='open'` · 길이 제한을 **DB 가 강제**하고, 수정·삭제 정책은 없습니다.
- 공감은 `increment_reelpin_feedback_like(row_id)` **security definer RPC 로만 +1** (앱이 `likes` 를 직접 고칠 수 없음).
- **개인정보**: `user_email` 은 컬럼 권한에서 빠져 있어 **공개 조회 응답에 담기지 않습니다**(관리자 RPC 만 읽음). INSERT 시에도 **본인 JWT 이메일과 같을 때만** 기록됩니다.
- 어드민 RPC 3개 — `reelpin_admin_feedback(kind, status)` · `reelpin_admin_update_feedback_status(id, status)` · `reelpin_admin_delete_feedback(id)` (모두 `auth.jwt() ->> 'email'` 로 관리자 확인, service_role 키 미사용).

### 3. 어드민 `/admin` — 4번째 탭 `제보`

- **유형 필터**(전체/제안/버그) · **상태 필터**(전체/접수됨/반영됨/수정됨)
- 각 글에서 **상태 변경**(`접수됨` ↔ `반영됨` ↔ `수정됨`, 현재 상태는 검게 표시) · **삭제**(확인 모달)
- `?preview=1` 모의 데이터에도 제보 4건이 들어 있어 로그인 없이 390×844 · 1440×900 에서 확인할 수 있습니다.

### 4. 📱 라이브 검증 (`https://reelpin.vercel.app` · 커밋 `fe32bf2` → `31652fa` → `0f9550b`)

| 파일 | 내용 |
|---|---|
| `01-menu-feedback-row-390x844.png` | 내 정보 설정 목록 — **앱 정보 아래 `제안 · 버그 제보`** 행 |
| `02-board-idea-tab-390x844.png` | 게시판(390×844) — 제목·2탭·최신순/공감순·글쓰기·상태 배지·공감이 있는 카드 |
| `03-board-bug-tab-390x844.png` | 🐛 버그 제보 탭 |
| `04-board-sort-likes-390x844.png` | 공감순 정렬 |
| `05-board-liked-390x844.png` | 👍 공감을 누른 뒤(기기당 1회, 초록/코랄 표시) |
| `06-board-compose-390x844.png` | ✍️ 글쓰기 — 제목/내용 글자 수, 닉네임, 등록 |
| `07-board-after-submit-390x844.png` | 등록 직후 목록에 새 글 + `고맙습니다` 안내 |
| `08-board-empty-390x844.png` · `09-board-empty-bug-390x844.png` | 글 0건일 때의 빈 화면(첫 글 남기기) |
| `B390-admin-feedback-390x844.png` · `B390-admin-feedback-bug-filter-390x844.png` | 어드민 `?preview=1` 390×844 — 4번째 탭 `제보` · 필터 · 상태 변경 · 삭제 |
| `C1440-admin-feedback-1440x900.png` · `C1440-admin-feedback-bug-filter-1440x900.png` | 어드민 `?preview=1` 1440×900 (데스크톱 내비) |

실서버 확인(390×844 · iPhone UA · 콘솔/페이지 에러 **0**): 내 정보 → `제안 · 버그 제보` → 게시판 열기 → 탭 전환 → 공감순 →
👍 공감 → 글쓰기 → **등록(실제 Supabase 저장)** 까지 11개 단계 모두 통과(`LIVE_VERIFY_OK`).

### 5. 🗄️ DB 실측 (anon 키 · RLS)

| 시도 | 결과 |
|---|---|
| 정상 글 INSERT (제안·버그) | **201** |
| `likes: 999` / `status: 'applied'` / 1자 제목 / 1자 내용 / `kind: 'vip'` / 13자 닉네임 / 남의 이메일 | 모두 **401** (RLS `with check` 위반) |
| 공감 RPC 두 번 | `1` → `2` (그 외 경로로 likes 변경 불가 · PATCH·DELETE 직접 호출 **401**) |
| 공개 조회에서 `user_email` 컬럼 | **401** (컬럼 권한 없음 — 개인정보 비노출) |
| 어드민 화면(실제 구글 로그인) | 제보 목록 실데이터 조회 → **상태 변경(접수됨→반영됨)** → **삭제 7건** → `제보 0건` |

검증용으로 만든 글 7건(REST 2 · 앱 UI 5)은 **모두 삭제**해 현재 게시판은 비어 있습니다.

### 6. ✅ 검증 · 📁 바뀐 파일

- `npm test` → `ALL_TESTS_OK` (제보 게시판 신규 60여 항목 · 어드민 API 확장 · 화면 스모크 669/669)
- `npm run export:web` → 정상 (`dist` + PWA 주입)
- 실서버 390×844 / 1440×900 스크린샷 11장 확인 (`LIVE_VERIFY_OK`, 콘솔·페이지 에러 0)
- 검증 스크립트: `scripts/verify_reelpin_v223.py`

- `supabase/feedback.sql` — 테이블·제약·인덱스·RLS·공감 RPC·어드민 RPC 3종
- `src/services/feedback.js` — 유형/상태 정의, 글 검사, 30초 쿨다운, 상대 시각, 정렬/필터, Supabase 조회·등록·공감
- `src/components/FeedbackBoardModal.js` — 게시판 모달(2탭·정렬·카드·글쓰기·빈 화면)
- `src/screens/ProfileScreen.js` — `제안 · 버그 제보` 행(앱 정보 아래)
- `src/components/MenuDrawerModal.js` · `App.js` — 게시판 열기 연결
- `api/admin.js` · `server/admin-db.js` — `view=feedback`, `update-feedback-status`, `delete-feedback`
- `src/screens/AdminScreen.js` — 4번째 탭 `제보` · 필터 · 상태 변경 · 삭제 모달 · 미리보기 데이터
- `test/feedback-test.mjs`(신규) · `test/admin-test.mjs` · `test/ssr-smoke.jsx` · `test/collections-test.mjs` · `test/run-tests.mjs` · `package.json`

## v2.22.0에서 달라진 점 (2026-11-17) — 🔍 추출 로직 전체 점검 (Precision-first)

상훈 님이 `994t_EyrIiA` 결과를 보고 주신 요청입니다.

> "누가 봐도 닭볶음탕 쇼츠인데 왜 광어 15,000 원이 나왔을까?"
> "이 영상만 고쳐서 될 건 아닌거 같고, 전체적인 로직 점검을 1번 해 봐야 될 거 같애"

### 1. 원인 — "아무 낱말이나 검색어가 되고, 지도가 1건이라도 주면 그대로 저장"

예전 파이프라인은 **① 제목·설명·댓글에서 낱말을 뽑아 검색어로 쓰고 → ② 지도가 1건이라도 돌려주면 그 1위를 저장**했습니다.
그래서 상호가 없는 쇼츠는 **지역·메뉴·수량·채널명**이 검색어가 되었고, 그 낱말이 우연히 들어간 **다른 동네 다른 가게**가 정답처럼 저장됐습니다.

| 제목·설명에서 뽑힌 것 | 그대로 검색했을 때 | 실제 가게 |
|---|---|---|
| `1마리` | `광어1마리15000원` | 가평 `산골농원` |
| `솥뚜껑` | 충남 공주 `솥뚜껑매운탕` | 가평 `산골농원` |
| `인스타`·`휴가` | `인스타호텔`(양산)·`휴가펜션`(가평) | 가평 `산골농원` |

### 2. 바뀐 정책 — **상호 근거가 없으면 지도 1위를 믿지 않고 영상 AI 로**

- **`classifyQuery(검색어)`** — 검색어를 `store`(상호 근거 있음) / `area`(지역·업종·메뉴·수량·수식어·채널명뿐)로 나눕니다.
  - `가평 닭볶음탕`·`닭볶음탕`·`순대국`·`오마카세`·`24시`·`3대`·`1인분`·`무한리필`·`인생맛집`·`노포`·`가성비`·`웨이팅` → **area** (가게를 특정하지 못함)
  - `가평 산골농원`·`성수동 베통`·`디오디아` → **store**
- **`candidateMatchesQuery(후보, 검색어)`** — 지도 1위라도 **이름이 검색어의 상호를 포함**하고(예: `런던베이글뮤지엄` ⊃ `런던베이글`) **동네가 어긋나지 않을 때만** 채택합니다. 아니면 저장하지 않습니다.
- **AI 영상 분석은 이제 "지도 0건일 때"가 아니라 "상호를 확신하지 못했을 때"** 부릅니다. AI 가 읽은 상호로 지도를 **다시 조회**해 정답을 찾습니다.
- **AI 도 못 찾으면** 엉뚱한 가게를 저장하는 대신, 가게를 특정하지 못한 검색어로 찾은 후보를 **`확인 필요`** 로 보여 주고 화면에
  **`가게 이름 없이 "가평 솥뚜껑 닭볶음탕" 으로 찾은 비슷한 곳이에요 · 저장 전에 확인해 주세요`** 를 띄웁니다(다른 동네 후보는 목록에서 제외).
- **느려지지 않게**: 작성자가 적은 **📍·상호:·[가게]·따옴표 상호**가 있거나 지도 이름이 검색어 상호와 맞으면 **AI 를 부르지 않습니다**(0.4~0.6초).

### 3. 오탐 차단 목록 (제목·설명·해시태그·댓글)

| 갈래 | 막은 것 |
|---|---|
| 메뉴·음식 | `닭볶음탕` `솥뚜껑` `순대국` `파스타` `오마카세` `돈까스` `부대찌개` 등 80여 개 (`MENU_WORDS`) |
| 수량·가격·시간 | `1마리` `2인분` `80,000원` `1만원` `24시` `3대` `2호점` (`isQuantityOrPriceToken`) |
| 홍보 수식어 | `인생` `역대급` `미친맛` `숨은맛집` `줄서는집` `노포` `가성비` `무한리필` `찐` 등 |
| 채널·플랫폼 | `#미니로운생활` 같은 **채널 이름**, `인스타` `유튜브` `쇼츠` `구독자` |
| 여행 주제어 | `휴가` `나들이` `드라이브` `캠핑` `차박` |
| 동네 오인 | `짜장면`(면으로 끝나는 음식)을 동네로 보지 않음 · 반대로 `동대문` `쌍문` `이문` `외대앞` 등 **동네 이름 60여 곳**을 지역으로 인식 |

### 4. 댓글은 두 종류로 나눴습니다

- **업로더(작성자) 고정댓글** — 작성자가 가게 정보를 적어 두는 자리라 **설명글과 같은 강한 근거**로 씁니다. (`/api/youtube` 가 `ownerComment`·`channelTitle` 을 함께 돌려줍니다)
- **시청자 댓글** — 잡담(`질문`·`미니님`·`8만원??`)이 섞이므로 **이름이 똑같은 가게만** 채택하는 약한 후보. 예전처럼 1순위 검색어를 차지하지 않습니다.

### 5. 📱 라이브 검증 (`https://reelpin.vercel.app` · 390×844 · iPhone UA · 커밋 `47e664b`)

| 쇼츠 | 제목 | 결과 | 걸린 길 |
|---|---|---|---|
| `994t_EyrIiA` | 닭 1마리 80,000원?! 솥뚜껑 닭볶음탕?! | **산골농원** (경기 가평군 설악면) · `AI 영상 분석으로 찾았어요 · "산골농원" (가평)` | AI 영상 분석 |
| `LPLE_SH2b9U` | 6천원 부대찌개집 발견...ㄷㄷ | **착한부대찌개** (서울 도봉구 쌍문동) · `AI 영상 분석으로 찾았어요 · "착한부대찌개" (쌍문동)` | AI 영상 분석 |
| `2QZPPEle9IY` | 한달 전 예약 필수인 제주도 정말 특별한 횟집 | **엄마손횟집** (제주시 연동) · `"연동 엄마손횟집"` | 즉시(설명글 상호, AI 없음) |

- 스크린샷: `downloads/reelpin-v222/01-994t_EyrIiA-result.png` · `02-2QZPPEle9IY-result.png` · `03-LPLE_SH2b9U-result.png` (+ 진행 문구 `*-stage.png`)
- 검증 스크립트: `scripts/verify_reelpin_v222.py` (390×844 · iPhone UA · 콘솔/페이지 에러 수집 → `LIVE_VERIFY_OK`)

### 6. 📁 바뀐 파일

- `src/services/extractor.js` — `MENU_WORDS`·`explicitStoreNames`·`classifyQuery`·`candidateMatchesQuery`·`ownerCommentOf` 신설, `extractPlaces` 파이프라인(상호 근거 등급 → AI → 확인 필요), `searchMultiPlaces` 이름 검증, 채널명·메뉴·수식어·동네 인식 보강
- `api/youtube.js` — `ownerComment`(업로더 고정댓글) · `channelTitle`(채널 이름) 추가
- `test/extractor-test.mjs` — v2.22 케이스 **40여 개** 추가(명확한 상호 표기·검색어 등급·후보 검증·994t 전체 흐름·AI 호출 여부·고정댓글)
- `test/proxy-test.mjs` — 지도 목 응답을 실제 이름으로(후보 검증 통과 확인)
- `test/ssr-smoke.jsx` · `test/collections-test.mjs` — 버전 표기 v2.22.0

### 7. ✅ 검증

- `npm test` → `ALL_TESTS_OK` (추출기 200여 · 프록시 · API · 위치 · 클라우드 · 분류 · 검색/클러스터 · 가봤어요/메모 · 컬렉션 · 영업상태 · 어드민 · 화면 스모크 653/653)
- `npm run export:web` → 정상 (`dist` + PWA 주입)
- 실서버 3케이스 390×844 스크린샷 확인 (`LIVE_VERIFY_OK`, 페이지 에러 0)

## v2.20.2에서 달라진 점 (2026-11-17) — 🍜 빈 배너 미노출 · 토스트 내리기 · `내 장소 검색` · 클러스터 22px

상훈 님이 아이폰(390×844)으로 v2.20.1 을 쓰시고 주신 네 가지입니다.

> "혹시 가게명 찾기로 검색하면 저 국수그림 나오는 큰 영역은 어떻게 하면 좋을까? 뭔가 가게들마다 나오는 유니크한 이미지가 있을까?? 없다면 그냥 미노출하는건 어떨까"
> "지도에 핀을 꽂았어요 떴다 사라지는 건 위치를 조금만 더 내려줘 (장소상세 헤더랑 색상이 겹쳐보이네)"
> "돋보기 버튼의 타이틀은 내장소 검색 으로 해줘"
> "첨부한 이미지처럼 겹쳐서 2로 표현되는건 설정을 바꿀 수 있는거야?? 최대한 안묶어 보여주고 싶은데"

### 1. 🍜 사진이 없으면 큰 배너 자체를 그리지 않음 (가게명 찾기 결과)

| | 이전 (v2.20.1) | 지금 (v2.20.2) |
|---|---|---|
| 사진 있음 (유튜브 썸네일 · 사진으로 찾기) | 사진 배너 + 이름 라벨 | **그대로** |
| 사진 없음 (가게명 직접 검색) | 베이지 타일(`#F3E6D8`) + 큰 🍜 (132px 높이) | **배너 미노출** — 결과 목록이 바로 시작 |

- `src/screens/PasteScreen.js` — 히어로 카드를 `{!!heroThumbnail && ( … )}` 로 감싸고 `heroTile`·`heroEmoji` 스타일과 이모지 타일 폴백을 삭제. 목록 각 행의 작은 분류 아이콘 타일은 그대로입니다.

### 2. 🔔 토스트를 핀 상세 시트 헤더 **아래**로

- 원인: `App.js` 가 핀 상세 시트가 열려 있으면 `placement="top"` + `Toast` 의 고정 `top: 152` 를 썼는데, 시트 헤더(분류 색)가 **약 118~184px** 를 차지해 토스트가 헤더 한가운데를 덮었습니다.
- `src/components/Toast.js` — `TOAST_TOP`(152) · `SHEET_MAX_HEIGHT_RATIO`(0.86) · `SHEET_HEADER_HEIGHT`(70 · 실측) · `SHEET_TOAST_GAP`(12) 와 `toastTopBelowSheetHeader(containerHeight)` 추가. **390×844 실측 → top 200px** (시트 상단 118.2 + 헤더 70 + 여백 12).
- `App.js` — 탭 화면 높이를 `onLayout` 으로 재서(`screenHeight`) 그 값으로 토스트 위치를 계산합니다. 시트가 닫혀 있으면 예전처럼 **플로팅 탭바 바로 위**(bottom 92)입니다.

### 3. 🔍 돋보기 팝업 타이틀 = `내 장소 검색`

- `src/components/SearchOverlayModal.js` — 헤더 타이틀과 인풋 접근성 이름을 `내 장소 검색` 으로, `src/components/AppHeader.js` — 돋보기 버튼 접근성 이름도 같게 맞췄습니다.

### 4. 📍 클러스터 기준 46px → 22px

| | 이전 (v2.20.1) | 지금 (v2.20.2) |
|---|---|---|
| 기준 거리 `CLUSTER_THRESHOLD_PX` | 46px | **22px** |
| 핀 동그라미 18px 기준 | 조금만 가까워도 `2` | **거의 포개진 경우만** `2` |
| 30px·41px 떨어진 두 핀 | `2` 하나 | **각자의 핀 + 이름 라벨** |

- `src/utils/cluster.js` — `CLUSTER_THRESHOLD_PX = 22`. 묶는 규칙(union-find · 대표 좌표 = 무리 중심 · 배지 탭하면 확대)과 네이버 지도·Leaflet 두 엔진의 공유는 그대로입니다.
- `test/search-cluster-test.mjs` — 새 임계값으로 유닛 테스트 갱신(22px 포함/22.5px 제외 · 30px 는 안 묶임 · 12px 사슬 · 줌 10→24px 풀림).

### 5. 📱 라이브 검증 (`https://reelpin.vercel.app` · 390×844 · 커밋 `2d0c0bd`)

`reelpin-verify-v2.20.2/check-390x844.mjs` 로 **로컬 dist → 라이브** 두 번 실측(둘 다 **VERIFY_OK**, 이슈 0). 라이브는 네이버 지도(정식 키), 로컬은 도메인 미등록이라 Leaflet 폴백 — 두 경로가 같은 `pinIconHtml`·`clusterPoints` 를 씁니다.

| 화면 | 실측 결과 |
|---|---|
| A) 가게명 찾기 `검단 카페` 결과 | `찾은 가게 5곳` · 베이지 배너 **0개** · 큰 🍜 **0개** → 머리말 바로 아래 `전체 선택` + 후보 5행 |
| B) 돋보기 팝업 헤더 | `내 장소 검색` (부제 `내 핀 2곳에서 찾기 · 가게명 · 동네 · 메뉴 · 메모`) |
| C) 저장 → 지도 + 핀 상세 시트 + 토스트 | 토스트 `지도에 핀을 꽂았어요 · 카페요일` top **200px**, 시트 헤더 118.2~**188.2px**(카페 민트 `rgb(20, 184, 166)`) → **겹칩 0 · 여백 11.8px** |
| D) 445m(≈옛 46px 면 `2`) 떨어진 두 핀 | 클러스터 배지 **0개** · 개별 핀 3개 · 두 핀 **29px**(라이브) / **41px**(로컬) · 라벨 `검단 이니야` `당하 순대국` |
| E) 유튜브 쇼츠 링크 추출(회귀) | `추출된 장소 1곳` · 썸네일 배너 **그대로**(높이 132px) — 사진이 있는 결과는 유지 |

스크린샷: `reelpin-verify-v2.20.2/A2-search-result-from-top-390x844.png` · `B1-search-overlay-title-390x844.png` · `C1-toast-below-sheet-header-390x844.png` · `D1-two-pins-not-clustered-390x844.png` · `E1-link-thumbnail-banner-kept-390x844.png` (리포트: 같은 폴더 `local-report.json` · `live-report.json`)

## v2.20.1에서 달라진 점 (2026-11-17) — ✅ 핀 체크 배지 제거 · 게스트 프로필 · Apple 로그인 준비 중

상훈 님이 아이폰으로 v2.20.0 을 쓰시고 주신 세 가지입니다.

> "가본 곳 Y일 경우, 초록색 체크 핀은 없애고 텍스트만 지금처럼 초록색으로 표시되도록 남겨두는게 좋을 것 같아"
> "그리고 로그아웃 했는데 어떻게 상단에 이상훈이라고 뜨는지 모르겠어"
> (추가 지시) 카카오 로그인은 연동 완료 · Apple 로그인은 유료 Apple Developer 계정 전까지 보류

### 1. ✅ 가봤어요 핀 — 초록 원형 체크 배지만 제거, 초록 라벨은 그대로

| | 이전 (v2.20.0) | 지금 (v2.20.1) |
|---|---|---|
| 핀 동그라미 (웹) | 오른쪽 위에 **초록 원형 `✓` 배지** (12×12, 흰 테두리) | **배지 없음** — 분류 색 동그라미만 |
| 핀 동그라미 (네이티브 MapCanvas) | 핀 머리 위 **초록 `✓` 배지** | **배지 없음** |
| 아래 이름 라벨 | `✓ 가게이름` + 초록 글씨(`#0A7D4E`) + 초록 테두리 | **그대로** (요청대로 유지) |
| `가봤어요` 필터 · 목록 `✓ 방문완료` · 상세 시트 체크박스 | — | **그대로** |

- `src/components/RealMapView.web.js` — 마커 HTML 에서 `pinVisitedBadgeHtml()` 호출과 함수 자체를 삭제(죽은 코드 0). `pinLabelHtml()` 의 `(visited ? '✓ ' : '')` · `colors.visitDark` 글씨 · `hexToRgba(colors.visit, 0.7)` 테두리는 유지.
- `src/components/MapCanvas.js` — `styles.visitBadge`/`visitBadgeText` 와 배지 View 삭제, 라벨의 `(pin.visited === true ? '✓ ' : '')` 유지.

### 2. 👤 로그아웃 상태 = `게스트` (이름의 출처는 로그인한 계정 하나)

- 원인: `App.js` 가 `<MenuDrawerModal name="이상훈" handle="odol" />` 로 **고정값**을 넘겼고, `MenuDrawerModal` 기본값도 `name = '이상훈'`, `handle = 'odol'` 이었습니다. `ProfileScreen` 은 받은 값을 그대로 그려서 `cloudUser === null`(로그아웃)에도 이름이 찍혔습니다.
- 새 `src/utils/profileIdentity.js` — `profileIdentity(cloudUser)` 하나로 정리합니다.
  - 로그인 전: `displayName '게스트'` · `subline '로그인하면 핀이 클라우드에 동기화돼요'` · 이름/핸들 `''`
  - 로그인 후: `user_metadata.full_name` → `name` → `nickname` → 이메일 앞자리 순으로 이름, 핸들은 `preferred_username`/`nickname` → 이메일 앞자리. **확인되지 않은 값은 지어내지 않습니다.**
- `App.js` — `adoptCloudSession` 이 `user_metadata` 도 보관하고, `profile = profileIdentity(cloudUser)` 를 `MenuDrawerModal` 에 넘깁니다(하드코딩 제거).
- `MenuDrawerModal.js` — 기본값 `''` 로 바꾸고, 넘겨받은 값이 없으면 `cloudUser` 에서 만듭니다.
- `ProfileScreen.js` — 이름이 없으면 **회색 아바타 + 사람 아이콘 · `게스트` · 로그인 안내 두 줄** (플랜 칩은 숨겨 안내 문장이 잘리지 않게), 이름이 있으면 **코랄 아바타 + 이니셜 + `@핸들 · 무료/프로 플랜`**. 하단 제작 크레딧(`기획 이상훈 · 개발 오돌`)은 그대로입니다.

### 3. 🍎 Apple 로그인 = `준비 중` (카카오·구글은 정상)

- `src/services/cloudSync.js` — `OAUTH_PROVIDERS` 의 apple 에 **`pending: true`**, `OAUTH_PENDING_MESSAGE`, `oauthProviderReady(id)` 추가. `signInWithOAuth('apple')` 은 **Supabase 를 부르지 않고** `{ ok:false, error:'provider-pending', message:OAUTH_PENDING_MESSAGE }` 를 돌려줍니다(오류 페이지로 넘어갈 경로 0).
- `src/screens/ProfileScreen.js` — Apple 버튼은 **opacity 0.45 + `준비 중` 꼬리표**, 버튼 아래 `Apple 로그인은 준비 중이에요 · 카카오나 구글로 로그인해 주세요` 한 줄. 누르면 안내 토스트가 뜨고 페이지 이동은 없습니다.
- `App.js` — `handleOAuth` 도 같은 가드로 한 번 더 막습니다(`cloudMessage` + 토스트).
- `src/components/Toast.js` — 검증용 `testID="toast"`.

### 4. 📱 라이브 검증 (`https://reelpin.vercel.app` · 390×844 · 커밋 `86bcf82`)

`reelpin-verify-v2.20.1/check-390x844.mjs` 로 **로컬 dist → 라이브** 두 번 실측(둘 다 **VERIFY_OK**, 이슈 0). 라이브는 네이버 지도(정식 키)로, 로컬은 도메인 미등록이라 Leaflet 폴백으로 그려졌고 **두 경로 모두 같은 `pinIconHtml`** 을 씁니다.

| 화면 | 실측 결과 |
|---|---|
| A) 가봤어요 핀 2곳 (검단 이니야·당하 순대국) | 초록 원형 체크 배지 **0개** · 라벨 `✓ 검단 이니야` `✓ 당하 순대국` 글씨 `rgb(10, 125, 78)` |
| B) 로그아웃 「내 정보」 상단 | **`게스트`** · `로그인하면 핀이 클라우드에 동기화돼요` (254×17px, 말줄임 0) · `이상훈`·`@odol` 없음 |
| D) 소셜 로그인 | `Apple 준비 중`(opacity 0.45) · 카카오·구글 그대로 · Apple 눌러도 **URL 그대로** + 토스트 `Apple 로그인은 준비 중이에요. 구글이나 카카오 로그인을 이용해 주세요.` |
| C) ☰ 시트 | `릴스핀 v2.20.1` |

- 스크린샷: `reelpin-verify-v2.20.1/A1-visited-pin-no-badge-390x844.png` · `B1-guest-profile-390x844.png` · `D1-apple-pending-390x844.png` · `C1-menu-version-390x844.png`

### 5. 📁 바뀐 파일

- 새 파일: `src/utils/profileIdentity.js` · `reelpin-verify-v2.20.1/check-390x844.mjs`
- 고친 파일: `src/components/RealMapView.web.js` · `src/components/MapCanvas.js` · `src/components/MenuDrawerModal.js` · `src/components/Toast.js` · `src/screens/ProfileScreen.js` · `src/services/cloudSync.js` · `App.js` · `test/ssr-smoke.jsx` · `test/visit-memo-test.mjs` · `test/collections-test.mjs` · `package.json` · `app.json`

### 6. ✅ 검증

- `npm test` — **ALL_TESTS_OK** (v2.20.1 검사 18건 신설 — 배지 0 · 라벨 초록 유지 · 게스트/로그인 프로필 · Apple 준비 중 · 스모크 **629/629**)
- `npm run export:web` — **에러 0건**

## v2.20.0에서 달라진 점 (2026-11-17) — 🕒 영업 중·브레이크타임·휴무일 & 📝 AI 한줄 메모 자동 채우기

상훈 님이 v2.19.3 을 보시고 고르신 두 가지입니다.

> "1번 2번 좋은거같네 한번 해봐줄까!?"
> (1번: 지금 영업 중 / 브레이크타임 / 휴무일 표시 · 2번: 저장할 때 AI 한줄 메모 자동 채우기 — 추천 메뉴·주차·아기의자/웨이팅 팁)

### 1. 🕒 영업 상태 — 실제 데이터로만 계산합니다

| 상태 | 배지 | 조건 |
|---|---|---|
| 영업 중 | `🟢 영업 중` | 오늘 영업시간 안 (`21:30까지`) |
| 브레이크타임 | `🟠 브레이크타임 (17:00까지)` | 브레이크 구간 안 — **끝나는 시각**까지 보여 줌 |
| 오늘 휴무 | `🔴 오늘 휴무` | 정기휴무 요일 · 임시휴무 날짜 (아래에 `다음 영업 수 08:00~21:00`) |
| 영업 종료 | `⚪ 영업 종료` | 오늘 영업이 끝남 |
| 영업 전 | `⚪ 영업 전 (11:30 오픈)` | 아직 열기 전 |
| 미확인 | `⚪ 영업시간 미확인` | 영업시간 데이터가 없음 — **지어내지 않습니다** |

- `src/utils/openingStatus.js` — **한국 시간(Asia/Seoul)** 기준으로 계산합니다(기기 시간대와 무관, Intl 없으면 UTC+9 폴백). 요일별 행과 `매일` 행, 자정을 넘기는 영업(18:00~02:00), 브레이크·라스트오더, 정기휴무 요일, 임시휴무 날짜를 모두 다룹니다.
- `api/kakao-place.js` — 카카오맵 장소 패널(`place-api.map.kakao.com/places/panel3/{id}`)의 `open_hours` 를 요일별로 파싱. 릴스핀 후보는 대부분 카카오 로컬에서 오므로(`placeUrl = place.map.kakao.com/{id}`) **저장한 핀 대부분이 이 경로**로 영업시간을 얻습니다.
- `api/naver-place.js` — 네이버 플레이스 상세 페이지의 `__APOLLO_STATE__` 에서 `newBusinessHours`(요일·브레이크·라스트오더·정기휴무·임시휴무)와 `informationTab`(주차·시설)을 파싱.
- `src/services/placeInfo.js` — 핀의 `naverPlaceId`/카카오 `placeUrl` 로 위 두 API 중 맞는 쪽을 부르고, **6시간 캐시**(`hoursCheckedAt`). 실패하면 10분 뒤 다시 시도.
- `src/screens/MapScreen.js` — **보고 있는 핀 + 반경 500m 안의 핀(최대 3곳)** 의 영업시간을 조용히 확인해 핀에 저장합니다(그래서 배너에도 실제 상태가 뜹니다). 영업시간은 **기기 로컬 스냅샷**이라 클라우드 스키마(핀 컬럼)는 그대로입니다.
- `src/components/PinDetailSheet.js` — 분류 칩 바로 아래에 배지 + 오늘 요약(`오늘 11:30~21:30 · 브레이크 15:30~17:00`). 휴무일에는 `다음 영업 수 08:00~21:00`.
- `src/components/GeofenceBanner.js` — 반경 500m 배너의 부제 줄 앞에 작은 상태 뱃지(초록/주황/회색). **확인된 경우에만** 그립니다.

### 2. 📝 AI 한줄 메모 자동 채우기

- `api/gemini.js` — 영상·사진 분석 응답에 **`memo: { recommendedMenu, parking, kidsOrWaitingTip }`** 를 추가하고, "**영상에 실제로 나온 내용만**, 모르면 빈 문자열" 규칙을 프롬프트에 못 박았습니다.
- `src/services/extractor.js` — Gemini 결과를 `analysis.memo` 로 받아(`memoPartsOf`) 영상·사진 추출 결과에 `memoDraft` 를 실어 보냅니다. 설명글·제목에 표식이 붙은 정보(`추천 메뉴:` · `주차 불가` · `아기의자 있음` · `웨이팅 20분`)도 함께 뽑아 **AI 초안을 앞에, 설명글 초안을 뒤에** 합칩니다(`mergeMemoDrafts` — 같은 종류는 앞의 것만).
- `src/utils/memoDraft.js` — 조각을 `"추천: 소금빵 · 주차 불가 · 아기의자 있음"` 한 줄(120자)로. **없는 항목은 아예 만들지 않습니다.**
- `src/screens/PasteScreen.js` — 후보가 뜨면 `한줄 메모` 입력란을 **자동으로 채우고**(`setMemo(draft)`) 위에 `✨ AI가 한줄 메모 초안을 채웠어요 · 그대로 저장해도 되고, 고쳐도 돼요` 를 띄웁니다. 그대로 `[선택한 N곳 저장]` 을 누르면 `pin.memo` 로 저장되고, 한 글자라도 고치면 안내가 사라집니다. `가게명 찾기` 에는 원문이 없으므로 초안을 비웁니다.

### 3. 📱 라이브 검증 (`https://reelpin.vercel.app` · 390×844 · 커밋 `6e71301`)

`reelpin-verify-v2.20/check-390x844.mjs` 로 **로컬 dist → 라이브** 두 번 실측(둘 다 **VERIFY_OK**, 이슈 0). 로컬은 같은 스크립트가 `/api/kakao-place` · `/api/naver-place` 를 **실제 함수**로 받아 주고, 라이브는 Vercel 함수가 응답합니다 — 같은 코드·같은 업스트림입니다.

| 화면 | 실측 결과 |
|---|---|
| A) 칸다소바 홍대점 (실제 브레이크 15:30~17:00 · 15:45 고정) | `🟠 브레이크타임 (17:00까지)` · `오늘 11:30~21:30 · 브레이크 15:30~17:00` |
| B) 원당진순대국 (오늘이 실제 정기휴무) | `🔴 오늘 휴무` · `다음 영업 수 08:00~21:00` |
| C) place id 없는 핀 | `⚪ 영업시간 미확인` 만 (배지 없음) |
| D) 반경 500m 배너 (칸다소바 홍대점 · 12:00 고정) | 배너 부제 줄에 **`영업 중`** 뱃지 |
| E) 저장 화면 (설명글 표식) | 한줄 메모 = **`추천: 소금빵 · 주차 불가 · 아기의자 있음`** + `AI가 한줄 메모 초안을 채웠어요` |
| F) ☰ 시트 | `릴스핀 v2.20.0` |

- 스크린샷: `reelpin-verify-v2.20/A1-breaktime-badge-390x844.png` · `B1-closed-today-badge-390x844.png` · `C1-hours-unknown-390x844.png` · `D1-banner-open-badge-390x844.png` · `E1-memo-autofill-390x844.png` · `F1-menu-version-390x844.png`
- 서버 함수 실측(라이브): `kakao-place?id=787855354` → 원당진순대국 `closedDays:['화']` · `kakao-place?id=2057792795` → 화 11:30~21:30 · 브레이크 15:30~17:00 · 추천 메뉴(마제소바 등) · `주차 불가` · `naver-place?id=1736095566` → 매일 11:30~21:30 · 라스트오더 21:00 · 추천 메뉴 3개 · `주차 불가`

### 4. 📁 바뀐 파일

- 새 파일: `api/naver-place.js` · `api/kakao-place.js` · `server/place-info.js` · `src/utils/openingStatus.js` · `src/utils/memoDraft.js` · `src/services/placeInfo.js` · `test/opening-status-test.mjs`
- 고친 파일: `src/components/PinDetailSheet.js` · `src/components/GeofenceBanner.js` · `src/screens/MapScreen.js` · `src/screens/PasteScreen.js` · `src/services/extractor.js` · `api/gemini.js` · `src/utils/pins.js` · `src/services/cloudSync.js` · `App.js` · `MenuDrawerModal.js` · `ProfileScreen.js` · `package.json` · `app.json`

### 5. ✅ 검증

- `npm test` — **ALL_TESTS_OK** (영업 상태·한줄 메모 초안 테스트 신설 · API 핸들러 테스트 확장 · 화면 렌더 스모크 **610/610**)
- `npm run export:web` — **에러 0건**

## v2.19.3에서 달라진 점 (2026-11-17) — 🎛️ 왼쪽 지도 도구 ↔ `내 위치` FAB 하단 정렬

상훈 님이 `https://reelpin.vercel.app`(v2.19.2)을 아이폰으로 쓰시고 캡처(`IMG_9092`)와 함께 주신 한 가지:

> "내위치랑 가본곳만보기(왼쪽 동그라미 버튼) 하단 정렬 좀 맞춰줘ㅠㅠ"

### 1. 원인 — 좌우가 서로 다른 바닥선·다른 크기를 쓰고 있었습니다

| | 왼쪽 `🎛️` (MapToolsMenu) | 오른쪽 `내 위치` (MapScreen) |
|---|---|---|
| 바닥값 | `tabBar.controlsBottom` = **76** | `mapControls.actionBottom` = **92** |
| 크기 | **44×44** (`TOOLS_TOGGLE_SIZE`) | **46×46** (`mapControls.fabSize`) |

그래서 왼쪽 원이 **16px 더 내려와** 있었고 지름도 2px 작았습니다 — 상훈 님 `IMG_9092` 에서 왼쪽 `🎛️` 가 `NAVER` 로고 선 아래, 오른쪽 `내 위치` 가 그 위에 보이던 비대칭이 이것입니다.

### 2. 고친 방법 — `theme.mapControls` 한 값으로 통일 (`src/theme.js` · `src/components/MapToolsMenu.js`)

- `mapControls` 에 **`toolsToggleSize: fabSize`(46)** · **`toolsToggleBottom: actionBottom`(92)** 를 추가해, 왼쪽 토글이 오른쪽 FAB 과 **같은 바닥선·같은 지름**을 쓰게 했습니다. 값을 베껴 적지 않고 같은 값을 참조하므로, 앞으로 오른쪽 스택을 옮기면 왼쪽이 자동으로 따라옵니다.
- `MapToolsMenu` 는 `col { left: 12, bottom: mapControls.toolsToggleBottom }` · `TOOLS_TOGGLE_SIZE = mapControls.fabSize` 로 바뀌었습니다(`tabBar` import 는 더 쓰지 않아 제거).
- 알약(`N / N 핀 표시 중`) · 펼친 카드 · 토글은 여전히 **아래 끝 고정 세로 column(gap 8)** 이라 알약·카드가 8px 간격으로 버튼 위로 따라 올라가고 **겹침 0** 입니다.

### 3. 📱 라이브 검증 (`https://reelpin.vercel.app` · 390×844 · 커밋 `310a8ba` · Vercel Production success)

`reelpin-verify-v2.19.3/check-390x844.mjs` 로 **로컬 dist → 라이브** 두 번 실측(둘 다 **VERIFY_OK**, 이슈 0):

| 항목 | 실측값 |
|---|---|
| 왼쪽 `🎛️` 토글 | `top` **706.0** · `bottom` **752.0** · **46×46** |
| 오른쪽 `내 위치` FAB | `top` **706.0** · `bottom` **752.0** · **46×46** |
| 좌우 정렬 차이 | **top 0.00px · bottom 0.00px** |
| 알약·펼친 카드 | 알약은 토글 위 8px · 펼친 카드 아래 끝 → 토글 위 8px · 카드↔알약 겹침 0 |
| 하단바·NAVER 로고 | 두 버튼 아래 끝 → 플로팅 하단바 위 **26px** (겹침 0) |
| `가본 곳만` 켜짐 | 코랄 알약형이 되어도 높이 **46** 유지 · 아래 끝 차이 **0.00px** |
| 버전 | ☰ 시트 `릴스핀 v2.19.3` |

- 스크린샷: `reelpin-verify-v2.19.3/A1-aligned-collapsed-390x844.png` · `B1-aligned-open-menu-390x844.png` · `B2-aligned-visited-on-390x844.png` · `C1-menu-version-390x844.png`

### 4. 📁 바뀐 파일

- `src/theme.js` — `mapControls.toolsToggleSize` · `toolsToggleBottom` 추가(오른쪽 FAB 과 같은 값 참조)
- `src/components/MapToolsMenu.js` — `col.bottom = mapControls.toolsToggleBottom` · `TOOLS_TOGGLE_SIZE = mapControls.fabSize`
- `src/components/MenuDrawerModal.js` · `src/screens/ProfileScreen.js` · `package.json` · `app.json` — 버전 `2.19.3`
- `test/ssr-smoke.jsx` · `test/collections-test.mjs` — v2.19.3 검사 3건 추가(좌우 바닥선·46px 통일 / MapToolsMenu 가 그 값을 씀 / 알약·카드가 토글 위), 버전 검사 12건 갱신

### 5. ✅ 검증

- `npm test` — **ALL_TESTS_OK (화면 렌더 스모크 591/591)**
- `npm run export:web` — **에러 0건**

## v2.19.2에서 달라진 점 (2026-11-17) — 🎨 상세 헤더 분류색 · `‹` 만 남긴 뒤로 · ↔ 지도 버튼 자리

상훈 님이 `https://reelpin.vercel.app`(v2.19.1)을 아이폰으로 직접 쓰시고 캡처(`IMG_9091`)와 함께 주신 3가지:

> "1. 가볼곳이면 레이어팝업 상단 색상도 파랗게 바꿔줘 (첨부 이미지 참조) 즉, 탭 색상과 동일하게 헤더색상을 바꿔줘"
> "2. 분류 관리, 지오펜스 알람 변경 등 레이어팝업의 뒤로 버튼의 한글은 없애줘 ( < 만 나오게 해줘)"
> "3. 지도 화면에서 확대축소 버튼과 내위치 버튼 위치를 바꾸자"

### 1. 장소 상세 헤더 = 그 핀의 분류 색 (`src/components/PinDetailSheet.js`)

- 헤더 배경이 v2.14.1 의 고정 브랜드 주황(`#FF5A36`)에서 **`getCategoryColor(pin.category)`** 로 바뀌었습니다 — `맛집` 코랄 `#FF5A36` · `카페` 민트 `#14B8A6` · `가볼곳` 블루 `#3B82F6` · 커스텀 분류는 각 분류 고유색. 지도 핀·상단 필터 칩·분류 배지가 쓰는 **같은 함수**라 한 화면에서 색이 어긋나지 않습니다.
- 시트 안 `분류` 칩으로 분류를 바꾸면 `pin.category` 가 바뀌고 헤더 색도 **그 자리에서** 따라 바뀝니다(실측: 가볼곳 블루 → `맛집` 탭 → 코랄).
- 흰 가게 이름(19px 굵게)에는 **얇은 그림자**(`rgba(15,23,42,0.30)`)를 더해 민트처럼 밝은 분류 색 위에서도 또렷하고, 드래그 핸들(`rgba(255,255,255,0.45)`)·반투명 흰 원 `✕`(`rgba(255,255,255,0.22)`)는 그대로입니다.
- **본문 끝 여백**을 `tabBar.floatTop + 10`(76px)으로 늘려, 시트가 화면 바닥까지 내려와도 맨 아래 `네이버지도 / 카카오맵 열기` 두 버튼이 플로팅 하단바 알약에 가리지 않습니다(실측 43px 여유).

### 2. 레이어 팝업 서브 페이지 뒤로 = `‹` 하나 (`src/components/LayerSheet.js` · `src/screens/ProfileScreen.js`)

- `LayerSheet` 서브 헤더의 `‹ 뒤로` → **`‹` 아이콘만**. 아이콘 크기 20 · 누를 수 있는 넓이 30×30 은 그대로 두고(hitSlop 10), 화면 낭독기용 `accessibilityLabel="뒤로"` 는 유지합니다.
- `내 정보` 가 시트 밖에서 단독 화면으로 뜰 때 쓰는 `ProfileScreen` 의 서브 헤더(`분류 관리` · `지오펜스 알림 반경` · `알림 설정` · `앱 정보`)도 같은 규칙 — 화면에는 `‹` 만, `aria-label="뒤로"` 유지, 제목이 가운데 오도록 왼쪽 자리 폭(68px)은 그대로.

### 3. 지도 오른쪽 아래 — 위 = `+ / −`, 아래 = `내 위치` (`src/theme.js` · `MapScreen.js` · `RealMapView.web.js`)

- 스택 순서를 뒤집었습니다. 예전(아래 = `+ / −` · 위 = `내 위치`) → 지금(**아래 = `내 위치` FAB · 위 = `+ / −` 박스**).
- 값은 여전히 `theme.mapControls` 한 곳: `stackBottom = 26 + tabBar.floatTop`(탭바·NAVER 로고 위) → `actionBottom = stackBottom`(FAB) → `zoomBottom = actionBottom + fabSize + stackGap`(+/− 박스) → `panelBottom`(주변 목록 패널). 실측 390×844: `+ / −` 박스 top 628 · `내 위치` FAB top 706 · 두 컨트롤 겹침 0 · 오른쪽 끝선 378px 일치 · FAB 아래 끝이 하단 알약 위 26px.

### 4. 📱 라이브 검증 (`https://reelpin.vercel.app` · 390×844 · 커밋 `af9fa40` · Vercel Production success)

`reelpin-verify-v2.19.2/check-390x844.mjs` 로 **로컬 dist → 라이브** 두 번 실측(둘 다 **VERIFY_OK**, 이슈 0):

| 항목 | 실측값 |
|---|---|
| ① 가볼곳 상세 헤더 | `가볼곳` 핀(`송도 센트럴파크`) 시트 헤더 배경 **`rgb(59, 130, 246)`**(#3B82F6) · 분류 배지도 `가볼곳` |
| ① 헤더가 분류를 따라감 | 시트 안 `분류` 칩에서 **`맛집`** 탭 → 헤더 즉시 **`rgb(255, 90, 54)`**(#FF5A36) |
| ① 하단 여백 | `네이버지도 열기` 버튼 아래 끝이 하단 알약 위로 **43px** (가림 0) |
| ② 서브 뒤로 버튼 | `분류 관리` 서브 헤더 뒤로 버튼 innerText **`""`** (한글 없음) · `aria-label="뒤로"` 유지 · 눌러서 내 정보 복귀 OK · 버튼 폭 30px |
| ③ 지도 스택 | **위 = `+ / −`**(top 628) · **아래 = `내 위치`**(top 706) · 겹침 0(간격 10px) · 오른쪽 끝선 **378px 일치** · 하단 알약 위 26px |
| 버전 | 시트 발끝 `릴스핀 v2.19.2` |

- 스크린샷: `reelpin-verify-v2.19.2/A1-blue-pin-detail-header-390x844.png` · `A2-header-follows-category-390x844.png` · `B1-menu-sub-back-chevron-only-390x844.png` · `C1-map-zoom-above-locate-390x844.png` · `C2-map-after-zoom-out-390x844.png`

### 5. 📁 바뀐 파일

- `src/components/PinDetailSheet.js` — 헤더 배경 = `getCategoryColor` · 이름 그림자 · 본문 `paddingBottom: tabBar.floatTop + 10`
- `src/components/LayerSheet.js` — 서브 뒤로 버튼 `‹` 아이콘만 (30×30 히트 영역 · `aria-label` 유지)
- `src/screens/ProfileScreen.js` — 단독 서브 헤더 뒤로도 `‹` 만 (`subBackText` 제거) · 버전 `2.19.2`
- `src/theme.js` — `mapControls` 스택 순서 교체(`stackBottom` → `actionBottom`(FAB) → `zoomBottom`(+/−) → `panelBottom`)
- `src/screens/MapScreen.js` · `src/components/RealMapView.web.js` — 주석·`bottom` 값이 새 순서를 따름
- `src/components/MenuDrawerModal.js` · `package.json` · `app.json` — 버전 `2.19.2`
- `test/ssr-smoke.jsx` · `test/collections-test.mjs` — v2.19.2 검사 17건 추가, 옛 동작 고정 18건 갱신

### 6. ✅ 검증

- `npm test` — **ALL_TESTS_OK (화면 렌더 스모크 588/588)**. v2.19.2 로 **17건 추가**(분류색 헤더 5 / 뒤로 `‹` 4 / 지도 스택 5 / 여백·버전 등 3)하고, 예전 동작을 고정하던 18건(주황 헤더 · `+ / −` 아래 · 2.19.1 표기 등)은 v2.19.2 동작에 맞게 갱신했습니다.
- `npm run export:web` — **에러 0건**.

## v2.19.1에서 달라진 점 (2026-11-17) — 🪟 팝업 3종 통일 · ✅ 가봤어요 체크 · 🔔 알림 설정 · 📍 시군구동

상훈 님이 `https://reelpin.vercel.app`(v2.19.0)을 직접 써보시고 주신 6가지:

> "1. 돋보기 버튼 클릭 시 & 알림모음 버튼 클릭 시 화면은 내정보 화면의 레이어팝업 형태와 동일하게 구현 (높이 및 배경 딤처리도 동일하게)"
> "2. 지도의 목록보기 버튼 클릭 시 화면도 1번과 동일하게 구현"
> "3. 장소 상세 화면은 '가봤어요' 체크로 변경 (지금과 반대로)"
> "4. 내정보 화면 안에 알림 설정 추가"
> "5. 내정보 화면 안에 있는 '저장한 장소', '내지도 공유하기'는 '분류 관리' 상단으로 이동"
> "6. 장소검색의 추천 장소에는 시군구동 까지 표현 (현재는 동 만 나옴)"

### 1. 레이어 팝업 통일 — `src/components/LayerSheet.js` (신규)

- **네 화면이 같은 틀**: `내 정보`(MenuDrawerModal) · `돋보기`(SearchOverlayModal) · `알림 모음`(AlertInbox) · `목록 보기`(MapScreen → PinListView) 이 모두 `<LayerSheet>` 를 씁니다. 값은 상수 한 곳 — `SHEET_HEIGHT = '86%'` · `SHEET_BACKDROP_COLOR = 'rgba(15,23,42,0.55)'` · `SHEET_CORNER_RADIUS = radius.xxl(28)`.
- **딤(바깥) 탭 닫기** + 헤더 오른쪽 **반투명 흰 원 `✕`** 둘 다 있고, 서브 페이지에서는 헤더 아이콘 자리가 **`‹ 뒤로`** 로 바뀝니다.
- **돋보기**: 검색 인풋 · 추천 장소 · 인기 검색 장소는 그대로, 틀만 시트로 (헤더 `🔍 장소 검색` + 내 핀 N곳 부제).
- **알림 모음**: 반경 안 저장 장소 목록은 그대로, 시트 높이가 78% → **86%**(내 정보와 동일)로 바뀌고 `지도에서 보기` 는 시트 발끝에 붙었습니다.
- **목록 보기**: 전체 화면 전환 대신 **지도 위 레이어 팝업** — 지도·헤더까지 어둑해지고, `✕` · 바깥 탭 · 시트 안 `지도 보기` 가 모두 지도로 돌아갑니다(돌아갈 때 보이던 핀 전체가 한눈에 들어오게 범위 맞춤). 목록 본문은 `PinListView embedded` 모드로 시트 안을 채웁니다.

### 2. 장소 상세 `가봤어요` = 체크박스 (`PinDetailSheet.js`)

- 예전: 미방문이면 라벨이 **`아직 안 가봤어요`** 로 뒤집혀 보였습니다(그래서 '반대로' 느껴짐).
- 지금: 미방문 = **빈 체크박스 + `가봤어요`** (`다녀왔으면 눌러서 체크해 두세요`), 체크 = **초록으로 채워진 박스 + `가봤어요 (방문 완료)`** + 체크 날짜. 탭하면 토글.
- 저장은 예전과 **완전히 같은 값**(`visited: true/false` · `visitedAt`)이라 지도 핀의 초록 ✓, 목록의 `✓ 방문완료`, `가본 곳만 보기` 필터와 100% 일치합니다. 스위치·체크박스는 `aria-checked` 로 상태를 노출합니다.

### 3. 내 정보 › `알림 설정` (`ProfileScreen.js` · `MenuDrawerModal.js` · `App.js` · `storage.js`)

- 설정 목록이 **4행**이 됩니다: `분류 관리` · `지오펜스 알림 반경` · **`알림 설정`** · `앱 정보`.
- `알림 설정 ›` 서브 페이지(`‹ 뒤로` 포함): **`반경 내 알림` 스위치**(켜짐/꺼짐 문구 + 반경 표기) · 권한 안내(`브라우저 알림창으로도 함께 알려드려요` / `브라우저 알림이 꺼져 있어 앱 안 배너로만` / `이 브라우저에는 알림창이 없어 앱 안 배너로`) · **`지오펜스 알림 반경 ›`** 행으로 반경 설정과 바로 연결.
- 스위치 값은 **App 이 하나만** 갖고(`alertsEnabled`) 지도 탭과 공유합니다 — 지도 왼쪽 하단 `근처 알림` 스위치와 **같은 상태**이고, 켜면 위치 추적 감시가 시작됩니다. 기기 저장 키 `reelpin.alerts.v1`.
- 켤 때 브라우저/기기 알림 권한을 **누른 그 자리에서** 한 번 묻고, 결과를 토스트로 알립니다(권한이 없으면 앱 안 배너로 알린다고 사실대로).

### 4. 내 정보 순서 (`ProfileScreen.js`)

- ① 통합 계정·클라우드 동기화 카드 → ② **저장한 장소(저장 요약) → 내 지도 공유하기** → ③ **설정 4행** → ④ 프로 안내 → 발끝 `릴스핀 v2.19.1`.
- `저장한 장소` · `내 지도 공유하기` 가 `분류 관리` **위로** 올라와, 자주 쓰는 요약·공유가 먼저 보입니다.

### 5. 장소 검색 지역 표기 = 시·군·구·동 (`src/utils/areaLabel.js` 신규)

- 핀의 `area`(추출기가 지번주소에서 뽑은 동)만으로는 `당하동` 까지만 나왔습니다 → **주소에서 시/도·시·군·구를, `area` 에서 동을** 모아 붙입니다.
- `인천 서구 당하동` · `서울 강남구 역삼동` · `경기 고양시 일산서구 일산동` 처럼 표기(시/도는 `인천광역시 → 인천`, `경기도 → 경기` 로 짧게).
- 주소가 없거나 지역을 못 읽으면 **지어내지 않고** `당하동` 처럼 동만 보여 줍니다. 검색 결과·추천 행 모두 `분류 · 인천 서구 당하동` 형식.

### 6. ✅ 검증

- `npm test` — **ALL_TESTS_OK (화면 렌더 스모크 571/571)**. v2.19.1 로 34건 추가(팝업 통일 10 / 가봤어요 체크 5 / 알림 설정 6 / 내 정보 순서 3 / 시군구동 8 / 버전 1 등)하고, 버전 표기·검색 팝업 레이어·☰ 헤더 검사 등 기존 12건은 v2.19.1 동작에 맞게 갱신했습니다.
- `npm run test:collections` — ☰ 서브 페이지 4종 · 버전 2.19.1 검사로 갱신해 **통과**.
- `npm run export:web` — **에러 0건**.

### 7. 📱 라이브 검증 (`https://reelpin.vercel.app` · 390×844 · 커밋 `9c0758b` · Vercel Production success)

`reelpin-verify-v2.19.1/check-390x844.mjs` 로 **로컬 dist → 라이브** 두 번 실측(둘 다 **VERIFY_OK**, 이슈 0):

| 항목 | 실측값 |
|---|---|
| 목록 보기 시트 | `0, 118.17 · 390×725.83`(화면의 86%) · 위 모서리 `28px` · 딤 `rgba(15,23,42,0.55)` · 지도가 뒤에 그대로 남음 · `✕` 닫힘 · 바깥 탭 닫힘 |
| 돋보기 시트 | **같은 값** `0, 118.17 · 390×725.83` · `28px` · `rgba(15,23,42,0.55)` |
| 알림 모음 시트 | **같은 값** · 헤더 `🔔 알림 모음 / 내 위치 반경 500m 안 2곳` |
| 내 정보 시트 | **같은 값** — 네 화면이 한 컴포넌트라 높이·딤·모서리가 완전히 같음 |
| 시군구동 | 추천 장소 = `맛집 · 인천 서구 당하동` · `카페 · 서울 강남구 역삼동` · `맛집 · 경기 고양시 일산서구 일산동` |
| 내 정보 순서 | 계정 카드 → 저장한 장소 → 내 지도 공유하기 → 설정 목록(DOM 순서 확인) · `알림 설정` 행 있음 · 발끝 `릴스핀 v2.19.1` |
| 알림 설정 | `‹ 뒤로` 서브 페이지 · 스위치 `aria-checked` **false → true** · `켜짐` 문구 · `지오펜스 알림 반경 ›` 연결 |
| 가봤어요 | 미방문 `가봤어요`(빈 박스·`aria-checked=false`) → 탭 → `가봤어요 (방문 완료)`(초록 ✓·`aria-checked=true`) → 목록 `✓ 방문완료` 배지까지 같은 값 |

- 스크린샷: `reelpin-verify-v2.19.1/A1-map-list-sheet-390x844.png` · `B1-search-sheet-district-390x844.png` · `C1-alert-sheet-390x844.png` · `D1-profile-sheet-order-390x844.png` · `D2-alerts-setting-off-390x844.png` · `D3-alerts-setting-on-390x844.png` · `E1-visit-unchecked-390x844.png` · `E2-visit-checked-390x844.png` · `E3-list-visited-badge-390x844.png`

### 8. 📁 바뀐 파일

- 새 파일: `src/components/LayerSheet.js` · `src/utils/areaLabel.js`
- 고친 파일: `src/components/SearchOverlayModal.js` · `src/components/AlertInbox.js` · `src/components/MenuDrawerModal.js` · `src/components/PinListView.js` · `src/components/PinDetailSheet.js` · `src/screens/ProfileScreen.js` · `src/screens/MapScreen.js` · `src/storage.js` · `App.js` · `test/ssr-smoke.jsx` · `test/collections-test.mjs` · `package.json` · `app.json`

## v2.19.0에서 달라진 점 (2026-11-16) — 📂 컴팩트 아이콘 하단바 · ☰ = 내 정보 · 컬렉션 탭

상훈 님 요청:

> "하단바는 지도, 저장, 컬렉션 으로 구성"
> "내정보는 헤더 우측 상단의 짝대기 3개와 머지함."
> "컬렉션 메뉴는 너가 추천한 1번 내용대로 구성" (저장한 핀을 테마·코스별로 묶어 보고, 그 묶음만 지도 보기/공유)
> "하단바는 한글명을 지우고 아이콘만 노출하되, 좌우 폭을 좀 줄임 (지금의 절반정도로)"

### 1. 하단바 (`TabBar.js` · `theme.tabBar`)

- 탭 = **`지도` · `저장(＋)` · `컬렉션`** 3칸, **아이콘만**(`map` / `add` / `folder`) — 화면에 보이는 한글 라벨 0개. 화면 낭독기용 `accessibilityLabel`/`aria-label` 은 `지도 · 저장 · 컬렉션` 그대로.
- 폭 **190px**(예전 358px 의 절반 남짓) · 높이 54 · 바닥에서 12px 뜬 알약 · `alignSelf: center` · `rgba(255,255,255,0.92)` + `blur(12px)` + 그림자.
- 켜진 탭 = **연한 코랄 원형 하이라이트**(`rgba(255,90,54,0.12)`, 44×34) + 코랄 아이콘. 가운데 `＋` 는 코랄 원(켜지면 딥 네이비).
- `theme.tabBar` = `width 190 · height 54 · bottom 12 · floatTop 66 · controlsBottom 76` 한 곳에서 값을 관리하고, 지도 왼쪽 하단 도구·`N / N 핀 표시 중` 알약, 오른쪽 `내 위치` FAB·`+ / −`, NAVER 로고가 이 값만큼 함께 올라갑니다 — **겹침 0**.

### 2. ☰ = 내 정보 (`MenuDrawerModal.js` · `ProfileScreen.js` · `App.js`)

- `내 정보` 탭 삭제 → 헤더 오른쪽 `☰` 가 여는 시트가 **「내 정보」** 그 자체가 됩니다. 시트 머리는 다크 차콜 `☰ 내 정보 / 계정 · 동기화 · 설정 ✕`, 높이 86%.
- 시트 본문(`ProfileScreen` panel 모드) = **통합 계정 카드**(이름·핸들·플랜 + 계정·클라우드 동기화: 로그인/회원가입/매직링크/카카오·구글·Apple, 로그인 후 `지금 동기화`·`로그아웃`) → **설정 3행**(`분류 관리 ›` · `지오펜스 알림 반경 ›` · `앱 정보 ›`) → **저장 요약**(저장된 핀 / 가본 곳 / 안 가본 곳 + `+ 핀 추가`) → **내 지도 공유하기** → **프로 안내**.
- 3행을 누르면 **시트 안에서** 서브 페이지가 열립니다 — 시트 머리가 `‹ 뒤로` + 서브 제목(`분류 관리` / `지오펜스 알림 반경` / `앱 정보`)으로 바뀌고, `‹ 뒤로` 로 목록으로 복귀. 시트를 닫으면 다음에 열 때는 항상 내 정보부터.
- v2.16 ☰ 메뉴가 갖고 있던 `지도 공유` · 저장 요약은 위 카드들로 **중복 없이** 합쳐졌습니다.

### 3. 컬렉션 (`CollectionsScreen.js` · `utils/collections.js` · `storage.js` · `MapScreen.js`)

- **목록** — `+ 새 컬렉션`(이름 28자 · 한 줄 설명 40자 · 테마 이모지 10종 · 포인트 색 6종, 같은 이름은 거절) / 카드마다 이모지 · 이름 · 설명 · `N곳 · 가본 곳 M` · 담긴 곳 미리보기 칩 · **`[지도에서 보기]` `[공유]` `[관리]`**. 컬렉션이 없으면 안내 + `첫 컬렉션 만들기`.
- **상세** — 컬렉션 정보(지도/공유/수정/지우기) + **저장한 내 핀 전체 목록의 체크박스**로 한 번에 담기·빼기(`aria-checked`) + 핀 줄의 `[지도]` 로 그 핀을 지도에서 열기 + `담은 순서` 목록. 이름·설명·이모지·색 수정, 삭제는 한 번 더 확인.
- **지도에서 보기** — 지도 탭으로 이동해 **그 컬렉션의 핀만** 표시(분류·검색·방문 필터는 `전체`로 되돌리고 지도를 그 핀들에 맞춤). 상단에 **`📂 컬렉션명 N곳 ×`** 해제 칩.
- **공유** — `📂 이름 · N곳` + `1. 가게 (분류 · 동네)` 목록 + **그 핀들만 담은 `?share=` 지도 링크**. 공유 시트가 없으면 클립보드로 복사.
- **저장** — `reelpin.collections.v1`(웹 localStorage · 앱 AsyncStorage). 핀을 지우면 `pruneCollections` 가 그 id 를 컬렉션에서도 정리하고, 깨진 값은 `normalizeCollections` 가 걸러 냅니다.

### 4. ✅ 검증

- `npm test` — **ALL_TESTS_OK (화면 렌더 스모크 537/537)**. v2.19 로 25건 추가(탭바 아이콘 전용·3탭·폭 190·접근성 이름·컨트롤 lift 5 / ☰ 머지·서브 3종·앱 배선 7 / 컬렉션 목록·카드·빈 상태·체크박스·공유·지도 칩·저장·정리 8 + 버전 1 등) 하고, 버전·탭 이름·내 정보 위치·☰ 서브 페이지 관련 15건은 v2.19 동작에 맞게 갱신.
- `npm run test:collections` — **컬렉션 테스트 46건 전부 통과**(만들기·이름 검사·수정·담기/빼기 순서·핀 삭제 정리·공유 문구·정규화·저장 키).
- `npm run export:web` — **에러 0건**.
- 390×844 실측: `reelpin-verify-v2.19/check-390x844.mjs` (A 지도 하단바 · B 컬렉션 만들기→담기→지도 필터 · C ☰ 내 정보/서브 페이지, 단계별 새 창) → **VERIFY_OK**.

### 5. 📱 라이브 검증 (`https://reelpin.vercel.app` · 390×844 · 커밋 `7f6d842` · Vercel Production success)

| 항목 | 실측값 |
|---|---|
| 하단바 | `100,778 · 190×54` · `rgba(255,255,255,0.92)` · `999px` · `blur(12px)` · 바닥 여백 12px · **중심 x=195(가운데 정렬)** |
| 탭 3칸 | `지도 109,783` / `＋ 168,783` / `컬렉션 227,783` — 각 `54×44`, **글자 0개(아이콘만)** |
| 겹침 | 왼쪽 알약 `12,685 · 101×31` · 왼쪽 도구 `12,724 · 46×44` · 내 위치 FAB `332,626` · 축소 `343,717` — 하단바(y=778) 위 → **겹침 0** |
| 컬렉션 | 빈 상태 → `새 컬렉션`(`검단 점심 코스` / `회사 근처 12시~1시` / 🍜) → 상세에서 핀 2곳 체크(`aria-checked=true` 2) → 목록 카드 `1개 컬렉션 · 2곳 담김` · `2곳 · 가본 곳 1` |
| 컬렉션 지도 | `[지도에서 보기]` → 상단 칩 `🍜 검단 점심 코스 2곳` `16,117 · 153×34` · `×` 로 해제(칩 0개) |
| ☰ 시트 | `0,118 · 390×726` — `내 정보 / 계정 · 동기화 · 설정` · 통합 계정 카드 · 설정 3행 · 저장 요약 |
| 서브 페이지 | `분류 관리`(분류 3개·`기본` 잠금·`추가`) → `‹ 뒤로` 복귀 · `지오펜스 알림 반경`(300m/500m/1km) · `앱 정보`(`릴스핀 v2.19.0` · `com.odol.reelpin`) |
| 버전 | 라이브 번들 `릴스핀 v2.19.0` (☰ 앱 정보 · 하단 시트 발끝) |

- 스크린샷: `reelpin-verify-v2.19/A1-map-compact-tabbar-390x844.png` · `B1-collections-empty-390x844.png` · `B2-collection-create-sheet-390x844.png` · `B3-collection-detail-pins-390x844.png` · `B4-collections-list-card-390x844.png` · `B5-map-collection-filter-390x844.png` · `C1-header-menu-merged-390x844.png` · `C2-menu-sub-categories-390x844.png` · `C3-menu-sub-radius-390x844.png` · `C4-menu-sub-about-390x844.png`

### 6. 📁 바뀐 파일

- 새 파일: `src/screens/CollectionsScreen.js` · `src/utils/collections.js` · `test/collections-test.mjs`
- 고친 파일: `src/components/TabBar.js` · `src/components/MenuDrawerModal.js` · `src/screens/ProfileScreen.js`(panel 모드) · `src/screens/MapScreen.js`(컬렉션 필터) · `src/theme.js` · `src/storage.js` · `App.js` · `src/components/AppHeader.js` · `test/run-tests.mjs` · `test/ssr-smoke.jsx` · `package.json` · `app.json`

## v2.18.0에서 달라진 점 (2026-11-16) — 🫧 플로팅 하단바 · 내 정보 서브 페이지 · 저장 헤더 통일 · 지도 흰 칩

상훈 님 요청 (첨부 `IMG_9090` — hypevibe 하단 바):

> "공통 1. 하단 바 형태를 첨부한 이미지처럼 플로팅 디자인으로 바꿀 수 있니?"
> "1. 상단에 이름 영역과 맨 하단에 클라우드 동기화& 로그아웃 영역을 합쳐서 맨 상단으로 올려줘"
> "2. 분류관리는 별도의 페이지로 / 3. 지오펜스 알림 반경 설정도 / 4. 앱버전 번들ID 영역도 별도의 페이지로 들어가서 설정할 수 있게 해줘"
> "1. 전체 풀페이지로 뜨는거 유지하고, 상단 헤더를 돋보기(검색) 화면과 동일하게 / 2. 원탭 테스트 영역은 지워줘 / 3. 릴스 링크 탭명을 릴스.쇼츠로 찾기 로 / 4. 클립보드로 붙여넣기 버튼 없애줘"
> "1. 상단 분류 영역을 흰색 투명하게 / 2. 목록보기 버튼을 분류 맨 앞에 두고, 아이콘 형태로 변경해줘"

### 1. 공통 — 플로팅 하단 탭바 (`TabBar.js` · `theme.tabBar`)

- 화면 바닥에 붙은 직사각형 바 → **바닥에서 12px 뜬 둥근 알약**(높이 58 · 좌우 16 여백 · `borderRadius: 999` · `rgba(255,255,255,0.92)` · 웹 `backdropFilter: blur(12px)`).
- 선택된 탭 = **연한 코랄 알약**(`rgba(255,90,54,0.12)`) + 코랄 아이콘·글씨, 나머지는 회색 아이콘. 구성은 그대로 `지도 · 저장(+) · 내 정보`.
- 탭바는 `position: absolute` 로 **화면 높이를 차지하지 않습니다**(지도·목록이 끝까지 참). 대신 `theme.tabBar` = `height 58 · bottom 12 · floatTop 70 · controlsBottom 80` 한 곳에서 값을 관리하고, 지도 쪽 컨트롤이 이 값만큼 함께 올라갑니다.

### 2. 지도 (`MapScreen.js` · `FilterChips.js` · `RealMapView.web.js` · `MapToolsMenu.js`)

- 분류 칩 = **흰색 반투명 알약**(`rgba(255,255,255,0.90)` + 은은한 테두리·그림자 + `#1C1C1E` 글씨), 선택 시 기존대로 코랄(`전체`) 또는 분류 색.
- 오른쪽 하단 주황 `목록 보기` 제거 → **분류 칩 가로 스크롤 맨 앞 아이콘 버튼**(`☰`, `testID="map-list-toggle"`). 눌러 보기 전환은 기존 `toggleView` 그대로. 오른쪽 스택은 파란 `내 위치` FAB 하나만 남습니다.
- 플로팅 탭바와 겹치지 않게: 왼쪽 하단 도구 `bottom: tabBar.controlsBottom(80)` · `+/−` 박스 `mapControls.zoomBottom(= 26 + 70)` · 내 위치 FAB 그 위 · 지도 안내 알약 `+70` · 그리고 **네이버 지도가 스스로 그리는 NAVER 로고는 DOM 을 찾아 `bottom` 을 76px 로 올립니다**(`liftNaverLogo`) — Leaflet 폴백은 `.leaflet-bottom { bottom }` 스타일 주입(`liftLeafletBottom`).

### 3. 저장 화면 (`PasteScreen.js` · `OverlayHeader.js`)

- 🔍 `장소 검색`(SearchOverlayModal)과 **같은 헤더 컴포넌트**(`OverlayHeader.js`)로 통일 — 다크 차콜 `#1C1C1E` · 코랄 원 아이콘 · 제목/보조줄 · 반투명 원 안 흰 `✕`. 풀페이지 모달 형태는 유지.
- 첫 탭 이름 `릴스 링크` → **`릴스·쇼츠로 찾기`**(3탭일 때는 아이콘 없이 글자만 — 390px 한 줄에 잘림 없이).
- **원탭 테스트(샘플 링크) 영역 삭제**, **`클립보드에서 붙여넣기` 버튼과 입력창 안 클립보드 아이콘 삭제**(클립보드 읽기 코드도 함께 제거 — 붙여넣기는 입력창 길게 누르기).

### 4. 내 정보 (`ProfileScreen.js`)

- 프로필(이름·플랜) 카드 + 계정·클라우드 동기화(로그인/회원가입/매직링크/소셜/로그아웃) 카드를 **하나의 상단 카드**로 통합(`testID="profile-account-card"`).
- 그 아래 **설정 목록 3행** — `분류 관리 ›` · `지오펜스 알림 반경 ›` · `앱 정보(버전·번들 ID) ›`.
- 각 행은 **화면을 덮는 별도 서브 페이지**(`profile-sub-*`)로 열리고 상단 **`‹ 뒤로`** 로 돌아옵니다. ☰ 메뉴의 `분류 관리` 도 같은 서브 페이지를 엽니다.
- 저장한 장소 · 지도 공유 · 프로 카드는 그대로 아래에 남습니다.

### 5. ✅ 검증

- `npm test` — **ALL_TESTS_OK (화면 렌더 스모크 512/512)**. v2.18 로 21건 추가: 탭바 알약/반투명/blur·position·선택 알약·3탭·theme 값·앱 배선 6건 + 흰 칩·목록 아이콘 위치·onToggleView·컨트롤 lift·NAVER 로고 lift 6건 + 저장 헤더 공용화·헤더 유지·탭 이름·원탭/붙여넣기 제거 4건 + 통합 계정 카드·설정 3행·서브 페이지 3종·☰ 메뉴 연결 5건. (기존 검증 중 버전·오른쪽 스택·클립보드 버튼·분류 카드 위치·계정 카드 위치·저장 헤더 등 15건은 v2.18 동작에 맞게 갱신)
- `npm run export:web` — 에러 0건.
- 390×844 실측 스크립트: `reelpin-verify-v2.18/check-390x844.mjs` (A 지도 · B 저장 · C 내 정보, 단계별 새 창) → `local-report.json`(로컬 dist) · `live-report.json`(라이브). 둘 다 **VERIFY_OK**.

### 6. 📱 라이브 검증 (`https://reelpin.vercel.app` · 390×844 · 커밋 `9eeb95e`)

| 항목 | 실측값 |
|---|---|
| 플로팅 탭바 | `16,774 · 358×58` · `rgba(255,255,255,0.92)` · `999px` · `blur(12px)` · 바닥 여백 12px |
| 탭 3칸 | 각 `114.7×48` (선택 탭 `rgba(255,90,54,0.12)` 알약) |
| 왼쪽 하단 | 알약 `12,681 · 101×31` · 🎛 `12,720 · 46×44` |
| 오른쪽 하단 | FAB `332,622 · 46×46` · `+/−` `343,679`/`343,713` · NAVER 로고 `340,751 · 45×10` |
| 탭바 겹침 | 위 4종 모두 탭바(y=774) 위 → **겹침 0** |
| 분류 칩 | `rgba(255,255,255,0.9)` · `999px` · 글자 `rgb(0,0,0)` · 선택(전체) `rgb(255,90,54)` |
| 목록 아이콘 | `16,72 · 34×33` — 첫 칩(x=58)보다 앞, 누르면 목록 보기 |
| 저장 헤더 = 검색 헤더 | 둘 다 `0,0 · 390×67` · `rgb(28,28,30)` · padding `13/13/16` |
| 내 정보 | 통합 계정 카드 `20,70 · 350×487` · 설정 3행 `y=585/664/743` · 서브 페이지가 `390×844` 로 덮고 `‹ 뒤로` 복귀 |
| 버전 | 라이브 번들 `릴스핀 v2.18.0` (`☰` 메뉴 · 내 정보 앱 정보 모두) |

> 라이브 1차(`cd3268f`)에서는 **NAVER 로고가 탭바 아래(`y=827`)** 로 남았습니다 — 네이버 지도가 로고 DOM 을 타일 렌더 뒤에 늦게 붙여 고정 지연(600ms)으로는 놓쳤기 때문입니다. `9eeb95e` 에서 지도 DOM 의 `MutationObserver` 로 **로고가 보이는 순간** 올리도록 고쳐 `y=751`(탭바 위)을 확인했습니다.

- 스크린샷: `reelpin-verify-v2.18/A1-map-390x844.png` · `A2-list-from-icon-390x844.png` · `B1-paste-header-390x844.png` · `B2-search-header-390x844.png` · `C1-profile-top-390x844.png` · `C2-profile-sub-categories-390x844.png` · `C3-profile-sub-radius-390x844.png` · `C4-profile-sub-about-390x844.png`

## 개발 검증 (실제로 돌린 것)

```bash
npx expo export --platform web && node scripts/patch-web-html.mjs   # = npm run export:web · 번들 빌드 + PWA 메타 주입 (에러 0건)
npm test                           # 단위·통합 + 화면 렌더 스모크 537/537 통과 (추출기·딥링크 + 웹 프록시 + API 핸들러 + 위치·거리 + 클라우드 로그인·동기화 + 분류 + 검색·클러스터링 + 검색 이동 + 가봤어요·메모·한도 + 헤더 색 통일 + v2.12 네이버 주소 보강 + v2.13 사진 AI 추출·핀 시트 높이 + v2.14 저장 화면 3탭 + v2.14.1 배너 스와이프 닫기·시트 주황 헤더 + v2.15 전 탭 공통 헤더·🔔 알림 모음·👤 계정 + v2.16 헤더 🔍·☰ + v2.17 지도 여백·왼쪽 하단 메뉴 + v2.17.1 핀 상세 딤 레이어·주변 500m 메뉴 이동 + v2.18 플로팅 탭바·흰 칩·저장 헤더 통일·내 정보 서브 페이지 + v2.19 컴팩트 아이콘 하단바·☰ 내 정보 머지·컬렉션) — 네트워크 안 타는 테스트
npm run test:extract               # 추출기 테스트만
npm run test:proxy                 # 웹 프록시 경로만 (Platform.OS='web')
npm run test:api                   # api/*.js 핸들러만 (fetch 스텁)
npm run test:location              # 거리 계산·반경 500m·위치 권한 안내·브라우저 알림
npm run test:cloud                 # Supabase 설정 해석·로그인·클라우드 핀 병합/동기화 (DB 없이 구조 검사)
npm run test:category              # 분류 직접 선택·생성·이름 변경(핀 일괄 반영)·삭제(핀 안전 폴백)
npm run test:visit                 # ✅ 가봤어요 · 📝 한줄 메모 · 🔓 무료 10개 한도 해제 (핀·검색·클라우드 폴백·공유 호환)
npm run test:collections           # 📂 컬렉션 만들기·핀 담기/빼기·핀 삭제 정리·공유 문구·지도 필터 (v2.19)
npm run test:live                  # 라이브 E2E: 실제 유튜브 → oEmbed+설명글(+댓글, 키 있을 때) → 카카오+네이버 HUB 실검색 (.env 키 필요)
```

> `npm run test:live` 는 `.env`의 실제 키로 **진짜 네트워크 호출**을 합니다.
> 키 값은 화면에 찍지 않고(앞 4자리만) 저장소·ZIP에도 들어가지 않습니다.

> 소스가 ESM + `react-native` import 를 쓰므로 `test/run-tests.mjs` 가 esbuild 로
> react-native 를 테스트 스텁(또는 react-native-web)으로 치환해 번들한 뒤 node 로 실행합니다.

## v2.17.1에서 달라진 점 (2026-11-16) — 🟠 핀 상세 딤 레이어 · `주변 500m` 를 왼쪽 하단 메뉴로 · 가본 곳만 보기 ON 즉시 반영

상훈 님 요청 (실사용 캡처 `IMG_9089`):

> "1. 가본곳만 보기가 반대로 되어있는거 같아 ON을 했을 때 안가본곳이 나오는거같아"
>
> "2. 빨간 동그라미 친 부분을 흐릿하게 표현할 수 있을까? 레이어 팝업이 떴다는걸 표현하고싶어 (첨부한 이미지 참조) 짝대기 3개 눌렀을 때 처럼 표현하면 될거같아"
>
> "3. 주변 500m 보기 버튼도 지도 왼쪽 하단의 버튼 안으로 넣을 수 있을까?"
>
> 4번("상단 카테고리 폰트와 크기도")은 **"4번은 잊어줘"** 로 내려갔습니다 — 손대지 않았습니다.

### 1. 🎛️ `가본 곳만 보기` — 규칙은 그대로, 켜면 **지도가 따라가게** (`MapScreen.js`)

먼저 필터 자체를 소스·DOM 양쪽에서 다시 확인했습니다. `filterByVisit(baseFiltered, VISIT_DONE)` 은 **`visited === true` 핀만** 남기고,
스위치의 켜짐 표시(`visitedOnly = visitFilter === VISIT_DONE`)와 필터가 **같은 값**에서 나오므로 ON 인데 미방문 핀이 남는 경로는 없습니다
(라이브 390×844 재현: 5곳 중 가본 2곳 → ON 하면 `✓` 핀 2곳만 남음 · OFF 하면 5곳 복귀 · 새로고침 후에도 동일).

그런데도 "ON 했더니 안 가본 곳이 나온다" 로 보인 이유는 **화면이 그대로였기 때문**입니다:

- v2.17은 핀만 걸러 내고 **지도 위치·확대는 그대로** 뒀습니다. 상훈 님 핀은 대부분 다른 동네(캡처의 `내 위치에서 12km`)에 있어서, ON 을 눌러도 화면에는 아무 변화가 없고 **네이버 기본 지도의 가게 라벨**(청룡회관·쇼쿠지·투썸플레이스 …)만 남아 "안 가본 곳이 나온다" 로 읽혔습니다.
- 이제 켜면 `setFit`/`setFocus` 로 **가본 곳에 바로 맞추고**(1곳이면 그 핀으로 확대), 토스트로 `가본 곳만 보는 중 · N곳` 을 띄웁니다. 끄면 `전체 핀 N곳을 다시 보여드려요` 와 함께 전체 핀에 맞춥니다.
- 카드 문구도 상태를 말합니다 — 꺼짐 `가본 곳 2곳 / 전체 5곳` → 켜짐 **`가본 곳 2곳만 보는 중`**(초록).
- 가본 곳이 **0곳**이면 빈 지도 대신 가운데 카드 `가본 곳만 보는 중 · 아직 [가봤어요]로 체크한 곳이 없어요` + `[전체 핀 보기]` 버튼을 띄웁니다(`visited-only-empty`).
- 필터 값·규칙(문자열 `"true"` 를 방문으로 오해하지 않는 엄격 비교 포함)은 v2.10 이후 그대로입니다.

### 2. 🟠 핀 상세 시트를 **화면 최상위 레이어 + 딤**으로 (`MapScreen.js`)

- 시트를 지도 영역(`mapArea`) 안이 아니라 **`MapScreen` 맨 위**에 그립니다 → 열리면 **`Reelspin` 헤더 · 카테고리 칩 · 500m 배너**가 한꺼번에 어둑해집니다(☰ 메뉴 시트와 같은 결).
- 딤: `rgba(0, 0, 0, 0.45)` + 웹(아이폰 사파리)에서 `backdropFilter: blur(2px)` — 글자가 흐릿하게 가라앉습니다. `zIndex/elevation 40`.
- **어두운 바깥을 탭하면 닫힘**(`pin-detail-backdrop` → `onSelectPin(null)`), 안쪽 시트를 눌러도 닫히지 않습니다.
- 시트 본체는 그대로: **주황(`#FF5A36`) 헤더 고정 · `maxHeight: 86%` · 본문 `ScrollView` · `✕` 닫기**.

### 3. 🏪 `주변 500m` 를 왼쪽 하단 메뉴 안으로 (`MapToolsMenu.js` · `MapScreen.js` · `theme.js`)

```
     ● 5 / 5 핀 표시 중
   ┌──────────────────────┐
   │ 가본 곳만 보기   ( ●) │
   │ 가본 곳 2곳 / 전체 5곳 │
   │ ──────────────────── │
   │ 🏪 주변 500m 보기   › │  ← 반경 500m 안 3곳 (누르면 메뉴 접고 기존 패널)
   │ ──────────────────── │
   │  ↗ 지도 공유하기      │
   └──────────────────────┘
                    [🎛]
```

- 누르면 **메뉴를 먼저 접고** 기존 `toggleNearby`(반경 500m 패널)를 그대로 실행합니다. 행에는 `반경 500m 안 N곳`(위치를 모르면 `내 위치를 켜면 가까운 순으로`)이 붙습니다.
- 오른쪽 스택은 **`목록 보기` · `내 위치`** 두 칸 + `+ / −` 만 — `theme.mapControls.actionStackHeight` 도 두 칸 기준(`34 + 46 + 8 = 88`)으로 정리했습니다.
- 실측(390×844): 카드 `12,525 · 198×178` · 스위치 `153,542` · 주변 500m 행 `25,593 · 172×47` · 공유 `25,659` / 알약 `486` / 토글 `711` / 탭바 `780` → **겹침 0**.
- 패널은 `map-tools-nearby` 를 누르면 `12,343 · 366×226` 로 열리고 메뉴 카드는 사라지며, 알약(`y=672`)·토글(`y=711`)과 겹치지 않습니다. 검증용 `testID="nearby-panel"` 도 붙였습니다.
- 패널이 열린 채로 🎛 를 다시 펼치면 **패널을 먼저 닫아** 카드와 겹치지 않습니다(반대 방향도 동일). 검증용 `testID="nearby-panel"` 도 붙였습니다.

### 4. ✅ 검증

- `npm test` — **ALL_TESTS_OK (화면 렌더 스모크 491/491)**. v2.17.1 로 19건 추가: 딤 레이어·딤 색/블러·레이어 위치·바깥 탭 닫기·시트 본체 유지 6건 + 도구 메뉴 3줄·순서·기존 toggleNearby·개수 표시·오른쪽 스택 제거 5건 + 가본 곳만 보기(필터 의미·지도 이동·문구·0곳 안내·스위치 문구) 5건 + 메뉴/패널 겹침 방지 1건 + 버전 2건. (v2.17 검증 중 `오른쪽 스택 3칸`·`스위치=changeVisitFilter`·`카드 문구`·`버전 2.17.0` 4건은 v2.17.1 동작에 맞게 갱신)
- `npm run export:web` — **에러 0건**.
- 390×844 실측 스크립트: `reelpin-verify-v2.17.1/check-390x844.mjs` (A 메뉴 · B 주변 500m · C 가본 곳만 ON/OFF · D 딤 레이어, 단계별 새 창) → `local-report.json`(로컬 dist) · `live-report.json`(라이브).

### 5. 📱 라이브 검증 (`https://reelpin.vercel.app` · 390×844 · 커밋 `df86e25`)

| 확인 | 결과 |
|---|---|
| 펼침 메뉴 | 카드 `12,525 · 198×178` — `가본 곳만 보기 / 가본 곳 2곳 / 전체 5곳` · `주변 500m 보기 / 반경 500m 안 3곳` · `지도 공유하기` (3줄, 겹침 0) |
| 오른쪽 스택 | `목록 보기` `286,577 · 92×34` · `내 위치` FAB · `+ / −` — **주변 500m 없음** · 가로 넘침 0px |
| `주변 500m 보기` 탭 | 메뉴 **접힘** → 패널 `12,343 · 366×226` `반경 500m · 3곳`(거리 55m·188m·326m) |
| 패널이 열린 채 🎛 다시 펼침 | 패널 **닫힘** + 카드 `12,525 · 198×178` (겹침 0) |
| `가본 곳만 보기` ON | 알약 `가본 곳만 2 / 5` · 스위치 `aria-checked="true"` · 카드 `가본 곳 2곳만 보는 중` · 지도에는 **`✓ 검단 이니야`·`✓ 검단 카페` 두 곳만** |
| OFF | 알약 `5 / 5 핀 표시 중` · 토스트 `전체 핀 5곳을 다시 보여드려요` · 지도에 5곳 복귀(가까운 `검단 이니야·당하 순대국·검단 카페` 는 숫자 배지 `3` 으로 묶임) |
| 핀 상세 시트 | `pin-detail-layer` = `0,0 · 390×771`(헤더 `y=0` 포함) · 딤 `rgba(0, 0, 0, 0.45)` + `backdropFilter: blur(2px)` · 시트 헤더 `y=182` |
| 딤 바깥 탭 | 시트 **닫힘**(`pin-sheet-header` 0개) |
| 버전 | 라이브 번들에 `릴스핀 v2.17.1` (`☰` 메뉴 · 내 정보 동일) |

- 스크린샷: `reelpin-verify-v2.17.1/01-collapsed-390x844.png` · `02-tools-menu-three-rows-390x844.png` · `03-nearby-panel-from-menu-390x844.png` · `04-visited-only-on-390x844.png` · `05-visited-only-off-390x844.png` · `06-pin-sheet-dim-390x844.png` · `07-sheet-closed-by-backdrop-390x844.png`

## v2.17에서 달라진 점 (2026-11-16) — 지도 여백 정리: 500m 밖 배너 숨김 + 왼쪽 하단 펼침 메뉴(가본 곳만 보기 · 지도 공유)

상훈 님 요청:

> "가까운 저장 장소 알림 배너는 상시로 저렇게 떠 있는 건 아니지? 근처에 해당되는 핀이 있을 때만 저렇게 뜨는 거지?" → ("진짜 반경 500m 안에 들어왔을 때만 뜨고 밖일 땐 지도를 안 가리게 숨길까요?") → **"응, 그렇게 해 줘"**
>
> "그리고 미방문 아이콘, 가봤어요 아이콘, 지도 공유 버튼은 지도 왼쪽 하단에 버튼을 두고 누르면 아래 두 개가 펼쳐지면서 기능들을 할 수 있게 해 줘
> 가본곳만 보기 Y/N on off
> 지도 공유 하기 버튼"

### 1. 🔔 알림 배너는 반경 500m 안일 때만 (`src/components/GeofenceBanner.js` · `MapScreen.js`)

배너가 **어떤 상태에서 뜨는지**를 처음으로 코드에 못 박았습니다 — `MapScreen` 의 `banner.mode` + `shouldShowBanner(mode)`.

| banner.mode | 뜻 | 지도 위 배너 |
|---|---|---|
| `near` | 내 위치 반경 **500m 안**에 저장한 곳이 있음 | **뜸** (`지금` 배지 · 코랄 테두리) |
| `closest` | 반경 밖, 가장 가까운 저장 장소 | **숨김** (예전엔 늘 떠 있었음) |
| `needs-location` | 내 위치를 아직 모름 | **숨김** (오른쪽 아래 `내 위치` 버튼 · 헤더 🔔 이 안내) |
| `empty` / `none` | 저장한 핀이 없거나 좌표가 없음 | **숨김** (지도 가운데 안내 카드가 대신) |

- 500m 안에서 뜬 배너의 **위로 스와이프 닫기**(v2.14.1)는 그대로입니다.
- 반경 밖에서도 **가까운 저장 장소는 헤더 🔔 알림 모음**(최대 5곳)과 오른쪽 `주변 500m` 패널에서 그대로 볼 수 있습니다.

### 2. 🧹 상단 2번째 줄 제거 · 오른쪽 `지도 공유` 제거 (`MapScreen.js`)

- 지도 위 필터는 **1줄**(`전체 · 맛집 · 카페 · 가볼곳 · 내 분류`)만 — 예전 2번째 줄 `전체 / ○ 미방문 / ✓ 가봤어요` 는 없앴습니다.
- 오른쪽 버튼 스택은 **`목록 보기` · `주변 500m` · `내 위치`** 세 칸(예전 `지도 공유` 알약 제거).
- `theme.mapControls.actionStackHeight` 를 실제 3칸 스택에 맞춰 `34·2 + 46 + 8·2 = 130` 으로 정리했습니다(예전엔 지도 공유를 넣으면서도 두 칸 기준 값이 남아 있었음).

### 3. 🎛️ 지도 왼쪽 하단 펼침 메뉴 (`src/components/MapToolsMenu.js` 신규)

```
     ● 가본 곳만 2 / 5      ← 개수 알약 (예전 'N / N 핀 표시 중')
   ┌──────────────────────┐
   │ 가본 곳만 보기   ( ●) │  ← Y/N 스위치 (aria-checked)
   │ 가본 곳 2곳 / 전체 5곳 │
   │ ──────────────────── │
   │  ↗ 지도 공유하기      │  ← 기존 shareMyMap 그대로
   └──────────────────────┘
                    [🎛]      ← 토글 (켜져 있으면 초록 + `가본 곳만` + 점)
```

- 지도 **왼쪽 아래 12px · 아래 16px** 에 세로 column 으로 쌓아 **알약 · 카드 · 버튼이 구조적으로 겹치지 않습니다**(gap 8px).
- 카드는 위로 **150ms 페이드 + 8px 올라오기**로 펼쳐지고, **토글을 다시 누르거나 지도(메뉴 밖)를 누르면** 접힙니다. 접히면 카드는 아예 그리지 않습니다(빈 곳 탭 방지). 열려 있는 동안만 지도를 덮는 투명 막(`map-tools-backdrop`)을 둡니다.
- `가본 곳만 보기` 는 지도·목록이 함께 쓰는 `visitFilter` 한 값을 켜고 끕니다(켜면 `visited === true` 핀만 · 알약이 `가본 곳만 N / M` 으로, 토글이 초록 `가본 곳만` 으로 바뀜). 목록 보기의 방문 칩(`전체/미방문/가봤어요`)은 그대로 남아 있어 어느 쪽에서 바꿔도 같은 상태입니다.
- `지도 공유하기` 는 **기존 `shareMyMap` 그대로**(공유 시트 → 안 되면 링크 복사) 실행하고 메뉴를 닫습니다.
- 접근성: 토글 `role=button` + `aria-expanded`, 스위치 `role=switch` + `aria-checked`(react-native-web 은 `accessibilityState` 만으로 `aria-checked` 를 그리지 않아 직접 넘깁니다).
- 폴백 지도(네이버 인증 실패 시)의 `임시 지도 표시` 안내 알약은 왼쪽 아래 도구 위(`bottom: 108`)로 올리고, 도구 메뉴가 펼쳐져 있을 때는 감춥니다(`hideNotice`).

### 4. ✅ 검증

- `npm test` — **ALL_TESTS_OK (화면 렌더 스모크 472/472)**. v2.17로 **38건 추가**: 배너 상태 4건 + 지도 배너 게이트 6건 + 방문 칩·지도 공유 제거 5건 + 왼쪽 도구·펼침 카드 11건 + Y/N 규칙 5건 + 공유 배선 2건 + 상태·버전·안내(폴백 안내 감춤 포함) 5건. (기존 v2.10·v2.14.1·v2.16 검증 중 `지도 상단 방문 칩`·`지도 공유 버튼`·`위치 전 안내 배너`·`개수 알약`·`배너 키/닫힘` 을 쓰던 8건은 v2.17 동작에 맞게 갱신)
- `npm run export:web` — **에러 0건**.
- 390×844 렌더 검사: `reelpin-verify-v2.17/check-390x844.mjs` (Playwright · 반경 밖/안 두 컨텍스트 · 실측 리포트 `local-report.json` · `live-report.json`).

### 5. 📱 라이브 검증 (`https://reelpin.vercel.app` · 390×844 · 커밋 `d985b64`)

| 확인 | 결과 |
|---|---|
| **반경 500m 밖**(시청) 배너 | `geofence-banner` **없음** · 상단은 분류 칩 한 줄(`y=70`) · `N / N 핀 표시 중` 알약 `12,672 · 101×31` · `지도 도구 펼치기` 버튼 `12,711 · 46×44` · **가로 넘침 0px** |
| 방문 칩 2번째 줄 | `visit-filter` **0개** (지도 화면) |
| 오른쪽 `지도 공유` | 접힌 지도에 **글자 없음** · 스택은 `목록 보기` `286,535 · 92×34` · `주변 500m` · `내 위치` |
| 왼쪽 버튼 탭 → 펼침 | 카드 `12,591 · 198×112` · 스위치 `153,608 · 44×26`(`aria-checked="false"`) · `지도 공유하기` `25,659 · 172×33` · 알약 `552` · 토글 `711` → **겹침 0**(gap 8px) · 지도 먹는 막 1개 |
| `가본 곳만 보기` ON | 알약 `가본 곳만 2 / 5` · 스위치 `aria-checked="true"` · 토글 `가본 곳만`(초록) · 지도에서 **안 가본 핀 사라짐**(본문에 `문래동 소금빵 · 당산 곱창 · 신길 카페` 없음, `✓ 영등포아바이순대국 · ✓ 여의도 국수` 만) |
| 메뉴 밖 지도 탭 | 카드 **접힘**(`map-tools-menu` 0개) |
| **반경 500m 안**(영등포) | 배너 `0,111 · 390×61` — `반경 500m 앞, 저장한 맛집이 있어요` · `영등포아바이순대국 · 0m` · `지금` (칩 `y=70` 아래, 겹침 0) |
| 같은 화면에서 `가본 곳만` ON | **배너는 그대로** · 카드의 핀만 남음(`todoShown []`) |
| 위치를 반경 밖(시청)으로 옮김 | 배너 **사라짐** · 알약 `5 / 5 핀 표시 중` 으로 복귀 |

- 스크린샷: `reelpin-verify-v2.17/01-out-of-range-clean-map-390x844.png` · `02-tools-menu-open-390x844.png` · `03-visited-only-390x844.png` · `04-collapsed-after-map-tap-390x844.png` · `05-in-range-banner-390x844.png` · `06-in-range-visited-only-390x844.png` · `07-out-of-range-after-move-390x844.png` · `live-report.json` · `check-390x844.mjs`
- 참고: 검증 브라우저가 **해외 IP**라 첫 접속에서 네이버 지도 인증이 잠깐 실패해 `임시 지도 표시` 알약이 함께 찍힌 컷(01~04)이 있습니다. 앱 동작·좌표 실측값은 같고, 알약이 없는 컷(05~07)이 실제 사용 화면입니다.

## v2.16에서 달라진 점 (2026-11-16) — 🔍 호갱노노처럼 헤더(`🔍` · `🔔` · `☰`) + 검색 레이어 팝업 · `☰` 메뉴

상훈 님 요청:

> "호갱노노 상단 헤더 영역처럼 유사하게 갈 수 있을까? 왼쪽 상단에는 릴스핀에 대한 로고를 넣고
> 우측 상단에는 돋보기 버튼 알림 짝대기 3개
> 돋보기 버튼은 검색 역할을 하는 거고, 누르면 검색 텍스트 인풋 박스와 추천장소. 그리고 검색 인기 장소 이게 저장 형태의 레이업 팝업으로 나오면 될 거 같아."

### 1. 🔍 `🔍` · `🔔` · `☰` 세 아이콘 헤더 (`AppHeader.js`)

| | 지도 탭 | 저장 탭 | 내 정보 탭 |
|---|---|---|---|
| 🔍 돋보기 | ✅ | ✅ | ✅ |
| 🔔 알림 모음 (반경 500m 숫자 뱃지) | ✅ | ✅ | ✅ |
| ☰ 짝대기 3개 (메뉴) | ✅ | ✅ | ✅ |
| ✕ (지도로) | — | ✅ (기존 유지) | — |

- **예전 `👤 로그인` 알약/이니셜 아바타는 헤더에서 걷어내고 ☰ 메뉴 안 계정 카드로** 옮겼습니다 — 헤더 오른쪽은 호갱노노처럼 **세 아이콘으로 통일**. 로그인 상태는 `☰` 오른쪽 아래에 **작은 초록 점**만 표시합니다.
- 아이콘은 다크 차콜(`#1C1C1E`) 위 **반투명 흰 필 + 흰 라인 아이콘** — v1.8 모달·v2.11 저장 화면과 같은 규칙.
- 390px 실측(네 아이콘): `🔍 226–258 · 🔔 264–296 · ☰ 302–334 · ✕ 340–372` · 간격 6px · **오른쪽 끝 372 ≤ 390 · 가로 넘침 0px**.

### 2. 🔍 검색 레이어 팝업 (`src/components/SearchOverlayModal.js` 신규)

`🔍` 을 누르면 **저장 화면(PasteScreen)과 같은 형태의 전체 레이어**(상단 다크 차콜 `장소 검색` + `✕`, 아래 흰 카드)가 올라옵니다.

| 구역 | 동작 |
|---|---|
| ① 검색 인풋 | 내 핀의 **가게명 · 지역 · 주소 · 분류 · 메뉴태그 · 한줄 메모**를 실시간 검색 (v2.5 `utils/searchPins` 의 같은 규칙 — 띄어쓰기·대소문자 무시, 여러 낱말 AND) · `✕` 로 입력 지우기 · 결과는 **상위 6행** |
| 결과 행을 누르면 | 팝업이 닫히고 **지도 탭** → 그 핀으로 지도 이동 + **상세 시트** |
| 0곳일 때 | `‘영화장 동대문’ 은(는) 내 핀에 없어요` + **`[저장 탭에서 ‘영화장 동대문’ 찾기]`** → 저장 탭 **가게명 찾기** 탭에 그 검색어를 채워서 열립니다 |
| ② 추천 장소 | 내 위치를 알면 **가까운 저장 장소**(가까운 순 4곳 · 거리 표시), 모르면 **아직 안 가본(!visited)** 곳 + `[내 위치]` 칩(누를 때만 위치 요청) |
| ③ 요즘 인기 검색 장소 | `src/data/popularPlaces.js` 의 큐레이션 6곳 — `베통 성수 · 소금빵` · `어니언 성수 · 카페` · `영화장 · 고추삼선간짜장` · `화목순대국 · 여의도` 외 2곳. **내 핀에 이미 있으면 `내 지도 ✓` 표시 + 누르면 바로 그 핀**, 없으면 검색어로 채워 위 `[저장 탭에서 찾기]` 로 이어집니다 |

- 인기 목록은 **사람이 골라 둔 큐레이션**입니다. 조회수·인기 지수 같은 **실시간 집계 숫자는 화면에 쓰지 않습니다**(없는 통계를 지어내지 않기 — `POPULAR_PLACES_SUB` = "많이 찾는 곳을 골라 뒀어요 · 눌러서 바로 찾기").

### 3. ☰ 메뉴 시트 (`src/components/MenuDrawerModal.js` 신규)

| 항목 | 내용 |
|---|---|
| 계정 / 동기화 | 비로그인 `[로그인 / 계정 연결]` → 누르면 **내 정보 탭 계정 카드로 스크롤** · 로그인 시 **이메일 + `클라우드 동기화 켜짐 · N개 저장됨`**(맞추는 중/실패 문구도 그대로) |
| 분류 관리 | 바로가기 → **내 정보 탭 분류 관리 카드로 스크롤** |
| 지도 공유 | 내 정보 탭과 같은 동작(공유 시트 또는 링크 복사) |
| 저장 요약 | **저장된 핀 N곳 · 가본 곳 M곳 · 안 가본 곳** |
| 버전 | `릴스핀 v2.16.0` |

### 4. 🗺️ 지도 탭 — 검색창 제거로 지도가 넓어졌습니다 (`MapScreen.js`)

- 지도 위를 가리던 **`PinSearchBar` 박스를 지도 오버레이에서 제거**(헤더 🔍 로 올라감). 목록 보기(`PinListView`) 안의 검색은 그대로입니다.
- 상단 오버레이 순서를 **① 분류·방문 필터 칩 바 → ② 알림 배너(`GeofenceBanner`) → ③ 공유받은 지도 · 위치 오류** 로 정리 — 헤더 바로 아래에 칩 바만 보입니다.
- 390×844 실측: 헤더 `0–58` · 칩 바 `y=79` · 알림 배너 `y=148` → **겹침 0** · 배너 위로 스와이프 닫기는 그대로.

### 5. ✅ 검증

- `npm test` — **ALL_TESTS_OK (화면 렌더 스모크 434/434)**. v2.16으로 **41건 추가**: 헤더 4건(세 아이콘·☰ 초록 점·라인 아이콘·✕ 포함 4개) + 지도 탭 4건(검색창 제거·칩이 배너보다 위·인풋 없음·칩 유지) + 검색 팝업 15건(레이어·헤더+✕·인풋/지우기·추천/인기 두 섹션·추천 가까운 순·안 가본·빈 상태·검색 매칭·6행 truncate·추천 행 선택·닫고 지도 상세·저장 탭 이어짐·핀 없음 안내·위치 모를 때) + 인기 장소 7건 + 메뉴 8건 + 앱 배선 2건 + 순수 계산 1건.
- `npm run export:web` — **에러 0건**.
- 로컬 390×844 렌더 검사(Playwright `reelpin-verify-v2.16/check-390x844.mjs`): 헤더 좌표 · 네 아이콘 390px 안 · 칩/배너 겹침 0 · 검색 팝업 열기/검색/선택 · 인기 장소 0곳 → 저장 탭 이어짐 · 메뉴 → 분류 카드 스크롤(`scrollTop 242`).

### 6. 📱 라이브 검증 (`https://reelpin.vercel.app` · 390×844 · 커밋 `263df27`)

| 확인 | 결과 |
|---|---|
| 지도 탭 헤더 | `Reelspin 지도` + 🔍 `264` · 🔔 `302`(뱃지 **2**, `321`) · ☰ `340` · 배경 **`rgb(28,28,30)` = `#1C1C1E`** · 박스 `0,0 · 390×58` · **가로 넘침 0px** |
| 지도 위 검색창 제거 | 화면 안 `pin-search-input` **0개** |
| 칩 바 / 알림 배너 | 칩 `y=79` (헤더 바로 아래) · 배너 `y=148` → **겹침 0** |
| 🔍 검색 레이어 팝업 | 전체 화면 `390×844` · 헤더 `장소 검색` + ✕ `344,18` · 인풋 `54,80 · 306×44` · **추천 4행**(`영등포아바이순대국 21m` → `문래동 소금빵 200m` → `신길 카페 1.1km` → `당산 곱창 1.1km`) · **인기 칩 6개**(`베통 성수 · 소금빵` …) |
| 인풋에 `소금빵` | `‘소금빵’ 1곳` — `문래동 소금빵 · 카페 · 문래동` · ✕ 지우기 표시 |
| 결과 행 탭 | 팝업 닫힘 · **지도 탭** · 핀 상세 시트 `문래동 소금빵` |
| 인기 `영화장` 탭(내 핀에 없음) | 검색어 `영화장 동대문` 채움 · `0곳` 안내 + `[저장 탭에서 ‘영화장 동대문’ 찾기]` |
| 그 CTA 탭 | 팝업 닫힘 · **저장 탭 ‘가게명 찾기’** 가 열리고 입력값 `영화장 동대문` |
| ☰ 메뉴 | 시트 `390×400` · `로그인 / 계정 연결` · `분류 관리` · `지도 공유 — 5곳을 담은 링크` · **저장된 핀 5 / 가본 곳 1 / 안 가본 곳 4** · `릴스핀 v2.16.0` |
| 메뉴 → 분류 관리 | 시트 닫힘 · **내 정보 탭** 으로 이동 + 분류 관리 카드로 스크롤(`scrollTop 242`) |
| 저장 탭 헤더(네 아이콘) | 🔍 `226–258` · 🔔 `264–296` · ☰ `302–334` · ✕ `340–372` · **오른쪽 끝 372 ≤ 390 · 넘침 0px** |
| 내 정보 탭 | `Reelspin 내 정보` + 🔍·🔔·☰ · `릴스핀 v2.16.0` |

- 스크린샷: `reelpin-verify-v2.16/01-map-header-390x844.png` · `02-search-overlay-390x844.png` · `03-search-results-390x844.png` · `04-search-pick-390x844.png` · `05-popular-zero-390x844.png` · `06-paste-search-prefill-390x844.png` · `07-menu-drawer-390x844.png` · `08-menu-categories-jump-390x844.png` · `09-paste-header-390x844.png` · `10-profile-header-390x844.png` · `live-report.json` · `check-390x844.mjs`

## v2.15에서 달라진 점 (2026-11-16) — 🖤 전 탭 상단 다크 헤더 · 우측 🔔 알림 모음 · 👤 계정

상훈 님 요청:

> "혹시 지도탭과 내정보 탭에도 저장에 있는 상단 까만 헤더 (Reelspin) 를 넣는건 어떨까? 헤더 우측에는 로그인+알림 모음 아이콘을 넣고"

### 1. 🖤 세 탭이 같은 헤더 (`src/components/AppHeader.js` 신규)

| | 지도 탭 | 저장 탭 | 내 정보 탭 |
|---|---|---|---|
| 뱃지 | `지도` | `저장` | `내 정보` |
| 🔔 알림 모음 | ✅ | ✅ | ✅ |
| 👤 계정 | ✅ | ✅ | ✅ |
| ✕ (지도로) | — | ✅ (기존 유지) | — |

- 저장 화면에만 있던 인라인 헤더(주황 핀 + `Reelspin` + 뱃지 + ✕, 다크 차콜 `#1C1C1E`)를 **공통 컴포넌트로 옮겨** 세 탭이 그대로 씁니다. 색·높이(58px)·여백이 어긋날 수 없습니다.
- 헤더 위 글자는 흰색, 아이콘은 반투명 흰 필(`rgba(255,255,255,0.14)`) — v1.8 인앱 모달·v2.11 저장 화면과 같은 규칙입니다.
- 390px 실측: 저장 탭 `🔔 225 · 👤 264–331 · ✕ 338–370`, 지도·내 정보 탭 `🔔 264 · 👤 303–370` — **가로 넘침 0px**(줄바꿈·잘림 없음).

### 2. 🔔 알림 모음 (`src/components/AlertInbox.js` · `src/utils/alertFeed.js` 신규)

| 항목 | 동작 |
|---|---|
| 숫자 뱃지 | **지금 내 위치 반경 500m 안**의 저장 장소 개수 (없으면 뱃지 없음, 10곳부터 `9+`) |
| 목록 | 반경 500m **안**을 가까운 순으로 먼저 → 자리가 남으면 **밖에서 가장 가까운 곳**으로 채워 **최대 5곳** |
| 장소를 누르면 | 시트가 닫히고 **지도 탭으로 이동** → 그 핀으로 지도 이동 + **상세 시트**가 열립니다 |
| 배너를 닫아 버렸을 때 | 위쪽 알림 배너를 위로 스와이프해 닫아도 **여기서는 언제든 다시** 볼 수 있습니다 ("배너를 위로 스와이프해 닫아도 여기서는 언제든 다시 볼 수 있어요.") |
| 위치를 모를 때 | 시트 안 `[내 위치 켜기]` 버튼 — 누르면 그 자리에서 위치를 잡고 목록이 채워집니다. 앱을 열자마자 권한 팝업을 띄우지 않습니다(v2.1.3 규칙 그대로: 허용한 적 있을 때만 조용히 시도) |
| 위치 공유 | 지도 탭이 잡은 위치를 헤더가 그대로 받아 씁니다(`onMyCoords`) — 어느 탭에 있든 뱃지·목록이 같은 기준 |

### 3. 👤 계정 아이콘

- **비로그인**: 유저 아이콘 + `로그인` 알약 → 누르면 **내 정보 탭**으로 이동해 **계정 · 클라우드 동기화 카드로 스크롤**합니다.
- **로그인**: 이메일 첫 글자 **이니셜 아바타 + 초록 점**(`colors.visit`) → 같은 동작.

### 4. 🗺️ 지도 탭 — 헤더와 겹치지 않게 (`MapScreen.js`)

- 헤더는 **지도 위 고정 바**(flex 상단)이고, 지도·오버레이는 `mapArea` 안에서만 그립니다 → `PinSearchBar` · `FilterChips` · `GeofenceBanner` 가 헤더와 절대 겹치지 않습니다.
- 390×844 실측: 헤더 `0–58` · 알림 배너 `y=66` · 검색창 `y=136` → **겹침 0**.
- 배너의 **위로 스와이프 닫기**(v2.14.1)는 그대로 동작합니다.

### 5. 🧹 내 정보 탭

- 헤더와 중복되던 큰 `내 정보` 타이틀 줄(`N개 저장됨`)을 없애고, **공통 다크 헤더(`내 정보` 뱃지)** 로 통일했습니다. 저장 개수는 본문 `저장한 장소` 카드에 그대로 있습니다.
- 다크 헤더 아래 첫 카드가 붙어 보이지 않게 본문 상단 여백 12px(저장 화면과 같은 규칙).

### 6. ✅ 검증

- `npm test` — **ALL_TESTS_OK (1749건 · 화면 렌더 스모크 391/391)**. v2.15로 **32건 추가**: 알림 모음 규칙 9건(반경 안/밖·뱃지 숫자·최대 5곳 순서·좌표 없는 핀·위치 없음·`limit`·뱃지 라벨·탭 이름) + 공통 헤더 렌더 6건(로고·뱃지·🔔 숫자·`로그인` 알약·이니셜+초록 점·✕ 는 넘긴 화면만) + 세 탭 배선 7건(지도/저장/내 정보 헤더·헤더가 오버레이보다 위·옛 타이틀 제거·`headerProps` 3곳) + 아이콘 동작 4건(🔔 → 시트·장소 → 지도 핀·위치 공유·👤 → 계정 카드 스크롤) + 시트 렌더 6건.
- `npm run export:web` — **에러 0건**.
- 로컬 390×844 렌더 검사(Playwright): 지도 헤더/배너/검색창 좌표 · 알림 모음 5행 · 저장 탭 가로 넘침 0px · 👤 → 계정 카드 스크롤(`scrollTop 1042`) · 위치 없을 때 `[내 위치 켜기]`.

### 7. 📱 라이브 검증 (`https://reelpin.vercel.app` · 390×844 · 커밋 `42091a2`)

| 확인 | 결과 |
|---|---|
| 지도 탭 헤더 | `Reelspin 지도` + 🔔 뱃지 **2** + 👤 `로그인` · 배경 **`rgb(28,28,30)` = `#1C1C1E`** · 박스 `0,0 · 390×58` |
| 헤더 ↔ 오버레이 | 알림 배너 `y=66` · 검색창 `y=136` → **겹침 0** |
| 배너 위로 스와이프 | 진짜 터치(CDP `Input.dispatchTouchEvent`)로 90px → **배너 사라짐** |
| 그 뒤 🔔 알림 모음 | **그대로 5곳** — `내 위치 반경 500m 안 2곳`(`영등포아바이순대국 21m` · `문래동 소금빵 200m` → 밖에서 가까운 `신길 카페 1.1km` · `당산 곱창 1.1km` · `여의도 국수 2.0km`) |
| 알림 모음에서 장소 탭 | 시트 닫힘 · **지도 탭** 으로 이동 · 핀 상세 시트 `영등포아바이순대국` (`내 위치에서 21m`) |
| 내 정보 탭 | `Reelspin 내 정보` + 🔔·👤 · `릴스핀 v2.15.0` |
| 저장 탭 | `Reelspin 저장` + 🔔 `225` · 👤 `264–331` · ✕ `338–370` · **가로 넘침 0px** |
| 👤 누름 | 내 정보 탭 + **계정 카드로 스크롤**(`scrollTop 1037`) |
| 위치를 모를 때 | 🔔 뱃지 없음 · 시트에 `[내 위치 켜기]` 버튼 |

- 스크린샷: `reelpin-verify-v2.15/01-map-header-390x844.png` · `01b-banner-dismissed-390x844.png` · `02-alert-inbox-390x844.png` · `03-alert-pin-open-390x844.png` · `04-profile-header-390x844.png` · `05-paste-header-390x844.png` · `06-account-jump-390x844.png` · `07-inbox-no-location-390x844.png` · `live-report.json` · `check-390x844.mjs`

## v2.14에서 달라진 점 (2026-11-16) — 🗂️ 저장 화면 3탭 (`릴스 링크` · `사진으로 찾기` · `가게명 찾기`)

상훈 님 요청: **"혹시 캡처 사진으로 찾기를 상단 탭으로 바꿔줄 수 있을까? 가게명으로 찾기 레벨로"** (`IMG_9077` — 사진 버튼이 `클립보드에서 붙여넣기` 옆에 끼어 있던 화면).

### 1. 탭 구성

| 탭 | 화면 | 네이티브(iOS·안드로이드) |
|---|---|---|
| `🔗 릴스 링크` | 링크 입력 + `[클립보드에서 붙여넣기]` + `[장소 추출하기]` + 원탭 테스트 | 보임 |
| `📸 사진으로 찾기` | 점선 업로드 카드 + `[사진·캡처 고르기]` → `AI 사진 분석 중…` | **없음** (Gemini 키가 서버에만 있어 웹 전용) |
| `🔍 가게명 찾기` | 가게명·동네 입력 + `[가게 찾기]` + 원탭 예시 | 보임 |

- 라벨: `릴스 링크` · `사진으로 찾기` · `가게명 찾기` (3탭일 때만 11.5px·`letterSpacing -0.2`·한 줄 고정). 390px 폭에서 탭당 **110px**, 라벨 폭 46/67/57px — 줄바꿈·잘림 0건, 가로 스크롤 0px (360px 폭에서도 탭당 100px로 한 줄).
- v2.13의 `📸 캡처·사진으로 찾기` 버튼과 "📸 인스타 캡처·스크린샷을 고르면…" 안내는 **사진 탭으로 이동**했습니다(링크 탭은 붙여넣기 버튼 하나만).
- 사진 탭에는 원탭 테스트 프리셋을 두지 않고, 대신 **`사진 한 장이면 충분해요`** 3단계 안내를 둡니다. 결과 카드·`한줄 메모`·`저장할 분류`·`[선택한 N곳 저장]`·지도 핀 흐름은 링크 추출과 **같은 컴포넌트 그대로**입니다.
- 진행 문구: 카드가 코랄 톤으로 바뀌며 스피너, 버튼은 `AI 사진 분석 중…` (그동안 카드·버튼 모두 비활성).
- 탭 전환 시 `에러·후보·선택·메타·분류·메모·진행 상태`를 모두 지우고, `runSeq` 토큰으로 **늦게 도착한 이전 탭 결과를 폐기**합니다. 탭은 분석 중에도 잠그지 않습니다.

### 2. ✅ 검증

- `npm test` — **ALL_TESTS_OK (1693건 · 화면 렌더 스모크 335/335)**. v2.14로 **22건 추가**: 3탭 소스 검사(탭 배열·네이티브 2탭·390px 라벨·`link`/`photo`/`search` 3상태·탭 전환 초기화·`runSeq` 폐기·점선 카드·카드/CTA testID·진행 문구·프리셋 숨김·옛 사진 버튼 제거·안내 문구 이동·runPhoto 유지) + 렌더 검사(링크 탭/사진 탭에 서로의 항목이 섞이지 않음, 사진 탭 안내 3단계).
- `npm run export:web` — **에러 0건**.

### 3. 📱 라이브 검증 (`https://reelpin.vercel.app` · 390×844 · 커밋 `1e7477a`)

| 확인 | 결과 |
|---|---|
| ① 릴스 링크 탭 | 3탭 한 줄(110px씩, 잘림 없음) · `[클립보드에서 붙여넣기]` 하나만 · 사진 안내 문구 없음 |
| ② 사진으로 찾기 탭 기본 | 점선 카드 `20,130 · 350×195` (`border-style: dashed`) + 오렌지 CTA `350×52` (`rgb(255,90,54)`) · 링크 입력·원탭 테스트 없음 |
| ③ 사진 업로드 → 분석 | `POST /api/gemini` → `AI 사진 분석 중…`(CTA `disabled`) → `GET /api/kakao-local?query=성수동 베통` · `GET /api/naver-local?query=성수동 베통` → **`추출된 장소 2곳`** (`베통 성수` 선택 · `베통 청담`) · `카카오`+`네이버` 배지 · `AI 사진 분석으로 찾았어요 · “베통” (성수동)` · 히어로 카드 = 올린 사진 |
| 탭 전환 정리 | 사진 결과 → `릴스 링크` 탭: 결과 카드·후보 없음, 링크 입력·`저장은 3초면 끝나요` 복귀 → 사진 탭 복귀 시 빈 업로드 카드 |
| 저장까지 | `[선택한 1곳 저장]` → 핀 상세 시트 `베통 성수` · `사진에서 저장` · 분류 `카페` · 전화·주소 채워짐 |
| 버전 | 내 정보 `릴스핀 v2.14.0` |

- 스크린샷: `reelpin-verify-v2.14/01-link-tab-390x844.png` · `02-photo-tab-390x844.png` · `03-analyzing-390x844.png` · `04-photo-result-390x844.png` · `05-photo-tab-after-switch-390x844.png` · `06-saved-pin-sheet-390x844.png` · `07-profile-version-390x844.png` · 배포 전 로컬 폭 검사 `local-01~03` · `live-report.json` · `shots-390x844.mjs`

## v2.14.1에서 달라진 점 (2026-11-16) — 배너 위로 스와이프 닫기 · 핀 시트 주황 헤더

상훈 님이 실사용 캡처(`IMG_9078`)를 보내며 요청한 두 가지입니다.

> "이 화면에서 맨위에 알림배너는 위로 스와이프하면 없어지게 해줘" · "그리고 레이어팝업의 영등포아바이순대국 헤더는 주황색으로 변경해줘"

### 1. 🖐️ 상단 알림 배너 — 위로 스와이프해서 닫기

| 항목 | 동작 |
|---|---|
| 손가락 따라가기 | 위로 끌면 배너가 그대로 따라 올라갑니다(아래로 끌면 0.18배 저항 — 제자리에서 살짝만) |
| 닫힘 | **위로 32px 이상** 끌거나, **12px 이상 + 0.5px/ms 이상의 빠른 플릭** → 160ms 동안 위로 96px 밀려 올라가며 투명해지고 `onDismiss()` |
| 스냅백 | 그보다 짧게 끌었다 놓으면 `Animated.spring` 으로 원위치 |
| 웹(아이폰 사파리) | React Native Web 의 `PanResponder` 는 터치 스크롤과 부딪혀 씹히므로 **DOM `onTouchStart`/`onTouchMove`/`onTouchEnd`(＋`onTouchCancel`)** 로 직접 처리하고, 데스크톱 **마우스 포인터 드래그**(`onPointerDown/Move/Up`)도 같이 받습니다. 터치에서 올라온 포인터 이벤트는 건너뛰어 한 제스처가 두 번 계산되지 않습니다 |
| 네이티브(iOS·안드로이드) | `PanResponder` — 세로로 6px 이상 움직였을 때만 응답자를 가져가 **탭(상세 열기)은 그대로** |
| 오탭 방지 | 스와이프로 손가락을 뗀 직후 브라우저가 보내는 `click` 한 번은 무시합니다 — 배너를 닫았는데 핀 상세가 엉뚱하게 열리지 않습니다 |

한 번 닫은 배너는 `MapScreen` 의 `dismissedBannerKey`(예: `verify-ydp-sundaeguk:near`, `…:closest`, `needs-location`, `empty`)로 기억합니다.

- 같은 가게·같은 상태의 배너는 **다시 뜨지 않고**,
- **다른 가게가 가장 가까워지거나** 반경 안팎이 바뀌면(키가 달라짐) 다시 보이며,
- 사용자가 **`내 위치` 버튼을 새로 누르면**(`locateFromUser`) 닫힘 기록을 지워 다시 보입니다. 앱을 새로 열 때의 자동 위치 확인은 닫힘 기록을 건드리지 않습니다.

### 2. 🟠 핀 상세 시트 — 헤더를 브랜드 주황으로

| 요소 | 이전 (v2.11) | 지금 (v2.14.1) |
|---|---|---|
| 헤더 바 | 다크 차콜 `#1C1C1E` | **브랜드 주황 `#FF5A36`** (`colors.coral`) |
| 드래그 핸들 | `rgba(255,255,255,0.28)` | **`rgba(255,255,255,0.45)`** |
| 가게 이름 | 흰색 | 흰색 그대로 |
| ✕ 닫기 | `rgba(255,255,255,0.14)` 원 + 흰 ✕ | **`rgba(255,255,255,0.22)` 원 + 흰 ✕** |

`maxHeight: '86%'` · 헤더 상단 고정 · 본문 `ScrollView` 스크롤 구조는 그대로입니다. 오른쪽 위 ✕ 가 있는 나머지 세 화면(저장 화면·인앱 매장 정보 모달 웹/네이티브)은 **다크 차콜 헤더를 유지**합니다 — 헤더 통일 검사도 시트만 주황으로 바꿔 예외 처리했습니다.

### 3. ✅ 검증

- `npm test` — **ALL_TESTS_OK (1717건 · 화면 렌더 스모크 359/359)**. v2.14.1로 **24건 추가**: 스와이프 판정 규칙 6건(32px 경계·31px·빠른 플릭·짧은 플릭·아래 방향·무이동) · 배너 소스 검사 9건(웹 터치 3종·포인터·터치/포인터 중복 방지·PanResponder 6px·`translateY` 추종·닫힘 애니메이션·스냅백·애니메이션 뒤 `onDismiss`·오탭 방지) · 지도 연결 5건(`dismissedBannerKey`·배너 키 규칙·닫힌 배너 미표시·`onDismiss` 전달·`내 위치` 재표시) · 핀 시트 주황 헤더 5건(배경·핸들·이름·✕·구조 유지) · 렌더 1건.
- `npm run export:web` — **에러 0건**.

### 4. 📱 라이브 검증 (`https://reelpin.vercel.app` · 390×844 · 커밋 `1701aa3`)

진짜 터치 이벤트(CDP `Input.dispatchTouchEvent`: touchStart → touchMove×8 → touchEnd)로 확인했습니다.

| 확인 | 결과 |
|---|---|
| 배너 처음 | `반경 500m 앞, 저장한 맛집이 있어요 / 영등포아바이순대국 · 278m` · 박스 `0,8 · 390×61` |
| 위로 18px · 547ms | 배너 **그대로** (32px 미만 → 스냅백) |
| 위로 80px · 431ms | 배너 **사라짐** |
| 1.6초 뒤 | **다시 뜨지 않음** |
| `내 위치` 새로 누름 | 배너 **다시 보임** |
| 시트 헤더 | `rgb(255, 90, 54)` = **#FF5A36** · `border-top-left-radius: 28px` |
| 가게 이름 / ✕ / 핸들 | `rgb(255,255,255)` / `rgba(255,255,255,0.22)` / `rgba(255,255,255,0.45)` |
| ✕ 탭 | 시트 닫힘 (`340,134 · 30×30`) |
| 버전 | 내 정보 `릴스핀 v2.14.1` |

- 스크린샷: `reelpin-verify-v2.14.1/01-banner-before-swipe-390x844.png` · `02-banner-snapback-390x844.png` · `03-banner-after-swipe-390x844.png` · `04-banner-back-after-locate-390x844.png` · `05-pin-sheet-orange-header-390x844.png` · `06-profile-version-390x844.png` · `live-report.json` · `version-report.json` · `shots-390x844.mjs` · `version-shot.mjs`

## v2.13에서 달라진 점 (2026-11-16) — 📸 인스타 캡처·사진으로 AI 가게 추출 (Gemini 무료) · ✕ 가 잘리던 핀 시트

상훈 님 요청 두 가지를 한 번에 담았습니다.

1. **"인스타 캡처·사진을 올리면 AI 가 사진 속 가게를 읽어서 핀으로 저장"** — 링크를 못 긁어오는 릴스도 사진 한 장이면 저장됩니다.
2. 아이폰 사파리 실사용 캡처(`IMG_9058`) 제보 — **핀 상세 시트의 다크 헤더 `✕` 닫기 버튼이 화면(상태바) 위로 밀려나 눌리지 않던 문제**.

### 1. 📸 사진 한 장 → 저장 후보 (전체 흐름)

| 단계 | 하는 일 | 어디 |
|---|---|---|
| ① 사진 고르기 | `📸 캡처·사진으로 찾기` → 사진 보관함/파일 선택창 (iOS 는 사용자가 누른 그 순간에만 열립니다) | `PasteScreen.js` · `pickImageFile()` |
| ② 줄이기 | `<canvas>` 로 **긴 변 1280px · JPEG 0.82** (아이폰 스크린샷 1170×2532·수 MB → 1280×591·300KB대) | `resizeImageForUpload()` |
| ③ 읽기 | `POST /api/gemini { imageBase64, mimeType }` → Gemini `inlineData` 로 사진을 직접 봅니다 | `fetchGeminiImageAnalysis()` → `api/gemini.js` |
| ④ 찾기 | 읽은 상호로 **카카오·네이버**(+v2.12 주소 보강) 조회. 가게가 2곳 이상이면 각각 조회 | `extractFromImage()` → `searchMultiPlaces()`/`searchPlaceProviders()` |
| ⑤ 저장 | 링크로 찾은 것과 **같은 카드**: 올린 사진이 히어로 배경 · 분류 칩 · 한줄 메모 · [선택한 N곳 저장] | `PasteScreen.js` |

- 진행 표시는 `사진 확인 → AI 사진 분석 → 지도 좌표 매칭` 이고, 버튼 자체가 **`AI 사진 분석 중…`** 으로 바뀝니다. 그동안 다른 버튼도 잠깁니다.
- 결과 카드 근거 한 줄: **`AI 사진 분석으로 찾았어요 · “베통” (성수동)`**, 목록형 캡처는 **`사진에서 찾은 가게 N곳`**.
- 사진으로 저장한 핀은 원본 링크가 없어, 상세 시트의 빈 링크 행 대신 **`사진에서 저장 · 캡처·사진에서 읽은 가게예요`** 한 줄로 출처를 밝힙니다.
- 내 정보의 버전 표기도 **`릴스핀 v2.13.0`** 으로 올렸습니다. (하드코딩된 문자열이라 함께 수정)
- **키 노출 0건 원칙 그대로** — Gemini 키는 Vercel 환경변수에만 있고, 앱은 프록시(`/api/gemini`)만 부릅니다. 그래서 사진 분석은 **웹(배포 앱)에서만** 동작하고, 네이티브에서는 요청을 보내지 않고 안내 문구만 돌려줍니다(`reason:'web-only'`).

### 2. 🔌 `api/gemini.js` — 사진 모드 추가

| 항목 | 값 · 동작 |
|---|---|
| 입력 | `{ imageBase64, mimeType }` · `{ image, mimeType }` · `{ imageBase64: 'data:image/jpeg;base64,…' }` (접두사 자동 제거) |
| 업스트림 | `contents[0].parts[0] = { inlineData: { mimeType, data } }` + 사진용 프롬프트 (`gemini-3.5-flash-lite` · `responseMimeType: application/json`) |
| 크기 상한 | base64 **4,000,000자**(원본 약 3MB) — 넘으면 업스트림을 부르지 않고 **413 `image-too-large`** + 한국어 안내 (Vercel 요청 본문 4.5MB 안) |
| 형식 | `image/jpeg`·`png`·`webp`·`heic`·`heif` 만 (그 밖은 **400 `unsupported-image-type`**), base64 형태가 아니면 **400 `invalid-image`** |
| 결과 | 영상과 같은 모양 `{ storeName, area, menu, category, places }` + **`kind:'image'`** + `imageBytes` |
| 목록형 캡처 | `places` **최대 6곳** (영상 모드는 기존대로 3곳) |
| 실패 | 사진에서 가게를 못 읽거나 업스트림이 실패해도 **200 빈 결과** — 화면은 "사진에서 가게를 못 찾았어요. 가게 이름이 보이는 부분만 캡처해 다시 올려 주세요." 로 안내 |

### 3. ✕ 가 화면 밖으로 밀리던 핀 상세 시트 (`PinDetailSheet.js`)

- **원인**: v2.10 이후 `가봤어요`·`한줄 메모`·`분류`·지도 버튼이 더해지며 시트가 길어졌는데, `styles.sheet` 에 높이 상한이 없어 `bottom: 0` 기준으로 **위로 넘쳤습니다**. 아이폰 사파리에서는 그 윗부분이 상태바/주소창 밑으로 들어가 **다크 헤더의 `✕` 가 잘려 닫을 수 없었습니다.**
- **수정**: `sheet` 에 **`maxHeight: '86%'` + `overflow: 'hidden'`**, 헤더(`headerBar` — 가게 이름 + `✕`)는 **시트 상단 고정**, 그 아래 본문만 `<ScrollView>`(style `bodyScroll` · `contentContainerStyle body`)로 스크롤. 본문 아래 여백도 스크롤 안쪽으로 옮겼습니다.
- 390×844 에서 86% ≈ 726px, 375×640(주소창 뜬 상태와 비슷)에서는 ≈ 550px — 헤더 70px 안팎이 항상 화면 안에 남습니다.

### 4. ✅ 검증

- 테스트 **79건 추가**: 서버 사진 모드 23건(inlineData·data URL·413·400·우선순위·hint·places 6곳·`kind:image`·키 노출 0) · 클라이언트 48건(1280px 축소 계산·data URL 파싱·프록시 요청 모양·413/503 안내·단일/목록/수동 후보 흐름·사진=sourceThumbnail·동네 중복 방지) · 네이티브 6건(웹 전용 안내·요청 0건) · 화면·소스 28건(사진 버튼·AI 사진 분석 문구·시트 maxHeight·헤더 고정·본문 스크롤·버전 표기·사진 핀 출처). 기존 1565건 → **1671건**.
- `npm test` — **ALL_TESTS_OK**(1671건 · 화면 렌더 스모크 313/313) · `npm run export:web` — 에러 0건.

### 5. 📱 라이브 검증 (`https://reelpin.vercel.app` · 390×844 · 커밋 `655a72b` → `24671a8`)

합성 인스타 캡처(1170×2532 · "성수동 소금빵 맛집 베통" + 위치 태그)를 실제로 올려 확인한 흐름입니다.

```
POST /api/gemini                                  { imageBase64, mimeType:'image/jpeg' }  → 2~4초 · kind:"image"
GET  /api/kakao-local?query=성수동 베통&size=3      → 베통 성수 (서울 성동구 연무장7가길 8 · 02-499-1112)
GET  /api/naver-local?query=성수동 베통&display=3   → items: []
GET  /api/naver-local?query=도산대로 베통 청담&display=3   ← v2.12 주소 보강
GET  /api/naver-local?query=강남구 베통 청담&display=3     ← v2.12 주소 보강
```

- 결과 카드: `베통 성수` · **`카카오` + `네이버`** 배지 · `#소금빵 #크루아상` · `AI 사진 분석으로 찾았어요 · “베통” (성수동)` · 히어로 카드 = **올린 사진**. 저장하면 그 핀의 상세 시트가 바로 열리고, 출처는 `사진에서 저장 · 캡처·사진에서 읽은 가게예요` 로 남습니다.
- 목록형 캡처(성수동 3곳)는 **`사진에서 찾은 가게 3곳`** (어니언 · 누데이크 · 카페 온도, 각각 `카카오`·`네이버` 배지).
- 핀 상세 시트 ✕ 실측 — **390×844**: 시트 663px(`max-height:86%`, `overflow:hidden`) · ✕ `(340,134) 30×30` · 화면 안 · `elementFromPoint` 가 버튼 · 눌러서 닫힘 ✅ / **375×640**: 시트 488px · ✕ `(325,105)` · 같은 결과 ✅.
- 내 정보의 버전 표기 **`릴스핀 v2.13.0`** 확인.
- 검증 스크린샷·요청 원문: `reelpin-verify-v2.13/` (390×844 6장 + 375×640 1장 · `shots-390x844.mjs` · 테스트 캡처 2장)

## v2.12에서 달라진 점 (2026-11-16) — 🔗 카카오만 찾고 네이버가 빈 결과일 때, 주소로 네이버 교차 확인

상훈 님 요청: **“`동대문 영화장` 으로는 카카오만 나오고 네이버는 빈 결과 → 안전 조건을 걸어 네이버를 교차 보강”**.

### 1. 🔎 실제로 재현한 원인

| 검색어 | 네이버 지역검색 |
|---|---|
| `동대문 영화장` | `total: 1`, **`items: []`** ← 빈 결과 |
| `동대문구 영화장` | `영화장` · 서울특별시 동대문구 휘경로 3-8 |
| `휘경로 영화장` | 위와 같은 곳 |
| `이문동 영화장` | 위와 같은 곳 |

카카오는 같은 검색어로 `영화장`(서울 동대문구 이문동 288-23 · 도로명 휘경로 3-8 · 좌표 37.59658,127.06094) 1곳을 정상 반환했습니다.
→ **가게는 있는데 네이버만 '광역 검색어'에서 비는 상황**이라, 가게명만으로 재조회하면 타지역 동명이인이 섞이는 문제가 있었습니다.

### 2. 🧩 무엇을 하나 (`src/services/extractor.js`)

카카오 결과가 있고 네이버 결과가 0건(또는 상위 카카오 후보에 `naver` 가 안 붙었을 때), **카카오 후보 1~3곳**의 실제 주소에서 동네 조각을 뽑아 네이버를 보강 조회합니다.

| 함수 | 역할 |
|---|---|
| `addressParts(address)` | 주소 → `{ gu(동대문구), dong(이문동), road(휘경로), roadNo(3-8), lot(288-23) }` (토큰 단위라 `동대문구` 를 동으로 오인하지 않음) |
| `naverBackfillQueries(candidate)` | `영화장` + `서울 동대문구 휘경로 3-8` → **`휘경로 영화장`**, **`동대문구 영화장`** (법정동이 있으면 `이문동 영화장` 이 먼저 · 상호에 이미 든 동네는 중복해 붙이지 않음 · 최대 2개) |
| `naverBackfillMatch(candidate, item)` | **이름 정규화 일치/포함** + (**좌표 200m 이내** 또는 **도로명+번지·법정동+번지 일치**) — 하나라도 어긋나면 `false` |
| `backfillNaverByAddress({candidates})` | 위 질의를 병렬로 최대 **4건**(후보 3곳 × 2회 이내 · 건당 3.5초 한도) 보내고, 매칭된 후보에만 `naver` 를 합칩니다 |

- 매칭되면 후보 `providers` 에 **`naver` 배지**가 붙고(저장 화면·핀 상세의 `카카오 · 네이버`), 빈 전화번호·플레이스 링크만 네이버 값으로 보강하며, 신뢰도는 `+0.04`(기존 두 지도 병합과 같은 폭)로 올라갑니다. **주소·좌표가 어긋나는 동명이인은 합치지 않습니다** — 이름이 같아도 구가 다르면 거부합니다.
- 1차에 네이버가 이미 같은 가게를 찾았으면 **보강 조회를 하지 않습니다**(평소 검색 속도 그대로). 네이버가 실패(401 등)했을 때도 재시도하지 않습니다.
- 보강 내역은 결과의 `naverBackfill: { queries, matched }` 와 후보의 `naverBackfillQuery` 에 남아, 화면·로그에서 **근거를 확인**할 수 있습니다.
- 여러 가게를 한 번에 찾는 흐름(`searchMultiPlaces`)은 요청 폭주를 막으려고 **후보당 1회**(`backfill: 1`)만 보강합니다.

### 3. ✅ 검증

- 추출기 테스트 **42건 추가**: 주소 조각 분리(도로명·지번·구), `휘경로 3-8` ≡ `서울특별시 동대문구 휘경로 3-8`, 구가 다르면 다른 곳(`중앙로` 방어), 보강 질의 2개 생성·중복 방지, 이름+1m 매칭 · **부산 동명이인 병합 거부** · 이름 다르면 거부, `동대문 영화장` 시나리오(1차 `items: []` → 보강 성공 → `naver` 배지 · `providersUsed` 에 naver · 신뢰도 상승), 동명이인만 나올 때 미병합, 정상 2요청 유지, 네이버 실패 시 추가 요청 없음, `backfill: 0` 끄기, `searchPlacesDirect('동대문 영화장')` 흐름.
- `npm test` — **ALL_TESTS_OK**(1565건 · 화면 렌더 스모크 283/283), `npm run export:web` — 에러 0건.
- 라이브(`https://reelpin.vercel.app`, 390×844 · 커밋 `6baf128` · `릴스핀 v2.12.0`) — `가게명으로 찾기 → 동대문 영화장` 에서 실제로 오간 요청:
  `kakao-local?query=동대문 영화장` → `naver-local?query=동대문 영화장`(빈 결과) → **`naver-local?query=휘경로 영화장`** · **`naver-local?query=동대문구 영화장`** → 후보 `영화장` 에 **`카카오 · 네이버` 배지** + `서울 동대문구 휘경로 3-8`.
  `영화장`(가게명만)은 1차 네이버 매칭으로 **2요청**에서 끝나 보강이 돌지 않았습니다. 유튜브 쇼츠 링크 `_Yc2CwHTKtY`(“80년된 줄서는 중국집”)도 Gemini `영화장 (외대앞역)` → `외대앞역 영화장` 으로 같은 가게·같은 배지.
- 검증 스크린샷·기록: `reelpin-verify-v2.12/` (390×844 4장 + `shots-390x844.mjs`)

## v2.10에서 달라진 점 (2026-11-16) — ✅ 가봤어요 · 📝 한줄 메모 · 🔓 무료 10개 한도 해제

상훈 님 요청: **“저장만 쌓이면 안 가본 곳과 섞여서 쓸모가 없다 — 가본 곳 체크, 한줄 메모, 그리고 10개 제한 풀기”**.

### 1. 🔓 무료 10개 한도 해제

| 어디 | v2.9 | v2.10 |
|---|---|---|
| 저장(여러 곳 한 번에) | `FREE_PIN_LIMIT`(10) 남은 자리까지만 저장 · `무료 한도로 N곳은 못 넣었어요` | **중복만 거르고 전부 저장** (`planPinAddition`) |
| 저장 화면 | `🔒 무료 플랜은 핀 10개까지예요` 잠금 배너 · `무료 플랜 · N / 10건 저장됨` | 배너 없음 · **`저장된 장소 N곳`** |
| 내 정보 | `N / 10 무료` + 진행 바 · `무료로 N건 더 저장할 수 있어요` | **`N곳`** + 가봤어요 현황 · `개수 제한 없이 저장할 수 있어요` |
| 공유 지도 가져오기 | 한도만큼만 추가 | 한도 없이 추가 |
| PRO 안내 | 첫 기능이 `핀 저장 무제한 (무료는 월 10건)` | 무제한이 기본이므로 `공동 편집 지도 · 여러 기기 동기화 · 방문 기록 백업` |

`src/data/seedPins.js` 의 `FREE_PIN_LIMIT` 은 **`Infinity`** 로만 남겨 두었고(예전 코드·문서 호환), 화면은 이 값을 쓰지 않습니다.
`src/storage.js` 의 `pinLimit()` 도 `Infinity` 를 돌려줍니다. **PRO 플랜 개념·카드·로그인·동기화는 그대로** 둡니다(결제는 아직 미연결).

### 2. ✅ '가봤어요' 방문 체크

- 핀 모델에 **`visited`(boolean, 기본 false)** · **`visitedAt`(ISO, 체크 해제하면 '')** 추가 — `src/utils/pins.js` 의 `buildPin`/`normalizePin` 이 채우고, `toggleVisited(pin)` 이 원본을 바꾸지 않고 새 핀을 돌려줍니다(`updatedAt` 도 갱신 → 클라우드가 최근 값으로 인식).
- **상세 시트** (`PinDetailSheet.js`): 상단에 큰 토글 — `아직 안 가봤어요 · 다녀왔으면 눌러서 체크해 두세요` ↔ `✅ 가봤어요 · 2026.11.14 체크 · 다시 누르면 해제`. 탭 한 번에 체크/해제, 기기·클라우드에 즉시 저장.
- **지도**: 방문 핀은 마커 오른쪽 위에 **초록 ✓ 배지**, 라벨 앞에 `✓` + 초록 테두리 (네이버 지도·Leaflet·네이티브 도식 지도 모두 같은 규칙 — `pinVisitedBadgeHtml`).
- **목록**: 행에 **`✓ 방문완료`** 초록 배지.
- **방문 상태 필터**: 지도·목록 상단에 **`전체 / 미방문 / ✓ 가봤어요`** 세그먼트(`VisitFilterChips.js`, 숫자 포함). 분류·검색어와 **AND** 로 걸리고, 같은 칩을 다시 누르면 '전체'로 돌아옵니다. 지도 개수 표시도 `미방문 3곳 / 12곳` 처럼 바뀝니다.
  - 목록 빈 상태도 구분: `아직 가본 곳이 없어요` / `안 가본 곳이 남아 있지 않아요`.

### 3. 📝 한줄 메모

- 핀 모델에 **`memo`(string)** — 줄바꿈은 공백으로, 앞뒤 공백 제거(`normalizeMemo`).
- **상세 시트**: `한줄 메모` 입력칸(`추천 메뉴, 아기의자, 웨이팅 팁 등을 적어두세요`) + 글자 수(120) + `[저장]`. **키보드 완료(enter)·다른 곳을 누를 때(blur)** 도 저장되고, 바뀐 게 없으면 저장 버튼이 꺼집니다.
- **저장 화면**: 후보를 고른 뒤 저장 **전에** 같은 한줄 메모를 선택 입력할 수 있습니다(비워 두면 그냥 저장).
- **검색**: `src/utils/searchPins.js` 의 검색 대상에 `memo` 추가 — **"아기의자"** 로 검색하면 메모에 그 말이 있는 핀이 나옵니다(낱말 AND·공백 무시 규칙 그대로).
- **목록**: 메모가 있으면 `📝 아기의자 있음 · 주말 웨이팅 30분` 한 줄 미리보기.
- **공유 링크**: `?share=` 튜플 뒤에 `visited`(`1`) · `memo` 를 덧붙입니다 — 형식 번호(`r2-`)를 올리지 않아 **구 링크 ↔ 새 링크 양방향 호환**(구 링크는 미방문으로 읽힘).

### 4. ☁️ Supabase — 컬럼 추가와 '아직 안 올린 DB' 안전장치

`supabase/schema.sql` 에 두 컬럼이 들어갔습니다.

```sql
visited  boolean  not null default false,   -- ✅ 가봤어요
memo     text     not null default '',      -- 📝 한줄 메모
-- 이미 만든 DB 에서도 안전 (다시 실행 OK)
alter table public.pins add column if not exists visited boolean not null default false;
alter table public.pins add column if not exists memo    text    not null default '';
```

- **할 일**: Supabase 대시보드 → **SQL Editor** 에 `supabase/schema.sql` 을 다시 붙여 넣고 Run (또는 위 두 줄만 실행). 그러면 방문·메모가 **클라우드에도** 저장됩니다.
- **안 해도 앱은 안 깨집니다**: `cloudSync.js` 가 `column ... does not exist`(42703 / PGRST204) 를 만나면 그 요청만 **예전 컬럼 목록**(`PIN_COLUMNS_LEGACY`)으로 한 번 다시 보내고, 그 사실을 기억해 다음부터는 처음부터 예전 모양으로 보냅니다. 이때 방문·메모는 **기기에만** 남고 나머지 필드는 정상 동기화됩니다.
- 핀 ↔ 행 변환(`pinToRow`/`rowToPin`)에 `visited`·`memo` 를 추가했고, 컬럼이 없던 행은 `false` / `''` 로 안전하게 읽습니다.

### 5. ✅ 검증

- `npm run test:visit` (신규 47건): 모델 기본값·토글·메모 저장, **10 → 11 → 12번째 저장**, 메모 검색("아기의자"), 방문 필터 AND·칩 숫자, `PIN_COLUMNS`/행 변환, **구 스키마 폴백**(select 2회·upsert 2회), `schema.sql` 텍스트, 공유 코드 왕복·구 링크 호환, 화면 배선 검사.
- `npm test` — **ALL_TESTS_OK**(1503건 · 화면 렌더 스모크 270/270), `npm run export:web` — 에러 0건.
- 라이브(390×844) 확인: 11번째 핀 저장 성공 · 상세 시트 `가봤어요` 체크 + 메모 입력 · 목록/지도 `✓`·메모 미리보기.

## v2.11에서 달라진 점 (2026-11-16) — ✕ 가 있는 헤더는 모두 다크 차콜

상훈 님 요청(실제 아이폰 사파리 캡처 2장): **“이 두 화면을 비롯해서 우측 상단에 X가 있는 화면들은 헤더 색상을 지난번에 했던 것처럼 다크로 변경하는 건 어떨까?”**

### 1. 🎨 무엇이 바뀌었나

| 화면 | 이전 | 지금 (v2.11) |
|---|---|---|
| 저장 화면 (`PasteScreen`) | 흰 배경 + 회색 `✕` | **다크 차콜 `#1C1C1E`** 헤더 · `Reelspin` 흰색 · `저장` 반투명 뱃지 · **반투명 흰 원 + 흰 `✕`** |
| 핀 상세 시트 (`PinDetailSheet`) | 흰 배경 + 회색 `✕` | **다크 차콜 헤더 바**(시트 위쪽 둥근 모서리 그대로) · 가게 이름 흰색 · **반투명 흰 원 + 흰 `✕`** · 드래그 핸들도 밝은 반투명 |
| 인앱 매장 정보 모달 (`InAppPlaceModal` 웹·네이티브) | 이미 다크 차콜 (v1.8) | 그대로 — **기준** |

- 색은 `theme.js` 의 기존 토큰(`colors.charcoal` `#1C1C1E` · `charcoalLine` · `charcoalSub` · `charcoalPill`)을 그대로 씁니다. 새 색을 만들지 않았습니다.
- 저장 화면은 헤더 아래 본문에 `paddingTop: 12` 를 줘서, 스크롤할 때 `[릴스 링크] / [가게명으로 찾기]` 탭이 **다크 헤더 밑으로 자연스럽게 들어가는** 모습이 됩니다(예전에는 흰 헤더에 잘린 것처럼 보였습니다).
- 그 밖에 `✕` 가 있는 곳은 **전수 검사**했습니다: 앱 전체에서 닫기(`✕`)가 달린 **헤더**는 위 3종뿐이고(새 화면이 생기면 테스트가 알려 줍니다), 지도 위 공유 배너·`반경 500m` 주변 목록 패널의 `✕` 는 **헤더가 아니라 카드 안 닫기 버튼**이라 그대로 뒀습니다.

### 2. ✅ 검증

- 화면 렌더 스모크에 **헤더 색 검사 13건** 추가: 다크 차콜 4곳(저장 화면·상세 시트·모달 웹/네이티브) · 흰 글자 · 반투명 `✕` · 둥근 모서리 · `✕` 헤더 전수 검사 · 스크롤 상단 여백.
- `npm test` — **ALL_TESTS_OK**(1516건 · 화면 렌더 스모크 **283/283**), `npm run export:web` — 에러 0건.

## Gemini 모델 전환 (2026-11-16) — ⚡ 영상 분석 55초 타임아웃 → 2~3초 (`gemini-3.5-flash-lite`)

앱 화면은 그대로이고 **서버 함수(`api/gemini.js`) 설정만** 바뀌었습니다(앱 버전은 v2.11.0 유지).

- 문제: 기본 모델이던 **`gemini-3.8-flash`** 가 `https://youtube.com/shorts/_Yc2CwHTKtY` 분석에서 **55초를 넘겨 `gemini-timeout` 으로 실패**했습니다(모델·영상에 따라 24~50초+ 변동).
- 조치: `DEFAULT_MODEL` 을 **`gemini-3.5-flash-lite`** 로 바꾸고, 폴백 순서를 **`gemini-3.5-flash-lite` → `gemini-3.8-flash` → `gemini-3.1-flash-lite` → `gemini-2.5-flash`**(중복 자동 제거 · `GEMINI_MODEL` 로 고정 가능)으로 두었습니다.
- '생각' 옵션은 모델별로 다르게 둡니다 — **lite 계열은 `thinkingConfig` 없이(off) 먼저**(생각 없이도 4초대), **그 밖의 모델은 `thinkingLevel: LOW` → `thinkingBudget: 0` → 옵션 없음**. 응답의 `thinking` 필드로 어느 모드로 답했는지 바로 보입니다.
- 타임아웃(55초)·전체 예산(57초)·`maxDuration 60` 은 그대로 두었습니다. lite 는 2~3초라 상한에 거의 닿지 않고, 상한을 줄이면 무거운 폴백 모델이 정상적으로 오래 걸릴 때 오히려 끊기기 때문입니다.

### ✅ 검증 (라이브 `https://reelpin.vercel.app`, 커밋 `a0ce76b`)

| 입력 | 응답 | 걸린 시간(서버 `elapsedMs` / HTTP 총) | 추출 |
|---|---|---|---|
| `_Yc2CwHTKtY` | **200** · `model: gemini-3.5-flash-lite` · `thinking: off` | **2,530ms / 2.81초** | `영화장` · 이문동 · 고추삼선간짜장, 탕수육 |
| `_Yc2CwHTKtY` (반복) | 200 · 같은 모델 | **1,534ms / 1.92초** | `영화장` · 외대앞 |
| `LPLE_SH2b9U` | 200 · 같은 모델 | **2,999ms / 3.14초** | `착한부대찌개` · 쌍문동 |

- 저장 화면(390×844)에서 `_Yc2CwHTKtY` 를 실제로 넣어 확인: `추출된 장소 1곳` · **`AI 영상 분석으로 찾았어요 · “영화장” (외대앞역)`** · 후보 1곳(`영화장` · 카카오·네이버) — 함수 응답 `elapsedMs` 1,486ms / 2,984ms. (검증 스크립트·스크린샷: `../reelpin-verify-gemini-lite/`)
- `npm test` — **ALL_TESTS_OK**(**1523건** · 화면 렌더 스모크 283/283). Gemini 단위 검사에 **10건 추가**: 기본 모델·후보 순서(중복 제거)·`GEMINI_MODEL` 1순위·모델별 생각 옵션 순서·404 폴백이 `gemini-3.8-flash` 로 내려가는지(그때는 `thinkingLevel: LOW` 로 시작).
- `npm run export:web` — 에러 0건.

## v2.9에서 달라진 점 (2026-11-16) — 🎬 유튜브는 Gemini 가 영상을 직접 보고 가게를 찾습니다

상훈 님 요청: **“유튜브 쇼츠 영상 내용(음성·화면 자막)에서 가게 이름·동네를 뽑아내기”**.
제목·설명글에 상호가 없고 댓글에도 단서가 없는 쇼츠는 지금까지 `이름 없는 릴스 장소`로 끝났습니다.
이제 그런 영상만 Gemini 가 **직접 시청**해서 가게를 찾습니다.

### 1. 🎬 왜 '마지막에만' 부르나 (속도·크레딧)

| 입력 | 1차(제목·설명글·댓글 + 카카오·네이버 지도) | Gemini 영상 분석 | 결과 |
|---|---|---|---|
| `WtB53sC3weY` (디오디아2.0) | 제목 해시태그에서 상호 발견 → 지도 매칭 **성공** | **호출 안 함** | 0.5초 · `디오디아2.0` |
| `2QZPPEle9IY` (엄마손횟집) | 설명글에서 상호 발견 → 지도 매칭 **성공** | **호출 안 함** | 0.5초 · `엄마손횟집` |
| 상호가 영상 안에만 있는 쇼츠 | 지도 결과 0곳 | **호출** → 상호·동네 → 지도 **재조회** | `AI 영상 분석으로 찾았어요` |

- 정상적으로 찾은 릴스는 **Gemini 호출도, 크레딧 소모도 없습니다** (1차 성공 시 즉시 반환).
- Gemini 는 **유튜브만** 부릅니다. 인스타·틱톡은 영상 접근이 막혀 있어 프록시가 빈 결과를 돌려주고 기존 폴백으로 이어집니다.
- 키는 **Vercel 서버 환경변수(`GEMINI_API_KEY`)** 에만 둡니다. 브라우저 번들(`EXPO_PUBLIC_*`)에 넣지 않아 **웹 소스 보기로도 키가 보이지 않습니다**. 네이티브 앱은 프록시가 없으므로 이 단계를 건너뜁니다(기존 동작 그대로).

### 2. 🔌 `api/gemini.js` — 서버리스 프록시 (`api/gemini.js` 신규)

- `POST /api/gemini` · body `{ url, title, description }` → `{ storeName, area, menu, category, places: [{ name, area, menu }] }`
- Google Gemini REST `v1beta/models/gemini-3.5-flash-lite:generateContent` 에 **`fileData: { fileUri: "https://www.youtube.com/watch?v=…", mimeType: "video/*" }`** 로 영상을 직접 넘기고, 제목·설명글은 참고 텍스트로 함께 보냅니다. (모델은 `GEMINI_MODEL` 로 교체 가능)
- **기본 모델은 `gemini-3.5-flash-lite`** (2026-11-16 변경). 같은 키·같은 영상 실측에서 `gemini-3.8-flash` 는 24~50초+ 로 흔들려 55초 타임아웃으로 실패한 적이 있는데, `gemini-3.5-flash-lite` 는 **약 4초**에 상호·동네·메뉴를 뽑았습니다(`_Yc2CwHTKtY` → `영화장` / `LPLE_SH2b9U` → `착한부대찌개`).
- **`responseMimeType: "application/json"`** 로 JSON 을 강제하고(프롬프트가 키·형식을 지정), 혹시 ```json 울타리·앞뒤 잡담이 붙어도 벗겨서 파싱합니다. 응답에는 `elapsedMs`(걸린 시간)도 함께 담아 옵니다.
- **타임아웃 55초** · 전체 예산 57초 · `vercel.json` 의 `api/gemini.js` 만 **`maxDuration: 60`** (다른 API 는 10초 유지 · Vercel 은 파일마다 **처음 매칭되는 키** 하나만 쓰므로 구체 패턴을 와이드 `api/*.js` **앞**에 둡니다 — 뒤에 두면 `unused_function` 빌드 오류). 실측: `responseSchema` 까지 붙이면 26초를 넘겨 타임아웃 → **`responseMimeType` + 프롬프트로 형식 고정**이 더 빠르고 안정적이었습니다. 기본 lite 모델은 4초대라 이 상한에 거의 닿지 않습니다(무거운 폴백 모델은 여전히 24~50초+ 로 흔들림 — 무료 등급 대기열 영향으로 보임). 넘기면 앱은 조용히 기존 폴백으로 이어집니다.
- **503(모델 과부하)** 은 1.2초 쉬고 한 번 더 시도합니다(무료 등급에서 실제로 자주 발생 · 두 번 연속이면 포기).
- 모델이 폐기·미제공(404/400)이면 **`gemini-3.5-flash-lite` → `gemini-3.8-flash` → `gemini-3.1-flash-lite` → `gemini-2.5-flash`** 순서로 자동 폴백(`GEMINI_MODEL` 로 고정 가능 · 중복은 자동 제거), 쿼타(429)·5xx 는 모델을 바꿔도 같으므로 바로 빈 결과입니다. (2026-11 기준 `gemini-2.5-flash` 는 **신규 키에 404** — "no longer available to new users" — 라서 마지막 순서에만 둡니다)
- **키 없음 → `503 { error: 'gemini-not-configured' }`**, 유튜브 아님/가게 미확인/업스트림 실패/JSON 아님 → **모두 `200` + 빈 결과**로 조용히 폴백(앱이 멈추지 않음). 실패 응답·로그에 **키와 업스트림 본문을 담지 않습니다.**
- 키는 쿼리스트링이 아니라 **`x-goog-api-key` 헤더**로 보냅니다(프록시 로그·Referer 에 남지 않게). 유튜브 URL은 `shorts`·`youtu.be`·`watch`·`embed` 를 **watch 주소로 정규화**하고, 유튜브 사칭 호스트(`youtube.com.evil.com`)는 거부합니다.
- '생각' 토큰은 영상 분석 지연의 큰 몫이라 모델별로 끄는 순서를 다르게 둡니다 — **lite 계열(기본 모델)은 `thinkingConfig` 없이(off) 먼저**(생각 없이도 4초대), **그 밖의 모델은 `thinkingLevel: LOW`(Gemini 3) → `thinkingBudget: 0`(2.5) → 옵션 없음** 순서입니다(400 이면 다음 옵션, 모델당 세 번 다 400 이면 중단). `maxOutputTokens` 4096 — 생각 토큰까지 넉넉히.
- 400/404 실패에는 `upstreamMessage`(Google 오류 메시지, 키 없음)를 함께 담아 현장에서 원인을 바로 볼 수 있게 했습니다.

### 3. 🧠 추출기 흐름 (`src/services/extractor.js`)

```
extractPlaces(url)
  ├─ 1) 네이버 지도 링크 → placeId 직행            (기존)
  ├─ 2) 설명글 목록 → 여러 가게 동시 매칭           (기존)
  ├─ 3) 제목·설명글·댓글 → 검색어 → 카카오·네이버    (기존 · 여기서 찾으면 끝)
  ├─ 4) ★ NEW · Gemini 영상 분석 (유튜브 · 웹 · 1차 실패 시에만)
  │     └ 찾은 상호·동네로 `지역+상호 → 상호 → 다른 가게` 순서로 지도 **재조회**
  └─ 5) LLM(OpenAI) 수동 후보 → 오프라인 폴백        (기존)
```

- 지도 재조회에서 실매장을 찾으면 그 후보를 쓰고 `usedAdapter: "gemini+kakao"` 처럼 출처를 남깁니다.
- 지도가 좌표를 못 채워도 **영상에서 읽은 실제 상호·동네는 버리지 않습니다** — 좌표 없는 수동 후보(지어낸 좌표 금지)로 넘기고 근거 문구는 그대로 유지합니다.
- 화면 진행 문구도 4번째 단계 **`AI 영상 분석 중…`** 으로 바뀝니다(`PasteScreen` 의 `onStage`).

### 4. 🏅 저장 화면 — 한 줄 근거 (`src/screens/PasteScreen.js`)

- 결과 카드 위에 코랄 틴트 한 줄: **`AI 영상 분석으로 찾았어요 · “엄마손횟집” (제주 연동)`** (`sparkles` 아이콘).
- Gemini 가 읽은 메뉴는 후보의 `menuTags` 로, 분류는 **지도사 분류가 없을 때만** 씁니다.

### 5. ✅ 검증

- `npm run test:api` — `/api/gemini` 단위 45건: 키 없음 503 · GET 405 · 유튜브 아님 200 빈 결과(업스트림 호출 0) · `fileUri` watch 정규화 · `x-goog-api-key` 헤더 · `responseMimeType=application/json`(스키마 없이) · ```json 울타리 파싱 · places 만 있어도 상호 채움 · 400 재시도 · 모델 404 폴백 · 429 즉시 종료 · 업스트림 500 → 빈 결과 · **키 노출 0건** · `vercel.json maxDuration 60`·패턴 순서.
- `npm run test:proxy` — 웹 흐름 21건: 1차 성공 시 **`/api/gemini` 호출 없음** · 1차 실패 → Gemini → **지도 재조회** → 후보 + `aiNote` · 좌표 못 찾으면 수동 후보 · 빈 결과/503 이면 기존 오프라인 폴백.
- `npm run test:extract` — 네이티브는 **`/api/gemini` 를 부르지 않음**(키가 번들에 없음) + 기존 오프라인 폴백 유지.
- `npm test` — **ALL_TESTS_OK**(1421건 · 화면 렌더 스모크 257/257), `npm run export:web` — 에러 0건.
- **라이브 실측**(2026-11-16, `https://reelpin.vercel.app` · `GEMINI_API_KEY` 등록 상태):
  - `POST /api/gemini {url: youtube.com/shorts/LPLE_SH2b9U}` → **200 · 24.5초** · `{"storeName":"착한부대찌개","area":"쌍문동","menu":"착한부대찌개,라면사리","model":"gemini-3.8-flash"}` (shorts → watch 정규화 경로)
  - 저장 화면에서 `LPLE_SH2b9U` 추출 → 제목이 `6천원 부대찌개집 발견…ㄷㄷ`(상호 없음) → 1차 지도 실패 → **`AI 영상 분석 중…`** → **`AI 영상 분석으로 찾았어요 · “착한부대찌개” (쌍문동)`** + 후보 2곳(`착한부대찌개` · `착한부대찌개 쌍문2호점`, 카카오·네이버 배지) = 의도대로 동작.
  - 같은 화면에서 `2QZPPEle9IY`(엄마손횟집)는 **AI 줄 없이** `카카오 지도에서 실시간 확인 · “연동 엄마손횟집”` 1곳으로 즉시 종료(3초) — 정상 케이스에서 Gemini 를 부르지 않음을 라이브로 확인.

## v2.8에서 달라진 점 (2026-11-16) — 🧹 긴 설명글은 여러 가게가 아님 · 🖼️ 히어로 카드 썸네일

상훈 님 지적: `https://youtube.com/shorts/2QZPPEle9IY`(제주 연동 `엄마손횟집`)를 넣으면 **`엄마손횟집` 1곳이 아니라 '설명글에서 찾은 가게 7곳'**
(`엄마손횟집`·`다녀`·`압권`·`식사`·`있어서`·`가능했고`·`식당에`·`반찬들이`)으로 갈라졌습니다.

### 1. 🧹 목록 판정 — 표식을 먼저 보고, 줄글은 확실히 배제 (`src/services/extractor.js`)

| | 고치기 전 | 고친 뒤 |
|---|---|---|
| `2QZPPEle9IY` 설명글 | `mode='multi'` · 후보 8개(`다녀`·`압권`·`식사`·`있어서`…) | **`mode='single'` · `엄마손횟집` 1곳** (첫 검색어 `연동 엄마손횟집`) |
| `WtB53sC3weY` (디오디아2.0) | `single` | **`single`** 그대로 |

- 목록 판정 순서를 **① 번호(`1.` `①`) ② 불릿·체크·핀(`•` `-` `✅` `📍`) ③ 표식 없는 이름 줄 3개 이상 ④ 한 줄 쉼표 나열** 로 정리했습니다. 예전에는 ③만 있어서 줄글 속 `먹킷리스트 1순위!`·`특이한 비주얼이 압권`·`이미 많은 분들이 식사 중…` 같은 문장이 '짧고 이름처럼 보이는 줄'로 세어졌습니다.
- `looksLikeListLine()` 을 강화 — **네 낱말을 넘으면 문장**, `? ! …`·웃음(`ㅋㅋ`·`ㅠ`) 제외, 줄 끝이 **서술어·연결형 어미**(`-했고`·`-해서`·`-으면`·`-지만`·`-세요`)·**조사**·**서술 명사**(`압권`)·불용어·지역명·업종이면 목록 줄이 아닙니다. `350,000원`·`19:00-21:30` 같은 **가격·영업시간 줄**도 상호가 아니라고 봅니다.
- 그래서 `✅제주시 연동 ”엄마손횟집“ / ✅자연산 돌돔 350,000원 / ✅19:00-21:30` 처럼 **표식이 붙은 정보 줄**도 목록으로 새지 않고, 상호 `엄마손횟집`만 남습니다.
- 반대로 진짜 목록은 그대로 잡힙니다 — `1. 베통 / 2. 아우어베이커리 / 3. 런던베이글`, `• 성수동 베통 / • 연남동 뚜레쥬르`(2줄도 이제 목록), `성수 맛집 3곳: 뇨끼바, 꿉당, 소문난성수감자탕` → 3곳. `3곳`·`350`처럼 **숫자로 시작하는 토큰**은 이름 후보에서 제외.

### 2. 🖼️ 저장 화면 히어로 카드 — 영상 썸네일을 배경으로 (`src/screens/PasteScreen.js`)

- `extractPlaces()` 결과에 **`sourceThumbnail`**(유튜브 `hqdefault.jpg` 등)을 담고, 저장 화면은 이 값을 `heroCard` 의 **배경 사진**(`<Image resizeMode="cover" />`)으로 꽉 채웁니다. 후보 자체에 `coverImage`·`thumbnail`이 있으면 그것을 먼저 씁니다.
- 썸네일이 없을 때(가게명 직접 검색 등)만 예전처럼 **분류 이모지 타일**(`🍜`·`☕`·`✨`)이 폴백으로 보입니다 — 사진 로딩이 실패해도 타일이 그대로 남습니다.
- 사진 위에서도 읽히게 라벨 칩(가게 이름·배지)은 아래쪽 **스크림**(`rgba(20,16,12,0.28)`) + 그림자를 깔고 흰 칩을 유지합니다.

### 3. ✅ 검증

- `2QZPPEle9IY` 의 **실제 메타데이터**(제목·설명글 전문·댓글)를 `test/extractor-test.mjs` 13-5 회귀 케이스로 추가 — `extractCandidatesFromText(설명글)` 0건, `mode='single'`, 후보 `엄마손횟집` 1곳, 첫 검색어 `연동 엄마손횟집`. `WtB53sC3weY`(디오디아2.0)도 같은 방식으로 회귀 검증.
- `npm test` — **ALL_TESTS_OK**(1354건 · 화면 렌더 스모크 257/257), `npm run export:web` — 에러 0건.
- 배포 `https://reelpin.vercel.app` `?tab=paste` 에서 `2QZPPEle9IY` 를 실제로 넣어 **`엄마손횟집` 1곳 + 썸네일 배경** 화면 확인.

## v2.7에서 달라진 점 (2026-11-16) — #️⃣ 해시태그 상호 · 🚫 댓글 형용사 오탐

상훈 님 제보: **`https://youtube.com/shorts/WtB53sC3weY`** — `디오디아2.0`(서울 서초·강남대로 213) 이 아니라 엉뚱한 가게가 추출됨.
실제 응답은 제목 `5만원대 강남 럭셔리 뷔페 #shorts #디오디아 #리뷰`, 설명 `clclalsgml@naver.com - 광고/문의🎖️`, 댓글 `항상 솔직하게 말하셔서 좋다😊…` 였습니다.

### 1. #️⃣ 해시태그로만 적힌 상호를 첫 검색어로 (`src/services/extractor.js`)

| | 고치기 전 | 고친 뒤 |
|---|---|---|
| 검색어 | `강남 5만원대` → `강남 5만원대 럭셔리` → `강남` | **`강남 디오디아`** → `디오디아` → `강남 뷔페` → `강남` |
| 결과 | 후보 없음(엉뚱한 가게·오프라인 폴백) | **`디오디아2.0`** (서울 서초구 강남대로 213 · 뷔페) |

- `cleanCaptionText` 가 `#`을 먼저 지우면서 `#디오디아` 가 뒤쪽 일반 단어(`keywordList[2]`)로 밀렸고, 검색어는 앞 1~2개만 쓰여 **아예 시도조차 되지 않았습니다**. 이제 `extractHashtagTokens()` 로 **원문의 해시태그를 따로 읽어**, 불용어·지역·업종이 아닌 낱말(`디오디아`)을 `[지역 + 상호]` 첫 후보로 씁니다.
- 키워드 후보도 앞 1~2개만 보지 않고 **최대 5개까지** `지역 + 키워드`로 이어서 시도합니다(첫 후보로 결과가 없을 때 다음 후보로 넘어가는 기존 재시도 로직 그대로).
- `럭셔리`·`프리미엄`·`갓성비`·`유명(한)`·`소문난` 등 **수식어**와 `뷔페`·`한정식`·`코스요리` 같은 **업종**을 각각 불용어/카테고리 목록에 추가, `5만원대` 같은 **금액 표현**도 키워드에서 제외.
- 설명글의 **광고 문의 메일**(`clclalsgml@naver.com`)이 `clclalsgml` 이라는 검색어로 새던 것도 함께 막았습니다(`EMAIL_RE`).

### 2. 🚫 댓글의 형용사·감상어가 검색어가 되지 않게

- `isBasePredicate()` — `좋다`·`맛있다`·`귀엽다`·`고맙다`처럼 **`다`로 끝나는 형용사·동사 기본형**은 상호가 아니므로 검색어·키워드·목록 후보에서 모두 제외합니다(상호에 쓸 수 있는 `바다`는 예외).
- `filterQueriesByArea()` — 제목·설명글에서 **동네를 이미 확정**(`강남`)했으면, 댓글 폴백 후보 중 **다른 동네**(`울산 중구 떡볶이`)를 가리키는 검색어는 버립니다. 지역 낱말이 없는 상호만(`디오디아`)은 그대로 살립니다.
- 댓글은 이제 **검색어 후보로만** 쓰고(제목·설명글에서 상호를 못 잡았을 때), 기본 분석 텍스트에는 섞지 않습니다 — 댓글 잡담이 여러 가게 목록으로 오인되던 여지도 줄었습니다.

### 3. ✅ 검증

- `WtB53sC3weY` 의 **실제 메타데이터**(제목·설명·댓글 5개)를 `test/extractor-test.mjs` 17번 섹션 회귀 케이스로 추가 — 첫 검색어 `강남 디오디아`, `좋다`/`럭셔리`/`5만원대`/`clclalsgml` 미포함, 댓글에 `울산`이 섞여도 울산으로 검색하지 않음, 전체 흐름에서 `디오디아2.0` 추출.
- `npm test` — **ALL_TESTS_OK**(추출기 + 프록시 + API + 위치 + 클라우드 + 분류 + 검색·클러스터링 + 검색 이동 + 화면 렌더 스모크 253/253), `npm run export:web` — 에러 0건.

## v2.6에서 달라진 점 (2026-11-16) — 🔍 검색하면 그 핀으로 지도 이동 · 여러 곳이면 결과 목록

상훈 님 요청: **“검색을 했을 때, 일치하는 키워드 있으면 그쪽으로 핀을 이동시켜줘 … 여러개 있으면 리스트로 보여주는게 어떨까?”**
(캡처: 검색창에 `한성` 을 넣어도 지도는 내 위치 그대로 — `1 / 5 핀 표시 중`)

### 1. 검색 결과 수에 따라 갈라지는 동작 (`src/utils/searchNav.js`)

| 결과 | 지도 | 화면 |
|---|---|---|
| **1곳** (좌표 있음) | 그 핀으로 **부드럽게 이동 + 확대(줌 16)** | 목록 보기였다면 **지도 보기로 전환** |
| **2곳 이상** | 움직이지 않음 (지금 보던 곳 유지) | 검색창 아래 **콤팩트 결과 목록** |
| **0곳** | 움직이지 않음 | `‘한성’ 검색 결과가 없어요` 안내만 |
| **1곳 (좌표 없음)** | 움직이지 않음 | 목록에서 보여 주고 안내 |

- **한글 조합 중 튐 방지** — 입력이 멈추고 **300ms** 뒤에만 지도를 움직입니다(`SEARCH_DEBOUNCE_MS`). `한` → `한성` 처럼 빠르게 이어 치면 중간에 튀지 않습니다.
- **같은 결과로 두 번 이동하지 않음** — `searchNavigationKey()` 지문으로 한 번만 실행. 지도를 손으로 옮긴 뒤 같은 검색어를 다시 쳐도 되돌아가지 않습니다.
- **`✕` 로 지우면 원래 지도 상태로** — 내 위치를 알면 그곳으로, 모르면 저장한 핀이 모두 보이게. 검색을 시작하기 전 화면(지도/목록)으로 되돌아갑니다.

### 2. 🔍 지도 위 결과 목록 (`src/components/PinSearchResults.js`)

- 검색창 **바로 아래**에 뜨는 흰 카드 — `‘한성’ 검색 · 2곳` + **[전체 2곳]**, 최대 **4행**(분류 색 점 · 가게 이름 · 분류/지역 · 내 위치에서의 거리). 4곳을 넘으면 `외 N곳 더 있어요`.
- 목록으로 화면을 갈아치우지 않아 **입력창이 살아 있습니다** — 타이핑이 끊기지 않고 바로 좁혀 나갈 수 있어요. 결과가 뜨는 동안에는 분류 칩을 잠시 접어 화면을 비웁니다.
- 행을 누르면 → **지도 보기로 전환 + 그 핀으로 이동·확대 + 상세 시트**가 한 번에 이어집니다. `[전체 N곳]` 은 목록 보기로.

### 3. 📋 목록에서 지도로 돌아올 때 (`MapScreen.toggleView`)

- 목록의 **[지도 보기]** 를 누르면 지금 보이던 핀이 **모두 한 화면에** 들어오게 범위를 맞춥니다 — 네이버 `fitBounds`, Leaflet `flyToBounds` (위 210px·아래 150px 여백으로 배너·버튼에 가리지 않게).
- 목록·결과 목록에서 행을 누를 때도 같은 경로로 지도가 그 핀을 비춥니다.

### 4. ✅ 검증

- `npm test` — **ALL_TESTS_OK**, 새 `test/search-nav-test.mjs` **60여 건**(0/1/2곳 판정 · 지도 이동·목록 전환 시나리오 · 중복 이동 방지 · 검색어 지우기 복귀 · 두 엔진 배선) + 화면 렌더 스모크 **253/253**
- `npm run export:web` — 에러 0건 · 로컬(Leaflet 폴백)·라이브(네이버 지도) 390×844 실제 화면 확인

## v2.5에서 달라진 점 (2026-11-15) — 🔍 내 핀 검색 · 📋 목록 보기 · 📍 줌 겹침 방지

상훈 님 요청: **“🔍 내 핀 검색 + 📋 리스트 보기 + 📍 줌 겹침 방지(클러스터링)”**

### 1. 🔍 내 핀 검색 (`src/utils/searchPins.js` · `src/components/PinSearchBar.js`)

- 지도 위 **반경 배너와 분류 칩 사이**에 높이 40px 의 **한 줄 검색창** — `내 핀 검색 · 가게명 · 지역 · 메뉴`. 입력하면 오른쪽에 **`✕` 지우기**, 지도는 거의 가리지 않습니다.
- 검색 대상은 **가게명 · 지역 · 주소 · 분류 · 메뉴태그**. 대소문자와 띄어쓰기에 흔들리지 않습니다 (`베 통` → `베통 성수`, `BETONG` → `Cafe Betong`). 여러 낱말은 **모두** 들어 있어야 통과 (`성수 소금`).
- 상단 분류 필터와 **AND** 조건 — `카페` + `베통` 이면 카페 중 베통만. 결과 개수는 하단 `N / 전체 핀 표시 중` 과 목록에 **즉시** 반영됩니다.

### 2. 📋 목록 보기 (`src/components/PinListView.js`)

- 지도 오른쪽 컨트롤 스택 맨 위의 **[목록 보기]** → 지도를 덮는 카드 목록. 목록에서는 **[지도 보기]** 로 되돌아옵니다(지도 인스턴스는 그대로 살아 있어 돌아오면 보던 위치 그대로).
- 정렬은 **내 위치가 있으면 가까운 순, 없으면 최신순**(좌표 없는 핀은 뒤로). 목록 위에 `10곳 · 가까운 순` / `'한성' 검색 · 2곳` 처럼 지금 조건을 그대로 씁니다.
- 각 행 = **분류 색 점 + 분류 배지 + 가게 이름 + 지역/주소 + 내 위치와의 거리**(`3m`·`477m`·`19km`) + 메뉴태그. 행을 누르면 **그 핀 상세 시트**가 바로 열립니다.
- 결과가 없으면 **빈 상태 안내** — `검색 결과가 없어요` + `[검색어 지우기]`. 저장한 핀이 없으면 `[링크 붙여넣으러 가기]`.

### 3. 📍 줌 겹침 방지 (클러스터링, `src/utils/cluster.js`)

- 지도가 `zoom_changed`/`idle`(Leaflet 은 `zoomend`/`moveend`) 될 때마다 **화면 픽셀 거리**를 잽니다 — 네이버는 `getProjection().fromCoordToOffset`, Leaflet 은 `latLngToContainerPoint`. 둘 다 **같은 순수 함수 `clusterPoints`** 에 좌표를 넘깁니다.
- **46px 안에 2곳 이상**이면 **다크 네이비 숫자 배지**(`3`)로 묶습니다 — 흰 테두리 + 분류 색 헤일로(무리가 한 분류면 그 색, 섞이면 코랄). 거리로 이어진 핀은 한 무리라 **배지끼리 겹치지 않습니다**.
- 배지를 탭하면 그 무리의 핀들이 화면에서 벌어지도록 **fitBounds / 확대** → 개별 핀과 가게 이름 라벨이 펼쳐집니다. 줌을 더 키우면 자동으로 개별 핀으로 풀립니다(2번 탭이면 14 → 17 → 19).
- 상세 시트가 열린 **선택된 핀은 무리에 숨기지 않고** 항상 혼자 보여 줍니다.

### 4. ✅ 검증

- `npm test` — **ALL_TESTS_OK**, 새 **검색·목록·클러스터링 테스트 60건**(매칭·정렬·픽셀 클러스터·줌 분리·배지 HTML·두 엔진 배선) + 화면 렌더 스모크 **249/249**
- `npm run export:web` — 에러 0건 · 로컬(dist: Leaflet 폴백)과 라이브(네이버 지도)에서 390×844 로 실제 화면 확인

## v2.3에서 달라진 점 (2026-11-15) — 지도 핀 아래에 가게 이름 라벨

상훈 님 요청: **“핀에 가게이름을 같이 띄울 수 있을까?? / 지금 캡처 상에 한성치킨 이라는 4글자 띄우면 될거같아”**

### 1. 🏷️ 핀 아래에 가게 이름

- 지도 위 모든 핀이 **동그라미 바로 아래에 이름 알약 배지**를 함께 답니다 — 흰 배경(`rgba(255,255,255,0.96)`), 진한 글씨(`#1C1C1E`), **11px 굵은 글씨(800)**, 얇은 테두리 + 미세한 그림자.
- `한성치킨`(4글자)·`베통 성수` 같은 이름은 **한 줄에 그대로** 보이고, `황금코다리 인천논현점` 처럼 긴 이름은 최대 `112px` 에서 **말줄임(…)** 되어 지도를 덮지 않습니다.
- 선택한 핀의 라벨은 **코랄 알약 + 흰 글씨**로 바뀌어 어느 핀을 보고 있는지 바로 보입니다.

### 2. 📍 좌표가 어긋나지 않게 (anchor)

- 마커 content 를 `translateX(-50%)` 로 스스로 가운데 정렬하고 anchor 를 `(0, size/2)` 로 두었습니다. 그래서 **라벨이 길어져 content 가 넓어져도 동그라미 중심은 언제나 저장한 위경도 위**에 정확히 놓입니다(선택 시 핀이 커져도 그대로).
- 이름은 HTML 이스케이프해서 넣습니다(`&`·`<` 가 든 가게 이름도 깨지지 않음).

### 3. 👆 라벨을 눌러도 핀 상세

- 라벨은 마커 content 의 일부라 **라벨을 탭하면 그 핀의 상세 시트**가 열립니다(네이버 지도·Leaflet 폴백 둘 다).
- v2.2 의 카테고리 색 핀·선택 강조·반경 500m 원·내 위치 파란 점과 그대로 어우러집니다. 네이티브 도식 지도(`MapCanvas`)도 핀 아래 같은 이름 라벨을 그립니다.

### 4. ✅ 검증

- `npm test` **1080건 통과** — 새 **핀 라벨 테스트 12건**(이름 삽입·이스케이프·11px/800·알약 스타일·`112px` 말줄임·4글자 무손실 폭·선택 코랄·anchor `(0,size/2)`·라벨 탭 배선·Leaflet divIcon·네이티브 라벨) + 화면 렌더 스모크 214건
- `npm run export:web` 에러 0건 · 390×844 실제 브라우저(로컬 dist: Leaflet 폴백 / 라이브: 네이버 지도)에서 라벨·말줄임·라벨 탭 → 상세 시트 확인

## v2.2에서 달라진 점 (2026-11-15) — 분류를 직접 고르고, 만들고, 이름 바꾸고, 지우기

상훈 님 요청: **“응 직접 분류하게 하는게 좋을 것 같아 / 분류를 생성할 수도 있게끔 해야될 것 같아”** + **“분류 생성 수정 삭제”**

### 1. 🏷️ 저장 화면 — 저장하기 전에 분류를 직접 고르기

- 후보를 고르면 결과 카드 아래에 **`[저장할 분류]` 칩 바**가 나옵니다: `맛집` · `카페` · `가볼곳` + 내가 만든 분류.
- 기본값은 **자동 분류 결과**입니다(`베이커리`·`디저트` 는 지도 칩과 같은 `맛집` 으로 보여 줌). 다른 칩을 누르면 그 분류로 저장됩니다 — 여러 곳을 한 번에 저장할 때도 같은 분류가 적용됩니다.
- 칩 바 끝의 **`[+ 분류 추가]`** → 그 자리에서 이름을 적고 `[추가]`. 빈 이름 / 10자 초과 / 중복 / `베이커리·디저트` 는 칩 아래에 이유를 보여 주고, 만들어지면 **곧바로 그 분류가 선택**됩니다.

### 2. 📍 핀 상세 — 저장된 핀의 분류도 바로 변경

- 상세 시트에 **`분류`** 칩 줄이 생겼습니다. 누르면 그 자리에서 `pin.category` 가 바뀌고(토스트), 로그인 상태면 바뀐 핀만 클라우드에 다시 올라갑니다.
- 같은 자리에서 `[+ 분류 추가]` 로 새 분류를 만들어 바로 지정할 수 있습니다.
- 공유받은 핀(읽기 전용)에는 이 줄이 나오지 않습니다.

### 3. 🗂️ 내 정보 — 분류 관리 (추가 · 이름 수정 · 삭제)

- **`분류 관리`** 카드에서 분류마다 **핀 개수**를 보며 관리합니다.
  - 기본 3개(`맛집`·`카페`·`가볼곳`)는 **🔒 기본** 표시 — `수정`·`삭제` 버튼 자체를 주지 않습니다.
  - 내 분류: **`[수정]`** → 이름 입력 → `[저장]`(중복·공백·10자 검사), **`[삭제]`** → “지울까요? 핀 N개는 맛집으로 옮겨요” 한 번 더 확인.
- **이름을 바꾸면** 그 분류를 쓰던 **모든 핀의 분류가 한꺼번에** 새 이름으로 바뀝니다. 핀에는 `updatedAt` 이 남아 다음 동기화 때 **클라우드에도 새 이름이 올라갑니다**(예전 이름이 되살아나지 않음). 지도 필터가 그 분류를 보고 있었다면 **새 이름을 계속** 봅니다.
- **삭제하면** 핀은 사라지지 않고 **`맛집`으로 안전하게 이동**합니다(이동한 핀도 클라우드 반영). 지도 필터가 그 분류를 보고 있었다면 **`전체`로 돌아갑니다**.

### 4. 🗺️ 지도 — 필터 칩이 커스텀 분류까지

- 상단 필터: `전체` `맛집` `카페` `가볼곳` 뒤에 내 분류가 **가로 스크롤로 이어지고**, 칩마다 **핀 개수**가 붙습니다.
- `맛집` 필터는 예전처럼 `베이커리`·`디저트` 핀도 함께 보여 줍니다. 커스텀 분류는 **이름이 정확히 같을 때만** 매칭됩니다(`카페투어` 는 `카페` 에 섞이지 않음).
- 커스텀 분류 핀은 이름에서 뽑은 **고정 색**(퍼플·블루·코랄·앰버·틸)으로 그려서, 같은 분류 핀은 늘 같은 색입니다.
- 다른 기기·클라우드·공유 지도에서 온 핀의 분류 이름은 자동으로 분류 목록에 합쳐져 **칩이 사라지지 않습니다**.

### 5. ✅ 검증

- `npm test` **1068건 통과** — 새 **분류 테스트 93건**(기본 보호·이름 검사·추가·이름 변경 시 핀 일괄 반영·삭제 시 맛집 폴백·필터 매칭·개수·핀 색·저장소·화면 배선) + 화면 렌더 스모크 202건(커스텀 칩·저장 분류 칩·상세 분류 변경·내 정보 관리 카드 SSR)
- `npm run export:web` 에러 0건

## v2.1.3에서 달라진 점 (2026-11-15) — 위치를 모를 때는 가짜 배너 대신 안내 · 다시 열면 내 위치로

상훈 님이 아이폰 사파리로 열었을 때 **“나는 지금 인천 소래포구 근처에 있는데 이렇게 나오면 안 되지 않겠니??”**
라고 보내 주신 화면(상단에 `반경 300m 앞, 저장한 맛집이 있어요 / 뚝섬 카페 · 크루아상 [지금]`)을 고쳤습니다.

### 1. 🧭 없는 사실을 지어내던 배너 삭제

- **원인**: 내 위치를 아직 잡기 전에도 배너가 **첫 번째 핀**을 골라 `반경 300m 앞`·`[지금]` 으로 표시했습니다. (좌표가 없으니 거리는 계산된 값이 아니라 기본 문구였습니다)
- **수정**: `GeofenceBanner` 는 이제 **상위 화면이 넘긴 사실만** 그립니다. 넘긴 제목이 없으면 아무것도 그리지 않고(`return null`), 위치를 모를 때는
  `내 위치를 켜면 가까운 맛집과 500m 알림이 보여요` + 오른쪽 **[내 위치]** 버튼만 다크 차콜 카드로 보여 줍니다.
- 카테고리 칩 아래에 겹쳐 있던 `내 위치를 켜면 실제 거리와 반경 500m 알림이 켜져요` 칩은 **삭제**(같은 안내가 두 번 나오지 않게).

### 2. 📍 브라우저를 다시 열면 내 위치를 알아서 잡기 (웹)

- 화면이 뜰 때 `navigator.permissions.query({ name: 'geolocation' })` 로 권한 상태를 확인합니다.
  - `granted` → 버튼을 누르지 않아도 **바로** `locate({ announce: false })` → 지도가 현재 위치로 이동하고 실제 거리 배너가 뜹니다.
  - `prompt` / `unknown`(권한 API 미지원 iOS 사파리) → **한 번 허용한 적이 있으면**(`localStorage` 의 `reelpin:location_granted`) 조용히 시도합니다. 실패하면 그 기록만 지우고 안내 배너를 그대로 둡니다(오류 칩·토스트 없음).
  - `denied` → 시도하지 않고 **[내 위치]** 버튼을 기다립니다.
- 저장하는 값은 좌표가 아니라 **‘허용한 적 있음’ 한 글자(`1`)** 뿐입니다. 사파리 프라이빗 모드처럼 `localStorage` 가 막혀도 앱은 그대로 동작합니다.
- 앱(iOS·안드로이드)에서는 예전처럼 [내 위치] 버튼으로 잡습니다.

### 4. 👤 '내 정보' 탭 — 계정 카드를 맨 아래로

- 프로필 → 저장한 핀 → 지도 공유 → 지오펜스 반경 → 프로 안내 → 앱 정보 순으로 보고, **계정 · 클라우드 동기화** 는 스크롤 맨 아래에 둡니다.
- (로그인·동기화는 한 번 설정하면 거의 만지지 않는 항목이라, 매번 위에서 자리만 차지하지 않게 했습니다)

### 5. ✅ 검증

- `npm test` **955건 통과** — 위치·거리 96 + 화면 렌더 스모크 182 에 회귀 테스트 추가
  (`반경 300m 앞`·`뚝섬`·`>지금<` 미노출, 정직한 안내 배너 표시, 중복 칩 제거, `shouldAutoLocate` 판정 7종, 허용 이력 플래그, `denied` 면 시도 안 함, 계정 카드가 맨 아래인지)
- `npm run export:web` 에러 0건

## v2.1에서 달라진 점 (2026-11-15) — 계정 로그인 · 클라우드 동기화 · 붙여넣기 팝업 제거

상훈 님이 요청한 **“기기를 바꿔도 내 지도가 따라오게”** 를 **한 버전(2.1.0)** 으로 묶었습니다.

### 1. 🔐 내 정보 탭에 **계정 · 클라우드 동기화** 카드

- **비로그인**: `[로그인 | 회원가입]` 전환 + 이메일/비밀번호 + **매직링크(이메일 인증 링크)** + 소셜 **카카오 · 구글 · Apple**
- **로그인 후**: 이메일 · `클라우드 동기화 켜짐 · N개 저장됨` · `[지금 동기화]` · `[로그아웃]`
- Supabase 설정이 없으면 카드가 '꺼짐'으로 뜨고, 버튼을 누르면 **안내 토스트**만 나갑니다(앱은 기존처럼 동작).

### 2. ☁️ 핀 자동 동기화 — 데이터를 잃지 않는 방식

- 로그인 순간: 클라우드 핀을 읽어 **로컬 핀과 중복 없이 병합**(같은 id → 최근 값, 다른 id → 네이버 placeId·매장 URL·이름+200m 로 같은 곳 판정) → 빠진 핀만 업로드.
- 핀 **추가 / 일괄 저장 / 공유 지도 가져오기 / 삭제** 때마다 백그라운드 반영. 화면은 먼저 바뀌고(낙관적 업데이트), 실패해도 **기기 데이터는 그대로** — 토스트로만 알립니다.
- 병합은 **올리기(upsert)만** 합니다. 다른 기기에서 저장한 핀을 실수로 지우지 않습니다(삭제는 사용자가 지운 그 핀만).

### 3. 📋 아이폰 사파리의 `[붙여넣기 | 🚫]` 팝업 제거 (v2.1.1)

- 원인: '저장' 탭이 열릴 때마다 `Clipboard.getStringAsync()`(= `navigator.clipboard.readText()`)를 **자동으로** 불러, iOS 가 매번 붙여넣기 허용을 물어봤습니다.
- 수정: **자동 읽기 코드를 삭제**하고, 사용자가 **[클립보드에서 붙여넣기]** 버튼을 누르거나 입력창에 직접 붙여넣을 때만 읽습니다. (자동 감지 배너도 삭제)

### 4. 🗄️ 서버 구조

- `supabase/schema.sql` — `public.pins`(PK `(user_id, id)`) + **RLS 4정책**(`auth.uid() = user_id`) + `updated_at` 트리거 + 목록 인덱스
- `api/auth-config.js` — 웹 앱에 **공개 설정만** 돌려주는 함수(`SERVICE_ROLE_KEY` 는 절대 미포함, anon 자리에 있으면 503)
- `src/services/supabase.js` — SSR 안전 클라이언트(import 시 `window`·`localStorage` 미접근, 세션 저장소 실패 시 메모리 폴백, 미설정이면 `null` → 로컬 전용 모드)
- `src/services/cloudSync.js` — 로그인 6종 · 핀 CRUD 4종 · `mergeLocalAndCloudPins` · `planCloudSync` · 한국어 오류 문구

### 5. ✅ 검증

- `npm test` **911건 통과** (클라우드 로그인·동기화 147 + 화면 렌더 스모크에 계정 카드·붙여넣기 버튼 검사 추가)
- `npm run export:web` 에러 0건 → `dist/` 삭제
- 라이브 `https://reelpin.vercel.app` 내 정보 탭에서 로그인 UI 렌더링·기존 기능 회귀 확인

## v2.0에서 달라진 점 (2026-11-15) — 여러 곳 한 번에 · 네이버 직행 · 홈화면 아이콘 · 공유 링크

상훈 님이 요청한 세 가지 고도화를 **한 버전(2.0.0)** 으로 묶었습니다.

### 1. 📋 쇼츠 '맛집 5곳'을 한 번에 저장
- `src/services/extractor.js` — `extractCandidatesFromText(text, {max:8})` · `parseListItem()` · `searchMultiPlaces()`
  - `1. 성수동 베통 - 소금빵` 처럼 **번호가 붙은 줄**, 이모지 불릿(`📍`), **짧은 줄 3개 이상**, 한 줄 쉼표 나열까지 후보로 뽑습니다. (최대 **8곳**)
  - 이름은 **앞 구획**에서 잡습니다 — 대시·콜론 뒤는 대개 메뉴라 `성수동 베통 - 소금빵` → 지역 `성수동` + 상호 `베통`.
  - 설명글의 문장(`결론적으로 말씀 드리면 비쌉니다..`)을 가게로 오인하지 않도록 `looksLikeListLine()` 로 `? ! ..`·서술어 줄을 걸러냅니다. (유튜브 '엄마손횟집' 회귀 케이스 통과)
  - 후보마다 `지역+상호 → 상호 → 지역+상호+메뉴` 순서로 지도 3사를 조회하고, 두 후보가 같은 가게면 뒤엣것은 `duplicate` 로 표시합니다.
- `src/screens/PasteScreen.js` — 결과 목록의 라디오를 **체크박스**로 바꾸고 `[전체 선택]/[전체 해제]` 토글, `선택 N곳` 표시, 하단 **[선택한 N곳 한 번에 저장]** 버튼. 여러 곳이면 매칭된 후보가 **모두 선택된 상태**로 뜹니다.
- `App.js` · `src/utils/pins.js` — `handleSavedMany()` + `splitNewPins()` — **이름이 같고 좌표가 200m 이내**(또는 같은 `naverPlaceId`/매장 URL)면 이미 있는 핀으로 보고 건너뜁니다. 저장 후 지도 탭으로 이동하고 `N곳을 지도에 꽂았어요 · K곳은 이미 있어요` 토스트. 무료 플랜 10개 한도는 남은 자리까지만 저장하고 그 사실을 알려 줍니다.

### 2. 🔗 네이버 지도 링크 직접 저장 + 상세 시트 보강
- `src/utils/links.js` — `extractNaverPlaceId()` · `naverPlaceDetailUrl()` — `map.naver.com/p/entry/place/{id}`, `map.naver.com/p/place/{id}`, `m.place.naver.com/restaurant|place/{id}(/home)` 어느 모양이든 **placeId 하나**로 줄입니다.
- `api/resolve-url.js` (신규 Vercel 함수) — `GET /api/resolve-url?url=…`
  - `naver.me/…` 같은 단축 링크의 리다이렉트를 **서버가 직접 따라가** 목적지·플레이스 ID·이름·좌표·주소·전화를 돌려줍니다.
  - **SSRF 방어**: 허용 호스트 화이트리스트(`naver.me`·`map.naver.com`·`m.place.naver.com`·`place.naver.com`·`youtu.be`·`youtube.com`)만 요청, IP·내부망·`user:pass@`·비표준 포트 거부, **리다이렉트도 매 홉 재검사**(최대 3홉, 총 8초 예산). 업스트림 본문·키는 응답에 담지 않습니다.
- `naverPlaceSearchUrl(pin)` — 핀에 `naverPlaceId` 가 있으면 검색 목록(`/place/list?query=`)이 아니라 **`https://m.place.naver.com/place/{id}/home` 상세 페이지**를 엽니다. (앱 안 모달 iframe·[새 창으로 열기] 모두)
- `src/components/PinDetailSheet.js` — **전화번호**(`tel:` 원탭 연결)와 **주소**(원탭 복사)를 표시. `extractor.js`/`pins.js` 가 지도 API 의 `phone`·`roadAddress` 를 핀에 함께 저장합니다.

### 3. 🎨 홈화면 전용 아이콘(PWA) + 내 맛집 지도 공유 링크
- **아이콘** — 코랄(`#FF5A36`) 바탕 + 흰 지도 핀 + 재생 삼각형: `assets/icon.png`(1024), `public/apple-touch-icon.png`(180), `public/icon-192.png`, `public/icon-512.png`, `public/manifest.json`
- **PWA 메타** — Expo SDK 51 은 `public/index.html` 템플릿을 지원하지 않아서, 빌드 마지막에 `scripts/patch-web-html.mjs` 가 `dist/index.html` 에 `apple-touch-icon` · `manifest` · `theme-color` · `apple-mobile-web-app-capable` · `apple-mobile-web-app-title` 를 **한 번만** 끼워 넣습니다. (`lang="ko"`, `viewport-fit=cover` 도 함께)
  - `npm run export:web` = `expo export --platform web && node scripts/patch-web-html.mjs`
  - `vercel.json` buildCommand 도 같은 두 단계 → **배포 결과물에 그대로 포함**됩니다.
- **공유 링크** — `src/utils/shareMap.js` (순수 JS, 의존성 없음)
  - 핀의 핵심 정보(이름·카테고리·동네·좌표·placeUrl·naverPlaceId·전화·주소)를 `이름|카테고리|…` 로 이어 붙이고 UTF-8 → **Base64URL** → `https://<origin>/?share=r2-…` (서버·DB·로그인 불필요, 8곳 기준 링크 2,000자 이내)
  - `[내 지도 공유하기]`(내 정보 탭)·`[지도 공유]`(지도 탭) — `navigator.share` 가 있으면 **공유 시트**, 없으면 **클립보드 복사** + 토스트
  - 공유 링크로 들어오면 지도 상단에 **"공유받은 맛집 지도 (N곳)"** 배너 + 핀 미리보기(읽기 전용 상세 시트) + **[내 지도에 모두 추가]**(중복 건너뛰고 병합, 주소창의 `share` 파라미터는 정리)

### 검증
`npm test` **728건 통과** (추출기·딥링크 373 + 웹 프록시 46 + API 핸들러 111 + 위치·거리 76 + 화면 렌더 스모크 122) · `npx expo export --platform web` 에러 0건 · `dist/index.html` 에서 `apple-touch-icon`·`manifest`·`theme-color` 확인 · `dist/` 삭제 후 푸시.

## v1.8에서 달라진 점 (2026-11-15) — 모달 헤더를 다크 차콜로 (네이버 플레이스와 확실히 구분)

상훈 님이 **모달 위쪽 흰 헤더가 네이버 플레이스 흰 화면과 한 줄로 이어져 보인다**고 해서 헤더만 다크 차콜로 바꾼 버전입니다.

1. **헤더 배경 `#1C1C1E`(다크 차콜)** — `src/theme.js` 에 `charcoal` 토큰을 두고 웹(`InAppPlaceModal.web.js`)·네이티브(`InAppPlaceModal.js`) 모달이 같은 값을 씁니다.
   헤더 아래에는 차콜 구분선(`#33333A`) 한 줄을 둬서, 바로 아래 네이버 플레이스의 `< 연동 엄마손횟집` 흰 상단바와 경계가 눈에 띄게 갈립니다.
2. **글자·버튼 대비** — 가게명은 흰색(`#FFFFFF`), `동네 · 네이버 플레이스` 는 연회색(`#A1A1AA`).
   `[새 창으로 열기]` 는 반투명 다크 필(`rgba(255,255,255,0.14)`) 위 흰 글자, `[✕]` 는 같은 필을 쓴 **원형 버튼 + 흰 아이콘**이라 다크 헤더에서도 바로 눈에 들어옵니다.
3. **네이티브(아이폰·안드로이드)도 동일** — 바텀시트 상단(손잡이 + 헤더)을 다크 차콜 블록으로 묶고 시트 모서리 둥글기를 그대로 유지했습니다. 본문(네이버 지도로 열기 등)은 흰 배경 그대로입니다.
4. **검증** — `npm test` **537건 통과**(다크 차콜 토큰·헤더 배경·흰 제목/연회색 부제·반투명 필·흰 ✕ 검사 7건 추가) · `npx expo export --platform web` 에러 0건 · `https://reelpin.vercel.app` 라이브에서 `[매장 정보 보기]` 를 열어 스크린샷으로 다크 헤더와 네이버 플레이스가 갈리는지 확인.

## v1.7에서 달라진 점 (2026-11-15) — [매장 정보 보기] 를 앱 안 네이버 플레이스 모달로

상훈 님이 **매장 정보를 누를 때마다 카카오맵으로 빠져나가는** 흐름을 바꿔 달라고 한 버전입니다.

1. **앱 안 모달** — `src/components/InAppPlaceModal.web.js`. [매장 정보 보기] 를 누르면 화면 전체(모바일 폭) 모달이 뜨고,
   본문에 `<iframe src="https://m.place.naver.com/place/list?query=동네 가게명">` 를 그대로 띄웁니다. 브라우저 탭이 바뀌지 않습니다.
   (`m.place.naver.com` 은 `X-Frame-Options` / CSP `frame-ancestors` 를 보내지 않아 iframe 이 막히지 않습니다 — 2026-11-15 응답 헤더 확인)
2. **헤더** — 가게 이름 · 동네 + `[새 창으로 열기]`(외부 열기 폴백) + `[닫기]`. ESC 키·바깥 어두운 곳 클릭으로도 닫힙니다.
   모달은 `document.body` 로 포털해 앱 탭바·지도 위에 확실히 올립니다(모바일 폭에서는 전체 화면).
   외부로 나가는 버튼은 `<a target="_blank">` 진짜 링크라 팝업 차단에 걸리지 않습니다.
3. **차단 대비 두 겹** — ① 하단에 **항상 보이는** `화면이 비어 있으면 · [네이버 지도로 열기]` 줄,
   ② iframe 이 6초 안에 로드되지 않거나 `about:blank` 로 남아 있으면(= 브라우저가 거부) 상단에 안내 배너 + `[네이버 지도로 열기]` 버튼.
   iframe 은 지우지 않아 사용자가 직접 확인할 수 있습니다.
4. **버튼은 이제 항상 보입니다** — 예전에는 지도 API 가 준 `placeUrl` 이 있을 때만 [매장 정보 보기] 가 나왔지만,
   이제는 가게 이름 + 동네로 네이버 플레이스를 찾으므로 **저장된 매장 페이지가 없어도** 버튼이 뜹니다. (오른쪽 라벨 `네이버 플레이스`)
5. **아이폰·안드로이드** — `InAppPlaceModal.js` (네이티브) 는 같은 헤더를 쓰고, iframe 대신
   `[네이버 지도로 열기]` · `[네이버 플레이스 웹으로 열기]` · (있으면) `[저장된 매장 페이지 열기]` 를 제공합니다.
6. **검증** — `npm test` **530건 통과**(모달 주소·iframe·차단 감지·포털·SSR 안전 검사 30건 추가) · `npx expo export --platform web` 에러 0건
   · `https://reelpin.vercel.app` 라이브에서 핀 클릭 → [매장 정보 보기] → 모달 안에서 네이버 플레이스가 실제로 그려지는지 스크린샷 확인.

## v1.6에서 달라진 점 (2026-11-15) — 웹 지도를 네이버 지도로

상훈 님이 발급한 **NCP Maps Dynamic Map v3 키(`a1mxcz4n34`)** 로 웹 지도를 네이버 지도로 바꾼 버전입니다.

1. **네이버 지도 JS v3 규격** — `https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=...`
   (2025년 3월 NCP 콘솔 개편 이후 **신규 앱은 `ncpKeyId`**, 구 콘솔 앱만 `ncpClientId` 입니다. 이 앱은 신규 키라 `ncpKeyId` 를 씁니다.)
   클라이언트 ID는 `EXPO_PUBLIC_NAVER_MAP_CLIENT_ID` → 없으면 `a1mxcz4n34`. (웹 스크립트에 그대로 노출되는 **공개 ID**이고, NCP 콘솔에 등록한 도메인에서만 동작합니다. Client Secret 은 쓰지 않습니다.)
2. **지도 위 동작** — 저장 핀은 카테고리별 색 원형 마커(`naver.maps.Marker` + HTML 아이콘, 선택 시 확대·`zIndex` 위로), 클릭하면 그 핀의 상세 시트가 열립니다.
   내 위치는 **파란 점** + **반경 500m 원**(`naver.maps.Circle`), 확대·축소는 지도 위 버튼, 핀을 고르면 `morph` 로 부드럽게 이동하고, 첫 화면에서는 핀이 한눈에 들어오도록 `fitBounds` 를 씁니다.
3. **안전 폴백** — 스크립트를 못 받아오거나(`script.onerror`) **인증 실패**(`window.navermap_authFailure`)면
   `네이버 콘솔에 도메인 등록 확인 중 · 임시 지도 표시` 배너와 함께 **기존 Leaflet(OSM) 지도로 자동 전환**합니다. 하얀 화면으로 멈추지 않습니다.
   인증 실패는 세션 동안 기억해 두어 다시 시도하지 않고, 새로고침하면 다시 네이버 지도를 먼저 시도합니다.
4. **SSR 안전** — 네이버/Leaflet 스크립트 모두 **`useEffect` 안에서만** 불러와 `npm test` 의 node 렌더(`renderToString`)에서도 `window is not defined` 가 나지 않습니다.
5. **검증** — `npm test` **500건 통과**(네이버 스크립트 규격·폴백 문구·인증 훅·비밀키 미참조 검사 15건 추가) · `npx expo export --platform web` 에러 0건.

### 네이버 지도가 뜨려면 (NCP 콘솔)

1. `console.ncloud.com` → **Services → Maps → Application** → 앱 선택
2. **Dynamic Map** 사용 체크 (꺼져 있으면 429 Quota Exceed)
3. **Web 서비스 URL** 에 실제 도메인을 **호스트만** 등록: `https://reelpin.vercel.app`, 로컬 개발용 `http://localhost`
4. 저장 후 새로고침 — 인증이 실패하면 지도 대신 폴백 배너가 뜨므로, 그 문구가 보이면 위 3번을 확인하면 됩니다.

## v1.5에서 달라진 점 (2026-11-15) — 실제 지도 + 내 위치 + 반경 500m 알림

상훈 님이 **진짜 지도에서 내 위치 기준 500m 안의 저장 맛집을 알려주는** 모습을 요청해 만든 버전입니다.

1. **실제 인터랙티브 지도** — `src/components/RealMapView.web.js` 가 웹에서 **Leaflet + OpenStreetMap 표준 타일**로 진짜 지도를 그립니다(지도 키 없음, 출처 표기).
   **지도 키가 필요 없고**, 확대·축소·드래그가 됩니다. 핀은 카테고리별 색(카페 민트 / 디저트 주황 / 베이크리 살구 / 기본 코랄)이고 선택하면 커집니다.
   Leaflet 은 **`useEffect` 안에서만** 불러오므로, `npm test` 의 node SSR 렌더에서도 `window is not defined` 가 나지 않습니다.
   네이티브(Expo Go)는 `RealMapView.js` 가 v1.4 의 `MapCanvas` 를 그대로 그립니다 — 동작 변화 없음.
2. **내 위치(GPS)** — `src/services/location.js` 의 `requestCurrentPosition()` / `watchPosition()`.
   권한 거부·미지원·타임아웃·https 아님을 모두 **한국어 안내 문구**로 돌려줍니다.
   사파리에서 위치를 허용하면 지도에 **파란 점 + 반경 500m 원**이 뜨고, [📍 내 위치] 버튼으로 부드럽게 이동합니다.
3. **실제 거리 표시** — `distanceMeters()`(Haversine) · `formatDistance()`(`320m`, `1.4km`) · `findNearbyPins()`.
   핀 상세 시트와 [주변 500m] 목록에 **내 위치에서 320m** 처럼 실제 거리가 붙습니다.
4. **500m 진입 배너** — 반경 500m 안에 저장한 곳이 있으면 상단 배너가 `반경 500m 앞, 저장한 맛집이 있어요 — 가게명 · 320m` 로 바뀌고, 탭하면 그 핀의 상세 시트가 열립니다.
   500m 안에 없으면 `가장 가까운 저장 장소: 가게명 (2.4km)` 를 보여 줍니다. 위치를 아직 안 켰을 때는 기존 시뮬레이션 배너가 그대로 나옵니다.
5. **브라우저 알림** — [주변 500m] 패널의 [🔔 근처 알림 켜기] 를 누르면 `Notification` 권한을 요청하고,
   반경 500m 에 새로 들어온 핀이 생기는 순간 1회씩 알립니다(같은 핀은 두 번 알리지 않음). 권한이 없으면 앱 안 배너로만 알려줍니다.
6. **검증** — `npm test` **485건 통과** · `npx expo export --platform web` 에러 0건 · 웹 번들에 Leaflet CDN 로더 포함(`RealMapView.web.js` 선택 확인).

## v1.4에서 달라진 점 (2026-11-15) — Vercel 웹 배포 + 서버리스 프록시

상훈 님이 **PC를 켜지 않고 아이폰·아이패드 사파리('홈 화면에 추가')에서 릴스핀을 쓰기 위해** 웹 배포를 준비한 버전입니다.

1. **`api/*.js` 서버리스 프록시 3개** — `youtube` · `kakao-local` · `naver-local`.
   서버 환경변수의 키로 대신 호출하고, **웹 번들에는 키가 한 개도 들어가지 않습니다.**
   빈 입력은 `400`, 4초 넘으면 `504`, 실패 응답에는 **키·업스트림 본문을 담지 않습니다.**
2. **`vercel.json`** — `npx expo export --platform web` → `dist`, `/api/*` 는 함수, 나머지 경로만 `index.html`.
3. **웹에서 네이버 지역검색이 실제로 동작** — `naverLocalAdapter`는 웹이면 `/api/naver-local` 을 탑니다.
   (예전엔 CORS 때문에 웹에서 조용히 건너뛰었습니다. 네이티브 앱은 그대로 직접 호출)
4. **웹에서 카카오 로컬도 프록시로** — `kakaoLocalAdapter` 웹 경로 추가(직접 호출은 CORS 로 막힘).
5. **웹에서 유튜브 설명글·댓글까지** — `EXPO_PUBLIC_YOUTUBE_API_KEY` 가 없으면 `/api/youtube` 를 먼저 시도하고,
   실패하면 oEmbed 제목으로 폴백합니다. `titleStatus` 는 여전히 `video`.
6. **검증** — `npm test` 400건 통과 · **키 없는 상태로 `expo export` → `dist/` 안 실제 키 값 0건**(스크립트로 확인) · `vercel.json` 필드(framework·buildCommand·outputDirectory·functions·rewrites)를 Vercel 스키마 정의와 대조 확인.

## v1.3에서 달라진 점 (2026-11-15)

상훈 님이 테스트한 `https://youtube.com/shorts/2QZPPEle9IY` 에서 실제 가게(`제주시 연동 “엄마손횟집”`) 대신
`제주한달살기 아리아오션뷰펜션`이 나오던 문제를 고친 버전입니다.

1. **유튜브 설명글(description) 자동 파싱** — oEmbed는 **제목만** 주고, 이 영상의 실제 상호명은 설명글 첫머리에만 있습니다.
   그래서 `sourceAdapters.youtube.fetchMetadata`가 키가 없어도 **네이티브(iOS/Android)에서 영상 페이지 HTML을 3.5초 타임아웃**으로 한 번 더 읽습니다.
   - 데스크톱 웹: `ytInitialPlayerResponse.attributedDescription`(또는 `shortDescription`)
   - 모바일 웹: `ytInitialData.attributedDescriptionBodyText` — 따옴표·중괄호가 `\x22`·`\x7b`로, 줄바꿈이 `\\n`으로 이중 이스케이프돼 와서 **두 단계까지 풀어서** 읽습니다.
   - 둘 다 없으면 `og:description`(유튜브가 넣는 사이트 소개 문구는 걸러냄) → 실패하면 조용히 oEmbed 결과만 씁니다.
   - oEmbed와 페이지 HTML은 **동시에** 요청해 체감 지연을 늘리지 않습니다. `EXPO_PUBLIC_YOUTUBE_API_KEY`가 있으면 Data API를 우선 씁니다.
2. **검색어 순서** — 설명글이 있으면 `title + '\n' + description`으로 뽑고, 상호·지역은 **앞부분(500자·8줄)** 에서 먼저 찾습니다.
   이 케이스에서는 첫 검색어가 **`연동 엄마손횟집`** → 카카오가 `엄마손횟집`(제주시 연동3길 35)을 바로 돌려줍니다.
3. **동네 판별 보강** — `제주시 연동`처럼 **주소형**일 때 한 글자 동네(`연동`)도 잡습니다.
   대신 `운동·이동·화면·드리면` 같은 일반명사는 지역명으로 쓰지 않게 막았습니다.
4. **불용어·업종 단어 보강** — `한달` `두달` `일주일` `특별한` `자연산` `무슨맛일까` `수준` `미친` 등과
   `35만원짜리` 같은 **금액+짜리** 토큰을 걸러냅니다. 업종은 `횟집` `초밥집` `이자카야` `포차` `오마카세` `스시`
   `해산물` `삼겹살` `곱창` `돈까스` `쌀국수` `피자` `버거` 등을 추가했습니다.
5. **유튜브 댓글(고정·상위 댓글) 읽기** — `EXPO_PUBLIC_YOUTUBE_API_KEY`가 있을 때 `videos`(설명글)와
   `commentThreads?part=snippet&order=relevance&maxResults=5&textFormat=plainText`를 **동시에** 호출합니다(3.5초 타임아웃).
   - YouTube API는 '고정 댓글' 플래그를 주지 않으므로, **업로더 채널(`videos.snippet.channelId`)이 쓴 댓글을 맨 앞**에 두고 나머지를 이어 붙입니다.
   - 댓글은 잡담이 섞이기 쉬워서 **제목·설명글에서 상호명을 못 잡았을 때만** 검색어에 씁니다.
     예) 제목 `평균리뷰 1000개 이상, 성수동 카페추천!` + 업로더 댓글 `여기 성수동 카모플라쥬에요!` → 첫 검색어 **`성수동 카모플라쥬`**
   - 댓글 비허용(403)·네트워크 오류는 조용히 빈 배열로 폴백해 기존 제목·설명글 추출은 그대로 동작합니다.
6. **제목만 있을 때의 회귀 테스트** — `"제주 한달"`이 절대 나오지 않고 **`제주 횟집` → `제주 돌돔`** 순으로 나오는지 단위 테스트로 고정했습니다.

## v1.2에서 달라진 점 (2026-11-15)

1. **유튜브는 API 키 없이 제목을 읽습니다** — `https://www.youtube.com/oembed?url=<영상 URL>&format=json`.
   `youtube.com/shorts/...` · `youtu.be/...` · `youtube.com/watch?v=...` 모두 같은 엔드포인트로 동작하고,
   웹/모바일 어디서든 호출됩니다. `EXPO_PUBLIC_YOUTUBE_API_KEY`가 있으면 설명(description)만 추가로 병합합니다.
2. **공유 시트 텍스트 + 링크 혼합 입력** — `"성수동 소금빵 맛집 베통 https://www.instagram.com/reel/..."`처럼
   문구와 링크가 붙어 있어도 `splitSharedText()`가 링크와 주변 문구를 나눠 **둘 다** 추출 힌트로 씁니다.
   클립보드 자동 감지도 이제 "덩어리 안에 링크가 있는지"로 판단합니다.
3. **OG 메타 파싱** — 네이티브(iOS/Android)에서 일반 웹·네이버 블로그의 `og:title` · `og:description` · `<title>`을
   **3.5초 타임아웃**으로 읽어 옵니다. 인스타 릴스처럼 로그인 월이 뜨면 예외 없이 조용히 폴백하고,
   결과 화면에 `인스타는 보안상 제목을 못 읽어와요` 안내 + **[가게명으로 찾기]** 원탭 버튼이 뜹니다.
4. **한국어 키워드 정제기(`extractSearchQueries`)** — 이모지·`#` 기호·상투적 수식어
   (`솔직후기` `웨이팅` `줄서는식당` `인생맛집` `먹방` `브이로그` `내돈내산` `shorts` 등)를 걷어내고
   **지역명(동/역/구/시) + 상호명/메뉴** 조합을 만듭니다. 예) `성수동 소금빵 맛집 베통 #성수맛집`
   → `성수동 베통` · `베통` · `성수동 소금빵` · `성수동 맛집`. 첫 후보로 결과가 없으면 **다음 후보로 자동 재시도**합니다.
5. **결과 상단 `읽어온 제목: "..."`** — 어떤 제목/페이지로 매칭했는지 사용자가 바로 볼 수 있습니다.
6. 일반 웹 페이지(가게 홈페이지 등)도 이제 링크 입력으로 받습니다. (`isSupportedUrl` = http(s) 링크 여부)

### 라이브 검증 결과 (2026-11-15, 실제 키·실제 응답)

| 입력 | 읽어온 제목 | 사용한 검색어 | 결과 |
| --- | --- | --- | --- |
| `youtube.com/shorts/3ZbtV8YXFGo` | 자영업 사장님의 매일 가는 2026 로컬 성수동 맛집 5 | 성수동 맛집 | 카카오+네이버 5건 (제스티살룬 성수 등) |
| `youtube.com/shorts/EKbeq6BnREI` | 평균리뷰 1000개 이상, 성수동 카페추천! ☕️ | 성수동 카페 | 카카오+네이버 5건 (카모플라쥬 · 블루보틀 성수 등) |
| `youtube.com/shorts/0nz3ONW9OP8` | 이태원 데이트 추천!! 호주식 브런치 카페!! #맛집 … | 이태원 호주식 → 이태원 브런치 | 1차 0건 → 2차 카카오+네이버 5건 |
| 문구+링크 혼합(`성수동 소금빵 맛집 베통 …`) | (링크의 유튜브 제목) | 성수동 베통 | **베통 성수** 카카오+네이버 병합 1건 |
| 일반 웹 문서(`icandoit-1.tistory.com/191`) | 서울 성수동 소금빵 맛집 베통 웨이팅 🥐ㅣ 기본 소금빵 (og:title) | 성수동 베통 | **베통 성수** 카카오+네이버 병합 1건 |
| 인스타 릴스(로그인 월) | (없음) — `blocked` | — | 조용히 폴백 + `인스타는 보안상 제목을 못 읽어와요` 안내와 [가게명으로 찾기] 버튼 |
| `youtube.com/shorts/2QZPPEle9IY` (v1.3) | 한달 전 예약 필수인 제주도 정말 특별한 횟집… + **설명글** `제주시 연동 “엄마손횟집”` | **연동 엄마손횟집** | **엄마손횟집** (제주특별자치도 제주시 연동3길 35) — 카카오 |

> `npm run test:live` 총 7케이스 중 6케이스에서 실제 지도 후보가 나왔고(카카오 11건·네이버 5건), 남은 1건은 의도한 인스타 차단 경로입니다.
> v1.3에서 추가한 ⑦ 케이스는 **검색어 `연동 엄마손횟집` · 후보 `엄마손횟집`** 기대값 검증까지 통과했습니다.

## v1.1에서 달라진 점 (2026-11-15)

1. **출처 배지** — 후보 카드·상세 시트마다 `extractor`가 돌려주는 `providers`를 읽어 `카카오`(노랑) · `네이버`(초록) · `구글`(파랑) 배지를 붙입니다.
   두 지도가 같은 가게를 확인해 주면 배지가 **나란히** 붙어 신뢰도를 보여 줍니다(오프라인/AI 후보는 회색 배지).
2. **매장 정보 바로 열기** — 카카오 `place.map.kakao.com/...` · 네이버 `link` · 구글 지도 링크를 핀에 `placeUrl`로 저장하고,
   상세 시트의 **[매장 정보 보기]** 버튼으로 바로 엽니다. (기존 네이버지도·카카오맵 길찾기 버튼은 그대로 유지)
3. **가게명으로 바로 찾기** — 캡션을 못 긁어오는 릴스 대비. 저장 탭 상단에서 `릴스 링크 ↔ 가게명으로 찾기`를 전환하고
   `성수동 소금빵`처럼 입력하면 카카오·네이버를 실시간 조회해 좌표·주소·매장 링크까지 채운 후보를 핀으로 꽂습니다.
4. 저장된 핀(v1.0)은 앱을 켤 때 새 필드(`placeUrl`·`providers`)가 자동으로 채워집니다. 같은 매장은 `placeUrl` 또는 이름+동네로 판정해 중복 저장을 막습니다.

## 화면 구성

| 탭 | 파일 | 내용 |
| --- | --- | --- |
| 📍 지도 | `src/screens/MapScreen.js` | **실제 지도(웹 네이버 지도)** + **내 위치·반경 500m 원**, [📍 내 위치] · [주변 500m] 버튼, 500m 진입 배너(실제 거리), 주변 목록(거리순) + 근처 알림 토글, 핀 상세 시트(출처 배지 + **내 위치에서 320m** + 원본 릴스 + **앱 안 네이버 플레이스 모달** + 네이버지도·카카오맵) |
| 🔗 저장 | `src/screens/PasteScreen.js` | **릴스 링크 ↔ 가게명으로 찾기** 모드 전환, 클립보드 자동 감지, 장소 추출·직접 검색, **여러 후보 체크박스 + [전체 선택] + [선택한 N곳 한 번에 저장]**, **저장 전 분류 칩(자동 분류가 기본값) + [분류 추가]**, [지도에 핀 꽂기] → AsyncStorage 저장 후 지도 탭 이동 |
| 👤 내 정보 | `src/screens/ProfileScreen.js` | 저장 핀 카운터(N/10 무료), **분류 관리(추가·이름 수정·삭제, 기본 3개는 잠금)**, 지오펜스 반경 300m·500m·1km, 프로 플랜 카드(월 2,900원), **[내 지도 공유하기]**(`?share=` 링크) |

### 핵심 파일

- `src/services/supabase.js` — **SSR 안전 Supabase 클라이언트** — `EXPO_PUBLIC_SUPABASE_URL/ANON_KEY` → 웹은 `/api/auth-config` 폴백, 미설정이면 `null`(로컬 전용 모드), 세션 저장소 실패 시 메모리 폴백, `detectSessionInUrl` 은 브라우저에서만
- `src/services/cloudSync.js` — **로그인·클라우드 핀 동기화** — `signInWithEmail`·`signUpWithEmail`·`signInWithMagicLink`·`signInWithOAuth`(카카오·구글·Apple)·`signOut`·`getSession` / `fetchCloudPins`·`upsertCloudPin(s)`·`deleteCloudPin` / **`mergeLocalAndCloudPins`**(같은 id → 최근 값, 같은 곳 → 네이버 placeId·매장 URL·이름+200m) · `planCloudSync` · 한국어 오류 문구
- `supabase/schema.sql` — **DB 스키마** — `public.pins`(PK `(user_id, id)`, 18컬럼) + **RLS 4정책**(`auth.uid() = user_id`) + `updated_at` 트리거 + 인덱스 (다시 실행해도 안전)
- `api/auth-config.js` — 웹 앱에 `SUPABASE_URL`·`SUPABASE_ANON_KEY` 만 돌려주는 함수 (service_role 은 미포함·거부)
- `src/components/RealMapView.web.js` — **웹 실제 지도** — 1순위 **네이버 지도**(`ncpKeyId`, 핀·내 위치 점·500m 원·`fitBounds`/`morph`/확대축소) + **Leaflet 폴백**(OSM 타일), 둘 다 `useEffect` 안에서만 로드
- `src/components/RealMapView.js` — 네이티브 폴백(기존 `MapCanvas` 그대로)
- `src/components/InAppPlaceModal.web.js` — **웹 인앱 네이버 플레이스 모달** — `<iframe src={naverPlaceSearchUrl(pin)}>`, 헤더 `[새 창으로 열기]`·`[닫기]`(ESC), 6초 시간 초과·`about:blank` 차단 감지 → `[네이버 지도로 열기]` 원탭 폴백
- `src/components/InAppPlaceModal.js` — **네이티브(iOS·Android) 모달** — 같은 헤더 + 네이버 지도/플레이스 웹/저장된 매장 페이지 열기
- `src/components/MapCanvas.js` — 좌표 → 화면 투영 지도 캔버스(드래그 팬, 핀, 이름표)
- `src/services/location.js` — `distanceMeters`(Haversine) · `formatDistance` · `findNearbyPins` · `nearestPin` · `requestCurrentPosition` · `watchPosition` + 한국어 권한 안내
- `src/services/notifications.js` — 브라우저 알림 권한·500m 진입 알림(`firstNewNearby` 로 중복 방지, 미지원이면 조용히 false)
- `src/components/ProviderBadge.js` — 카카오·네이버·구글 출처 배지 (`providerIds()`로 후보의 providers를 정리)
- `src/components/ExtractedTitleNote.js` — 결과 상단 `읽어온 제목: "..."` + 인스타 안내·[가게명으로 찾기] 원탭 버튼
- `src/services/extractor.js` — URL 파싱 + **어댑터 구조**(**유튜브 무인증 oEmbed + 설명글(description) 파싱** + Data API 설명 보강 / 인스타 공유 캡션·OG / **카카오 로컬·네이버 지역검색·구글 Places 3사 지도 체인**) + `splitSharedText()` · `fetchPageMeta()` · `parseYouTubePageMeta()` · `extractSearchQueries()` + `searchPlacesDirect()`(가게명 직접 검색) + **웹 프록시 경로(`isWebPlatform()` · `proxyPathOf()`)** + API 키가 없어도 동작하는 **오프라인 스마트 추출기**
- `api/youtube.js` · `api/kakao-local.js` · `api/naver-local.js` — **Vercel 서버리스 프록시** (서버 키로 대신 호출, 웹 번들에 키 없음)
- `server/http.js` — 프록시 공용 도우미(4초 타임아웃·JSON 응답·키 비노출)
- `vercel.json` — 빌드(`npx expo export --platform web`)·출력(`dist`)·`/api/*` 함수·SPA 라우팅
- `src/utils/pins.js` — 후보 → 핀 변환(`buildPin`), v1.0 핀 마이그레이션(`normalizePins`), 중복 판정(`findExistingPin`)
- `src/utils/categories.js` — **분류 규칙** — 기본 3개(`맛집`·`카페`·`가볼곳`) 보호, 이름 검사(빈 이름·10자·중복·베이커리/디저트), `addCategory`·`renameCategory`·`removeCategory`, **이름 변경 시 핀 일괄 반영**(`applyCategoryRename`·`updatedAt`), **삭제 시 핀 맛집 폴백**(`applyCategoryRemoval`), 필터 매칭(`matchesFilter`)·개수(`countByCategory`)·커스텀 핀 색(`customCategoryColor`)
- `src/components/CategoryPicker.js` — **분류 칩 + [분류 추가]** — 기본 3개 + 내 분류를 가로 스크롤로, 그 자리에서 이름 입력해 새 분류 생성(만들면 바로 선택)
- `src/storage.js` — AsyncStorage 저장/불러오기 (핀·반경·플랜·**커스텀 분류 목록**)
- `src/utils/links.js` — 네이버지도 `nmap://`, 카카오맵 `kakaomap://` 딥링크 + 웹 폴백, `naverPlaceSearchUrl()`(placeId 있으면 **상세 페이지 직행**), `extractNaverPlaceId()`·`naverPlaceDetailUrl()`, `openExternalUrl()`·`openPlace()`, `telUrlOf()`·`openPhone()`
- `src/utils/shareMap.js` — **내 맛집 지도 공유 링크**(압축 + Base64URL, `?share=r2-…`), `parseShareFromUrl()`·`readShareFromLocation()`, `buildShareUrl()`·`nativeShare()`
- `api/resolve-url.js` — **단축·네이버 지도 링크 리다이버터**(화이트리스트·리다이렉트 재검사·8초 예산), 목적지 placeId·이름·좌표·주소·전화 반환
- `scripts/patch-web-html.mjs` — 빌드 결과 `index.html` 에 **PWA 메타**(apple-touch-icon·manifest·theme-color) 주입 (idempotent)
- `public/manifest.json` · `public/icon-192.png` · `public/icon-512.png` · `public/apple-touch-icon.png` — 홈 화면 아이콘(PWA)

---

## API 키 연결 (선택)

지금은 키가 없어도 오프라인 추출기로 끝까지 동작합니다.
키를 넣으면 실제 캡션 분석·좌표 매칭으로 정확도가 올라갑니다. (`app.json`에는 키를 넣지 않습니다)

```bash
cp .env.example .env     # 그리고 값을 채운 뒤 npx expo start -c 로 재시작

EXPO_PUBLIC_KAKAO_REST_API_KEY=      # 카카오 로컬 — 국내 장소 1순위
EXPO_PUBLIC_NAVER_MAP_CLIENT_ID=     # 네이버 지도 Dynamic Map v3 클라이언트 ID (없으면 a1mxcz4n34)
EXPO_PUBLIC_NAVER_HUB_CLIENT_ID=     # 네이버 지역검색 (NAVER API HUB, 2026 최신 규격)
EXPO_PUBLIC_NAVER_HUB_CLIENT_SECRET=
EXPO_PUBLIC_NAVER_CLIENT_ID=         # 네이버 지역검색 (구 개발자센터 — 하위 호환, HUB 키가 있으면 안 씀)
EXPO_PUBLIC_NAVER_CLIENT_SECRET=
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=     # 구글 Places — 해외·영문/일문 장소
EXPO_PUBLIC_YOUTUBE_API_KEY=         # (선택) 유튜브 설명까지 — 제목·설명글은 키 없이도 읽습니다(oEmbed + 페이지 HTML)
EXPO_PUBLIC_OPENAI_API_KEY=          # 캡션 → 장소 JSON
GEMINI_API_KEY=                      # (Vercel 서버 전용) 유튜브 영상 분석 — EXPO_PUBLIC_ 금지
```

### 네이버 지역검색 — 두 가지 규격 지원

2026년 7월 말부터 네이버 개발자센터(`developers.naver.com`)의 검색 API 신규 발급이 끝나고
네이버 클라우드 플랫폼의 **NAVER API HUB**(`console.ncloud.com`)로 이전했습니다. `naverLocalAdapter`는 두 규격을 모두 처리합니다.

| 키 | 엔드포인트 | 인증 헤더 |
| --- | --- | --- |
| `EXPO_PUBLIC_NAVER_HUB_CLIENT_ID` / `_SECRET` (우선) | `https://naverapihub.apigw.ntruss.com/search/v1/local?query=…&display=3&sort=comment&format=json` | `X-NCP-APIGW-API-KEY-ID` / `X-NCP-APIGW-API-KEY` |
| `EXPO_PUBLIC_NAVER_CLIENT_ID` / `_SECRET` (하위 호환) | `https://openapi.naver.com/v1/search/local.json?query=…&display=3` | `X-Naver-Client-Id` / `X-Naver-Client-Secret` |

HUB 키 두 개가 모두 있을 때만 HUB 규격을 쓰고, 없으면 기존 키로 자동 폴백합니다(키가 하나만 있으면 그 규격은 건너뜀).

### 지도 3사 통합 구조

- **설정된 키만** 골라 카카오·네이버·구글을 **동시에** 조회하고, 결과를 하나의 후보 목록으로 합칩니다.
  - 같은 가게가 여러 곳에서 잡히면 이름+좌표(300m) 기준으로 **중복을 합치고** 신뢰도를 올립니다.
  - 한 곳이 401·네트워크 오류로 실패해도 나머지 결과로 후보를 채웁니다.
  - 영문 검색어(해외 여행지)면 구글 후보가, 한글 검색어(국내)면 카카오 후보가 1순위가 됩니다.
  - 합쳐진 후보는 `providers: ['kakao','naver']`를 갖고, 화면에는 그대로 **출처 배지 두 개**로 보입니다.
- **매장 정보 링크(`placeUrl`)** — 카카오 `place_url`(https로 올림) · 네이버 `link` · 구글 `googleMapsUri`를 저장합니다.
  라벨은 주소로 판별합니다: 카카오맵 / 네이버 / 구글 지도 / 그 외는 **매장 홈페이지**.
- **가게명 직접 검색** — `searchPlacesDirect('성수동 소금빵')`이 위 체인을 그대로 호출합니다. 키가 없으면 안내 문구로 끝나고, 결과가 없으면 동네를 붙여 다시 찾도록 안내합니다.
- ⚠️ **웹(브라우저)에서는 CORS 를 피해 같은 출처 프록시를 씁니다.** (v1.4)
  네이버·카카오 모두 브라우저에 CORS 헤더를 주지 않습니다. 그래서 `Platform.OS === 'web'` 이면
  `/api/naver-local` · `/api/kakao-local` 로 호출하고, Vercel 함수가 **서버 키**로 대신 부릅니다(키는 브라우저에 없음).
  프록시가 없는 정적 호스팅·개발 서버에서는 그 요청을 실패로 기록하고 나머지 지도사 결과로 계속 진행합니다.

---

## 앱스토어 출시 (EAS Build)

```bash
npm install -g eas-cli
eas login
eas build:configure
eas build --platform ios --profile production
eas submit --platform ios
```

- **앱 이름**: 릴스핀
- **번들 ID**: `com.odol.reelpin`
- **아이콘**: `assets/icon.png` (1024×1024, 딥네이비 + 코랄 핀)

> v1.0은 지도·저장·알림 미리보기까지의 MVP입니다.
> iOS **Share Extension**(공유 시트에서 바로 저장)과 실제 지오펜스 푸시는 네이티브 타깃 작업으로 붙입니다.

---

## 이번 버전에서 지킨 기술 규칙

1. `react-native-safe-area-context` / `SafeAreaProvider` **미사용** — iOS 17/18 Expo Go 네이티브 모듈 충돌 회피. RN 기본 `SafeAreaView` + Android `StatusBar.currentHeight` 사용.
2. `app.json`에 `extra.eas.projectId` **미포함** — `null` 매니페스트 크래시 원인 제거.
3. `bundleIdentifier: com.odol.reelpin`.
4. `expo export --platform web` 빌드 0 에러, 화면/컴포넌트 렌더 스모크 75건 통과(웹 지도 `RealMapView.web.js` SSR 안전 + 네이버 지도 스크립트 규격 검사 + v1.7 인앱 네이버 플레이스 모달 검사 포함).
5. `.env`는 `.gitignore`에 있어 커밋·ZIP에 포함되지 않습니다. 저장소·배포본에는 빈 값만 있는 `.env.example`만 들어갑니다.

> v1.2는 v1.1에 **유튜브 무인증 oEmbed · 공유 텍스트+링크 혼합 입력 · OG 메타 · 한국어 키워드 정제기**를 더한 버전입니다.
> iOS **Share Extension**(공유 시트에서 바로 저장)과 실제 지오펜스 푸시는 네이티브 타깃 작업으로 남아 있습니다.
