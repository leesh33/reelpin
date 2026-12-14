/**
 * test/logbook-test.jsx — v2.49.0
 * ─────────────────────────────────────────────────────────────
 * 📖 릴스핀 5번 — 📷 원본 썸네일 · ✨ 분위기 자동 태그 · 📖 재방문 로그북.
 *
 *   A. 썸네일 — 저장할 때 핀에 그림을 남기는가 · 유튜브 주소로 그림을 만드는가 · 못 쓰는 값은 버리는가
 *   B. 자동 태그 — 적힌 근거만 태그가 되는가(주차·웨이팅·디저트) · 근거가 없으면 아무것도 안 붙는가
 *   C. 로그북 CRUD — 날짜 검사·추가·정렬·요약·삭제(마지막 기록을 지우면 방문 표시도 해제)
 *   D. 필터 — `📖 로그북` 칩(기록 있는 곳만) · 칩 숫자 · 검색(한줄평)과 AND
 *   E. 저장·클라우드 — 저장 화면 썸네일 전달 · 기기 로컬(로그북) 필드가 동기화에 지워지지 않는가
 *   F. 화면 — 상세 시트(썸네일·자동 태그·로그북 타임라인)와 목록(썸네일·로그북 한 줄)이 실제로 그려지는가
 *   G. 배선 — App(저장 함수)·MapScreen·PasteScreen 이 실제로 연결되어 있는가 (소스)
 *
 * 렌더는 react-native-web(SSR)이고 네트워크는 타지 않습니다.
 */
import React from 'react';
import { renderToString } from 'react-dom/server';
import fs from 'node:fs';
import path from 'node:path';
import PinDetailSheet from '../src/components/PinDetailSheet';
import PinListView from '../src/components/PinListView';
import VisitLogbookCard from '../src/components/VisitLogbookCard';
import { buildPin, isVisited, normalizePin } from '../src/utils/pins';
import {
  THUMBNAIL_MAX_LENGTH,
  normalizeThumbnail,
  thumbnailUrlFor,
  youtubeVideoId,
} from '../src/utils/pinMedia';
import { deriveAutoTags } from '../src/utils/pinTags';
import {
  VISIT_AGAIN_OPTIONS,
  VISIT_COMPANIONS,
  addVisitToPin,
  isValidVisitDate,
  logbookEntries,
  makeVisitEntry,
  normalizeVisitLog,
  removeVisitFromPin,
  shiftVisitDate,
  visitSummary,
} from '../src/utils/visitLog';
import {
  VISIT_DONE,
  VISIT_FILTERS,
  VISIT_LOGBOOK,
  VISIT_LOG_FILTERS,
  VISIT_TODO,
  countByVisit,
  filterAndSearchPins,
  matchesVisit,
} from '../src/utils/searchPins';
import { buildResultPins } from '../src/utils/saveResult';
import { PIN_COLUMNS, mergeLocalAndCloudPins, pinToRow } from '../src/services/cloudSync';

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

const TODAY = '2026-12-14';
const NOW = () => new Date(2026, 11, 14, 12, 0, 0);

const candidate = {
  id: 'c1',
  name: '베통 성수',
  area: '성수동',
  category: '카페',
  address: '서울 성동구 연무장길 18',
  lat: 37.5445,
  lng: 127.0559,
  providers: ['naver'],
  menuTags: ['브런치'],
};

const visit1 = {
  id: 'v-1',
  visitedOn: '2026-12-14',
  memo: '브런치 맛있었어요',
  companion: '연인',
  again: true,
  createdAt: '2026-12-14T12:00:00.000Z',
};
const visit2 = {
  id: 'v-2',
  visitedOn: '2026-11-30',
  memo: '주차 편하고 조용했어요',
  companion: '친구',
  again: false,
  createdAt: '2026-11-30T12:00:00.000Z',
};

const main = async () => {
  // ── A. 📷 원본 썸네일 ─────────────────────────────────────────
  const withThumb = buildPin(candidate, {
    thumbnail: 'https://i.ytimg.com/vi/AbCdEf12345/hqdefault.jpg',
    now: NOW(),
  });
  check('A1 저장: 후보의 썸네일이 핀에 남는다', /ytimg/.test(withThumb.thumbnail), withThumb.thumbnail);

  const photoData = 'data:image/jpeg;base64,' + 'A'.repeat(1200);
  const photoPin = buildPin(candidate, { thumbnail: photoData, now: NOW() });
  check('A2 저장: 올린 사진(data URL)도 저장된다', photoPin.thumbnail === photoData);

  const huge = 'data:image/jpeg;base64,' + 'A'.repeat(THUMBNAIL_MAX_LENGTH + 10);
  check('A3 저장: 너무 큰 사진은 버린다(기기 저장 공간 보호)', normalizeThumbnail(huge) === '');
  check('A4 저장: 쓸 수 없는 주소는 버린다', normalizeThumbnail('javascript:alert(1)') === '');

  check(
    'A5 유튜브: shorts · watch · youtu.be 모두 영상 id',
    youtubeVideoId('https://www.youtube.com/shorts/AbCdEf12345') === 'AbCdEf12345' &&
      youtubeVideoId('https://www.youtube.com/watch?v=AbCdEf12345&t=10') === 'AbCdEf12345' &&
      youtubeVideoId('https://youtu.be/AbCdEf12345') === 'AbCdEf12345'
  );
  const oldPin = normalizePin({
    id: 'p-old',
    name: '성수 국수',
    sourceUrl: 'https://www.youtube.com/shorts/ZzYyXx99887',
    visited: false,
  });
  check(
    'A6 예전 핀: 저장된 그림이 없어도 유튜브 링크로 그림 주소를 만든다',
    thumbnailUrlFor(oldPin) === 'https://i.ytimg.com/vi/ZzYyXx99887/hqdefault.jpg',
    thumbnailUrlFor(oldPin)
  );
  check(
    'A7 인스타 릴스: 만들 수 있는 그림 주소가 없다(지어내지 않음)',
    thumbnailUrlFor({ id: 'x', name: 'x', sourceUrl: 'https://www.instagram.com/reel/C6aRaCafe9/' }) === ''
  );
  check(
    'A8 클라우드 스키마: 썸네일·로그북은 컬럼이 없다(기기 로컬 전용)',
    PIN_COLUMNS.indexOf('thumbnail') < 0 && PIN_COLUMNS.indexOf('visits') < 0
  );
  const row = pinToRow('u-1', normalizePin({ ...withThumb, visits: [visit1] }), { now: NOW() });
  check('A9 클라우드 행: 로그북은 올리지 않고 방문 여부만 올린다', row && row.visited === true && row.visits === undefined);

  // ── B. ✨ 자동 태그 ───────────────────────────────────────────
  const tagPin = { id: 'p1', name: '성수 브런치집', memo: '주차 편하고 웨이팅 20분 · 데이트하기 좋아요' };
  const tags = deriveAutoTags(tagPin);
  check(
    'B1 메모에 적힌 것만 태그가 된다 (주차편한·웨이팅·데이트)',
    tags.indexOf('주차편한') >= 0 && tags.indexOf('웨이팅') >= 0 && tags.indexOf('데이트') >= 0,
    tags.join(',')
  );
  check('B2 근거가 없으면 태그도 없다', deriveAutoTags({ id: 'p2', name: '아무 가게' }).length === 0);
  check(
    'B3 이미 메뉴 태그로 보이는 이름은 두 번 붙이지 않는다',
    deriveAutoTags({ id: 'p3', name: '케이크집', menuTags: ['디저트'], memo: '디저트 맛집' }).indexOf('디저트') < 0
  );
  check(
    'B4 방문 기록의 동행(연인)이 #데이트 근거가 된다',
    deriveAutoTags({ id: 'p4', name: '어딘가', visits: [visit1] }).indexOf('데이트') >= 0
  );
  check(
    'B5 태그는 최대 6개',
    deriveAutoTags({
      id: 'p5',
      name: '많은 태그',
      memo: '주차 웨이팅 디저트 가성비 아기 조용 뷰 혼밥 브런치 노포 포장 데이트',
    }).length === 6
  );

  // ── C. 📖 로그북 CRUD ────────────────────────────────────────
  check('C1 날짜 검사: 2026-02-31 은 없는 날', isValidVisitDate('2026-02-31') === false);
  check('C2 날짜 검사: 2026-12-14 는 맞는 날', isValidVisitDate('2026-12-14') === true);
  const dated = makeVisitEntry({ visitedOn: '2027-01-05', memo: '미래' }, { now: NOW() });
  check('C3 미래 날짜는 오늘로 당긴다', dated && dated.visitedOn === TODAY, dated && dated.visitedOn);
  const autoDated = makeVisitEntry({ memo: '오늘 다녀옴' }, { now: NOW() });
  check('C4 날짜를 안 고르면 오늘', autoDated.visitedOn === TODAY);
  check('C5 날짜 이동: 하루 전', shiftVisitDate(TODAY, -1) === '2026-12-13');

  const pin0 = normalizePin({ ...candidate, id: 'pin-log', visited: false });
  check('C6 예전 핀에는 visits 가 빈 배열로 채워진다', Array.isArray(pin0.visits) && pin0.visits.length === 0);

  const afterOne = addVisitToPin(pin0, visit1, { now: NOW() });
  check(
    'C7 기록을 남기면 방문 완료 + 그날이 방문 날짜',
    afterOne.visited === true && afterOne.visitedAt === '2026-12-14T12:00:00' && afterOne.visits.length === 1,
    afterOne.visitedAt
  );
  check('C8 기록이 있으면 isVisited 도 참', isVisited(afterOne) === true);

  const afterTwo = addVisitToPin(afterOne, visit2, { now: NOW() });
  const summary = visitSummary(afterTwo.visits);
  check('C9 최근 방문이 위로 온다', afterTwo.visits[0].id === 'v-1' && afterTwo.visits[1].id === 'v-2');
  check(
    'C10 요약 문구: 2회 방문 (최근 2026.12.14)',
    summary.label === '2회 방문 (최근 2026.12.14)' && summary.count === 2,
    summary.label
  );
  check('C11 목록용 짧은 문구', summary.line === '2회 방문 · 최근 12.14', summary.line);

  const afterRemoveOne = removeVisitFromPin(afterTwo, 'v-1', { now: NOW() });
  check(
    'C12 최근 기록을 지우면 그 전 방문이 방문 날짜가 된다',
    afterRemoveOne.visits.length === 1 && afterRemoveOne.visitedAt === '2026-11-30T12:00:00' && afterRemoveOne.visited === true,
    afterRemoveOne.visitedAt
  );
  const afterRemoveAll = removeVisitFromPin(afterRemoveOne, 'v-2', { now: NOW() });
  check(
    'C13 마지막 기록을 지우면 가봤어요도 해제',
    afterRemoveAll.visits.length === 0 && afterRemoveAll.visited === false && afterRemoveAll.visitedAt === ''
  );

  const dirty = normalizeVisitLog([
    visit1,
    { ...visit1 }, // 같은 id
    { id: 'v-bad', visitedOn: '2026-13-40' },
    { id: 'v-empty', visitedOn: '' },
  ]);
  check('C14 깨진 날짜·겹치는 id 는 걸러진다', dirty.length === 1 && dirty[0].id === 'v-1', dirty.length);
  check(
    'C15 동행·재방문 선택지',
    VISIT_COMPANIONS.join(',') === '연인,친구,가족,혼자' &&
      VISIT_AGAIN_OPTIONS.map((o) => o.label).join(',') === '또 갈래요,쏘쏘'
  );
  const entries = logbookEntries([
    { ...candidate, id: 'p-a', name: '가게 A', visits: [visit1] },
    { ...candidate, id: 'p-b', name: '가게 B', visits: [visit2] },
  ]);
  check(
    'C16 로그북 모아보기: 최근 방문 순으로 펼친다',
    entries.length === 2 && entries[0].pin.id === 'p-a' && entries[1].pin.id === 'p-b'
  );

  // ── D. 필터 ─────────────────────────────────────────────────
  check('D1 지도 상단 칩은 그대로 세 칸', VISIT_FILTERS.join('/') === '전체/미방문/가봤어요');
  check(
    'D2 목록 칩은 네 칸 (📖 로그북 추가)',
    VISIT_LOG_FILTERS.join('/') === '전체/미방문/가봤어요/로그북'
  );
  const logPin = { ...candidate, id: 'p-log', visited: true, visits: [visit1] };
  const checkedOnly = { ...candidate, id: 'p-check', visited: true, visits: [] };
  const never = { ...candidate, id: 'p-never', visited: false, visits: [] };
  check(
    'D3 로그북 필터: 기록을 남긴 곳만',
    matchesVisit(logPin, VISIT_LOGBOOK) === true &&
      matchesVisit(checkedOnly, VISIT_LOGBOOK) === false &&
      matchesVisit(never, VISIT_LOGBOOK) === false
  );
  check(
    'D4 기록만 있는 핀도 가봤어요·미방문 판정이 맞다',
    matchesVisit(logPin, VISIT_DONE) === true && matchesVisit(logPin, VISIT_TODO) === false
  );
  const counts = countByVisit([logPin, checkedOnly, never]);
  check('D5 칩 숫자에 로그북이 들어간다', counts[VISIT_LOGBOOK] === 1 && counts[VISIT_DONE] === 2, JSON.stringify(counts));
  check(
    'D6 로그북 한줄평도 검색에 걸린다 (브런치)',
    filterAndSearchPins([logPin, never], { visit: VISIT_LOGBOOK, query: '브런치' }).map((p) => p.id).join(',') === 'p-log'
  );

  // ── E. 저장 화면 · 클라우드 병합 ──────────────────────────────
  const builtPins = buildResultPins([candidate, { ...candidate, id: 'c2', name: '베통 둘' }], {
    sourceUrl: 'https://www.instagram.com/reel/C6aRaCafe9/',
    platform: 'instagram',
    thumbnail: 'https://cdn.example.com/og.jpg',
    now: NOW(),
  });
  check(
    'E1 저장: 같은 링크에서 저장한 핀들이 같은 썸네일을 갖는다',
    builtPins.length === 2 && builtPins.every((pin) => pin.thumbnail === 'https://cdn.example.com/og.jpg')
  );
  const merged = mergeLocalAndCloudPins(
    [{ ...logPin, updatedAt: '2026-12-01T00:00:00.000Z' }],
    [
      {
        ...logPin,
        visits: undefined,
        updatedAt: '2026-12-10T00:00:00.000Z',
      },
    ]
  );
  check(
    'E2 동기화: 클라우드 핀이 더 최근이어도 기기의 로그북 기록은 남는다',
    merged.length === 1 && Array.isArray(merged[0].visits) && merged[0].visits.length === 1,
    JSON.stringify(merged.map((p) => (p.visits || []).length))
  );

  // ── F. 화면 (SSR) ────────────────────────────────────────────
  const detailPin = normalizePin({
    ...candidate,
    id: 'pin-detail',
    thumbnail: 'https://cdn.example.com/reel.jpg',
    memo: '주차 편하고 웨이팅 20분',
    visits: [visit1, visit2],
    visited: true,
  });
  const detailHtml = renderToString(<PinDetailSheet pin={detailPin} onClose={noop} onDelete={noop} />);
  check('F1 상세: 원본 썸네일이 그려진다', detailHtml.indexOf('pin-thumbnail') > 0);
  check(
    'F2 상세: 자동 태그 줄이 그려진다',
    detailHtml.indexOf('pin-auto-tags') > 0 && detailHtml.indexOf('#주차편한') > 0,
    deriveAutoTags(detailPin).join(',') + ' / ' + detailHtml.slice(detailHtml.indexOf('pin-auto-tags'), detailHtml.indexOf('pin-auto-tags') + 120)
  );
  check(
    'F3 상세: 2회 방문 (최근 2026.12.14) 타임라인',
    detailHtml.indexOf('pin-logbook-summary') > 0 && detailHtml.indexOf('2회 방문 (최근 2026.12.14)') > 0
  );
  check('F4 상세: 기록 한 줄에 날짜·동행·재방문·한줄평', detailHtml.indexOf('연인') > 0 && detailHtml.indexOf('또 갈래요') > 0 && detailHtml.indexOf('브런치 맛있었어요') > 0);
  check('F5 상세: 기록이 있으면 단순 체크 카드는 숨는다', detailHtml.indexOf('pin-visited-toggle') < 0);
  check('F6 상세: [기록 추가] 버튼이 있다', detailHtml.indexOf('pin-logbook-add') > 0);

  const emptyPin = normalizePin({ ...candidate, id: 'pin-empty', visited: false });
  const emptyHtml = renderToString(<PinDetailSheet pin={emptyPin} onClose={noop} onDelete={noop} />);
  check(
    'F7 상세: 기록이 없으면 단순 체크 + [방문 기록 남기기]',
    emptyHtml.indexOf('pin-visited-toggle') > 0 && emptyHtml.indexOf('방문 기록 남기기') > 0
  );
  check('F8 상세: 그림이 없으면 썸네일 자리를 만들지 않는다', emptyHtml.indexOf('pin-thumbnail') < 0);

  const listHtml = renderToString(
    <PinListView
      embedded
      pins={[detailPin, emptyPin]}
      filter="전체"
      query=""
      onChangeFilter={noop}
      visitFilter={VISIT_LOGBOOK}
      onChangeVisitFilter={noop}
      categories={['맛집', '카페', '가볼곳']}
      onOpenPin={noop}
    />
  );
  check('F9 목록: 행마다 썸네일 타일', listHtml.indexOf('pin-thumb-pin-detail') > 0 && listHtml.indexOf('pin-thumb-pin-empty') > 0);
  check('F10 목록: 로그북 한 줄 (📖 2회 방문 · 최근 12.14)', listHtml.indexOf('pin-logbook-preview-pin-detail') > 0 && listHtml.indexOf('📖 2회 방문 · 최근 12.14') > 0);
  check('F11 목록: 방문 줄에 📖 로그북 칩', listHtml.indexOf('visit-chip-로그북') > 0);
  check(
    'F13 목록: 행에도 ✨ 자동 태그가 # 로 보인다',
    listHtml.indexOf('pin-tags-pin-detail') > 0 && listHtml.indexOf('#주차편한') > 0
  );

  const readOnlyHtml = renderToString(<VisitLogbookCard pin={detailPin} readOnly />);
  check('F12 읽기 전용(공유 핀): 기록은 보이고 추가·삭제 버튼은 없다', readOnlyHtml.indexOf('2회 방문 (최근 2026.12.14)') > 0 && readOnlyHtml.indexOf('pin-logbook-add') < 0);

  // ── G. 배선 (소스) ───────────────────────────────────────────
  const appSource = read('App.js');
  const mapSource = read('src/screens/MapScreen.js');
  const pasteSource = read('src/screens/PasteScreen.js');
  check(
    'G1 App: 로그북 저장 함수가 핀 목록·클라우드에 반영된다',
    appSource.indexOf('addVisitToPin') > 0 &&
      appSource.indexOf('removeVisitFromPin') > 0 &&
      appSource.indexOf('handleAddPinVisit') > 0 &&
      appSource.indexOf('onAddPinVisit={handleAddPinVisit}') > 0
  );
  check(
    'G2 MapScreen: 상세 시트에 로그북 함수를 넘긴다',
    mapSource.indexOf('onAddPinVisit={onAddPinVisit}') > 0 && mapSource.indexOf('onRemovePinVisit={onRemovePinVisit}') > 0
  );
  check(
    'G3 PasteScreen: 저장 화면의 원본 그림을 핀에 함께 넘긴다',
    pasteSource.indexOf('thumbnail: String((meta && meta.thumbnail) || \'\')') > 0
  );

  if (fails) {
    console.log('\nLOGBOOK_TEST_FAILED (' + fails + ')');
    process.exit(1);
  }
  console.log('\nLOGBOOK_TESTS_OK');
};

main().catch((error) => {
  console.log('LOGBOOK_TEST_CRASH ' + (error && error.stack ? error.stack : error));
  process.exit(1);
});
