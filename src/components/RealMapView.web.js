/**
 * src/components/RealMapView.web.js
 * ─────────────────────────────────────────────────────────────
 * v2.33.1 — 🎯 **지도를 옮긴 뒤 꾹 누르기 좌표**
 *   · 증상: 지도를 멀리 옮기고 꾹 누르면 그 자리 장소를 못 찾고, 내 위치 근처(처음 화면) 주소가 나옴
 *   · 원인: `projection.fromOffsetToCoord(p)` 는 컨테이너 픽셀이 아니라 **offset 좌표계**를 받는데
 *     그 좌표계가 `containerTopLeft`(= 지도 끌기 누적) 만큼 어긋나 있음
 *   · 고침: 화면 한가운데 offset + (누른 픽셀 − 화면 크기/2) → `fromOffsetToCoord` (naverCoordAtPress)
 *
 * v2.5 — 📍 **줌 겹침 방지(클러스터링)**
 *   · 지도가 `idle` / `zoom_changed` 될 때마다 화면 픽셀 좌표로 핀 사이 거리를 재서,
 *     46px 안에 2곳 이상 겹치면 **숫자 배지 클러스터**(예: `3`)로 묶습니다.
 *     (네이버: `getProjection().fromCoordToOffset`, Leaflet: `latLngToContainerPoint`)
 *   · 배지를 탭하면 그 무리의 핀들이 화면에서 벌어지도록 **fitBounds / 확대** — 개별 핀과
 *     가게 이름 라벨이 펼쳐집니다. 줌을 더 키우면 자동으로 개별 핀으로 풀립니다.
 *   · 선택된 핀(상세 시트가 열린 핀)은 무리에 숨기지 않고 항상 혼자 보여 줍니다.
 *   · 묶음 계산 자체는 `src/utils/cluster.js` 의 순수 함수 — 네이버·Leaflet 이 같은 규칙을 씁니다.
 *
 * v2.4 — 분류별 **핀 색을 getCategoryColor 하나로 통일** (상단 필터 칩·상세 배지·내 정보 점과 같은 색)
 *   · 맛집 #0D9488 · 카페 #D97706 · 가볼곳 #3B82F6 · 커스텀은 팔레트에서 서로 다른 고유 색
 *   · 선택된 핀도 분류 색을 유지 — 강조는 크기(18→26) + 두꺼운 흰 테두리 + 라벨이 그 분류 색으로 채워짐
 *
 * v2.3 — 핀 **아래에 가게 이름 라벨**을 붙였습니다(흰 알약 + 진한 글씨 + 분류 색 얇은 테두리).
 *   · 라벨은 핀 content 안에서 **동그라미 아래 가운데**에 붙고, content 를 `translateX(-50%)`
 *     로 가운데 정렬한 뒤 anchor 를 (0, size/2) 로 두어 **라벨 폭과 상관없이 동그라미 중심이
 *     정확히 위경도에** 옵니다(네이버 지도 마커 element 는 overflow: visible).
 *   · 긴 이름은 max-width 112px + 말줄임(…) — `한성치킨` 같은 4~8글자는 그대로 다 보입니다.
 *   · 라벨도 마커 content 의 일부라 **탭하면 핀 상세 시트**가 그대로 열립니다.
 *
 * v1.6 — 웹 지도를 **네이버 지도(NAVER Maps Dynamic Map v3)** 로 교체
 *
 * · 1순위: 네이버 지도 (NCP Maps Dynamic Map v3, `ncpKeyId` 파라미터)
 * · 안전 폴백: 도메인 미등록 등으로 **인증 실패**(`window.navermap_authFailure`) 하거나
 *   스크립트를 못 받아오면, 하얀 화면 대신 **안내 배너 + 기존 Leaflet(OSM) 지도**로 자동 전환합니다.
 * · 지도 스크립트는 **useEffect 안에서만** 불러옵니다.
 *   → node(react-dom/server) 에서 이 컴포넌트를 렌더해도 `window is not defined` 가 나지 않습니다.
 * · 핀(카테고리별 색 + 선택 강조 + 클릭) · 내 위치 파란 점 · 반경 500m 원(naver.maps.Circle)
 *   · 확대/축소 버튼 · focus 변경 시 부드럽게 이동(panTo/morph) · 첫 화면 핀 전체 보이게(fitBounds)
 *
 * 클라이언트 아이디(`a1mxcz4n34`)는 **웹 JS 스크립트에 그대로 노출되는 공개 ID**입니다.
 * (NCP 콘솔에 등록한 도메인에서만 동작하도록 제한하는 용도 — Client Secret 과 다릅니다.)
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { AppText as Text } from './AppText';
import { Ionicons } from '@expo/vector-icons';
import { colors, mapControls, radius, tabBar, typography } from '../theme';
import { getCategoryColor, hexToRgba } from '../utils/categories';
import { normalizeCoords } from '../services/location';
import { SEARCH_FOCUS_ZOOM, SEARCH_RESULT_PADDING } from '../utils/searchNav';
// v2.48 — 🧭 동선 코스: 번호 배지·연결선은 코스 색 한 곳(utils/route)에서 가져옵니다.
import { ROUTE_COLOR } from '../utils/route';
import { bindLongPress } from './longPressGesture';
import { pressOffsetPoint } from '../utils/longPressPlace';
import {
  CLUSTER_THRESHOLD_PX,
  clusterColor,
  clusterLabel,
  clusterPoints,
  clusterSpanPx,
  clusteredIds,
  onlyClusters,
} from '../utils/cluster';

// ── 네이버 지도 설정 ──────────────────────────────────────────
/**
 * NCP Maps Dynamic Map v3 의 **공개 클라이언트 아이디**.
 * 2025년 3월 NCP 콘솔 개편 이후 신규 앱은 `ncpClientId` 가 아니라 **`ncpKeyId`** 파라미터를 씁니다.
 *   https://navermaps.github.io/maps.js.ncp/docs/tutorial-2-Getting-Started.html
 */
export const NAVER_MAP_CLIENT_ID = 'a1mxcz4n34';
export const NAVER_MAPS_ORIGIN = 'https://oapi.map.naver.com/openapi/v3/maps.js';

/** 빌드 시 주입되는 `EXPO_PUBLIC_NAVER_MAP_CLIENT_ID` → 없으면 위 상수. */
export function resolveNaverClientId() {
  try {
    if (typeof process !== 'undefined' && process && process.env) {
      const fromEnv = process.env.EXPO_PUBLIC_NAVER_MAP_CLIENT_ID;
      if (fromEnv && String(fromEnv).trim()) return String(fromEnv).trim();
    }
  } catch (e) {}
  return NAVER_MAP_CLIENT_ID;
}

/** 네이버 지도 v3 스크립트 주소 — 신규 앱 규격(`ncpKeyId`) */
export function buildNaverScriptUrl(clientId) {
  const id = (clientId && String(clientId).trim()) || NAVER_MAP_CLIENT_ID;
  return NAVER_MAPS_ORIGIN + '?ncpKeyId=' + encodeURIComponent(id);
}

/** 폴백 안내 문구 — 브리프 문구 그대로 */
export const FALLBACK_NOTICE = '네이버 콘솔에 도메인 등록 확인 중 · 임시 지도 표시';
export const FALLBACK_NOTICE_NETWORK = '네이버 지도를 불러오지 못했어요 · 임시 지도 표시';

const LEAFLET_VERSION = '1.9.4';
const LEAFLET_CSS = 'https://unpkg.com/leaflet@' + LEAFLET_VERSION + '/dist/leaflet.css';
const LEAFLET_JS = 'https://unpkg.com/leaflet@' + LEAFLET_VERSION + '/dist/leaflet.js';

// 타일: OpenStreetMap 표준 지도 (무료 · 키 없음) — 폴백 지도용
// · 2026-11 CartoDB Voyager 는 키 없는 타일에 'API KEY REQUIRED' 워터마크를 넣어 OSM 표준으로 바꿨습니다.
// · OSM 타일 이용 정책: 출처 표기 필수 · 대량 수집 금지 (개인용 앱 수준 사용은 문제 없음)
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors';

const SEOUL = { lat: 37.5665, lng: 126.978 };
const NAVER_SCRIPT_TIMEOUT_MS = 9000;

// ── 가게 이름 라벨 (v2.3) ─────────────────────────────────────
/** 라벨 최대 폭 — 넘치면 말줄임. 4~8글자(예: `한성치킨`)는 이 안에 다 들어갑니다. */
export const PIN_LABEL_MAX_WIDTH = 112;
/** 라벨 글자 크기(px) */
export const PIN_LABEL_FONT_SIZE = 11;
/** 동그라미와 라벨 사이 간격(px) */
export const PIN_LABEL_GAP = 3;
const PIN_LABEL_FONT_STACK =
  "-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif";

/** 핀 이름을 마커 HTML 에 넣기 전에 이스케이프 — 가게 이름에 `&`·`<` 가 있어도 깨지지 않게 */
export function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** 핀 동그라미 지름 — 선택하면 조금 커집니다(기존 v2.2 그대로) */
export function pinSize(selected) {
  return selected ? 26 : 18;
}

/**
 * 마커 anchor — content 왼쪽 위 기준 (0, size/2).
 * content 는 `translateX(-50%)` 로 스스로 가로 중심을 맞추므로, 라벨이 길어 content 폭이
 * 늘어나도 동그라미 중심은 언제나 위경도 위에 정확히 놓입니다.
 */
export function pinAnchor(selected) {
  return { x: 0, y: pinSize(selected) / 2 };
}

// ── 꾹 누른 자리 표시 (v2.33.0) ────────────────────────────────
/** 떨어진(꾹 누른) 자리 핀의 HTML — 딥 틸 점 + 은은한 물결 + `여기` 라벨 */
export function droppedPinHtml(label = '여기') {
  return (
    '<div style="position:relative;display:flex;flex-direction:column;align-items:center;width:max-content;' +
    'transform:translateX(-50%);-webkit-tap-highlight-color:transparent;">' +
    '<div style="position:relative;width:22px;height:22px;">' +
    '<span class="reelpin-drop-pulse" style="position:absolute;left:50%;top:50%;width:22px;height:22px;' +
    'margin:-11px 0 0 -11px;border-radius:50%;background:rgba(13,148,136,0.30);"></span>' +
    '<div style="position:absolute;left:50%;top:50%;width:16px;height:16px;margin:-8px 0 0 -8px;' +
    'box-sizing:border-box;border-radius:50%;background:#0D9488;border:3px solid #FFFFFF;' +
    'box-shadow:0 2px 8px rgba(0,0,0,0.42);"></div>' +
    '</div>' +
    '<div style="margin-top:3px;padding:2px 7px;border-radius:999px;background:#0D9488;color:#FFFFFF;' +
    'font-family:' +
    PIN_LABEL_FONT_STACK +
    ';font-size:10.5px;font-weight:900;line-height:13px;letter-spacing:-0.2px;white-space:nowrap;' +
    'box-shadow:0 2px 6px rgba(0,0,0,0.30);">' +
    escapeHtml(label) +
    '</div></div>'
  );
}

/** 떨어진 자리 핀의 anchor — 동그라미(16px) 중심이 정확히 그 좌표 위에 */
export function droppedPinAnchor() {
  return { x: 0, y: 11 };
}

const DROP_CSS =
  '@keyframes reelpinDropPulse{0%{transform:scale(0.65);opacity:0.9}' +
  '70%{transform:scale(2.2);opacity:0}100%{transform:scale(2.2);opacity:0}}' +
  '.reelpin-drop-pulse{animation:reelpinDropPulse 1.7s ease-out infinite;}';

/** 물결 애니메이션 keyframes 를 머리에 한 번만 넣습니다. (SSR 에서는 아무 일도 안 함) */
export function ensureDroppedPinStyles(doc) {
  const target = doc || (typeof document !== 'undefined' ? document : null);
  if (!target || typeof target.createElement !== 'function') return false;
  if (target.querySelector('style[data-reelpin-drop]')) return true;
  const style = target.createElement('style');
  style.setAttribute('data-reelpin-drop', '1');
  style.textContent = DROP_CSS;
  (target.head || target.body).appendChild(style);
  return true;
}

/**
 * 가게 이름 라벨 HTML
 *   · 선택 안 됨 … 흰 알약 + 진한 글씨 + **그 분류 색의 얇은 테두리**
 *   · 선택됨    … **그 분류 색 알약 + 흰 글씨** (크기 확대와 함께 선택 표시)
 *     → 선택해도 분류 색이 그대로 보여, 어떤 분류인지 헷갈리지 않습니다.
 *   · v2.10 — ✅ 가봤어요 핀은 라벨 앞에 `✓` + 초록 테두리
 *   · v2.20.1 — 핀 동그라미 위의 초록 원형 체크 배지는 없애고, **초록 텍스트 라벨만** 남깁니다
 *     (상훈 님: "가본 곳일 경우, 초록색 체크 핀은 없애고 텍스트만 지금처럼 초록색으로").
 */
export function pinLabelHtml(pin, selected, categories) {
  const name = String((pin && pin.name) || '').trim();
  if (!name) return '';
  const visited = Boolean(pin) && pin.visited === true;
  const color = pinColor(pin, selected, categories);
  const background = selected ? color : 'rgba(255,255,255,0.96)';
  const textColor = selected ? '#FFFFFF' : visited ? colors.visitDark : colors.charcoal;
  const border = selected
    ? 'rgba(255,255,255,0.85)'
    : visited
    ? hexToRgba(colors.visit, 0.7)
    : hexToRgba(color, 0.55);
  return (
    '<div style="margin-top:' +
    PIN_LABEL_GAP +
    'px;max-width:' +
    PIN_LABEL_MAX_WIDTH +
    'px;box-sizing:border-box;padding:2px 6px;border-radius:999px;background:' +
    background +
    ';border:1px solid ' +
    border +
    ';color:' +
    textColor +
    ';font-family:' +
    PIN_LABEL_FONT_STACK +
    ';font-size:' +
    PIN_LABEL_FONT_SIZE +
    'px;font-weight:800;line-height:13px;letter-spacing:-0.2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 1px 4px rgba(15,23,42,0.22);">' +
    // v2.10 — 가봤어요 핀은 라벨 앞에도 ✓ (동그라미의 초록 배지와 같은 뜻)
    (visited ? '✓ ' : '') +
    escapeHtml(name) +
    '</div>'
  );
}

/**
 * 마커 content HTML = [분류 색 동그라미] 아래 [가게 이름 라벨].
 * 네이버 지도·Leaflet(divIcon) 이 같은 HTML 을 씁니다.
 */
export function pinIconHtml(pin, selected, categories) {
  const size = pinSize(selected);
  const border = selected ? 3 : 2;
  const color = pinColor(pin, selected, categories);
  // v2.48 — 동선 모드에서 담지 않은 핀은 조금 흐리게 (담을 수 있게 그대로 누릴 수는 있습니다)
  const faded = Boolean(pin) && pin.dim === true && Number(pin.routeIndex) < 1;
  // v2.20.1 — 동그라미 위 초록 원형 체크 배지 없음. 가봤어요 표시는 아래 라벨의 초록 글씨로만.
  const circle =
    '<div style="width:' +
    size +
    'px;height:' +
    size +
    'px;box-sizing:border-box;border-radius:50%;background:' +
    color +
    ';border:' +
    border +
    'px solid #FFFFFF;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>';
  return (
    '<div style="display:flex;flex-direction:column;align-items:center;width:max-content;' +
    'transform:translateX(-50%);cursor:pointer;-webkit-tap-highlight-color:transparent;' +
    (faded ? 'opacity:0.5;' : '') +
    '">' +
    circle +
    pinLabelHtml(pin, selected, categories) +
    '</div>'
  );
}

// ── v2.48 🧭 동선 코스 핀 (번호 배지) ──────────────────────────
/** 코스 번호 배지 지름 — 일반 핀(18)보다 조금 커서 한눈에 갈라집니다 */
export const ROUTE_BADGE_SIZE = 24;

/**
 * 동선에 담은 핀의 마커 HTML = [딥 틸 번호 배지 1, 2, 3…] 아래 [가게 이름].
 *   · 색은 분류가 아니라 **코스 색 하나** — 지도 위에서 순서가 먼저 읽혀야 합니다.
 *   · 숫자는 `pin.routeIndex`(1부터) 그대로. 이름표는 코스 색 알약 + 흰 글씨.
 */
export function routePinHtml(pin) {
  const number = Math.max(1, Math.round(Number(pin && pin.routeIndex) || 1));
  const name = String((pin && pin.name) || '').trim();
  const badge =
    '<div style="width:' +
    ROUTE_BADGE_SIZE +
    'px;height:' +
    ROUTE_BADGE_SIZE +
    'px;box-sizing:border-box;border-radius:' +
    ROUTE_BADGE_SIZE / 2 +
    'px;background:' +
    ROUTE_COLOR +
    ';border:2.5px solid #FFFFFF;display:flex;align-items:center;justify-content:center;' +
    'color:#FFFFFF;font-family:' +
    PIN_LABEL_FONT_STACK +
    ';font-size:12px;font-weight:900;line-height:1;letter-spacing:-0.3px;' +
    'box-shadow:0 2px 8px rgba(15,23,42,0.45);">' +
    number +
    '</div>';
  const label = name
    ? '<div style="margin-top:' +
      PIN_LABEL_GAP +
      'px;max-width:' +
      PIN_LABEL_MAX_WIDTH +
      'px;box-sizing:border-box;padding:2px 7px;border-radius:999px;background:' +
      ROUTE_COLOR +
      ';border:1px solid rgba(255,255,255,0.85);color:#FFFFFF;font-family:' +
      PIN_LABEL_FONT_STACK +
      ';font-size:10.5px;font-weight:800;line-height:13px;letter-spacing:-0.2px;white-space:nowrap;' +
      'overflow:hidden;text-overflow:ellipsis;box-shadow:0 2px 6px rgba(0,0,0,0.30);">' +
      escapeHtml(name) +
      '</div>'
    : '';
  return (
    '<div style="display:flex;flex-direction:column;align-items:center;width:max-content;' +
    'transform:translateX(-50%);cursor:pointer;-webkit-tap-highlight-color:transparent;">' +
    badge +
    label +
    '</div>'
  );
}

/** 동선 핀 anchor — 배지(24px) 중심이 정확히 그 좌표 위에 */
export function routePinAnchor() {
  return { x: 0, y: ROUTE_BADGE_SIZE / 2 };
}

/** 동선에 담긴 핀을 순서대로 — 지도 선·번호가 같은 규칙 한 곳을 씁니다. */
export function orderedRoutePins(pins) {
  return (Array.isArray(pins) ? pins : [])
    .filter((pin) => pin && pin.id != null && Number(pin.routeIndex) > 0)
    .map((pin) => ({ pin, coords: normalizeCoords(pin), index: Number(pin.routeIndex) }))
    .filter((item) => item.coords)
    .sort((a, b) => a.index - b.index)
    .map((item) => ({ ...item.pin, lat: item.coords.lat, lng: item.coords.lng }));
}

/** 코스 선·번호를 다시 그릴지 판단하는 지문 (`a>b>c`) */
export function routeSignatureOf(pins) {
  return orderedRoutePins(pins)
    .map((pin) => String(pin.id))
    .join('>');
}

/**
 * 분류별 핀 색 — **getCategoryColor 하나**로 지도·칩·배지가 같은 색을 씁니다.
 *   맛집 #0D9488 · 카페 #D97706 · 가볼곳 #3B82F6 · 커스텀은 팔레트에서 고유 색
 * 선택된 핀도 같은 분류 색을 유지합니다(강조는 크기·테두리·라벨 색으로).
 */
export function pinColor(pin, selected, categories) {
  return getCategoryColor((pin && pin.category) || '', categories);
}

// ── 클러스터 배지 (v2.5) ─────────────────────────────────────
/** 두 자리 숫자가 되어도 잘리지 않게 조금 커집니다 */
export function clusterBadgeSize(count) {
  return Number(count) >= 10 ? 46 : 40;
}

/**
 * 클러스터 배지 HTML — 다크 네이비 원 + 흰 숫자 + 흰 테두리 + 분류 색 헤일로(분류 색 기본).
 * 무리 안 핀이 모두 같은 분류면 그 분류 색, 섞여 있으면 슬레이트 그레이. (핀·칩과 색이 어긋나지 않음)
 */
export function clusterIconHtml(count, color) {
  const size = clusterBadgeSize(count);
  const halo = typeof color === 'string' && /^#/.test(color) ? color : colors.brand;
  return (
    '<div data-cluster="' +
    escapeHtml(clusterLabel(count)) +
    '" style="display:flex;align-items:center;justify-content:center;width:' +
    size +
    'px;height:' +
    size +
    'px;box-sizing:border-box;border-radius:50%;background:#0F172A;box-shadow:0 0 0 2.5px #FFFFFF,0 0 0 5.5px ' +
    hexToRgba(halo, 0.5) +
    ',0 4px 10px rgba(15,23,42,0.38);color:#FFFFFF;font-family:' +
    PIN_LABEL_FONT_STACK +
    ';font-size:' +
    (Number(count) >= 10 ? 15 : 14) +
    'px;font-weight:900;line-height:1;letter-spacing:-0.4px;cursor:pointer;' +
    '-webkit-tap-highlight-color:transparent;">' +
    escapeHtml(clusterLabel(count)) +
    '</div>'
  );
}

/**
 * 핀 목록 → 화면 픽셀 좌표. 지도 엔진이 넘긴 투영 함수(project)를 씁니다.
 *   · project(lat, lng) → {x, y} | null
 *   · 좌표가 없거나 투영이 안 되는 핀은 조용히 건너뜁니다
 *   · 선택된 핀은 **무리에 숨기지 않도록** 뺍니다 (상세 시트가 열린 핀은 항상 혼자)
 */
export function projectPinPoints(pins, project, selectedId) {
  const out = [];
  if (typeof project !== 'function') return out;
  (Array.isArray(pins) ? pins : []).forEach((pin) => {
    if (!pin || !pin.id) return;
    if (selectedId != null && String(pin.id) === String(selectedId)) return;
    // v2.48 — 동선에 담은 핀은 번호 배지로 항상 보여야 합니다 → 무리에 숨기지 않습니다.
    if (Number(pin.routeIndex) > 0) return;
    const coords = normalizeCoords(pin);
    if (!coords) return;
    let point = null;
    try {
      point = project(coords.lat, coords.lng);
    } catch (e) {
      point = null;
    }
    if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return;
    out.push({
      id: String(pin.id),
      x: point.x,
      y: point.y,
      lat: coords.lat,
      lng: coords.lng,
      name: pin.name || '',
      category: pin.category || '',
    });
  });
  return out;
}

/**
 * 화면에 그릴 클러스터만 (2곳 이상) — 순수 함수 clusterPoints 를 그대로 씁니다.
 */
export function buildClusters(pins, project, selectedId, categories, threshold) {
  const points = projectPinPoints(pins, project, selectedId);
  const groups = onlyClusters(clusterPoints(points, { threshold: threshold || CLUSTER_THRESHOLD_PX }));
  return groups.map((group) => ({ ...group, color: clusterColor(group.members, categories) }));
}

/** 무리 상태가 실제로 바뀌었는지 비교하는 지문 — 팬(이동)만으로는 다시 그리지 않게 */
export function clusterSignature(groups) {
  return (Array.isArray(groups) ? groups : [])
    .map((group) => group.key + '@' + Math.round(group.lat * 10000) + ',' + Math.round(group.lng * 10000))
    .join(';');
}

/**
 * v2.18 — 네이버 지도가 스스로 그리는 `NAVER` 로고를 플로팅 탭바 위로 올립니다.
 *
 *   로고는 지도 컨테이너 안에 `<div style="position:absolute; bottom:0; right:0">` 로
 *   들어오기 때문에(지도 API 소유 DOM) 우리 RN 스타일로는 옮길 수 없습니다.
 *   그래서 지도 DOM 안에서 로고를 찾아 그 감싸는 absolute 박스의 `bottom` 만 바꿉니다.
 *   → 지도는 그대로 화면 끝까지 차고, 로고만 탭바 위로 살짝 뜨는 결이 됩니다.
 *
 *   px … 로고 아래에 둘 여백 (지도 컨테이너 바닥 기준)
 */
export function liftNaverLogo(node, px) {
  const lift = Number(px) || 0;
  if (!node || typeof node.querySelectorAll !== 'function') return false;
  let moved = false;
  const logos = node.querySelectorAll('img[alt="NAVER"]');
  for (let i = 0; i < logos.length; i += 1) {
    let el = logos[i];
    for (let depth = 0; depth < 6 && el && el !== node; depth += 1) {
      el = el.parentElement;
      if (!el || el === node) break;
      const inline = el.style;
      if (inline && inline.position === 'absolute') {
        inline.bottom = lift + 'px';
        moved = true;
        break;
      }
    }
  }
  return moved;
}

/**
 * v2.18 — Leaflet 폴백 지도의 아래쪽 저작자 표시(bottomleft)도 탭바 위로 올립니다.
 * (Leaflet 은 `.leaflet-bottom { bottom: 0 }` 컨테이너에 컨트롤을 그립니다)
 */
export function liftLeafletBottom(node, px) {
  const lift = Number(px) || 0;
  if (!node || !node.ownerDocument || typeof node.appendChild !== 'function') return false;
  if (node.querySelector('style[data-reelpin-lift]')) return true;
  const doc = node.ownerDocument;
  const style = doc.createElement('style');
  style.setAttribute('data-reelpin-lift', String(lift));
  style.textContent =
    '.leaflet-bottom{bottom:' + lift + 'px !important;}' +
    '.leaflet-control-attribution{margin-bottom:0 !important;}';
  node.appendChild(style);
  return true;
}

// ── 네이버 지도 로더 (브라우저에서만) ─────────────────────────
let naverPromise = null;
/** 인증 실패는 도메인 등록 전까지 계속 실패하므로, 한 번 확인되면 다시 시도하지 않습니다. */
let naverBlocked = null;
/** 지금 화면에 떠 있는 네이버 지도가 인증 실패를 통보받는 통로 */
let naverFailureListener = null;

function notifyNaverFailure(reason) {
  naverBlocked = naverBlocked || new Error(reason);
  if (typeof naverFailureListener === 'function') {
    try {
      naverFailureListener(reason);
    } catch (e) {}
  }
}

function installAuthFailureHook() {
  if (typeof window === 'undefined') return;
  // 스크립트를 넣기 **전에** 정의해야 인증 실패를 놓치지 않습니다.
  window.navermap_authFailure = function () {
    notifyNaverFailure('naver_auth');
  };
}

function naverMapsApi() {
  if (typeof window === 'undefined') return null;
  const nv = window.naver;
  if (nv && nv.maps && typeof nv.maps.Map === 'function') return nv.maps;
  return null;
}

function loadNaverMaps() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('no_dom'));
  }
  if (naverBlocked) return Promise.reject(naverBlocked);
  const already = naverMapsApi();
  if (already) return Promise.resolve(already);
  if (naverPromise) return naverPromise;

  naverPromise = new Promise((resolve, reject) => {
    let settled = false;
    let timer = null;
    const fail = (reason) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      naverPromise = null;
      reject(new Error(reason));
    };

    try {
      installAuthFailureHook();
      timer = setTimeout(() => fail('naver_timeout'), NAVER_SCRIPT_TIMEOUT_MS);

      const done = () => {
        if (settled) return;
        const api = naverMapsApi();
        if (!api) return fail('naver_missing');
        settled = true;
        if (timer) clearTimeout(timer);
        resolve(api);
      };

      const existing = document.querySelector('script[data-reelpin-naver="js"]');
      if (existing) {
        existing.addEventListener('load', done);
        existing.addEventListener('error', () => fail('naver_network'));
        return;
      }

      const script = document.createElement('script');
      script.src = buildNaverScriptUrl(resolveNaverClientId());
      script.async = true;
      script.setAttribute('data-reelpin-naver', 'js');
      script.onload = done;
      script.onerror = () => fail('naver_network');
      document.head.appendChild(script);
    } catch (e) {
      fail('naver_network');
    }
  }).catch((err) => {
    // 다음 시도(새로고침·재진입)에서 다시 받아올 수 있게 캐시를 비웁니다.
    naverPromise = null;
    throw err;
  });

  return naverPromise;
}

// ── Leaflet 로더 (폴백 지도, 브라우저에서만 한 번만) ───────────
let leafletPromise = null;

function loadLeaflet() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('no_dom'));
  }
  if (window.L && typeof window.L.map === 'function') return Promise.resolve(window.L);
  if (leafletPromise) return leafletPromise;

  leafletPromise = new Promise((resolve, reject) => {
    try {
      if (!document.querySelector('link[data-reelpin-leaflet]')) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = LEAFLET_CSS;
        link.setAttribute('data-reelpin-leaflet', 'css');
        document.head.appendChild(link);
      }

      const existing = document.querySelector('script[data-reelpin-leaflet="js"]');
      const done = () => {
        if (window.L && typeof window.L.map === 'function') resolve(window.L);
        else reject(new Error('leaflet_missing'));
      };
      if (existing) {
        existing.addEventListener('load', done);
        existing.addEventListener('error', () => reject(new Error('leaflet_network')));
        return;
      }

      const script = document.createElement('script');
      script.src = LEAFLET_JS;
      script.async = true;
      script.setAttribute('data-reelpin-leaflet', 'js');
      script.onload = done;
      script.onerror = () => reject(new Error('leaflet_network'));
      document.head.appendChild(script);
    } catch (e) {
      reject(e);
    }
  }).catch((err) => {
    // 다음 시도에서 다시 받아올 수 있게 캐시를 비웁니다.
    leafletPromise = null;
    throw err;
  });

  return leafletPromise;
}

/** RNW View 의 ref → 실제 DOM 노드 (SSR·구형 ref 형태 방어) */
function toDomNode(refValue) {
  if (!refValue) return null;
  if (typeof refValue === 'object' && refValue.nodeType === 1) return refValue;
  if (typeof refValue === 'object' && refValue._node && refValue._node.nodeType === 1) return refValue._node;
  return null;
}

function startLatLng(initialCenter, myCoords, pins) {
  return (
    normalizeCoords(initialCenter) ||
    normalizeCoords(myCoords) ||
    (pins && pins[0] ? normalizeCoords(pins[0]) : null) ||
    SEOUL
  );
}

function measuredSize(node) {
  if (!node) return null;
  const w = node.clientWidth || node.offsetWidth || 0;
  const h = node.clientHeight || node.offsetHeight || 0;
  if (!(w > 0 && h > 0)) return null;
  return { w, h };
}

/** v2.6 — fit 으로 넘어온 좌표 목록을 숫자만 남겨 정리 */
export function normalizeFitPoints(fit) {
  return (Array.isArray(fit) ? fit : []).map((point) => normalizeCoords(point)).filter(Boolean);
}

/**
 * v2.48 — 지도 여백(fitPadding) 정리 — 네 값이 모두 숫자일 때만 씁니다.
 * 동선 모드는 아래 순서 패널이 화면을 덮어 검색 결과(SEARCH_RESULT_PADDING)와 여백이 다릅니다.
 */
export function normalizeFitPadding(padding) {
  if (!padding || typeof padding !== 'object') return null;
  const pick = (key) =>
    Number.isFinite(Number(padding[key])) ? Math.max(0, Number(padding[key])) : null;
  const top = pick('top');
  const right = pick('right');
  const bottom = pick('bottom');
  const left = pick('left');
  if (top === null || right === null || bottom === null || left === null) return null;
  return { top, right, bottom, left };
}

// ═════════════════════════════════════════════════════════════
// 1) 네이버 지도 (1순위)
// ═════════════════════════════════════════════════════════════
function NaverMap({
  pins,
  selectedId,
  onSelect,
  myCoords,
  focus,
  focusKey,
  fit,
  fitKey,
  radiusMeters = 500,
  initialCenter,
  initialZoom = 13,
  categories,
  controlsRef,
  onReady,
  onFail,
  // v2.33.0 — 지도 꾹 누르기
  onLongPress,
  droppedPoint,
  focusAnchorY = 0.5,
  // v2.45 — 클러스터 배지를 눌렀는데 줌으로 풀 수 없을 때(같은 자리에 겹친 핀) 그 핀들을 넘깁니다
  onClusterPress,
  // v2.48 — 동선 모드: 코스가 한 화면에 들어오도록 지도 여백을 따로 받습니다.
  fitPadding = null,
  // v2.48 — 동선 모드에서는 핀을 하나씩 다 담아야 하므로 클러스터로 묶지 않습니다.
  clusterPins = true,
}) {
  const hostRef = useRef(null);
  const mapRef = useRef(null);
  const nvRef = useRef(null);
  const markersRef = useRef(new Map());
  const meRef = useRef({ dot: null, circle: null });
  const didFitRef = useRef(false);
  const myCoordsRef = useRef(myCoords);
  const onSelectRef = useRef(onSelect);
  const onReadyRef = useRef(onReady);
  const onFailRef = useRef(onFail);
  // v2.33.0 — 꾹 누른 자리 표시 마커 + 콜백 (렌더마다 새 함수여도 지도는 다시 만들지 않습니다)
  const droppedRef = useRef(null);
  const onLongPressRef = useRef(onLongPress);
  const [ready, setReady] = useState(false);
  // v2.5 — 클러스터 배지 마커 (key = 무리 id 목록) 과 지금의 무리 상태
  const clusterMarkersRef = useRef(new Map());
  // v2.45 — 배지 클릭은 **지금의 무리**를 봅니다 (마커를 만들 때의 옛 무리를 붙잡지 않게)
  const clusterGroupsRef = useRef(new Map());
  const clusterSigRef = useRef('');
  const [clusters, setClusters] = useState([]);
  const onClusterPressRef = useRef(onClusterPress);
  // v2.48 — 동선 코스 선(흰 테두리 + 딥 틸) 두 개를 들고 있다가 순서가 바뀌면 경로만 갈아끼웁니다.
  const routeLinesRef = useRef({ sig: '', casing: null, line: null });

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);
  useEffect(() => {
    myCoordsRef.current = myCoords;
  }, [myCoords]);
  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);
  useEffect(() => {
    onFailRef.current = onFail;
  }, [onFail]);
  useEffect(() => {
    onLongPressRef.current = onLongPress;
  }, [onLongPress]);
  useEffect(() => {
    onClusterPressRef.current = onClusterPress;
  }, [onClusterPress]);

  /**
   * v2.5 — 이 순간의 화면 픽셀 좌표로 핀을 투영합니다.
   * 네이버 지도는 `getProjection().fromCoordToOffset(coord)` 로 **DOM 픽셀 좌표**를 줍니다.
   * (지도 타일 투영이 UTMK 여도 offset 은 CSS 픽셀이라, 화면에서 겹치는지 그대로 잽니다)
   */
  const projectPoint = useCallback((lat, lng) => {
    const map = mapRef.current;
    const nv = nvRef.current;
    if (!map || !nv) return null;
    let projection = null;
    try {
      projection = map.getProjection();
    } catch (e) {
      projection = null;
    }
    if (!projection || typeof projection.fromCoordToOffset !== 'function') return null;
    const offset = projection.fromCoordToOffset(new nv.LatLng(lat, lng));
    if (!offset || !Number.isFinite(offset.x) || !Number.isFinite(offset.y)) return null;
    return { x: offset.x, y: offset.y };
  }, []);

  /** 줌·이동이 멀추면 다시 묶습니다 (같은 묶음이면 다시 그리지 않습니다) */
  const recomputeClusters = useCallback(() => {
    if (!ready || !mapRef.current) return;
    // v2.48 — 동선 모드에서는 모든 핀을 하나씩 보여 줍니다(담으려면 핀을 누를 수 있어야).
    const groups = clusterPins ? buildClusters(pins, projectPoint, selectedId, categories) : [];
    const signature = clusterSignature(groups);
    if (signature === clusterSigRef.current) return;
    clusterSigRef.current = signature;
    const latest = new Map();
    groups.forEach((group) => latest.set(group.key, group));
    clusterGroupsRef.current = latest;
    setClusters(groups);
  }, [ready, pins, selectedId, categories, projectPoint, clusterPins]);

  /**
   * 클러스터 배지를 누르면 — 그 무리의 핀들이 화면에서 벌어지게 확대합니다.
   *
   * v2.45 — 세 가지를 지킵니다.
   *   ① 배지를 만들어 둔 **옛 무리**가 아니라 지금의 무리를 봅니다 (필터를 바꾼 뒤 옛 좌표로 날아가지 않게)
   *   ② 무리에 지금 화면에 없는 핀이 섞여 있으면 무시하고 다시 그립니다 (남아 있던 배지 방어)
   *   ③ 줌으로 **풀 수 없는** 무리(같은 자리에 찍힌 핀)는 확대해 봐야 그대로입니다
   *      → 확대 대신 그 핀 목록을 엽니다 (`onClusterPress`)
   */
  const expandCluster = useCallback((group) => {
    const map = mapRef.current;
    const nv = nvRef.current;
    if (!map || !nv || !group) return;
    const currentIds = new Set((Array.isArray(pins) ? pins : []).map((pin) => (pin && pin.id != null ? String(pin.id) : '')));
    const members = (group.members || []).filter(
      (member) =>
        member &&
        Number.isFinite(Number(member.lat)) &&
        Number.isFinite(Number(member.lng)) &&
        currentIds.has(String(member.id))
    );
    if (members.length < 2) {
      // 지금 핀과 맞지 않는 옛 배지 — 남겨 두지 않고 다시 계산합니다
      clusterSigRef.current = '';
      recomputeClusters();
      return;
    }
    // 화면 픽셀은 지금 투영으로 다시 잽니다 (배지를 만들 때의 옛 좌표가 아니라)
    const fresh = members.map((member) => {
      const projected = projectPoint(Number(member.lat), Number(member.lng));
      return projected ? { ...member, x: projected.x, y: projected.y } : member;
    });
    const span = clusterSpanPx({ ...group, members: fresh });
    const spread = Math.max(span.w, span.h);
    const maxZoom = (() => {
      try {
        return map.getMaxZoom();
      } catch (e) {
        return 19;
      }
    })();
    const zoom = Number(map.getZoom()) || 14;
    // v2.45 — 최대 줌에서도 기준 거리(22px) 안이면 **어떻게 확대해도 풀리지 않는** 무리입니다.
    //   그때는 확대 대신 목록에서 고르게 합니다 (눌러도 화면이 그대로이던 문제).
    const cannotSplit = spread * Math.pow(2, maxZoom - zoom) < CLUSTER_THRESHOLD_PX;
    try {
      if (cannotSplit) {
        if (typeof onClusterPressRef.current === 'function') onClusterPressRef.current(members.map((member) => member.id));
        return;
      }
      if (spread >= 2 && zoom < maxZoom) {
        // 무리 전체가 보이도록 범위를 맞춥니다 (= 22px 안에 있던 핀이 화면에서 크게 벌어짐)
        const bounds = new nv.LatLngBounds();
        members.forEach((member) => bounds.extend(new nv.LatLng(Number(member.lat), Number(member.lng))));
        map.fitBounds(bounds, { top: 110, right: 64, bottom: 180, left: 64, maxZoom });
        return;
      }
      if (zoom < maxZoom) {
        // 실제로 거의 같은 자리에 찍힌 핀 — 한 단계씩 더 깊이 들어갑니다
        map.morph(new nv.LatLng(Number(group.lat), Number(group.lng)), Math.min(zoom + 2, maxZoom), {
          duration: 500,
          easing: 'easeOutCubic',
        });
        return;
      }
      // 최대 줌에서도 겹쳐 있는 핀 — 확대로는 풀리지 않으므로 목록에서 고르게 합니다
      if (typeof onClusterPressRef.current === 'function') onClusterPressRef.current(members.map((member) => member.id));
    } catch (e) {}
  }, [pins, recomputeClusters, projectPoint]);

  // 1) 지도 초기화 — 여기서만 네이버 지도/DOM 을 건드립니다.
  useEffect(() => {
    let cancelled = false;
    let resizeObserver = null;
    let detachLongPress = null;
    const start = startLatLng(initialCenter, myCoordsRef.current, pins);

    // 인증 실패는 지도 생성 뒤에 늦게 올 수도 있어, 화면이 살아 있는 동안 계속 듣습니다.
    naverFailureListener = (reason) => {
      if (!cancelled) onFailRef.current(reason || 'naver_auth');
    };

    loadNaverMaps()
      .then((nv) => {
        if (cancelled) return;
        const node = toDomNode(hostRef.current);
        if (!node) {
          onFailRef.current('no_node');
          return;
        }
        const size = measuredSize(node);
        const map = new nv.Map(
          node,
          Object.assign(
            {
              center: new nv.LatLng(start.lat, start.lng),
              zoom: initialZoom,
              minZoom: 3,
              maxZoom: 19,
              zoomControl: false,
              scaleControl: false,
              mapDataControl: false,
              logoControl: true,
            },
            size ? { size: new nv.Size(size.w, size.h) } : {}
          )
        );
        nvRef.current = nv;
        mapRef.current = map;

        // v2.33.0 — 꾹 누르기: 손가락이 멈춘 화면 픽셀을 지도 좌표로 바꿔 화면에 알립니다.
        //   v2.33.1 — 옮긴 지도에서도 누른 자리가 그대로 나오게 (naverCoordAtPress)
        //   · 지도를 끌거나 두 손가락으로 확대하면 bindLongPress 쪽에서 취소됩니다
        ensureDroppedPinStyles();
        detachLongPress = bindLongPress(node, {
          onLongPress: (press) => {
            const current = mapRef.current;
            const api = nvRef.current;
            if (!current || !api || typeof onLongPressRef.current !== 'function') return;
            const coord = naverCoordAtPress(api, current, press);
            if (!coord) return;
            onLongPressRef.current({ lat: coord.lat(), lng: coord.lng() });
          },
        });

        const applySize = () => {
          if (cancelled || mapRef.current !== map) return;
          const next = measuredSize(node);
          if (!next) return;
          try {
            map.setSize(new nv.Size(next.w, next.h));
          } catch (e) {}
          // v2.18 — 크기가 바뀔 때마다 로고를 플로팅 탭바 위로 다시 올립니다.
          liftNaverLogo(node, tabBar.floatTop + 6);
        };

        // RNW 레이아웃이 늦게 잡히는 경우가 있어 한 번 더 크기를 알려 줍니다.
        setTimeout(applySize, 80);
        // v2.18 — 로고 DOM 은 **지도 타일이 그려진 뒤**에 들어옵니다. 한 번 더 잡고,
        //          늦게 붙는 경우까지 놓치지 않게 지도 DOM 변화를 지켜보다가 로고가 보이면 올립니다.
        const LOGO_LIFT_PX = tabBar.floatTop + 6;
        const liftLogoNow = () => liftNaverLogo(node, LOGO_LIFT_PX);
        [setTimeout(applySize, 600), setTimeout(liftLogoNow, 120), setTimeout(liftLogoNow, 900), setTimeout(liftLogoNow, 2200)].forEach((t) => {
          if (t && typeof t.unref === 'function') t.unref();
        });
        liftLogoNow();
        if (typeof MutationObserver === 'function') {
          logoObserver = new MutationObserver(() => {
            if (liftLogoNow()) logoObserver.disconnect();
          });
          logoObserver.observe(node, { childList: true, subtree: true });
        }
        if (typeof ResizeObserver === 'function') {
          resizeObserver = new ResizeObserver(applySize);
          resizeObserver.observe(node);
        }

        controlsRef.current = {
          zoomIn: () => {
            try {
              map.setZoom(Math.min(map.getZoom() + 1, map.getMaxZoom()), true);
            } catch (e) {}
          },
          zoomOut: () => {
            try {
              map.setZoom(Math.max(map.getZoom() - 1, map.getMinZoom()), true);
            } catch (e) {}
          },
        };
        setReady(true);
        if (typeof onReadyRef.current === 'function') onReadyRef.current();
      })
      .catch((err) => {
        if (!cancelled) onFailRef.current((err && err.message) || 'naver_failed');
      });

    return () => {
      cancelled = true;
      if (naverFailureListener) naverFailureListener = null;
      if (controlsRef) controlsRef.current = null;
      if (logoObserver) {
        try {
          logoObserver.disconnect();
        } catch (e) {}
        logoObserver = null;
      }
      if (resizeObserver) {
        try {
          resizeObserver.disconnect();
        } catch (e) {}
      }
      if (typeof detachLongPress === 'function') detachLongPress();
      detachLongPress = null;
      markersRef.current.clear();
      clusterMarkersRef.current.clear();
      meRef.current = { dot: null, circle: null };
      droppedRef.current = null;
      // v2.48 — 동선 코스 선도 지도와 함께 사라집니다(참조만 비움).
      routeLinesRef.current = { sig: '', casing: null, line: null };
      const map = mapRef.current;
      mapRef.current = null;
      if (map) {
        try {
          map.destroy();
        } catch (e) {}
      }
    };
    // 최초 1회만 — 이후 변화는 아래 effect 들이 반영합니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2) 핀 마커 (카테고리 색 + 선택 강조 + 클릭 → onSelect) — **클러스터에 들어간 핀은 숨김**
  useEffect(() => {
    const map = mapRef.current;
    const nv = nvRef.current;
    if (!map || !nv || !ready) return;

    const hidden = clusteredIds(clusters);
    const alive = new Set();
    (pins || []).forEach((pin) => {
      const coords = normalizeCoords(pin);
      if (!coords || !pin.id) return;
      if (hidden.has(String(pin.id))) return;
      alive.add(pin.id);
      const isOn = pin.id === selectedId;
      // v2.48 — 담은 핀은 번호 배지(1, 2, 3…), 나머지는 예전 그대로.
      const onRoute = Number(pin.routeIndex) > 0;
      const position = new nv.LatLng(coords.lat, coords.lng);
      const icon = onRoute ? routeIcon(nv, pin) : pinIcon(nv, pin, isOn, categories);

      let marker = markersRef.current.get(pin.id);
      if (!marker) {
        marker = new nv.Marker({
          position,
          map,
          icon,
          title: pin.name || '',
          zIndex: onRoute ? 150 : isOn ? 100 : 1,
          clickable: true,
        });
        nv.Event.addListener(marker, 'click', () => {
          if (typeof onSelectRef.current === 'function') onSelectRef.current(pin.id);
        });
        markersRef.current.set(pin.id, marker);
      } else {
        marker.setPosition(position);
        marker.setIcon(icon);
        marker.setTitle(pin.name || '');
        marker.setZIndex(onRoute ? 150 : isOn ? 100 : 1);
      }
    });

    // 첫 렌더에서 핀이 여러 개면 한눈에 보이게 범위를 맞춥니다 (내 위치가 이미 있으면 그대로).
    if (!didFitRef.current) {
      const coords = (pins || []).map((pin) => normalizeCoords(pin)).filter(Boolean);
      if (!normalizeCoords(myCoordsRef.current) && coords.length >= 2) {
        didFitRef.current = true;
        try {
          const bounds = new nv.LatLngBounds();
          coords.forEach((c) => bounds.extend(new nv.LatLng(c.lat, c.lng)));
          map.fitBounds(bounds, { top: 56, right: 56, bottom: 56, left: 56, maxZoom: 15 });
        } catch (e) {}
      }
    }

    Array.from(markersRef.current.keys()).forEach((id) => {
      if (alive.has(id)) return;
      const marker = markersRef.current.get(id);
      try {
        marker.setMap(null);
      } catch (e) {}
      markersRef.current.delete(id);
    });
  }, [pins, selectedId, ready, categories, clusters]);

  // 2-b) 클러스터 배지 마커 + 지도 이벤트(idle·zoom_changed)로 다시 묶기 (v2.5)
  useEffect(() => {
    const map = mapRef.current;
    const nv = nvRef.current;
    if (!map || !nv || !ready) return undefined;
    let timer = null;
    const schedule = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        recomputeClusters();
      }, 60);
    };
    const idleListener = nv.Event.addListener(map, 'idle', schedule);
    const zoomListener = nv.Event.addListener(map, 'zoom_changed', schedule);
    schedule();
    return () => {
      if (timer) clearTimeout(timer);
      try {
        nv.Event.removeListener(idleListener);
      } catch (e) {}
      try {
        nv.Event.removeListener(zoomListener);
      } catch (e) {}
    };
  }, [ready, recomputeClusters]);

  // 2-c) 클러스터 배지 그리기 — 무리가 바뀌면 만들고/옮기고/지움
  useEffect(() => {
    const map = mapRef.current;
    const nv = nvRef.current;
    if (!map || !nv || !ready) return;

    const alive = new Set();
    clusters.forEach((group) => {
      if (!Number.isFinite(Number(group.lat)) || !Number.isFinite(Number(group.lng))) return;
      alive.add(group.key);
      const position = new nv.LatLng(Number(group.lat), Number(group.lng));
      const icon = clusterIcon(nv, group.count, group.color);
      let marker = clusterMarkersRef.current.get(group.key);
      if (!marker) {
        marker = new nv.Marker({
          position,
          map,
          icon,
          title: group.count + '곳',
          zIndex: 300,
          clickable: true,
        });
        const key = group.key;
        nv.Event.addListener(marker, 'click', (event) => {
          // 배지 클릭이 지도 클릭으로 번지지 않게
          if (event && typeof event.stop === 'function') event.stop();
          // v2.45 — 지금의 무리를 찾아 씁니다 (만들 때의 옛 무리가 아니라)
          expandCluster(clusterGroupsRef.current.get(key) || group);
        });
        clusterMarkersRef.current.set(group.key, marker);
      } else {
        marker.setPosition(position);
        marker.setIcon(icon);
        marker.setTitle(group.count + '곳');
      }
    });

    Array.from(clusterMarkersRef.current.keys()).forEach((key) => {
      if (alive.has(key)) return;
      const marker = clusterMarkersRef.current.get(key);
      try {
        marker.setMap(null);
      } catch (e) {}
      clusterMarkersRef.current.delete(key);
    });
  }, [clusters, ready, expandCluster]);

  // 2-d) v2.48 — 🧭 동선 코스 선: 담은 순서대로 핀을 잇는 선(흰 테두리 + 딥 틸).
  //   · 2곳 미만이면 지도에서 지웁니다(동선 모드를 끄면 이 길로 사라집니다).
  //   · 순서가 같은면 경로만 갈아끼우고, 바뀌면 다시 그립니다.
  const routeSig = useMemo(() => routeSignatureOf(pins), [pins]);
  useEffect(() => {
    const map = mapRef.current;
    const nv = nvRef.current;
    if (!map || !nv || !ready) return;
    const ordered = orderedRoutePins(pins);
    const current = routeLinesRef.current;
    const clear = () => {
      if (current.casing) {
        try {
          current.casing.setMap(null);
        } catch (e) {}
      }
      if (current.line) {
        try {
          current.line.setMap(null);
        } catch (e) {}
      }
      routeLinesRef.current = { sig: '', casing: null, line: null };
    };
    if (ordered.length < 2) {
      clear();
      return;
    }
    const path = ordered.map((pin) => new nv.LatLng(Number(pin.lat), Number(pin.lng)));
    if (current.sig === routeSig && current.casing && current.line) {
      try {
        current.line.setPath(path);
        current.casing.setPath(path);
      } catch (e) {}
      return;
    }
    clear();
    try {
      const casing = new nv.Polyline({
        map,
        path,
        strokeColor: '#FFFFFF',
        strokeOpacity: 0.92,
        strokeWeight: 9,
        strokeStyle: 'solid',
        strokeLineCap: 'round',
        strokeLineJoin: 'round',
        clickable: false,
        zIndex: 55,
      });
      const line = new nv.Polyline({
        map,
        path,
        strokeColor: ROUTE_COLOR,
        strokeOpacity: 0.95,
        strokeWeight: 5,
        strokeStyle: 'solid',
        strokeLineCap: 'round',
        strokeLineJoin: 'round',
        clickable: false,
        zIndex: 56,
      });
      routeLinesRef.current = { sig: routeSig, casing, line };
    } catch (e) {}
  }, [pins, ready, routeSig]);

  // 3) 내 위치 파란 점 + 반경 500m 원
  useEffect(() => {
    const map = mapRef.current;
    const nv = nvRef.current;
    if (!map || !nv || !ready) return;

    const coords = normalizeCoords(myCoords);
    if (!coords) {
      if (meRef.current.dot) {
        try {
          meRef.current.dot.setMap(null);
        } catch (e) {}
        meRef.current.dot = null;
      }
      if (meRef.current.circle) {
        try {
          meRef.current.circle.setMap(null);
        } catch (e) {}
        meRef.current.circle = null;
      }
      return;
    }

    const position = new nv.LatLng(coords.lat, coords.lng);
    if (!meRef.current.dot) {
      meRef.current.dot = new nv.Marker({
        position,
        map,
        icon: myDotIcon(nv),
        title: '내 위치',
        zIndex: 200,
        clickable: false,
      });
    } else {
      meRef.current.dot.setPosition(position);
    }

    const circleRadius = Number(radiusMeters) > 0 ? Number(radiusMeters) : 500;
    if (!meRef.current.circle) {
      meRef.current.circle = new nv.Circle({
        map,
        center: position,
        radius: circleRadius,
        strokeColor: '#3B82F6',
        strokeWeight: 1.5,
        strokeOpacity: 0.9,
        fillColor: '#3B82F6',
        fillOpacity: 0.12,
        zIndex: 50,
      });
    } else {
      meRef.current.circle.setCenter(position);
      meRef.current.circle.setRadius(circleRadius);
    }
  }, [myCoords, radiusMeters, ready]);

  // 3-b) v2.33.0 — 꾹 누른 자리 표시(떨어진 핀). 좌표가 없어지면(닫기) 지도에서 지웁니다.
  useEffect(() => {
    const map = mapRef.current;
    const nv = nvRef.current;
    if (!map || !nv || !ready) return;
    const coords = normalizeCoords(droppedPoint);
    if (!coords) {
      if (droppedRef.current) {
        try {
          droppedRef.current.setMap(null);
        } catch (e) {}
        droppedRef.current = null;
      }
      return;
    }
    ensureDroppedPinStyles();
    const position = new nv.LatLng(coords.lat, coords.lng);
    const anchor = droppedPinAnchor();
    const icon = { content: droppedPinHtml(), anchor: new nv.Point(anchor.x, anchor.y) };
    if (!droppedRef.current) {
      droppedRef.current = new nv.Marker({
        position,
        map,
        icon,
        title: '꾹 누른 자리',
        zIndex: 400,
        clickable: false,
      });
    } else {
      droppedRef.current.setPosition(position);
      droppedRef.current.setIcon(icon);
      droppedRef.current.setMap(map);
    }
  }, [droppedPoint, ready]);

  // 4) focusCoords 부드럽게 이동 — v2.33.0: focusAnchorY 로 화면 위쪽에 두고 시트를 띄웁니다.
  const focusLat = normalizeCoords(focus) ? normalizeCoords(focus).lat : null;
  const focusLng = normalizeCoords(focus) ? normalizeCoords(focus).lng : null;
  useEffect(() => {
    const map = mapRef.current;
    const nv = nvRef.current;
    if (!map || !nv || !ready || focusLat === null || focusLng === null) return;
    const zoom = Math.max(map.getZoom() || initialZoom, 16);
    const size = measuredSize(toDomNode(hostRef.current)) || { w: 390, h: 700 };
    const target = naverAnchorCenter(
      nv,
      map,
      new nv.LatLng(focusLat, focusLng),
      zoom,
      size,
      focusAnchorY
    );
    try {
      // morph: 가까우면 부드럽게, 줌이 바뀌면 애니메이션만 유지
      map.morph(target, zoom, { duration: 500, easing: 'easeOutCubic' });
    } catch (e) {
      try {
        map.panTo(target);
        map.setZoom(zoom, true);
      } catch (err) {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusLat, focusLng, focusKey, ready]);

  // 5) v2.6 — 검색 결과·목록에서 고른 핀들이 **한눈에** 들어오도록 범위 맞추기
  const fitPoints = useMemo(() => normalizeFitPoints(fit), [fit]);
  useEffect(() => {
    const map = mapRef.current;
    const nv = nvRef.current;
    if (!map || !nv || !ready || !fitPoints.length) return;
    if (fitPoints.length === 1) {
      try {
        map.morph(new nv.LatLng(fitPoints[0].lat, fitPoints[0].lng), SEARCH_FOCUS_ZOOM, {
          duration: 500,
          easing: 'easeOutCubic',
        });
      } catch (e) {}
      return;
    }
    try {
      const bounds = new nv.LatLngBounds();
      fitPoints.forEach((point) => bounds.extend(new nv.LatLng(point.lat, point.lng)));
      // v2.48 — 동선 모드는 아래 순서 패널만큼 아래를 더 비웁니다(fitPadding).
      const routePad = normalizeFitPadding(fitPadding);
      const bandPad = routePad || SEARCH_RESULT_PADDING;
      if (routePad) {
        // 동선 모드 — 아래 순서 패널이 덮는 만큼 비우고 범위를 맞춥니다.
        map.fitBounds(bounds, { ...routePad, maxZoom: SEARCH_FOCUS_ZOOM });
      } else {
        map.fitBounds(bounds, { ...SEARCH_RESULT_PADDING, maxZoom: SEARCH_FOCUS_ZOOM });
      }
      /**
       * v2.48 — 지도 엔진이 여백(fitPadding)을 다르게 적용할 때가 있어, 핀 묶음이
       * **보이는 밴드(상단 바 아래 ~ 순서 패널 위)의 가운데**에 오도록 한 번 더 보정합니다.
       * (동선 모드에서 5곳이 패널 뒤로 숨던 문제)
       */
      const centerBand = () => {
        try {
          const liveMap = mapRef.current;
          const liveNv = nvRef.current;
          if (!liveMap || !liveNv) return;
          const projection = liveMap.getProjection();
          if (!projection || typeof projection.fromCoordToOffset !== 'function') return;
          const size = measuredSize(toDomNode(hostRef.current)) || { w: 390, h: 700 };
          const ys = fitPoints.map((point) =>
            projection.fromCoordToOffset(new liveNv.LatLng(point.lat, point.lng)).y
          );
          const desired = (Number(bandPad.top) + (size.h - Number(bandPad.bottom))) / 2;
          const actual = (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2;
          const diff = actual - desired;
          if (Math.abs(diff) < 6) return;
          const zoom = liveMap.getZoom();
          const scale = Math.pow(2, zoom);
          const world = projection.fromCoordToPoint(liveMap.getCenter());
          const next = projection.fromPointToCoord(new liveNv.Point(world.x, world.y + diff / scale));
          if (!next || typeof next.lat !== 'function') return;
          // 애니메이션 없이 즉시 옮깁니다 — 다음 보정(650ms)이 같은 자리를 다시 재므로,
          //   애니메이션 중에 재면 옛 위치를 읽어 두 번 밀려나는 일이 생깁니다.
          liveMap.setCenter(new liveNv.LatLng(next.lat(), next.lng()));
        } catch (e) {}
      };
      // 지도가 범위를 적용하는 시점이 타일 로딩에 따라 달라, 두 번 확인합니다(두 번째는 보통 0px).
      setTimeout(centerBand, 120);
      setTimeout(centerBand, 650);
    } catch (e) {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitPoints, fitKey, ready, fitPadding]);

  return <View ref={hostRef} style={styles.mapHost} accessibilityLabel="네이버 지도" />;
}

/**
 * v2.33.1 — 꾹 누른 **화면 픽셀** → 그 자리의 위경도 (네이버 지도).
 *
 * `projection.fromOffsetToCoord` 는 컨테이너 픽셀이 아니라 **offset 좌표계**를 받고, 그 좌표계는
 * 지도를 끌 때마다 `containerTopLeft` 만큼 어긋납니다. 그래서 지도를 옮긴 뒤 컨테이너 픽셀을
 * 그대로 넣으면 **옮기기 전 화면 자리**의 좌표가 나왔습니다(내 위치 근처에서만 주소가 맞던 이유).
 *   → 화면 한가운데 offset(fromCoordToOffset(지도 중심)) 을 기준으로 누른 픽셀만큼만 옮겨 넣습니다.
 *     (같은 픽셀 배율이라 변위는 그대로 — 지도를 얼마나 옮겼든 누른 자리가 그대로 나옵니다)
 * SDK 가 예전 모양이거나 중심·크기를 못 읽으면 마지막 수단으로 예전 방식(컨테이너 픽셀)을 씁니다.
 */
export function naverPressOffset(projection, map, press) {
  if (!projection || !map || !press) return null;
  let centerOffset = null;
  let size = null;
  try {
    if (typeof projection.fromCoordToOffset === 'function' && typeof map.getCenter === 'function') {
      centerOffset = projection.fromCoordToOffset(map.getCenter());
    }
  } catch (e) {
    centerOffset = null;
  }
  try {
    if (typeof map.getSize === 'function') {
      const raw = map.getSize();
      if (raw) size = { w: raw.width, h: raw.height };
    }
  } catch (e) {
    size = null;
  }
  return pressOffsetPoint(centerOffset, size, press);
}

/** 위 계산 → 위경도. 실패하면 null. */
export function naverCoordAtPress(nv, map, press) {
  if (!nv || !map || !press) return null;
  let projection = null;
  try {
    projection = map.getProjection();
  } catch (e) {
    projection = null;
  }
  if (!projection || typeof projection.fromOffsetToCoord !== 'function') return null;
  const isValid = (coord) =>
    Boolean(coord) && typeof coord.lat === 'function' && typeof coord.lng === 'function' &&
    Number.isFinite(coord.lat()) && Number.isFinite(coord.lng());

  const target = naverPressOffset(projection, map, press);
  if (target) {
    try {
      const coord = projection.fromOffsetToCoord(new nv.Point(target.x, target.y));
      if (isValid(coord)) return coord;
    } catch (e) {
      /* 아래 예전 방식으로 */
    }
  }
  try {
    const coord = projection.fromOffsetToCoord(new nv.Point(Number(press.x), Number(press.y)));
    return isValid(coord) ? coord : null;
  } catch (e) {
    return null;
  }
}

/**
 * v2.33.0 — 꾹 누른 자리를 화면의 `anchorY`(0~1) 위치에 보이게 하는 **지도 중심 좌표**.
 *   네이버 지도의 세계 좌표(0~256 타일)는 줌과 무관하므로, 목표 줌의 배율(2^zoom)로
 *   화면 픽셀만큼만 중심을 옮기면 됩니다. (anchorY = 0.5 면 원래 중심 그대로)
 */
export function normalizeAnchorY(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0 || n >= 1) return 0.5;
  return n;
}

export function naverAnchorCenter(nv, map, coord, zoom, size, anchorY) {
  const ratio = normalizeAnchorY(anchorY);
  const width = Number(size && (size.w != null ? size.w : size.width)) || 0;
  const height = Number(size && (size.h != null ? size.h : size.height)) || 0;
  if (!nv || !map || !coord || ratio === 0.5 || !(width > 0 && height > 0)) return coord;
  try {
    const projection = map.getProjection();
    if (!projection || typeof projection.fromCoordToPoint !== 'function') return coord;
    const scale = Math.pow(2, Number(zoom) || 0);
    const world = projection.fromCoordToPoint(coord);
    if (!world || !Number.isFinite(world.x) || !Number.isFinite(world.y)) return coord;
    // 지도 중심의 화면 offset 은 (W/2, H/2) 이고, 임의의 점은
    //   offset = (W/2, H/2) + (world − centerWorld) × 2^zoom
    // 이므로, 그 점을 (W/2, H×ratio) 에 두려면 중심을 **그 차이만큼만** 옮깁니다.
    // (target offset 을 그대로 빼면 x 가 W/2·y 가 H/2 만큼 더 밀려 점이 화면 밖으로 갑니다 — 실측으로 확인)
    // 좌우는 늘 가운데(W/2)라 x 는 그대로, 세로만 H×(ratio−0.5) 만큼 옮깁니다.
    const dy = height * ratio - height / 2;
    const nextWorld = new nv.Point(world.x, world.y - dy / scale);
    const center = projection.fromPointToCoord(nextWorld);
    if (!center || typeof center.lat !== 'function') return coord;
    return new nv.LatLng(center.lat(), center.lng());
  } catch (e) {
    return coord;
  }
}

/** Leaflet — 같은 규칙(anchorY 위치에 점을 두는 중심 좌표)을 project/unproject 로 */
export function leafletAnchorCenter(map, lat, lng, zoom, size, anchorY) {
  const ratio = normalizeAnchorY(anchorY);
  const width = Number(size && (size.w != null ? size.w : size.width)) || 0;
  const height = Number(size && (size.h != null ? size.h : size.height)) || 0;
  if (!map || ratio === 0.5 || !(width > 0 && height > 0)) return [lat, lng];
  if (typeof map.project !== 'function' || typeof map.unproject !== 'function') return [lat, lng];
  try {
    const point = map.project([lat, lng], zoom);
    const center = map.unproject(point.subtract([0, height * (ratio - 0.5)]), zoom);
    if (!center || !Number.isFinite(center.lat) || !Number.isFinite(center.lng)) return [lat, lng];
    return [center.lat, center.lng];
  } catch (e) {
    return [lat, lng];
  }
}

/** 저장 핀 — 카테고리 색 원형 + 흰 테두리(선택 시 확대) 아래에 가게 이름 라벨 */
function pinIcon(nv, pin, selected, categories) {
  const anchor = pinAnchor(selected);
  return { content: pinIconHtml(pin, selected, categories), anchor: new nv.Point(anchor.x, anchor.y) };
}

/** v2.48 — 동선에 담긴 핀은 분류 색 동그라미 대신 **번호 배지**로 그립니다. */
function routeIcon(nv, pin) {
  const anchor = routePinAnchor();
  return { content: routePinHtml(pin), anchor: new nv.Point(anchor.x, anchor.y) };
}

/** 클러스터 배지 마커 (v2.5) — 원 크기 그대로, 기준점은 원 가운데 */
function clusterIcon(nv, count, color) {
  const size = clusterBadgeSize(count);
  return { content: clusterIconHtml(count, color), anchor: new nv.Point(size / 2, size / 2) };
}

/** 내 위치 파란 점 */
function myDotIcon(nv) {
  const html =
    '<div style="width:14px;height:14px;box-sizing:border-box;border-radius:50%;background:#2563EB;' +
    'border:3px solid #FFFFFF;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>';
  return { content: html, anchor: new nv.Point(7, 7) };
}

// ═════════════════════════════════════════════════════════════
// 2) Leaflet 폴백 지도 (네이버 인증 실패·스크립트 실패 시)
// ═════════════════════════════════════════════════════════════
function LeafletMap({
  pins,
  selectedId,
  onSelect,
  myCoords,
  focus,
  focusKey,
  fit,
  fitKey,
  radiusMeters = 500,
  initialCenter,
  initialZoom = 13,
  categories,
  controlsRef,
  onReady,
  onFail,
  // v2.33.0 — 지도 꾹 누르기
  onLongPress,
  droppedPoint,
  focusAnchorY = 0.5,
  // v2.45 — 줌으로 풀 수 없는 클러스터(같은 자리 핀)는 목록으로
  onClusterPress,
  // v2.48 — 동선 모드: 코스가 한 화면에 들어오도록 지도 여백을 따로 받습니다.
  fitPadding = null,
  // v2.48 — 동선 모드에서는 핀을 하나씩 다 담아야 하므로 클러스터로 묶지 않습니다.
  clusterPins = true,
}) {
  const hostRef = useRef(null);
  const mapRef = useRef(null);
  const leafletRef = useRef(null);
  const markersRef = useRef(new Map());
  const meRef = useRef({ dot: null, circle: null });
  const didFitRef = useRef(false);
  const myCoordsRef = useRef(myCoords);
  const onSelectRef = useRef(onSelect);
  const onReadyRef = useRef(onReady);
  const onFailRef = useRef(onFail);
  const [ready, setReady] = useState(false);
  // v2.5 — 네이버 지도와 **같은 클러스터 규칙** (utils/cluster.js)
  const clusterMarkersRef = useRef(new Map());
  // v2.45 — 배지 클릭은 지금의 무리를 봅니다 (만들 때의 옛 무리가 아니라)
  const clusterGroupsRef = useRef(new Map());
  const clusterSigRef = useRef('');
  const [clusters, setClusters] = useState([]);
  // v2.33.0 — 꾹 누른 자리 표시 마커 + 콜백
  const droppedRef = useRef(null);
  const onLongPressRef = useRef(onLongPress);
  const onClusterPressRef = useRef(onClusterPress);
  // v2.48 — 동선 코스 선(흰 테두리 + 딥 틸)
  const routeLinesRef = useRef({ sig: '', casing: null, line: null });

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);
  useEffect(() => {
    myCoordsRef.current = myCoords;
  }, [myCoords]);
  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);
  useEffect(() => {
    onFailRef.current = onFail;
  }, [onFail]);
  useEffect(() => {
    onLongPressRef.current = onLongPress;
  }, [onLongPress]);
  useEffect(() => {
    onClusterPressRef.current = onClusterPress;
  }, [onClusterPress]);

  /** 이 순간의 **컨테이너 픽셀 좌표** — Leaflet 의 latLngToContainerPoint */
  const projectPoint = useCallback((lat, lng) => {
    const map = mapRef.current;
    if (!map || typeof map.latLngToContainerPoint !== 'function') return null;
    const point = map.latLngToContainerPoint([lat, lng]);
    if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return null;
    return { x: point.x, y: point.y };
  }, []);

  const recomputeClusters = useCallback(() => {
    if (!ready || !mapRef.current) return;
    // v2.48 — 동선 모드에서는 모든 핀을 하나씩 보여 줍니다(담으려면 핀을 누를 수 있어야).
    const groups = clusterPins ? buildClusters(pins, projectPoint, selectedId, categories) : [];
    const signature = clusterSignature(groups);
    if (signature === clusterSigRef.current) return;
    clusterSigRef.current = signature;
    const latest = new Map();
    groups.forEach((group) => latest.set(group.key, group));
    clusterGroupsRef.current = latest;
    setClusters(groups);
  }, [ready, pins, selectedId, categories, projectPoint, clusterPins]);

  /**
   * 클러스터 배지를 누르면 그 무리의 핀들이 화면에서 벌어지게 확대 (v2.45 — 네이버와 같은 규칙)
   *   · 옛 무리가 아니라 지금의 무리를 보고, 지금 핀에 없는 무리는 버립니다
   *   · 최대 줌에서도 겹쳐 있으면 확대 대신 그 핀 목록을 엽니다 (`onClusterPress`)
   */
  const expandCluster = useCallback((group) => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !L || !group) return;
    const currentIds = new Set((Array.isArray(pins) ? pins : []).map((pin) => (pin && pin.id != null ? String(pin.id) : '')));
    const members = (group.members || []).filter(
      (member) =>
        member &&
        Number.isFinite(Number(member.lat)) &&
        Number.isFinite(Number(member.lng)) &&
        currentIds.has(String(member.id))
    );
    if (members.length < 2) {
      clusterSigRef.current = '';
      recomputeClusters();
      return;
    }
    const fresh = members.map((member) => {
      const projected = projectPoint(Number(member.lat), Number(member.lng));
      return projected ? { ...member, x: projected.x, y: projected.y } : member;
    });
    const span = clusterSpanPx({ ...group, members: fresh });
    const spread = Math.max(span.w, span.h);
    const zoom = Number(map.getZoom()) || 14;
    const maxZoom = 19;
    const cannotSplit = spread * Math.pow(2, maxZoom - zoom) < CLUSTER_THRESHOLD_PX;
    try {
      if (cannotSplit) {
        if (typeof onClusterPressRef.current === 'function') onClusterPressRef.current(members.map((member) => member.id));
        return;
      }
      if (spread >= 2 && zoom < maxZoom) {
        const bounds = L.latLngBounds(members.map((member) => [Number(member.lat), Number(member.lng)]));
        map.flyToBounds(bounds, { padding: [64, 64], maxZoom, duration: 0.6 });
        return;
      }
      if (zoom < maxZoom) {
        map.flyTo([Number(group.lat), Number(group.lng)], Math.min(zoom + 2, maxZoom), { duration: 0.6 });
        return;
      }
      if (typeof onClusterPressRef.current === 'function') onClusterPressRef.current(members.map((member) => member.id));
    } catch (e) {}
  }, [pins, recomputeClusters, projectPoint]);

  useEffect(() => {
    let cancelled = false;
    let resizeObserver = null;
    let onWindowResize = null;
    let detachLongPress = null;

    const start = startLatLng(initialCenter, myCoordsRef.current, pins);

    loadLeaflet()
      .then((L) => {
        if (cancelled) return;
        const node = toDomNode(hostRef.current);
        if (!node) {
          onFailRef.current('no_node');
          return;
        }
        leafletRef.current = L;
        const map = L.map(node, {
          center: [start.lat, start.lng],
          zoom: initialZoom,
          zoomControl: false,
          attributionControl: true,
          zoomSnap: 0.5,
          tap: true,
          worldCopyJump: true,
        });

        L.tileLayer(TILE_URL, {
          maxZoom: 19,
          minZoom: 3,
          detectRetina: false,
          attribution: TILE_ATTRIBUTION,
        }).addTo(map);

        // 확대·축소는 RN 버튼(styles.zoomCol)이 담당 — Leaflet 기본 컨트롤은 끕니다.
        if (typeof L.control.attribution === 'function') {
          map.attributionControl.setPosition('bottomleft');
        }
        // v2.18 — 아래쪽 저작자 표시도 플로팅 탭바 위로
        liftLeafletBottom(node, tabBar.floatTop + 6);

        mapRef.current = map;

        // v2.33.0 — 꾹 누르기: 컨테이너 픽셀 → 위경도 (Leaflet containerPointToLatLng)
        ensureDroppedPinStyles();
        detachLongPress = bindLongPress(node, {
          onLongPress: (press) => {
            const current = mapRef.current;
            if (!current || typeof onLongPressRef.current !== 'function') return;
            let coord = null;
            try {
              coord = current.containerPointToLatLng([press.x, press.y]);
            } catch (e) {
              coord = null;
            }
            if (!coord || !Number.isFinite(coord.lat) || !Number.isFinite(coord.lng)) return;
            onLongPressRef.current({ lat: coord.lat, lng: coord.lng });
          },
        });

        // RNW 레이아웃이 늦게 잡히는 경우가 있어 한 번 더 크기를 알려 줍니다.
        setTimeout(() => {
          if (!cancelled && mapRef.current === map) {
            try {
              map.invalidateSize();
            } catch (e) {}
          }
        }, 60);

        if (typeof ResizeObserver === 'function') {
          resizeObserver = new ResizeObserver(() => {
            try {
              map.invalidateSize();
            } catch (e) {}
          });
          resizeObserver.observe(node);
        }
        if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
          onWindowResize = () => {
            try {
              map.invalidateSize();
            } catch (e) {}
          };
          window.addEventListener('resize', onWindowResize);
        }

        controlsRef.current = {
          zoomIn: () => {
            try {
              map.zoomIn(1);
            } catch (e) {}
          },
          zoomOut: () => {
            try {
              map.zoomOut(1);
            } catch (e) {}
          },
        };
        setReady(true);
        if (typeof onReadyRef.current === 'function') onReadyRef.current();
      })
      .catch((err) => {
        if (!cancelled) onFailRef.current((err && err.message) || 'leaflet_failed');
      });

    return () => {
      cancelled = true;
      if (controlsRef) controlsRef.current = null;
      if (resizeObserver) {
        try {
          resizeObserver.disconnect();
        } catch (e) {}
      }
      if (onWindowResize && typeof window !== 'undefined') {
        window.removeEventListener('resize', onWindowResize);
      }
      if (typeof detachLongPress === 'function') detachLongPress();
      detachLongPress = null;
      markersRef.current.clear();
      clusterMarkersRef.current.clear();
      meRef.current = { dot: null, circle: null };
      droppedRef.current = null;
      routeLinesRef.current = { sig: '', casing: null, line: null };
      const map = mapRef.current;
      mapRef.current = null;
      if (map) {
        try {
          map.remove();
        } catch (e) {}
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 핀 마커 (v2.3 — 동그라미 아래 가게 이름 라벨: 네이버 지도와 같은 HTML·같은 anchor 규칙)
  //          v2.5 — 클러스터에 들어간 핀은 숨김
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !L || !ready) return;

    const hidden = clusteredIds(clusters);
    const alive = new Set();
    (pins || []).forEach((pin) => {
      const coords = normalizeCoords(pin);
      if (!coords || !pin.id) return;
      if (hidden.has(String(pin.id))) return;
      alive.add(pin.id);
      const isOn = pin.id === selectedId;
      // v2.48 — 담은 핀은 번호 배지(1, 2, 3…), 나머지는 예전 그대로.
      const onRoute = Number(pin.routeIndex) > 0;
      const anchor = onRoute ? routePinAnchor() : pinAnchor(isOn);
      const icon = L.divIcon({
        html: onRoute ? routePinHtml(pin) : pinIconHtml(pin, isOn, categories),
        className: onRoute ? 'reelpin-pin-route' : 'reelpin-pin',
        iconSize: [0, 0],
        iconAnchor: [anchor.x, anchor.y],
      });

      let marker = markersRef.current.get(pin.id);
      if (!marker) {
        marker = L.marker([coords.lat, coords.lng], { icon, keyboard: false }).addTo(map);
        marker.on('click', () => {
          if (typeof onSelectRef.current === 'function') onSelectRef.current(pin.id);
        });
        markersRef.current.set(pin.id, marker);
      } else {
        marker.setLatLng([coords.lat, coords.lng]);
        marker.setIcon(icon);
      }
      if (typeof marker.setZIndexOffset === 'function') {
        marker.setZIndexOffset(onRoute ? 1500 : isOn ? 1000 : 0);
      }
    });

    if (!didFitRef.current) {
      const points = (pins || [])
        .map((pin) => normalizeCoords(pin))
        .filter(Boolean)
        .map((c) => [c.lat, c.lng]);
      if (!normalizeCoords(myCoordsRef.current) && points.length >= 2) {
        didFitRef.current = true;
        try {
          map.fitBounds(L.latLngBounds(points), { padding: [56, 56], maxZoom: 15 });
        } catch (e) {}
      }
    }

    Array.from(markersRef.current.keys()).forEach((id) => {
      if (alive.has(id)) return;
      const marker = markersRef.current.get(id);
      try {
        map.removeLayer(marker);
      } catch (e) {}
      markersRef.current.delete(id);
    });
  }, [pins, selectedId, ready, categories, clusters]);

  // v2.5 — 클러스터 다시 묶기 (zoomend · moveend)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || typeof map.on !== 'function') return undefined;
    let timer = null;
    const schedule = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        recomputeClusters();
      }, 60);
    };
    map.on('zoomend', schedule);
    map.on('moveend', schedule);
    schedule();
    return () => {
      if (timer) clearTimeout(timer);
      try {
        map.off('zoomend', schedule);
        map.off('moveend', schedule);
      } catch (e) {}
    };
  }, [ready, recomputeClusters]);

  // v2.5 — 클러스터 배지 마커 그리기 ("네이버 지도와 같은 HTML·같은 규칙")
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !L || !ready) return;

    const alive = new Set();
    clusters.forEach((group) => {
      if (!Number.isFinite(Number(group.lat)) || !Number.isFinite(Number(group.lng))) return;
      alive.add(group.key);
      const size = clusterBadgeSize(group.count);
      const icon = L.divIcon({
        html: clusterIconHtml(group.count, group.color),
        className: 'reelpin-cluster',
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });
      let marker = clusterMarkersRef.current.get(group.key);
      if (!marker) {
        marker = L.marker([Number(group.lat), Number(group.lng)], {
          icon,
          keyboard: false,
          zIndexOffset: 1200,
        }).addTo(map);
        const key = group.key;
        marker.on('click', (event) => {
          if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
          expandCluster(clusterGroupsRef.current.get(key) || group);
        });
        clusterMarkersRef.current.set(group.key, marker);
      } else {
        marker.setLatLng([Number(group.lat), Number(group.lng)]);
        marker.setIcon(icon);
      }
    });

    Array.from(clusterMarkersRef.current.keys()).forEach((key) => {
      if (alive.has(key)) return;
      const marker = clusterMarkersRef.current.get(key);
      try {
        map.removeLayer(marker);
      } catch (e) {}
      clusterMarkersRef.current.delete(key);
    });
  }, [clusters, ready, expandCluster]);

  // v2.48 — 🧭 동선 코스 선 (담은 순서대로 핀을 잇는 선 · 흰 테두리 + 딥 틸)
  const routeSigLeaflet = useMemo(() => routeSignatureOf(pins), [pins]);
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !L || !ready) return;
    const ordered = orderedRoutePins(pins);
    const current = routeLinesRef.current;
    const clear = () => {
      if (current.casing) {
        try {
          map.removeLayer(current.casing);
        } catch (e) {}
      }
      if (current.line) {
        try {
          map.removeLayer(current.line);
        } catch (e) {}
      }
      routeLinesRef.current = { sig: '', casing: null, line: null };
    };
    if (ordered.length < 2) {
      clear();
      return;
    }
    const latlngs = ordered.map((pin) => [Number(pin.lat), Number(pin.lng)]);
    if (current.sig === routeSigLeaflet && current.casing && current.line) {
      try {
        current.line.setLatLngs(latlngs);
        current.casing.setLatLngs(latlngs);
      } catch (e) {}
      return;
    }
    clear();
    try {
      const casing = L.polyline(latlngs, {
        color: '#FFFFFF',
        weight: 9,
        opacity: 0.92,
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(map);
      const line = L.polyline(latlngs, {
        color: ROUTE_COLOR,
        weight: 5,
        opacity: 0.95,
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(map);
      routeLinesRef.current = { sig: routeSigLeaflet, casing, line };
    } catch (e) {}
  }, [pins, ready, routeSigLeaflet]);

  // 내 위치 파란 점 + 반경 원
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !L || !ready) return;

    const coords = normalizeCoords(myCoords);
    if (!coords) {
      if (meRef.current.dot) {
        try {
          map.removeLayer(meRef.current.dot);
        } catch (e) {}
        meRef.current.dot = null;
      }
      if (meRef.current.circle) {
        try {
          map.removeLayer(meRef.current.circle);
        } catch (e) {}
        meRef.current.circle = null;
      }
      return;
    }

    const latlng = [coords.lat, coords.lng];
    if (!meRef.current.dot) {
      meRef.current.dot = L.circleMarker(latlng, {
        radius: 7,
        color: '#FFFFFF',
        weight: 3,
        fillColor: '#2563EB',
        fillOpacity: 1,
      }).addTo(map);
      meRef.current.dot.bindTooltip('내 위치', { direction: 'top', offset: [0, -8] });
    } else {
      meRef.current.dot.setLatLng(latlng);
    }

    const circleRadius = Number(radiusMeters) > 0 ? Number(radiusMeters) : 500;
    if (!meRef.current.circle) {
      meRef.current.circle = L.circle(latlng, {
        radius: circleRadius,
        color: '#3B82F6',
        weight: 1.5,
        opacity: 0.9,
        fillColor: '#3B82F6',
        fillOpacity: 0.12,
      }).addTo(map);
    } else {
      meRef.current.circle.setLatLng(latlng);
      meRef.current.circle.setRadius(circleRadius);
    }
  }, [myCoords, radiusMeters, ready]);

  // v2.33.0 — 꾹 누른 자리 표시(떨어진 핀). 좌표가 없어지면 닫은 것으로 보고 지웁니다.
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !L || !ready) return;
    const coords = normalizeCoords(droppedPoint);
    if (!coords) {
      if (droppedRef.current) {
        try {
          map.removeLayer(droppedRef.current);
        } catch (e) {}
        droppedRef.current = null;
      }
      return;
    }
    ensureDroppedPinStyles();
    const latlng = [coords.lat, coords.lng];
    const anchor = droppedPinAnchor();
    if (!droppedRef.current) {
      const icon = L.divIcon({
        html: droppedPinHtml(),
        className: 'reelpin-pin-drop',
        iconSize: [0, 0],
        iconAnchor: [anchor.x, anchor.y],
      });
      droppedRef.current = L.marker(latlng, { icon, keyboard: false, zIndexOffset: 2000 }).addTo(map);
    } else {
      droppedRef.current.setLatLng(latlng);
    }
  }, [droppedPoint, ready]);

  // focusCoords 부드럽게 이동 — v2.33.0: focusAnchorY 로 화면 위쪽에 두고 시트를 띄웁니다.
  const focusLat = normalizeCoords(focus) ? normalizeCoords(focus).lat : null;
  const focusLng = normalizeCoords(focus) ? normalizeCoords(focus).lng : null;
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || focusLat === null || focusLng === null) return;
    try {
      const zoom = Math.max(map.getZoom() || initialZoom, 16);
      const size = measuredSize(toDomNode(hostRef.current)) || { w: 390, h: 700 };
      const center = leafletAnchorCenter(map, focusLat, focusLng, zoom, size, focusAnchorY);
      map.flyTo(center, zoom, { duration: 0.9 });
    } catch (e) {
      try {
        map.setView([focusLat, focusLng], 16);
      } catch (err) {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusLat, focusLng, focusKey, ready]);

  // v2.6 — 검색 결과·목록의 핀들이 한눈에 들어오도록 범위 맞추기
  const fitPoints = useMemo(() => normalizeFitPoints(fit), [fit]);
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !ready || !fitPoints.length) return;
    try {
      if (fitPoints.length === 1) {
        map.flyTo([fitPoints[0].lat, fitPoints[0].lng], SEARCH_FOCUS_ZOOM, { duration: 0.6 });
        return;
      }
      if (L && typeof L.latLngBounds === 'function') {
        const pad = normalizeFitPadding(fitPadding) || SEARCH_RESULT_PADDING;
        map.flyToBounds(L.latLngBounds(fitPoints.map((point) => [point.lat, point.lng])), {
          paddingTopLeft: [pad.left, pad.top],
          paddingBottomRight: [pad.right, pad.bottom],
          maxZoom: SEARCH_FOCUS_ZOOM,
          duration: 0.6,
        });
        // v2.48 — 네이버와 같은 이유로, 핀 묶음을 **보이는 밴드 가운데**로 한 번 더 보정합니다.
        setTimeout(() => {
          try {
            const liveMap = mapRef.current;
            if (!liveMap) return;
            const zoom = liveMap.getZoom();
            const ys = fitPoints.map((point) => liveMap.project([point.lat, point.lng], zoom).y);
            const size = measuredSize(toDomNode(hostRef.current)) || { w: 390, h: 700 };
            const desired = (Number(pad.top) + (size.h - Number(pad.bottom))) / 2;
            const actual = (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2;
            const diff = actual - desired;
            if (Math.abs(diff) < 6) return;
            const center = liveMap.project(liveMap.getCenter(), zoom);
            liveMap.setView(liveMap.unproject(center.add([0, diff]), zoom), zoom, { animate: true });
          } catch (e) {}
        }, 700);
      }
    } catch (e) {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitPoints, fitKey, ready, fitPadding]);

  return <View ref={hostRef} style={styles.mapHost} accessibilityLabel="임시 지도" />;
}

// ═════════════════════════════════════════════════════════════
// 3) 껍데기 — 엔진 선택(네이버 → Leaflet 폴백) + 공용 버튼·안내
// ═════════════════════════════════════════════════════════════
export default function RealMapView({
  pins,
  selectedId,
  onSelect,
  myCoords,
  focus,
  focusKey,
  fit = null,
  fitKey = 0,
  radiusMeters = 500,
  initialCenter,
  initialZoom = 13,
  categories,
  onStatus,
  // v2.17 — 왼쪽 하단 도구 메뉴가 펼쳐져 있을 때는 지도 안내 알약을 감춥니다.
  //         (둘 다 왼쪽 아래라 펼친 카드가 안내 글자를 반쯤 가려 지저분해 보입니다)
  hideNotice = false,
  // v2.33.0 — 지도 꾹 누르기: 좌표를 알려 주고, 그 자리에 떨어진 핀을 그립니다.
  //   focusAnchorY … 그 자리가 화면의 몇 %(0~1)에 오도록 지도를 옮길지 (0.5 = 가운데)
  onLongPress = null,
  droppedPoint = null,
  focusAnchorY = 0.5,
  // v2.45 — 클러스터 배지를 눌렀을 때 줌으로 풀 수 없는 무리(같은 자리 핀)의 핀 id 들을 넘깁니다
  onClusterPress = null,
  // v2.42 — 앱이 화면 끝(홈 인디케이터)까지 그리므로 확대/축소·안내도 이만큼 올립니다(웹은 보통 0).
  bottomLift = 0,
  // v2.48 — 동선 모드: 코스 여백(fitPadding)과 지도 컨트롤 감추기(hideControls).
  //   순서 패널이 아래를 덮어 +/− 버튼이 가려지므로 그때만 감춥니다(손가락으로 확대).
  fitPadding = null,
  hideControls = false,
  // v2.48 — 동선 모드: 핀을 하나씩 고르도록 클러스터를 끕니다.
  clusterPins = true,
}) {
  const controlsRef = useRef(null);
  // 인증 실패가 이미 확인된 세션이면 곧바로 폴백 지도로 시작합니다.
  const [engine, setEngine] = useState(() => (naverBlocked ? 'leaflet' : 'naver'));
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [notice, setNotice] = useState(() => (naverBlocked ? FALLBACK_NOTICE : ''));

  useEffect(() => {
    if (typeof onStatus === 'function') onStatus(status);
  }, [status, onStatus]);

  const naverReady = useCallback(() => {
    setStatus('ready');
  }, []);

  const naverFail = useCallback((reason) => {
    setNotice(reason === 'naver_network' || reason === 'naver_timeout' || reason === 'naver_missing'
      ? FALLBACK_NOTICE_NETWORK
      : FALLBACK_NOTICE);
    setStatus('loading');
    setEngine('leaflet');
  }, []);

  const leafletReady = useCallback(() => {
    setStatus('ready');
  }, []);

  const leafletFail = useCallback(() => {
    setStatus('error');
  }, []);

  const zoom = useCallback((direction) => {
    const controls = controlsRef.current;
    if (!controls) return;
    if (direction === 'in' && typeof controls.zoomIn === 'function') controls.zoomIn();
    if (direction === 'out' && typeof controls.zoomOut === 'function') controls.zoomOut();
  }, []);

  const engineProps = {
    pins,
    selectedId,
    onSelect,
    myCoords,
    focus,
    focusKey,
    fit,
    fitKey,
    radiusMeters,
    initialCenter,
    initialZoom,
    categories,
    controlsRef,
    onLongPress,
    droppedPoint,
    focusAnchorY,
    onClusterPress,
    fitPadding,
    clusterPins,
  };

  const summary = useMemo(() => {
    if (status === 'ready') return null;
    if (status === 'error') {
      return {
        title: '지도를 불러오지 못했어요',
        sub: '인터넷 연결을 확인한 뒤 새로고침해 주세요. 핀·거리 알림은 그대로 쓸 수 있어요.',
        spinner: false,
      };
    }
    if (engine === 'naver') {
      return { title: '지도를 불러오는 중…', sub: '네이버 지도를 연결하고 있어요', spinner: true };
    }
    return { title: '지도를 불러오는 중…', sub: 'OpenStreetMap 타일을 받아오고 있어요', spinner: true };
  }, [status, engine]);

  return (
    <View style={styles.root}>
      {engine === 'naver' ? (
        <NaverMap {...engineProps} onReady={naverReady} onFail={naverFail} />
      ) : (
        <LeafletMap {...engineProps} onReady={leafletReady} onFail={leafletFail} />
      )}

      {status === 'ready' && !hideControls && (
        <View style={[styles.zoomCol, { bottom: mapControls.zoomBottom + bottomLift }]} pointerEvents="box-none">
          <Pressable
            style={[styles.zoomBtn, styles.zoomBtnTop]}
            onPress={() => zoom('in')}
            accessibilityRole="button"
            accessibilityLabel="지도 확대"
            hitSlop={6}
          >
            <Ionicons name="add" size={18} color={colors.white} />
          </Pressable>
          <Pressable
            style={styles.zoomBtn}
            onPress={() => zoom('out')}
            accessibilityRole="button"
            accessibilityLabel="지도 축소"
            hitSlop={6}
          >
            <Ionicons name="remove" size={18} color={colors.white} />
          </Pressable>
        </View>
      )}

      {!!notice && !hideNotice && !hideControls && (
        <View style={[styles.noticeWrap, { bottom: 108 + tabBar.floatTop + bottomLift }]} pointerEvents="none">
          <View style={styles.noticePill}>
            <Ionicons name="information-circle" size={12} color={colors.white} />
            <Text style={styles.noticeText} numberOfLines={2}>
              {notice}
            </Text>
          </View>
        </View>
      )}

      {summary && (
        <View style={styles.overlay} pointerEvents="none">
          <View style={styles.overlayCard}>
            {summary.spinner && <ActivityIndicator color={colors.brand} />}
            <Text style={styles.overlayTitle}>{summary.title}</Text>
            <Text style={styles.overlaySub}>{summary.sub}</Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.navy,
    overflow: 'hidden',
  },
  mapHost: {
    flex: 1,
    backgroundColor: colors.navy,
  },
  zoomCol: {
    position: 'absolute',
    // `내 위치`와 같은 오른쪽 끝선 (theme.mapControls)
    right: mapControls.rightInset,
    // v2.18 — 지도 아래 끝의 NAVER 로고·플로팅 탭바와 겹치지 않게 띄웁니다
    //          (mapControls.zoomBottom 에 탭바 높이가 이미 더해져 있습니다).
    // v2.19.2 — 스택 순서를 뒤집어 `내 위치` FAB **위**에 +/− 박스가 옵니다
    //          (mapControls.zoomBottom = actionBottom + fabSize + stackGap).
    bottom: mapControls.zoomBottom,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
  },
  zoomBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15,23,42,0.78)',
  },
  zoomBtnTop: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.24)',
  },
  noticeWrap: {
    position: 'absolute',
    left: 12,
    // v2.17 — 지도 왼쪽 하단에 도구 버튼(44) + 개수 알약(≈31) + 간격(8)이 자리 잡아,
    //         예전 bottom:56 이면 알약과 겹쳤습니다(MapToolsMenu). 그 위로 올립니다.
    // v2.18 — 플로팅 탭바(floatTop 70)만큼 더 올립니다.
    bottom: 108 + tabBar.floatTop,
    maxWidth: '74%',
  },
  noticePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(15,23,42,0.86)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  noticeText: {
    color: '#E4EAF4',
    fontSize: 10.5,
    fontWeight: '700',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  overlayCard: {
    backgroundColor: 'rgba(15,23,42,0.86)',
    borderRadius: radius.lg,
    paddingVertical: 16,
    paddingHorizontal: 18,
    alignItems: 'center',
    gap: 8,
    maxWidth: 300,
  },
  overlayTitle: {
    ...typography.h3,
    fontSize: 14,
    color: colors.white,
  },
  overlaySub: {
    ...typography.sub,
    fontSize: 11,
    color: '#9FB0C8',
    textAlign: 'center',
  },
});
