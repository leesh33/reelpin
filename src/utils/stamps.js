/**
 * src/utils/stamps.js — v2.51.0 「동네 정복 스탬프」
 * ─────────────────────────────────────────────────────────────
 * 저장한 핀(그리고 `가봤어요` 한 핀)을 **동네(행정동)별로 묶어** 탐험 뱃지로 보여 줍니다.
 *
 *   · 반경 500m 알림이 "지금 여기"를 알려 준다면, 스탬프는 "지금까지 어디를 돌아다녔는지"를 모읍니다.
 *   · 동네 이름은 핀의 `area`(추출기가 지번주소에서 뽑은 동네) → 없으면 주소의 동 → 구 순서로 고릅니다.
 *     (지어내지 않습니다. 아무 것도 못 읽으면 `동네 미확인` 으로 묶습니다)
 *   · 핀 id 가 `seed-…`(첫 실행 예시 핀)이거나 `isSeed` 면 세지 않습니다.
 *
 * React Native 를 import 하지 않는 **순수 계산**이라 화면·테스트가 같은 함수를 씁니다.
 */
import { addressRegions } from './areaLabel';

/** 한 동네의 뱃지 단계 — 저장한 곳 중 '가봤어요'가 몇 곳인지로 정합니다. */
export const STAMP_TIERS = {
  locked: { key: 'locked', label: '아직 안 가봄', emoji: '🔒' },
  step: { key: 'step', label: '첫 발', emoji: '🌱' },
  regular: { key: 'regular', label: '단골 동네', emoji: '🧭' },
  conquered: { key: 'conquered', label: '정복', emoji: '🏅' },
};

/** 단골 동네로 올라가는 방문 수 (한 동네에서 3곳 이상 다녀왔을 때) */
export const REGULAR_VISITS = 3;
/** '정복'은 그 동네를 **2곳 이상** 저장해 두고 전부 다녀왔을 때만 (한 곳만 저장해 둔 동네가 정복이 되지 않게) */
export const CONQUER_MIN_PINS = 2;

const UNKNOWN_LABEL = '동네 미확인';
const DONG_SUFFIX = /(동|읍|면|가)$/;
const GU_SUFFIX = /(구|군)$/;

function isSeedPin(pin) {
  if (!pin) return true;
  if (pin.isSeed === true) return true;
  return String(pin.id || '').indexOf('seed-') === 0;
}

function squeeze(text) {
  return String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
}

/**
 * 핀 하나의 동네.
 * @returns {{key:string, label:string, city:string, district:string}}
 *   · label … 화면에 보여 줄 이름 (`성수동` · `연남동` · `영등포구` · `동네 미확인`)
 */
export function neighborhoodOf(pin) {
  if (!pin) return { key: 'unknown', label: UNKNOWN_LABEL, city: '', district: '' };
  const area = squeeze(pin.area);
  const regions = addressRegions(pin.roadAddress || pin.address || '');

  let label = '';
  // ① 추출기가 저장해 둔 동네 — `성수동` · `연남동` 처럼 동/읍/면이면 그대로 씁니다.
  //    `서울 성동구 성수동` 처럼 시·구까지 붙어 있으면 **마지막 토큰(동)** 만 씁니다.
  if (area) {
    const tokens = area.split(' ');
    const last = tokens[tokens.length - 1];
    if (tokens.length > 1 && DONG_SUFFIX.test(last)) label = last;
    else if (DONG_SUFFIX.test(area)) label = area;
  }
  // ② 주소에서 읽은 동
  if (!label && regions.dong) label = regions.dong;
  // ④ 동을 못 읽으면 구, 그것도 없으면 area 통째로 (지어내지 않음)
  if (!label && regions.gu && GU_SUFFIX.test(regions.gu)) label = regions.gu;
  if (!label && area) label = area;
  if (!label) label = UNKNOWN_LABEL;

  const city = regions.sido || '';
  const district = regions.gu || '';
  const key = [city, district, label].filter(Boolean).join('|').toLowerCase();
  return { key, label, city, district };
}

/** 동네 하나의 뱃지 단계 */
export function stampTierOf(stamp) {
  if (!stamp || !stamp.total) return STAMP_TIERS.locked;
  if (stamp.visited >= stamp.total && stamp.total >= CONQUER_MIN_PINS) return STAMP_TIERS.conquered;
  if (stamp.visited >= REGULAR_VISITS) return STAMP_TIERS.regular;
  if (stamp.visited > 0) return STAMP_TIERS.step;
  return STAMP_TIERS.locked;
}

/** 0~1 → 0~100 정수 */
function percentOf(part, whole) {
  if (!whole) return 0;
  return Math.max(0, Math.min(100, Math.round((part / whole) * 100)));
}

/**
 * 핀 목록 → 스탬프북.
 * @param {Array<object>} pins
 * @returns {{
 *   total:number, visited:number, rate:number,
 *   areaCount:number, visitedAreaCount:number, conqueredCount:number,
 *   overall:object, areas:Array<object>, highlights:Array<object>, unknown:number
 * }}
 */
export function buildStampBook(pins) {
  const list = (Array.isArray(pins) ? pins : []).filter((pin) => pin && !isSeedPin(pin));
  const byKey = new Map();

  list.forEach((pin) => {
    const hood = neighborhoodOf(pin);
    if (!byKey.has(hood.key)) {
      byKey.set(hood.key, {
        key: hood.key,
        label: hood.label,
        city: hood.city,
        district: hood.district,
        total: 0,
        visited: 0,
        pins: [],
      });
    }
    const stamp = byKey.get(hood.key);
    stamp.total += 1;
    if (pin.visited === true) stamp.visited += 1;
    stamp.pins.push(pin);
  });

  const areas = Array.from(byKey.values()).map((stamp) => {
    const tier = stampTierOf(stamp);
    return {
      ...stamp,
      rate: percentOf(stamp.visited, stamp.total),
      tier: tier.key,
      tierLabel: tier.label,
      emoji: tier.emoji,
      conquered: tier.key === 'conquered',
      pins: stamp.pins.map((pin) => ({ id: pin.id, name: pin.name, visited: pin.visited === true })),
    };
  });

  // 정복 → 방문 많은 순 → 저장 많은 순 → 이름순 (화면에서도 같은 순서)
  areas.sort((a, b) => {
    if (a.conquered !== b.conquered) return a.conquered ? -1 : 1;
    if (a.visited !== b.visited) return b.visited - a.visited;
    if (a.total !== b.total) return b.total - a.total;
    return a.label.localeCompare(b.label, 'ko');
  });

  const total = list.length;
  const visited = list.filter((pin) => pin.visited === true).length;
  const conqueredCount = areas.filter((area) => area.conquered).length;
  const visitedAreaCount = areas.filter((area) => area.visited > 0).length;
  const overallTier =
    total === 0
      ? STAMP_TIERS.locked
      : conqueredCount > 0 && conqueredCount === areas.length
      ? STAMP_TIERS.conquered
      : visited >= REGULAR_VISITS
      ? STAMP_TIERS.regular
      : visited > 0
      ? STAMP_TIERS.step
      : STAMP_TIERS.locked;

  return {
    total,
    visited,
    rate: percentOf(visited, total),
    areaCount: areas.length,
    visitedAreaCount,
    conqueredCount,
    unknown: areas.filter((area) => area.label === UNKNOWN_LABEL).length,
    overall: {
      key: overallTier.key,
      label: overallTier.label,
      emoji: overallTier.emoji,
      rate: percentOf(visited, total),
    },
    // 화면 위쪽에 먼저 보여 줄 3곳 — 아직 다 못 간 동네 중 많이 간 곳부터
    highlights: areas.filter((area) => area.visited > 0).slice(0, 3),
    areas,
  };
}

/** 한 줄 요약 — `성수동·연남동 등 4개 동네 · 12곳 중 5곳` */
export function stampSummaryLine(book) {
  if (!book || !book.total) return '저장한 곳이 생기면 동네별로 모아 드려요';
  const names = (book.areas || [])
    .filter((area) => area.visited > 0 && area.label !== UNKNOWN_LABEL)
    .slice(0, 2)
    .map((area) => area.label);
  const head = names.length ? names.join('·') + (book.areaCount > names.length ? ' 등' : '') : '';
  const body = book.areaCount + '개 동네 · ' + book.total + '곳 중 ' + book.visited + '곳';
  return head ? head + ' · ' + body : body;
}
