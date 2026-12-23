/**
 * src/services/sharedMaps.js — v2.54 🔗 짧은 공유 링크 (?s=<id>, 약 42자) DB 접속
 * ─────────────────────────────────────────────────────────────
 * 지도 전체를 URL 에 넣던 `?share=r2-…` 링크는 66곳이면 14,508자 — iOS 사파리 주소창
 * (4,096자)과 일부 메신저에서 잘렸습니다(2026-12-23 제보).
 * 이제 공유할 때 서버에 스냅샷을 저장하고 짧은 id 를 받아
 *
 *   https://reelpin.vercel.app/?s=<12자>     ← 총 42자
 *
 * 링크를 건넵니다. 서버가 없거나(설정 없음) · 오프라인 · SQL 미적용 · 실패 · 시간 초과면
 * `resolveShareLink` 가 **기존 `?share=r2-…` 링크로 조용히 대체**합니다 — 사용자에게 중단이 없습니다.
 *
 * 앱이 부르는 공개 함수 두 개 (supabase/shared-maps.sql · security definer)
 *   reelpin_share_map(p_places jsonb) → 짧은 id (text)
 *   reelpin_shared_map(p_id text)     → places 배열 (jsonb) · 없거나 만료면 null
 *
 * 보안
 *   · 앱은 **anon(publishable) 키 + RLS/security definer 함수** 로만 동작합니다.
 *     `service_role` 키는 쓰지 않습니다.
 *   · 보내는 필드는 허용 목록만: 이름·분류·동네·좌표·매장 URL·네이버 placeId·전화·주소·
 *     가봤어요·방문 시각·한줄 메모 (화면의 `encodeSharedPlaces` 가 먼저 다듬고, DB 도 다시 거릅니다).
 *
 * 준비물: `supabase/shared-maps.sql` 을 Supabase SQL Editor 에서 한 번 실행해 두면 됩니다.
 */
import { isSupabaseConfigured, loadSupabaseConfig, supabase } from './supabase';
import {
  SHORT_SHARE_ID_PATTERN,
  SHORT_SHARE_NOT_FOUND_MESSAGE,
  buildShareUrl,
  buildShortShareUrl,
  encodeSharedPlaces,
  pinsFromSharedPlaces,
  shareUrlLengthWarning,
} from '../utils/shareMap';

export const SHARED_MAPS_RPC = {
  create: 'reelpin_share_map',
  read: 'reelpin_shared_map',
};

/** 짧은 링크 RPC 를 기다리는 최대 시간 — 넘으면 기존 링크로 대체합니다 */
export const SHORT_SHARE_TIMEOUT_MS = 6000;

const NETWORK_MESSAGE = '네트워크가 불안정해요. 잠시 뒤 다시 시도해 주세요.';
const NOT_READY_MESSAGE = '짧은 공유 링크 서버가 아직 켜지지 않았어요.';
const SCHEMA_MISSING_MESSAGE = '짧은 공유 링크 DB 가 아직 준비되지 않았어요 (supabase/shared-maps.sql).';

/** 클라이언트를 고릅니다. 웹은 Supabase 설정(`/api/auth-config`)을 늦게 받아오므로 먼저 기다립니다. */
function resolveClient(client) {
  if (client) return client;
  if (!isSupabaseConfigured()) return null;
  try {
    return supabase();
  } catch (e) {
    return null;
  }
}

/** Supabase 오류 → 사람이 읽는 한국어 (키·본문은 담지 않음) */
export function friendlySharedMapError(error) {
  const code = String((error && (error.code || error.error)) || '');
  const message = String((error && (error.message || error.details)) || '');
  if (code === 'PGRST202' || /could not find the function|does not exist|schema cache/i.test(message)) {
    return SCHEMA_MISSING_MESSAGE;
  }
  if (code === '42501' || /permission denied|row-level security/i.test(message)) {
    return '권한이 없어 처리하지 못했어요.';
  }
  if (code === '22023' || /required|invalid|too many|must be an array/i.test(message)) {
    return '공유할 장소를 다시 확인해 주세요.';
  }
  return NETWORK_MESSAGE;
}

/** 제한 시간을 두고 Promise 를 기다립니다. 넘으면 `{ timedOut: true }` */
function withTimeout(promise, ms) {
  const limit = Number(ms) > 0 ? Number(ms) : SHORT_SHARE_TIMEOUT_MS;
  let timer = null;
  return new Promise((resolve) => {
    timer = setTimeout(() => resolve({ timedOut: true }), limit);
    Promise.resolve(promise)
      .then((value) => resolve({ value }))
      .catch((error) => resolve({ error }));
  });
}

/** `reelpin_share_map` 응답에서 id 만 꺼냅니다. (text 그대로 오거나 `{ id }` 로 올 수 있음) */
function extractShareId(data) {
  if (typeof data === 'string') return data.trim();
  if (data && typeof data === 'object') {
    const value = data.id || data.shareId || data.share_id || '';
    return String(value || '').trim();
  }
  return '';
}

/**
 * v2.54 — 짧은 공유 링크 만들기 (RPC `reelpin_share_map`).
 *   성공 → `{ ok:true, id, url:'https://reelpin.vercel.app/?s=<id>', placeCount }`
 *   실패 → `{ ok:false, message, error? }`  (호출부는 기존 `?share=r2-` 링크로 대체)
 */
export async function createShortShareLink(pins, options = {}) {
  const places = encodeSharedPlaces(pins);
  if (!places.length) return { ok: false, message: '공유할 핀이 아직 없어요' };
  if (!options.client) await loadSupabaseConfig();
  const client = resolveClient(options.client);
  if (!client) return { ok: false, message: NOT_READY_MESSAGE };

  try {
    const call = Promise.resolve(
      client.rpc(SHARED_MAPS_RPC.create, { p_places: places })
    );
    const raced = await withTimeout(call, options.timeoutMs);
    if (raced.timedOut) return { ok: false, message: NETWORK_MESSAGE };
    if (raced.error) return { ok: false, message: friendlySharedMapError(raced.error), error: raced.error };
    const result = raced.value || {};
    if (result.error) return { ok: false, message: friendlySharedMapError(result.error), error: result.error };
    const id = extractShareId(result.data);
    if (!SHORT_SHARE_ID_PATTERN.test(id)) {
      return { ok: false, message: '짧은 공유 링크를 만들지 못했어요.' };
    }
    return {
      ok: true,
      id,
      url: buildShortShareUrl(id, { origin: options.origin }),
      placeCount: places.length,
    };
  } catch (e) {
    return { ok: false, message: NETWORK_MESSAGE, error: e };
  }
}

/**
 * v2.54 — 공유 링크(`?s=<id>`)로 받은 지도 읽기 (RPC `reelpin_shared_map`).
 *   성공 → `{ ok:true, pins, places, count }`
 *   없는 id · 만료된 id · 잘못된 id · 실패 → `{ ok:false, pins:[], message }`
 */
export async function fetchSharedMap(id, options = {}) {
  const rawId = String(id == null ? '' : id).trim();
  if (!SHORT_SHARE_ID_PATTERN.test(rawId)) {
    return { ok: false, pins: [], places: [], count: 0, message: SHORT_SHARE_NOT_FOUND_MESSAGE };
  }
  if (!options.client) await loadSupabaseConfig();
  const client = resolveClient(options.client);
  if (!client) return { ok: false, pins: [], places: [], count: 0, message: NOT_READY_MESSAGE };

  try {
    const call = Promise.resolve(client.rpc(SHARED_MAPS_RPC.read, { p_id: rawId }));
    const raced = await withTimeout(call, options.timeoutMs);
    if (raced.timedOut) {
      return { ok: false, pins: [], places: [], count: 0, message: NETWORK_MESSAGE };
    }
    if (raced.error) {
      return { ok: false, pins: [], places: [], count: 0, message: friendlySharedMapError(raced.error), error: raced.error };
    }
    const result = raced.value || {};
    if (result.error) {
      return { ok: false, pins: [], places: [], count: 0, message: friendlySharedMapError(result.error), error: result.error };
    }
    const places = Array.isArray(result.data) ? result.data : [];
    const pins = pinsFromSharedPlaces(places);
    if (!pins.length) {
      return { ok: false, pins: [], places: places, count: 0, message: SHORT_SHARE_NOT_FOUND_MESSAGE };
    }
    return { ok: true, pins, places, count: pins.length, message: '' };
  } catch (e) {
    return { ok: false, pins: [], places: [], count: 0, message: NETWORK_MESSAGE, error: e };
  }
}

/**
 * v2.54 — 공유 버튼이 쓰는 한 줄 진입점.
 *   ① `reelpin_share_map` RPC 로 짧은 링크(`?s=<id>`)를 먼저 만듭니다.
 *   ② 실패(오프라인 · 설정 없음 · SQL 미적용 · 시간 초과)하면 기존 `?share=r2-…` 링크로
 *      **조용히 대체**합니다. `lengthNote` 는 기존 링크가 4,096자를 넘을 때만 나옵니다.
 * @returns {Promise<{url:string, short:boolean, id:string, placeCount:number, lengthNote:string, fallbackReason:string}>}
 */
export async function resolveShareLink(pins, options = {}) {
  const short = await createShortShareLink(pins, options);
  if (short.ok && short.url) {
    return {
      url: short.url,
      short: true,
      id: short.id,
      placeCount: short.placeCount,
      lengthNote: '',
      fallbackReason: '',
    };
  }
  const url = buildShareUrl(pins, options);
  return {
    url,
    short: false,
    id: '',
    placeCount: Array.isArray(pins) ? pins.length : 0,
    lengthNote: shareUrlLengthWarning(url),
    fallbackReason: short.message || '',
  };
}
