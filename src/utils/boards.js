/**
 * utils/boards.js — v2.50.0 🤝 공동 컬렉션(보드) · 🗳️ 맛집 투표
 * ─────────────────────────────────────────────────────────────
 * 상훈 님 요청(고도화 4번): "친구·연인과 공동 컬렉션 & 맛집 투표"
 *   → 저장한 핀을 **모임/테마 보드**로 묶어 링크·코드로 건네고,
 *     보드에 들어온 사람들이 장소마다 👍 한 표를 눌러 **득표 순위**를 정합니다.
 *
 * 이 파일은 **순수 자바스크립트**입니다(react-native·storage·네트워크 없음).
 *   · 화면(BoardSheet·CollectionsScreen), 저장(storage.js), 서버(services/boards.js),
 *     App 이 같은 규칙을 씁니다. Node 테스트(test/boards-test.jsx)가 그대로 불러 검사합니다.
 *
 * 보드 한 개의 모양
 *   {
 *     id: 'board-…',          // 이 기기에서 쓰는 키 (서버 id 와 별개)
 *     shareId: 'uuid' | '',   // 서버에 올라간 보드 id — '' 이면 아직 이 기기에만 있음
 *     code: 'K7M2QP',         // 참여 코드 6자리 (친구에게 불러 주는 값)
 *     title, desc, emoji, color,
 *     ownerNick: '상훈',
 *     places: [{ key, name, category, area, address, lat, lng }, …],  // 담은 순서 유지
 *     votes: [{ placeKey, voterId, nick, at }, …],                   // (장소, 투표자) 한 표
 *     sourceCollectionId: 'col-…' | '',
 *     createdAt, updatedAt,
 *   }
 *
 * 규칙 요약
 *   · 한 사람은 한 장소에 **한 표** — 같은 곳을 다시 누르면 취소됩니다.
 *   · 순위는 **득표수 내림차순**, 같으면 **보드에 담은 순서** 그대로 (결정적 — 기기마다 같은 순서).
 *   · 장소 키는 이름 + 좌표의 해시라, 다른 기기에서 같은 곳을 담아도 **같은 키**가 나옵니다.
 *     (그래야 서버에 모인 표가 장소에 정확히 붙습니다)
 */

export const BOARD_CODE_LENGTH = 6;
/**
 * 참여 코드 글자 — 헷갈리는 `I` `O` `0` `1` 을 뺀 32글자.
 * (전화로 불러 주거나 손으로 적어도 틀리지 않게. 32^6 ≈ 10억 가지)
 */
export const BOARD_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const BOARD_TITLE_MAX = 28;
export const BOARD_DESC_MAX = 40;
export const BOARD_NICK_MAX = 12;
export const BOARD_MAX_PLACES = 40;
/** 투표 독려 문구에 쓰는 목표 인원 (서버 제한은 아님) */
export const BOARD_VOTE_TARGET = 5;
/** '상위 득표로 코스 짜기' 에 담는 곳 — 동선 코스 최대(5곳)와 같은 값 */
export const BOARD_ROUTE_MAX = 5;

export const BOARD_PARAM = 'board';

function clampText(value, max) {
  return String(value == null ? '' : value)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

function coordOrNull(value, limit) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  if (!Number.isFinite(num) || Math.abs(num) > limit) return null;
  return num;
}

/** 문자열 → 32비트 해시(FNV-1a)의 base36 — 장소 키·보드 id 에 씁니다. */
export function hash36(text) {
  const source = String(text == null ? '' : text);
  let hash = 2166136261 >>> 0;
  for (let i = 0; i < source.length; i += 1) {
    hash ^= source.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash.toString(36);
}

// ── 참여 코드 ─────────────────────────────────────────────────
/** 무작위 코드 한 개 — `rand()` 는 0 이상 1 미만 (테스트에서 고정값을 넣습니다) */
export function newBoardCode(rand = Math.random) {
  const pick = typeof rand === 'function' ? rand : Math.random;
  let out = '';
  for (let i = 0; i < BOARD_CODE_LENGTH; i += 1) {
    const value = Number(pick());
    const index = Math.floor((Number.isFinite(value) ? Math.min(Math.max(value, 0), 0.999999) : 0) * BOARD_CODE_ALPHABET.length);
    out += BOARD_CODE_ALPHABET[index];
  }
  return out;
}

/**
 * 사람이 적은 코드 다듬기 — 소문자·공백·`-` 를 받아 줍니다.
 * 형식이 아니면 `''` (화면은 "코드는 영문·숫자 6자리" 로 안내)
 */
export function normalizeBoardCode(raw) {
  const text = String(raw == null ? '' : raw)
    .toUpperCase()
    .replace(/[\s-]/g, '');
  if (text.length !== BOARD_CODE_LENGTH) return '';
  for (const ch of text) {
    if (BOARD_CODE_ALPHABET.indexOf(ch) < 0) return '';
  }
  return text;
}

export function isValidBoardCode(raw) {
  return normalizeBoardCode(raw) !== '';
}

/** 보드 링크 — 기존 공유 링크(`/?col=`)와 같은 모양의 `/?board=CODE` */
export function buildBoardLink(code, origin = '') {
  const key = normalizeBoardCode(code);
  if (!key) return '';
  const base = String(origin || '').replace(/\/+$/, '');
  return base + '/?' + BOARD_PARAM + '=' + encodeURIComponent(key);
}

/** 주소(검색어+해시)에서 `?board=` 값만 */
export function parseBoardParam(search) {
  const text = String(search == null ? '' : search);
  if (!text) return '';
  const match = new RegExp('[?&]' + BOARD_PARAM + '=([^&#]+)').exec(text);
  if (!match) return '';
  try {
    return normalizeBoardCode(decodeURIComponent(match[1]));
  } catch (e) {
    return normalizeBoardCode(match[1]);
  }
}

/** 지금 주소창의 `?board=` (웹 전용 · SSR 안전) */
export function readBoardFromLocation() {
  try {
    if (typeof window === 'undefined' || !window.location) return '';
    return parseBoardParam(String(window.location.search || '') + String(window.location.hash || ''));
  } catch (e) {
    return '';
  }
}

/** 링크를 열어 참여한 뒤 주소창에서 `?board=` 를 지웁니다 (새로고침해도 시트가 다시 뜨지 않게) */
export function clearBoardFromLocation() {
  try {
    if (typeof window === 'undefined' || !window.history || !window.location) return false;
    const url = new URL(window.location.href);
    if (!url.searchParams.has(BOARD_PARAM)) return false;
    url.searchParams.delete(BOARD_PARAM);
    const next = url.pathname + (url.search ? url.search : '') + (url.hash || '');
    window.history.replaceState({}, '', next);
    return true;
  } catch (e) {
    return false;
  }
}

// ── 장소 ────────────────────────────────────────────────────
/**
 * 장소 키 — 이름(공백 정리·소문자) + 좌표(소수 5자리).
 * 좌표가 없으면 순서를 섞어 다른 기기에서도 같은 자리면 같은 키가 되게 합니다.
 */
export function boardPlaceKey(place, index = 0) {
  const name = String((place && place.name) || '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
  if (!name) return '';
  const lat = coordOrNull(place && place.lat, 90);
  const lng = coordOrNull(place && place.lng, 180);
  const where = lat !== null && lng !== null ? lat.toFixed(5) + ',' + lng.toFixed(5) : 'x' + Number(index || 0);
  return 'p' + hash36(name + '|' + where);
}

/** 장소 하나를 보드에 담을 모양으로 다듬기 — 이름이 없으면 null */
export function normalizeBoardPlace(raw, index = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const name = clampText(raw.name, 80);
  if (!name) return null;
  const given = String(raw.key == null ? '' : raw.key).trim().toLowerCase();
  const key = /^[a-z0-9-]{3,40}$/.test(given) ? given : boardPlaceKey({ ...raw, name }, index);
  if (!key) return null;
  return {
    key,
    name,
    category: clampText(raw.category, 20),
    area: clampText(raw.area, 40),
    address: clampText(raw.address, 160),
    lat: coordOrNull(raw.lat, 90),
    lng: coordOrNull(raw.lng, 180),
  };
}

/** 장소 목록 — 키 중복은 첫 번째만, 최대 BOARD_MAX_PLACES 곳 */
export function normalizeBoardPlaces(list) {
  const out = [];
  const seen = new Set();
  (Array.isArray(list) ? list : []).forEach((raw, index) => {
    const place = normalizeBoardPlace(raw, index);
    if (!place || seen.has(place.key)) return;
    seen.add(place.key);
    out.push(place);
  });
  return out.slice(0, BOARD_MAX_PLACES);
}

// ── 투표 ────────────────────────────────────────────────────
/** 투표자 — 기기가 만든 임의 id + 표시 이름. 이름이 없으면 투표할 수 없습니다. */
export function normalizeVoter(voter) {
  if (!voter || typeof voter !== 'object') return null;
  const id = String(voter.id == null ? '' : voter.id).trim();
  const nick = clampText(voter.nick, BOARD_NICK_MAX);
  if (!/^[A-Za-z0-9-]{8,64}$/.test(id)) return null;
  if (!nick) return null;
  return { id, nick };
}

export function normalizeVote(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const placeKey = String(raw.placeKey == null ? '' : raw.placeKey).trim().toLowerCase();
  const voterId = String(raw.voterId == null ? '' : raw.voterId).trim();
  if (!placeKey || !voterId) return null;
  return {
    placeKey,
    voterId,
    nick: clampText(raw.nick, BOARD_NICK_MAX),
    at: String(raw.at || raw.createdAt || ''),
  };
}

/** 표 목록 — (장소, 투표자) 한 쌍은 하나만 (뒤에 온 값이 이름을 갱신) */
export function normalizeVotes(list) {
  const byKey = new Map();
  (Array.isArray(list) ? list : []).forEach((raw) => {
    const vote = normalizeVote(raw);
    if (!vote) return;
    byKey.set(vote.placeKey + '|' + vote.voterId, vote);
  });
  return Array.from(byKey.values());
}

/** 이 보드에 이 사람이 이 장소에 표를 줬는가 */
export function hasBoardVote(board, placeKey, voterId) {
  const key = String(placeKey == null ? '' : placeKey).trim().toLowerCase();
  const voter = String(voterId == null ? '' : voterId).trim();
  if (!key || !voter) return false;
  return normalizeVotes(board && board.votes).some((v) => v.placeKey === key && v.voterId === voter);
}

/**
 * 👍 투표 / 취소 (한 사람 한 표).
 * @returns {{ok:boolean, voted?:boolean, board?:object, message?:string}}
 */
export function toggleBoardVote(board, placeKey, voter, now = new Date().toISOString()) {
  if (!board) return { ok: false, message: '보드를 찾지 못했어요' };
  const key = String(placeKey == null ? '' : placeKey).trim().toLowerCase();
  const places = normalizeBoardPlaces(board.places);
  if (!key || !places.some((p) => p.key === key)) {
    return { ok: false, message: '이 보드에 없는 장소예요' };
  }
  const who = normalizeVoter(voter);
  if (!who) return { ok: false, message: '닉네임을 먼저 적어 주세요' };

  const votes = normalizeVotes(board.votes);
  const had = votes.some((v) => v.placeKey === key && v.voterId === who.id);
  const nextVotes = had
    ? votes.filter((v) => !(v.placeKey === key && v.voterId === who.id))
    : votes.concat([{ placeKey: key, voterId: who.id, nick: who.nick, at: now }]);

  return {
    ok: true,
    voted: !had,
    board: { ...board, places, votes: nextVotes, updatedAt: now },
  };
}

/**
 * 득표 순위 — 득표수 내림차순, 같으면 담은 순서.
 * @returns {Array<{key,place,count,voters:string[],mine:boolean,rank:number,top:boolean}>}
 */
export function boardVoteRows(board, voterId = '') {
  const places = normalizeBoardPlaces(board && board.places);
  const mine = String(voterId == null ? '' : voterId).trim();
  const rows = places.map((place, index) => ({
    key: place.key,
    place,
    index,
    count: 0,
    voters: [],
    mine: false,
  }));
  const byKey = new Map(rows.map((row) => [row.key, row]));
  normalizeVotes(board && board.votes).forEach((vote) => {
    const row = byKey.get(vote.placeKey);
    if (!row) return;
    row.count += 1;
    row.voters.push(vote.nick || '익명');
    if (mine && vote.voterId === mine) row.mine = true;
  });
  rows.sort((a, b) => b.count - a.count || a.index - b.index);
  rows.forEach((row, index) => {
    row.rank = index + 1;
    row.top = row.rank === 1 && row.count > 0;
  });
  return rows;
}

export function boardVoteTotal(board) {
  return normalizeVotes(board && board.votes).length;
}

/** 참여자 수 — 표를 한 번이라도 남긴 서로 다른 사람 */
export function boardVoterCount(board) {
  const ids = new Set();
  normalizeVotes(board && board.votes).forEach((vote) => ids.add(vote.voterId));
  return ids.size;
}

/** 상위 득표 장소의 키 — 표가 있는 곳만, 2곳 이상일 때만 코스를 제안합니다. */
export function boardTopKeys(board, max = BOARD_ROUTE_MAX) {
  const rows = boardVoteRows(board).filter((row) => row.count > 0);
  if (rows.length < 2) return [];
  return rows.slice(0, Math.max(2, max)).map((row) => row.key);
}

/** 서버 상태와 내 기기 표를 합치기 — 서버가 기준, 아직 못 올린 **내 표**는 남깁니다. */
export function mergeBoardVotes(localVotes, remoteVotes, myVoterId = '') {
  const remote = normalizeVotes(remoteVotes);
  const mine = String(myVoterId == null ? '' : myVoterId).trim();
  const seen = new Set(remote.map((v) => v.placeKey + '|' + v.voterId));
  const pending = normalizeVotes(localVotes).filter(
    (v) => mine && v.voterId === mine && !seen.has(v.placeKey + '|' + v.voterId)
  );
  return remote.concat(pending);
}

// ── 보드 ────────────────────────────────────────────────────
function localBoardId(raw, shareId, code) {
  const given = String((raw && raw.id) || '').trim();
  if (/^board-/.test(given)) return given;
  if (shareId) return 'board-' + shareId;
  if (code) return 'board-' + code.toLowerCase();
  return 'board-' + hash36(given + '|' + Date.now());
}

/** 저장값·서버 응답 → 안전한 보드. 제목이나 장소가 없으면 null (목록에서 조용히 빠짐) */
export function normalizeBoard(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const places = normalizeBoardPlaces(raw.places);
  if (!places.length) return null;
  const title = clampText(raw.title != null ? raw.title : raw.name, BOARD_TITLE_MAX);
  if (!title) return null;
  const shareId = String(raw.shareId || '').trim();
  const code = normalizeBoardCode(raw.code) || '';
  return {
    id: localBoardId(raw, shareId, code),
    shareId,
    code,
    title,
    desc: clampText(raw.desc != null ? raw.desc : raw.description, BOARD_DESC_MAX),
    emoji: (Array.from(String(raw.emoji || '🗳️').trim() || '🗳️').slice(0, 2).join('')) || '🗳️',
    color: /^#[0-9a-fA-F]{6}$/.test(String(raw.color || '')) ? String(raw.color) : '#0D9488',
    ownerNick: clampText(raw.ownerNick, BOARD_NICK_MAX),
    places,
    votes: normalizeVotes(raw.votes),
    sourceCollectionId: String(raw.sourceCollectionId || ''),
    createdAt: String(raw.createdAt || ''),
    updatedAt: String(raw.updatedAt || raw.createdAt || ''),
  };
}

export function normalizeBoards(list) {
  const out = [];
  const seen = new Set();
  (Array.isArray(list) ? list : []).forEach((raw) => {
    const board = normalizeBoard(raw);
    if (!board) return;
    let id = board.id;
    let n = 1;
    while (seen.has(id)) {
      id = board.id + '-' + n;
      n += 1;
    }
    seen.add(id);
    out.push({ ...board, id });
  });
  return out;
}

/**
 * 내 컬렉션 → 공동 보드. 담긴 핀을 보드 장소로 옮깁니다(메모·전화번호는 보내지 않음).
 * @returns {{ok:boolean, board?:object, message?:string}}
 */
export function boardFromCollection(collection, pins, options = {}) {
  if (!collection) return { ok: false, message: '컬렉션을 찾지 못했어요' };
  const title = clampText(options.title || collection.name, BOARD_TITLE_MAX);
  if (!title) return { ok: false, message: '보드 이름을 먼저 적어 주세요' };
  const ids = (Array.isArray(collection.pinIds) ? collection.pinIds : []).map((id) => String(id));
  // 담은 순서 그대로 — 핀 목록(pins)의 순서가 아니라 **컬렉션에 담은 순서**를 지킵니다.
  const byId = new Map((Array.isArray(pins) ? pins : []).filter((pin) => pin && pin.id).map((pin) => [String(pin.id), pin]));
  const places = normalizeBoardPlaces(ids.map((id) => byId.get(id)).filter(Boolean));
  if (!places.length) {
    return { ok: false, message: '이 컬렉션에 담긴 핀이 없어요 · 먼저 핀을 담아 주세요' };
  }
  const now = options.now || new Date().toISOString();
  const code = normalizeBoardCode(options.code) || newBoardCode(options.rand || Math.random);
  const board = normalizeBoard({
    id: options.id || 'board-' + code.toLowerCase(),
    shareId: '',
    code,
    title,
    desc: options.desc != null ? options.desc : collection.desc,
    emoji: options.emoji || collection.emoji,
    color: options.color || collection.color,
    ownerNick: options.nick,
    places,
    votes: [],
    sourceCollectionId: String(collection.id || ''),
    createdAt: now,
    updatedAt: now,
  });
  if (!board) return { ok: false, message: '보드를 만들지 못했어요' };
  return { ok: true, board };
}

/** 서버가 돌려준 board jsonb → 기기 보드 (서버 id 는 shareId 로) */
export function boardFromServer(raw) {
  if (!raw || typeof raw !== 'object') return null;
  return normalizeBoard({
    id: raw.id ? 'board-' + String(raw.id) : '',
    shareId: raw.shareId || raw.id || '',
    code: raw.code,
    title: raw.title,
    desc: raw.description,
    emoji: raw.emoji,
    color: raw.color,
    ownerNick: raw.ownerNick,
    places: raw.places,
    votes: raw.votes,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  });
}

/** 같은 보드인지 — 서버 id 가 있으면 그것으로, 없으면 코드로 */
export function sameBoard(a, b) {
  if (!a || !b) return false;
  if (a.shareId && b.shareId) return a.shareId === b.shareId;
  if (a.code && b.code) return a.code === b.code;
  return false;
}

/** 목록에 보드 넣기/갱신 — 같은 보드면 새 값으로 바꾸고 맨 앞으로 */
export function upsertBoard(list, board) {
  const current = normalizeBoards(list);
  if (!board) return current;
  const next = normalizeBoard(board);
  if (!next) return current;
  return [next].concat(current.filter((item) => !sameBoard(item, next) && item.id !== next.id));
}

/** 내 목록에서만 빼기 (서버 보드는 그대로 — 링크를 가진 사람은 계속 볼 수 있음) */
export function removeBoard(list, id) {
  const current = normalizeBoards(list);
  const target = String(id || '');
  return current.filter((board) => board.id !== target);
}

/** 보드 한 줄 요약 — `3곳 · 투표 5표 · 2명 참여` */
export function boardSummary(board) {
  const places = normalizeBoardPlaces(board && board.places).length;
  const votes = boardVoteTotal(board);
  const voters = boardVoterCount(board);
  const parts = [places + '곳'];
  parts.push(votes ? '투표 ' + votes + '표' : '아직 투표 없음');
  if (voters) parts.push(voters + '명 참여');
  return parts.join(' · ');
}

/** 보드 카드의 상태 줄 — 아직 서버에 안 올라갔으면 그 사실을 먼저 알립니다 */
export function boardStatusLine(board) {
  if (!board) return '';
  if (!board.shareId) return '이 기기에만 있어요 · 링크 공유는 다시 시도';
  return boardSummary(board);
}

/** 공유 문구 — 제목 + 득표 순 장소 + 링크 */
export function boardShareText(board, url = '') {
  if (!board) return '';
  const rows = boardVoteRows(board);
  const head = (board.emoji || '🗳️') + ' ' + board.title + ' · ' + rows.length + '곳 · 투표 ' + boardVoteTotal(board) + '표';
  const lines = rows.map((row, index) => {
    const meta = [row.place.category, row.place.area].filter(Boolean).join(' · ');
    const votes = row.count ? ' 👍 ' + row.count : '';
    return index + 1 + '. ' + row.place.name + (meta ? ' (' + meta + ')' : '') + votes;
  });
  const body = [head].concat(lines).join('\n');
  const tail = url || buildBoardLink(board.code);
  return tail ? body + '\n' + tail : body;
}

/** 보드에 새 장소를 더할 때 쓰는 핀 → 장소 변환 (이미 있는 키는 빼고) */
export function placesToAdd(board, pins, pinIds) {
  const have = new Set(normalizeBoardPlaces(board && board.places).map((p) => p.key));
  const wanted = new Set((Array.isArray(pinIds) ? pinIds : []).map((id) => String(id)));
  const next = [];
  (Array.isArray(pins) ? pins : []).forEach((pin, index) => {
    if (!pin || !wanted.has(String(pin.id))) return;
    const place = normalizeBoardPlace(pin, index);
    if (!place || have.has(place.key)) return;
    have.add(place.key);
    next.push(place);
  });
  return next;
}
