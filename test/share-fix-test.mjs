/**
 * test/share-fix-test.mjs — v2.53
 * ─────────────────────────────────────────────────────────────
 * 상훈 님 제보(2026-12-23): "릴스핀 공유하기가 제대로 안되는거같아"
 *   첨부: 66곳 지도 공유 링크 `?share=r2-…` — 길이 14,508자.
 *
 * 원인
 *   ① 지도 전체를 URL 안에 통째로 넣다 보니 66곳이면 14.5KB — iOS 사파리 주소창은 4,096자에서
 *      URL을 자릅니다. 잘린 링크도 앞부분 핀만 조용히 열어(66곳 중 18곳) 다 받은 줄 알게 했습니다.
 *   ② 공유받은 지도 미리보기 핀이 지도에만 얹혀서 필터 칩 개수·목록 보기·`N / N 핀 표시 중`
 *      요약이 0으로 보였고, 지도도 공유 핀 전체에 맞춰지지 않았습니다.
 *
 * 고침
 *   ① decodeSharePinsDetailed — ok / partial / invalid 구분 (새 링크엔 4글자 검사값, 옛 링크엔
 *      Base64URL 끝 빈 비트·UTF-8 왕복·빈 튜플로 잘림을 가려냄). App 이 경고 배너를 띄웁니다.
 *   ② MapScreen — previewPins 를 sourcePins 로 합쳐 칩 카운트·목록·검색·요약에 포함하고
 *      지도는 공유 핀 전체에 fit. 자동 위치 확인이 그 화면을 덮지 않습니다.
 *   ③ 공유할 때 링크가 4,096자보다 길면 "일부 앱에서 잘릴 수 있어요" 안내를 같이 띄웁니다.
 *
 * 실행: npm run test:sharefix   (또는 npm test)
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  base64UrlEncode,
  buildShareUrl,
  decodeSharePins,
  decodeSharePinsDetailed,
  encodeSharePins,
  encodePinTuple,
  parseShareFromUrl,
  parseShareFromUrlDetailed,
  shareUrlLengthWarning,
  SHARE_URL_SAFE_LEN,
  utf8Encode,
} from '../src/utils/shareMap.js';

let fails = 0;
const check = (label, cond, extra) => {
  if (cond) console.log('OK   ' + label);
  else {
    fails += 1;
    console.log('FAIL ' + label + (extra !== undefined ? '  -> ' + extra : ''));
  }
};
const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');

const PINS = [
  { name: '베통 성수', category: '카페', area: '성수동', lat: 37.5429, lng: 127.0552, address: '서울 성동구 연무장7가길 8' },
  { name: '연남동 딸기 케이크 맛집', category: '디저트', area: '연남동', lat: 37.56, lng: 126.925, address: '서울 마포구 성미산로 00' },
  { name: '망원동 우동 맛집', category: '맛집', area: '망원동', lat: 37.556, lng: 126.902, visited: true, memo: '점심만' },
  { name: '판교 오마카세', category: '맛집', area: '판교', lat: 37.3947, lng: 127.1112 },
];

// ── 1. 새 링크(r2- + 검사값)는 온전히 읽힌다 ─────────────────────
const sealed = encodeSharePins(PINS);
check('새 링크: r2- 접두사 그대로', sealed.indexOf('r2-') === 0, sealed.slice(0, 8));
check('새 링크: URL 안전 문자만', /^[A-Za-z0-9_-]+$/.test(sealed.slice(3)));
const sealedDetail = decodeSharePinsDetailed(sealed);
check('새 링크: status ok · 4곳', sealedDetail.status === 'ok' && sealedDetail.count === 4, JSON.stringify(sealedDetail.status));
check('새 링크: decodeSharePins 호환', decodeSharePins(sealed).count === 4);
check('새 링크: parseShareFromUrl 호환', parseShareFromUrl('?share=' + sealed).count === 4);

// ── 2. 중간에 잘린 새 링크 — 조용히 통과하지 않는다 ────────────────
//     (검사값 앞에서 잘리면 검사값이 사라져 옛 링크와 구분되지 않을 수 있어,
//      Base64URL 끝 빈 비트·마지막 튜플 검사로도 함께 가려냅니다. 드물게 경계에 딱 맞는
//      잘림은 구분이 안 되므로 "4가지 중 3가지 이상"을 봅니다)
let caught = 0;
for (const frac of [0.3, 0.45, 0.7, 0.85]) {
  const cut = sealed.slice(0, Math.floor(sealed.length * frac));
  const d = decodeSharePinsDetailed(cut);
  if (d.status === 'partial' || d.status === 'invalid') caught += 1;
}
check('새 링크 잘림: 4가지 길이 중 3가지 이상 partial/invalid 로 걸림', caught >= 3, String(caught));
const tampered = sealed.slice(0, 20) + (sealed[20] === 'A' ? 'B' : 'A') + sealed.slice(21);
const tamperedDetail = decodeSharePinsDetailed(tampered);
check('새 링크 한 글자 변조: partial 로 걸림 (검사값)', tamperedDetail.status === 'partial', tamperedDetail.status);

// ── 3. 옛 링크(검사값 없음) — 읽히되 잘림은 가려낸다 ───────────────
const legacyPayload = '2|' + PINS.map(encodePinTuple).join('~');
const legacyCode = 'r2-' + base64UrlEncode(utf8Encode(legacyPayload));
const legacyDetail = decodeSharePinsDetailed(legacyCode);
check('옛 링크: 검사값이 없어도 status ok · 4곳', legacyDetail.status === 'ok' && legacyDetail.count === 4, legacyDetail.status);
const legacyCut = legacyCode.slice(0, Math.floor(legacyCode.length * 0.6));
const legacyCutDetail = decodeSharePinsDetailed(legacyCut);
check('옛 링크 잘림: partial (앞의 N곳만)', legacyCutDetail.status === 'partial' && legacyCutDetail.count > 0, legacyCutDetail.status + ' · ' + legacyCutDetail.count);
check('옛 링크 잘림: decodeSharePins 는 예전처럼 앞부분 핀을 돌려줌', decodeSharePins(legacyCut).count === legacyCutDetail.count);

// ── 4. 상태 구분 — none / invalid / ok ────────────────────────────
check('none: share 파라미터 없음', parseShareFromUrlDetailed('?x=1').status === 'none' && parseShareFromUrlDetailed('').status === 'none');
check('invalid: 접두사 아님', decodeSharePinsDetailed('hello').status === 'invalid');
check('invalid: 깨진 Base64URL', decodeSharePinsDetailed('r2-!!!!').status === 'invalid');
check('invalid: 길이 %4 === 1 은 나올 수 없는 값(잘림)', decodeSharePinsDetailed('r2-abcde').status === 'invalid');
check('invalid: 버전이 다름', decodeSharePinsDetailed('r2-' + base64UrlEncode(utf8Encode('9|베통|맛집|성수동|37.5|127'))).status === 'invalid');
check('invalid: 핀 0곳', decodeSharePinsDetailed(encodeSharePins([{ name: '좌표없는곳' }])).status === 'invalid');
check('옛 공개 API 호환: 잘못된 코드는 null', decodeSharePins('r2-!!!!') === null && decodeSharePins('hello') === null && decodeSharePins('') === null);
check('옛 공개 API 호환: parseShareFromUrl 없으면 null', parseShareFromUrl('?x=1') === null && parseShareFromUrl('') === null);

// ── 5. 링크 길이 경고 ──────────────────────────────────────────────
check('길이 기준 4,096자 (iOS 사파리 주소창)', SHARE_URL_SAFE_LEN === 4096);
check('짧은 링크: 경고 없음', shareUrlLengthWarning('https://reelpin.vercel.app/?share=r2-abc') === '');
const many = Array.from({ length: 66 }, (_, i) => ({
  name: '가게 ' + i + ' 번호',
  category: '맛집',
  area: '영등포동',
  lat: 37.5 + i * 0.01,
  lng: 126.9 + i * 0.01,
  placeUrl: 'https://place.map.kakao.com/' + (10000000 + i),
  address: '서울 영등포구 영등포로 ' + i,
}));
const longUrl = buildShareUrl(many, { origin: 'https://reelpin.vercel.app' });
const longWarning = shareUrlLengthWarning(longUrl);
check('66곳 링크: 4,096자 초과', longUrl.length > SHARE_URL_SAFE_LEN, String(longUrl.length));
check('66곳 링크: 경고 문구에 길이와 잘림 안내', longWarning.indexOf(String(longUrl.length)) >= 0 && longWarning.indexOf('잘릴 수') >= 0, longWarning);

// ── 6. 화면 배선 ──────────────────────────────────────────────────
const app = read('App.js');
const map = read('src/screens/MapScreen.js');
const profile = read('src/screens/ProfileScreen.js');

check('App: 상세 읽기(상태 포함)로 공유 링크를 읽는다', app.indexOf('readShareFromLocationDetailed()') > 0 && app.indexOf('shared.status === \'partial\'') > 0);
check('App: 잘린 링크 안내 문구', app.indexOf('공유 링크가 중간에 잘렸어요') > 0 && app.indexOf('공유 링크가 잘렸거나 손상됐어요') > 0);
check('App: MapScreen 에 sharedNotice 를 넘긴다', app.indexOf('sharedNotice={shareNotice}') > 0);
check('MapScreen: 잘린 링크 경고 배너를 그린다', map.indexOf('shared-truncated-banner') > 0 && map.indexOf('sharedNotice') > 0);

check('MapScreen: 미리보기 핀을 sourcePins 로 합친다', map.indexOf('previewPins.concat(own)') > 0);
check('MapScreen: 필터·검색이 sourcePins 를 쓴다', map.indexOf('filterAndSearchPins(sourcePins, { filter, query })') > 0);
check('MapScreen: 칩 카운트가 sourcePins 를 센다', map.indexOf('countByCategory(sourcePins, categories)') > 0);
check('MapScreen: 요약 알약이 sourcePins 길이를 쓴다', map.indexOf('totalCount: sourcePins.length') > 0);
check('MapScreen: 지도는 visiblePins 하나만 그린다(중복 없음)', map.indexOf('const base = visiblePins;') > 0 && map.indexOf('previewPins.concat(visiblePins)') < 0);
check('MapScreen: 목록도 visiblePins 를 쓴다', map.indexOf('pins={visiblePins}') > 0);
check(
  'MapScreen: 공유받은 핀 전체에 지도를 맞춘다',
  map.indexOf('mapCoordsOf(previewPins)') > 0 && map.indexOf('sharedFitRef') > 0
);
check(
  'MapScreen: 자동 위치 확인이 공유 지도 화면을 덮지 않는다',
  map.indexOf('applyPosition(position, { fly: !(silent && previewPinsRef.current.length > 0) })') > 0
);
check('MapScreen: 공유할 때 길이 경고를 토스트에 붙인다', map.indexOf('shareUrlLengthWarning(url)') > 0);
check('ProfileScreen: 공유할 때 길이 경고를 토스트에 붙인다', profile.indexOf('shareUrlLengthWarning(url)') > 0);

if (fails) {
  console.log('\nSHARE_FIX_FAILED (' + fails + ')');
  process.exit(1);
}
console.log('\nSHARE_FIX_OK');
