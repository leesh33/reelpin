/**
 * test/build22-test.mjs — 🗺️ 빌드 22: 지도 핀/이름표 세로 잘림 · 백그라운드 복귀 까만 화면
 * ─────────────────────────────────────────────────────────────
 * 상훈 님 지적(빌드 21 TestFlight · 아이폰):
 *   ① `IMG_9335` — 핀 아래 이름표(`검단 아라뱃…`)의 오른쪽 절반이 잘려 보임
 *      → 네이버 마커 content 가 `width:max-content` + `translateX(-50%)` 로 마커 상자 밖으로
 *        밀려 나가 iOS WKWebView 에서 잘렸습니다. 이제 **고정 폭 박스 + 박스 가운데 anchor**.
 *   ② `IMG_9336` — 30분 이상 백그라운드 후 돌아오면 지도 자리에 까만 화면(`#0F172A`)만
 *      → iOS WKWebView 프로세스가 종료돼도 `onContentProcessDidTerminate` 가 없어 아무것도
 *        다시 그리지 못했습니다. 이제 프로세스가 죽으면 `retry` 로 key 를 올려 다시 띄웁니다.
 *
 * 실제로 페이지 스크립트를 node vm 에서 돌려 **마커 content·anchor 값**을 꺼내 확인합니다.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {
  buildMapEmbedHtml,
  EMBED_PIN_BOX_WIDTH,
  EMBED_DROP_BOX_WIDTH,
  EMBED_LABEL_MAX_WIDTH,
  EMBED_PIN_SIZE,
  EMBED_PIN_SIZE_SELECTED,
} from '../src/components/mapEmbedHtml.js';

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

// ── 1. 상수 ─────────────────────────────────────────────────
check(
  '고정 폭: 이름표 최대 폭(112) + 좌우 여백 16 = 128px',
  EMBED_LABEL_MAX_WIDTH === 112 && EMBED_PIN_BOX_WIDTH === EMBED_LABEL_MAX_WIDTH + 16 && EMBED_PIN_BOX_WIDTH === 128,
  EMBED_LABEL_MAX_WIDTH + ' / ' + EMBED_PIN_BOX_WIDTH
);
check(
  '고정 폭: 이름표가 박스보다 넓어질 수 없다 (잘림 방지의 전제)',
  EMBED_LABEL_MAX_WIDTH <= EMBED_PIN_BOX_WIDTH,
  EMBED_LABEL_MAX_WIDTH + ' ≤ ' + EMBED_PIN_BOX_WIDTH
);
check('꾹 누른 자리 핀 박스 폭 상수 존재', EMBED_DROP_BOX_WIDTH >= 48, EMBED_DROP_BOX_WIDTH);

// ── 2. 페이지 스크립트를 실제로 돌려 마커 content·anchor 확인 ──
const html = buildMapEmbedHtml();
check('페이지: translateX(-50%) 마커 정렬이 사라졌다', html.indexOf('translateX(-50%)') < 0);
check('페이지: 고정 폭 상수가 스크립트에 주입된다',
  html.indexOf('var PIN_BOX_WIDTH = ' + EMBED_PIN_BOX_WIDTH + ';') > 0 &&
    html.indexOf('var DROP_BOX_WIDTH = ' + EMBED_DROP_BOX_WIDTH + ';') > 0);

const inline = html.match(/<script>([\s\S]*?)<\/script>/);
check('페이지: 인라인 스크립트를 찾았다', !!inline);

function bootEmbed(options = {}) {
  const posted = [];
  const icons = [];
  // v2.45 — 배지·마커 상태와 클릭 핸들러, 지도 호출을 그대로 볼 수 있게 모읍니다
  const markers = [];
  const handlers = [];
  const mapCalls = { fitBounds: 0, morph: 0 };
  const hostEl = {
    clientWidth: 390,
    clientHeight: 700,
    style: {},
    addEventListener() {},
    getBoundingClientRect() {
      return { left: 0, top: 0, width: 390, height: 700 };
    },
  };
  const fallbackEl = { style: {} };

  class Point {
    constructor(x, y) { this.x = x; this.y = y; }
  }
  class LatLng {
    constructor(lat, lng) { this._lat = lat; this._lng = lng; }
    lat() { return this._lat; }
    lng() { return this._lng; }
  }
  class Size {
    constructor(w, h) { this.width = w; this.height = h; }
  }
  class LatLngBounds { extend() {} }
  class Circle {
    constructor(opts) { Object.assign(this, opts); }
    setCenter() {}
    setRadius() {}
    setMap() {}
  }
  class Marker {
    constructor(opts) {
      this.opts = opts;
      this._map = opts.map || null;
      markers.push(this);
      icons.push(opts.icon);
    }
    setPosition() {}
    setIcon(icon) { this.opts.icon = icon; icons.push(icon); }
    setTitle(t) { this.opts.title = t; }
    setZIndex(z) { this.opts.zIndex = z; }
    setMap(m) { this._map = m == null ? null : m; }
    getMap() { return this._map; }
  }
  class Map {
    getProjection() {
      const project = typeof options.project === 'function' ? options.project : () => ({ x: 120, y: 240 });
      return {
        fromCoordToOffset: (latlng) => project(latlng.lat(), latlng.lng()),
        fromOffsetToCoord: () => new LatLng(37.58, 126.71),
        fromCoordToPoint: () => ({ x: 1, y: 1 }),
        fromPointToCoord: () => new LatLng(37.58, 126.71),
      };
    }
    getZoom() { return options.zoom != null ? options.zoom : 14; }
    getMaxZoom() { return 19; }
    getMinZoom() { return 3; }
    setSize() {}
    setZoom() {}
    morph() { mapCalls.morph += 1; }
    fitBounds() { mapCalls.fitBounds += 1; }
    getCenter() { return new LatLng(37.58, 126.71); }
    getSize() { return new Size(390, 700); }
  }
  const maps = {
    Point,
    LatLng,
    Size,
    LatLngBounds,
    Circle,
    Marker,
    Map,
    Event: {
      addListener: (target, type, fn) => {
        handlers.push({ target, type, fn });
        return {};
      },
    },
  };
  const sandbox = {
    document: {
      readyState: 'complete',
      getElementById: (id) => (id === 'map' ? hostEl : fallbackEl),
      addEventListener() {},
    },
    window: {
      naver: { maps },
      ReactNativeWebView: { postMessage: (m) => posted.push(m) },
      addEventListener() {},
      innerWidth: 390,
      innerHeight: 700,
    },
    setTimeout: () => 0,
    clearTimeout: () => {},
    console,
  };
  vm.createContext(sandbox);
  vm.runInContext(inline[1], sandbox, { filename: 'map-embed.js' });
  return { win: sandbox.window, posted, icons, markers, handlers, mapCalls };
}

const embed = bootEmbed();
check('부팅: 페이지가 RN 으로 ready 를 보냈다',
  embed.posted.some((raw) => raw.indexOf('"ready"') > 0));

embed.win.__reelpinReceive({
  type: 'state',
  pins: [{ id: 'pin-1', name: '검단 아라뱃길', lat: 37.58, lng: 126.71, color: '#0D9488' }],
  selectedId: null,
});
const plain = embed.icons[embed.icons.length - 1];
check('핀: 마커가 그려졌다', !!plain && typeof plain.content === 'string');

const plainContent = String((plain && plain.content) || '');
check('핀: content 가 고정 폭 박스(128px) 안에서 가운데 정렬',
  plainContent.indexOf('width:' + EMBED_PIN_BOX_WIDTH + 'px') > 0 &&
    plainContent.indexOf('align-items:center') > 0);
check('핀: translateX 정렬을 쓰지 않는다', plainContent.indexOf('translateX') < 0);
check('핀: 이름표는 max-width 112px + 말줄임 유지',
  plainContent.indexOf('max-width:' + EMBED_LABEL_MAX_WIDTH + 'px') > 0 &&
    plainContent.indexOf('text-overflow:ellipsis') > 0 &&
    plainContent.indexOf('white-space:nowrap') > 0);
check('핀: 빈 여백은 눌리지 않고 동그라미·이름표만 눌린다',
  plainContent.indexOf('pointer-events:none') > 0 && plainContent.indexOf('pointer-events:auto') > 0);
check('핀: anchor = 박스 가운데 (width/2, size/2) — 동그라미 중심이 위경도',
  plain && plain.anchor && plain.anchor.x === EMBED_PIN_BOX_WIDTH / 2 &&
    plain.anchor.y === EMBED_PIN_SIZE / 2,
  JSON.stringify(plain && plain.anchor));

embed.win.__reelpinReceive({ type: 'state', pins: [{ id: 'pin-1', name: '검단 아라뱃길', lat: 37.58, lng: 126.71, color: '#0D9488' }], selectedId: 'pin-1' });
const selected = embed.icons[embed.icons.length - 1];
check('선택된 핀: 커진 동그라미(26)에서도 anchor 가 박스 가운데',
  selected && selected.anchor && selected.anchor.x === EMBED_PIN_BOX_WIDTH / 2 &&
    selected.anchor.y === EMBED_PIN_SIZE_SELECTED / 2,
  JSON.stringify(selected && selected.anchor));

embed.win.__reelpinReceive({ type: 'state', pins: [], selectedId: null, droppedPoint: { lat: 37.581, lng: 126.715 } });
const dropped = embed.icons[embed.icons.length - 1];
check('꾹 누른 자리 핀: 고정 폭 박스 + 가운데 anchor(11)',
  dropped && dropped.content.indexOf('width:' + EMBED_DROP_BOX_WIDTH + 'px') > 0 &&
    dropped.content.indexOf('translateX') < 0 &&
    dropped.anchor.x === EMBED_DROP_BOX_WIDTH / 2 && dropped.anchor.y === 11,
  JSON.stringify(dropped && dropped.anchor));

// ── 2-b. v2.45 — 분류 필터를 바꾼 뒤 남아 있던 클러스터 배지 · 배지 탭 ──
//   상훈 님(2026-12-01): "카페를 누르면 카페만 나와야 하는데 2로 동그랗게 표시되는 게 있고 눌리지가 않네"
//   → 원인: 핀이 바뀌어도 배지 지문을 '' 로 비웠는데, 새 화면에 클러스터가 하나도 없으면
//     '' === '' 이라 **옜 배지를 지우지 않았습니다.** 그 배지는 옜 무리를 들고 있어 눌러도 엉뚱했습니다.
const project100k = (lat, lng) => ({ x: (lng - 126) * 100000, y: (37.5 - lat) * 100000 });
const CAFE_A = { id: 'cafe-a', name: '카페 A', lat: 37.5, lng: 126.0, color: '#D97706' };
const CAFE_B = { id: 'cafe-b', name: '카페 B', lat: 37.50005, lng: 126.0, color: '#D97706' }; // 5px
const FOOD_1 = { id: 'food-1', name: '맛집 1', lat: 37.52, lng: 126.02, color: '#0D9488' };
const isBadge = (marker) => marker && marker._map && marker.opts && marker.opts.zIndex === 300;

const filterCase = bootEmbed({ project: project100k });
filterCase.win.__reelpinReceive({ type: 'state', pins: [CAFE_A, CAFE_B, FOOD_1], selectedId: null });
const badgesBefore = filterCase.markers.filter(isBadge);
check('v2.45 필터: 전체 보기에서 겹친 카페 2곳 = 배지 1개', badgesBefore.length === 1, String(badgesBefore.length));
const staleBadge = badgesBefore[0];
filterCase.win.__reelpinReceive({ type: 'state', pins: [FOOD_1], selectedId: null });
check('v2.45 필터: 맛집만 남기면 카페 배지가 사라진다 (옛 배지 잔류 금지)',
  filterCase.markers.filter(isBadge).length === 0, String(filterCase.markers.filter(isBadge).length));
check('v2.45 필터: 사라진 배지는 지도에서 내려간다', staleBadge && staleBadge._map == null);

const coLocated = bootEmbed({ project: project100k, zoom: 19 });
coLocated.win.__reelpinReceive({ type: 'state', pins: [CAFE_A, CAFE_B], selectedId: null });
const coBadge = coLocated.markers.filter(isBadge)[0];
const coClick = coLocated.handlers.find((h) => h.target === coBadge && h.type === 'click');
check('v2.45 탭: 최대 줌에서도 겹친 핀은 목록 요청(cluster 메시지)', (() => {
  if (!coClick) return false;
  coLocated.posted.length = 0;
  coClick.fn({ stop() {} });
  const sent = coLocated.posted.map((raw) => JSON.parse(raw)).find((m) => m && m.type === 'cluster');
  return Boolean(sent) && sent.ids.length === 2;
})(), JSON.stringify(coLocated.posted));

const spreadCase = bootEmbed({ project: project100k, zoom: 12 });
spreadCase.win.__reelpinReceive({ type: 'state', pins: [CAFE_A, CAFE_B], selectedId: null });
const spreadBadge = spreadCase.markers.filter(isBadge)[0];
const spreadClick = spreadCase.handlers.find((h) => h.target === spreadBadge && h.type === 'click');
check('v2.45 탭: 줌으로 풀 수 있으면 확대(fitBounds)로 벌린다', (() => {
  if (!spreadClick) return false;
  spreadCase.posted.length = 0;
  spreadClick.fn({ stop() {} });
  const askedList = spreadCase.posted.some((raw) => raw.indexOf('cluster') > 0);
  return spreadCase.mapCalls.fitBounds === 1 && askedList === false;
})(), 'fitBounds=' + spreadCase.mapCalls.fitBounds);

const nearlyCase = bootEmbed({ project: project100k, zoom: 18 });
nearlyCase.win.__reelpinReceive({ type: 'state', pins: [CAFE_A, CAFE_B], selectedId: null });
const nearlyBadge = nearlyCase.markers.filter(isBadge)[0];
const nearlyClick = nearlyCase.handlers.find((h) => h.target === nearlyBadge && h.type === 'click');
check('v2.45 탭: 최대 줌에서도 22px 안이면 확대 대신 목록(cluster)', (() => {
  if (!nearlyClick) return false;
  nearlyCase.posted.length = 0;
  nearlyClick.fn({ stop() {} });
  return nearlyCase.posted.some((raw) => raw.indexOf('cluster') > 0) && nearlyCase.mapCalls.morph === 0 && nearlyCase.mapCalls.fitBounds === 0;
})(), 'posted=' + JSON.stringify(nearlyCase.posted) + ' morph=' + nearlyCase.mapCalls.morph);

// 옜 배지 방어 — 지금 핀에 없는 무리를 누르면 그 무리로 날아가지 않고 다시 계산합니다
const orphanCase = bootEmbed({ project: project100k, zoom: 19 });
orphanCase.win.__reelpinReceive({ type: 'state', pins: [CAFE_A, CAFE_B], selectedId: null });
const orphanBadge = orphanCase.markers.filter(isBadge)[0];
const orphanClick = orphanCase.handlers.find((h) => h.target === orphanBadge && h.type === 'click');
orphanCase.win.__reelpinReceive({ type: 'state', pins: [FOOD_1], selectedId: null });
check('v2.45 방어: 옛 무리를 눌러도 목록·확대로 새지 않는다', (() => {
  if (!orphanClick) return false;
  orphanCase.posted.length = 0;
  orphanClick.fn({ stop() {} });
  return orphanCase.posted.length === 0 && orphanCase.mapCalls.fitBounds === 0;
})());

// ── 3. 백그라운드 복귀: WebView 프로세스 종료 → 자동 재로딩 ──
const nativeMap = read('src/components/RealMapView.js');
check('iOS: onContentProcessDidTerminate 가 붙어 있다 (까만 화면의 원인)',
  /onContentProcessDidTerminate=\{retry\}/.test(nativeMap));
check('Android: onRenderProcessGone 도 같은 복구(retry)로 동작한다',
  /onRenderProcessGone=\{retry\}/.test(nativeMap) &&
    nativeMap.indexOf("onRenderProcessGone={() => setStatus('error')}") < 0);
check('복구: retry 는 reloadKey 를 올려 WebView 를 다시 띄운다',
  /const retry = useCallback\(\(\) => \{[\s\S]*?setReloadKey\(\(n\) => n \+ 1\);[\s\S]*?\}, \[\]\);/.test(nativeMap) &&
    nativeMap.indexOf('key={reloadKey}') > 0);

// ── 4. 빌드 번호 ────────────────────────────────────────────
const app = JSON.parse(read('app.json')).expo;
check('빌드: ios.buildNumber = 23 · 버전 2.40.0 유지',
  String(app.ios.buildNumber) === '23' && app.version === '2.40.0',
  app.version + ' (' + app.ios.buildNumber + ')');

if (fails) {
  console.log('\n' + fails + ' FAILED');
  process.exit(1);
}
console.log('\nALL OK — build 22');
