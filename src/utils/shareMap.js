/**
 * utils/shareMap.js — v2.0 '내 맛집 지도 공유 링크'
 * ─────────────────────────────────────────────────────────────
 * 서버 DB 없이도 **링크 하나로** 내 맛집 지도를 건네줍니다.
 *
 *   https://reelpin.vercel.app/?share=<압축·Base64URL 코드>
 *
 * 왜 서버가 필요 없나
 *   · 지도에 필요한 최소 정보(이름·카테고리·동네·좌표·매장 URL·네이버 placeId·전화·주소)만
 *     `이름|카테고리|…` 형태로 이어 붙이고(구분자만 남긴 압축), UTF-8 바이트 → Base64URL 로 감쌉니다.
 *   · 받는 사람은 링크를 열기만 하면 되고, 서버·로그인·DB 가 필요 없습니다.
 *   · 코드가 길어지지 않게 핀 1곳당 빈 값은 아예 빼고, 최대 100곳까지만 담습니다.
 *
 * 이 파일은 **순수 자바스크립트**입니다. (react-native·clipboard import 없음)
 *   → Node 테스트(`test/extractor-test.mjs`)에서 그대로 불러 쓸 수 있고, SSR(node)에서도 안전합니다.
 *   window·navigator 접근은 `typeof` 로 감싸 브라우저에서만 동작하게 했습니다.
 * ─────────────────────────────────────────────────────────────
 */

/** 공유 코드 앞에 붙는 규격 표식 — 나중에 형식이 바뀌어도 구 링크를 구분할 수 있습니다. */
export const SHARE_CODE_PREFIX = 'r2-';
export const SHARE_VERSION = 2;
export const SHARE_PARAM = 'share';
/** 링크가 너무 길어지지 않게 담는 핀 수 상한 */
export const SHARE_MAX_PINS = 100;
/** 필드 상한 — 비정상적으로 긴 값이 링크를 망가뜨리지 않게 */
export const SHARE_FIELD_MAX = { name: 60, area: 30, category: 20, placeUrl: 300, placeUrlLabel: 20, phone: 24, address: 120, memo: 60, visitedAt: 32 };

// ── v2.54 짧은 공유 링크 `?s=<12자>` ───────────────────────────
//   (서버 `reelpin_share_map` RPC 가 저장하고 `reelpin_shared_map` 이 돌려주는 스냅샷)
//   링크: https://reelpin.vercel.app/?s=<id>  → 30 + 12 = **42자** (기존 r2- 링크는 14,508자)
/** 짧은 공유 링크의 쿼리 파라미터 이름 */
export const SHORT_SHARE_PARAM = 's';
/** 서버가 만드는 짧은 id 길이 (base62 12자) — 링크 총 42자 */
export const SHORT_SHARE_ID_LENGTH = 12;
/** 짧은 링크로 담는 장소 수 상한 — DB `reelpin_shared_maps` 제약과 같은 500곳 */
export const SHORT_SHARE_MAX_PINS = 500;
/** 서버 id 모양 검사 (SQL `reelpin_shared_map` 의 검사식과 같음) */
export const SHORT_SHARE_ID_PATTERN = /^[A-Za-z0-9]{8,32}$/;
/** 없는 id · 만료된 id · 잘못된 id 의 안내 문구 */
export const SHORT_SHARE_NOT_FOUND_MESSAGE = '공유 링크를 찾을 수 없어요 · 만료되었거나 잘못된 링크예요.';

/**
 * v2.44 — 첫 실행 **예시 핀**(`seed-…`)은 내 핀이 아니므로 공유 링크·문구·동네 판정에서 뺍니다.
 *   (예전에는 샘플 4곳의 가짜 주소가 공유 링크에 그대로 담겨 나갔습니다)
 */
function realPins(pins) {
  return (Array.isArray(pins) ? pins : []).filter(
    (pin) => pin && pin.name && pin.isSeed !== true && String(pin.id || '').indexOf('seed-') !== 0
  );
}

/** 배포 주소 — 브라우저가 아닌 곳(테스트·SSR)에서 쓰는 기본 origin */
export const DEFAULT_SHARE_ORIGIN = 'https://reelpin.vercel.app';

// ── UTF-8 ↔ 바이트 ──────────────────────────────────────────
/** 문자열 → UTF-8 바이트 배열 (TextEncoder 없이도 동작) */
export function utf8Encode(text) {
  const s = String(text == null ? '' : text);
  const out = [];
  for (let i = 0; i < s.length; i += 1) {
    let code = s.charCodeAt(i);
    // 서로게이트 페어 → 4바이트
    if (code >= 0xd800 && code <= 0xdbff && i + 1 < s.length) {
      const next = s.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        code = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00);
        i += 1;
      }
    }
    if (code < 0x80) out.push(code);
    else if (code < 0x800) out.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    else if (code < 0x10000) out.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    else
      out.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      );
  }
  return out;
}

/** UTF-8 바이트 배열 → 문자열 */
export function utf8Decode(bytes) {
  const list = Array.isArray(bytes) ? bytes : [];
  let out = '';
  for (let i = 0; i < list.length; ) {
    const b = list[i];
    if (b < 0x80) {
      out += String.fromCharCode(b);
      i += 1;
    } else if (b < 0xe0) {
      out += String.fromCharCode(((b & 0x1f) << 6) | (list[i + 1] & 0x3f));
      i += 2;
    } else if (b < 0xf0) {
      out += String.fromCharCode(((b & 0x0f) << 12) | ((list[i + 1] & 0x3f) << 6) | (list[i + 2] & 0x3f));
      i += 3;
    } else {
      const code =
        ((b & 0x07) << 18) |
        ((list[i + 1] & 0x3f) << 12) |
        ((list[i + 2] & 0x3f) << 6) |
        (list[i + 3] & 0x3f);
      const c = code - 0x10000;
      out += String.fromCharCode(0xd800 + (c >> 10), 0xdc00 + (c & 0x3ff));
      i += 4;
    }
  }
  return out;
}

// ── Base64URL ───────────────────────────────────────────────
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/** 바이트 배열 → Base64URL (`+`→`-`, `/`→`_`, `=` 없음 → URL 에 그대로) */
export function base64UrlEncode(bytes) {
  const list = Array.isArray(bytes) ? bytes : [];
  let out = '';
  for (let i = 0; i < list.length; i += 3) {
    const b0 = list[i] & 0xff;
    const b1 = i + 1 < list.length ? list[i + 1] & 0xff : NaN;
    const b2 = i + 2 < list.length ? list[i + 2] & 0xff : NaN;
    out += B64.charAt(b0 >> 2);
    out += B64.charAt(((b0 & 0x03) << 4) | (Number.isNaN(b1) ? 0 : b1 >> 4));
    if (Number.isNaN(b1)) break;
    out += B64.charAt(((b1 & 0x0f) << 2) | (Number.isNaN(b2) ? 0 : b2 >> 6));
    if (Number.isNaN(b2)) break;
    out += B64.charAt(b2 & 0x3f);
  }
  return out;
}

/** Base64URL → 바이트 배열 (잘못된 글자가 있으면 null) */
export function base64UrlDecode(code) {
  const s = String(code || '').replace(/=+$/, '');
  if (!s) return [];
  const out = [];
  let buffer = 0;
  let bits = 0;
  for (let i = 0; i < s.length; i += 1) {
    const v = B64.indexOf(s.charAt(i));
    if (v < 0) return null;
    buffer = (buffer << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out.push((buffer >> bits) & 0xff);
    }
  }
  return out;
}

// ── 핀 → 짧은 문자열 ────────────────────────────────────────
/** 구분자와 겹치지 않게 값 안의 `% | ~` 를 이스케이프합니다. */
function escapeField(value) {
  return String(value == null ? '' : value)
    .replace(/%/g, '%25')
    .replace(/\|/g, '%7C')
    .replace(/~/g, '%7E')
    .replace(/\n/g, ' ');
}

function unescapeField(value) {
  return String(value == null ? '' : value)
    .replace(/%7E/gi, '~')
    .replace(/%7C/gi, '|')
    .replace(/%25/gi, '%');
}

function clampText(value, max) {
  return String(value == null ? '' : value)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

/**
 * 핀 → `이름|카테고리|동네|위도|경도|placeUrl|naverPlaceId|전화|주소|가봤어요|메모`
 * 빈 값은 뒤에서부터 잘라 링크를 짧게 유지합니다.
 * v2.10 — 뒤에 `visited`('1' 또는 빈 값) · `memo` 가 붙습니다.
 *   구 버전 링크(9칸)는 그대로 읽히고(방문 false), 구 버전 앱도 앞의 9칸만 읽으므로
 *   형식 번호(SHARE_VERSION)를 올리지 않아도 됩니다 — 양방향 호환.
 * @param {object} pin
 */
export function encodePinTuple(pin) {
  if (!pin || !pin.name) return '';
  const fields = [
    clampText(pin.name, SHARE_FIELD_MAX.name),
    clampText(pin.category, SHARE_FIELD_MAX.category),
    clampText(pin.area, SHARE_FIELD_MAX.area),
    Number.isFinite(Number(pin.lat)) ? String(Number(pin.lat)) : '',
    Number.isFinite(Number(pin.lng)) ? String(Number(pin.lng)) : '',
    clampText(pin.placeUrl, SHARE_FIELD_MAX.placeUrl),
    String(pin.naverPlaceId || '').replace(/\D/g, '').slice(0, 20),
    clampText(pin.phone, SHARE_FIELD_MAX.phone),
    clampText(pin.address, SHARE_FIELD_MAX.address),
    pin.visited === true ? '1' : '',
    clampText(pin.memo, SHARE_FIELD_MAX.memo),
  ].map(escapeField);
  while (fields.length > 3 && !fields[fields.length - 1]) fields.pop();
  return fields.join('|');
}

/** `이름|카테고리|…` → 핀 (좌표가 없으면 지도에 못 올리므로 버립니다) */
export function decodePinTuple(tuple, index) {
  const parts = String(tuple || '').split('|').map(unescapeField);
  const name = clampText(parts[0], SHARE_FIELD_MAX.name);
  const lat = Number(parts[3]);
  const lng = Number(parts[4]);
  if (!name || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return {
    id: 'share-' + index,
    name,
    category: clampText(parts[1], SHARE_FIELD_MAX.category) || '맛집',
    area: clampText(parts[2], SHARE_FIELD_MAX.area),
    lat,
    lng,
    placeUrl: clampText(parts[5], SHARE_FIELD_MAX.placeUrl),
    placeUrlLabel: '',
    naverPlaceId: String(parts[6] || '').replace(/\D/g, ''),
    phone: clampText(parts[7], SHARE_FIELD_MAX.phone),
    address: clampText(parts[8], SHARE_FIELD_MAX.address) || '주소 미확인',
    menuTags: [],
    providers: [],
    platform: 'share',
    sourceUrl: '',
    note: '공유받은 맛집 지도',
    // v2.10 — 공유한 사람의 방문 체크 · 한줄 메모도 함께 (없던 링크는 false / '')
    visited: parts[9] === '1',
    visitedAt: '',
    memo: clampText(parts[10], SHARE_FIELD_MAX.memo),
    shared: true,
  };
}

/**
 * v2.53 — 링크 끝에 붙이는 4글자 검사값 (FNV-1a 24비트).
 *   링크가 중간에 잘리면 계산이 어긋나므로 "잘렸다"를 확실히 알 수 있습니다.
 */
function shareChecksum(text) {
  let h = 2166136261;
  const s = String(text || '');
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i) & 0xff;
    h = Math.imul(h, 16777619);
    h ^= (s.charCodeAt(i) >> 8) & 0xff;
    h = Math.imul(h, 16777619);
  }
  let v = h >>> 0;
  let out = '';
  for (let i = 0; i < 4; i += 1) {
    out = B64.charAt(v & 0x3f) + out;
    v = v >>> 6;
  }
  return out;
}

/** 핀 목록 → 공유 코드 (`r2-…`) */
export function encodeSharePins(pins) {
  const list = realPins(pins).slice(0, SHARE_MAX_PINS);
  const body = list
    .map(encodePinTuple)
    .filter(Boolean)
    .join('~');
  const payload = SHARE_VERSION + '|' + body;
  // v2.53 — 본문이 있으면 `~#검사값` 을 붙입니다. 구 버전 앱은 `#…` 조각을
  //   좌표 없는 튜플로 보고 건너뛰므로 그대로 읽힙니다(양방향 호환).
  const sealed = body ? payload + '~#' + shareChecksum(payload) : payload;
  return SHARE_CODE_PREFIX + base64UrlEncode(utf8Encode(sealed));
}

/**
 * v2.53 — 공유 코드를 **상태와 함께** 읽습니다.
 *   · iOS 사파리 주소창은 4,096자에서 URL 을 자릅니다. 예전에는 잘린 링크도 앞부분의
 *     핀만 조용히 열어(예: 66곳 중 18곳) 다 받은 줄 알게 했습니다.
 *   · status
 *       'none'    … 주소에 share 파라미터가 없음
 *       'ok'      … 끝까지 온전히 읽힘
 *       'partial' … 중간에 잘렸거나 일부 항목이 깨져 앞의 N곳만 읽힘
 *       'invalid' … share 파라미터는 있는데 하나도 읽지 못함
 * @returns {{status:'none'|'ok'|'partial'|'invalid', pins:Array<object>, count:number, version:number}}
 */
export function decodeSharePinsDetailed(code) {
  const none = { status: 'none', pins: [], count: 0, version: 0 };
  const raw = String(code || '').trim();
  if (!raw) return none;
  if (raw.indexOf(SHARE_CODE_PREFIX) !== 0) return { status: 'invalid', pins: [], count: 0, version: 0 };
  const body64 = raw.slice(SHARE_CODE_PREFIX.length);
  // Base64URL 한 글자는 6비트 — 길이 % 4 === 1 은 나올 수 없는 값(잘림)입니다.
  if (body64.length % 4 === 1) return { status: 'invalid', pins: [], count: 0, version: 0 };
  const bytes = base64UrlDecode(body64);
  if (!bytes || !bytes.length) return { status: 'invalid', pins: [], count: 0, version: 0 };
  let text = '';
  try {
    text = utf8Decode(bytes);
  } catch (e) {
    return { status: 'invalid', pins: [], count: 0, version: 0 };
  }
  // UTF-8 왕복 검사 — 중간에 잘린 다국어 문자는 깨진 글자로 바뀝니다.
  const back = utf8Encode(text);
  let intact = back.length === bytes.length;
  if (intact) {
    for (let i = 0; i < bytes.length; i += 1) {
      if (back[i] !== bytes[i]) {
        intact = false;
        break;
      }
    }
  }
  const sep = text.indexOf('|');
  if (sep < 0) return { status: 'invalid', pins: [], count: 0, version: 0 };
  const version = Number(text.slice(0, sep));
  if (version !== SHARE_VERSION) return { status: 'invalid', pins: [], count: 0, version: 0 };
  let rest = text.slice(sep + 1);
  let broken = !intact;
  // v2.53 — 새 링크 끝의 검사값(`~#xxxx`, `|` 없는 마지막 조각)을 떼어 내고 대조합니다.
  const lastTilde = rest.lastIndexOf('~');
  const lastSeg = lastTilde >= 0 ? rest.slice(lastTilde + 1) : '';
  if (lastSeg.charAt(0) === '#' && lastSeg.indexOf('|') < 0) {
    const bodyText = lastTilde >= 0 ? rest.slice(0, lastTilde) : '';
    if (shareChecksum(String(version) + '|' + bodyText) !== lastSeg.slice(1)) broken = true;
    rest = bodyText;
  } else {
    // 검사값이 없는 옛 링크 — Base64URL 끝의 빈 비트가 남아 있으면 잘린 것입니다.
    const mod = body64.length % 4;
    const last = B64.indexOf(body64.charAt(body64.length - 1));
    if ((mod === 2 && (last & 15) !== 0) || (mod === 3 && (last & 3) !== 0)) broken = true;
  }
  const tuples = rest.split('~');
  const pins = [];
  tuples.forEach((tuple) => {
    if (!tuple) return;
    const pin = decodePinTuple(tuple, pins.length);
    if (pin) pins.push(pin);
    else broken = true;
  });
  if (!pins.length) return { status: 'invalid', pins: [], count: 0, version: 0 };
  return { status: broken ? 'partial' : 'ok', pins, count: pins.length, version };
}

/**
 * 공유 코드 → { pins, count }
 *   잘못된 코드(난수·손상·다른 버전)는 예외 없이 null.
 * @returns {{pins:Array<object>, count:number, version:number}|null}
 */
export function decodeSharePins(code) {
  const detail = decodeSharePinsDetailed(code);
  if (detail.status === 'none' || detail.status === 'invalid') return null;
  return { pins: detail.pins, count: detail.count, version: detail.version };
}

// ── 링크 만들기 · 읽기 ──────────────────────────────────────
/** 지금 보고 있는 사이트 주소(브라우저) 또는 기본 배포 주소 */
export function currentOrigin() {
  try {
    if (typeof window !== 'undefined' && window.location && window.location.origin) {
      return String(window.location.origin);
    }
  } catch (e) {
    /* SSR·네이티브 */
  }
  return DEFAULT_SHARE_ORIGIN;
}

/**
 * 공유 링크 만들기 — `https://<origin>/?share=r2-…`
 * @param {Array<object>} pins
 * @param {{origin?:string}} [options]
 */
export function buildShareUrl(pins, options = {}) {
  const origin = String(options.origin || currentOrigin()).replace(/\/+$/, '');
  const code = encodeSharePins(pins);
  return origin + '/?' + SHARE_PARAM + '=' + code;
}

/**
 * v2.53 — 이 길이를 넘으면 iOS 사파리 주소창(4,096자) · 일부 메신저에서 잘릴 수 있습니다.
 * (2026-12-23 제보: 66곳 지도 링크가 14,508자 → 잘린 링크가 조용히 18곳만 열리던 문제)
 */
export const SHARE_URL_SAFE_LEN = 4096;

/** 공유 링크가 너무 길 때 같이 알려 줄 한 줄 (짧으면 빈 문자열) */
export function shareUrlLengthWarning(url) {
  const len = String(url || '').length;
  if (len <= SHARE_URL_SAFE_LEN) return '';
  return '링크가 ' + len + '자로 길어요 · 일부 앱에서 잘릴 수 있어요';
}

/**
 * 핀들이 한 동네에 몰려 있을 때만 그 동네 이름을 씁니다.
 * (여러 동네에 흩어져 있으면 '내 릴스 맛집 지도' 가 맞습니다)
 */
export function dominantArea(pins) {
  const list = realPins(pins);
  if (!list.length) return '';
  const counts = {};
  list.forEach((pin) => {
    const area = String((pin && pin.area) || '').trim();
    if (area) counts[area] = (counts[area] || 0) + 1;
  });
  const ranked = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
  if (!ranked.length) return '';
  return counts[ranked[0]] * 2 >= list.length ? ranked[0] : '';
}

/** 공유와 함께 보여 줄 짧은 문구 */
export function shareMessage(pins, options = {}) {
  const list = realPins(pins);
  const area = dominantArea(list);
  const title = options.title || (area ? '내 ' + area + ' 릴스 지도' : '내 릴스 맛집 지도');
  return title + ' · ' + list.length + '곳';
}

/**
 * `?share=…` 또는 `#share=…` 문자열/주소에서 공유 지도를 읽습니다.
 * @param {string} searchOrUrl
 * @returns {{pins:Array<object>, count:number}|null}
 */
export function parseShareFromUrl(searchOrUrl) {
  const detail = parseShareFromUrlDetailed(searchOrUrl);
  if (detail.status === 'none' || detail.status === 'invalid') return null;
  return { pins: detail.pins, count: detail.count, version: detail.version };
}

/** v2.53 — `?share=` 를 상태(none/ok/partial/invalid)와 함께 읽습니다 */
export function parseShareFromUrlDetailed(searchOrUrl) {
  const text = String(searchOrUrl || '');
  if (!text) return { status: 'none', pins: [], count: 0, version: 0 };
  const m = text.match(new RegExp('[?&#]' + SHARE_PARAM + '=([A-Za-z0-9_\\-%.]+)'));
  if (!m) return { status: 'none', pins: [], count: 0, version: 0 };
  let code = m[1];
  try {
    code = decodeURIComponent(code);
  } catch (e) {
    /* 이미 풀린 값 */
  }
  return decodeSharePinsDetailed(code);
}

/** 브라우저 주소창에서 공유 지도 읽기 (SSR·네이티브에서는 null) */
export function readShareFromLocation() {
  try {
    if (typeof window === 'undefined' || !window.location) return null;
    return parseShareFromUrl(String(window.location.search || '') + String(window.location.hash || ''));
  } catch (e) {
    return null;
  }
}

/** v2.53 — 브라우저 주소창의 `?share=` 를 상태와 함께 읽기 (SSR·네이티브에서는 status 'none') */
export function readShareFromLocationDetailed() {
  try {
    if (typeof window === 'undefined' || !window.location) return { status: 'none', pins: [], count: 0, version: 0 };
    return parseShareFromUrlDetailed(String(window.location.search || '') + String(window.location.hash || ''));
  } catch (e) {
    return { status: 'none', pins: [], count: 0, version: 0 };
  }
}

/**
 * v2.54 — 짧은 공유 링크 만들기 — `https://<origin>/?s=<id>` (약 42자)
 * @param {string} id
 * @param {{origin?:string}} [options]
 */
export function buildShortShareUrl(id, options = {}) {
  const origin = String(options.origin || currentOrigin()).replace(/\/+$/, '');
  return origin + '/?' + SHORT_SHARE_PARAM + '=' + encodeURIComponent(String(id == null ? '' : id).trim());
}

/**
 * v2.54 — `?s=<id>` · `#s=<id>` 주소/문자열에서 짧은 공유 id 를 읽습니다.
 * **파라미터가 있으면** 그 값을(모양이 틀려도) 돌려주고, 없으면 '' 입니다.
 * (모양 검사는 서버를 부르기 전에 `SHORT_SHARE_ID_PATTERN` 으로 합니다)
 * @param {string} searchOrUrl
 * @returns {string}
 */
export function parseShortShareFromUrl(searchOrUrl) {
  const text = String(searchOrUrl || '');
  if (!text) return '';
  const m = text.match(new RegExp('[?&#]' + SHORT_SHARE_PARAM + '=([^&#]*)'));
  if (!m) return '';
  let value = m[1];
  try {
    value = decodeURIComponent(value);
  } catch (e) {
    /* 이미 풀린 값 */
  }
  return String(value || '').trim();
}

/** v2.54 — 브라우저 주소창에서 짧은 공유 id 읽기 (SSR·네이티브에서는 '') */
export function readShortShareIdFromLocation() {
  try {
    if (typeof window === 'undefined' || !window.location) return '';
    return parseShortShareFromUrl(String(window.location.search || '') + String(window.location.hash || ''));
  } catch (e) {
    return '';
  }
}

/**
 * v2.54 — 내 핀 → 서버(`reelpin_share_map`)에 보낼 장소 배열.
 *   · **허용 필드만** 담습니다: name · category · area · lat · lng · placeUrl · placeUrlLabel ·
 *     naverPlaceId · phone · address · visited · visitedAt · memo (SQL 화이트리스트와 같음)
 *   · 좌표가 없는 핀은 지도에 못 올리므로 뺍니다 (기존 링크 인코더와 같은 규칙).
 *   · 최대 500곳.
 */
export function encodeSharedPlaces(pins, options = {}) {
  const cap = Number(options.max) > 0 ? Math.min(Number(options.max), SHORT_SHARE_MAX_PINS) : SHORT_SHARE_MAX_PINS;
  const list = realPins(pins).slice(0, cap);
  const out = [];
  list.forEach((pin) => {
    const name = clampText(pin.name, SHARE_FIELD_MAX.name);
    if (!name) return;
    if (pin.lat === null || pin.lat === '' || pin.lng === null || pin.lng === '') return;
    const lat = Number(pin.lat);
    const lng = Number(pin.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return;
    out.push({
      name,
      category: clampText(pin.category, SHARE_FIELD_MAX.category),
      area: clampText(pin.area, SHARE_FIELD_MAX.area),
      lat,
      lng,
      placeUrl: clampText(pin.placeUrl, SHARE_FIELD_MAX.placeUrl),
      placeUrlLabel: clampText(pin.placeUrlLabel, SHARE_FIELD_MAX.placeUrlLabel),
      naverPlaceId: String(pin.naverPlaceId == null ? '' : pin.naverPlaceId).replace(/\D/g, '').slice(0, 20),
      phone: clampText(pin.phone, SHARE_FIELD_MAX.phone),
      address: clampText(pin.address, SHARE_FIELD_MAX.address),
      visited: pin.visited === true,
      visitedAt: clampText(pin.visitedAt, SHARE_FIELD_MAX.visitedAt),
      memo: clampText(pin.memo, SHARE_FIELD_MAX.memo),
    });
  });
  return out;
}

/**
 * v2.54 — 서버(`reelpin_shared_map`)가 돌려준 places 배열 → 화면이 쓰는 공유 핀.
 *   기존 `?share=r2-` 링크의 `decodePinTuple` 과 **같은 모양**이라 미리보기·칩 카운트·목록·
 *   `내 지도에 모두 추가` 가 그대로 동작합니다.
 */
export function pinsFromSharedPlaces(places) {
  const list = Array.isArray(places) ? places : [];
  const pins = [];
  list.forEach((item) => {
    if (!item || typeof item !== 'object') return;
    const name = clampText(item.name, SHARE_FIELD_MAX.name);
    if (!name) return;
    if (item.lat === null || item.lat === '' || item.lat === undefined) return;
    if (item.lng === null || item.lng === '' || item.lng === undefined) return;
    const lat = Number(item.lat);
    const lng = Number(item.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return;
    pins.push({
      id: 'share-' + pins.length,
      name,
      category: clampText(item.category, SHARE_FIELD_MAX.category) || '맛집',
      area: clampText(item.area, SHARE_FIELD_MAX.area),
      lat,
      lng,
      placeUrl: clampText(item.placeUrl, SHARE_FIELD_MAX.placeUrl),
      placeUrlLabel: clampText(item.placeUrlLabel, SHARE_FIELD_MAX.placeUrlLabel),
      naverPlaceId: String(item.naverPlaceId == null ? '' : item.naverPlaceId).replace(/\D/g, ''),
      phone: clampText(item.phone, SHARE_FIELD_MAX.phone),
      address: clampText(item.address, SHARE_FIELD_MAX.address) || '주소 미확인',
      menuTags: [],
      providers: [],
      platform: 'share',
      sourceUrl: '',
      note: '공유받은 맛집 지도',
      visited: item.visited === true,
      visitedAt: '',
      memo: clampText(item.memo, SHARE_FIELD_MAX.memo),
      shared: true,
    });
  });
  return pins;
}

/**
 * 공유를 마친 뒤 주소창에서 `share`·`s` 파라미터만 지웁니다. (새로고침해도 배너가 다시 뜨지 않게)
 * v2.54 — 짧은 공유 링크(`?s=`)도 함께 지웁니다.
 * @returns {boolean} 주소를 바꿨는지
 */
export function clearShareFromLocation() {
  try {
    if (typeof window === 'undefined' || !window.history || !window.location) return false;
    const url = new URL(window.location.href);
    let changed = false;
    if (url.searchParams.has(SHARE_PARAM)) {
      url.searchParams.delete(SHARE_PARAM);
      changed = true;
    }
    if (url.searchParams.has(SHORT_SHARE_PARAM)) {
      url.searchParams.delete(SHORT_SHARE_PARAM);
      changed = true;
    }
    if (!changed) return false;
    window.history.replaceState(null, '', url.pathname + (url.search || '') + url.hash);
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * 이 브라우저가 공유 시트(navigator.share)를 지원하는지.
 *
 * v2.46 — `navigator.share`가 **있기만** 하면 지원으로 보던 것이 데스크톱 크롬에서
 * '지도 공유하기'가 아무 반응 없던 원인이었습니다. 실제로 이 자료를 공유할 수 있는지
 * `navigator.canShare`로 먼저 물어보고, 물어볼 수 없으면 share 가 있는지만 봅니다.
 * @param {{title?:string,text?:string,url?:string}} [data]
 */
export function canNativeShare(data) {
  try {
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return false;
    if (typeof navigator.canShare === 'function') {
      const probe = data && typeof data === 'object' ? data : { url: 'https://reelpin.vercel.app/' };
      try {
        return !!navigator.canShare(probe);
      } catch (e) {
        return false;
      }
    }
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * 공유 시트 열기 — 사용자가 취소하면 { cancelled:true } 로 돌아옵니다. (예외는 던지지 않음)
 *
 * v2.46 — 예전에는 `NotAllowedError`(브라우저가 공유를 거부/차단)까지 '사용자가 취소'로
 * 묶어 조용히 끝냈습니다. 이제 **AbortError(진짜 취소)** 만 취소로 보고, 그 밖의 실패는
 * { shared:false, cancelled:false } 로 돌려 호출한 쪽이 클립보드 복사 + 토스트로 넘어갑니다.
 * @returns {Promise<{shared:boolean, cancelled?:boolean, unsupported?:boolean}>}
 */
export async function nativeShare(url, options = {}) {
  const payload = {
    title: options.title || '릴스핀 — 내 맛집 지도',
    text: options.text || '',
    url,
  };
  if (!canNativeShare(payload)) return { shared: false, unsupported: true };
  try {
    await navigator.share(payload);
    return { shared: true };
  } catch (e) {
    const aborted = !!e && e.name === 'AbortError';
    return { shared: false, cancelled: aborted, unsupported: !aborted };
  }
}
