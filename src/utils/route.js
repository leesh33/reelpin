/**
 * utils/route.js — v2.48
 * ─────────────────────────────────────────────────────────────
 * 🧭 **저장한 핀 2~5곳을 묶어 '동선 코스' 로** — 순서·거리·복사 문구를 정하는 순수 규칙.
 *
 * 상훈 님 요청(2026-12-14): "저장 핀 묶어 '데이트·여행 동선 코스' 짜기"
 *   "오늘 점심 → 카페 → 저녁" 처럼 2~5곳을 골라 한눈에 보고 바로 출발할 수 있게.
 *
 * 이 파일에는 지도·화면·저장소가 없습니다. 숫자만 다루므로 단위 테스트가 그대로 돕니다.
 *
 *   · 거리      … 두 좌표 사이 직선거리(Haversine, m). 실제 도로 거리가 아니라 **어림값**입니다.
 *   · 최적 순서 … 5곳 이하면 `5! = 120` 가지를 **전부 비교**해 가장 짧은 순서를 정확히 찾습니다.
 *                 (6곳 이상은 계산이 급격히 커져 최근접 이웃으로 근사 — 화면은 5곳까지만 담습니다)
 *   · 이동 시간 … 도보 4km/h(67m/분) · 차량 시내 15km/h(250m/분) 어림값.
 *                 실제 교통·환승·대기 시간은 반영하지 않으므로 화면에서도 `약` 을 붙입니다(추측 금지 원칙).
 *   · 출발점    … 내 위치를 알면 **내 위치 → 첫 장소** 구간을 계산에 넣습니다(코스는 집 앞에서 시작).
 */

/** 코스에 담을 수 있는 장소 수 */
export const ROUTE_MIN = 2;
export const ROUTE_MAX = 5;

/** 코스 선 색 — 브랜드 딥 틸 (지도 위에서 핀 색과 겹치지 않게 흰 테두리를 함께 그립니다) */
export const ROUTE_COLOR = '#0D9488';

/** 어림 이동 시간 — 도보 4km/h · 차량 시내 15km/h */
export const ROUTE_WALK_METERS_PER_MIN = 67;
export const ROUTE_DRIVE_METERS_PER_MIN = 250;

/**
 * 코스 전체를 한 화면에 담을 때의 지도 여백(px).
 *   위 … 동선 짜기 상단 바 / 아래 … 순서 패널(화면의 40% 남짓)이 덮습니다.
 *   (검색 결과용 SEARCH_RESULT_PADDING 과 따로 둡니다 — 그쪽은 검색창+칩 두 줄이 위를 덮습니다)
 */
export const ROUTE_FIT_PADDING = { top: 110, right: 44, bottom: 380, left: 44 };

/** 화면·토스트가 함께 쓰는 말 */
export const ROUTE_LABEL = '동선 짜기';
export const ROUTE_FULL_MESSAGE = '동선은 ' + ROUTE_MAX + '곳까지 담을 수 있어요';
export const ROUTE_NEED_PINS_MESSAGE = '동선을 짜려면 좌표가 있는 핀이 2곳 이상 필요해요';

const EARTH_RADIUS_M = 6371000;

/** 핀에서 지도 좌표만 뽑기 (숫자가 아니면 null) — searchNav.pinMapCoords 와 같은 규칙 */
export function routeCoordOf(pin) {
  if (!pin) return null;
  const lat = Number(pin.lat);
  const lng = Number(pin.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

/**
 * 두 좌표 사이 직선거리(m, 반올림). 좌표가 없으면 0.
 * Haversine — 위도에 따라 경도 1도의 길이가 달라지는 것을 반영합니다.
 */
export function haversineMeters(a, b) {
  // `a && a.lat` 이면 null → Number(null) = 0 이 되어 원점(0,0)과 잰 것처럼 되는 버그를 막습니다.
  const lat1 = a ? Number(a.lat) : NaN;
  const lng1 = a ? Number(a.lng) : NaN;
  const lat2 = b ? Number(b.lat) : NaN;
  const lng2 = b ? Number(b.lng) : NaN;
  if (![lat1, lng1, lat2, lng2].every((v) => Number.isFinite(v))) return 0;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h))));
}

/** 순서대로 놓인 좌표들의 총 직선거리(m) — 출발점(from)이 있으면 그 구간도 더합니다. */
export function routeDistanceMeters(points, from) {
  const list = (Array.isArray(points) ? points : []).filter(Boolean);
  let total = 0;
  let prev = from && Number.isFinite(Number(from.lat)) ? from : null;
  for (const point of list) {
    if (prev) total += haversineMeters(prev, point);
    prev = point;
  }
  return total;
}

function permutations(list) {
  if (!Array.isArray(list) || !list.length) return [[]];
  if (list.length === 1) return [list];
  const out = [];
  list.forEach((item, index) => {
    const rest = list.slice(0, index).concat(list.slice(index + 1));
    permutations(rest).forEach((tail) => out.push([item].concat(tail)));
  });
  return out;
}

/** 큰 목록(6곳 이상)에서만 쓰는 근사 — 지금 자리에서 가장 가까운 곳으로 계속 이동 */
export function nearestNeighborOrder(points, from) {
  const rest = (Array.isArray(points) ? points : []).slice();
  const order = [];
  let prev = from && Number.isFinite(Number(from.lat)) ? from : null;
  while (rest.length) {
    let bestIndex = 0;
    let bestMeters = Infinity;
    rest.forEach((point, index) => {
      const meters = prev ? haversineMeters(prev, point) : 0;
      if (meters < bestMeters) {
        bestMeters = meters;
        bestIndex = index;
      }
    });
    const next = rest.splice(bestIndex, 1)[0];
    order.push(next);
    prev = next;
  }
  return order;
}

/**
 * 가장 짧은 방문 순서.
 * @param {Array<{id:any, lat:any, lng:any}>} points 담은 장소들 (2~5곳)
 * @param {{from?:{lat:number,lng:number}|null, startId?:any}} [options]
 *   from    … 내 위치. 있으면 '내 위치 → 첫 장소' 구간까지 포함해 가장 짧은 순서를 고릅니다.
 *   startId … 첫 장소를 고정하고 싶을 때(예: 예약한 저녁집). 없으면 전체 최단.
 * @returns {{ids:string[], meters:number}} 고른 순서의 id 목록과 총 거리(m)
 */
export function optimizeRoute(points, options = {}) {
  const from =
    options && options.from && Number.isFinite(Number(options.from.lat)) ? options.from : null;
  const startId = options && options.startId != null ? String(options.startId) : null;
  const list = (Array.isArray(points) ? points : [])
    .map((point) => ({
      id: point && point.id != null ? String(point.id) : '',
      lat: Number(point && point.lat),
      lng: Number(point && point.lng),
    }))
    .filter((point) => point.id && Number.isFinite(point.lat) && Number.isFinite(point.lng));

  if (list.length <= 1) return { ids: list.map((point) => point.id), meters: 0 };

  let head = [];
  let rest = list;
  if (startId) {
    const index = list.findIndex((point) => point.id === startId);
    if (index >= 0) {
      head = [list[index]];
      rest = list.filter((_, i) => i !== index);
    }
  }

  // 6곳 이상(화면에서는 담지 않지만 안전하게) — 최근접 이웃으로 근사합니다.
  if (rest.length > 6) {
    const order = head.concat(nearestNeighborOrder(rest, head.length ? head[0] : from));
    return { ids: order.map((point) => point.id), meters: routeDistanceMeters(order, from) };
  }

  let best = null;
  let bestMeters = Infinity;
  permutations(rest).forEach((tail) => {
    const order = head.concat(tail);
    const meters = routeDistanceMeters(order, from);
    if (meters < bestMeters - 0.5) {
      best = order;
      bestMeters = meters;
      return;
    }
    // 같은 거리면 id 순서로 고정 — 같은 핀 묶음이면 언제나 같은 순서가 나옵니다.
    if (best && Math.abs(meters - bestMeters) <= 0.5) {
      const nextKey = order.map((point) => point.id).join('|');
      const bestKey = best.map((point) => point.id).join('|');
      if (nextKey < bestKey) {
        best = order;
        bestMeters = meters;
      }
    }
  });

  return { ids: (best || list).map((point) => point.id), meters: Math.round(bestMeters || 0) };
}

/** 담은 id 목록 → 실제 핀·좌표 (핀이 지워졌거나 좌표가 없으면 조용히 빠집니다) */
export function resolveRouteStops(pins, ids) {
  const byId = new Map();
  (Array.isArray(pins) ? pins : []).forEach((pin) => {
    if (pin && pin.id != null) byId.set(String(pin.id), pin);
  });
  return (Array.isArray(ids) ? ids : [])
    .map((id) => {
      const pin = byId.get(String(id));
      const coords = routeCoordOf(pin);
      if (!pin || !coords) return null;
      return { pin, coords };
    })
    .filter(Boolean);
}

/** 좌표가 있는 핀만 (코스에 담을 수 있는 핀) */
export function routablePins(pins) {
  return (Array.isArray(pins) ? pins : []).filter((pin) => Boolean(routeCoordOf(pin)));
}

/**
 * 장소 담기/빼기 — 이미 담긴 곳을 다시 누르면 빠지고, 5곳이면 더 담지 않습니다.
 * @returns {{ids:string[], action:'added'|'removed'|'full'|'invalid'}}
 */
export function toggleRouteSelection(ids, id) {
  const current = (Array.isArray(ids) ? ids : []).map((value) => String(value));
  const key = id == null ? '' : String(id);
  if (!key) return { ids: current, action: 'invalid' };
  if (current.indexOf(key) >= 0) {
    return { ids: current.filter((value) => value !== key), action: 'removed' };
  }
  if (current.length >= ROUTE_MAX) return { ids: current, action: 'full' };
  return { ids: current.concat(key), action: 'added' };
}

/** 순서 바꾸기 — index 를 delta(-1 위 / +1 아래)만큼 옮깁니다. 끝이면 그대로. */
export function moveRouteStop(ids, index, delta) {
  const list = (Array.isArray(ids) ? ids : []).map((value) => String(value));
  const from = Number(index);
  const to = from + Number(delta);
  if (!Number.isInteger(from) || from < 0 || from >= list.length) return list;
  if (!Number.isInteger(to) || to < 0 || to >= list.length) return list;
  const next = list.slice();
  const moved = next.splice(from, 1)[0];
  next.splice(to, 0, moved);
  return next;
}

/** 어림 도보 시간(분) — 0m 면 0분 */
export function estimateWalkMinutes(meters) {
  const m = Number(meters);
  if (!Number.isFinite(m) || m <= 0) return 0;
  return Math.max(1, Math.round(m / ROUTE_WALK_METERS_PER_MIN));
}

/** 어림 차량 시간(분) — 시내 15km/h 기준(신호·주차 대기 제외) */
export function estimateDriveMinutes(meters) {
  const m = Number(meters);
  if (!Number.isFinite(m) || m <= 0) return 0;
  return Math.max(1, Math.round(m / ROUTE_DRIVE_METERS_PER_MIN));
}

/**
 * 구간 목록 — 각 구간의 거리와 어림 이동 시간.
 *   legs[i].toIndex … 이 구간이 도착하는 장소의 순번(0부터)
 *   legs[0].fromMyLocation … 내 위치에서 출발한 구간인지
 */
export function buildRouteLegs(stops, options = {}) {
  const list = (Array.isArray(stops) ? stops : []).filter(
    (stop) => stop && stop.pin && routeCoordOf(stop.coords)
  );
  const from =
    options && options.from && Number.isFinite(Number(options.from.lat)) ? options.from : null;
  const legs = [];
  list.forEach((stop, index) => {
    const prev = index === 0 ? from : list[index - 1].coords;
    if (!prev) return;
    const meters = haversineMeters(prev, stop.coords);
    legs.push({
      fromId: index === 0 ? (from ? 'me' : null) : String(list[index - 1].pin.id),
      toId: String(stop.pin.id),
      toIndex: index,
      fromMyLocation: index === 0 && Boolean(from),
      meters,
      walkMin: estimateWalkMinutes(meters),
      driveMin: estimateDriveMinutes(meters),
    });
  });
  return legs;
}

/** 코스 전체 합계 — 구간별 어림 시간을 그대로 더합니다(구간 합과 총합이 어긋나지 않게) */
export function routeTotals(legs) {
  const list = Array.isArray(legs) ? legs : [];
  const meters = list.reduce((sum, leg) => sum + (Number(leg.meters) || 0), 0);
  const walkMin = list.reduce((sum, leg) => sum + (Number(leg.walkMin) || 0), 0);
  const driveMin = list.reduce((sum, leg) => sum + (Number(leg.driveMin) || 0), 0);
  return { meters, walkMin, driveMin, legCount: list.length };
}

/** 850m · 1.2km · 12km */
export function formatRouteDistance(meters) {
  const m = Number(meters);
  if (!Number.isFinite(m) || m <= 0) return '0m';
  if (m < 1000) return Math.round(m / 10) * 10 + 'm';
  const km = m / 1000;
  const text = km >= 10 ? String(Math.round(km)) : km.toFixed(1).replace(/\.0$/, '');
  return text + 'km';
}

/** 18분 · 1시간 5분 */
export function formatRouteMinutes(minutes) {
  const min = Math.max(0, Math.round(Number(minutes) || 0));
  if (min < 60) return min + '분';
  const hours = Math.floor(min / 60);
  const rest = min % 60;
  return hours + '시간' + (rest ? ' ' + rest + '분' : '');
}

/** 한 구간 한 줄 — `1.2km · 도보 약 18분` (순서 목록 줄에 쓰는 짧은 문구) */
export function legSummary(leg) {
  if (!leg) return '';
  return formatRouteDistance(leg.meters) + ' · 도보 약 ' + formatRouteMinutes(leg.walkMin);
}

/** 한 구간 자세히 — `1.2km · 도보 약 18분 / 차량 약 5분` */
export function legDetail(leg) {
  if (!leg) return '';
  return (
    formatRouteDistance(leg.meters) +
    ' · 도보 약 ' +
    formatRouteMinutes(leg.walkMin) +
    ' / 차량 약 ' +
    formatRouteMinutes(leg.driveMin)
  );
}

/** 코스 총합 한 줄 — `총 4.3km · 도보 약 63분 / 차량 약 17분` */
export function routeTotalText(totals) {
  const total = totals || {};
  if (!Number(total.meters)) return '총 0m';
  return (
    '총 ' +
    formatRouteDistance(total.meters) +
    ' · 도보 약 ' +
    formatRouteMinutes(total.walkMin) +
    ' / 차량 약 ' +
    formatRouteMinutes(total.driveMin)
  );
}

/** 순서 목록의 n번째 줄에 붙는 구간 문구 (내 위치에서 출발한 첫 구간은 말을 바꿉니다) */
export function stopLegText(leg) {
  if (!leg) return '';
  return leg.fromMyLocation ? '내 위치에서 ' + legSummary(leg) : legSummary(leg);
}

/** 순서 목록 한 줄 — `1. 성수 베이커리` / `2. 카페 온도 — 1.2km · 도보 약 18분` */
export function routeCopyText(stops, legs, totals) {
  const list = Array.isArray(stops) ? stops : [];
  const legList = Array.isArray(legs) ? legs : [];
  const lines = list.map((stop, index) => {
    const name = String((stop && stop.pin && stop.pin.name) || '이름 없는 장소');
    if (index === 0) return index + 1 + '. ' + name;
    const leg = legList.find((item) => item.toIndex === index);
    return index + 1 + '. ' + name + (leg ? ' — ' + legSummary(leg) : '');
  });
  const head = '릴스핀 동선 코스 · ' + list.length + '곳';
  const foot = routeTotalText(totals);
  return [head].concat(lines, [foot]).join('\n');
}

/** 상단 바·패널의 진행 문구 — `3 / 5곳` */
export function routeProgressLabel(count) {
  const n = Math.max(0, Number(count) || 0);
  return n + ' / ' + ROUTE_MAX + '곳';
}

/** 담긴 수에 따른 안내 — 무엇을 더 해야 하는지 한 줄로 */
export function routeEmptyText(count) {
  const n = Math.max(0, Number(count) || 0);
  if (n <= 0) return '지도에서 장소를 탭해 담으세요 · ' + ROUTE_MIN + '~' + ROUTE_MAX + '곳';
  if (n < ROUTE_MIN) return '1곳 더 담으면 코스가 완성돼요';
  return '가장 짧은 순서로 놓았어요 · 지도에서 더 담거나 순서를 바꿔 보세요';
}
