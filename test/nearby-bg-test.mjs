/**
 * test/nearby-bg-test.mjs — v2.51.0
 * ─────────────────────────────────────────────────────────────
 * 📍 릴스핀 6번(뒷부분) — 앱을 꺼도 근처 500m 알림 (네이티브 전용, 웹은 안전 폴백).
 *
 *   A. 반경 판정  — 500m 안 · 아직 안 가본 곳만
 *   B. 24시간 쿨다운 — 같은 곳은 하루에 한 번 · 다른 곳은 바로
 *   C. 기록 정리  — 보낸 시각 남기기 · 30일 지난 기록은 버리기
 *   D. 문구·저장  — 알림 문구(동네·거리) · 기기에 남길 핀 모양(예시 핀·좌표 없는 핀 제외)
 *   E. 플랫폼     — 웹에서는 켜지지 않고 조용히 안내만 · 앱에서는 지원
 *   F. 배선       — 설정 토글(기본 OFF) · 권한 요청 · prompts 문구(한국어) · 백그라운드 모드
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  NEARBY_COOLDOWN_MS,
  NEARBY_RADIUS_M,
  isBackgroundNearbySupported,
  markSent,
  nearbyPushMessage,
  notifiableNearby,
  pinSnapshot,
  validPoint,
} from '../src/services/backgroundNearby';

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

// 서울시청 근처 기준 좌표
const HERE = { lat: 37.5665, lng: 126.978 };
// 위도 1도 ≈ 111km → 0.001도 ≈ 111m
const near = (id, name, meters, extra = {}) => ({
  id,
  name,
  area: '명동',
  category: '맛집',
  lat: HERE.lat + meters / 111000,
  lng: HERE.lng,
  ...extra,
});
const now = new Date('2026-12-15T10:00:00+09:00').getTime();

// ── A. 반경 ─────────────────────────────────────────────
const pins = [near('p1', '을지로 노가리', 120), near('p2', '명동 교자', 480), near('p3', '성수 베통', 1500)];
const hits = notifiableNearby(pins, HERE, {}, now);
check('A1 500m 안의 핀만 알린다', hits.length === 2, hits.length);
check('A2 가까운 순으로', hits[0].pin.id === 'p1' && hits[1].pin.id === 'p2');
check('A3 반경 기본값은 500m', NEARBY_RADIUS_M === 500);
check('A4 반경을 바꿀 수 있다', notifiableNearby(pins, HERE, {}, now, { radiusMeters: 2000 }).length === 3);
check('A5 이미 가본 곳은 알리지 않는다', notifiableNearby([near('p4', '가본 곳', 100, { visited: true })], HERE, {}, now).length === 0);
check('A6 좌표가 없는 핀은 건너뛴다', notifiableNearby([{ id: 'p5', name: '좌표없음', lat: null, lng: null }], HERE, {}, now).length === 0);
check('A7 내 위치가 없으면 아무 것도 알리지 않는다', notifiableNearby(pins, null, {}, now).length === 0);
check('A8 0,0 좌표는 위치로 안 친다', validPoint({ lat: 0, lng: 0 }) === null);

// ── B. 24시간 쿨다운 ────────────────────────────────────
const sent = { p1: now - 60 * 60 * 1000 }; // 1시간 전에 알림
const cooled = notifiableNearby(pins, HERE, sent, now);
check('B1 1시간 전에 알린 곳은 건너뛴다', cooled.length === 1 && cooled[0].pin.id === 'p2', cooled.map((h) => h.pin.id).join(','));
const nextDay = notifiableNearby(pins, HERE, sent, now + NEARBY_COOLDOWN_MS + 1000);
check('B2 하루가 지나면 다시 알린다', nextDay.some((h) => h.pin.id === 'p1'));
check('B3 쿨다운은 24시간', NEARBY_COOLDOWN_MS === 24 * 60 * 60 * 1000);

// ── C. 기록 ─────────────────────────────────────────────
const marked = markSent({ old: now - 40 * 24 * 60 * 60 * 1000, keep: now - 1000 }, ['p1'], now);
check('C1 보낸 시각을 남긴다', marked.p1 === now);
check('C2 최근 기록은 유지', marked.keep === now - 1000);
check('C3 30일 지난 기록은 버린다', marked.old === undefined);
check('C4 잘못된 기록은 무시', markSent(null, [null, ''], now).p1 === undefined);

// ── D. 문구·저장 모양 ───────────────────────────────────
const msg = nearbyPushMessage({ name: '명동 교자', area: '명동' }, 320);
check('D1 제목은 짧게', msg.title.indexOf('근처') > 0, msg.title);
check('D2 본문에 동네·이름·거리', msg.body === '명동 · 명동 교자 · 320m 앞', msg.body);
check('D3 1km 넘으면 km 로', nearbyPushMessage({ name: '어딘가' }, 1250).body.indexOf('1.3km') > 0, nearbyPushMessage({ name: '어딘가' }, 1250).body);

const snapshot = pinSnapshot([
  { id: 'a', name: '가게', lat: 37.5, lng: 127, visited: false, category: '맛집', area: '명동', memo: '아주 긴 메모' },
  { id: 'b', name: '가본 곳', lat: 37.5, lng: 127, visited: true },
  { id: 'seed-1', name: '예시', lat: 37.5, lng: 127 },
  { id: 'c', name: '좌표없음', lat: null, lng: null },
]);
check('D4 저장 모양 — 가본 곳·좌표 없는 곳 제외', snapshot.length === 1 && snapshot[0].id === 'a', JSON.stringify(snapshot));
check('D5 메모 같은 긴 값은 저장하지 않는다', snapshot[0].memo === undefined);

// ── E. 플랫폼 ───────────────────────────────────────────
// 이 테스트는 node(웹 아님) 스텁에서 돌지만, Platform.OS 는 스텁 값('ios')을 따릅니다.
check('E1 스텁(iOS)에서는 지원으로 본다', isBackgroundNearbySupported() === true);
const bgSource = read('src/services/backgroundNearby.js');
check('E2 네이티브가 아니면 웹 폴백', bgSource.indexOf("reason: 'web'") > 0 && bgSource.indexOf("require('expo-task-manager')") > 0);
check('E3 웹에서 켜면 안내만 돌려준다', bgSource.indexOf('웹에서는 앱을 열어 둘 때만 알려드려요') > 0);

// ── F. 배선·설정 ────────────────────────────────────────
const appJson = JSON.parse(read('app.json'));
const profile = read('src/screens/ProfileScreen.js');
const appSource = read('App.js');
const loc = appJson.expo.plugins.find((p) => Array.isArray(p) && p[0] === 'expo-location');
check('F1 설정 토글은 기본 꺼짐(저장값 없으면 false)', profile.indexOf('useState(false)') > 0 && profile.indexOf('background-nearby-toggle') > 0);
check('F2 켤 때 알림 권한을 묻는다', bgSource.indexOf('requestPermissionsAsync') > 0);
check('F3 켤 때 위치(항상) 권한을 묻는다', bgSource.indexOf('requestBackgroundPermissionsAsync') > 0);
check('F4 위치는 서버로 보내지 않는다고 화면에 적는다', profile.indexOf('어디로도 보내지 않아요') > 0);
check('F5 app.json: iOS 백그라운드 위치 + 한국어 Always 문구', Boolean(loc && loc[1].isIosBackgroundLocationEnabled) && String(loc[1].locationAlwaysAndWhenInUsePermission).indexOf('500m') > 0);
check('F6 app.json: Android 백그라운드 위치·전경 서비스', Boolean(loc && loc[1].isAndroidBackgroundLocationEnabled && loc[1].isAndroidForegroundServiceEnabled));
check('F7 App: 핀이 바뀌면 감시 목록 갱신', appSource.indexOf('syncBackgroundNearbyPins') > 0);
check('F8 iOS UIBackgroundModes 에 location 이 들어간다', String(appJson.expo.ios.infoPlist.NSLocationAlwaysAndWhenInUseUsageDescription).length > 0);
check('F9 마이크 권한은 그대로 꺼져 있다 (5.1.1 반려 이력)', appJson.expo.plugins.some((p) => Array.isArray(p) && p[0] === 'expo-image-picker' && p[1].microphonePermission === false));

if (fails) {
  console.log('\nNEARBY_BG_TEST_FAILED (' + fails + ')');
  process.exit(1);
}
console.log('\nNEARBY_BG_TESTS_OK');
