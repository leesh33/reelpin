/* QA #222 — 릴핀(저장 화면) 후보 클릭 미리보기 · 지도 공유 무반응 수정
 *
 * 1) 후보를 누르면 그 좌표로 맞춘 작은 지도(미리보기)가 펼쳐지고, 다른 후보를 누르면
 *    그 자리로 다시 맞춰진다. (저장 체크는 그대로)
 * 2) 데스크톱 브라우저에서 '지도 공유하기'가 무반응이던 문제 — navigator.share 가 있어도
 *    canShare 가 false 이거나 NotAllowedError 로 거부되면 클립보드 복사로 넘어간다.
 *    사용자가 실제로 취소(AbortError)했을 때만 조용히 끝낸다.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { tilePoint, tilesAround, MINI_MAP_ZOOM } from '../src/components/TileMiniMap.js';
import { canNativeShare, nativeShare } from '../src/utils/shareMap.js';

const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
const paste = read('src/screens/PasteScreen.js');
const mapScreen = read('src/screens/MapScreen.js');

// ── 미리보기 지도 ────────────────────────────────────────────
assert.equal(MINI_MAP_ZOOM, 16);
const p = tilePoint(37.5445, 127.0557); // 성수동
assert.ok(p && p.x > 0 && p.y > 0, '타일 좌표');
const tiles = tilesAround(37.5445, 127.0557);
assert.equal(tiles.length, 9, '중심 둘레 3×3 타일');
assert.ok(tiles.every((tile) => /^https:\/\/tile\.openstreetmap\.org\/16\/\d+\/\d+\.png$/.test(tile.url)), 'tile urls');
const center = tiles.find((t) => t.dx === 0 && t.dy === 0);
assert.ok(center.url.includes('/' + Math.floor(p.x) + '/' + Math.floor(p.y) + '.png'), '중심 타일이 성수동');
assert.deepEqual(tilesAround(0, 0).length, 9, '(0,0)도 그린다');
assert.deepEqual(tilesAround(NaN, 127), [], '좌표가 없으면 타일 없음');

assert.match(paste, /import PlacePreviewCard from '\.\.\/components\/PlacePreviewCard'/, '미리보기 카드 배선');
assert.match(paste, /const \[previewId, setPreviewId\] = useState\(null\)/, '미리보기 상태');
// v2.52 — 체크(저장 선택)와 미리보기(지도)는 서로 다른 탭이 움직인다.
assert.match(paste, /const togglePreview = \(id\) => \{[\s\S]*?setPreviewId/, '행 본문 탭 = 미리보기만');
assert.doesNotMatch(paste, /const pressCandidate\s*\(|pressCandidate\(c\.id\)/, '한 탭이 체크와 미리보기를 같이 뒤집던 헨들러는 없다');
assert.match(paste, /onPress=\{\(\) => toggleSelected\(c\.id\)\}/, '체크박스 = 저장 선택만');
assert.match(paste, /onPress=\{\(\) => togglePreview\(c\.id\)\}/, '후보 카드 본문이 미리보기를 연다');
assert.match(paste, /previewOn \? \([\s\S]*?<PlacePreviewCard place=\{c\}/, '누른 후보 아래에 미리보기');
assert.match(paste, /선택 \{selectedCandidates\.length\}곳/, '기존 선택 저장 유지');

// ── 지도 공유 폴백 ───────────────────────────────────────────
const realNav = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
function withNavigator(nav) {
  Object.defineProperty(globalThis, 'navigator', { value: nav, configurable: true, writable: true });
}

withNavigator({ share: async () => {}, canShare: () => false });
assert.equal(canNativeShare({ url: 'https://reelpin.vercel.app/' }), false, 'canShare false → 공유 시트 안 씀');
const unsupported = await nativeShare('https://reelpin.vercel.app/');
assert.equal(unsupported.shared, false);
assert.equal(unsupported.unsupported, true, '호출한 쪽이 클립보드로 넘어감');

withNavigator({ share: async () => { const e = new Error('blocked'); e.name = 'NotAllowedError'; throw e; }, canShare: () => true });
const denied = await nativeShare('https://reelpin.vercel.app/');
assert.equal(denied.shared, false);
assert.equal(denied.cancelled, false, 'NotAllowedError 를 취소로 보지 않는다(무반응 방지)');
assert.equal(denied.unsupported, true, '클립보드 폴백');

withNavigator({ share: async () => { const e = new Error('cancel'); e.name = 'AbortError'; throw e; }, canShare: () => true });
const aborted = await nativeShare('https://reelpin.vercel.app/');
assert.equal(aborted.cancelled, true, '사용자가 취소하면 조용히 끝낸다');

withNavigator({ share: async () => {}, canShare: () => true });
assert.equal((await nativeShare('https://reelpin.vercel.app/')).shared, true, '공유 시트 열림');

if (realNav) Object.defineProperty(globalThis, 'navigator', realNav);
else delete globalThis.navigator;

assert.match(mapScreen, /if \(result\.cancelled\) return;/);
assert.match(mapScreen, /Clipboard\.setStringAsync\(url\)/);
assert.match(mapScreen, /내 지도 공유 링크를 복사했어요/, '복사 토스트');

console.log('PREVIEW_SHARE_OK');
