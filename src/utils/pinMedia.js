/**
 * src/utils/pinMedia.js — v2.49.0
 * ─────────────────────────────────────────────────────────────
 * 📷 핀의 **원본 썸네일**을 어디서 가져올지 정하는 한 곳.
 *
 *   · 저장할 때 확보한 그림이 있으면 그대로 (`pin.thumbnail`)
 *       - 릴스·쇼츠 링크에서 읽은 og:image
 *       - 유튜브 쇼츠 API 가 준 thumbnail
 *       - 사진으로 찾기에서 올린 사진(data URL · 너무 크면 저장하지 않음)
 *   · 그림이 없고 **유튜브 링크**면 영상 id 로 썸네일 주소를 만듭니다.
 *       https://www.youtube.com/shorts/AbCdEf12345 → https://i.ytimg.com/vi/AbCdEf12345/hqdefault.jpg
 *       (예전에 저장한 핀도 원본 그림이 바로 보입니다)
 *   · 인스타 릴스는 로그인 없이 썸네일 주소를 만들 수 없어, 저장할 때 읽은 값이 있을 때만 보입니다.
 *
 * 그림이 없으면 화면은 아무것도 그리지 않습니다(빈 회색 상자를 두지 않음 — 저장 화면 히어로와 같은 규칙).
 */

/** 기기에 저장할 그림의 최대 길이(글자). data URL 사진이 기기 저장 공간을 다 먹지 않게. */
export const THUMBNAIL_MAX_LENGTH = 200000;

/**
 * 유튜브 주소 → 영상 id. (watch?v= · youtu.be/ · /shorts/ · /embed/ · /live/)
 * 못 찾으면 빈 문자열.
 */
export function youtubeVideoId(url) {
  const text = String(url == null ? '' : url).trim();
  if (!text) return '';
  const match = text.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#]*?&)?v=|shorts\/|embed\/|live\/|v\/))([A-Za-z0-9_-]{6,20})/i
  );
  return match ? match[1] : '';
}

/**
 * 저장할 그림 주소 다듬기.
 *   · http(s) 주소와 `data:image/...` 만 남깁니다.
 *   · 너무 긴 data URL(큰 사진)은 버립니다 — 기기 저장 공간을 지키기 위해.
 *   · 값이 없거나 쓸 수 없는 모양이면 `''` (화면은 그림을 그리지 않습니다)
 */
export function normalizeThumbnail(value) {
  const text = String(value == null ? '' : value).trim();
  if (!text) return '';
  if (text.length > THUMBNAIL_MAX_LENGTH) return '';
  if (/^https?:\/\/\S+$/i.test(text)) return text;
  if (/^data:image\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]+$/i.test(text)) return text;
  return '';
}

/** 이 핀에 보여 줄 원본 썸네일 주소 (없으면 '') */
export function thumbnailUrlFor(pin) {
  if (!pin || typeof pin !== 'object') return '';
  const own = normalizeThumbnail(pin.thumbnail);
  if (own) return own;
  const id = youtubeVideoId(pin.sourceUrl);
  return id ? 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg' : '';
}

/** 썸네일이 없을 때 목록이 그릴 작은 아이콘 (분류별) */
export const CATEGORY_ICONS = {
  맛집: 'restaurant',
  카페: 'cafe',
  가볼곳: 'camera',
};

/** 분류 → Ionicons 이름. 모르는 이름(커스텀 분류)은 북마크. */
export function categoryIconName(category) {
  const name = String(category == null ? '' : category).trim();
  return CATEGORY_ICONS[name] || 'bookmark';
}

export const __test = { youtubeVideoId, normalizeThumbnail, thumbnailUrlFor, categoryIconName };
