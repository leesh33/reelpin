/**
 * src/utils/visitLog.js — v2.49.0
 * ─────────────────────────────────────────────────────────────
 * 📖 재방문 로그북 — "다녀온 날 / 한줄평 / 누구와 / 또 갈래요"를 쌓는 규칙만 모읍니다.
 *   (화면·지도·저장과 무관한 순수 함수 → 단위 테스트로 그대로 검사합니다)
 *
 * v2.10 의 ✅ `가봤어요` 는 **한 번 체크하면 끝**이었습니다. 이 파일은 그 체크를
 * 방문 기록 여러 개로 넓힙니다.
 *
 *   · 기록 하나(visit)의 모양
 *       { id, visitedOn:'2026-12-14', memo:'브런치 맛있었어요', companion:'연인', again:true, createdAt }
 *       - visitedOn … 방문한 **날**(YYYY-MM-DD, 기기 시간대 기준). 시각은 저장하지 않습니다.
 *       - memo      … 한줄평 (최대 VISIT_MAX_MEMO 자)
 *       - companion … 동행 ('연인' | '친구' | '가족' | '혼자' | ''=안 골랐어요)
 *       - again     … 재방문 의사 (true=👍 또 갈래요 · false=쏘쏘 · null=안 골랐어요)
 *   · 핀에는 `visits` 배열로 쌓이고, **가장 최근 방문**이 `visited`/`visitedAt` 에 반영됩니다.
 *       기록이 하나라도 있으면 그 핀은 `가봤어요`(지도 ✓ · 목록 배지 · 방문 필터)입니다.
 *   · 예전 핀(visited 만 있고 visits 가 없는 핀)은 그대로 방문 완료로 읽습니다.
 *   · 기록은 **기기 저장(localStorage · AsyncStorage)** 에 남습니다. (클라우드 스키마에 visits 컬럼이
 *     아직 없어 영업시간(hours)과 같은 방식으로 기기에만 보관 — `visited` 여부만 클라우드와 함께 갑니다)
 */

/** 한줄평 최대 길이 */
export const VISIT_MAX_MEMO = 80;
/** 동행 태그 — 화면에 이 순서로 그립니다. */
export const VISIT_COMPANIONS = ['연인', '친구', '가족', '혼자'];
/** 재방문 의사 두 가지 (👍 또 갈래요 / 쏘쏘) */
export const VISIT_AGAIN_OPTIONS = [
  { value: true, label: '또 갈래요', emoji: '👍' },
  { value: false, label: '쏘쏘', emoji: '' },
];
/** 오늘/어제/그저께 빠른 선택 (편집기 칩) */
export const VISIT_QUICK_DAYS = [
  { offset: 0, label: '오늘' },
  { offset: -1, label: '어제' },
  { offset: -2, label: '그저께' },
];

const pad2 = (n) => (n < 10 ? '0' + n : '' + n);

/** 기기 시간대 기준 'YYYY-MM-DD' */
export function localDateString(date) {
  const d = date instanceof Date ? date : new Date(date == null ? Date.now() : date);
  if (Number.isNaN(d.getTime())) return '';
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}

/** 오늘(기기 시간대) 'YYYY-MM-DD' */
export function todayVisitDate(now) {
  return localDateString(now == null ? new Date() : now);
}

/** 'YYYY-MM-DD' 이고 실제로 있는 날인가? (2026-02-31 같은 값 거르기) */
export function isValidVisitDate(value) {
  const text = String(value == null ? '' : value).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const year = Number(text.slice(0, 4));
  const month = Number(text.slice(5, 7));
  const day = Number(text.slice(8, 10));
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const d = new Date(year, month - 1, day, 12, 0, 0, 0);
  return d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day;
}

/** '2026-12-14' + 며칠 → '2026-12-13' (음수면 앞으로) */
export function shiftVisitDate(value, days) {
  if (!isValidVisitDate(value)) return '';
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  const d = new Date(year, month - 1, day, 12, 0, 0, 0);
  d.setDate(d.getDate() + (Number(days) || 0));
  return localDateString(d);
}

/** 미래 날짜는 오늘로 당깁니다(방문하지 않은 날을 기록하지 않게). */
export function clampVisitDate(value, now) {
  const text = String(value == null ? '' : value).trim();
  if (!isValidVisitDate(text)) return todayVisitDate(now);
  const today = todayVisitDate(now);
  return text > today ? today : text;
}

/** 화면에 쓰는 날짜 '2026.12.14' */
export function formatVisitDate(value) {
  const text = String(value == null ? '' : value).trim();
  if (!isValidVisitDate(text)) return '';
  return text.slice(0, 4) + '.' + text.slice(5, 7) + '.' + text.slice(8, 10);
}

/** 좁은 자리(목록 배지)용 '12.14' */
export function formatVisitDateShort(value) {
  const text = String(value == null ? '' : value).trim();
  if (!isValidVisitDate(text)) return '';
  return text.slice(5, 7) + '.' + text.slice(8, 10);
}

/** 새 기록 id — 같은 밀리초에 여러 개를 만들어도 겹치지 않게 뒤에 난수를 붙입니다. */
export function createVisitId(now, random) {
  const rnd = typeof random === 'function' ? random : Math.random;
  const stamp = now instanceof Date ? now.getTime() : new Date(now == null ? Date.now() : now).getTime();
  return 'v-' + (Number.isFinite(stamp) ? stamp : Date.now()) + '-' + Math.floor(rnd() * 1e6).toString(36);
}

/** 한줄평 다듬기 — 줄바꿈은 공백으로, 앞뒤 공백 제거, 길이 제한 */
export function normalizeVisitMemo(value, max = VISIT_MAX_MEMO) {
  return String(value == null ? '' : value)
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, max);
}

/** 동행 태그 — 목록에 있는 값만 (모르는 값·빈 값은 '') */
export function normalizeCompanion(value) {
  const text = String(value == null ? '' : value).trim();
  return VISIT_COMPANIONS.indexOf(text) >= 0 ? text : '';
}

/** 재방문 의사 — true / false / null 만 남깁니다. */
export function normalizeAgain(value) {
  if (value === true || value === 'true' || value === 1) return true;
  if (value === false || value === 'false' || value === 0) return false;
  return null;
}

/**
 * 입력 → 기록 하나. 날짜가 없으면 오늘, 값이 깨졌으면 null.
 * @param {{id?:string, visitedOn?:string, date?:string, memo?:string, companion?:string, again?:boolean|null}} input
 * @param {{now?:Date|string|number, id?:string, random?:Function}} [options]
 */
export function makeVisitEntry(input, options = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const now = options.now == null ? new Date() : new Date(options.now);
  const rawDate = source.visitedOn != null ? source.visitedOn : source.date;
  const visitedOn = rawDate == null || rawDate === '' ? todayVisitDate(now) : cleanVisitDate(rawDate, now);
  if (!visitedOn) return null;
  return {
    id: String(options.id || source.id || createVisitId(now, options.random)),
    visitedOn,
    memo: normalizeVisitMemo(source.memo),
    companion: normalizeCompanion(source.companion),
    again: normalizeAgain(source.again),
    createdAt: String(source.createdAt || now.toISOString()),
  };
}

function cleanVisitDate(value, now) {
  const text = String(value == null ? '' : value).trim();
  if (!isValidVisitDate(text)) return '';
  return clampVisitDate(text, now);
}

/** 기록 하나를 저장 가능한 모양으로 (id 가 없으면 만들어 넣습니다) */
export function normalizeVisit(entry, options = {}) {
  if (!entry || typeof entry !== 'object') return null;
  const visitedOn = cleanVisitDate(entry.visitedOn, options.now);
  if (!visitedOn) return null;
  return {
    id: String(entry.id || createVisitId(options.now, options.random)),
    visitedOn,
    memo: normalizeVisitMemo(entry.memo),
    companion: normalizeCompanion(entry.companion),
    again: normalizeAgain(entry.again),
    createdAt: String(entry.createdAt || ''),
  };
}

/** 최근 방문이 먼저 — 같은 날이면 나중에 남긴 기록이 위로 */
export function compareVisitsDesc(a, b) {
  const da = String((a && a.visitedOn) || '');
  const db = String((b && b.visitedOn) || '');
  if (da !== db) return da < db ? 1 : -1;
  const ca = String((a && a.createdAt) || '');
  const cb = String((b && b.createdAt) || '');
  if (ca !== cb) return ca < cb ? 1 : -1;
  return 0;
}

/** 기록 목록 다듬기 — 깨진 값은 빼고, 최근 순으로 정렬, 중복 id 는 하나만 */
export function normalizeVisitLog(list, options = {}) {
  const items = Array.isArray(list) ? list : [];
  const seen = {};
  const clean = [];
  items.forEach((raw) => {
    const visit = normalizeVisit(raw, options);
    if (!visit) return;
    if (seen[visit.id]) return;
    seen[visit.id] = true;
    clean.push(visit);
  });
  return clean.sort(compareVisitsDesc);
}

/** 기록 추가 — 같은 id 는 무시하고, 최근 순서를 유지합니다. */
export function addVisitToLog(list, entry, options = {}) {
  const visit = normalizeVisit(entry, options);
  if (!visit) return normalizeVisitLog(list, options);
  const current = normalizeVisitLog(list, options);
  if (current.some((item) => item.id === visit.id)) return current;
  return normalizeVisitLog(current.concat([visit]), options);
}

/** 기록 지우기 (없는 id 면 그대로) */
export function removeVisitFromLog(list, visitId) {
  const id = String(visitId == null ? '' : visitId);
  if (!id) return normalizeVisitLog(list);
  return normalizeVisitLog(list).filter((item) => item.id !== id);
}

/** 기록 고치기 (방문 날·한줄평·동행·재방문) */
export function updateVisitInLog(list, visitId, patch, options = {}) {
  const id = String(visitId == null ? '' : visitId);
  if (!id) return normalizeVisitLog(list, options);
  const next = normalizeVisitLog(list, options).map((item) =>
    item.id === id
      ? normalizeVisit({
          ...item,
          ...(patch && typeof patch === 'object' ? patch : {}),
          id: item.id,
          createdAt: item.createdAt,
        }, options) || item
      : item
  );
  return normalizeVisitLog(next, options);
}

/** 이 핀이 남긴 기록 수 */
export function visitCount(pin) {
  if (!pin || !Array.isArray(pin.visits)) return 0;
  return pin.visits.length;
}

/** 기록이 있는 핀인가? (로그북 필터) */
export function hasVisitLog(pin) {
  return visitCount(pin) > 0;
}

/**
 * 요약 — 상세 시트·목록이 함께 쓰는 문구
 *   { count, latest:'2026-12-14', latestLabel:'2026.12.14', latestShort:'12.14',
 *     label:'2회 방문 (최근 2026.12.14)', line:'2회 방문 · 최근 12.14' }
 */
export function visitSummary(visits) {
  const list = normalizeVisitLog(visits);
  if (!list.length) {
    return { count: 0, latest: '', latestLabel: '', latestShort: '', label: '', line: '' };
  }
  const latest = list[0].visitedOn;
  const latestLabel = formatVisitDate(latest);
  const latestShort = formatVisitDateShort(latest);
  return {
    count: list.length,
    latest,
    latestLabel,
    latestShort,
    label: list.length + '회 방문 (최근 ' + latestLabel + ')',
    line: list.length + '회 방문 · 최근 ' + latestShort,
  };
}

/** 방문 날짜 → 방문 시각 표시용 문자열 ('2026-12-14' → '2026-12-14T12:00:00', 그날 정오) */
export function visitDateToIso(value) {
  if (!isValidVisitDate(value)) return '';
  return value + 'T12:00:00';
}

/**
 * 핀 + 기록 목록 → 새 핀.
 *   · `visits` 를 다듬어 넣고, **가장 최근 방문**을 `visited`/`visitedAt` 에 반영합니다.
 *   · 기록이 하나도 없으면 `visited` 는 false (마지막 기록까지 지운 경우 = 방문 표시도 해제)
 *   · 화면·클라우드가 "최근에 바뀐 핀"을 알 수 있게 `updatedAt` 도 갱신합니다.
 */
export function withVisitLog(pin, visits, options = {}) {
  if (!pin) return null;
  const now = options.now == null ? new Date() : new Date(options.now);
  const log = normalizeVisitLog(visits, { now });
  const latest = log.length ? log[0].visitedOn : '';
  return {
    ...pin,
    visits: log,
    visited: log.length > 0,
    visitedAt: latest ? visitDateToIso(latest) : '',
    updatedAt: now.toISOString(),
  };
}

/** 방문 기록 남기기 — 기록 추가 + 방문 완료 반영 */
export function addVisitToPin(pin, entry, options = {}) {
  if (!pin) return null;
  const log = addVisitToLog(pin.visits, entry, options);
  return withVisitLog(pin, log, options);
}

/** 방문 기록 지우기 — 남은 기록이 없으면 방문 표시도 해제됩니다. */
export function removeVisitFromPin(pin, visitId, options = {}) {
  if (!pin) return null;
  const log = removeVisitFromLog(pin.visits, visitId);
  return withVisitLog(pin, log, options);
}

/**
 * 📖 로그북 모아보기 — 내 핀이 남긴 기록을 **최근 방문 순**으로 펼칩니다.
 * @param {Array<object>} pins
 * @returns {Array<{pin:object, visit:object}>}
 */
export function logbookEntries(pins) {
  const list = Array.isArray(pins) ? pins.filter(Boolean) : [];
  const rows = [];
  list.forEach((pin) => {
    normalizeVisitLog(pin.visits).forEach((visit) => rows.push({ pin, visit }));
  });
  return rows.sort((a, b) => {
    const byDate = compareVisitsDesc(a.visit, b.visit);
    if (byDate !== 0) return byDate;
    return String(a.pin.name || '').localeCompare(String(b.pin.name || ''));
  });
}

export const __test = {
  localDateString,
  todayVisitDate,
  isValidVisitDate,
  shiftVisitDate,
  clampVisitDate,
  formatVisitDate,
  createVisitId,
  makeVisitEntry,
  normalizeVisit,
  normalizeVisitLog,
  withVisitLog,
  addVisitToPin,
  removeVisitFromPin,
  logbookEntries,
  visitSummary,
};
