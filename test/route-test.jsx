/**
 * test/route-test.jsx — v2.48
 * ─────────────────────────────────────────────────────────────
 * 🧭 동선 짜기(저장한 핀 2~5곳으로 '데이트·여행 동선 코스') 회귀 검사.
 *
 *   A. 거리 — Haversine 이 알려진 두 지점 사이를 맞게 잰다 (직선거리 어림값).
 *   B. 최적 순서 — 5곳 이하는 순열 전수 비교로 **정확한 최단**을 찾는다
 *      (2곳·3곳·4곳·5곳 · 내 위치 출발 · 첫 장소 고정 · 같은 입력이면 같은 결과)
 *   C. 담기/빼기 — 2~5곳 제한 · 다시 누르면 빼기 · 6번째는 담기지 않음
 *   D. 순서 바꾸기 — 위/아래 이동 · 끝에서는 그대로
 *   E. 구간·합계 — 1.2km → 도보 약 18분 / 차량 약 5분 · 구간 합 = 총합
 *   F. 문구 — 거리·시간 표기 · 복사 문구(`1. A` … `총 …`) · 빈 상태 안내
 *   G. 지도·화면 배선 — 번호 배지/선/여백 · MapScreen 이 동선 모드를 실제로 그리는지 (SSR + 소스)
 *   H. 네이티브 지도 페이지(mapEmbedHtml) — 번호 배지·코스 선·동선 핀은 클러스터에서 제외
 *
 * 렌더는 react-native-web(SSR)이고 네트워크는 타지 않습니다.
 */
import React from 'react';
import { renderToString } from 'react-dom/server';
import fs from 'node:fs';
import path from 'node:path';
import MapScreen from '../src/screens/MapScreen';
import MapToolsMenu from '../src/components/MapToolsMenu';
import { RoutePanel, RoutePickerSheet, RouteTopBar, ROUTE_PANEL_MAX_HEIGHT } from '../src/components/RoutePlanner';
import {
  ROUTE_FIT_PADDING,
  ROUTE_MAX,
  ROUTE_MIN,
  buildRouteLegs,
  estimateDriveMinutes,
  estimateWalkMinutes,
  formatRouteDistance,
  formatRouteMinutes,
  haversineMeters,
  legDetail,
  legSummary,
  moveRouteStop,
  optimizeRoute,
  resolveRouteStops,
  routeCopyText,
  routeDistanceMeters,
  routeEmptyText,
  routeProgressLabel,
  routeTotalText,
  routeTotals,
  toggleRouteSelection,
} from '../src/utils/route';
import {
  normalizeFitPadding,
  orderedRoutePins,
  projectPinPoints,
  routePinAnchor,
  routePinHtml,
  routeSignatureOf,
} from '../src/components/RealMapView.web';
import { buildMapEmbedHtml } from '../src/components/mapEmbedHtml';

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

// 서울 시청 · 강남역 (약 8.7km)
const CITY_HALL = { lat: 37.5665, lng: 126.978 };
const GANGNAM = { lat: 37.4979, lng: 127.0276 };

// 한 줄로 늘어선 3곳 (위도만 0.01°씩 → 약 1.11km 간격)
const L1 = { id: 'a', name: '성수 베이커리', lat: 37.5, lng: 127.0 };
const L2 = { id: 'b', name: '카페 온도', lat: 37.51, lng: 127.0 };
const L3 = { id: 'c', name: '저녁집', lat: 37.52, lng: 127.0 };

// 정사각형 4곳 (남서 · 남동 · 북동 · 북서)
const S1 = { id: 's1', name: '남서', lat: 37.5, lng: 127.0 };
const S2 = { id: 's2', name: '남동', lat: 37.5, lng: 127.01 };
const S3 = { id: 's3', name: '북동', lat: 37.51, lng: 127.01 };
const S4 = { id: 's4', name: '북서', lat: 37.51, lng: 127.0 };

const pinFixture = (id, lat, lng, extra) =>
  Object.assign(
    {
      id,
      name: '가게 ' + id,
      category: '맛집',
      area: '성수동',
      lat,
      lng,
      visited: false,
    },
    extra || {}
  );

const stopsOf = (pins) =>
  pins.map((pin) => ({ pin, coords: { lat: Number(pin.lat), lng: Number(pin.lng) } }));

async function main() {
  // ── A. 거리 ────────────────────────────────────────────────
  const cityToGangnam = haversineMeters(CITY_HALL, GANGNAM);
  check(
    'A1 서울시청→강남역 ≈ 8.7km (직선거리)',
    cityToGangnam > 8300 && cityToGangnam < 9200,
    cityToGangnam
  );
  const oneStep = haversineMeters(L1, L2);
  check('A2 위도 0.01° ≈ 1.11km', oneStep > 1100 && oneStep < 1125, oneStep);
  check('A3 같은 자리면 0m', haversineMeters(L1, { lat: 37.5, lng: 127.0 }) === 0);
  check('A4 좌표가 없으면 0m (예외 없음)', haversineMeters(null, L1) === 0 && haversineMeters(L1, {}) === 0);
  check('A5 대칭 — A→B 와 B→A 가 같다', haversineMeters(L1, L3) === haversineMeters(L3, L1));
  check(
    'A6 순서대로의 총 거리 = 구간 합',
    routeDistanceMeters([L1, L2, L3]) === oneStep * 2,
    routeDistanceMeters([L1, L2, L3])
  );
  check(
    'A7 출발점(from)이 있으면 그 구간도 더한다',
    routeDistanceMeters([L1, L2], L3) === haversineMeters(L3, L1) + haversineMeters(L1, L2)
  );

  // ── B. 최적 순서 ─────────────────────────────────────────────
  const two = optimizeRoute([L1, L2]);
  check('B1 2곳 — 두 곳을 다 담고 거리는 한 구간', two.ids.length === 2 && two.meters === oneStep);

  // 일부러 뒤섞어 넣어도 '한 줄' 순서로 정리되어야 합니다.
  const three = optimizeRoute([L3, L1, L2]);
  check(
    'B2 3곳(뒤섞임) — 한 줄 순서 a>b>c',
    three.ids.join('|') === 'a|b|c',
    three.ids.join('|')
  );
  check('B3 3곳 총거리 = 2구간(2.22km)', Math.abs(three.meters - oneStep * 2) <= 2, three.meters);
  check(
    'B4 같은 입력이면 언제나 같은 순서 (동점은 id 순)',
    optimizeRoute([L3, L1, L2]).ids.join('|') === three.ids.join('|')
  );

  const square = optimizeRoute([S2, S4, S1, S3]);
  const squareMeters = square.meters;
  check(
    'B5 정사각형 4곳 — 한 번에 다 담고 순서는 겹치지 않는다',
    square.ids.length === 4 && new Set(square.ids).size === 4,
    square.ids.join('|')
  );
  check(
    'B6 정사각형 최단 = 세 변(2.88km) — 대각선을 두 번 지나지 않는다',
    squareMeters > 2850 && squareMeters < 2920,
    squareMeters
  );

  // 5곳: 가운데 한 곳을 끼워 넣은 일직선 — 최단은 여전히 양 끝에서 끝으로
  const five = optimizeRoute([
    { id: 'f3', lat: 37.52, lng: 127.0 },
    { id: 'f1', lat: 37.5, lng: 127.0 },
    { id: 'f5', lat: 37.54, lng: 127.0 },
    { id: 'f2', lat: 37.51, lng: 127.0 },
    { id: 'f4', lat: 37.53, lng: 127.0 },
  ]);
  check(
    'B7 5곳 — 일직선은 f1>f2>f3>f4>f5',
    five.ids.join('|') === 'f1|f2|f3|f4|f5',
    five.ids.join('|')
  );
  const started = Date.now();
  optimizeRoute(
    [1, 2, 3, 4, 5].map((n) => ({ id: 'p' + n, lat: 37.5 + n * 0.003, lng: 127 + n * 0.004 }))
  );
  check('B8 5곳 120가지 전수 비교가 순식간(200ms 이내)', Date.now() - started < 200, Date.now() - started);

  // 내 위치에서 출발 — 출발점에 가까운 끝에서 시작하는 게 짧습니다.
  const fromSouth = optimizeRoute([L1, L2, L3], { from: { lat: 37.49, lng: 127.0 } });
  check('B9 내 위치(남쪽)에서 출발하면 남쪽 끝부터', fromSouth.ids.join('|') === 'a|b|c', fromSouth.ids.join('|'));
  const fromNorth = optimizeRoute([L1, L2, L3], { from: { lat: 37.53, lng: 127.0 } });
  check('B10 내 위치(북쪽)에서 출발하면 북쪽 끝부터', fromNorth.ids.join('|') === 'c|b|a', fromNorth.ids.join('|'));
  check(
    'B11 출발 구간까지 포함한 거리',
    fromSouth.meters === haversineMeters({ lat: 37.49, lng: 127.0 }, L1) + oneStep * 2,
    fromSouth.meters
  );

  const fixed = optimizeRoute([L1, L2, L3], { startId: 'c', from: { lat: 37.49, lng: 127.0 } });
  check('B12 첫 장소를 고정하면 그곳부터', fixed.ids[0] === 'c', fixed.ids.join('|'));

  check(
    'B13 좌표 없는 곳·id 없는 값은 조용히 빠진다',
    optimizeRoute([L1, { id: 'x', lat: NaN, lng: 127 }, { lat: 37.5, lng: 127 }]).ids.join('|') === 'a'
  );
  check('B14 1곳·0곳에도 예외 없음', optimizeRoute([L1]).ids.length === 1 && optimizeRoute([]).meters === 0);

  // ── C. 담기/빼기 ─────────────────────────────────────────────
  let sel = { ids: [], action: 'x' };
  sel = toggleRouteSelection([], 'a');
  check('C1 빈 코스에 담기', sel.action === 'added' && sel.ids.join('|') === 'a');
  sel = toggleRouteSelection(sel.ids, 'b');
  check('C2 두 번째 담기 — 담은 순서 유지', sel.ids.join('|') === 'a|b');
  sel = toggleRouteSelection(sel.ids, 'a');
  check('C3 이미 담은 곳을 다시 누르면 빠진다', sel.action === 'removed' && sel.ids.join('|') === 'b');
  const full = toggleRouteSelection(['1', '2', '3', '4', '5'], '6');
  check(
    'C4 5곳이면 6번째는 담기지 않고 full 로 알린다',
    full.action === 'full' && full.ids.length === ROUTE_MAX
  );
  check('C5 숫자 id 도 문자열로 맞춘다', toggleRouteSelection([1], 1).action === 'removed');
  check('C6 제한값은 2~5곳', ROUTE_MIN === 2 && ROUTE_MAX === 5);
  check('C7 빈 id 는 무시', toggleRouteSelection(['a'], '').action === 'invalid');

  // ── D. 순서 바꾸기 ───────────────────────────────────────────
  const ids = ['a', 'b', 'c'];
  check('D1 아래로 — a 가 두 번째로', moveRouteStop(ids, 0, 1).join('|') === 'b|a|c');
  check('D2 위로 — c 가 두 번째로', moveRouteStop(ids, 2, -1).join('|') === 'a|c|b');
  check('D3 맨 위에서 위로 → 그대로', moveRouteStop(ids, 0, -1).join('|') === 'a|b|c');
  check('D4 맨 아래에서 아래로 → 그대로', moveRouteStop(ids, 2, 1).join('|') === 'a|b|c');
  check('D5 원본 배열을 바꾸지 않는다', ids.join('|') === 'a|b|c');

  // ── E. 구간·합계 ─────────────────────────────────────────────
  check('E1 1.2km → 도보 약 18분', estimateWalkMinutes(1200) === 18, estimateWalkMinutes(1200));
  check('E2 1.2km → 차량 약 5분', estimateDriveMinutes(1200) === 5, estimateDriveMinutes(1200));
  check('E3 0m → 0분', estimateWalkMinutes(0) === 0 && estimateDriveMinutes(0) === 0);
  check('E4 아주 짧아도 1분', estimateWalkMinutes(5) === 1);

  const stops3 = stopsOf([pinFixture('a', 37.5, 127.0), pinFixture('b', 37.51, 127.0), pinFixture('c', 37.52, 127.0)]);
  const legs3 = buildRouteLegs(stops3);
  check('E5 구간 2개 · 도착 순번 1,2', legs3.length === 2 && legs3[1].toIndex === 2);
  check('E6 내 위치가 없으면 출발 구간 없음', legs3.every((leg) => !leg.fromMyLocation));
  const legsFrom = buildRouteLegs(stops3, { from: { lat: 37.49, lng: 127.0 } });
  check(
    'E7 내 위치가 있으면 출발 구간이 앞에 붙는다',
    legsFrom.length === 3 && legsFrom[0].fromMyLocation && legsFrom[0].toIndex === 0
  );
  check(
    'E8 구간 거리 = Haversine',
    legs3[0].meters === haversineMeters(stops3[0].coords, stops3[1].coords)
  );
  const totals3 = routeTotals(legs3);
  check(
    'E9 합계 = 구간 합 (거리·도보·차량)',
    totals3.meters === legs3[0].meters + legs3[1].meters &&
      totals3.walkMin === legs3[0].walkMin + legs3[1].walkMin &&
      totals3.driveMin === legs3[0].driveMin + legs3[1].driveMin
  );
  check('E10 구간 한 줄 1.1km · 도보 약 17분', legSummary(legs3[0]) === '1.1km · 도보 약 17분', legSummary(legs3[0]));
  check(
    'E11 구간 자세히 — 차량까지',
    legDetail(legs3[0]) === '1.1km · 도보 약 17분 / 차량 약 4분',
    legDetail(legs3[0])
  );
  check('E12 빈 구간에도 안전', routeTotals([]).meters === 0 && legSummary(null) === '');

  // ── F. 문구 ─────────────────────────────────────────────────
  check('F1 850m', formatRouteDistance(850) === '850m', formatRouteDistance(850));
  check('F2 1.2km (소수 한 자리)', formatRouteDistance(1234) === '1.2km', formatRouteDistance(1234));
  check('F3 1000m → 1km (.0 제거)', formatRouteDistance(1000) === '1km', formatRouteDistance(1000));
  check('F4 12km (10km 이상은 정수)', formatRouteDistance(12400) === '12km', formatRouteDistance(12400));
  check('F5 45분', formatRouteMinutes(45) === '45분');
  check('F6 65분 → 1시간 5분', formatRouteMinutes(65) === '1시간 5분', formatRouteMinutes(65));
  check('F7 120분 → 2시간', formatRouteMinutes(120) === '2시간');
  check('F8 진행 문구 3 / 5곳', routeProgressLabel(3) === '3 / 5곳', routeProgressLabel(3));
  check('F9 안내 0곳 → 탭해서 담기', routeEmptyText(0).indexOf('지도에서 장소를 탭') === 0);
  check('F10 안내 1곳 → 하나 더', routeEmptyText(1).indexOf('1곳 더') === 0);

  const copyText = routeCopyText(stops3, legs3, totals3);
  const copyLines = copyText.split('\n');
  check('F11 복사 첫 줄 — 코스 · 3곳', copyLines[0] === '릴스핀 동선 코스 · 3곳', copyLines[0]);
  check('F12 복사 둘째 줄 — `1. 이름`', copyLines[1] === '1. 가게 a', copyLines[1]);
  check(
    'F13 복사 셋째 줄 — `2. 이름 — 1.1km · 도보 약 17분`',
    copyLines[2] === '2. 가게 b — 1.1km · 도보 약 17분',
    copyLines[2]
  );
  check('F14 복사 마지막 줄 — 총 거리·시간', copyLines[copyLines.length - 1].indexOf('총 ') === 0, copyLines[copyLines.length - 1]);
  check(
    'F15 총합 문구에 도보·차량이 함께',
    routeTotalText(totals3).indexOf('도보 약') > 0 && routeTotalText(totals3).indexOf('차량 약') > 0
  );

  // 담은 id → 실제 핀 (지워진 핀은 조용히 빠짐)
  const pinsForStops = [pinFixture('a', 37.5, 127.0), pinFixture('b', 37.51, 127.0)];
  check(
    'F16 담은 id 중 지워진 핀은 빠진다',
    resolveRouteStops(pinsForStops, ['a', 'gone', 'b']).length === 2
  );
  check('F17 좌표 없는 핀도 빠진다', resolveRouteStops([pinFixture('a', NaN, 127)], ['a']).length === 0);

  // ── G. 지도·화면 배선 ────────────────────────────────────────
  const routePin = { id: 'r1', name: '성수 온도', lat: 37.5, lng: 127.0, routeIndex: 2 };
  const html = routePinHtml(routePin);
  check('G1 번호 배지 — 숫자 2 가 그려진다', html.indexOf('>2</div>') > 0 && html.indexOf('border-radius:12px') > 0);
  check('G2 코스 색(#0D9488) + 이름표', html.indexOf('#0D9488') > 0 && html.indexOf('성수 온도') > 0);
  check('G3 anchor 는 배지 가운데(24/2)', routePinAnchor().y === 12);

  const routePinsForMap = [
    { id: 'a', lat: 37.5, lng: 127.0, routeIndex: 2 },
    { id: 'b', lat: 37.6, lng: 127.0, routeIndex: 1 },
    { id: 'c', lat: 37.7, lng: 127.0, dim: true },
  ];
  const ordered = orderedRoutePins(routePinsForMap);
  check('G4 지도 선은 번호 순서대로', ordered.map((p) => p.id).join('|') === 'b|a', ordered.map((p) => p.id).join('|'));
  check('G5 지도 지문(signature)도 번호 순서', routeSignatureOf(routePinsForMap) === 'b>a');
  check(
    'G6 동선에 담은 핀은 클러스터에서 빠진다(번호 배지가 사라지지 않게)',
    projectPinPoints(routePinsForMap, () => ({ x: 1, y: 1 }), null).length === 1
  );
  check(
    'G7 동선 여백은 아래(순서 패널)를 더 비운다',
    ROUTE_FIT_PADDING.bottom > ROUTE_FIT_PADDING.top && ROUTE_FIT_PADDING.bottom >= ROUTE_PANEL_MAX_HEIGHT - 40
  );
  check('G8 여백 정리 — 네 값이 숫자일 때만', normalizeFitPadding(ROUTE_FIT_PADDING).bottom === ROUTE_FIT_PADDING.bottom);
  check('G9 여백이 이상하면 null (기본값 사용)', normalizeFitPadding({ top: 'x' }) === null && normalizeFitPadding(null) === null);

  const menuHtml = renderToString(
    <MapToolsMenu open visitedCount={1} totalCount={6} summary="6 / 6 핀 표시 중" onPressRoute={noop} onToggleVisited={noop} onShare={noop} />
  );
  check('G10 지도 도구 메뉴에 `동선 짜기` 행', menuHtml.indexOf('동선 짜기') > 0 && menuHtml.indexOf('map-tools-route') > 0);
  const hiddenMenu = renderToString(<MapToolsMenu open hidden onPressRoute={noop} />);
  check('G11 동선 모드에서는 지도 도구 버튼을 그리지 않는다', hiddenMenu.length === 0, hiddenMenu.length);

  const topHtml = renderToString(<RouteTopBar count={2} onExit={noop} onClear={noop} />);
  check(
    'G12 상단 바 — 동선 짜기 · 2 / 5곳 · 그만두기',
    topHtml.indexOf('동선 짜기') > 0 && topHtml.indexOf('2 / 5곳') > 0 && topHtml.indexOf('그만두기') > 0
  );
  check('G13 상단 바에 검색창이 없다', topHtml.indexOf('map-search-input') < 0);

  const panelHtml = renderToString(
    <RoutePanel
      stops={stops3}
      legs={legs3}
      totals={totals3}
      optimized
      onMove={noop}
      onRemove={noop}
      onOptimize={noop}
      onCopy={noop}
      onOpenMap={noop}
    />
  );
  check(
    'G14 순서 패널 — 1·2·3 번호와 가게 이름',
    panelHtml.indexOf('route-row-a') > 0 &&
      panelHtml.indexOf('route-row-b') > 0 &&
      panelHtml.indexOf('route-row-c') > 0 &&
      panelHtml.indexOf('가게 b') > 0
  );
  check(
    'G15 순서 패널 — 구간 거리(1.1km · 도보 약 17분)가 줄마다',
    (panelHtml.match(/1\.1km · 도보 약 17분/g) || []).length >= 2,
    (panelHtml.match(/1\.1km · 도보 약 17분/g) || []).length
  );
  check('G16 순서 패널 — 코스 복사 · 최적 순서로 버튼', panelHtml.indexOf('route-copy') > 0 && panelHtml.indexOf('route-optimize') > 0);
  const panelWithPicker = renderToString(
    <RoutePanel stops={stops3} legs={legs3} totals={totals3} onMove={noop} onRemove={noop} onOptimize={noop} onCopy={noop} onOpenPicker={noop} />
  );
  check('G16b 순서 패널 — [담기] 로 이름 목록을 연다', panelWithPicker.indexOf('route-add') > 0 && panelWithPicker.indexOf('>담기<') > 0);
  check('G17 순서 패널 — 총 거리 요약', panelHtml.indexOf('총 ') > 0 && panelHtml.indexOf('차량 약') > 0);
  check('G18 순서 패널 — 줄마다 순서 바꾸기·빼기·지도 열기', panelHtml.indexOf('route-up-b') > 0 && panelHtml.indexOf('route-remove-b') > 0 && panelHtml.indexOf('route-map-b') > 0);
  const emptyPanel = renderToString(<RoutePanel stops={[]} legs={[]} totals={null} onMove={noop} onRemove={noop} onOptimize={noop} onCopy={noop} />);
  check('G19 담은 곳이 없으면 안내 문구', emptyPanel.indexOf('지도에서 장소를 탭하거나 [담기]') > 0);

  const pickerPins = [
    pinFixture('a', 37.5, 127.0),
    pinFixture('b', 37.51, 127.0),
    pinFixture('c', 37.52, 127.0),
    pinFixture('d', 37.53, 127.0),
  ];
  const pickerHtml = renderToString(
    <RoutePickerSheet visible pins={pickerPins} selectedIds={['c', 'a']} max={ROUTE_MAX} onToggle={noop} onClose={noop} />
  );
    check(
    'G19b 담기 목록 — 담은 곳은 번호, 나머지는 + 로 그린다',
    pickerHtml.indexOf('route-picker-row-a') > 0 &&
      pickerHtml.indexOf('route-picker-row-d') > 0 &&
      pickerHtml.indexOf('route-picker-done') > 0 &&
      /완료 ·[\s\S]{0,40}곳 담음/.test(pickerHtml)
  );
  check(
    'G19c 담기 목록 — 담은 순서 번호가 실제 순서(1=c, 2=a)', 
    /data-testid="route-picker-row-c"[\s\S]{0,400}?>1</.test(pickerHtml) &&
      /data-testid="route-picker-row-a"[\s\S]{0,400}?>2</.test(pickerHtml)
  );
  const pickerFull = renderToString(
    <RoutePickerSheet visible pins={pickerPins} selectedIds={['a', 'b', 'c', 'd', 'e']} max={ROUTE_MAX} onToggle={noop} onClose={noop} />
  );
  check('G19d 5곳이면 더 담기 전에 빼라고 안내', pickerFull.indexOf('하나를 빼야 더 담을 수 있어요') > 0);

  const mapHtml = renderToString(
    <MapScreen pins={[pinFixture('a', 37.5, 127.0), pinFixture('b', 37.6, 127.0)]} selectedPinId={null} onSelectPin={noop} radiusMeters={500} onGoPaste={noop} onToast={noop} />
  );
  check('G20 지도 화면은 처음엔 동선 모드가 아니다(패널 없음)', mapHtml.indexOf('route-panel') < 0 && mapHtml.indexOf('route-top-bar') < 0);
  const screenSource = read('src/screens/MapScreen.js');
  check(
    'G21 지도 화면 — 동선 모드 시작/종료가 배선돼 있다',
    screenSource.indexOf('onPressRoute={startRoute}') > 0 &&
      screenSource.indexOf('const startRoute = useCallback') > 0 &&
      screenSource.indexOf('const exitRoute = useCallback') > 0
  );
  check(
    'G22 지도 화면 — 핀 탭은 담기/빼기로, 상세 시트는 열지 않는다',
    screenSource.indexOf('onSelect={routeMode ? toggleRoutePin : onSelectPin}') > 0
  );
  check(
    'G23 지도 화면 — 지도에 코스 여백·번호 배지를 넘긴다',
    screenSource.indexOf('fitPadding={routeMode ? ROUTE_FIT_PADDING : null}') > 0 &&
      screenSource.indexOf('routeIndex: number') > 0
  );
  check(
    'G24 지도 화면 — 동선 모드에서 꾹 누르기·겹친 핀은 동작하지 않는다',
    screenSource.indexOf('if (routeModeRef.current) return;') > 0
  );
  check(
    'G25 지도 화면 — 끄면 필터·검색·지도는 그대로 돌아온다',
    /const exitRoute = useCallback\(\(\) => \{\s*setRouteMode\(false\);/.test(screenSource)
  );
  check(
    'G26 지도 화면 — [담기] 목록을 같은 담기/빼기로 연결한다',
    screenSource.indexOf('<RoutePickerSheet') > 0 &&
      screenSource.indexOf('onToggle={toggleRoutePin}') > 0 &&
      screenSource.indexOf('onOpenPicker={() => setRoutePickerOpen(true)}') > 0
  );

  // ── H. 네이티브 지도 페이지 ──────────────────────────────────
  const embed = buildMapEmbedHtml();
  check('H1 지도 페이지에 번호 배지(routeIcon)가 있다', embed.indexOf('function routeIcon') > 0 && embed.indexOf('routeIndex') > 0);
  check('H2 지도 페이지가 코스 선을 그린다(nv.Polyline)', embed.indexOf('nv.Polyline') > 0 && embed.indexOf('applyRoute') > 0);
  check('H3 동선 핀은 지도 페이지에서도 클러스터에서 빠진다', embed.indexOf('if (Number(pin.routeIndex) > 0) { drawList.push') > 0);
  check('H4 동선 모드에서 담지 않은 핀은 흐리게', embed.indexOf('pin.dim === true') > 0);
  check('H5 코스 여백(fitPadding)을 지도 페이지가 받는다', embed.indexOf('state.fitPadding') > 0);
  check('H6 이름표가 잘리지 않게 고정 폭 박스 그대로', embed.indexOf('PIN_BOX_WIDTH') > 0);
  const nativeSource = read('src/components/RealMapView.js');
  check(
    'H7 네이티브 지도 — 동선 번호·흐림·여백을 페이지로 넘긴다',
    nativeSource.indexOf('routeIndex: Number(pin.routeIndex)') > 0 &&
      nativeSource.indexOf('fitPadding: fitPadding || null') > 0
  );
  check('H8 네이티브 지도 — 동선 모드에서 +/− 버튼을 감춘다', nativeSource.indexOf('status === \'ready\' && !hideControls') > 0);

  console.log(fails ? '\nROUTE_TEST_FAILED=' + fails : '\nROUTE_TEST_OK');
  if (fails) process.exit(1);
}

main().catch((err) => {
  console.log('ROUTE_TEST_CRASH ' + ((err && err.stack) || err));
  process.exit(1);
});
