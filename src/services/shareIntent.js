/**
 * src/services/shareIntent.js — v2.51.0 「공유 시트 → 바로 저장」
 * ─────────────────────────────────────────────────────────────
 * 인스타그램·유튜브·네이버 지도에서 릴스·쇼츠를 보다가 `공유 → 릴스핀`을 누르면
 * 앱이 열리자마자 그 링크가 **저장 화면에 채워지고 바로 추출**이 시작됩니다.
 *
 * 이 파일은 **순수 자바스크립트**입니다 (react-native·expo import 없음).
 *   · 웹        : `https://reelpin.vercel.app/?shared_url=…` (PWA Web Share Target 이 붙여 주는 주소)
 *   · iOS/Android: `expo-share-intent` 가 넘겨 준 글자(링크 + 주변 문구)
 * 두 경로가 같은 모양의 값으로 모이도록 **읽기·정리 규칙만** 여기서 만듭니다.
 *
 * 반환값(공유 하나) — `{ url, text, source, sourceLabel, app }`
 *   · url         … 추출에 넘길 첫 링크 (없으면 '')
 *   · text        … 링크 말고 함께 온 글자(인스타 캡션 등). 없으면 ''
 *   · source      … 'instagram' | 'youtube' | 'navermap' | 'tiktok' | 'web'
 *   · sourceLabel … 화면에 보여 줄 이름 (`인스타그램`)
 *   · app         … 'web' | 'ios' | 'android' — 어디로 들어왔는지 (안내 문구용)
 */

/** PWA Web Share Target 이 링크를 담아 오는 쿼리 이름 (public/manifest.json 의 share_target) */
export const SHARED_URL_PARAM = 'shared_url';
export const SHARED_TEXT_PARAM = 'share_text';
export const SHARED_TITLE_PARAM = 'share_title';
/** 앱 안에서 `저장` 탭으로 바로 열 때 (`/?tab=paste`, 홈 화면 바로가기) */
export const TAB_PARAM = 'tab';

const URL_IN_TEXT = /https?:\/\/[^\s<>"'`]+/gi;
const URL_TAIL = /[)\].,!?:;'"’”»…]+$/;

/** 문장 끝에 붙어 온 괄호·마침표를 링크에서 떼어 냅니다. (`.../reel/abc/,` → `.../reel/abc/`) */
export function trimLink(raw) {
  let value = String(raw == null ? '' : raw).trim();
  for (let i = 0; i < 4 && URL_TAIL.test(value); i += 1) value = value.replace(URL_TAIL, '');
  return value;
}

/** 글자 안의 첫 링크. 없으면 '' */
export function firstLinkIn(raw) {
  const text = String(raw == null ? '' : raw);
  const hit = text.match(URL_IN_TEXT);
  return hit && hit[0] ? trimLink(hit[0]) : '';
}

/** 링크 말고 남는 글자 (공백·빈 줄 정리) */
export function textWithoutLink(raw) {
  return String(raw == null ? '' : raw)
    .replace(URL_IN_TEXT, ' ')
    .replace(/[ \t]+/g, ' ')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n')
    .trim();
}

/**
 * 링크를 보고 어디서 왔는지 고릅니다. 모르는 사이트는 `web`.
 * @returns {{source:string, sourceLabel:string}}
 */
export function shareSourceOf(url) {
  const value = String(url == null ? '' : url).toLowerCase();
  if (value.indexOf('instagram.com') >= 0) return { source: 'instagram', sourceLabel: '인스타그램' };
  if (value.indexOf('youtube.com') >= 0 || value.indexOf('youtu.be') >= 0)
    return { source: 'youtube', sourceLabel: '유튜브' };
  if (
    value.indexOf('tiktok.com') >= 0
  )
    return { source: 'tiktok', sourceLabel: '틱톡' };
  if (
    value.indexOf('naver.me') >= 0 ||
    value.indexOf('map.naver.com') >= 0 ||
    value.indexOf('naver.com') >= 0 ||
    value.indexOf('kakao.com') >= 0 ||
    value.indexOf('kko.to') >= 0 ||
    value.indexOf('maps.apple.com') >= 0 ||
    value.indexOf('google.com/maps') >= 0
  )
    return { source: 'navermap', sourceLabel: '지도·장소 링크' };
  return { source: 'web', sourceLabel: '링크' };
}

/**
 * 공유로 들어온 값(글자·링크·제목)을 하나로 정리합니다.
 *   · 링크가 따로 오면 그 링크를, 글자만 오면 글자 안의 첫 링크를 씁니다.
 *   · 링크가 하나도 없으면 null — 저장 화면에서 '가게명으로 찾기'를 쓰도록 안내합니다.
 * @param {{url?:string, text?:string, title?:string, app?:string}} input
 * @returns {{url:string, text:string, source:string, sourceLabel:string, app:string}|null}
 */
export function normalizeSharedLink(input = {}) {
  const rawUrl = String(input.url == null ? '' : input.url).trim();
  const rawText = String(input.text == null ? '' : input.text);
  const title = String(input.title == null ? '' : input.title).trim();

  let url = rawUrl ? firstLinkIn(rawUrl) : '';
  if (!url) url = firstLinkIn(rawText);
  if (!url) return null;

  let text = rawText ? textWithoutLink(rawText) : '';
  if (!text && title && title.indexOf(url) < 0) text = title;

  const { source, sourceLabel } = shareSourceOf(url);
  return {
    url,
    text: String(text || '').slice(0, 500),
    source,
    sourceLabel,
    app: String(input.app || ''),
  };
}

/** 주소(쿼리 문자열 또는 전체 주소)에서 공유 링크를 읽습니다. 없으면 null */
export function readSharedLinkFromQuery(searchOrUrl) {
  const text = String(searchOrUrl == null ? '' : searchOrUrl);
  if (!text) return null;
  let params = null;
  try {
    params = new URLSearchParams(text.indexOf('?') >= 0 ? text.slice(text.indexOf('?')) : text);
  } catch (e) {
    return null;
  }
  const url = params.get(SHARED_URL_PARAM) || '';
  const shareText = params.get(SHARED_TEXT_PARAM) || '';
  const title = params.get(SHARED_TITLE_PARAM) || '';
  if (!url && !shareText) return null;
  return normalizeSharedLink({ url, text: shareText, title, app: 'web' });
}

/** 브라우저 주소창에서 읽기 (SSR·네이티브에서는 null) */
export function readSharedLinkFromLocation() {
  try {
    if (typeof window === 'undefined' || !window.location) return null;
    return readSharedLinkFromQuery(String(window.location.search || '') + String(window.location.hash || ''));
  } catch (e) {
    return null;
  }
}

/** 읽은 뒤 주소창에서 공유 파라미터만 지웁니다. (새로고침해도 다시 추출하지 않게) */
export function clearSharedLinkFromLocation() {
  try {
    if (typeof window === 'undefined' || !window.history || !window.location) return false;
    const url = new URL(window.location.href);
    let changed = false;
    [SHARED_URL_PARAM, SHARED_TEXT_PARAM, SHARED_TITLE_PARAM].forEach((key) => {
      if (url.searchParams.has(key)) {
        url.searchParams.delete(key);
        changed = true;
      }
    });
    if (!changed) return false;
    window.history.replaceState(null, '', url.pathname + (url.search || '') + url.hash);
    return true;
  } catch (e) {
    return false;
  }
}

/** `/?tab=paste` 로 들어왔는지 (홈 화면 바로가기 · 공유 실패 시 폴백) */
export function asksForPasteTab(searchOrUrl) {
  const text = String(searchOrUrl == null ? '' : searchOrUrl);
  if (!text) return false;
  try {
    const params = new URLSearchParams(text.indexOf('?') >= 0 ? text.slice(text.indexOf('?')) : text);
    return params.get(TAB_PARAM) === 'paste';
  } catch (e) {
    return false;
  }
}

/**
 * 저장 화면(PasteScreen)에 넘길 요청 — `request={{ id, mode:'link', url, auto }}` 와 같은 모양입니다.
 *   `auto: true` 면 화면이 링크를 채우고 **곧바로 추출**을 시작합니다.
 */
export function sharedLinkRequest(link, id) {
  if (!link || !link.url) return null;
  return {
    id: id || Date.now(),
    mode: 'link',
    url: link.url,
    auto: true,
    from: 'share',
    sourceLabel: link.sourceLabel || '',
    shareText: link.text || '',
  };
}

/** 공유로 들어왔다는 안내 문구 — 어디서 왔는지에 따라 다르게 */
export function sharedToastMessage(link) {
  const label = (link && link.sourceLabel) || '링크';
  return label + '에서 공유한 링크를 저장 화면에 채웠어요';
}
