/**
 * test/share-intent-test.mjs — v2.51.0
 * ─────────────────────────────────────────────────────────────
 * 📲 릴스핀 1번 — 인스타·유튜브·지도 앱에서 `공유 → 릴스핀`으로 들어온 링크 처리.
 *
 *   A. 공유 글자 → 링크  (인스타 캡션처럼 링크+문구가 섞여 와도 첫 링크만 · 끝 문장부호 제거)
 *   B. 어디서 왔는지     (인스타그램 · 유튜브 · 틱톡 · 지도/장소 링크 · 그 밖의 사이트)
 *   C. 링크가 없을 때    (null → 화면은 '가게명으로 찾기' 안내. 억지로 만들지 않음)
 *   D. 웹 쿼리           (?shared_url= · ?share_text= · ?tab=paste · 지도 공유 ?share= 와 섞이지 않음)
 *   E. 저장 화면 요청    (mode:'link' · auto:true → 링크를 채우고 바로 추출)
 *   F. 배선              (App 이 공유 링크를 저장 탭으로 넘기는가 · PasteScreen 이 auto 를 실행하는가 ·
 *                         manifest 에 Web Share Target 이 있는가 · 네이티브 모듈은 웹에서 안 불리는가)
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  asksForPasteTab,
  clearSharedLinkFromLocation,
  firstLinkIn,
  normalizeSharedLink,
  readSharedLinkFromQuery,
  shareSourceOf,
  sharedLinkRequest,
  sharedToastMessage,
  textWithoutLink,
  trimLink,
} from '../src/services/shareIntent';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

let fails = 0;
const check = (label, cond, extra) => {
  if (cond) console.log('OK   ' + label);
  else {
    fails += 1;
    console.log('FAIL ' + label + (extra !== undefined ? '  -> ' + extra : ''));
  }
};

// ── A. 공유 글자에서 링크 고르기 ───────────────────────────
const IG_TEXT =
  '성수동 소금빵 맛집 베통 다녀왔어요 🥐\nhttps://www.instagram.com/reel/C8xSg2abcdE/?igsh=xyz 더 보기';
check('A1 인스타 공유 글자에서 릴스 링크만 뽑는다', firstLinkIn(IG_TEXT) === 'https://www.instagram.com/reel/C8xSg2abcdE/?igsh=xyz', firstLinkIn(IG_TEXT));
check('A2 링크 뒤 문장부호는 떼어 낸다', trimLink('https://youtu.be/OoTifH1gTG0,') === 'https://youtu.be/OoTifH1gTG0');
check('A3 괄호로 감싼 링크도 안전하게', firstLinkIn('(https://www.instagram.com/reel/AbC123/)') === 'https://www.instagram.com/reel/AbC123/');
check('A4 링크 말고 남는 글자만 캡션으로', textWithoutLink(IG_TEXT).indexOf('소금빵') >= 0 && textWithoutLink(IG_TEXT).indexOf('http') < 0);
check('A5 링크가 없으면 빈 문자열', firstLinkIn('성수동 소금빵 맛집') === '');

// ── B. 출처 ─────────────────────────────────────────────
check('B1 인스타그램', shareSourceOf('https://www.instagram.com/reel/AbC/').sourceLabel === '인스타그램');
check('B2 유튜브 쇼츠', shareSourceOf('https://youtube.com/shorts/OoTifH1gTG0').source === 'youtube');
check('B3 유튜브 단축 주소', shareSourceOf('https://youtu.be/OoTifH1gTG0').source === 'youtube');
check('B4 틱톡', shareSourceOf('https://www.tiktok.com/@a/video/123').source === 'tiktok');
check('B5 네이버 지도 공유(naver.me)', shareSourceOf('https://naver.me/abc123').source === 'navermap');
check('B6 카카오맵 공유', shareSourceOf('https://kko.to/abcd').source === 'navermap');
check('B7 그 밖의 사이트는 링크로', shareSourceOf('https://blog.example.com/post/1').sourceLabel === '링크');

// ── C. 정리(normalize) ───────────────────────────────────
const ig = normalizeSharedLink({ text: IG_TEXT, app: 'ios' });
check('C1 인스타 공유 → 링크·출처·캡션', ig && ig.url.indexOf('instagram.com/reel/') > 0 && ig.source === 'instagram' && ig.text.indexOf('소금빵') >= 0, JSON.stringify(ig));
check('C2 어디로 들어왔는지 함께 남는다', ig && ig.app === 'ios');
check('C3 링크만 와도 된다', normalizeSharedLink({ url: 'https://youtu.be/OoTifH1gTG0' }).url === 'https://youtu.be/OoTifH1gTG0');
check('C4 링크가 하나도 없으면 null (지어내지 않음)', normalizeSharedLink({ text: '성수동 소금빵' }) === null);
check('C5 빈 입력도 null', normalizeSharedLink({}) === null && normalizeSharedLink() === null);
check('C6 아주 긴 캡션은 500자까지만', normalizeSharedLink({ text: 'x'.repeat(900) + ' https://youtu.be/OoTifH1gTG0' }).text.length <= 500);
const titleOnly = normalizeSharedLink({ url: 'https://naver.me/x1', title: '을지로 노가리골목' });
check('C7 제목만 따로 와도 안내 문구로 남긴다', titleOnly && titleOnly.text === '을지로 노가리골목', JSON.stringify(titleOnly));

// ── D. 웹 쿼리(?shared_url=) ──────────────────────────────
const web = readSharedLinkFromQuery('?shared_url=' + encodeURIComponent('https://www.instagram.com/reel/AbC123/') + '&share_text=' + encodeURIComponent('성수동 소금빵'));
check('D1 PWA 공유로 들어온 주소를 읽는다', web && web.url === 'https://www.instagram.com/reel/AbC123/' && web.app === 'web', JSON.stringify(web));
const webWithText = readSharedLinkFromQuery('?share_text=' + encodeURIComponent('베통 성수 https://naver.me/zz1'));
check('D2 링크가 share_text 안에만 있어도 찾는다', webWithText && webWithText.url === 'https://naver.me/zz1');
check('D3 공유 파라미터가 없으면 null', readSharedLinkFromQuery('?utm_source=homescreen') === null);
check('D4 지도 공유(?share=r2-…)와 섞이지 않는다', readSharedLinkFromQuery('?share=r2-abc') === null);
check('D5 ?tab=paste 를 알아본다', asksForPasteTab('?tab=paste') === true && asksForPasteTab('?tab=map') === false);
check('D6 window 가 없는 환경에서도 안전', clearSharedLinkFromLocation() === false);

// ── E. 저장 화면 요청 ────────────────────────────────────
const req = sharedLinkRequest(ig, 7);
check('E1 링크 요청 — 링크 탭 · 자동 추출', req && req.mode === 'link' && req.auto === true && req.url === ig.url && req.id === 7, JSON.stringify(req));
check('E2 출처 이름을 함께 넘긴다', req.sourceLabel === '인스타그램');
check('E3 링크가 없으면 요청도 없다', sharedLinkRequest(null, 1) === null);
check('E4 안내 문구에 출처가 들어간다', sharedToastMessage(ig) === '인스타그램에서 공유한 링크를 저장 화면에 채웠어요', sharedToastMessage(ig));

// ── F. 배선 ─────────────────────────────────────────────
const appSource = read('App.js');
const pasteSource = read('src/screens/PasteScreen.js');
const manifest = JSON.parse(read('public/manifest.json'));
const nativeSource = read('src/services/shareIntentNative.js');

check('F1 App: 공유 링크를 저장 탭으로 연다', appSource.indexOf('openSharedLink') > 0 && appSource.indexOf("setTab('paste')") > 0);
check('F2 App: 웹 ?shared_url= 를 읽는다', appSource.indexOf('readSharedLinkFromLocation') > 0);
check('F3 App: 네이티브 공유(새로 열림·켜진 상태) 둘 다 받는다', appSource.indexOf('readNativeShare') > 0 && appSource.indexOf('onNativeShare') > 0);
check('F4 PasteScreen: 공유 링크를 채우고 바로 추출한다', pasteSource.indexOf("request.mode === 'link'") > 0 && pasteSource.indexOf('runExtract(wantedUrl)') > 0);
check('F5 manifest: Web Share Target(GET · shared_url)', manifest.share_target && manifest.share_target.method === 'GET' && manifest.share_target.params.url === 'shared_url');
check('F6 네이티브 다리는 웹에서 모듈을 부르지 않는다', nativeSource.indexOf("Platform.OS === 'web'") > 0 && nativeSource.indexOf("require('expo-share-intent')") > 0);
check('F7 홈 화면 바로가기(?tab=paste)도 저장 탭으로', manifest.shortcuts.some((s) => s.url.indexOf('tab=paste') > 0));

if (fails) {
  console.log('\nSHARE_INTENT_TEST_FAILED (' + fails + ')');
  process.exit(1);
}
console.log('\nSHARE_INTENT_TESTS_OK');
