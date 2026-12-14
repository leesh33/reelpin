/**
 * test/open-now-test.jsx — v2.47
 * ─────────────────────────────────────────────────────────────
 * 🟢 지도 상단 `지금 영업 중` 1초 필터 회귀 검사.
 *
 *   A. 규칙(utils/openNow.js) — 영업 중인 핀만 남기고, 영업시간이 확인되지 않은 핀은
 *      **절대 '영업 중' 으로 올리지 않습니다** (openingStatus 의 원칙 그대로).
 *   B. 확인할 핀 고르기 — 이미 확인된 핀·다른 조회 중인 핀·이번에 시도한 핀·방금 실패한 핀은 건너뜁니다.
 *   C. 확인 작업 실행 — 동시 조회는 항상 3곳 이하, 칩을 끄면 즉시 멈춤, 실패는 실패로 셉니다.
 *   D. 칩 문구 — 꺼짐 / 확인 중 / 결과 개수.
 *   E. 실화면 — MapScreen 이 필터 줄 **오른쪽 고정**에 칩을 그리는지(SSR) · 배선(소스).
 *
 * 렌더는 react-native-web(SSR)이고 네트워크는 타지 않습니다(fetch 는 가짜).
 */
import React from 'react';
import { renderToString } from 'react-dom/server';
import fs from 'node:fs';
import path from 'node:path';
import MapScreen from '../src/screens/MapScreen';
import FilterChips from '../src/components/FilterChips';
import OpenNowChip from '../src/components/OpenNowChip';
import {
  OPEN_NOW_CHECK_CONCURRENCY,
  OPEN_NOW_LABEL,
  OPEN_NOW_RETRY_MS,
  countOpenNow,
  isOpenNow,
  nextOpeningCandidate,
  openNowChipA11y,
  openNowChipText,
  openNowEmptyMessage,
  runOpeningChecks,
  splitOpenNow,
} from '../src/utils/openNow.js';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const noop = () => {};

let fails = 0;
const check = (label, cond, extra) => {
  if (cond) console.log('OK   ' + label);
  else {
    fails += 1;
    console.log('FAIL ' + label + (extra !== undefined ? '  -> ' + extra : ''));
  }
};

// ── 픽스처 — api/naver-place · api/kakao-place 가 주는 hours 모양 그대로 ──────
const ALWAYS_OPEN = {
  source: 'naver',
  days: [{ day: '매일', start: '00:00', end: '24:00', closed: false, breaks: [] }],
  closedDays: [],
  closedDates: [],
  hasHours: true,
};
const ALL_DAYS_CLOSED = {
  source: 'naver',
  days: [{ day: '매일', start: '11:30', end: '21:30', closed: false, breaks: [] }],
  closedDays: ['일', '월', '화', '수', '목', '금', '토'],
  closedDates: [],
  hasHours: true,
};

const pin = (id, hours, extra) =>
  Object.assign(
    {
      id,
      name: '가게 ' + id,
      category: '맛집',
      lat: 37.5,
      lng: 126.9,
      visited: false,
      hours: hours || null,
      hoursCheckedAt: new Date().toISOString(),
      hoursName: '가게 ' + id,
      placeUrl: 'https://place.map.kakao.com/' + (1000000 + Number(String(id).replace(/\D/g, '') || 1)),
    },
    extra || {}
  );

const OPEN_A = pin('a1', ALWAYS_OPEN);
const CLOSED_B = pin('a2', ALL_DAYS_CLOSED);
const UNKNOWN_C = pin('a3', null);
const NO_TARGET_D = {
  id: 'a4',
  name: '링크 없는 핀',
  category: '맛집',
  hours: null,
  hoursCheckedAt: '',
  readOnly: false,
};

async function main() {
  // ── A. 규칙 ────────────────────────────────────────────────
  check('A1 영업 중(매일 00:00~24:00) → open', isOpenNow(OPEN_A) === true);
  check('A2 정기휴무(모든 요일) → 영업 중 아님', isOpenNow(CLOSED_B) === false);
  check('A3 영업시간 미확인 → 영업 중 아님 (추측 금지)', isOpenNow(UNKNOWN_C) === false);
  check('A4 hours 가 아예 없어도 예외 없이 미확인', isOpenNow({ id: 'x' }) === false);

  const split = splitOpenNow([OPEN_A, CLOSED_B, UNKNOWN_C, null]);
  check(
    'A5 영업 중 1곳 · 그 밖 1곳 · 미확인 1곳',
    split.open.length === 1 && split.closed.length === 1 && split.unknown.length === 1,
    JSON.stringify({ open: split.open.length, closed: split.closed.length, unknown: split.unknown.length })
  );
  check('A6 빈 목록·null 에도 안전', splitOpenNow(null).total === 0 && countOpenNow(undefined).open === 0);
  check(
    'A7 개수 — 미확인은 open 에 들어가지 않음',
    countOpenNow([OPEN_A, UNKNOWN_C]).open === 1 && countOpenNow([OPEN_A, UNKNOWN_C]).unknown === 1
  );
  check('A8 순서 유지 (지도 핀 순서 그대로)', splitOpenNow([OPEN_A, CLOSED_B]).open[0].id === 'a1');

  // ── B. 다음에 확인할 핀 고르기 ───────────────────────────────
  const fetchable = (p) => Boolean(p && p.placeUrl) && !(p && p.hours); // needsPlaceInfo 대신 쓰는 가짜 판정
  const baseOptions = { needsFetch: fetchable, isBusy: () => false, tried: new Set(), failedAt: {} };
  check(
    'B1 링크 없는 핀은 건너뛰고 확인 가능한 핀을 고름',
    (nextOpeningCandidate([NO_TARGET_D, UNKNOWN_C], baseOptions) || {}).id === 'a3'
  );
  check(
    'B2 이번에 이미 시도한 핀은 다시 고르지 않음',
    nextOpeningCandidate([UNKNOWN_C], Object.assign({}, baseOptions, { tried: new Set(['a3']) })) === null
  );
  check(
    'B3 다른 조회가 진행 중인 핀은 건너뜀',
    nextOpeningCandidate([UNKNOWN_C], Object.assign({}, baseOptions, { isBusy: (id) => id === 'a3' })) === null
  );
  check(
    'B4 방금 실패한 핀은 10분 동안 건너뜀',
    nextOpeningCandidate([UNKNOWN_C], Object.assign({}, baseOptions, { failedAt: { a3: Date.now() - 1000 } })) === null
  );
  check(
    'B5 10분이 지난 실패는 다시 시도',
    (
      nextOpeningCandidate(
        [UNKNOWN_C],
        Object.assign({}, baseOptions, { failedAt: { a3: Date.now() - OPEN_NOW_RETRY_MS - 1000 } })
      ) || {}
    ).id === 'a3'
  );
  check(
    'B6 읽기 전용(공유받은 지도) 핀은 건드리지 않음',
    nextOpeningCandidate([Object.assign({}, UNKNOWN_C, { id: 'r1', readOnly: true })], baseOptions) === null
  );
  check('B7 확인할 핀이 없으면 null', nextOpeningCandidate([], baseOptions) === null && nextOpeningCandidate([OPEN_A], baseOptions) === null);

  // ── C. 확인 작업 실행 (동시성·취소) ───────────────────────────
  const many = Array.from({ length: 8 }, (_, i) => pin('m' + i, null));
  {
    let inFlight = 0;
    let peak = 0;
    const order = [];
    const queue = many.slice();
    const result = await runOpeningChecks({
      concurrency: OPEN_NOW_CHECK_CONCURRENCY,
      takeNext: () => queue.shift() || null,
      check: async (p) => {
        inFlight += 1;
        peak = Math.max(peak, inFlight);
        order.push(p.id);
        await new Promise((r) => setTimeout(r, 5));
        inFlight -= 1;
        return { ok: true, place: { hours: ALWAYS_OPEN, name: p.name } };
      },
    });
    check('C1 동시 조회는 3곳 이하', peak <= OPEN_NOW_CHECK_CONCURRENCY, 'peak=' + peak);
    check('C2 필요한 핀 8곳을 모두 확인', result.checked === 8 && result.failed === 0, JSON.stringify(result));
    check('C3 순서대로 훑음(앞에서부터)', order[0] === 'm0' && order[order.length - 1] === 'm7', order.join(','));
  }
  {
    const queue = many.slice();
    const seen = [];
    const result = await runOpeningChecks({
      concurrency: 3,
      takeNext: () => queue.shift() || null,
      check: async (p) => {
        seen.push(p.id);
        await new Promise((r) => setTimeout(r, 5));
        return { ok: true, place: {} };
      },
      // 첫 3곳을 시작한 뒤 바로 취소 — 남은 핀은 시작하지 않아야 합니다.
      isCancelled: () => seen.length >= 3,
    });
    check(
      'C4 칩을 끄면 남은 핀은 시작하지 않음',
      seen.length === 3 && result.cancelled === true,
      'seen=' + seen.length + ' ' + JSON.stringify(result)
    );
    check('C5 취소된 답은 성공으로 세지 않음', result.checked === 0 && result.failed === 0, JSON.stringify(result));
  }
  {
    const queue = [pin('f1', null), pin('f2', null)];
    const failed = [];
    const result = await runOpeningChecks({
      concurrency: 2,
      takeNext: () => queue.shift() || null,
      check: async (p) => {
        if (p.id === 'f1') throw new Error('network');
        return null;
      },
      onFailed: (p) => failed.push(p.id),
    });
    check('C6 예외·빈 응답은 실패로 세고 계속 진행', result.failed === 2 && failed.length === 2, JSON.stringify(result));
  }

  // ── D. 칩 문구 ─────────────────────────────────────────────
  check('D1 꺼짐 — `지금 영업 중`', openNowChipText({ openOnly: false }) === OPEN_NOW_LABEL);
  check('D2 켜짐·확인 중 — `확인 중…`', openNowChipText({ openOnly: true, checking: true, openCount: 0 }) === '확인 중…');
  check('D3 켜짐·0곳', openNowChipText({ openOnly: true, checking: false, openCount: 0 }) === '영업 중 0곳');
  check('D4 켜짐·3곳', openNowChipText({ openOnly: true, checking: false, openCount: 3 }) === '영업 중 3곳');
  check('D5 접근성 이름 — 끄기 안내', openNowChipA11y({ openOnly: true }).indexOf('끄기') >= 0);
  check('D6 빈 상태 문구 — 확인 중이면 기다리라고', openNowEmptyMessage({ checking: true }).indexOf('확인하고') >= 0);
  check('D7 빈 상태 문구 — 확인한 곳 수를 밝힘', openNowEmptyMessage({ checking: false, total: 4 }).indexOf('4곳') >= 0);
  // 확인된 곳이 0곳일 때 '문을 닫았다' 고 단정하지 않음 (모르는 것과 다른 말)
  check(
    'D8 빈 상태 문구 — 아는 곳이 0곳이면 모른다고 말함',
    openNowEmptyMessage({ checking: false, total: 0 }).indexOf('문 연 곳이 없어요') < 0 &&
      openNowEmptyMessage({ checking: false, total: 0 }).indexOf('아직 없어요') >= 0,
    openNowEmptyMessage({ checking: false, total: 0 })
  );

  // ── E. 실화면(SSR) + 배선 ───────────────────────────────────
  const FIXTURE_PINS = [
    { id: 'p1', name: '영업중 맛집', category: '맛집', area: '영등포', lat: 37.517, lng: 126.9, visited: false, hours: ALWAYS_OPEN, hoursCheckedAt: new Date().toISOString() },
    { id: 'p2', name: '오늘 휴무 카페', category: '카페', area: '영등포', lat: 37.518, lng: 126.901, visited: true, hours: ALL_DAYS_CLOSED, hoursCheckedAt: new Date().toISOString() },
    { id: 'p3', name: '미확인 가게', category: '맛집', area: '영등포', lat: 37.519, lng: 126.902, visited: false, hours: null, hoursCheckedAt: '' },
  ];

  const mapProps = {
    pins: FIXTURE_PINS,
    selectedPinId: null,
    onSelectPin: noop,
    radiusMeters: 300,
    onGoPaste: noop,
    onDeletePin: noop,
    onToast: noop,
  };
  const html = renderToString(<MapScreen {...mapProps} />);
  check('E1 지도에 `지금 영업 중` 칩이 그려짐', html.indexOf('data-testid="map-open-now"') >= 0);
  check('E2 칩 문구 — 꺼진 상태', html.indexOf(OPEN_NOW_LABEL) >= 0);
  check(
    'E3 칩은 분류 칩 **뒤(오른쪽)** 에 있음',
    html.indexOf('data-testid="map-open-now"') > html.indexOf('data-testid="filter-chip-전체"')
  );
  check(
    'E4 칩은 가로 스크롤 밖 — FilterChips 가 trailing 을 ScrollView 바깥에 그림',
    /<\/ScrollView>[\s\S]{0,900}\{trailing\}/.test(read('src/components/FilterChips.js'))
  );
  check(
    'E5 칩 배선 — FilterChips 의 trailing 으로 OpenNowChip 을 넘김',
    /trailing=\{[\s\S]{0,260}<OpenNowChip/.test(read('src/screens/MapScreen.js'))
  );
  const alone = renderToString(<OpenNowChip openOnly checking openCount={0} onPress={noop} />);
  check('E6 켜짐·확인 중이면 `확인 중…` 이 그려짐', alone.indexOf('확인 중…') >= 0);
  const chipsOnly = renderToString(
    <FilterChips value="전체" onChange={noop} trailing={<span>TRAILING-X</span>} />
  );
  check('E7 FilterChips — trailing 을 넘기면 그대로 그려짐', chipsOnly.indexOf('TRAILING-X') >= 0);
  const chipsNoTrailing = renderToString(<FilterChips value="전체" onChange={noop} />);
  check(
    'E8 FilterChips — trailing 없으면 예전 그대로',
    chipsNoTrailing.indexOf('filter-chip-전체') >= 0 && chipsNoTrailing.indexOf('TRAILING-X') < 0
  );
  const emptyMap = renderToString(<MapScreen {...mapProps} pins={[]} />);
  check('E9 핀이 없으면 칩을 감춤(빈 지도 소음 없음)', emptyMap.indexOf('data-testid="map-open-now"') < 0);

  const mapSource = read('src/screens/MapScreen.js');
  check(
    'E10 지도 핀·목록은 visiblePins(영업 중 필터 반영) 를 씀',
    mapSource.indexOf('pins={mapPins}') >= 0 &&
      mapSource.indexOf('pins={visiblePins}') >= 0 &&
      mapSource.indexOf('pins={filtered}') < 0
  );
  check(
    'E11 영업 중 필터는 다른 필터와 AND — filtered 다음 단계',
    /const visiblePins = openNowSplit \? openNowSplit\.open : filtered;/.test(mapSource)
  );
  check('E12 1분마다 다시 판정(켜 둔 동안)', /setInterval\(\(\) => setOpenTick\(\(n\) => n \+ 1\), 60000\)/.test(mapSource));
  check('E13 끄면 즉시 전체로 — 켜짐 상태를 되돌리는 토글', /setOpenOnly\(\(current\) => !current\)/.test(mapSource));
  check(
    'E14 확인은 기존 서버 조회 경로(placeInfo)를 그대로 씀',
    mapSource.indexOf("from '../services/placeInfo'") >= 0 && mapSource.indexOf('fetchPlaceInfo(pin)') >= 0
  );
  check(
    'E15 동시 조회 수는 상수 하나(3)',
    OPEN_NOW_CHECK_CONCURRENCY === 3 && mapSource.indexOf('concurrency: OPEN_NOW_CHECK_CONCURRENCY') >= 0
  );

  if (fails) {
    console.log('\nOPEN_NOW_TEST_FAILED=' + fails);
    process.exit(1);
  }
  console.log('\nOPEN_NOW_TEST_OK');
}

main().catch((e) => {
  console.log('FAIL 실행 오류 -> ' + String(e));
  process.exit(1);
});
