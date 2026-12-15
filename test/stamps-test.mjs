/**
 * test/stamps-test.mjs — v2.51.0
 * ─────────────────────────────────────────────────────────────
 * 🏅 릴스핀 6번(앞부분) — 동네 정복 스탬프(웹·네이티브 공통).
 *
 *   A. 동네 고르기 — `area`(동) → 주소의 동 → 구 → 미확인 (지어내지 않음) · 예시 핀 제외
 *   B. 스탬프북    — 동네별 저장/방문 수 · 달성률 · 뱃지 단계(첫 발 · 단골 동네 · 정복)
 *   C. 정렬·요약   — 정복한 동네 먼저, 많이 간 동네 순 · 한 줄 요약
 *   D. 화면        — 컬렉션 탭 카드가 스탬프를 그리는가 · 펼치기 배선
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  REGULAR_VISITS,
  STAMP_TIERS,
  buildStampBook,
  neighborhoodOf,
  stampSummaryLine,
  stampTierOf,
} from '../src/utils/stamps';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

let fails = 0;
const check = (label, cond, extra) => {
  if (cond) console.log('OK   ' + label);
  else {
    fails += 1;
    console.log('FAIL ' + label + (extra !== undefined ? '  -> ' + extra : ''));
  }
};

const pin = (id, name, area, address, visited, extra = {}) => ({
  id,
  name,
  area,
  address,
  category: '맛집',
  lat: 37.5,
  lng: 127,
  visited: Boolean(visited),
  ...extra,
});

// ── A. 동네 고르기 ───────────────────────────────────────
check('A1 area 가 동이면 그대로', neighborhoodOf(pin('p1', '베통', '성수동', '서울 성동구 연무장길 18')).label === '성수동');
const addrOnly = neighborhoodOf(pin('p3', '어딘가', '', '서울 영등포구 영중로 15'));
check('A2 area 가 없고 도로명주소만 있으면 구로 묶는다', addrOnly.label === '영등포구', addrOnly.label);
const addrDong = neighborhoodOf(pin('p2', '연남집', '', '서울 마포구 연남동 123-4'));
check('A3 주소에 동이 있으면 동을 쓴다', addrDong.label === '연남동', addrDong.label);
const longArea = neighborhoodOf(pin('p4', '베통', '서울 성동구 성수동', ''));
check('A4 긴 지역명은 마지막 동만', longArea.label === '성수동', longArea.label);
const nothing = neighborhoodOf(pin('p5', '이름만', '', ''));
check('A5 아무 것도 못 읽으면 미확인 (지어내지 않음)', nothing.label === '동네 미확인', nothing.label);
check('A6 같은 동네는 같은 key (시·구까지 비교)', neighborhoodOf(pin('p6', 'a', '성수동', '서울 성동구 연무장길 18')).key === neighborhoodOf(pin('p7', 'b', '성수동', '서울 성동구 성수이로 7')).key);
check('A7 다른 구의 같은 이름은 다른 key', neighborhoodOf(pin('p8', 'a', '신사동', '서울 강남구 압구정로 1')).key !== neighborhoodOf(pin('p9', 'b', '신사동', '서울 관악구 신사로 1')).key);

// ── B. 스탬프북 ─────────────────────────────────────────
const pins = [
  pin('a1', '베통 성수', '성수동', '서울 성동구 연무장길 18', true),
  pin('a2', '소금빵집', '성수동', '서울 성동구 성수이로 7', true),
  pin('a3', '커피한약방', '성수동', '서울 성동구 아차산로 1', false),
  pin('b1', '연남집', '연남동', '서울 마포구 성미산로 1', false),
  pin('b2', '동진시장', '연남동', '서울 마포구 동진길 2', false),
  pin('c1', '영등포 노가리', '영등포동', '서울 영등포구 영중로 15', true),
  // 예시 핀은 세지 않습니다
  { id: 'seed-1', name: '예시 카페', area: '성수동', address: '서울 성동구 어딘가', lat: 37.5, lng: 127, visited: true, isSeed: true },
];
const book = buildStampBook(pins);
check('B1 예시 핀은 빠진다', book.total === 6, book.total);
check('B2 동네 수', book.areaCount === 3, book.areaCount);
check('B3 방문 수', book.visited === 3, book.visited);
check('B4 달성률 50%', book.rate === 50, book.rate);
check('B5 정복한 동네 수', book.conqueredCount === 0, book.conqueredCount);
check('B6 가본 동네 수', book.visitedAreaCount === 2, book.visitedAreaCount);

const seongsu = book.areas.find((area) => area.label === '성수동');
check('B7 성수동 3곳 중 2곳', seongsu.total === 3 && seongsu.visited === 2, seongsu && JSON.stringify({ t: seongsu.total, v: seongsu.visited }));
check('B8 달성률 67%', seongsu.rate === 67, seongsu.rate);
check('B9 2곳이면 첫 발 단계', seongsu.tier === STAMP_TIERS.step.key, seongsu.tier);
const yeonnam = book.areas.find((area) => area.label === '연남동');
check('B10 한 곳도 안 갔으면 잠김', yeonnam.tier === STAMP_TIERS.locked.key && yeonnam.rate === 0, yeonnam.tier);

// 단골 동네 · 정복 경계
check('B11 3곳 이상 가면 단골 동네', stampTierOf({ total: 5, visited: REGULAR_VISITS }).key === STAMP_TIERS.regular.key);
check('B12 2곳 이상 저장한 동네를 전부 가면 정복', stampTierOf({ total: 2, visited: 2 }).key === STAMP_TIERS.conquered.key);
check('B12b 한 곳만 저장한 동네는 정복이 아니다', stampTierOf({ total: 1, visited: 1 }).key === STAMP_TIERS.step.key);
check('B13 한 곳도 안 갔으면 잠김', stampTierOf({ total: 2, visited: 0 }).key === STAMP_TIERS.locked.key);
check('B14 핀이 없으면 잠김', stampTierOf(null).key === STAMP_TIERS.locked.key);

const conqueredBook = buildStampBook([
  pin('x1', '한 곳', '을지로동', '서울 중구 을지로 1', true),
  pin('x2', '두 곳', '성수동', '서울 성동구 연무장길 18', false),
]);
check('B15 정복한 동네가 맨 앞', conqueredBook.areas[0].label === '을지로동', conqueredBook.areas.map((a) => a.label).join(','));
check('B16 정복 카운트 (한 곳짜리 동네는 제외)', conqueredBook.conqueredCount === 0, conqueredBook.conqueredCount);
const twoPinsBook = buildStampBook([
  pin('y1', '한 곳', '을지로동', '서울 중구 을지로 1', true),
  pin('y2', '두 곳', '을지로동', '서울 중구 을지로 2', true),
]);
check('B16b 2곳 다 가면 정복', twoPinsBook.conqueredCount === 1 && twoPinsBook.areas[0].tier === STAMP_TIERS.conquered.key);
check('B17 핀마다 방문 여부도 남는다', conqueredBook.areas[0].pins[0].visited === true);

// ── C. 요약 ─────────────────────────────────────────────
const line = stampSummaryLine(book);
check('C1 요약에 동네·곳 수가 들어간다', line.indexOf('동네') > 0 && line.indexOf('6곳 중 3곳') > 0, line);
check('C2 핀이 없을 때 안내', stampSummaryLine(buildStampBook([])).indexOf('저장한 곳이 생기면') === 0);
check('C3 하이라이트는 가본 동네만', book.highlights.every((area) => area.visited > 0));

// ── D. 화면 배선 ────────────────────────────────────────
const collections = read('src/screens/CollectionsScreen.js');
const card = read('src/components/StampCard.js');
check('D1 컬렉션 탭에 스탬프 카드가 붙어 있다', collections.indexOf("import StampCard from '../components/StampCard'") > 0 && collections.indexOf('<StampCard pins={pins} />') > 0);
check('D2 카드는 동네 이름·달성률·방문 수를 그린다', card.indexOf('동네 정복 스탬프') > 0 && card.indexOf('area.visited') > 0 && card.indexOf('book.rate') > 0);
check('D3 [전체 보기] 로 접고 펼친다', card.indexOf('stamp-expand') > 0 && card.indexOf('COLLAPSED_COUNT') > 0);
check('D4 핀이 없으면 한 줄 안내', card.indexOf('stamp-card-empty') > 0);

if (fails) {
  console.log('\nSTAMPS_TEST_FAILED (' + fails + ')');
  process.exit(1);
}
console.log('\nSTAMPS_TESTS_OK');
