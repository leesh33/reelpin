/**
 * utils/openNow.js — v2.47
 * ─────────────────────────────────────────────────────────────
 * 지도 상단 **`지금 영업 중`** 필터의 순수 규칙만 모읍니다. (화면·지도·네트워크와 무관 → 단위 테스트 가능)
 *
 * 상훈 님 요청:
 *   "지금 배고픈데 저장한 곳 중에 어디 열었지? 를 지도에서 1초 만에 보고 싶다."
 *
 *   · 영업 상태 자체는 이미 `utils/openingStatus.js` 의 `evaluateOpening` 이 계산합니다
 *     (한국 시간 기준 · 🟢 영업 중 / 🟠 브레이크타임 / 🔴 오늘 휴무 / ⚪ 영업 종료 / ⚪ 미확인).
 *   · 이 파일은 그 결과에서 **`open`(영업 중) 인 핀만** 골라내고,
 *     아직 영업시간을 확인하지 못한 핀을 어떤 순서로 **조금씩** 확인할지 정합니다.
 *   · 확인된 영업시간이 없는 핀은 **절대 '영업 중' 으로 올리지 않습니다** —
 *     지어내지 않고 미확인으로 남겨 둡니다. (openingStatus 의 원칙 그대로)
 */
import { evaluateOpening } from './openingStatus';

/** 칩에 보이는 이름 */
export const OPEN_NOW_LABEL = '지금 영업 중';
/** 영업시간을 확인하는 동안 칩에 보이는 이름 */
export const OPEN_NOW_PENDING_LABEL = '확인 중…';

/**
 * 한 번에 서버에 묻는 핀 수 — 네이버·카카오 상세를 동시에 3곳까지만 읽습니다.
 * (핀 20곳을 켜자마자 20번 부르면 업스트림이 막히고 첫 화면도 무거워집니다)
 */
export const OPEN_NOW_CHECK_CONCURRENCY = 3;

/** 확인에 실패한 핀은 10분 뒤에 다시 (일시적인 네트워크 오류로 6시간 비워 두지 않게) */
export const OPEN_NOW_RETRY_MS = 10 * 60 * 1000;

/** 핀의 영업 상태 (openingStatus.evaluateOpening 결과 그대로) */
export function openingOf(pin, now) {
  return evaluateOpening(pin && pin.hours ? pin.hours : null, now);
}

/** 지금 영업 중인가 — 영업시간이 확인되지 않은 핀은 false (추측하지 않습니다) */
export function isOpenNow(pin, now) {
  return openingOf(pin, now).state === 'open';
}

/** 영업 중 / 그 밖(브레이크·휴무·종료·영업 전) / 미확인 으로 나눕니다 */
export function splitOpenNow(pins, now) {
  const list = Array.isArray(pins) ? pins.filter(Boolean) : [];
  const open = [];
  const closed = [];
  const unknown = [];
  list.forEach((pin) => {
    const state = openingOf(pin, now).state;
    if (state === 'open') open.push(pin);
    else if (state === 'unknown') unknown.push(pin);
    else closed.push(pin);
  });
  return { open, closed, unknown, total: list.length };
}

/** 칩·요약에 쓰는 숫자 */
export function countOpenNow(pins, now) {
  const split = splitOpenNow(pins, now);
  return { open: split.open.length, closed: split.closed.length, unknown: split.unknown.length, total: split.total };
}

/** 지금 영업 중인 핀만 (AND 필터의 마지막 단계) */
export function filterOpenNow(pins, now) {
  return splitOpenNow(pins, now).open;
}

/**
 * 칩 문구.
 *   · 꺼짐            … `지금 영업 중`
 *   · 켜짐 · 확인 중  … `지금 영업 중` (+ 스피너는 화면이 붙입니다)
 *   · 켜짐 · 확인 끝  … `영업 중 N곳`
 */
export function openNowChipText(options = {}) {
  const openOnly = options.openOnly === true;
  if (!openOnly) return OPEN_NOW_LABEL;
  if (options.checking === true) return OPEN_NOW_PENDING_LABEL;
  const count = Number(options.openCount) > 0 ? Math.floor(Number(options.openCount)) : 0;
  return '영업 중 ' + count + '곳';
}

/** 스크린리더가 읽을 이름 — 지금 무엇을 누르면 되는지 */
export function openNowChipA11y(options = {}) {
  const openOnly = options.openOnly === true;
  if (!openOnly) return '지금 영업 중인 곳만 보기';
  return '지금 영업 중 필터 끄기 · 전체 핀 보기';
}

/**
 * 다음에 영업시간을 확인할 핀 하나 (없으면 null).
 *
 * 확인 대상은 **아직 영업시간을 모르는 핀**뿐입니다 — 이미 확인된 핀은 6시간 캐시
 * (`services/placeInfo.needsPlaceInfo`)가 그대로 막아 줍니다.
 *   · 이번에 이미 시도한 핀(tried)은 건너뜁니다 → 실패한 핀으로 무한 반복하지 않습니다
 *   · 다른 조회가 진행 중인 핀(isBusy)도 건너뜁니다 (같은 매장을 두 번 부르지 않게)
 *   · 방금 실패한 핀은 retryMs(10분) 동안 건너뜁니다
 *
 * @param {Array<object>} pins
 * @param {{needsFetch?:Function, isBusy?:Function, tried?:Set, failedAt?:object,
 *          now?:number, retryMs?:number}} options
 */
export function nextOpeningCandidate(pins, options = {}) {
  const list = Array.isArray(pins) ? pins : [];
  const needsFetch = typeof options.needsFetch === 'function' ? options.needsFetch : () => false;
  const isBusy = typeof options.isBusy === 'function' ? options.isBusy : () => false;
  const tried = options.tried;
  const failedAt = options.failedAt && typeof options.failedAt === 'object' ? options.failedAt : {};
  const now = Number(options.now) > 0 ? Number(options.now) : Date.now();
  const retryMs = Number(options.retryMs) > 0 ? Number(options.retryMs) : OPEN_NOW_RETRY_MS;
  const wasTried = (id) => Boolean(tried && typeof tried.has === 'function' && tried.has(id));
  for (const pin of list) {
    if (!pin || !pin.id || pin.readOnly) continue;
    const id = String(pin.id);
    if (wasTried(id)) continue;
    if (isBusy(id)) continue;
    const at = Number(failedAt[id] || failedAt[pin.id]) || 0;
    if (at && now - at < retryMs) continue;
    if (!needsFetch(pin)) continue;
    return pin;
  }
  return null;
}

/**
 * 필터를 켠 직후의 안내 — '영업시간을 확인하고 있어요' 를 짧게 보여 주고,
 * 확인이 끝나면 결과 문구로 바뀝니다.
 */
export function openNowEmptyMessage(options = {}) {
  const total = Number(options.total) > 0 ? Math.floor(Number(options.total)) : 0;
  if (options.checking === true) return '영업시간을 확인하고 있어요…';
  if (total > 0) return '지금 문 연 곳이 없어요 · 영업시간을 확인한 ' + total + '곳 기준';
  // 확인된 영업시간이 하나도 없을 때 '문 연 곳이 없다'고 단정하지 않습니다 (모르는 것과 다른 말)
  return '영업시간을 확인한 곳이 아직 없어요 · 핀을 열면 확인해 둘게요';
}

/**
 * 영업시간 확인 작업을 **레인(concurrency)개**로 나누어 끝까지 돌립니다.
 *
 *   takeNext()            … 다음 핀 하나 (없으면 null → 그 레인은 끝)
 *   check(pin)            … 서버 조회 → { ok, place } | null (예외는 실패로)
 *   onChecked(pin, res)   … 성공 — 핀에 영업시간 저장
 *   onFailed(pin)         … 실패 — 10분 뒤 다시
 *   isCancelled()         … 칩을 끄거나 화면을 떠나면 true (진행 중인 답은 버림)
 *
 * 동시에 도는 조회는 **항상 concurrency 이하**이고, 끝나면 성공·실패 수를 돌려줍니다.
 */
export async function runOpeningChecks(options = {}) {
  const takeNext = typeof options.takeNext === 'function' ? options.takeNext : () => null;
  const check = typeof options.check === 'function' ? options.check : async () => null;
  const onChecked = typeof options.onChecked === 'function' ? options.onChecked : () => {};
  const onFailed = typeof options.onFailed === 'function' ? options.onFailed : () => {};
  const isCancelled = typeof options.isCancelled === 'function' ? options.isCancelled : () => false;
  const concurrency = Math.max(
    1,
    Math.floor(Number(options.concurrency) || OPEN_NOW_CHECK_CONCURRENCY)
  );
  const stats = { checked: 0, failed: 0, cancelled: false };
  const lane = async () => {
    for (;;) {
      if (isCancelled()) return;
      const pin = takeNext();
      if (!pin) return;
      let result = null;
      try {
        result = await check(pin);
      } catch (e) {
        result = null;
      }
      if (isCancelled()) return;
      if (result && result.ok) {
        stats.checked += 1;
        onChecked(pin, result);
      } else {
        stats.failed += 1;
        onFailed(pin);
      }
    }
  };
  const lanes = [];
  for (let i = 0; i < concurrency; i += 1) lanes.push(lane());
  await Promise.all(lanes);
  stats.cancelled = isCancelled();
  return stats;
}
