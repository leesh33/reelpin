/**
 * test/radius-label-test.mjs — v2.55 와플 리뷰 반영: 상세 카드 '알림 반경' 표기
 * ─────────────────────────────────────────────────────────────
 * 와플(waffleweb.co) 리뷰: 상세 카드 위쪽에 화살표 아이콘과 `300m` 가 붙어 있어
 * "지금 위치에서 가게까지 거리"처럼 읽혔습니다. 실제 값은 '그 동네 가면 알려 드려요'
 * 알림 반경 설정이었습니다 → `알림 반경 300m`(반경 값에 맞춰 동적) + 벨 아이콘으로 수정.
 *
 *   · radiusLabel(300/500/1000) → `300m` · `500m` · `1km`
 *   · PinDetailSheet: 알림 반경 칩이 `알림 반경 ` + radiusLabel(radiusMeters) · notifications-outline ·
 *     거리처럼 보이는 navigate 아이콘 없음 · 실제 거리(`내 위치에서 …`, locate) 표기는 그대로
 *   · MapCanvas: 선택 핀 말풍선 반경 칩도 `알림 반경 ` + radiusLabel(radius) · 말풍선 폭 확장
 *   · 다른 화면의 반경 표기(알림 모음·토스트·도구 메뉴·내 정보)는 이미 '반경' 이름이 붙어 있음
 *
 * 실행: npm run test:radius   (또는 npm test)
 */
import fs from 'node:fs';
import path from 'node:path';

import { radiusLabel } from '../src/services/location.js';

let fails = 0;
const check = (label, cond, extra) => {
  if (cond) console.log('OK   ' + label);
  else {
    fails += 1;
    console.log('FAIL ' + label + (extra !== undefined ? '  -> ' + extra : ''));
  }
};
const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');

console.log('\n── radiusLabel ──');
check('radiusLabel(300) → 300m', radiusLabel(300) === '300m', radiusLabel(300));
check('radiusLabel(500) → 500m', radiusLabel(500) === '500m', radiusLabel(500));
check('radiusLabel(1000) → 1km', radiusLabel(1000) === '1km', radiusLabel(1000));
check('radiusLabel(undefined) → 기본 500m', radiusLabel(undefined) === '500m', radiusLabel(undefined));

console.log('\n── PinDetailSheet 상세 카드 알림 반경 칩 ──');
const sheet = read('src/components/PinDetailSheet.js');
check(
  '알림 반경 칩: 이름 붙인 동적 표기 (`알림 반경 ` + radiusLabel(radiusMeters))',
  sheet.indexOf("'알림 반경 ' + radiusLabel(radiusMeters)") > 0
);
check(
  '알림 반경 칩: 라벨 계산은 location.js 한 곳에서 (자체 `radiusMeters + m` 제거)',
  sheet.indexOf('radiusMeters >= 1000') < 0
);
check('알림 반경 칩: 벨(알림) 아이콘', /pin-alert-radius-chip[\s\S]{0,220}notifications-outline/.test(sheet));
check('알림 반경 칩: 거리처럼 보이는 navigate 아이콘 제거', sheet.indexOf('name="navigate"') < 0);
check(
  '실제 거리 표기(내 위치에서 · locate)는 그대로',
  sheet.indexOf("'내 위치에서 ' + distanceLabel") > 0 && sheet.indexOf('name="locate"') > 0
);

console.log('\n── MapCanvas 선택 핀 말풍선 반경 칩 ──');
const canvas = read('src/components/MapCanvas.js');
check(
  '도식 지도 말풍선: 이름 붙인 동적 표기 (`알림 반경 ` + radiusLabel(radius))',
  canvas.indexOf("'알림 반경 ' + radiusLabel(radius)") > 0
);
check('도식 지도 말풍선: 자체 `radius + m` 표기 제거', canvas.indexOf("radius + 'm'") < 0);
check('도식 지도 말풍선: 폭 확장(BUBBLE_WIDTH)', canvas.indexOf('BUBBLE_WIDTH') > 0 && canvas.indexOf('width: 184') < 0);

console.log('\n── 이미 이름이 붙어 있는 다른 반경 표기(참고) ──');
check('알림 모음: 반경 이름 표기', read('src/components/AlertInbox.js').indexOf("'반경 ' + distanceText") > 0);
check('지도 토스트: 반경 이름 표기', read('src/components/GeofenceToast.js').indexOf("'반경 ' + radiusLabel(radiusMeters)") > 0);
check('도구 메뉴: 반경 이름 표기', read('src/components/MapToolsMenu.js').indexOf("'반경 ' + nearbyRadiusText") > 0);
check('내 정보: 알림 반경 설정 제목', read('src/screens/ProfileScreen.js').indexOf('알림 반경') > 0);

console.log('');
if (fails) {
  console.log('TESTS_FAILED ' + fails);
  process.exit(1);
}
console.log('ALL_TESTS_OK');
