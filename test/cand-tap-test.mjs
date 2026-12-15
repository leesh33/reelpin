/**
 * test/cand-tap-test.mjs — v2.52
 * ─────────────────────────────────────────────────────────────
 * 상훈 님 제보(2026-12-16): "+ 저장 모달에서 체크를 누르면 지도가 뜨고,
 *   오히려 체크를 안 누르면 지도가 뜬다" (스크린샷: 체크 풀림 + 지도 뜸 / 체크됨 + 지도 없음)
 *
 * 원인 — v2.46 의 후보 카드는 **한 번의 탭**으로 두 상태를 함께 뒤집었습니다.
 *     toggleSelected(id)  … 저장할 곳 체크
 *     setPreviewId(prev === id ? null : id) … 그 가게 지도 미리보기
 *   둘을 따로 토글하는 구조라, 두 상태가 한 번 어긋난 뒤에는(전체 해제로 선택만 풀리거나,
 *   새 결과로 미리보기만 닫히면) 탭할 때마다 서로 반대 방향으로 움직여 역전이 굳었습니다.
 *     (체크됨·지도없음) --탭--> (체크풀림·지도있음) --탭--> (체크됨·지도없음) …
 *
 * 고침 — 탭 하나는 상태 하나만 움직입니다.
 *     체크박스 → nextSelection (저장 선택만) · 행 본문 → nextPreview (지도만)
 *
 * 이 테스트가 보는 것
 *   ① nextSelection / nextPreview 의 기본 동작
 *   ② 제보 상황 재현: 예전 방식은 역전이 굳고, 지금 방식은 절대 역전되지 않는다
 *   ③ 탭 하나가 두 상태를 함께 바꾸지 않는다 (체크박스 연타에도 지도는 그대로 / 행 연타에도 체크는 그대로)
 *   ④ 저장 화면 배선: 체크박스·행 본문이 서로 다른 Pressable 이고, 예전 pressCandidate 는 없다
 *   ⑤ 미리보기 카드의 안내 문구가 "체크로 저장, 미리보기는 저장에 영향 없음"을 그대로 말한다
 *
 * 실행: npm run test:candtap   (또는 npm test)
 */
import fs from 'node:fs';
import path from 'node:path';
import { legacyPressCandidate, nextPreview, nextSelection } from '../src/utils/candidateTap.js';

let fails = 0;
const check = (label, cond, extra) => {
  if (cond) console.log('OK   ' + label);
  else {
    fails += 1;
    console.log('FAIL ' + label + (extra !== undefined ? '  -> ' + extra : ''));
  }
};
const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ── 1. 기본 동작 ─────────────────────────────────────────────
console.log('\n── 탭 하나 = 상태 하나 ──');
check('nextSelection: 넣기', eq(nextSelection([], 'c3'), ['c3']), JSON.stringify(nextSelection([], 'c3')));
check('nextSelection: 빼기', eq(nextSelection(['c1', 'c3'], 'c3'), ['c1']), JSON.stringify(nextSelection(['c1', 'c3'], 'c3')));
check('nextSelection: 원래 배열을 건드리지 않는다', eq(['c1'], ['c1']) && (() => {
  const cur = ['c1'];
  nextSelection(cur, 'c2');
  return cur.length === 1;
})(), '원본 유지');
check('nextSelection: id 없음 → 그대로', eq(nextSelection(['c1'], null), ['c1']), JSON.stringify(nextSelection(['c1'], null)));

check('nextPreview: 열기', nextPreview(null, 'c3') === 'c3', String(nextPreview(null, 'c3')));
check('nextPreview: 같은 후보 다시 → 닫기', nextPreview('c3', 'c3') === null, String(nextPreview('c3', 'c3')));
check('nextPreview: 다른 후보 → 그 후보로', nextPreview('c3', 'c5') === 'c5', String(nextPreview('c3', 'c5')));

// ── 2. 제보 상황 재현 ────────────────────────────────────────
console.log('\n── 제보: "체크하면 지도가 닫히고, 풀면 지도가 열린다" ──');
// 두 상태가 어긋난 출발점: 후보는 체크됐는데 지도는 닫혀 있음(새 결과·전체 해제 뒤 흔한 상태).
const start = { selectedIds: ['c3'], previewId: null };

// 예전 방식: 탭할 때마다 둘 다 뒤집혀 역전이 굳는다 (제보 스크린샷 두 장이 이 상태입니다)
const old1 = legacyPressCandidate(start, 'c3');
check(
  '예전: 체크된 후보를 탭 → 체크가 풀리면서 지도가 열린다 (스크린샷 ①과 같은 상태)',
  old1.selectedIds.length === 0 && old1.previewId === 'c3',
  JSON.stringify(old1)
);
const old2 = legacyPressCandidate(old1, 'c3');
check(
  '예전: 다시 탭 → 체크되면서 지도가 닫힌다 (스크린샷 ②와 같은 상태)',
  eq(old2.selectedIds, ['c3']) && old2.previewId === null,
  JSON.stringify(old2)
);

// 지금 방식: 체크박스는 선택만, 행 본문은 지도만 → 역전이 만들어지지 않는다
const new1 = { selectedIds: nextSelection(start.selectedIds, 'c3'), previewId: start.previewId };
check('지금: 체크박스를 탭 → 체크만 풀리고 지도는 그대로(닫힌 채)', eq(new1.selectedIds, []) && new1.previewId === null, JSON.stringify(new1));
const new2 = { selectedIds: nextSelection(new1.selectedIds, 'c3'), previewId: new1.previewId };
check('지금: 다시 탭 → 체크만 다시 되고 지도는 그대로', eq(new2.selectedIds, ['c3']) && new2.previewId === null, JSON.stringify(new2));

// ── 3. 탭 하나가 두 상태를 함께 바꾸지 않는다 ────────────────
console.log('\n── 탭 하나는 상태 하나만 ──');
let state = { selectedIds: [], previewId: null };
for (let i = 0; i < 5; i += 1) {
  state = { selectedIds: nextSelection(state.selectedIds, 'c3'), previewId: state.previewId };
}
check('체크박스 5번 연타: 홀수라 체크됨 · 지도는 한 번도 열리지 않음', eq(state.selectedIds, ['c3']) && state.previewId === null, JSON.stringify(state));

let state2 = { selectedIds: ['c1'], previewId: null };
for (let i = 0; i < 4; i += 1) {
  state2 = { selectedIds: state2.selectedIds, previewId: nextPreview(state2.previewId, 'c4') };
}
check('행 본문 4번 연타: 짝수라 지도 닫힘 · 저장 선택은 처음 그대로', eq(state2.selectedIds, ['c1']) && state2.previewId === null, JSON.stringify(state2));

let state3 = { selectedIds: [], previewId: null };
state3 = { selectedIds: nextSelection(state3.selectedIds, 'c2'), previewId: state3.previewId };
state3 = { selectedIds: state3.selectedIds, previewId: nextPreview(state3.previewId, 'c2') };
check('체크 → 그 후보 행 탭: 체크됨 + 지도 열림 (같은 곳을 보고 고를 수 있음)', eq(state3.selectedIds, ['c2']) && state3.previewId === 'c2', JSON.stringify(state3));
state3 = { selectedIds: nextSelection(state3.selectedIds, 'c2'), previewId: state3.previewId };
check('그 상태에서 체크만 풀기: 지도는 그대로 열려 있다 (미리보기는 저장에 영향 없음)', eq(state3.selectedIds, []) && state3.previewId === 'c2', JSON.stringify(state3));

// ── 4. 저장 화면 배선 ────────────────────────────────────────
console.log('\n── PasteScreen 배선 ──');
const paste = read('src/screens/PasteScreen.js');
check('utils/candidateTap 을 쓴다', /from '\.\.\/utils\/candidateTap'/.test(paste));
check('예전 pressCandidate 헨들러·호출은 없다', !/const pressCandidate\s*=/.test(paste) && !/pressCandidate\(c\.id\)/.test(paste));
check('체크박스: onPress → toggleSelected(c.id)', /onPress=\{\(\) => toggleSelected\(c\.id\)\}/.test(paste));
check('행 본문: onPress → togglePreview(c.id)', /onPress=\{\(\) => togglePreview\(c\.id\)\}/.test(paste));
check('체크박스에 accessibilityRole="checkbox"', /accessibilityRole="checkbox"/.test(paste));
check('행 본문은 checkbox 가 아니라 button(미리보기)', /accessibilityLabel=\{c\.name \+ ' 위치 미리보기'\}/.test(paste));
check('togglePreview 는 nextPreview 로만 계산', /const togglePreview = \(id\) => \{\s*setPreviewId\(\(cur\) => nextPreview\(cur, id\)\);\s*\}/.test(paste));
check('toggleSelected 는 nextSelection 으로만 계산', /const toggleSelected = \(id\) => \{\s*setSelectedIds\(\(cur\) => nextSelection\(cur, id\)\);\s*\}/.test(paste));
check('미리보기는 previewOn 일 때만 그 후보 아래에', /previewOn \? \(\s*<PlacePreviewCard place=\{c\}/.test(paste));
check('선택 개수·전체 선택은 그대로', paste.indexOf('선택 {selectedCandidates.length}곳') > 0 && paste.indexOf('const toggleAll') > 0);

// 체크박스와 본문이 서로 다른 Pressable 안에 (한 Pressable 이 둘을 감싸지 않는다)
const rowBlock = paste.slice(paste.indexOf("testID={'paste-cand-' + c.id}"), paste.indexOf('<PlacePreviewCard place={c}'));
const checkboxAt = rowBlock.indexOf("testID={'paste-cand-check-' + c.id}");
const bodyAt = rowBlock.indexOf("testID={'paste-cand-body-' + c.id}");
check('한 행에 체크박스·본문 터치 영역이 따로 있다', checkboxAt > 0 && bodyAt > checkboxAt, checkboxAt + ' / ' + bodyAt);
check('체크박스 영역이 본문보다 먼저(왼쪽)', checkboxAt < bodyAt);

// 미리보기 카드 안내 문구
const card = read('src/components/PlacePreviewCard.js');
check(
  '미리보기 카드: "저장할 곳은 왼쪽 체크박스로 · 미리보기는 저장에 영향 없음"',
  /저장할 곳은 왼쪽 체크박스로 고르세요/.test(card) && /미리보기는 저장에 영향을 주지 않습니다/.test(card)
);

if (fails) {
  console.log('\nCAND_TAP_FAILED (' + fails + ')');
  process.exit(1);
}
console.log('\nCAND_TAP_OK');
