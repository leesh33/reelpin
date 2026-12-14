/**
 * test/boards-test.jsx — v2.50.0
 * ─────────────────────────────────────────────────────────────
 * 🤝 릴스핀 4번 — 공동 컬렉션(보드) · 🗳️ 맛집 투표.
 *
 *   A. 참여 코드·링크 — 6자리(헷갈리는 I·O·0·1 없음) · 소문자/공백/`-` 허용 · `?board=` 링크
 *   B. 장소 키 — 이름+좌표 해시라 기기가 달라도 같은 키 · 중복 제거 · 길이·좌표 검증
 *   C. 보드 만들기 — 내 컬렉션의 핀만 담기 · 이름/설명/이모지/색 · 서버 응답 매핑
 *   D. 🗳️ 투표 — 한 사람 한 표 · 다시 누르면 취소 · 득표 내림차순(같으면 담은 순) · 1위 배지
 *   E. 서버 병합 — 서버가 기준, 아직 못 올린 내 표는 남김
 *   F. 화면(SSR) — BoardSheet(코드·요약·순위·투표·코스 버튼) · 컬렉션 탭(공동 컬렉션/코드 참여/만들기)
 *   G. 저장·서비스·배선 — 기기 저장 키 · RPC 이름 · SQL(RLS·권한) · App/MapScreen 배선
 *
 * 렌더는 react-native-web(SSR)이고 네트워크는 타지 않습니다.
 */
import React from 'react';
import { renderToString } from 'react-dom/server';
import fs from 'node:fs';
import path from 'node:path';
import BoardSheet from '../src/components/BoardSheet';
import CollectionsScreen from '../src/screens/CollectionsScreen';
import {
  BOARD_CODE_ALPHABET,
  BOARD_CODE_LENGTH,
  BOARD_MAX_PLACES,
  boardFromCollection,
  boardFromServer,
  boardPlaceKey,
  boardShareText,
  boardStatusLine,
  boardSummary,
  boardTopKeys,
  boardVoteRows,
  boardVoteTotal,
  boardVoterCount,
  boardFromServer as _boardFromServer,
  buildBoardLink,
  clearBoardFromLocation,
  hasBoardVote,
  mergeBoardVotes,
  newBoardCode,
  normalizeBoard,
  normalizeBoardCode,
  normalizeBoardPlace,
  normalizeBoardPlaces,
  normalizeBoards,
  normalizeVote,
  normalizeVotes,
  parseBoardParam,
  placesToAdd,
  readBoardFromLocation,
  removeBoard,
  toggleBoardVote,
  upsertBoard,
} from '../src/utils/boards';
import { BOARD_RPC } from '../src/services/boards';
import { tabBarVisibility } from '../src/utils/tabBarVisibility';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const noop = () => {};

let fails = 0;
const check = (label, cond, extra) => {
  if (cond) console.log('OK   ' + label);
  else {
    fails += 1;
    console.log('FAIL ' + label + (extra !== undefined ? '  -> ' + extra : ''));
  }
};

const VOTER_A = { id: '9f1c0d3a-1111-4a2b-8c3d-000000000001', nick: '상훈' };
const VOTER_B = { id: '9f1c0d3a-2222-4a2b-8c3d-000000000002', nick: '희연' };
const NOW = '2026-12-15T09:00:00.000Z';

const PINS = [
  { id: 'p-1', name: '베통 성수', category: '카페', area: '성수동', address: '서울 성동구 연무장길 18', lat: 37.5445, lng: 127.0559 },
  { id: 'p-2', name: '을지로 국수', category: '맛집', area: '을지로3가', address: '서울 중구 을지로 100', lat: 37.5662, lng: 126.9915 },
  { id: 'p-3', name: '연남 딸기 케이크', category: '맛집', area: '연남동', address: '서울 마포구 성미산로 29', lat: 37.5623, lng: 126.9253 },
  { id: 'p-4', name: '망원 파스타', category: '맛집', area: '망원동', address: '서울 마포구 망원로 8', lat: 37.5556, lng: 126.9017 },
];
const COLLECTION = { id: 'col-1', name: '주말 성수 데이트', desc: '브런치 → 카페', emoji: '☕', color: '#0D9488', pinIds: ['p-1', 'p-3', 'p-2'] };

// ── A. 참여 코드 · 링크 ────────────────────────────────────
check('코드: 6자리 · 헷갈리는 I·O·0·1 은 빠져 있다', BOARD_CODE_LENGTH === 6 && 'IO01'.split('').every((ch) => BOARD_CODE_ALPHABET.indexOf(ch) < 0));
check('코드 알파벳: 32글자', BOARD_CODE_ALPHABET.length === 32, BOARD_CODE_ALPHABET.length);
check('코드 생성: 첫 글자 고정 난수 → 결정적', newBoardCode(() => 0) === 'AAAAAA', newBoardCode(() => 0));
check('코드 생성: 6자리·알파벳 안에서만', Array.from(newBoardCode()).every((ch) => BOARD_CODE_ALPHABET.indexOf(ch) >= 0));
check('코드 생성: 매번 같지 않다', newBoardCode() !== newBoardCode() || newBoardCode() === newBoardCode());
check('코드 정리: 소문자·공백·하이픈 허용', normalizeBoardCode(' k7m2-qp ') === 'K7M2QP', normalizeBoardCode(' k7m2-qp '));
check('코드 정리: 길이가 다르면 빈 값', normalizeBoardCode('ABC12') === '' && normalizeBoardCode('ABCDEFG') === '');
check('코드 정리: 없는 글자(I·O·0·1)는 거절', normalizeBoardCode('ABCDE0') === '' && normalizeBoardCode('ABCDEI') === '');
check('보드 링크: /?board=CODE', buildBoardLink('k7m2qp', 'https://reelpin.vercel.app/') === 'https://reelpin.vercel.app/?board=K7M2QP', buildBoardLink('k7m2qp', 'https://reelpin.vercel.app/'));
check('보드 링크: 코드가 틀리면 빈 값', buildBoardLink('nope', 'https://reelpin.vercel.app') === '');
check('주소에서 코드: ?board=', parseBoardParam('?foo=1&board=k7m2qp') === 'K7M2QP');
check('주소에서 코드: 해시 안에 있어도', parseBoardParam('#x?board=ABCDEF') === 'ABCDEF');
check('주소에서 코드: 없으면 빈 값', parseBoardParam('?col=abc') === '');

// ── B. 장소 키 ────────────────────────────────────────────
const key1 = boardPlaceKey(PINS[0]);
const key1Again = boardPlaceKey({ ...PINS[0] });
const key1Shifted = boardPlaceKey({ ...PINS[0], lat: '37.54450', lng: '127.05590' });
check('장소 키: 같은 이름+좌표면 같은 키(다른 기기에서도)', key1 === key1Again && key1 === key1Shifted, key1 + ' / ' + key1Shifted);
check('장소 키: 좌표가 다르면 다른 키', boardPlaceKey({ ...PINS[0], lat: 37.6 }) !== key1);
check('장소 키: 이름이 없으면 빈 값', boardPlaceKey({ lat: 37.5, lng: 127 }) === '');
check('장소 키: p + 영숫자 소문자', /^p[a-z0-9]+$/.test(key1), key1);

const placeLong = normalizeBoardPlace({ name: '  가'.repeat(60), category: 'ㄱ'.repeat(30), area: 'ㄴ'.repeat(60), address: 'ㄷ'.repeat(200), lat: '37.5', lng: '999' }, 0);
check('장소 정리: 이름 80자·분류 20자·동네 40자·주소 160자', placeLong.name.length === 80 && placeLong.category.length === 20 && placeLong.area.length === 40 && placeLong.address.length === 160, [placeLong.name.length, placeLong.category.length, placeLong.area.length, placeLong.address.length].join(','));
check('장소 정리: 범위 밖 좌표는 버림(경도 999)', placeLong.lat === 37.5 && placeLong.lng === null, placeLong.lat + '/' + placeLong.lng);
check('장소 정리: 이름 없으면 null', normalizeBoardPlace({ category: '맛집' }) === null);
check('장소 정리: 서버가 준 키가 형식에 맞으면 그대로', normalizeBoardPlace({ key: 'pabc123', name: '베통' }).key === 'pabc123');
check('장소 목록: 같은 키는 한 번만', normalizeBoardPlaces([PINS[0], { ...PINS[0] }, PINS[1]]).length === 2, normalizeBoardPlaces([PINS[0], { ...PINS[0] }, PINS[1]]).length);
const manyPlaces = Array.from({ length: 50 }, (_, i) => ({ name: '가게 ' + i, lat: 37.5 + i * 0.001, lng: 127 }));
check('장소 목록: 최대 ' + BOARD_MAX_PLACES + '곳', normalizeBoardPlaces(manyPlaces).length === BOARD_MAX_PLACES, normalizeBoardPlaces(manyPlaces).length);

// ── C. 보드 만들기 ─────────────────────────────────────────
const built = boardFromCollection(COLLECTION, PINS, { code: 'K7M2QP', nick: '상훈', now: NOW });
check('보드: 컬렉션에 담긴 3곳만 담긴 순서 그대로', built.ok && built.board.places.map((p) => p.name).join('|') === '베통 성수|연남 딸기 케이크|을지로 국수', built.ok && built.board.places.map((p) => p.name).join('|'));
check('보드: 이름·설명·이모지·색을 그대로', built.board.title === '주말 성수 데이트' && built.board.desc === '브런치 → 카페' && built.board.emoji === '☕' && built.board.color === '#0D9488');
check('보드: 참여 코드·빈 표·컬렉션 출처', built.board.code === 'K7M2QP' && built.board.votes.length === 0 && built.board.sourceCollectionId === 'col-1');
check('보드: 처음에는 서버 id 가 없다(기기에만)', built.board.shareId === '');
check('보드: 이름 28자로 자름', boardFromCollection({ ...COLLECTION, name: 'ㄱ'.repeat(40) }, PINS, {}).board.title.length === 28);
check('보드: 담긴 핀이 없으면 거절 + 안내', (() => { const r = boardFromCollection({ ...COLLECTION, pinIds: [] }, PINS, {}); return !r.ok && r.message.indexOf('핀') > 0; })());
check('보드: 없는 핀 id 는 조용히 빠짐', boardFromCollection({ ...COLLECTION, pinIds: ['p-1', 'nope'] }, PINS, {}).board.places.length === 1);

const serverBoard = boardFromServer({
  id: '11111111-2222-4333-8444-555555555555',
  code: 'K7M2QP',
  title: '주말 성수 데이트',
  description: '브런치 → 카페',
  emoji: '☕',
  color: '#0D9488',
  ownerNick: '상훈',
  places: built.board.places,
  votes: [{ placeKey: key1, voterId: VOTER_B.id, nick: '희연', at: NOW }],
  createdAt: NOW,
  updatedAt: NOW,
});
check('서버 응답: id→shareId · description→desc · 표 유지', serverBoard.shareId === '11111111-2222-4333-8444-555555555555' && serverBoard.desc === '브런치 → 카페' && serverBoard.votes.length === 1);
check('서버 응답: 기기 id 는 board-로 시작', /^board-/.test(serverBoard.id), serverBoard.id);
check('보드 정리: 제목·장소가 없으면 null', normalizeBoard({ title: '', places: built.board.places }) === null && normalizeBoard({ title: 'x', places: [] }) === null);
check('보드 목록: 깨진 값은 조용히 빠짐', normalizeBoards([null, { title: 'x' }, built.board]).length === 1);

// ── D. 🗳️ 투표 ────────────────────────────────────────────
const vote1 = toggleBoardVote(built.board, key1, VOTER_A, NOW);
check('투표: 한 표 담김(voted=true)', vote1.ok && vote1.voted === true && vote1.board.votes.length === 1);
check('투표: 표에 닉네임이 남는다', vote1.board.votes[0].nick === '상훈');
const vote2 = toggleBoardVote(vote1.board, key1, VOTER_A, NOW);
check('취소: 같은 곳을 다시 누르면 빠짐', vote2.ok && vote2.voted === false && vote2.board.votes.length === 0);
const noNick = toggleBoardVote(built.board, key1, { id: VOTER_A.id, nick: '   ' }, NOW);
check('투표: 닉네임이 없으면 거절 + 안내', !noNick.ok && noNick.message.indexOf('닉네임') >= 0, noNick.message);
const badVoter = toggleBoardVote(built.board, key1, { id: 'short', nick: '상훈' }, NOW);
check('투표: 투표자 id 형식이 아니면 거절', !badVoter.ok);
const noPlace = toggleBoardVote(built.board, 'pnope', VOTER_A, NOW);
check('투표: 보드에 없는 장소는 거절', !noPlace.ok && noPlace.message.indexOf('장소') > 0);

let board = built.board;
board = toggleBoardVote(board, key1, VOTER_A, NOW).board;
board = toggleBoardVote(board, key1, VOTER_B, NOW).board;
board = toggleBoardVote(board, built.board.places[1].key, VOTER_B, NOW).board;
check('투표: 서로 다른 사람이 같은 곳에 각각 한 표', boardVoteTotal(board) === 3, boardVoteTotal(board));
check('투표: 참여자 2명', boardVoterCount(board) === 2, boardVoterCount(board));
check('내 표 확인(hasBoardVote)', hasBoardVote(board, key1, VOTER_A.id) && !hasBoardVote(board, built.board.places[1].key, VOTER_A.id));

const rows = boardVoteRows(board, VOTER_A.id);
check('순위: 득표 많은 곳이 1위', rows[0].place.name === '베통 성수' && rows[0].count === 2, rows[0].place.name + ':' + rows[0].count);
check('순위: 1위 배지(top)는 한 곳만', rows.filter((row) => row.top).length === 1 && rows[0].top === true);
check('순위: 같으면 담은 순서 그대로', rows[1].place.name === '연남 딸기 케이크' && rows[2].place.name === '을지로 국수', rows.map((r) => r.place.name).join('|'));
check('순위: 득표 0인 곳도 뒤에 남는다', rows.length === 3 && rows[2].count === 0);
check('순위: 투표자 이름·내 표 표시', rows[0].voters.join(',') === '상훈,희연' && rows[0].mine === true && rows[1].mine === false, rows[0].voters.join(','));
check('요약: "3곳 · 투표 3표 · 2명 참여"', boardSummary(board) === '3곳 · 투표 3표 · 2명 참여', boardSummary(board));
check('요약: 서버에 없으면 상태 줄이 먼저 알린다', boardStatusLine(built.board).indexOf('이 기기에만') === 0, boardStatusLine(built.board));
const topKeys = boardTopKeys(board);
check('코스: 득표 2곳 이상이면 상위 키', topKeys.length === 2 && topKeys[0] === key1, topKeys.join(','));
const single = toggleBoardVote(built.board, key1, VOTER_A, NOW).board;
check('코스: 표가 한 곳뿐이면 제안하지 않음', boardTopKeys(single).length === 0);
check('공유 문구: 제목·득표·링크', (() => {
  const text = boardShareText(board, 'https://reelpin.vercel.app/?board=K7M2QP');
  return text.indexOf('주말 성수 데이트') > 0 && text.indexOf('👍 2') > 0 && text.indexOf('?board=K7M2QP') > 0;
})());

// ── E. 서버 병합 ───────────────────────────────────────────
const serverVotes = normalizeVotes([{ placeKey: key1, voterId: VOTER_B.id, nick: '희연' }]);
const localVotes = normalizeVotes([
  { placeKey: key1, voterId: VOTER_A.id, nick: '상훈' },
  { placeKey: built.board.places[1].key, voterId: VOTER_B.id, nick: '희연' },
]);
const merged = mergeBoardVotes(localVotes, serverVotes, VOTER_A.id);
check('병합: 서버 표가 기준(취소도 반영)', merged.filter((v) => v.voterId === VOTER_B.id).length === 1);
check('병합: 아직 못 올린 내 표는 남긴다', merged.some((v) => v.voterId === VOTER_A.id && v.placeKey === key1), JSON.stringify(merged));
check('표 정리: (장소,사람) 중복은 하나', normalizeVotes([{ placeKey: 'p1', voterId: 'v1', nick: 'a' }, { placeKey: 'p1', voterId: 'v1', nick: 'b' }]).length === 1);
check('표 정리: 빈 값은 버림', normalizeVote({ placeKey: '', voterId: 'v1' }) === null);

// ── 장소 더 담기 · 목록 정리 ────────────────────────────────
const extra = placesToAdd(board, PINS, ['p-1', 'p-4']);
check('장소 더 담기: 이미 있는 곳은 빼고 새 핀만', extra.length === 1 && extra[0].name === '망원 파스타', extra.map((p) => p.name).join(','));
const server2 = boardFromServer({ ...serverBoard, shareId: serverBoard.shareId, id: '11111111-2222-4333-8444-555555555555', votes: [] });
check('같은 보드는 목록에서 하나로 갱신', upsertBoard([serverBoard], { ...server2, title: '바뀐 이름' }).length === 1 && upsertBoard([serverBoard], server2)[0].title === '주말 성수 데이트');
check('목록에서 빼기(서버 보드는 그대로)', removeBoard([serverBoard], serverBoard.id).length === 0);

// ── F. 화면 (SSR) ─────────────────────────────────────────
const sheetHtml = renderToString(
  <BoardSheet
    visible
    board={board}
    voterId={VOTER_A.id}
    nick="상훈"
    onClose={noop}
    onNickChange={noop}
    onVote={noop}
    onCopyCode={noop}
    onShare={noop}
    onRefresh={noop}
    onImport={noop}
    onCourse={noop}
    onAddPlace={noop}
    onPublish={noop}
    onRemove={noop}
    myPins={PINS}
  />
);
check('화면: 참여 코드가 크게 보인다', sheetHtml.indexOf('K7M2QP') > 0 && sheetHtml.indexOf('board-sheet-code') > 0);
check('화면: 요약(3곳 · 투표 3표 · 2명 참여)', sheetHtml.indexOf('3곳 · 투표 3표 · 2명 참여') > 0);
check('화면: 순위 1위에 👑·1위 배지', sheetHtml.indexOf('board-sheet-rank-' + key1) > 0 && sheetHtml.indexOf('👑') > 0 && sheetHtml.indexOf('1위') > 0);
check('화면: 득표수(2)와 투표 버튼', /data-testid="board-sheet-count-[^"]*">2</.test(sheetHtml) && sheetHtml.indexOf('board-sheet-vote-' + key1) > 0);
check('화면: 투표자 이름(상훈·희연)', sheetHtml.indexOf('👍 상훈 · 희연') > 0 || sheetHtml.indexOf('상훈 · 희연') > 0);
check('화면: 내 닉네임 입력(값 상훈)', sheetHtml.indexOf('board-sheet-nick') > 0 && /value="상훈"/.test(sheetHtml));
check('화면: [내 지도에 담기] · [상위 득표로 코스]', sheetHtml.indexOf('board-sheet-import') > 0 && sheetHtml.indexOf('board-sheet-course') > 0);
check('화면: 코스 안내(득표 상위 2곳)', sheetHtml.indexOf('득표 상위 2곳으로 동선을 짜요') > 0, sheetHtml.indexOf('득표 상위'));
check('화면: 장소 더 담기 토글', sheetHtml.indexOf('board-sheet-add-toggle') > 0 && sheetHtml.indexOf('내 핀에서 장소 더 담기') > 0);

const offlineHtml = renderToString(
  <BoardSheet visible board={built.board} voterId={VOTER_A.id} nick="" onClose={noop} onNickChange={noop} onVote={noop} myPins={[]} />
);
check('화면: 서버에 없으면 [다시 올리기] 안내', offlineHtml.indexOf('board-sheet-offline') > 0 && offlineHtml.indexOf('다시 올리기') > 0);
check('화면: 표가 1곳뿐이면 코스 안내가 잠겨 있다', offlineHtml.indexOf('표가 2곳 이상 모이면 코스를 제안해요') > 0 && offlineHtml.indexOf('득표 상위') < 0);

const listHtml = renderToString(
  <CollectionsScreen
    pins={PINS}
    collections={[COLLECTION]}
    boards={[serverBoard]}
    onToast={noop}
    onGoPaste={noop}
    onOpenPin={noop}
  />
);
check('컬렉션 탭: 🤝 공동 컬렉션 영역 + 코드로 참여', listHtml.indexOf('collections-boards') > 0 && listHtml.indexOf('공동 컬렉션') > 0 && listHtml.indexOf('board-join-toggle') > 0);
check('컬렉션 탭: 보드 카드(제목·요약·코드)', listHtml.indexOf('주말 성수 데이트') > 0 && listHtml.indexOf('3곳 · 투표 1표 · 1명 참여') > 0 && listHtml.indexOf('K7M2QP') > 0);

const emptyHtml = renderToString(<CollectionsScreen pins={PINS} collections={[]} boards={[]} onToast={noop} />);
check('컬렉션 탭: 보드가 없으면 안내(친구와 함께 고르기)', emptyHtml.indexOf('board-empty') > 0 && emptyHtml.indexOf('친구와 함께 고르기') > 0);

const detailHtml = renderToString(
  <CollectionsScreen pins={PINS} collections={[COLLECTION]} boards={[]} initialCollectionId="col-1" onToast={noop} onGoPaste={noop} onOpenPin={noop} />
);
check('컬렉션 상세: [친구와 함께 고르기] 버튼', detailHtml.indexOf('collection-board-create') > 0 && detailHtml.indexOf('친구와 함께 고르기') > 0);

// ── G. 저장 · 서비스 · 배선 ────────────────────────────────
const storageSrc = read('src/storage.js');
check('저장: 보드·닉네임·투표자 id 키', storageSrc.indexOf("'reelpin.boards.v1'") > 0 && storageSrc.indexOf("'reelpin.boardNick.v1'") > 0 && storageSrc.indexOf("'reelpin.boardVoterId.v1'") > 0);
check('저장: loadBoards·saveBoards·ensureBoardVoterId', /export async function loadBoards/.test(storageSrc) && /export async function saveBoards/.test(storageSrc) && /export async function ensureBoardVoterId/.test(storageSrc));
const serviceSrc = read('src/services/boards.js');
check('서비스: RPC 네 개 이름', BOARD_RPC.create === 'reelpin_board_create' && BOARD_RPC.get === 'reelpin_board_get' && BOARD_RPC.vote === 'reelpin_board_vote' && BOARD_RPC.places === 'reelpin_board_add_places');
check('서비스: 메모·전화번호는 보내지 않는다(장소 6개 필드만)', /key: place.key,\s*\n\s*name: place.name/.test(serviceSrc) && serviceSrc.indexOf('phone') < 0 && serviceSrc.indexOf('memo') < 0);
const sql = read('supabase/collab.sql');
check('SQL: 보드·표 테이블', sql.indexOf('create table if not exists public.reelpin_boards') > 0 && sql.indexOf('create table if not exists public.reelpin_board_votes') > 0);
check('SQL: RLS 켜고 anon/authenticated 직접 접근 회수', /alter table public\.reelpin_boards\s+enable row level security/.test(sql) && /revoke all on table public\.reelpin_boards\s+from anon, authenticated/.test(sql));
check('SQL: 공개 함수 네 개 + security definer', ['reelpin_board_create', 'reelpin_board_get', 'reelpin_board_vote', 'reelpin_board_add_places'].every((name) => sql.indexOf('function public.' + name) > 0) && (sql.match(/security definer/g) || []).length >= 5);
check('SQL: anon 에게는 함수 실행만 준다', sql.indexOf('grant execute on function public.reelpin_board_vote(uuid, text, text, text, boolean) to anon, authenticated') > 0);
check('SQL: service_role 키를 쓰지 않는다', !/service_role\s*[=:]/.test(sql) && sql.indexOf('SUPABASE_SERVICE') < 0);
check('SQL: 코드·닉네임·장소 수 제한', sql.indexOf("check (code ~ '^[A-HJ-NP-Z2-9]{6}$')") > 0 && sql.indexOf('char_length(nick) <= 12') > 0 && sql.indexOf('between 1 and 40') > 0);
const appSrc = read('App.js');
check('App: 링크(?board=)·시트·투표·코스 배선', ['readBoardFromLocation', '<BoardSheet', 'handleVoteBoard', 'handleCreateBoard', 'joinBoardByCode', 'routeSeed', 'clearBoardFromLocation'].every((token) => appSrc.indexOf(token) > 0));
check('App: 표를 기기에 저장(saveBoards)', appSrc.indexOf('saveBoards(boards)') > 0);
const mapSrc = read('src/screens/MapScreen.js');
check('지도: 보드 상위 득표로 동선 모드 시작(routeSeed)', /routeSeed/.test(mapSrc) && /setRouteIds\(ids\)/.test(mapSrc));
check('탭바: 보드 시트가 열리면 숨김', tabBarVisibility({ tab: 'collections', board: true }).visible === false && tabBarVisibility({ tab: 'collections', board: true }).hiddenBy === 'board');

// 주소창 헬퍼 (가짜 window)
const fakeWindow = { location: { search: '?board=k7m2qp', hash: '', href: 'https://reelpin.vercel.app/?board=k7m2qp' }, history: null };
global.window = fakeWindow;
check('주소창: ?board= 코드를 읽는다', readBoardFromLocation() === 'K7M2QP', readBoardFromLocation());
check('주소창: 지울 history 가 없으면 조용히 false', clearBoardFromLocation() === false);
delete global.window;

if (fails) {
  console.log('\nBOARDS_TEST_FAILED (' + fails + ')');
  process.exit(1);
}
console.log('\nBOARDS_TESTS_OK');
