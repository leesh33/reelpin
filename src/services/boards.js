/**
 * src/services/boards.js — v2.50.0 🤝 공동 보드 · 🗳️ 맛집 투표 DB 접속
 * ─────────────────────────────────────────────────────────────
 * 앱(컬렉션 탭 · 보드 시트)이 부르는 **공개 함수 4개**만 이 파일에 있습니다.
 *
 *   reelpin_board_create(...)      … 내 컬렉션을 공동 보드로 (참여 코드 발급)
 *   reelpin_board_get(code|id)     … 코드·링크로 보드 하나 읽기 (장소 + 표 전체)
 *   reelpin_board_vote(...)        … 👍 한 표 / 취소 (결과로 보드 전체를 돌려줌)
 *   reelpin_board_add_places(...)  … 보드에 장소 더 담기 (기존 키는 그대로 — 표가 사라지지 않게)
 *
 * 보안
 *   · 앱은 **anon(publishable) 키 + RLS/security definer 함수** 로만 동작합니다.
 *     `service_role` 키는 쓰지 않습니다. (supabase/collab.sql)
 *   · 보드에는 **이름·분류·동네·주소·좌표**만 담습니다 — 메모·전화번호·릴스 주소는 보내지 않습니다.
 *   · 투표자는 로그인 없이 **이 기기가 만든 임의 id + 닉네임**으로만 구분합니다.
 *   · 실패해도 앱은 멈추지 않습니다 — 보드는 기기에 남고, 화면이 '이 기기에만 있어요' 로 안내합니다.
 *
 * 준비물: `supabase/collab.sql` 을 Supabase SQL Editor 에서 한 번 실행해 두면 됩니다.
 */
import { isSupabaseConfigured, loadSupabaseConfig, supabase } from './supabase';
import { boardFromServer, normalizeBoardCode, normalizeBoardPlaces, normalizeVoter } from '../utils/boards';

export const BOARD_RPC = {
  create: 'reelpin_board_create',
  get: 'reelpin_board_get',
  vote: 'reelpin_board_vote',
  places: 'reelpin_board_add_places',
};

const NETWORK_MESSAGE = '네트워크가 불안정해요. 잠시 뒤 다시 시도해 주세요.';
const NOT_READY_MESSAGE = '공동 보드 기능이 아직 켜지지 않았어요. 잠시 뒤 다시 시도해 주세요.';
const SCHEMA_MISSING_MESSAGE = '공동 보드 DB 가 아직 준비되지 않았어요 (supabase/collab.sql).';

/** 웹은 Supabase 설정을 늦게 받아옵니다 — 호출부에서 `await loadSupabaseConfig()` 를 먼저 기다립니다. */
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
export function friendlyBoardError(error) {
  const code = String((error && (error.code || error.error)) || '');
  const message = String((error && (error.message || error.details)) || '');
  if (code === 'PGRST202' || /could not find the function|does not exist|schema cache/i.test(message)) {
    return SCHEMA_MISSING_MESSAGE;
  }
  if (code === '42501' || /permission denied|row-level security/i.test(message)) {
    return '권한이 없어 처리하지 못했어요.';
  }
  if (code === '22023' || /required|invalid|check constraint/i.test(message)) {
    return '내용을 다시 확인해 주세요.';
  }
  if (code === 'P0002' || /not found/i.test(message)) {
    return '보드를 찾지 못했어요 · 코드나 링크를 다시 확인해 주세요.';
  }
  return NETWORK_MESSAGE;
}

/** 보드 하나를 공유 가능한 모양으로 — 장소는 키·이름만 (메모·전화번호 제외) */
export function boardPlacesForServer(places) {
  return normalizeBoardPlaces(places).map((place) => ({
    key: place.key,
    name: place.name,
    category: place.category,
    area: place.area,
    address: place.address,
    lat: place.lat,
    lng: place.lng,
  }));
}

/**
 * 공동 보드 만들기 — 서버에 보드를 올리고 코드·id 를 받습니다.
 * 성공: `{ ok:true, board }` (board.shareId·code 채워짐)
 */
export async function createBoardOnServer(board, options = {}) {
  if (!board) return { ok: false, message: '보드를 찾지 못했어요' };
  const places = boardPlacesForServer(board.places);
  if (!places.length) return { ok: false, message: '보드에 담긴 장소가 없어요' };
  if (!options.client) await loadSupabaseConfig();
  const client = resolveClient(options.client);
  if (!client) return { ok: false, message: NOT_READY_MESSAGE, offline: true };

  try {
    const { data, error } = await client.rpc(BOARD_RPC.create, {
      p_title: String(board.title || ''),
      p_description: String(board.desc || ''),
      p_emoji: String(board.emoji || '🗳️'),
      p_color: String(board.color || '#0D9488'),
      p_places: places,
      p_owner_nick: String(board.ownerNick || ''),
    });
    if (error) return { ok: false, message: friendlyBoardError(error), error, offline: true };
    if (!data || data.ok === false) {
      return { ok: false, message: '보드를 만들지 못했어요. 다시 시도해 주세요.', offline: true };
    }
    const created = boardFromServer(data.board || data);
    if (!created || !created.shareId) {
      return { ok: false, message: '보드를 만들지 못했어요. 다시 시도해 주세요.', offline: true };
    }
    return { ok: true, board: { ...created, sourceCollectionId: board.sourceCollectionId || '' } };
  } catch (e) {
    return { ok: false, message: NETWORK_MESSAGE, error: e, offline: true };
  }
}

/**
 * 코드·id 로 보드 읽기 (참여하기).
 * 성공: `{ ok:true, board }` — 장소 + 지금까지의 표 전체
 */
export async function fetchBoardFromServer({ code = '', shareId = '' } = {}, options = {}) {
  const key = normalizeBoardCode(code);
  const id = String(shareId || '').trim();
  if (!key && !id) return { ok: false, board: null, message: '참여 코드를 확인해 주세요.' };
  if (!options.client) await loadSupabaseConfig();
  const client = resolveClient(options.client);
  if (!client) return { ok: false, board: null, message: NOT_READY_MESSAGE, offline: true };
  try {
    const { data, error } = await client.rpc(BOARD_RPC.get, {
      p_code: key || null,
      p_id: id || null,
    });
    if (error) return { ok: false, board: null, message: friendlyBoardError(error), error };
    if (!data || data.ok === false) {
      return { ok: false, board: null, message: '보드를 찾지 못했어요 · 코드나 링크를 다시 확인해 주세요.' };
    }
    const board = boardFromServer(data.board || data);
    if (!board) return { ok: false, board: null, message: '보드를 읽지 못했어요.' };
    return { ok: true, board, message: '' };
  } catch (e) {
    return { ok: false, board: null, message: NETWORK_MESSAGE, error: e };
  }
}

/**
 * 👍 한 표 / 취소 — 서버가 합친 뒤 **보드 전체**를 돌려줍니다.
 *   · 요청한 상태(p_voted)를 그대로 반영합니다(같은 요청을 두 번 보내도 한 표).
 */
export async function pushBoardVote({ shareId, placeKey, voterId, nick, voted = true }, options = {}) {
  const voter = normalizeVoter({ id: voterId, nick });
  if (!voter) return { ok: false, message: '닉네임을 먼저 적어 주세요' };
  const id = String(shareId || '').trim();
  if (!id) return { ok: false, message: '아직 서버에 올라가지 않은 보드예요', offline: true };
  const key = String(placeKey || '').trim().toLowerCase();
  if (!key) return { ok: false, message: '장소를 찾지 못했어요' };
  if (!options.client) await loadSupabaseConfig();
  const client = resolveClient(options.client);
  if (!client) return { ok: false, message: NOT_READY_MESSAGE, offline: true };
  try {
    const { data, error } = await client.rpc(BOARD_RPC.vote, {
      p_id: id,
      p_place_key: key,
      p_voter_id: voter.id,
      p_nick: voter.nick,
      p_voted: Boolean(voted),
    });
    if (error) return { ok: false, message: friendlyBoardError(error), error, offline: true };
    if (!data || data.ok === false) {
      return { ok: false, message: '표를 보내지 못했어요. 다시 시도해 주세요.', offline: true };
    }
    const board = boardFromServer(data.board || data);
    if (!board) return { ok: false, message: '표를 보내지 못했어요. 다시 시도해 주세요.', offline: true };
    return { ok: true, board, message: '' };
  } catch (e) {
    return { ok: false, message: NETWORK_MESSAGE, error: e, offline: true };
  }
}

/** 보드에 장소 더 담기 (기존 장소·표는 그대로) */
export async function pushBoardPlaces({ shareId, places }, options = {}) {
  const id = String(shareId || '').trim();
  if (!id) return { ok: false, message: '아직 서버에 올라가지 않은 보드예요', offline: true };
  const list = boardPlacesForServer(places);
  if (!list.length) return { ok: false, message: '더 담을 장소가 없어요' };
  if (!options.client) await loadSupabaseConfig();
  const client = resolveClient(options.client);
  if (!client) return { ok: false, message: NOT_READY_MESSAGE, offline: true };
  try {
    const { data, error } = await client.rpc(BOARD_RPC.places, { p_id: id, p_places: list });
    if (error) return { ok: false, message: friendlyBoardError(error), error, offline: true };
    if (!data || data.ok === false) {
      return { ok: false, message: '장소를 더하지 못했어요. 다시 시도해 주세요.', offline: true };
    }
    const board = boardFromServer(data.board || data);
    if (!board) return { ok: false, message: '장소를 더하지 못했어요. 다시 시도해 주세요.', offline: true };
    return { ok: true, board, message: '' };
  } catch (e) {
    return { ok: false, message: NETWORK_MESSAGE, error: e, offline: true };
  }
}
