import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Image, Linking, Platform, SafeAreaView, StatusBar, StyleSheet, useWindowDimensions, View } from 'react-native';
// v2.41 — 📱 상단 노치(안전 영역) 높이를 실제 기기에서 읽어 상태바 배경을 칠합니다
import { SafeAreaProvider, useSafeAreaInsets, initialWindowMetrics } from 'react-native-safe-area-context';
import { AppText as Text } from './src/components/AppText';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
// v2.40.0 — 🔤 Gmarket Sans 네이티브 로딩 (웹은 index.html 의 @font-face 가 맡습니다)
import { loadAppFonts } from './src/services/fontLoader';
import * as Clipboard from 'expo-clipboard';
import MapScreen from './src/screens/MapScreen';
import PasteScreen from './src/screens/PasteScreen';
// v2.32.1 — 컬렉션 탭의 기획전 피드를 숨기는 스위치(CollectionsScreen 과 같은 값)
import CollectionsScreen, { SHOW_CURATED_FEED } from './src/screens/CollectionsScreen';
import TabBar from './src/components/TabBar';
// v2.28.0 — 상세 시트·레이어가 열려 있는 동안 하단 탭바를 숨깁니다(바닥 버튼을 가리지 않게).
import { tabBarVisibility } from './src/utils/tabBarVisibility';
// v2.35.0 — 지도 통합 검색창의 [새 장소 찾기] 요청(mode:'search' · auto:true)
import { pasteSearchRequest } from './src/utils/mapSearch';
import Toast, { toastTopBelowSheetHeader } from './src/components/Toast';
// v2.15 — 전 탭 공통 상단 다크 헤더 · 🔔 알림 모음
// v2.16 — 호갱노노처럼 헤더(🔔 · ☰) + ☰ 메뉴 시트
// v2.35.0 — 헤더 🔍 를 걷어내고, 지도 화면의 통합 검색창(MapSearchBar)이 검색을 맡습니다.
import AlertInbox from './src/components/AlertInbox';
import MenuDrawerModal from './src/components/MenuDrawerModal';
// v2.21 🛡️ 어드민 — /admin 경로면 앱 대신 어드민 화면을, 관리자 계정이면 ☰ 메뉴에 진입점을 보여 줍니다.
import AdminScreen from './src/screens/AdminScreen';
import { ADMIN_PATH_PATTERN, isAdminAccount, isAdminPreview } from './src/utils/adminAccess';
// v2.23 💬 제안 · 버그 제보 게시판 (내 정보 → 제안 · 버그 제보)
import FeedbackBoardModal from './src/components/FeedbackBoardModal';
import { buildAlertFeed } from './src/utils/alertFeed';
// v2.20.1 — 프로필 이름의 출처는 **로그인한 계정 하나** (로그아웃 = 게스트)
import { profileIdentity } from './src/utils/profileIdentity';
import { notificationPermission, requestNotificationPermission } from './src/services/notifications';
import { radiusLabel, requestCurrentPosition, writeLocationGrantedFlag } from './src/services/location';
import {
  clearBoards,
  clearCollections,
  clearPins,
  ensureBoardVoterId,
  loadBoardNick,
  loadBoards,
  loadCategories,
  loadCategoryColors,
  loadCollections,
  loadDataOwner,
  loadPins,
  loadPro,
  loadRadius,
  loadAlerts,
  saveBoardNick,
  saveBoards,
  saveCategories,
  saveCategoryColors,
  saveCollections,
  saveDataOwner,
  savePins,
  savePro,
  saveRadius,
  saveAlerts,
} from './src/storage';
import { findExistingPin, normalizePins, persistablePins, planPinAddition, withPlaceHours } from './src/utils/pins';
// v2.49.0 — 📖 재방문 로그북 (방문 기록 추가·삭제)
import { addVisitToPin, removeVisitFromPin } from './src/utils/visitLog';
import {
  addCategory,
  allCategories,
  applyCategoryRemoval,
  applyCategoryRename,
  mapLegacyCategory,
  mergeCategoryNames,
  normalizeCategoryColors,
  normalizeCategoryName,
  normalizeCustomCategories,
  removeCategory,
  removeCategoryColor,
  renameCategory,
  renameCategoryColor,
  sameCategory,
  setActiveCategoryColors,
  setCategoryColor,
  suggestCategoryColor,
} from './src/utils/categories';
import {
  clearShareFromLocation,
  readShareFromLocationDetailed,
  readShortShareIdFromLocation,
  buildShareUrl,
  canNativeShare,
  nativeShare,
  shareMessage,
  SHORT_SHARE_NOT_FOUND_MESSAGE,
} from './src/utils/shareMap';
// v2.54 — 🔗 짧은 공유 링크 (?s=<id>, 약 42자) · 실패하면 기존 ?share=r2- 로 조용히 대체
import { fetchSharedMap, resolveShareLink } from './src/services/sharedMaps';
// v2.51.0 — 📲 공유 시트(인스타·유튜브·지도) → 저장 화면 바로 추출
import {
  asksForPasteTab,
  clearSharedLinkFromLocation,
  normalizeSharedLink,
  readSharedLinkFromLocation,
  sharedLinkRequest,
  sharedToastMessage,
} from './src/services/shareIntent';
import { isNativeShareAvailable, onNativeShare, readNativeShare } from './src/services/shareIntentNative';
// v2.51.0 — 📍 앱을 꺼도 근처 500m 알림: 핀이 바뀔 때 감시 목록만 조용히 갱신
import { syncBackgroundNearbyPins } from './src/services/backgroundNearby';
import {
  createCollection,
  addPinsToCollection,
  normalizeCollections,
  pruneCollections,
  removeCollection,
  toggleCollectionPin,
  updateCollection,
} from './src/utils/collections';
// v2.31 — 🗂️ 컬렉션 기획전 · 공유 링크 (`?col=<shareId>`)
import CollectionPreviewSheet from './src/components/CollectionPreviewSheet';
import { fetchPublicBanners, fetchPublicCurated, fetchSharedCollection, sharedAsCurated } from './src/services/curation';
import {
  clearCollectionShareFromLocation,
  importSummary,
  planCuratedImport,
  readCollectionShareFromLocation,
} from './src/utils/curation';
import { isSupabaseConfigured, loadSupabaseConfig } from './src/services/supabase';
// v2.50.0 — 🤝 공동 컬렉션(보드) · 🗳️ 맛집 투표
import BoardSheet from './src/components/BoardSheet';
import { createBoardOnServer, fetchBoardFromServer, pushBoardPlaces, pushBoardVote } from './src/services/boards';
import {
  boardFromCollection,
  boardShareText,
  boardVoteRows,
  buildBoardLink,
  clearBoardFromLocation,
  mergeBoardVotes,
  normalizeBoardCode,
  normalizeBoards,
  normalizeVoter,
  placesToAdd,
  readBoardFromLocation,
  removeBoard,
  toggleBoardVote,
  upsertBoard,
} from './src/utils/boards';
import { trackVisit } from './src/services/visits';
import {
  OAUTH_PENDING_MESSAGE,
  OAUTH_PROVIDERS,
  oauthProviderReady,
  deleteCloudPin,
  deleteMyAccount,
  completeOAuthCallback,
  fetchCloudPins,
  getSession,
  onAuthStateChange,
  planCloudSync,
  signInWithEmail,
  signInWithMagicLink,
  signInWithOAuth,
  signOut as signOutCloud,
  signUpWithEmail,
  upsertCloudPins,
} from './src/services/cloudSync';
// v2.42 — 📱 아래 안전 영역(홈 인디케이터)만큼 떠 있는 UI 를 올립니다 (지도는 화면 끝까지)
import { useBottomLift } from './src/utils/safeArea';
import { colors, tabBar, typography } from './src/theme';

const TOP_INSET = Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0;

/**
 * v2.45 — 🟢 첫 화면(스플래시)은 **화면 전체를 채우는 한 장**입니다.
 *   · 네이티브 스플래시(app.json 의 splash · 같은 그림 · resizeMode cover)와
 *     앱이 준비되는 동안의 이 화면이 **같은 그림/같은 색**이라, 넘어갈 때 네모난 상자가 번쩍이지 않습니다.
 *   · 그림은 1290×2796(#0D9488 배경 + 가운데 흰 핀) — 어떤 화면비에서도 cover 로 여백 없이 채워집니다.
 */
const SPLASH_IMAGE = require('./assets/splash.png');
const SPLASH_BG = '#0D9488';

/**
 * v2.41 — 📱 **상단 상태바 시인성**
 *
 *   증상(빌드 16 · 아이폰): 맨 위 노치 영역이 **흰 배경 + 흰 글씨**라 시계·배터리가 안 보였습니다.
 *   원인: 루트 `SafeAreaView` 의 배경이 `colors.bg`(밝은 색)인데 `ExpoStatusBar style="light"`(흰 글씨)였습니다.
 *   고침: 안전 영역 **위쪽만** `AppHeader` 와 같은 다크 네이비(`#0F172A`)로 칠하고 상태바 글씨는 흰색 유지.
 *
 * v2.42 · 빌드 20 — 📱 **아래쪽(홈 인디케이터)까지 화면을 채웁니다**
 *   증상(빌드 17/19 · 아이폰 · IMG_9332): 지도 탭 맨 아래에 흰 띠가 남았습니다.
 *   원인: 루트 `SafeAreaView` 가 **아래 안전 영역(34px)을 잘라 낸 채** 그렸습니다.
 *   고침: 루트는 **위(노치)만** 비우는 `View` 로 바꾸고, 바닥에 붙는 UI 는 `useBottomLift()` 만큼
 *         스스로 올라갑니다(탭바 · 지도 버튼 · 토스트 · 목록/시트 끝 여백).
 */
const FALLBACK_METRICS = {
  frame: { x: 0, y: 0, width: 0, height: 0 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

export default function App() {
  // SSR·웹·테스트에서도 처음부터 안전 영역 값이 있도록 0 값 지표를 함께 넘깁니다.
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics || FALLBACK_METRICS}>
      <AppShell />
    </SafeAreaProvider>
  );
}

function AppShell() {
  const insets = useSafeAreaInsets();
  // v2.42 — 홈 인디케이터(아래 안전 영역) 높이. 0 이면 예전 스타일 그대로입니다.
  const bottomLift = useBottomLift();
  // 노치(위 안전 영역) — iOS 는 insets.top, 안드로이드는 상태바 높이.
  const topPad = Math.max(insets.top || 0, TOP_INSET);
  const [ready, setReady] = useState(false);
  // v2.40.0 — 네이티브 글꼴이 준비되면 한 번 다시 그립니다(웹은 처음부터 true)
  const [, setFontsReady] = useState(Platform.OS === 'web');
  const [tab, setTab] = useState('map');
  const [pins, setPins] = useState([]);
  const [radius, setRadius] = useState(300);
  const [isPro, setIsPro] = useState(false);
  const [selectedPinId, setSelectedPinId] = useState(null);
  // v2.2 — 내가 만든 분류 (기본 3개는 여기 저장하지 않습니다) + 마지막 분류 변경(지도 필터 되돌림용)
  const [customCategories, setCustomCategories] = useState([]);
  // v2.36.2 — 내가 고른 분류 색 {'아이랑': '#8B5CF6'} · 지도 핀·칩·배지가 함께 쓰는 표
  const [categoryColors, setCategoryColors] = useState({});
  const categoryColorsRef = useRef(null);
  if (categoryColorsRef.current !== categoryColors) {
    // 화면이 그려지기 **전에** 색 표를 반영 — 첫 프레임부터 내가 고른 색으로 보입니다.
    categoryColorsRef.current = categoryColors;
    setActiveCategoryColors(categoryColors);
  }
  const [categoryChange, setCategoryChange] = useState(null);
  const categoryChangeId = useRef(0);
  const categories = useMemo(() => allCategories(customCategories), [customCategories]);
  // v2.19 — 테마·코스별 핀 묶음 '컬렉션' · 지도에 이 컬렉션만 보여 주는 필터
  //   collectionFilterId … 지금 지도에 걸려 있는 컬렉션 id (null 이면 전체)
  //   collectionFilter   … 지도가 쓰는 { id, name, emoji, pinIds } — 핀이 지워지면 자동으로 바뀝니다
  const [collections, setCollections] = useState([]);
  const [collectionFilterId, setCollectionFilterId] = useState(null);
  const collectionsRef = useRef([]);
  // ── v2.50.0 🤝 공동 보드 · 🗳️ 맛집 투표 ────────────────────
  //   boards        … 내가 만들었거나 링크·코드로 참여한 보드 (기기에 저장)
  //   boardSheetId  … 지금 열린 보드 시트의 기기 id (null 이면 닫힘)
  //   boardNick     … 투표할 때 보여 줄 내 이름 (한 번 적으면 기억)
  //   boardVoterId  … 이 기기의 투표자 id (로그인 없이 사람을 구분하는 임의 UUID)
  //   boardVoter    … 위 둘을 합친 투표자 ({ id, nick } | null)
  const [boards, setBoards] = useState([]);
  const [boardSheetId, setBoardSheetId] = useState(null);
  const [boardNick, setBoardNick] = useState('');
  const [boardVoterId, setBoardVoterId] = useState('');
  const [boardBusy, setBoardBusy] = useState(false);
  const [boardPendingKey, setBoardPendingKey] = useState('');
  const [boardMessage, setBoardMessage] = useState('');
  const boardsRef = useRef([]);
  // v2.48 — 공동 보드 [상위 득표로 코스] 가 지도에 넘기는 요청 ({ key, ids })
  const [routeSeed, setRouteSeed] = useState(null);
  const routeSeedId = useRef(0);
  // v2.0 — `?share=…` 링크로 들어온 '공유받은 맛집 지도' (아직 내 지도에 넣기 전 미리보기)
  const [sharedPins, setSharedPins] = useState([]);
  // v2.53 — 공유 링크가 잘렸거나 손상됐을 때 지도 위에 띄우는 안내 (빈 문자열이면 없음)
  const [shareNotice, setShareNotice] = useState('');
  // v2.31 — 운영자 배너·기획전, 그리고 `?col=` 로 들어온 '공유받은 컬렉션' 미리보기
  const [banners, setBanners] = useState([]);
  const [curated, setCurated] = useState([]);
  const [sharedCollection, setSharedCollection] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  // v2.20.2 — 핀 상세 시트가 열린 동안 토스트는 시트 헤더(분류 색) **아래**에 뜨도록 화면 높이로 계산합니다.
  //   · screenHeight … 탭 화면이 실제로 그려지는 높이(MapScreen = 시트의 기준 컨테이너)
  const { height: windowHeight } = useWindowDimensions();
  const [screenHeight, setScreenHeight] = useState(0);

  // ── v2.15 · 공통 헤더(🔔 알림 모음 · 👤 계정) ──────────────────
  //   myCoords … 지도 탭이 잡은 현재 위치를 그대로 받아 둡니다(헤더 뱃지·알림 모음이 같은 위치를 씀)
  //   pinFocus … 알림 모음에서 장소를 누르면 지도 탭이 그 핀으로 이동해 상세를 열라는 요청
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertCoords, setAlertCoords] = useState(null);
  const [alertLocating, setAlertLocating] = useState(false);
  const [alertError, setAlertError] = useState('');
  const [pinFocus, setPinFocus] = useState(null);
  const pinFocusId = useRef(0);

  // ── v2.16 · ☰ 메뉴 시트 (v2.35.0 — 🔍 검색 레이어 팝업은 지도 통합 검색창에 흡수) ──
  //   menuOpen   … ☰ 메뉴 시트가 열려 있는가
  //   pasteRequest … 지도 통합 검색창의 [새 장소 찾기]로 넘길 때의 요청
  //                  ({ id, mode:'search', query, auto:true }) — PasteScreen 이 id 가 바뀔 때만 적용
  const [menuOpen, setMenuOpen] = useState(false);
  // v2.23 — ☰ 내 정보에서 여는 💬 제안 · 버그 제보 시트 (내 정보 위에 겹쳐 올라갑니다)
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  // v2.28.0 — 각 화면이 여는 **바닥 레이어**도 하단 탭바를 숨깁니다.
  //   mapListSheet    … 지도 `목록 보기` 레이어 (MapScreen 이 알려 줌)
  //   collectionSheet … 컬렉션 `새 컬렉션` 시트 (CollectionsScreen 이 알려 줌)
  const [mapListSheet, setMapListSheet] = useState(false);
  // v2.33.0 — 지도 꾹 눌러 장소 등록 시트가 열렸는지 (MapScreen 이 알려 줍니다)
  const [mapPlaceSheet, setMapPlaceSheet] = useState(false);
  const [collectionSheet, setCollectionSheet] = useState(false);
  // v2.31.0 — 컬렉션 탭의 기획전 미리보기 시트가 열렸는지(CollectionsScreen 이 알려 줍니다).
  //   시트가 열린 동안 하단 탭바가 [내 지도에 한 번에 담기] 버튼을 덮지 않도록 숨깁니다.
  const [curatedPreviewOpen, setCuratedPreviewOpen] = useState(false);
  // v2.21 — 지금 주소가 /admin 인지 (웹). 네이티브에서는 항상 false.
  const adminRoute = useMemo(() => (Platform.OS === 'web' ? ADMIN_PATH_PATTERN.test(typeof window !== 'undefined' && window.location ? window.location.pathname : '') : false), []);
  const adminPreview = useMemo(() => (adminRoute && Platform.OS === 'web' ? isAdminPreview() : false), [adminRoute]);
  const [pasteRequest, setPasteRequest] = useState(null);
  const pasteRequestId = useRef(0);

  // ── v2.19.1 · 🔔 알림 설정 (내 정보 › 알림 설정) ──────────────────
  //   alertsEnabled … 반경 내 알림 ON/OFF — 지도 탭의 위치 추적 감시가 이 값을 그대로 따릅니다
  //                   (지도 왼쪽 하단 메뉴의 `근처 알림` 스위치와 같은 스위치)
  //   notifyPermission … 'granted' | 'denied' | 'default' | 'unsupported'
  const [alertsEnabled, setAlertsEnabled] = useState(false);
  const [notifyPermission, setNotifyPermission] = useState(() => notificationPermission());

  // v2.1 — 계정 · 클라우드 동기화 상태
  const [cloudConfigured, setCloudConfigured] = useState(isSupabaseConfigured());
  const [cloudUser, setCloudUser] = useState(null);
  const [cloudPinCount, setCloudPinCount] = useState(0);
  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [cloudMessage, setCloudMessage] = useState('');
  const sessionRef = useRef(null);
  // v2.44 — 이 기기의 핀이 어느 계정 것인지 (로그아웃 뒤 다른 계정으로 들어올 때 기준)
  const dataOwnerRef = useRef('');
  const pinsRef = useRef([]);
  const syncWarnedRef = useRef(false);
  const authUnsubRef = useRef(null);
  // v2.41 — 앱으로 돌아온 소셜 로그인 딥링크(`reelpin://auth-callback`) 구독 해지용
  const authUrlSubRef = useRef(null);

  // 최초 1회: 저장된 핀·반경·플랜 불러오기
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [storedPins, storedRadius, storedPro, storedCategories, storedCollections, storedAlerts, storedCategoryColors, storedOwner, storedBoards, storedNick, storedVoterId] = await Promise.all([
        loadPins(),
        loadRadius(),
        loadPro(),
        loadCategories(),
        loadCollections(),
        loadAlerts(),
        loadCategoryColors(),
        loadDataOwner(),
        loadBoards(),
        loadBoardNick(),
        ensureBoardVoterId(),
      ]);
      if (cancelled) return;
      // v1.0에서 저장된 핀에 없던 필드(placeUrl·providers)를 채워 넣습니다.
      setPins(normalizePins(storedPins));
      setRadius(storedRadius);
      setIsPro(storedPro);
      setCustomCategories(normalizeCustomCategories(storedCategories));
      setCategoryColors(normalizeCategoryColors(storedCategoryColors));
      setCollections(normalizeCollections(storedCollections));
      // v2.50.0 — 공동 보드 목록·닉네임·투표자 id
      setBoards(normalizeBoards(storedBoards));
      setBoardNick(storedNick || '');
      setBoardVoterId(storedVoterId || '');
      setAlertsEnabled(storedAlerts === true);
      setNotifyPermission(notificationPermission());
      dataOwnerRef.current = storedOwner || '';
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // 상태가 바뀔 때마다 기기에 저장 (AsyncStorage)
  // v2.44 — 예시 핀(seed-)만 있는 상태는 **저장하지 않습니다**. 진짜 핀이 하나라도 생기면
  //   화면에서 예시 핀을 걷어내고, 진짜 핀만 저장합니다. (샘플이 내 핀·클라우드에 섞이던 문제)
  useEffect(() => {
    if (!ready) return;
    const list = persistablePins(pins);
    if (list === null) return; // 예시 핀만 있는 상태는 저장하지 않음
    if (list.length !== pins.length) {
      // 예시 핀이 섞여 있었다 → 화면에서도 걷어내고 진짜 핀만 저장
      pinsRef.current = list;
      setPins(list);
      return;
    }
    savePins(list); // 빈 목록도 저장 — 마지막 핀을 지운 사실이 남아야 합니다
  }, [pins, ready]);

  useEffect(() => {
    if (ready) saveRadius(radius);
  }, [radius, ready]);

  useEffect(() => {
    if (ready) savePro(isPro);
  }, [isPro, ready]);

  // v2.19.1 — 반경 내 알림 설정도 기기에 저장합니다.
  useEffect(() => {
    if (ready) saveAlerts(alertsEnabled);
  }, [alertsEnabled, ready]);

  useEffect(() => {
    if (ready) saveCategories(customCategories);
  }, [customCategories, ready]);

  // v2.36.2 — 고른 분류 색도 기기에 저장합니다 (웹=localStorage · 앱=AsyncStorage 같은 코드)
  useEffect(() => {
    if (ready) saveCategoryColors(categoryColors);
  }, [categoryColors, ready]);

  // v2.19 — 컬렉션을 기기에 저장하고, 핀이 지워지면 컬렉션에서도 그 id 를 정리합니다.
  useEffect(() => {
    if (ready) saveCollections(collections);
  }, [collections, ready]);

  useEffect(() => {
    if (ready) collectionsRef.current = collections;
  }, [collections, ready]);

  // v2.50.0 — 🤝 공동 보드 목록·닉네임을 기기에 저장하고, 비동기 콜백에서도 읽을 수 있게 거울을 둡니다.
  useEffect(() => {
    if (ready) saveBoards(boards);
  }, [boards, ready]);

  useEffect(() => {
    if (ready) boardsRef.current = boards;
  }, [boards, ready]);

  useEffect(() => {
    if (ready) saveBoardNick(boardNick);
  }, [boardNick, ready]);

  useEffect(() => {
    if (!ready) return;
    setCollections((prev) => {
      const result = pruneCollections(prev, pins);
      return result.changed ? result.collections : prev;
    });
  }, [pins, ready]);

  /**
   * v2.2 — 핀이 쓰고 있는 분류 이름은 목록에 반드시 있어야 지도 필터 칩이 사라지지 않습니다.
   * (다른 기기·클라우드에서 온 핀, 공유받은 지도에서 가져온 핀)
   */
  useEffect(() => {
    if (!ready) return;
    const merged = mergeCategoryNames(customCategories, pins.map((p) => p && p.category));
    const same =
      merged.length === customCategories.length &&
      merged.every((name, i) => name === customCategories[i]);
    if (!same) setCustomCategories(merged);
  }, [pins, customCategories, ready]);

  // v2.0 — 주소창에 `?share=…` 가 있으면 공유받은 지도를 미리보기로 띄웁니다. (웹 전용, SSR 안전)
  // v2.53 — 잘린 링크(iOS 사파리 주소창 4,096자 컷 · 메신저 잘림)를 조용히 앞부분만 열지 않고
  //          "잘렸다"고 알려 줍니다.
  useEffect(() => {
    if (!ready) return;
    const shared = readShareFromLocationDetailed();
    if (shared.status === 'none') return;
    if (shared.pins.length) setSharedPins(shared.pins);
    if (shared.status === 'partial') {
      setShareNotice('공유 링크가 중간에 잘렸어요 · ' + shared.count + '곳만 열렸어요. 링크 전체를 다시 받아 주세요.');
    } else if (shared.status === 'invalid') {
      setShareNotice('공유 링크가 잘렸거나 손상됐어요 · 링크 전체를 다시 받아 주세요.');
    }
  }, [ready]);

  // v2.54 — 🔗 주소창에 짧은 공유 링크 `?s=<id>` 가 있으면 서버(`reelpin_shared_map`)에서
  //          장소를 받아 같은 공유 미리보기(칩 카운트·목록·지도 맞춤·내 지도에 모두 추가)로 띄웁니다.
  //          · 기존 `?share=r2-` 가 함께 있으면 그쪽을 우선합니다(하위 호환).
  //          · 없는 id·만료된 id·잘못된 id·서버 미준비 → 명확한 안내 배너.
  useEffect(() => {
    if (!ready) return undefined;
    const shortId = readShortShareIdFromLocation();
    if (!shortId) return undefined;
    if (readShareFromLocationDetailed().status !== 'none') return undefined;
    let alive = true;
    (async () => {
      await loadSupabaseConfig();
      const res = await fetchSharedMap(shortId);
      if (!alive) return;
      if (res.ok && res.pins.length) {
        setSharedPins(res.pins);
        setShareNotice('');
      } else {
        setSharedPins([]);
        setShareNotice((res && res.message) || SHORT_SHARE_NOT_FOUND_MESSAGE);
      }
    })();
    return () => {
      alive = false;
    };
  }, [ready]);

  /** v2.31 — 운영자 배너·기획전 불러오기 (설정 전·오프라인이면 조용히 빈 목록) */
  const loadCuration = useCallback(async () => {
    // v2.32.2 — 배너는 `내 컬렉션` 위 **광고 슬롯**에 쓰므로 피드 숨김과 무관하게 **항상** 부릅니다.
    //   기획전(curated)만 피드가 숨겨진 동안(SHOW_CURATED_FEED = false)에는 부르지 않습니다.
    // 웹은 Supabase 설정을 `/api/auth-config` 에서 늦게 받아옵니다 — 먼저 기다립니다.
    await loadSupabaseConfig();
    const [bannerResult, curatedResult] = await Promise.all([
      fetchPublicBanners(),
      SHOW_CURATED_FEED ? fetchPublicCurated() : Promise.resolve({ ok: false, items: [] }),
    ]);
    if (bannerResult.ok) setBanners(bannerResult.items);
    if (curatedResult.ok) setCurated(curatedResult.items);
  }, []);

  useEffect(() => {
    if (!ready) return undefined;
    loadCuration();
    return undefined;
  }, [ready, loadCuration]);

  // v2.41 — 📊 익명 접속자 기록 (앱을 열 때 한 번 · 어드민 통계에만 쓰입니다)
  //   visitor_id 는 이 기기가 만든 임의 UUID 이고, 실패해도 조용히 넘어갑니다.
  useEffect(() => {
    if (!ready) return undefined;
    trackVisit();
    return undefined;
  }, [ready]);

  // 컬렉션 탭에 들어올 때마다 새로고침 — 운영자가 방금 올린 배너가 바로 보이게.
  useEffect(() => {
    if (!ready || tab !== 'collections') return undefined;
    loadCuration();
    return undefined;
  }, [ready, tab, loadCuration]);

  // v2.31 — 주소창에 `?col=<shareId>` 가 있으면 공유받은 컬렉션 미리보기를 띄웁니다.
  useEffect(() => {
    if (!ready) return undefined;
    const shareId = readCollectionShareFromLocation();
    if (!shareId) return undefined;
    let alive = true;
    (async () => {
      await loadSupabaseConfig();
      const res = await fetchSharedCollection(shareId);
      if (!alive) return;
      if (res.ok) {
        setSharedCollection(res.item);
      } else {
        showToast(res.message || '공유된 컬렉션을 열지 못했어요');
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    []
  );

  const showToast = useCallback((message, tone = 'dark') => {
    setToast({ message, tone });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2400);
  }, []);

  /**
   * v2.51.0 — 📲 공유 시트로 들어온 링크를 **저장 화면에 채우고 바로 추출**합니다.
   *   · iOS·Android : 인스타·유튜브·지도 앱에서 `공유 → 릴스핀` (expo-share-intent)
   *   · 웹          : `?shared_url=…` (PWA Web Share Target) · `?tab=paste` (홈 화면 바로가기)
   * 링크가 없으면 아무 것도 하지 않습니다(예전 동작 그대로).
   */
  const openSharedLink = useCallback(
    (raw) => {
      const link = normalizeSharedLink(raw);
      if (!link) return false;
      pasteRequestId.current += 1;
      setPasteRequest({
        ...sharedLinkRequest(link, pasteRequestId.current),
        shareText: link.text,
        sourceLabel: link.sourceLabel,
      });
      setAlertOpen(false);
      setMenuOpen(false);
      setFeedbackOpen(false);
      setTab('paste');
      showToast(sharedToastMessage(link), 'pro');
      return true;
    },
    [showToast]
  );

  useEffect(() => {
    if (!ready) return undefined;
    let alive = true;
    const apply = (raw) => {
      if (alive) openSharedLink(raw);
    };

    if (Platform.OS === 'web') {
      const webLink = readSharedLinkFromLocation();
      if (webLink) {
        apply(webLink);
        clearSharedLinkFromLocation();
      } else {
        try {
          if (typeof window !== 'undefined' && asksForPasteTab(String(window.location.search || ''))) {
            setTab('paste');
          }
        } catch (e) {
          /* 주소를 못 읽으면 그냥 지도 탭 */
        }
      }
      return () => {
        alive = false;
      };
    }

    if (!isNativeShareAvailable()) return undefined;
    // ① 앱이 **공유로 새로 열렸을 때**
    Linking.getInitialURL()
      .then((url) => {
        if (!alive) return;
        const payload = readNativeShare(url);
        if (payload) apply(payload);
      })
      .catch(() => {});
    // ② 앱이 켜져 있는 동안 공유가 들어올 때
    const off = onNativeShare(apply);
    return () => {
      alive = false;
      off();
    };
  }, [ready, openSharedLink]);

  // v2.51.0 — 📍 근처 500m 알림이 켜져 있으면 감시할 핀 목록만 따라 갱신합니다. (꺼져 있으면 아무 것도 안 함)
  useEffect(() => {
    if (!ready) return;
    syncBackgroundNearbyPins(pins).catch(() => {});
  }, [pins, ready]);

  // ── v2.1 · 클라우드 동기화 ────────────────────────────────
  // 화면 상태(pins)를 비동기 콜백에서도 최신으로 읽기 위한 거울
  useEffect(() => {
    pinsRef.current = pins;
  }, [pins]);

  const currentUserId = () =>
    sessionRef.current && sessionRef.current.user ? sessionRef.current.user.id : null;

  /**
   * 클라우드에서 내 핀을 읽어 로컬과 병합합니다.
   *   · 로컬 → 화면은 **먼저** 그대로 두고, 병합 결과만 반영 (낙관적 업데이트 유지)
   *   · 실패하면 로컬 핀을 한 개도 지우지 않고 안내만 합니다.
   */
  const syncWithCloud = useCallback(
    async ({ silent = false } = {}) => {
      const userId = currentUserId();
      if (!userId) return;
      setCloudSyncing(true);
      try {
        const fetched = await fetchCloudPins(userId);
        if (!fetched.ok) {
          setCloudMessage(fetched.message || '클라우드 핀을 읽지 못했어요 · 기기 저장은 그대로예요');
          if (!silent) showToast('클라우드 핀을 읽지 못했어요 · 기기 저장은 그대로예요');
          return;
        }
        const plan = planCloudSync(pinsRef.current, fetched.pins);
        pinsRef.current = plan.merged;
        setPins(plan.merged);
        setCloudPinCount(plan.merged.length);
        let uploadFailed = null;
        if (plan.toUpload.length) {
          const pushed = await upsertCloudPins(userId, plan.toUpload);
          if (!pushed.ok) uploadFailed = pushed.message || '클라우드에 올리지 못했어요';
        }
        if (uploadFailed) {
          setCloudMessage(uploadFailed + ' · 기기에는 저장돼 있어요');
          if (!syncWarnedRef.current) {
            syncWarnedRef.current = true;
            showToast('클라우드에 올리지 못했어요 · 기기에 저장했어요');
          }
          return;
        }
        syncWarnedRef.current = false;
        setCloudMessage('');
        if (!silent) {
          const added = Math.max(0, plan.merged.length - plan.toUpload.length);
          showToast(
            '클라우드와 맞췄어요 · ' + plan.merged.length + '개 저장됨' + (added ? ' (클라우드에서 ' + added + '개 가져옴)' : ''),
            'pro'
          );
        }
      } finally {
        setCloudSyncing(false);
      }
    },
    [showToast]
  );

  /**
   * 핀을 클라우드에 올립니다 (백그라운드).
   *   · 화면은 이미 바뀐 상태 — 실패해도 로컬 데이터는 그대로이고 토스트로만 알립니다.
   */
  const pushPinsToCloud = useCallback(
    async (list) => {
      const userId = currentUserId();
      const items = (Array.isArray(list) ? list : [list]).filter(Boolean);
      if (!userId || !items.length) return;
      try {
        const res = await upsertCloudPins(userId, items);
        if (res.ok) {
          syncWarnedRef.current = false;
          setCloudPinCount(pinsRef.current.length);
          setCloudMessage('');
          return;
        }
        setCloudMessage((res.message || '클라우드 저장 실패') + ' · 기기에는 저장했어요');
        if (!syncWarnedRef.current) {
          syncWarnedRef.current = true;
          showToast('클라우드 동기화는 잠시 실패했어요 · 기기에는 저장됐어요');
        }
      } catch (e) {
        setCloudMessage('클라우드 저장 실패 · 기기에는 저장했어요');
      }
    },
    [showToast]
  );

  const removePinFromCloud = useCallback(async (pinId) => {
    const userId = currentUserId();
    if (!userId || !pinId) return;
    try {
      const res = await deleteCloudPin(userId, pinId);
      if (res.ok) {
        setCloudPinCount(pinsRef.current.length);
        return;
      }
      setCloudMessage((res.message || '클라우드에서 지우지 못했어요') + ' · 기기에서는 지웠어요');
    } catch (e) {
      setCloudMessage('클라우드에서 지우지 못했어요 · 기기에서는 지웠어요');
    }
  }, []);

  /** 로그인 세션을 앱 상태로 받아들이고, 첫 동기화를 걸어 둡니다. */
  const adoptCloudSession = useCallback(
    (session, options = {}) => {
      const user = session && session.user;
      if (!user) return;
      const known =
        sessionRef.current && sessionRef.current.user && sessionRef.current.user.id === user.id;
      sessionRef.current = session;
      setCloudUser({ id: user.id, email: user.email || '', user_metadata: user.user_metadata || {} });
      if (known && options.fromEvent) return;
      /**
       * v2.44 — **다른 계정으로 바뀌었으면 이 기기에 남은 핀·컬렉션을 넘기지 않습니다.**
       *   (A 로그아웃 → B 로그인 시 A의 장소·메모가 B 계정으로 복사되던 문제)
       *   · 같은 계정이 다시 들어온 경우(owner === user.id)는 그대로 두고 병합합니다.
       *   · owner 가 비어 있으면(로그인 전 게스트 핀) 그대로 올립니다 — 내가 만든 핀입니다.
       */
      const owner = dataOwnerRef.current;
      if (owner && owner !== user.id) {
        pinsRef.current = [];
        setPins([]);
        setSelectedPinId(null);
        collectionsRef.current = [];
        setCollections([]);
        setCollectionFilterId(null);
        clearPins();
        clearCollections();
        // v2.50.0 — 공동 보드도 이 기기에서 함께 지웁니다(서버 보드는 그대로)
        boardsRef.current = [];
        setBoards([]);
        setBoardSheetId(null);
        clearBoards();
        showToast('앞서 쓰던 계정의 핀·컬렉션은 이 기기에서 지웠어요');
      }
      dataOwnerRef.current = user.id;
      saveDataOwner(user.id);
      syncWithCloud({ silent: !!options.silent });
    },
    [syncWithCloud, showToast]
  );

  const clearCloudSession = useCallback(() => {
    sessionRef.current = null;
    setCloudUser(null);
    setCloudPinCount(0);
    setCloudMessage('');
  }, []);

  // v2.40.0 — 🔤 앱이 켜지면 Gmarket Sans 를 네이티브에 올립니다(웹은 CSS 라 건너뜀).
  //   · 로딩이 끝나면 `fontsReady` 를 true 로 바꿔 글자를 한 번 다시 그립니다.
  //   · 실패해도 앱은 그대로 — `AppText` 가 시스템 글꼴로 그립니다.
  useEffect(() => {
    let alive = true;
    loadAppFonts().then((res) => {
      if (alive && res.ok) setFontsReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  // 앱이 준비된 뒤: 설정 조회(웹은 /api/auth-config) → 세션 복원 → 로그인 변화 구독
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    (async () => {
      await loadSupabaseConfig();
      if (cancelled) return;
      const configured = isSupabaseConfigured();
      setCloudConfigured(configured);
      if (!configured) return;
      const res = await getSession();
      if (cancelled) return;
      if (res.ok && res.session) adoptCloudSession(res.session, { silent: true });
      const unsubscribe = onAuthStateChange((event, session) => {
        if (event === 'SIGNED_OUT') {
          clearCloudSession();
          return;
        }
        if (session) adoptCloudSession(session, { fromEvent: true, silent: true });
      });
      authUnsubRef.current = unsubscribe;
      // v2.41 — iOS·Android 에서 **딥링크로 앱이 다시 열린 경우**도 세션으로 이어 줍니다.
      //   (소셜 로그인 창이 앱으로 돌아올 때 `reelpin://auth-callback?code=…` 가 옵니다)
      if (Platform.OS !== 'web') {
        const handleUrl = (url) => {
          if (!url || String(url).indexOf('code=') < 0) return;
          completeOAuthCallback(null, url).catch(() => {});
        };
        const sub = Linking.addEventListener('url', (event) => handleUrl(event && event.url));
        Linking.getInitialURL()
          .then((url) => handleUrl(url))
          .catch(() => {});
        authUrlSubRef.current = () => {
          try {
            if (sub && typeof sub.remove === 'function') sub.remove();
          } catch (e) {
            /* 해지 실패는 무시 */
          }
        };
      }
    })();
    return () => {
      cancelled = true;
      if (authUnsubRef.current) {
        authUnsubRef.current();
        authUnsubRef.current = null;
      }
      if (authUrlSubRef.current) {
        authUrlSubRef.current();
        authUrlSubRef.current = null;
      }
    };
  }, [ready, adoptCloudSession, clearCloudSession]);

  // ── 로그인 · 회원가입 · 매직링크 · 소셜 ───────────────────
  const handleSignIn = useCallback(
    async (email, password) => {
      setCloudBusy(true);
      setCloudMessage('');
      const res = await signInWithEmail(email, password);
      setCloudBusy(false);
      if (!res.ok) {
        setCloudMessage(res.message || '로그인에 실패했어요');
        showToast(res.message || '로그인에 실패했어요');
        return;
      }
      if (res.session) {
        showToast('로그인했어요');
        adoptCloudSession(res.session);
      } else {
        setCloudMessage('메일함에서 인증 링크를 먼저 눌러 주세요');
      }
    },
    [adoptCloudSession, showToast]
  );

  const handleSignUp = useCallback(
    async (email, password) => {
      setCloudBusy(true);
      setCloudMessage('');
      const res = await signUpWithEmail(email, password);
      setCloudBusy(false);
      if (!res.ok) {
        setCloudMessage(res.message || '가입에 실패했어요');
        showToast(res.message || '가입에 실패했어요');
        return;
      }
      if (res.session) {
        showToast('가입하고 로그인했어요');
        adoptCloudSession(res.session);
        return;
      }
      setCloudMessage('인증 메일을 보냈어요 · 메일함에서 링크를 눌러 주세요');
      showToast('메일함을 확인해 주세요');
    },
    [adoptCloudSession, showToast]
  );

  const handleMagicLink = useCallback(
    async (email) => {
      setCloudBusy(true);
      setCloudMessage('');
      const res = await signInWithMagicLink(email);
      setCloudBusy(false);
      if (!res.ok) {
        setCloudMessage(res.message || '매직링크를 보내지 못했어요');
        showToast(res.message || '매직링크를 보내지 못했어요');
        return;
      }
      setCloudMessage('매직링크를 보냈어요 · 메일함에서 링크를 눌러 주세요');
      showToast('매직링크를 보냈어요 · 메일함 확인');
    },
    [showToast]
  );

  const handleOAuth = useCallback(
    async (provider) => {
      // v2.20.1 — 준비 중인 Apple 은 Supabase 로 넘기지 않습니다(오류 페이지 방지)
      if (!oauthProviderReady(provider)) {
        setCloudMessage(OAUTH_PENDING_MESSAGE);
        showToast(OAUTH_PENDING_MESSAGE);
        return;
      }
      setCloudBusy(true);
      setCloudMessage('');
      const res = await signInWithOAuth(provider);
      setCloudBusy(false);
      if (res && res.cancelled) return; // 사용자가 창을 닫았어요 — 조용히 둡니다
      if (!res.ok) {
        setCloudMessage(res.message || '로그인 창을 열지 못했어요');
        showToast(res.message || '로그인 창을 열지 못했어요');
        return;
      }
      const label = (OAUTH_PROVIDERS.find((p) => p.id === provider) || {}).label || provider;
      if (res.completed) {
        showToast(label + ' 로그인했어요');
        return;
      }
      showToast(label + ' 로그인 창을 열었어요');
    },
    [showToast]
  );

  const handleSignOut = useCallback(async () => {
    setCloudBusy(true);
    const res = await signOutCloud();
    setCloudBusy(false);
    if (!res.ok) {
      showToast(res.message || '로그아웃하지 못했어요');
      return;
    }
    clearCloudSession();
    // v2.44 — 로그아웃해도 기기 핀은 남기되, "누구 것인지"를 그대로 기록해 둡니다.
    //   다른 계정으로 들어오면 그때 이 기기의 핀·컬렉션을 지웁니다(계정 간 데이터 섞임 방지).
    showToast('로그아웃했어요 · 핀은 이 기기에 그대로 있어요');
  }, [clearCloudSession, showToast]);

  /**
   * v2.40.0 🗑️ 회원탈퇴 — Supabase `delete_my_account` 로 계정·클라우드 데이터를 지웁니다.
   *   확인 창(ProfileScreen)이 결과를 받아 열림/닫힘을 정하므로 `{ ok, message }` 를 돌려줍니다.
   *   v2.44 — 탈퇴 뒤에는 **이 기기의 핀·컬렉션도 함께 지웁니다.**
   *   (안내는 "지운 데이터는 되돌릴 수 없어요"인데 재가입하면 핀이 살아나던 모순)
   */
  const handleDeleteAccount = useCallback(async () => {
    if (cloudBusy) return { ok: false, message: '잠시만 기다려 주세요' };
    setCloudBusy(true);
    const res = await deleteMyAccount();
    setCloudBusy(false);
    if (!res.ok) {
      showToast(res.message || '탈퇴하지 못했어요');
      return res;
    }
    clearCloudSession();
    pinsRef.current = [];
    setPins([]);
    setSelectedPinId(null);
    collectionsRef.current = [];
    setCollections([]);
    setCollectionFilterId(null);
    // v2.50.0 — 이 기기의 공동 보드 목록도 함께 지웁니다 (서버 보드는 남음)
    boardsRef.current = [];
    setBoards([]);
    setBoardSheetId(null);
    dataOwnerRef.current = '';
    clearPins();
    clearCollections();
    clearBoards();
    saveDataOwner('');
    showToast(res.message || '탈퇴했어요 · 계정과 클라우드·기기 데이터를 지웠습니다');
    return res;
  }, [clearCloudSession, cloudBusy, showToast]);

  const handleSyncNow = useCallback(() => {
    if (cloudSyncing) return;
    syncWithCloud({ silent: false });
  }, [cloudSyncing, syncWithCloud]);


  // ── v2.2 · 분류 만들기 · 이름 바꾸기 · 지우기 ────────────────
  /** 새 분류 만들기 — 저장 화면·핀 상세·내 정보가 함께 씁니다. 실패하면 안내 문구를 돌려줍니다.
   *  v2.36.2 — 두 번째 인자로 **고른 색**을 받습니다. 없으면 예전 자동 배정색 그대로입니다. */
  const handleAddCategory = useCallback(
    (raw, color) => {
      const result = addCategory(customCategories, raw);
      if (!result.ok) return result;
      setCustomCategories(result.custom);
      const picked = color || suggestCategoryColor(customCategories);
      setCategoryColors((prev) => setCategoryColor(prev, result.name, picked));
      showToast('분류를 추가했어요 · ' + result.name, 'pro');
      return { ...result, color: picked };
    },
    [customCategories, showToast]
  );

  /**
   * 분류 이름 바꾸기 — 그 분류를 쓰던 핀의 category 도 한꺼번에 바꾸고,
   * 로그인 상태면 바뀐 핀만 클라우드에 다시 올립니다.
   */
  const handleRenameCategory = useCallback(
    (oldName, newName) => {
      const result = renameCategory(customCategories, oldName, newName);
      if (!result.ok || !result.changed) return result;
      setCustomCategories(result.custom);
      // v2.36.2 — 고른 색도 새 이름으로 따라갑니다
      setCategoryColors((prev) => renameCategoryColor(prev, result.previous, result.name));
      const { pins: nextPins, changed } = applyCategoryRename(pinsRef.current, result.previous, result.name);
      if (changed.length) {
        pinsRef.current = nextPins;
        setPins(nextPins);
        pushPinsToCloud(changed);
      }
      setCategoryChange({
        id: (categoryChangeId.current += 1),
        type: 'rename',
        from: result.previous,
        to: result.name,
      });
      showToast(
        '분류 이름을 바꿨어요 · ' + result.previous + ' → ' + result.name +
          (changed.length ? ' (핀 ' + changed.length + '개)' : ''),
        'pro'
      );
      return result;
    },
    [customCategories, pushPinsToCloud, showToast]
  );

  /**
   * 분류 지우기 — 그 분류를 쓰던 핀은 **사라지지 않고** 기본 분류(맛집)로 옮겨 갑니다.
   * 지도 필터는 MapScreen 이 '전체'로 되돌립니다(categoryChange).
   */
  const handleRemoveCategory = useCallback(
    (name) => {
      const result = removeCategory(customCategories, name);
      if (!result.ok) return result;
      setCustomCategories(result.custom);
      // v2.36.2 — 지운 분류의 색도 함께 지웁니다
      setCategoryColors((prev) => removeCategoryColor(prev, result.name));
      const { pins: nextPins, changed, fallback } = applyCategoryRemoval(pinsRef.current, result.name);
      if (changed.length) {
        pinsRef.current = nextPins;
        setPins(nextPins);
        pushPinsToCloud(changed);
      }
      setCategoryChange({
        id: (categoryChangeId.current += 1),
        type: 'remove',
        name: result.name,
        fallback,
      });
      showToast(
        '분류를 지웠어요 · ' + result.name +
          (changed.length ? ' · 핀 ' + changed.length + '개는 ' + fallback + '으로 옮겼어요' : ''),
        changed.length ? 'pro' : 'dark'
      );
      return { ...result, moved: changed.length, fallback };
    },
    [customCategories, pushPinsToCloud, showToast]
  );

  /** 저장된 핀 하나의 분류만 바꾸기 (핀 상세 시트) */
  const handleChangePinCategory = useCallback(
    (pinId, raw) => {
      const name = normalizeCategoryName(raw);
      if (!pinId || !name) return { ok: false, reason: 'empty', message: '분류 이름이 비어 있어요' };
      const target = (pinsRef.current || []).find((p) => p && p.id === pinId);
      if (!target) return { ok: false, reason: 'missing', message: '핀을 찾지 못했어요' };
      if (sameCategory(mapLegacyCategory(target.category), name)) return { ok: true, name, changed: false };
      const changedPin = { ...target, category: name, updatedAt: new Date().toISOString() };
      const next = pinsRef.current.map((p) => (p && p.id === pinId ? changedPin : p));
      pinsRef.current = next;
      setPins(next);
      pushPinsToCloud([changedPin]);
      showToast('분류를 바꿨어요 · ' + name);
      return { ok: true, name, changed: true };
    },
    [pushPinsToCloud, showToast]
  );

  /**
   * v2.10 — ✅ 가봤어요 체크/해제. 상세 시트의 버튼 한 번으로 바뀌고, 기기·클라우드에 바로 저장됩니다.
   */
  const handleTogglePinVisited = useCallback(
    (pinId, next) => {
      if (!pinId) return;
      const target = (pinsRef.current || []).find((p) => p && p.id === pinId);
      if (!target) return;
      const now = new Date().toISOString();
      const toggled = {
        ...target,
        visited: next === true,
        visitedAt: next === true ? now : '',
        updatedAt: now,
      };
      const updated = normalizePins([toggled])[0];
      if (!updated) return;
      const updatedList = pinsRef.current.map((p) => (p && p.id === pinId ? updated : p));
      pinsRef.current = updatedList;
      setPins(updatedList);
      pushPinsToCloud([updated]);
    },
    [pushPinsToCloud]
  );

  /** v2.10 — 📝 한줄 메모 저장 (상세 시트 · 저장 화면) */
  const handleSavePinMemo = useCallback(
    (pinId, memo) => {
      if (!pinId) return;
      const target = (pinsRef.current || []).find((p) => p && p.id === pinId);
      if (!target) return;
      const updated = normalizePins([{ ...target, memo, updatedAt: new Date().toISOString() }])[0];
      if (!updated) return;
      const updatedList = pinsRef.current.map((p) => (p && p.id === pinId ? updated : p));
      pinsRef.current = updatedList;
      setPins(updatedList);
      pushPinsToCloud([updated]);
    },
    [pushPinsToCloud]
  );

  /**
   * v2.49.0 — 📖 로그북: 방문 기록 남기기.
   *   · 기록은 **기기 저장**(AsyncStorage/localStorage)에 남고, `visited`/`visitedAt` 는
   *     클라우드에도 함께 갑니다(다른 기기에서도 ✓ 가봤어요로 보입니다).
   *   · 가장 최근 방문이 핀의 방문 날짜가 됩니다.
   */
  const handleAddPinVisit = useCallback(
    (pinId, entry) => {
      if (!pinId || !entry) return null;
      const target = (pinsRef.current || []).find((p) => p && p.id === pinId);
      if (!target) return null;
      const updated = normalizePins([addVisitToPin(target, entry)])[0];
      if (!updated) return null;
      const updatedList = pinsRef.current.map((p) => (p && p.id === pinId ? updated : p));
      pinsRef.current = updatedList;
      setPins(updatedList);
      pushPinsToCloud([updated]);
      return updated;
    },
    [pushPinsToCloud]
  );

  /** v2.49.0 — 📖 로그북: 방문 기록 지우기 (마지막 기록을 지우면 가봤어요도 해제) */
  const handleRemovePinVisit = useCallback(
    (pinId, visitId) => {
      if (!pinId || !visitId) return null;
      const target = (pinsRef.current || []).find((p) => p && p.id === pinId);
      if (!target) return null;
      const updated = normalizePins([removeVisitFromPin(target, visitId)])[0];
      if (!updated) return null;
      const updatedList = pinsRef.current.map((p) => (p && p.id === pinId ? updated : p));
      pinsRef.current = updatedList;
      setPins(updatedList);
      pushPinsToCloud([updated]);
      return updated;
    },
    [pushPinsToCloud]
  );

  /**
   * v2.20 — 매장 상세에서 확인한 영업시간을 핀에 저장합니다. (기기 로컬 전용)
   *   · 클라우드 스키마에 hours 컬럼이 없으므로 push 하지 않습니다. (updatedAt 도 그대로)
   *   · 화면(상세 시트 배지·500m 배너)이 곧바로 다시 그려집니다.
   */
  const handleSavePinHours = useCallback(
    (pinId, patch) => {
      if (!pinId || !patch) return;
      const target = (pinsRef.current || []).find((p) => p && p.id === pinId);
      if (!target) return;
      const updated = withPlaceHours(target, patch);
      if (!updated) return;
      const updatedList = pinsRef.current.map((p) => (p && p.id === pinId ? updated : p));
      pinsRef.current = updatedList;
      setPins(updatedList);
    },
    []
  );

  const handleSaved = useCallback(
    (pin) => {
      // 매장 정보 URL 또는 이름+동네가 같으면 같은 장소 — 중복 핀을 만들지 않습니다.
      const existing = findExistingPin(pins, pin);
      if (existing) {
        setSelectedPinId(existing.id);
        setTab('map');
        showToast('이미 지도에 있는 장소예요 · ' + existing.name);
        return;
      }
      setPins((prev) => [pin, ...prev]);
      setSelectedPinId(pin.id);
      setTab('map');
      showToast('지도에 핀을 꽂았어요 · ' + pin.name, 'pro');
      // v2.1 — 로그인 상태면 클라우드에도 백그라운드로 (실패해도 로컬은 그대로)
      pushPinsToCloud([pin]);
    },
    [pins, pushPinsToCloud, showToast]
  );

  /**
   * v2.33.0 — 지도에서 **꾹 눌러 등록**한 장소를 내 지도에 꽂습니다.
   *   · 이미 있는 곳(이름+동네·placeId·매장 URL)이면 새 핀을 만들지 않고 그 핀을 열어 줍니다.
   *   · 컬렉션을 골랐으면 그 핀을 컬렉션에도 담습니다.
   *   · 클라우드 동기화·토스트는 기존 저장 흐름과 같습니다.
   *   · v2.33.2 — 시트에서 ✅ 가봤어요를 체크했으면 그대로 방문 완료로 저장됩니다.
   *     이미 있는 핀이면 **미방문 → 방문 완료로만** 바꿉니다(체크를 풀어 저장해도 기존 기록은 지우지 않음).
   */
  const handleSavedPlace = useCallback(
    (pin, options = {}) => {
      if (!pin) return null;
      const list = pinsRef.current || pins || [];
      const existing = findExistingPin(list, pin);
      const markVisited = pin.visited === true;
      let target = existing || pin;
      if (!existing) {
        const next = [pin, ...list];
        pinsRef.current = next;
        setPins(next);
        pushPinsToCloud([pin]);
      } else if (markVisited && existing.visited !== true) {
        // 이미 지도에 있는 곳에 '가봤어요'를 체크해 저장 → 그 핀을 방문 완료로 (클라우드까지)
        handleTogglePinVisited(existing.id, true);
        target = { ...existing, visited: true };
      }
      const collectionId = String((options && options.collectionId) || '');
      let collectionName = '';
      if (collectionId) {
        const current = collectionsRef.current || [];
        const targetCollection = current.find((c) => c && String(c.id) === collectionId);
        if (targetCollection) {
          const result = addPinsToCollection(current, collectionId, [target.id]);
          collectionsRef.current = result.collections;
          setCollections(result.collections);
          collectionName = String(targetCollection.name || '');
        }
      }
      setSelectedPinId(target.id);
      setTab('map');
      const parts = [];
      parts.push(
        existing ? '이미 지도에 있는 장소예요 · ' + existing.name : '지도에 핀을 꽂았어요 · ' + pin.name
      );
      if (collectionName) parts.push(collectionName + ' 컬렉션에 담았어요');
      showToast(parts.join(' · '), existing ? 'dark' : 'pro');
      return target;
    },
    [pins, pushPinsToCloud, showToast, handleTogglePinVisited]
  );

  /**
   * v2.0 — 여러 곳 한 번에 저장.
   *   · 이미 저장한 핀과 이름+좌표(200m)·placeId·매장 URL 이 겹치면 건너뜁니다.
   *   · v2.10 — 무료 플랜 10개 한도를 없앴습니다. 몇 개든 저장됩니다 (중복만 걸러 냄).
   */
  const handleSavedMany = useCallback(
    (incoming) => {
      const list = (Array.isArray(incoming) ? incoming : [incoming]).filter(Boolean);
      if (!list.length) return;
      const { fresh, duplicates } = planPinAddition(pins, list);
      /**
       * v2.33.4 — 저장 화면에서 ✅ 가봤어요를 체크해 저장할 때, **이미 지도에 있는 곳**은
       *   새 핀을 만들지 않고 그 핀을 **미방문 → 방문 완료로만** 바꿉니다.
       *   (꾹 눌러 등록 `handleSavedPlace` 와 같은 결 · 체크를 풀어 저장해도 기존 기록은 지우지 않음)
       */
      let markedVisited = 0;
      duplicates.forEach((item) => {
        const existing = item && item.existing;
        if (!existing || !existing.id) return;
        if (item.pin && item.pin.visited === true && existing.visited !== true) {
          handleTogglePinVisited(existing.id, true);
          markedVisited += 1;
        }
      });
      if (!fresh.length) {
        setTab('map');
        if (duplicates.length) {
          const first = duplicates[0].existing;
          if (first) setSelectedPinId(first.id);
          const parts = ['이미 지도에 있는 장소예요 · ' + first.name];
          if (markedVisited) parts.push('가봤어요로 표시했어요');
          showToast(parts.join(' · '));
        }
        return;
      }
      setPins((prev) => fresh.concat(prev));
      setSelectedPinId(fresh[0].id);
      setTab('map');
      const parts = [];
      parts.push(fresh.length > 1 ? fresh.length + '곳을 지도에 꽂았어요' : '지도에 핀을 꽂았어요 · ' + fresh[0].name);
      if (duplicates.length) parts.push(duplicates.length + '곳은 이미 있어요');
      if (markedVisited) parts.push(markedVisited + '곳은 가봤어요로 표시');
      showToast(parts.join(' · '), 'pro');
      pushPinsToCloud(fresh);
    },
    [pins, pushPinsToCloud, showToast, handleTogglePinVisited]
  );

  /** 공유받은 지도를 내 지도에 합칩니다. (중복은 건너뛰고, 주소창의 share 는 지움 — 개수 한도 없음) */
  const handleAddSharedPins = useCallback(() => {
    if (!sharedPins.length) return;
    const incoming = sharedPins.map((p) => ({ ...p, id: 'pin-shared-' + p.id + '-' + Date.now(), shared: false }));
    const { fresh, duplicates } = planPinAddition(pins, incoming);
    if (fresh.length) setPins((prev) => fresh.concat(prev));
    setSharedPins([]);
    setShareNotice('');
    setTab('map');
    clearShareFromLocation();
    const parts = [];
    if (fresh.length) parts.push('공유받은 ' + fresh.length + '곳을 내 지도에 넣었어요');
    if (duplicates.length) parts.push(duplicates.length + '곳은 이미 있어요');
    showToast(parts.join(' · ') || '추가할 곳이 없어요', fresh.length ? 'pro' : 'dark');
    if (fresh.length) pushPinsToCloud(fresh);
  }, [pins, pushPinsToCloud, sharedPins, showToast]);

  const handleDismissShared = useCallback(() => {
    setSharedPins([]);
    setShareNotice('');
    clearShareFromLocation();
  }, []);

  /**
   * v2.31 — 기획전·공유받은 컬렉션의 장소를 내 지도에 **한 번에** 담습니다.
   *   · 이미 저장한 곳(이름 + 200m / 같은 placeId·매장 URL)은 새 핀을 만들지 않습니다.
   *   · 담은 핀은 같은 이름의 컬렉션으로도 묶어 둡니다(없으면 새로 만듭니다).
   */
  const importCollectionPlaces = useCallback(
    (item) => {
      if (!item) return { ok: false, message: '담을 컬렉션을 찾지 못했어요' };
      const plan = planCuratedImport(item, pinsRef.current || pins);
      if (!plan.places.length || !plan.pinIds.length) {
        return { ok: false, message: '담을 장소가 없어요' };
      }
      if (plan.fresh.length) {
        const next = plan.fresh.concat(pinsRef.current || []);
        pinsRef.current = next;
        setPins(next);
        pushPinsToCloud(plan.fresh);
      }

      // 같은 이름의 컬렉션이 있으면 거기에 더하고, 없으면 새로 만듭니다.
      const targetName = String(plan.collection.name || '').trim().toLowerCase();
      const current = collectionsRef.current || [];
      const existing = current.find((c) => String((c && c.name) || '').trim().toLowerCase() === targetName);
      let nextCollections = current;
      if (existing) {
        nextCollections = addPinsToCollection(current, existing.id, plan.pinIds).collections;
      } else {
        const created = createCollection(current, plan.collection);
        if (created.ok) nextCollections = created.collections;
      }
      collectionsRef.current = nextCollections;
      setCollections(nextCollections);

      return {
        ok: true,
        added: plan.added,
        existing: plan.existing,
        pinIds: plan.pinIds,
        collectionName: plan.collection.name,
        message: importSummary(plan),
      };
    },
    [pins, pushPinsToCloud]
  );

  /** 공유받은 컬렉션 `?col=` — [내 지도에 담기] */
  const handleImportSharedCollection = useCallback(
    (item) => {
      const result = importCollectionPlaces(item);
      if (!result.ok) {
        showToast(result.message || '담지 못했어요');
        return result;
      }
      setSharedCollection(null);
      clearCollectionShareFromLocation();
      if (result.added) setTab('map');
      showToast(result.message, result.added ? 'pro' : 'dark');
      return result;
    },
    [importCollectionPlaces, showToast]
  );

  const dismissSharedCollection = useCallback(() => {
    setSharedCollection(null);
    clearCollectionShareFromLocation();
  }, []);

  const handleDeletePin = useCallback(
    (pinId) => {
      setPins((prev) => prev.filter((p) => p.id !== pinId));
      setSelectedPinId((current) => (current === pinId ? null : current));
      showToast('핀을 삭제했어요');
      removePinFromCloud(pinId);
    },
    [removePinFromCloud, showToast]
  );

  const handleChangeRadius = useCallback(
    (value) => {
      setRadius(value);
      showToast(
        '알림 반경을 ' + (value >= 1000 ? '1km' : value + 'm') + '로 바꿨어요'
      );
    },
    [showToast]
  );

  /**
   * v2.19.1 — 🔔 반경 내 알림 ON/OFF.
   *
   * 상훈 님 요청: "4. 내정보 화면 안에 알림 설정 추가"
   *
   *   · 내 정보 › 알림 설정 스위치와 지도 왼쪽 하단 `근처 알림` 이 **같은 상태**를 씁니다
   *   · 켜면 브라우저/기기 알림 권한을 **누른 그 자리에서** 한 번 묻고, 결과를 문구로 알립니다
   *   · 권한이 없으면 앱 안 배너로 알려드린다는 사실을 그대로 말합니다(알림이 온 척하지 않음)
   */
  const handleToggleAlerts = useCallback(
    async (next) => {
      if (!next) {
        setAlertsEnabled(false);
        showToast('반경 내 알림을 껐어요');
        return { ok: true, enabled: false };
      }
      const permission = await requestNotificationPermission();
      setNotifyPermission(permission);
      setAlertsEnabled(true);
      const radiusText = radiusLabel(radius);
      if (permission === 'granted') {
        showToast('반경 내 알림을 켰어요 · 반경 ' + radiusText + ' 안에서 알려드려요', 'pro');
      } else if (permission === 'unsupported') {
        showToast('이 브라우저에는 알림창이 없어 앱 안에서 알려드릴게요');
      } else {
        showToast('알림 권한이 꺼져 있어 앱 안 배너로 알려드릴게요');
      }
      return { ok: true, enabled: true, permission };
    },
    [radius, showToast]
  );

  // ── v2.19 · 컬렉션 (테마·코스별로 묶고, 그 묶음만 지도에서 보기·공유) ─────────
  /** 새 컬렉션 — 성공하면 { ok, item } 을 돌려줘 화면이 상세로 들어갈 수 있게 합니다. */
  const handleCreateCollection = useCallback(
    (draft) => {
      const result = createCollection(collectionsRef.current, draft);
      if (!result.ok) return result;
      collectionsRef.current = result.collections;
      setCollections(result.collections);
      showToast('컬렉션을 만들었어요 · ' + result.item.name, 'pro');
      return result;
    },
    [showToast]
  );

  const handleUpdateCollection = useCallback(
    (id, patch) => {
      const result = updateCollection(collectionsRef.current, id, patch);
      if (!result.ok) return result;
      collectionsRef.current = result.collections;
      setCollections(result.collections);
      showToast('컬렉션을 수정했어요 · ' + result.item.name);
      return result;
    },
    [showToast]
  );

  const handleDeleteCollection = useCallback(
    (id) => {
      const target = (collectionsRef.current || []).find((c) => c.id === id);
      const result = removeCollection(collectionsRef.current, id);
      if (!result.ok) return result;
      collectionsRef.current = result.collections;
      setCollections(result.collections);
      if (collectionFilterId === id) setCollectionFilterId(null);
      showToast('컬렉션을 지웠어요' + (target ? ' · ' + target.name : '') + ' · 핀은 지도에 그대로 있어요');
      return result;
    },
    [collectionFilterId, showToast]
  );

  const handleToggleCollectionPin = useCallback(
    (collectionId, pinId) => {
      const result = toggleCollectionPin(collectionsRef.current, collectionId, pinId);
      if (!result.ok) return result;
      collectionsRef.current = result.collections;
      setCollections(result.collections);
      const target = result.collections.find((c) => c.id === collectionId);
      showToast(
        (result.added ? '컬렉션에 담았어요' : '컬렉션에서 뺐어요') +
          (target ? ' · ' + target.name + ' ' + target.pinIds.length + '곳' : '')
      );
      return result;
    },
    [showToast]
  );

  /** 컬렉션 [지도에서 보기] — 지도 탭으로 옮기고 그 컬렉션의 핀만 보입니다. */
  const showCollectionOnMap = useCallback(
    (collection) => {
      if (!collection || !collection.id) return;
      setSelectedPinId(null);
      setCollectionFilterId(collection.id);
      setMenuOpen(false);
      setAlertOpen(false);
      setTab('map');
      const count = (collection.pinIds || []).length;
      showToast(
        count
          ? collection.emoji + ' ' + collection.name + '만 보는 중 · ' + count + '곳'
          : collection.name + '에는 아직 담긴 핀이 없어요'
      );
    },
    [showToast]
  );

  const clearCollectionFilter = useCallback(() => {
    setCollectionFilterId(null);
  }, []);

  /** 지도가 쓰는 컬렉션 필터 — 컬렉션이 지워지거나 핀이 빠지면 바로 반영됩니다. */
  const collectionFilter = useMemo(() => {
    if (!collectionFilterId) return null;
    const target = (collections || []).find((c) => c.id === collectionFilterId);
    if (!target) return null;
    return {
      id: target.id,
      name: target.name,
      emoji: target.emoji,
      pinIds: Array.isArray(target.pinIds) ? target.pinIds : [],
    };
  }, [collectionFilterId, collections]);

  // ── v2.50.0 🤝 공동 보드 · 🗳️ 맛집 투표 ────────────────────────
  //   · 보드는 **기기에 먼저** 반영하고, 서버가 있으면 그 위에 표를 합칩니다(오프라인 폴백).
  //   · 표는 한 사람·한 장소에 하나 — 다시 누르면 취소(toggleBoardVote).
  const boardVoter = useMemo(
    () => normalizeVoter({ id: boardVoterId, nick: boardNick }),
    [boardNick, boardVoterId]
  );
  const boardSheet = useMemo(
    () => (boardSheetId ? (boards || []).find((board) => board && board.id === boardSheetId) || null : null),
    [boardSheetId, boards]
  );

  /** 목록에서 보드 하나를 새 값으로 바꾸고 맨 앞으로 */
  const applyBoard = useCallback((board) => {
    if (!board) return;
    const next = upsertBoard(boardsRef.current || [], board);
    boardsRef.current = next;
    setBoards(next);
  }, []);

  const openBoardSheet = useCallback((board) => {
    if (!board || !board.id) return;
    setBoardMessage('');
    setBoardPendingKey('');
    setBoardSheetId(board.id);
  }, []);

  /** 보드를 서버에 올리기 (실패해도 기기 보드는 그대로 — 화면이 [다시 올리기] 를 보여 줌) */
  const publishBoard = useCallback(
    async (board) => {
      if (!board) return { ok: false, message: '보드를 찾지 못했어요' };
      if (board.shareId) return { ok: true, board };
      setBoardBusy(true);
      try {
        const res = await createBoardOnServer(board);
        if (!res.ok || !res.board) {
          setBoardMessage(res.message || '서버에 올리지 못했어요 · 이 기기에만 저장했어요');
          return res;
        }
        const next = {
          ...res.board,
          // 기기 id 는 그대로 — 같은 보드가 목록에 두 개로 보이지 않게
          id: board.id,
          sourceCollectionId: board.sourceCollectionId || '',
          votes: mergeBoardVotes(board.votes, res.board.votes, boardVoterId),
        };
        applyBoard(next);
        setBoardSheetId((current) => (current === board.id ? next.id : current));
        setBoardMessage('');
        showToast('공동 보드를 만들었어요 · 참여 코드 ' + next.code, 'pro');
        return { ok: true, board: next };
      } catch (e) {
        setBoardMessage('서버에 올리지 못했어요 · 이 기기에만 저장했어요');
        return { ok: false, message: '서버에 올리지 못했어요' };
      } finally {
        setBoardBusy(false);
      }
    },
    [applyBoard, boardVoterId, showToast]
  );

  /** 내 컬렉션 → 공동 보드 만들기 (만들자마자 서버에 올려 링크를 바로 건넬 수 있게) */
  const handleCreateBoard = useCallback(
    async (collection) => {
      if (!collection) return { ok: false, message: '컬렉션을 찾지 못했어요' };
      const built = boardFromCollection(collection, pinsRef.current || pins, { nick: boardNick });
      if (!built.ok) return built;
      applyBoard(built.board);
      openBoardSheet(built.board);
      const published = await publishBoard(built.board);
      return { ok: true, board: (published && published.board) || built.board };
    },
    [applyBoard, boardNick, openBoardSheet, pins, publishBoard]
  );

  /** 보드 새로고침 — 서버의 표 전체를 받아 내 기기 표(아직 못 올린 것)와 합칩니다 */
  const refreshBoard = useCallback(
    async (board, options = {}) => {
      if (!board) return { ok: false };
      if (!board.shareId) {
        if (!options.silent) setBoardMessage('아직 이 기기에만 있는 보드예요 · [다시 올리기] 를 눌러 주세요');
        return { ok: false, message: '이 기기에만 있는 보드예요' };
      }
      setBoardBusy(true);
      try {
        const res = await fetchBoardFromServer({ shareId: board.shareId });
        if (!res.ok || !res.board) {
          if (!options.silent) setBoardMessage(res.message || '새로 불러오지 못했어요');
          return res;
        }
        const latest = (boardsRef.current || []).find((item) => item.id === board.id) || board;
        const next = {
          ...res.board,
          id: board.id,
          sourceCollectionId: latest.sourceCollectionId || '',
          votes: mergeBoardVotes(latest.votes, res.board.votes, boardVoterId),
        };
        applyBoard(next);
        setBoardMessage('');
        return { ok: true, board: next };
      } catch (e) {
        if (!options.silent) setBoardMessage('새로 불러오지 못했어요 · 잠시 뒤 다시 시도해 주세요');
        return { ok: false, message: '새로 불러오지 못했어요' };
      } finally {
        setBoardBusy(false);
      }
    },
    [applyBoard, boardVoterId]
  );

  /** 보드 열기 — 화면을 먼저 그리고, 서버 보드면 표를 새로 받아 옵니다 */
  const handleOpenBoard = useCallback(
    (board) => {
      if (!board) return;
      openBoardSheet(board);
      if (board.shareId) refreshBoard(board, { silent: true });
    },
    [openBoardSheet, refreshBoard]
  );

  /** 👍 한 표 / 취소 — 기기에 먼저 반영하고 서버에 보냅니다 */
  const handleVoteBoard = useCallback(
    async (placeKey) => {
      const board = boardSheet;
      if (!board) return { ok: false };
      if (!boardVoter) {
        setBoardMessage('닉네임을 먼저 적어 주세요 · 표에 이름이 보여요');
        return { ok: false, message: '닉네임을 먼저 적어 주세요' };
      }
      const result = toggleBoardVote(board, placeKey, boardVoter);
      if (!result.ok) {
        setBoardMessage(result.message || '투표하지 못했어요');
        return result;
      }
      applyBoard(result.board);
      setBoardMessage('');
      if (!board.shareId) {
        setBoardMessage('이 기기에만 반영됐어요 · [다시 올리기] 로 친구와 합칠 수 있어요');
        return { ok: true, voted: result.voted };
      }
      setBoardPendingKey(String(placeKey));
      try {
        const res = await pushBoardVote({
          shareId: board.shareId,
          placeKey,
          voterId: boardVoter.id,
          nick: boardVoter.nick,
          voted: result.voted,
        });
        if (!res.ok || !res.board) {
          setBoardMessage(res.message || '표를 보내지 못했어요 · 잠시 뒤 다시 시도해 주세요');
          return res;
        }
        const latest = (boardsRef.current || []).find((item) => item.id === board.id) || result.board;
        applyBoard({
          ...res.board,
          id: board.id,
          sourceCollectionId: latest.sourceCollectionId || '',
          votes: mergeBoardVotes(latest.votes, res.board.votes, boardVoter.id),
        });
        setBoardMessage('');
        return { ok: true, voted: result.voted };
      } catch (e) {
        setBoardMessage('표를 보내지 못했어요 · 잠시 뒤 다시 시도해 주세요');
        return { ok: false };
      } finally {
        setBoardPendingKey('');
      }
    },
    [applyBoard, boardSheet, boardVoter]
  );

  /** 코드·링크로 보드 참여 — 내 목록에 넣고 시트를 엽니다 */
  const joinBoardByCode = useCallback(
    async (rawCode, options = {}) => {
      const code = normalizeBoardCode(rawCode);
      if (!code) return { ok: false, message: '코드는 영문·숫자 6자리예요' };
      setBoardBusy(true);
      try {
        const known = (boardsRef.current || []).find((board) => board.code === code && board.shareId);
        const res = await fetchBoardFromServer({ code });
        if (!res.ok || !res.board) {
          if (!options.silent) showToast(res.message || '보드를 찾지 못했어요 · 코드를 다시 확인해 주세요');
          return res;
        }
        const next = {
          ...res.board,
          id: known ? known.id : res.board.id,
          sourceCollectionId: known ? known.sourceCollectionId : '',
          votes: mergeBoardVotes(known ? known.votes : [], res.board.votes, boardVoterId),
        };
        applyBoard(next);
        setBoardSheetId(next.id);
        setBoardMessage('');
        if (!options.silent) showToast('공동 보드에 참여했어요 · ' + next.title, 'pro');
        return { ok: true, board: next };
      } catch (e) {
        if (!options.silent) showToast('보드를 찾지 못했어요 · 잠시 뒤 다시 시도해 주세요');
        return { ok: false, message: '보드를 찾지 못했어요' };
      } finally {
        setBoardBusy(false);
      }
    },
    [applyBoard, boardVoterId, showToast]
  );

  /** 보드 닫기 — 주소창의 `?board=` 도 지웁니다(새로고침해도 시트가 다시 뜨지 않게) */
  const closeBoardSheet = useCallback(() => {
    setBoardSheetId(null);
    setBoardMessage('');
    setBoardPendingKey('');
    clearBoardFromLocation();
  }, []);

  /** 내 목록에서만 빼기 (서버 보드는 그대로 — 코드로 다시 들어올 수 있음) */
  const handleRemoveBoard = useCallback(
    (board) => {
      if (!board) return;
      const next = removeBoard(boardsRef.current || [], board.id);
      boardsRef.current = next;
      setBoards(next);
      setBoardSheetId(null);
      clearBoardFromLocation();
      showToast('내 목록에서 뺐어요 · 서버 보드는 그대로예요');
    },
    [showToast]
  );

  /** 보드 장소 → 내 지도에 담기 (기존 공유 컬렉션과 같은 길 · 중복 핀은 만들지 않음) */
  const boardAsCurated = useCallback((board) => {
    if (!board) return null;
    return {
      title: board.title,
      description: board.desc,
      emoji: board.emoji,
      color: board.color,
      places: board.places,
    };
  }, []);

  const handleImportBoard = useCallback(
    (board) => {
      const item = boardAsCurated(board);
      if (!item) return { ok: false, message: '보드를 찾지 못했어요' };
      const result = importCollectionPlaces(item);
      if (!result.ok) {
        showToast(result.message || '담지 못했어요');
        return result;
      }
      showToast(result.message, result.added ? 'pro' : 'dark');
      return result;
    },
    [boardAsCurated, importCollectionPlaces, showToast]
  );

  /** 상위 득표 장소로 바로 코스 — 내 지도에 담은 뒤 동선 모드로 넘깁니다 */
  const handleBoardCourse = useCallback(
    (board) => {
      if (!board) return;
      const topNames = boardVoteRows(board)
        .filter((row) => row.count > 0)
        .slice(0, 5)
        .map((row) => String(row.place.name || '').trim());
      const item = boardAsCurated(board);
      if (item) importCollectionPlaces(item);
      const pool = pinsRef.current || [];
      const ids = [];
      topNames.forEach((name) => {
        const pin = pool.find((candidate) => String((candidate && candidate.name) || '').trim() === name);
        if (pin && ids.indexOf(String(pin.id)) < 0) ids.push(String(pin.id));
      });
      closeBoardSheet();
      setTab('map');
      routeSeedId.current += 1;
      setRouteSeed({ key: routeSeedId.current, ids: ids.slice(0, 5) });
      showToast(
        ids.length >= 2
          ? '상위 득표 ' + Math.min(ids.length, 5) + '곳으로 코스를 시작했어요'
          : '코스를 짜려면 좌표가 있는 곳이 2곳 이상 필요해요'
      );
    },
    [boardAsCurated, closeBoardSheet, importCollectionPlaces, showToast]
  );

  /** 참여 코드 복사 */
  const handleCopyBoardCode = useCallback(
    async (board) => {
      if (!board || !board.code) return;
      try {
        await Clipboard.setStringAsync(board.code);
        showToast('참여 코드를 복사했어요 · ' + board.code);
      } catch (e) {
        showToast('복사하지 못했어요 · 코드 ' + board.code);
      }
    },
    [showToast]
  );

  /** 보드 링크 공유 (공유 시트 → 없으면 클립보드) */
  const handleShareBoard = useCallback(
    async (board) => {
      if (!board || !board.code) return;
      const origin = (() => {
        try {
          if (typeof window !== 'undefined' && window.location && window.location.origin) return window.location.origin;
        } catch (e) {
          return '';
        }
        return '';
      })();
      const url = buildBoardLink(board.code, origin);
      const text = boardShareText(board, url);
      try {
        if (canNativeShare()) {
          const res = await nativeShare(url, { title: board.emoji + ' ' + board.title, text });
          if (res && res.shared) {
            showToast('보드 링크를 보냈어요 · ' + board.title);
            return;
          }
          if (res && res.cancelled) return;
        }
        await Clipboard.setStringAsync(text);
        showToast('보드 링크를 복사했어요 · 붙여넣어 보내세요');
      } catch (e) {
        showToast('공유하지 못했어요 · 잠시 뒤 다시 시도해 주세요');
      }
    },
    [showToast]
  );

  /** 보드에 내 핀 하나 더 담기 (서버 보드면 서버에도 — 기존 표는 그대로) */
  const handleBoardAddPlace = useCallback(
    async (board, pin) => {
      if (!board || !pin) return { ok: false };
      const added = placesToAdd(board, [pin], [pin.id]);
      if (!added.length) {
        showToast('이미 보드에 있는 곳이에요 · ' + pin.name);
        return { ok: false };
      }
      const next = { ...board, places: board.places.concat(added), updatedAt: new Date().toISOString() };
      applyBoard(next);
      showToast('보드에 담았어요 · ' + pin.name);
      if (!board.shareId) {
        setBoardMessage('이 기기에만 반영됐어요 · [다시 올리기] 로 친구와 함께 볼 수 있어요');
        return { ok: true };
      }
      const res = await pushBoardPlaces({ shareId: board.shareId, places: added });
      if (!res.ok || !res.board) {
        setBoardMessage(res.message || '서버에 장소를 더하지 못했어요 · 잠시 뒤 다시 시도해 주세요');
        return res;
      }
      applyBoard({
        ...res.board,
        id: board.id,
        sourceCollectionId: board.sourceCollectionId || '',
        votes: mergeBoardVotes(next.votes, res.board.votes, boardVoterId),
      });
      setBoardMessage('');
      return { ok: true };
    },
    [applyBoard, boardVoterId, showToast]
  );

  /**
   * v2.50.0 — `?board=CODE` 링크로 들어왔으면 그 보드를 바로 엽니다.
   *   (로그인 없이도 참여 — 닉네임만 적으면 투표할 수 있습니다)
   */
  const boardLinkHandled = useRef(false);
  useEffect(() => {
    if (!ready || boardLinkHandled.current) return undefined;
    const code = readBoardFromLocation();
    if (!code) return undefined;
    boardLinkHandled.current = true;
    const timer = setTimeout(() => {
      joinBoardByCode(code, { silent: true }).then((res) => {
        if (res && !res.ok) showToast(res.message || '공동 보드를 열지 못했어요');
      });
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, joinBoardByCode, showToast]);

  const handleStartPro = useCallback(() => {
    if (isPro) {
      showToast('이미 프로 플랜을 쓰고 있어요');
      return;
    }
    showToast('결제는 앱스토어 등록 후 연결됩니다 (지금은 무료 MVP)');
  }, [isPro, showToast]);

  // ── v2.15 · 공통 헤더의 🔔 알림 모음 · 👤 계정 ─────────────────
  // 반경 500m 안 저장 장소 수 = 헤더 🔔 뱃지, 목록 = 알림 모음(최대 5곳)
  // v2.44 — 헤더 🔔 뱃지도 내가 고른 반경(300/500/1km)으로 셉니다 (예전엔 늘 500m)
  const alertFeed = useMemo(
    () => buildAlertFeed(pins, alertCoords, { radiusMeters: radius }),
    [pins, alertCoords, radius]
  );

  /** 지도 탭이 위치를 잡을 때마다 알려 주는 현재 위치 (없으면 null) */
  const handleMyCoords = useCallback((position) => {
    if (!position) return;
    const lat = Number(position.lat);
    const lng = Number(position.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    setAlertCoords((prev) =>
      prev && prev.lat === lat && prev.lng === lng ? prev : { lat, lng }
    );
  }, []);

  /** 알림 모음 안의 [내 위치 켜기] — 사용자가 **직접 누를 때만** 위치를 요청합니다. */
  const handleLocateForAlerts = useCallback(async () => {
    setAlertLocating(true);
    setAlertError('');
    try {
      const position = await requestCurrentPosition();
      handleMyCoords(position);
      writeLocationGrantedFlag(true);
      return position;
    } catch (err) {
      setAlertError((err && err.message) || '위치를 확인하지 못했어요');
      return null;
    } finally {
      setAlertLocating(false);
    }
  }, [handleMyCoords]);

  const openAlerts = useCallback(() => {
    setAlertError('');
    setMenuOpen(false);
    setAlertOpen(true);
  }, []);

  const closeAlerts = useCallback(() => setAlertOpen(false), []);

  /** 핀 하나를 지도에서 열기 (알림 모음 · 컬렉션 공통) */
  const openPinOnMap = useCallback((pin) => {
    if (!pin || !pin.id) return;
    setAlertOpen(false);
    setMenuOpen(false);
    setTab('map');
    pinFocusId.current += 1;
    setPinFocus({ id: pin.id, key: pinFocusId.current });
  }, []);

  /** 알림 모음에서 장소 선택 → 지도 탭으로 이동 + 그 핀으로 지도 이동 + 상세 시트 */
  const openPinFromAlerts = useCallback((pin) => {
    if (!pin || !pin.id) return;
    setAlertOpen(false);
    setTab('map');
    pinFocusId.current += 1;
    setPinFocus({ id: pin.id, key: pinFocusId.current });
  }, []);

  const goMapFromAlerts = useCallback(() => {
    setAlertOpen(false);
    setTab('map');
  }, []);

  // ── v2.16 · ☰ 메뉴 (v2.35.0 — 헤더 🔍 제거) ─────────────────────
  const openMenu = useCallback(() => {
    setAlertOpen(false);
    setMenuOpen(true);
  }, []);

  const closeMenu = useCallback(() => setMenuOpen(false), []);

  /**
   * v2.25.0 — 장소 상세 시트의 [🗺️ 지도에서 보기]:
   *   상세 시트를 열기 전에 떠 있던 레이어(🔔 알림 · ☰ 메뉴 · 💬 제보)를 모두 닫고 지도 탭으로 돌려보냅니다.
   *   (지도 이동·시트 닫기는 MapScreen 이 이어서 처리)
   */
  const dismissOverlaysForMap = useCallback(() => {
    setAlertOpen(false);
    setMenuOpen(false);
    setFeedbackOpen(false);
    setTab('map');
  }, []);

  /**
   * v2.35.0 — 지도 통합 검색창의 [‘검색어’ 가게명으로 찾아 등록하기]
   *   저장 탭을 `가게명 찾기`로 열고 그 검색어로 **바로** 조회합니다(auto).
   */
  const goPasteSearch = useCallback((query) => {
    const request = pasteSearchRequest(query);
    if (!request) return false;
    setMenuOpen(false);
    pasteRequestId.current += 1;
    setPasteRequest({ id: pasteRequestId.current, ...request });
    setTab('paste');
    return true;
  }, []);

  /** ☰ 메뉴의 [내 지도 공유] — 시트 안 통합 계정 카드 바로 아래 공유 카드가 부릅니다. */
  // v2.54 — 먼저 짧은 링크(`?s=<id>`, 약 42자)를 만들고, 실패하면 기존 `?share=r2-` 로 조용히 대체합니다.
  const shareMyMapFromMenu = useCallback(async () => {
    setMenuOpen(false);
    if (!pins.length) {
      showToast('공유할 핀이 아직 없어요');
      return;
    }
    const link = await resolveShareLink(pins);
    const url = link.url;
    const text = shareMessage(pins);
    const lengthNote = link.lengthNote || '';
    if (canNativeShare()) {
      const result = await nativeShare(url, { title: text, text });
      if (result.shared) {
        showToast(lengthNote ? '공유 시트를 열었어요 · ' + lengthNote : '공유 시트를 열었어요');
        return;
      }
      if (result.cancelled) return;
    }
    try {
      await Clipboard.setStringAsync(url);
      showToast(lengthNote ? '내 지도 공유 링크를 복사했어요 · ' + lengthNote : '내 지도 공유 링크를 복사했어요');
    } catch (e) {
      showToast('링크 복사에 실패했어요. 다시 시도해 주세요');
    }
  }, [pins, showToast]);

  const signedIn = Boolean(cloudUser && (cloudUser.email || cloudUser.id));
  // v2.20.1 — 로그아웃 상태에서는 이름 · 핸들을 넘기지 않습니다(예전 기본값 '이상훈'/'odol' 제거)
  const profile = useMemo(() => profileIdentity(cloudUser), [cloudUser]);
  /** 세 탭이 같이 쓰는 헤더 오른쪽 아이콘 설정 — v2.35.0 `🔔 · ☰` (헤더 🔍 는 없어졌습니다) */
  const headerProps = useMemo(
    () => ({
      alertCount: alertFeed.badgeCount,
      // v2.44 — 뱃지·안내 문구도 내가 고른 반경을 씁니다
      radiusText: radiusLabel(radius),
      onPressAlerts: openAlerts,
      onPressMenu: openMenu,
      signedIn,
    }),
    [alertFeed.badgeCount, openAlerts, openMenu, signedIn, radius]
  );

  /**
   * v2.28.0 — 하단 탭바를 그릴지 (상세 시트·레이어가 떠 있으면 숨김).
   *   판단 규칙은 `src/utils/tabBarVisibility.js` 한 곳에 있습니다.
   *   지도 탭이 아닐 때는 `selectedPinId` 가 남아 있어도 상세 시트가 없으므로 세지 않습니다.
   */
  const tabBarState = useMemo(
    () =>
      tabBarVisibility({
        tab,
        pinDetail: Boolean(selectedPinId),
        listSheet: mapListSheet,
        placeSheet: mapPlaceSheet,
        collection: collectionSheet || Boolean(sharedCollection),
        curated: curatedPreviewOpen,
        board: Boolean(boardSheet),
        alerts: alertOpen,
        menu: menuOpen,
        feedback: feedbackOpen,
      }),
    [tab, selectedPinId, mapListSheet, mapPlaceSheet, collectionSheet, sharedCollection, curatedPreviewOpen, boardSheet, alertOpen, menuOpen, feedbackOpen]
  );

  // v2.21 🛡️ `/admin` — 앱 화면 대신 어드민 화면을 그립니다. (권한은 /api/admin 이 최종 확인)
  if (adminRoute) {
    return (
      <SafeAreaView style={styles.safe}>
        <ExpoStatusBar style="light" />
        <AdminScreen preview={adminPreview} />
      </SafeAreaView>
    );
  }

  if (!ready) {
    return (
      <View style={styles.splash}>
        <ExpoStatusBar style="light" backgroundColor={SPLASH_BG} />
        {/* v2.45 — 첫 화면을 **전체화면**으로: 같은 색(#0D9488) 배경 위에 핀 그림만 크게.
            (예전에는 64px 초록 사각형 안의 📍 이모지 + 남색 배경 → 앱 아이콘처럼 네모진 상자가 떴습니다) */}
        <Image source={SPLASH_IMAGE} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
        <View style={styles.splashFoot}>
          <ActivityIndicator color={colors.white} />
          <Text style={styles.splashSub}>저장한 릴스 맛집을 지도에 꽂는 중…</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.safe}>
      <ExpoStatusBar style="light" backgroundColor={colors.navy} />
      <View
        pointerEvents="none"
        style={[styles.statusBarFill, { height: topPad }]}
        testID="status-bar-fill"
      />
      <View style={[styles.container, { paddingTop: topPad }]}>
        <View style={styles.screenStack} onLayout={(e) => setScreenHeight(e.nativeEvent.layout.height)}>
          <View style={[styles.screen, tab !== 'map' && styles.hidden]}>
            <MapScreen
              pins={pins}
              header={headerProps}
              onMyCoords={handleMyCoords}
              alertCoords={alertCoords}
              focusPin={pinFocus}
              categories={categories}
              lastCategoryChange={categoryChange}
              onChangePinCategory={handleChangePinCategory}
              onAddCategory={handleAddCategory}
              selectedPinId={selectedPinId}
              onSelectPin={setSelectedPinId}
              radiusMeters={radius}
              onGoPaste={() => setTab('paste')}
              onDeletePin={handleDeletePin}
              onTogglePinVisited={handleTogglePinVisited}
              onChangePinMemo={handleSavePinMemo}
              onAddPinVisit={handleAddPinVisit}
              onRemovePinVisit={handleRemovePinVisit}
              onSavePinHours={handleSavePinHours}
              onToast={showToast}
              sharedPins={sharedPins}
              sharedNotice={shareNotice}
              onAddSharedPins={handleAddSharedPins}
              onDismissShared={handleDismissShared}
              collectionFilter={collectionFilter}
              onClearCollectionFilter={clearCollectionFilter}
              alertsEnabled={alertsEnabled}
              onToggleAlerts={handleToggleAlerts}
              onDismissOverlays={dismissOverlaysForMap}
              onListSheetChange={setMapListSheet}
              onPlaceSheetChange={setMapPlaceSheet}
              collections={collections}
              onSavePlace={handleSavedPlace}
              // v2.35.0 — 지도 통합 검색창의 [‘검색어’ 가게명으로 찾아 등록하기]
              onSearchNewPlace={goPasteSearch}
              // v2.50.0 — 🤝 공동 보드 [상위 득표로 코스]: 그 장소들로 동선 모드를 바로 시작
              routeSeed={routeSeed}
            />
          </View>
          <View style={[styles.screen, tab !== 'paste' && styles.hidden]}>
            <PasteScreen
              pinCount={pins.length}
              header={headerProps}
              request={pasteRequest}
              // v2.34.0 — 가게명 찾기 결과를 `내 위치에서 가까운 순`으로 (지도 탭이 잡은 위치)
              myCoords={alertCoords}
              categories={categories}
              onAddCategory={handleAddCategory}
              onSaved={handleSaved}
              onSavedMany={handleSavedMany}
              onClose={() => setTab('map')}
              onToast={showToast}
            />
          </View>
          <View style={[styles.screen, tab !== 'collections' && styles.hidden]}>
            <CollectionsScreen
              pins={pins}
              collections={collections}
              banners={banners}
              curated={curated}
              onImportCurated={importCollectionPlaces}
              header={headerProps}
              onCreateCollection={handleCreateCollection}
              onUpdateCollection={handleUpdateCollection}
              onDeleteCollection={handleDeleteCollection}
              onToggleCollectionPin={handleToggleCollectionPin}
              onShowCollectionOnMap={showCollectionOnMap}
              onOpenPin={openPinOnMap}
              onGoPaste={() => setTab('paste')}
              onToast={showToast}
              onCreateSheetChange={setCollectionSheet}
              onPreviewSheetChange={setCuratedPreviewOpen}
              // v2.50.0 — 🤝 공동 컬렉션(보드) · 🗳️ 맛집 투표
              boards={boards}
              onCreateBoard={handleCreateBoard}
              onOpenBoard={handleOpenBoard}
              onJoinBoard={joinBoardByCode}
            />
          </View>
        </View>

        {/* v2.18 — 플로팅 알약 탭바: 화면 바닥에 붙지 않고 살짝 떠서 지도·목록 위에 그려집니다.
            (그래서 화면 높이를 차지하지 않고, 지도 오른쪽·왼쪽 하단 컨트롤은 theme.tabBar 만큼 위로 올라갑니다) */}
        {/* v2.28.0 — 장소 상세 시트·목록 보기·새 컬렉션·🔍·🔔·☰·💬 레이어가 열려 있으면
            하단 탭바를 **그리지 않습니다**. 예전에는 시트 아래(흰 바탕)에 알약이 떠 있어
            `지도에서 보기`·`네이버지도 열기`·`카카오맵 열기` 버튼을 가렸고, 시트가 열린 채로
            탭을 바꿀 수도 있었습니다. 지도·저장·컬렉션 화면에서는 그대로 보입니다. */}
        {tabBarState.visible ? <TabBar active={tab} onChange={setTab} bottomLift={bottomLift} /> : null}
        <Toast
          message={toast ? toast.message : null}
          tone={toast ? toast.tone : 'dark'}
          bottomOffset={tabBar.controlsBottom + 16 + bottomLift}
          placement={tab === 'map' && selectedPinId ? 'top' : 'bottom'}
          topOffset={toastTopBelowSheetHeader(screenHeight || windowHeight)}
        />
        {/* v2.15 — 🔔 알림 모음 (헤더 오른쪽 아이콘) · 열려 있을 때만 그립니다 */}
        <AlertInbox
          visible={alertOpen}
          onClose={closeAlerts}
          pins={pins}
          myCoords={alertCoords}
          locating={alertLocating}
          error={alertError}
          onLocate={handleLocateForAlerts}
          onOpenPin={openPinFromAlerts}
          onGoMap={goMapFromAlerts}
          radiusMeters={radius}
        />
        {/* v2.35.0 — 🔍 검색 레이어 팝업은 없어졌습니다. 지도 화면 상단의 통합 검색창
            (MapSearchBar · MapSearchPanel)이 내 핀 검색과 `새 장소 찾기`를 함께 맡습니다. */}
        {/* v2.16 — ☰ 메뉴 시트 = v2.19 에서 「내 정보」와 머지 (계정·동기화 · 설정 3행 · 저장 요약 · 지도 공유 · 버전) */}
        <MenuDrawerModal
          visible={menuOpen}
          onClose={closeMenu}
          pins={pins}
          name={profile.name}
          handle={profile.handle}
          categories={categories}
          cloudConfigured={cloudConfigured}
          cloudUser={cloudUser}
          cloudPinCount={cloudPinCount}
          cloudBusy={cloudBusy}
          cloudSyncing={cloudSyncing}
          cloudMessage={cloudMessage}
          radiusMeters={radius}
          alertsOn={alertsEnabled}
          notifyPermission={notifyPermission}
          onToggleAlerts={handleToggleAlerts}
          isPro={isPro}
          isAdminAccount={isAdminAccount(cloudUser && cloudUser.email)}
          onGoAdmin={() => {
            closeMenu();
            if (Platform.OS === 'web' && typeof window !== 'undefined') window.location.href = '/admin';
          }}
          onOpenFeedback={() => setFeedbackOpen(true)}
          onDeleteAccount={handleDeleteAccount}
          onSignIn={handleSignIn}
          onSignUp={handleSignUp}
          onMagicLink={handleMagicLink}
          onOAuth={handleOAuth}
          onSignOut={handleSignOut}
          onSyncNow={handleSyncNow}
          onAddCategory={handleAddCategory}
          onRenameCategory={handleRenameCategory}
          onRemoveCategory={handleRemoveCategory}
          onChangeRadius={handleChangeRadius}
          onStartPro={handleStartPro}
          onGoPaste={() => {
            setMenuOpen(false);
            setTab('paste');
          }}
          onToast={showToast}
          onShareMap={shareMyMapFromMenu}
        />
        {/* v2.31 — 🗂️ 공유 링크(?col=)로 받은 컬렉션 미리보기 · [내 지도에 담기] */}
        <CollectionPreviewSheet
          visible={!!sharedCollection}
          item={sharedCollection ? sharedAsCurated(sharedCollection) : null}
          onClose={dismissSharedCollection}
          onImport={handleImportSharedCollection}
          extraSub="공유받은 컬렉션"
          testID="shared-collection-preview"
        />
        {/* v2.50.0 — 🤝 공동 보드 · 🗳️ 맛집 투표 시트 (내 보드·링크·코드로 참여한 보드) */}
        <BoardSheet
          visible={Boolean(boardSheet)}
          board={boardSheet}
          voterId={boardVoterId}
          nick={boardNick}
          onClose={closeBoardSheet}
          onNickChange={setBoardNick}
          onVote={handleVoteBoard}
          onCopyCode={handleCopyBoardCode}
          onShare={handleShareBoard}
          onRefresh={refreshBoard}
          onImport={handleImportBoard}
          onCourse={handleBoardCourse}
          onAddPlace={handleBoardAddPlace}
          onPublish={publishBoard}
          onRemove={handleRemoveBoard}
          myPins={pins || []}
          pendingKey={boardPendingKey}
          busy={boardBusy}
          message={boardMessage}
          testID="board-sheet"
        />
        {/* v2.23 — 💬 제안 · 버그 제보 (내 정보 시트 위 레이어 · zIndex 48 < 토스트 50) */}
        <FeedbackBoardModal
          visible={feedbackOpen}
          onClose={() => setFeedbackOpen(false)}
          userName={profile.name}
          userEmail={cloudUser && cloudUser.email ? cloudUser.email : ''}
          onToast={showToast}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  statusBarFill: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    backgroundColor: colors.navy,
    zIndex: 2,
  },
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  screenStack: {
    flex: 1,
  },
  screen: {
    ...StyleSheet.absoluteFillObject,
  },
  hidden: {
    display: 'none',
  },
  splash: {
    flex: 1,
    backgroundColor: SPLASH_BG,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // 화면 아래쪽에만 로딩 표시 — 그림은 화면 전체를 채웁니다
  splashFoot: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 64,
    alignItems: 'center',
    gap: 12,
  },
  splashSub: {
    ...typography.sub,
    color: 'rgba(255,255,255,0.86)',
    fontSize: 12,
  },
});
