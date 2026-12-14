/**
 * src/utils/pinTags.js — v2.49.0
 * ─────────────────────────────────────────────────────────────
 * ✨ 분위기·테마 자동 태그 — 핀 상세·목록에 `#데이트` `#주차편한` `#웨이팅` 처럼 붙는 작은 태그.
 *
 *   원칙: **적혀 있는 것만 태그로 바꿉니다.** (지어내지 않음)
 *     · 재료 = 한줄 메모 · 핀 메모(note) · 추출된 메뉴/특징 태그(menuTags) · 방문 기록(동행·한줄평)
 *     · 예) 메모 "주차 편하고 웨이팅 20분" → `#주차편한` `#웨이팅`
 *     · 동행 '연인' 으로 남긴 방문 기록 → `#데이트`
 *   · 규칙에 걸리는 낱말이 없으면 **아무 태그도 그리지 않습니다.** (빈 말·추측 금지)
 *   · 이미 menuTags 로 보이는 이름과 같은 태그는 빼서 같은 말이 두 번 보이지 않게 합니다.
 *   · 순서는 아래 AUTO_TAG_RULES 순서(사람이 읽기 좋은 순), 최대 AUTO_TAG_MAX 개.
 */
import { normalizeVisitLog } from './visitLog';

export const AUTO_TAG_MAX = 6;

/**
 * 낱말 → 태그. keys 는 소문자로 비교합니다.
 *   (한국어는 띄어쓰기가 들쭉날쭉해서 '줄 서' 처럼 띄어 쓴 말도 함께 넣습니다)
 */
export const AUTO_TAG_RULES = [
  { tag: '데이트', keys: ['데이트', '연인', '커플', '기념일', '분위기 좋', '로맨틱'] },
  { tag: '주차편한', keys: ['주차', '파킹', '발렛'] },
  { tag: '웨이팅', keys: ['웨이팅', '줄서', '줄 서', '대기', '오픈런'] },
  { tag: '디저트', keys: ['디저트', '케이크', '빙수', '마카롱', '베이커리', '빵', '쿠키', '도넛', '젤라또', '아이스크림'] },
  { tag: '가성비', keys: ['가성비', '저렴', '착한 가격', '가격 착', '만원', '싸게', '혜자'] },
  { tag: '아기의자', keys: ['아기의자', '아기 의자', '유아', '키즈', '아이랑'] },
  { tag: '가족모임', keys: ['가족', '부모님', '단체', '모임'] },
  { tag: '조용한', keys: ['조용', '한적', '차분', '넓'] },
  { tag: '뷰맛집', keys: ['뷰', '야경', '바다', '한강', '루프탑', '전망', '오션뷰'] },
  { tag: '혼밥', keys: ['혼밥', '혼자', '1인'] },
  { tag: '브런치', keys: ['브런치', '아침', '모닝'] },
  { tag: '노포', keys: ['노포', '오래된', '30년', '40년', '50년'] },
  { tag: '포장', keys: ['포장', '테이크아웃', '테이크 아웃'] },
];

/** 방문 기록의 동행 → 태그 (기록에 근거가 있는 것만) */
export const COMPANION_TAGS = {
  연인: '데이트',
  가족: '가족모임',
  혼자: '혼밥',
};

const lower = (value) => String(value == null ? '' : value).toLowerCase();

/**
 * 태그 근거가 되는 글 — 메모 · 핀 메모 · 메뉴/특징 태그 · 방문 기록.
 * (가게 이름·주소는 분위기 근거로 보지 않습니다 — '데이트카페' 같은 상호를 분위기로 오해하지 않게)
 */
export function tagEvidenceText(pin) {
  if (!pin) return '';
  const parts = [];
  parts.push(lower(pin.memo));
  parts.push(lower(pin.note));
  (Array.isArray(pin.menuTags) ? pin.menuTags : []).forEach((tag) => parts.push(lower(tag)));
  normalizeVisitLog(pin.visits).forEach((visit) => {
    parts.push(lower(visit.memo));
    parts.push(lower(visit.companion));
  });
  return parts.filter(Boolean).join(' · ');
}

/** 이미 메뉴 태그로 보이는 이름 (중복 방지용 정규화) */
function menuTagKeys(pin) {
  const tags = Array.isArray(pin && pin.menuTags) ? pin.menuTags : [];
  return tags.map((tag) => lower(tag).replace(/^#/, '').replace(/\s+/g, ''));
}

/**
 * 핀 하나의 자동 태그 목록.
 * @param {object} pin
 * @param {{max?:number}} [options]
 * @returns {string[]} 태그 이름 (앞에 # 은 붙이지 않습니다 — 화면이 붙입니다)
 */
export function deriveAutoTags(pin, options = {}) {
  if (!pin) return [];
  const max = Number(options.max) > 0 ? Number(options.max) : AUTO_TAG_MAX;
  const evidence = tagEvidenceText(pin);
  const taken = menuTagKeys(pin);
  const out = [];

  AUTO_TAG_RULES.forEach((rule) => {
    if (out.length >= max) return;
    const key = lower(rule.tag).replace(/\s+/g, '');
    if (taken.indexOf(key) >= 0) return;
    if (out.indexOf(rule.tag) >= 0) return;
    const hit = rule.keys.some((word) => evidence.indexOf(lower(word)) >= 0);
    if (hit) out.push(rule.tag);
  });

  // 방문 기록의 동행 — '연인과 다녀왔다'는 기록이 있으면 #데이트
  normalizeVisitLog(pin.visits).forEach((visit) => {
    if (out.length >= max) return;
    const tag = COMPANION_TAGS[visit.companion];
    if (!tag) return;
    const key = lower(tag).replace(/\s+/g, '');
    if (taken.indexOf(key) >= 0 || out.indexOf(tag) >= 0) return;
    out.push(tag);
  });

  return out.slice(0, max);
}

export const __test = { deriveAutoTags, tagEvidenceText, AUTO_TAG_RULES, COMPANION_TAGS };
