import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText as Text, AppTextInput as TextInput } from '../components/AppText';
import { Ionicons } from '@expo/vector-icons';
import {
  DIRECT_PRESETS,
  MAX_DIRECT_CANDIDATES,
  extractFromImage,
  extractPlaces,
  isSupportedUrl,
  isWebPlatform,
  parseUrl,
  pickImageFile,
  searchPlacesDirect,
  softCurrentPosition,
  splitSharedText,
} from '../services/extractor';
import OverlayHeader from '../components/OverlayHeader';
import ProviderBadges from '../components/ProviderBadge';
import ExtractedTitleNote from '../components/ExtractedTitleNote';
import CategoryPicker from '../components/CategoryPicker';
// v2.33.4 — ✅ 가봤어요 토글 카드(꾹 눌러 등록 시트·상세 시트와 같은 결)
import VisitedToggleCard from '../components/VisitedToggleCard';
// v2.46 — 후보를 누르면 그 자리로 맞춘 작은 지도 + 상세 미리보기 (QA #222)
import PlacePreviewCard from '../components/PlacePreviewCard';
// v2.33.4 — 선택한 후보 → 핀 목록(가봤어요·한줄 메모·링크까지 한 곳에서)
import { buildResultPins } from '../utils/saveResult';
// v2.52 — 후보 카드의 탭 하나는 상태 하나만 움직입니다 (체크 = 선택 · 행 본문 = 지도 미리보기)
import { nextPreview, nextSelection } from '../utils/candidateTap';
// v2.34.0 — 검색 결과 카드의 `내 위치에서 450m` 표기 (거리 계산·표기는 위치 서비스 한 곳)
import { formatDistance } from '../services/location';
import { DEFAULT_CATEGORIES, getCategoryColor, mapLegacyCategory } from '../utils/categories';
// v2.34.0 — 내 위치 좌표 검사(0,0·범위 밖 제외)는 정렬 모듈 한 곳을 씁니다.
import { usableOrigin } from '../utils/placeRanking';
import { cardShadow, colors, radius, tabBar, typography } from '../theme';
// v2.42 — 앱이 화면 끝(홈 인디케이터)까지 그리므로 스크롤 끝 여백을 이만큼 더합니다.
import { useBottomLift } from '../utils/safeArea';

const EMOJI_BY_CATEGORY = {
  베이커리: '🥐',
  디저트: '🍰',
  카페: '☕️',
  맛집: '🍜',
  가볼곳: '🌳',
};

const TILE_BG = ['#FFF0EA', '#EDF6F2', '#F2F1FA', '#FFF7E6'];

// v2.9 — 마지막 단계는 Gemini 영상 분석(음성·화면 자막). 실제로 그 단계로 갈 때만 문구가 바뀝니다.
const LINK_STAGES = ['링크 확인', '캡션 분석', '좌표 매칭', 'AI 영상 분석'];
const SEARCH_STAGES = ['지도 조회', '중복 정리', '후보 정렬'];
// v2.13 — 📸 사진은 올린 뒤 'AI 사진 분석 중…' 이 곧바로 보입니다.
const PHOTO_STAGES = ['사진 확인', 'AI 사진 분석', '지도 좌표 매칭'];

export default function PasteScreen({
  pinCount,
  categories = DEFAULT_CATEGORIES,
  onAddCategory,
  onSaved,
  onSavedMany,
  onClose,
  onToast,
  // v2.34.0 — 지도 탭이 잡아 둔 현재 위치(허용된 경우). 가게명 찾기 정렬·거리 표시에 씁니다.
  myCoords = null,
  initialMode = 'link',
  // v2.18 — 헤더가 OverlayHeader 로 바뀌면서 상단 아이콘(🔍🔔☰) 묶음은 쓰지 않습니다.
  //          (다른 탭에서 그대로 쓸 수 있게 prop 은 받아 두되 그리지 않습니다)
  header = null,
  request = null,
}) {
  // v2.42 — 아래 안전 영역(홈 인디케이터)만큼 스크롤 끝 여백을 더합니다.
  const bottomLift = useBottomLift();
  // v2.41 — 📸 사진으로 찾기를 **네이티브(iOS·Android)에서도** 씁니다.
  //   웹은 파일 선택창, 네이티브는 `expo-image-picker` 로 사진 보관함을 열고
  //   둘 다 `extractFromImage` → `/api/gemini` 로 같은 파이프라인을 탑니다. (키는 서버에만)
  const canUsePhoto = true;
  /**
   * v2.14 — 저장 화면 상단을 3개 탭으로 나눕니다: `🔗 릴스 링크` · `📸 사진으로 찾기` · `🔍 가게명 찾기`.
   *   · v2.41 — 세 탭이 **웹·iOS·Android 모두** 보입니다(사진 탭이 네이티브에서도 동작).
   */
  const [mode, setMode] = useState(() => {
    const want = initialMode === 'search' ? 'search' : initialMode === 'photo' ? 'photo' : 'link';
    return want === 'photo' && !canUsePhoto ? 'link' : want;
  }); // 'link' | 'photo' | 'search'
  const [url, setUrl] = useState('');
  const [query, setQuery] = useState('');
  const [extracting, setExtracting] = useState(false);
  const [stage, setStage] = useState(0);
  const [candidates, setCandidates] = useState([]);
  // v2.0 — 후보마다 체크박스. 한 곳이든 여러 곳이든 '선택한 N곳'을 한 번에 저장합니다.
  const [selectedIds, setSelectedIds] = useState([]);
  // v2.46 — 지금 펼쳐 둔 후보의 위치 미리보기 (체크와 별개)
  // v2.52 — 이제 정말로 **별개**입니다: 체크박스는 선택만, 행 본문은 미리보기만 움직입니다.
  const [previewId, setPreviewId] = useState(null);
  // 새 검색 결과로 바뀌면 이전 후보의 미리보기는 닫습니다.
  useEffect(() => {
    setPreviewId(null);
  }, [candidates]);
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState('');
  // v2.2 — 저장하기 전에 분류를 직접 고르기 (고르지 않았다면 자동 분류 결과를 씁니다)
  const [pickedCategory, setPickedCategory] = useState('');
  const [categoryTouched, setCategoryTouched] = useState(false);
  // v2.10 — 📝 저장 전에 미리 적어 두는 한줄 메모 (선택)
  const [memo, setMemo] = useState('');
  // v2.20 — 🤖 AI 가 채운 초안인지 (사용자가 한 글자라도 고치면 false → 안내 문구가 바뀝니다)
  const [memoAutoFilled, setMemoAutoFilled] = useState(false);
  // v2.13 — 📸 사진을 읽고 있는 동안 (버튼 자체가 'AI 사진 분석 중…' 으로 바뀝니다)
  const [photoBusy, setPhotoBusy] = useState(false);
  /**
   * v2.33.4 — ✅ 가봤어요. 이미 다녀온 곳이면 저장과 함께 방문 완료로 남깁니다.
   *   · 기본 미체크 · 새 검색/추출 결과가 오거나 저장한 뒤·탭을 옮기면 다시 풀립니다.
   *   · 링크·사진·가게명 찾기 **세 탭 모두** 같은 값을 씁니다(결과 카드 아래 한 곳).
   */
  const [visited, setVisited] = useState(false);
  const scrollRef = useRef(null);
  /**
   * v2.44 — 가게를 못 찾았을 때의 안내. 예전에는 `이름 없는 릴스 장소`(성수 좌표)가
   *   **체크된 후보**로 저장됐습니다. 이제는 후보 대신 안내 + [가게명으로 찾기]만 보여 줍니다.
   */
  const [notFound, setNotFound] = useState(null);
  /** 결과 카드가 시작하는 위치 — 결과가 나오면 여기로 스크롤합니다(맨 아래로 튀지 않게) */
  const resultYRef = useRef(0);

  /**
   * v2.16 — 🔍 검색 팝업에서 [저장 탭에서 ‘가게명’ 찾기] 로 넘어올 때:
   * 상위(App)가 `request={{ id, mode:'search', query }}` 를 주고, **id 가 바뀔 때만** 적용합니다.
   * (탭을 전환해도 화면은 계속 마운트되어 있으므로 initialMode·initialQuery 로는 반영되지 않습니다.)
   */
  const requestRef = useRef(0);
  useEffect(() => {
    if (!request || !request.id || requestRef.current === request.id) return;
    requestRef.current = request.id;
    if (request.mode === 'photo' && !canUsePhoto) setMode('link');
    else setMode(request.mode === 'search' ? 'search' : 'link');
    const wantedQuery = String(request.query == null ? '' : request.query);
    // v2.51.0 — 인스타·유튜브·지도 앱에서 `공유 → 릴스핀`으로 들어온 링크:
    //   저장 화면을 링크 탭으로 열고 **그 링크를 채운 뒤 바로 추출**합니다.
    const wantedUrl = String(request.url == null ? '' : request.url);
    setUrl(wantedUrl);
    setQuery(wantedQuery);
    setMemo('');
    setMemoAutoFilled(false);
    setError('');
    setCandidates([]);
    setSelectedIds([]);
    setMeta(null);
    // v2.33.4 — 새 검색 요청이면 ✅ 가봤어요도 미체크로 시작합니다.
    setVisited(false);
    /**
     * v2.35.0 — 지도 통합 검색창의 [‘검색어’ 가게명으로 찾아 등록하기]:
     *   저장 탭을 열기만 하던 예전 팝업 흐름과 달리, **넘기자마자 그 검색어로 조회를 실행**합니다.
     *   (v2.34.0 의 정확도 → 가까운 순 정렬 · 거리 배지를 그대로 탑니다)
     */
    if (request.auto && request.mode === 'search' && wantedQuery.trim()) runSearch(wantedQuery);
    // v2.51.0 — 공유로 받은 링크도 같은 방식으로 **바로 추출**을 시작합니다.
    if (request.auto && request.mode === 'link' && wantedUrl.trim()) runExtract(wantedUrl);
  }, [request, canUsePhoto]);
  /**
   * v2.14 — 분석이 도는 동안 다른 탭으로 옮겨 갈 수 있습니다(탭은 잠그지 않습니다).
   *   그래서 `runSeq` 로 '지금 화면의 요청'만 결과를 반영하고, 늦게 도착한 이전 탭의 결과는 버립니다.
   */
  const runSeq = useRef(0);

  const isSearch = mode === 'search';
  const isPhoto = mode === 'photo';
  const stageLabels = photoBusy || isPhoto ? PHOTO_STAGES : isSearch ? SEARCH_STAGES : LINK_STAGES;
  // v2.18 — 첫 탭 이름을 `릴스·쇼츠로 찾기` 로 (상훈 님 요청)
  // 웹에서는 3탭(릴스·쇼츠·사진·가게명), 네이티브에서는 2탭(릴스·쇼츠·가게명)
  // 390px 한 줄에 긴 이름이 들어가도록 3탭일 때는 아이콘을 빼고 글자만 씁니다.
  const tabs = canUsePhoto
    ? [
        { key: 'link', label: '릴스·쇼츠로 찾기', icon: 'link-outline' },
        { key: 'photo', label: '사진으로 찾기', icon: 'image-outline' },
        { key: 'search', label: '가게명 찾기', icon: 'search' },
      ]
    : [
        { key: 'link', label: '릴스·쇼츠로 찾기', icon: 'link-outline' },
        { key: 'search', label: '가게명으로 찾기', icon: 'search' },
      ];

  // v2.18 — [클립보드에서 붙여넣기] 버튼을 없애면서 자동 클립보드 읽기도 함께 걷어냈습니다.
  //          (상훈 님 요청 · 아이폰 사파리의 붙여넣기 허용 팝업도 더 뜨지 않습니다)
  //          붙여넣기는 입력창을 길게 눌러 하는 iOS 기본 동작을 그대로 씁니다.

  /**
   * 모드를 바꾸면 이전 결과는 지웁니다. (링크 결과를 검색 결과처럼 저장하는 실수 방지)
   *   · 진행 중이던 분석은 `runSeq` 로 무효화해, 늦게 도착해도 새 탭에 결과·에러를 흘리지 않습니다.
   *   · 네이티브에서 사진 탭은 없으므로 눌러도 무시합니다.
   */
  const changeMode = (next) => {
    if (next === mode) return;
    if (next === 'photo' && !canUsePhoto) return;
    runSeq.current += 1;
    setMode(next);
    setError('');
    setCandidates([]);
    setSelectedIds([]);
    setMeta(null);
    setStage(0);
    setCategoryTouched(false);
    setPickedCategory('');
    setMemo('');
    setMemoAutoFilled(false);
    setExtracting(false);
    setPhotoBusy(false);
    setNotFound(null);
    // v2.33.4 — 탭을 옮기면 ✅ 가봤어요도 풀립니다(탭마다 새 결과이므로).
    setVisited(false);
  };

  const startProgress = () => {
    setStage(0);
    return setInterval(() => {
      setStage((s) => (s < 2 ? s + 1 : s));
    }, 380);
  };

  /**
   * v2.44 — 결과가 나오면 **결과 카드 맨 위**로 스크롤합니다.
   *   예전에는 `scrollToEnd` 로 화면이 맨 아래(14~15번 후보 + 저장 버튼)로 튀어
   *   1순위 후보가 위로 밀려 안 보였습니다.
   */
  const scrollToResults = () => {
    setTimeout(() => {
      const node = scrollRef.current;
      if (!node) return;
      if (typeof node.scrollTo === 'function') {
        node.scrollTo({ y: Math.max(0, resultYRef.current - 8), animated: true });
      }
    }, 120);
  };

  const runExtract = async (targetUrl) => {
    const value = (targetUrl != null ? targetUrl : url).trim();
    if (!value) {
      setError('릴스·쇼츠 링크를 먼저 붙여넣어 주세요.');
      return;
    }
    // "성수동 소금빵 맛집 베통 https://..." 처럼 문구와 링크가 붙어 있어도 링크만 골라 씁니다.
    const shared = splitSharedText(value);
    if (!shared.url) {
      setError('링크가 들어 있지 않아요. 공유 문구와 함께 링크를 붙여넣어 주세요.');
      return;
    }
    if (!isSupportedUrl(shared.url)) {
      setError('http:// 또는 https:// 로 시작하는 링크를 넣어 주세요.');
      return;
    }
    const seq = runSeq.current + 1;
    runSeq.current = seq;
    setError('');
    setExtracting(true);
    setCandidates([]);
    setSelectedIds([]);
    setCategoryTouched(false);
    setPickedCategory('');
    setNotFound(null);
    // v2.33.4 — 새 결과를 찾기 시작하면 ✅ 가봤어요는 미체크로 돌아갑니다.
    setVisited(false);

    const stageTimer = startProgress();

    try {
      const result = await extractPlaces(value, {
        // v2.18 — 샘플(원탭 테스트) 링크를 지우면서 프리셋 캡션 대입도 함께 걷어냈습니다.
        caption: '',
        // 1차(제목·설명글·지도)로 실매장을 못 찾았을 때 Gemini 분석으로 넘어가면 진행 문구를 바꿉니다.
        onStage: (s) => setStage(s),
      });
      // 최소 로딩 시간을 줘서 '분석 중' 단계가 눈에 보이게 합니다.
      await new Promise((resolve) => setTimeout(resolve, 520));
      clearInterval(stageTimer);
      if (seq !== runSeq.current) return; // 다른 탭으로 옮겼으면 이전 결과는 버립니다
      setExtracting(false);
      if (!result.ok) {
        setError(result.reason || '링크를 읽지 못했어요.');
        return;
      }
      const firstList = result.candidates || [];
      setCandidates(firstList);
      // v2.44 — 가게를 못 찾았으면 가짜 후보 대신 안내를 띄웁니다.
      setNotFound(
        firstList.length
          ? null
          : {
              message:
                result.notFoundMessage ||
                '이 링크에서는 가게를 찾지 못했어요. 가게 이름이나 동네로 다시 찾아 주세요.',
              suggested: String(result.suggestedQuery || '').trim(),
            }
      );
      // 여러 곳이면 매칭된 후보를 모두 선택해 두고(바로 저장), 한 곳이면 1순위만 선택합니다.
      setSelectedIds(
        result.mode === 'multi' ? firstList.map((c) => c.id) : firstList[0] ? [firstList[0].id] : []
      );
      setMeta({
        mode: 'link',
        multi: result.mode === 'multi',
        unmatched: result.unmatched || [],
        platform: result.platformLabel || '링크',
        platformKey: result.platform,
        usedAdapter: result.usedAdapter,
        query: result.query || '',
        sources: result.providersUsed || [],
        sourceTitle: result.sourceTitle || '',
        thumbnail: result.sourceThumbnail || '',
        titleStatus: result.titleStatus || 'none',
        titleNotice: result.titleNotice || '',
        suggestedQuery: result.suggestedQuery || '',
        // v2.9 — Gemini 가 영상 속 말·자막을 읽어 찾은 경우의 한 줄 근거
        aiNote: result.aiNote || '',
      });
      // v2.20 — AI·설명글에서 확인된 추천 메뉴·주차·아기/웨이팅 → 한줄 메모 초안을 미리 채웁니다.
      //         (확인된 값이 없으면 빈 문자열 → 메모는 그대로 비어 있습니다)
      const draft = String(result.memoDraft || '').trim().slice(0, 120);
      setMemo(draft);
      setMemoAutoFilled(Boolean(draft));
      scrollToResults();
    } catch (e) {
      clearInterval(stageTimer);
      if (seq !== runSeq.current) return;
      setExtracting(false);
      setError('추출 중 문제가 생겼어요. 다시 시도해 주세요.');
    }
  };

  /** '가게명으로 찾기' — 캡션 없이 검색어만으로 지도 3사를 바로 조회합니다. */
  const runSearch = async (targetQuery) => {
    const value = (targetQuery != null ? targetQuery : query).trim();
    if (!value) {
      setError('가게명이나 동네를 먼저 입력해 주세요. 예) 성수동 소금빵');
      return;
    }
    const seq = runSeq.current + 1;
    runSeq.current = seq;
    setError('');
    setExtracting(true);
    setCandidates([]);
    setSelectedIds([]);
    setCategoryTouched(false);
    setPickedCategory('');
    setNotFound(null);
    setVisited(false); // v2.33.4 — 새 검색이면 ✅ 가봤어요 미체크
    if (targetQuery != null) setQuery(targetQuery);

    const stageTimer = startProgress();
    try {
      // v2.34.0 — 정렬 기준이 되는 **내 위치**.
      //   ① 지도 탭이 이미 잡아 둔 위치(myCoords) → ② 이미 허용된 브라우저 위치(권한 팝업 없이)
      //   둘 다 없으면 예전처럼 정확도·출처 순서로만 보여 줍니다(거리 표시 없음).
      const near = usableOrigin(myCoords) || (await softCurrentPosition());
      const result = await searchPlacesDirect(value, { limit: MAX_DIRECT_CANDIDATES, near });
      await new Promise((resolve) => setTimeout(resolve, 420));
      clearInterval(stageTimer);
      if (seq !== runSeq.current) return;
      setExtracting(false);
      if (!result.ok) {
        setCandidates([]);
        setMeta(null);
        setError(result.message || '검색 결과를 찾지 못했어요.');
        return;
      }
      setCandidates(result.candidates || []);
      setSelectedIds(result.candidates && result.candidates[0] ? [result.candidates[0].id] : []);
      // 가게명 검색에는 설명글·사진이 없어 메모 초안도 없습니다. (이전 초안이 남지 않게 비웁니다)
      setMemo('');
      setMemoAutoFilled(false);
      setMeta({
        mode: 'search',
        multi: false,
        unmatched: [],
        platform: '직접 검색',
        platformKey: 'search',
        usedAdapter: result.usedAdapter,
        query: result.query,
        sources: result.providersUsed || [],
        // v2.34.0 — 내 위치 기준으로 정렬됐는지 (결과 줄의 `가까운 순` 안내)
        distanceRanked: result.distanceRanked === true,
        near: result.near || null,
      });
      scrollToResults();
    } catch (e) {
      clearInterval(stageTimer);
      if (seq !== runSeq.current) return;
      setExtracting(false);
      setError('검색 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요.');
    }
  };

  /**
   * v2.14 — 📸 사진으로 찾기 탭.
   *   · 버튼을 누른 **그 순간** 사진 보관함/파일 선택창을 엽니다. (iOS 는 사용자 동작에서만 허용)
   *   · 사진은 웹에서 1280px · JPEG 0.82 로 줄여 `/api/gemini` 로 보내고(Gemini 키는 서버에만),
   *     AI 가 읽은 상호를 기존 지도 파이프라인(카카오·네이버 · v2.12 주소 보강)으로 다시 찾습니다.
   *   · 결과는 링크로 찾은 것과 같은 카드·썸네일(올린 사진)·분류·한줄 메모·저장 버튼으로 이어집니다.
   */
  const runPhoto = async () => {
    if (extracting || photoBusy) return;
    const file = await pickImageFile();
    if (!file) return; // 사용자가 취소 — 화면은 그대로 둡니다
    if (file.error === 'permission-denied') {
      setError('사진 보관함 권한이 꺼져 있어요. 설정 › 릴스핀 › 사진 에서 허용으로 바꿔 주세요.');
      return;
    }
    const seq = runSeq.current + 1;
    runSeq.current = seq;
    if (mode !== 'photo') setMode('photo');
    setError('');
    setCandidates([]);
    setSelectedIds([]);
    setMeta(null);
    setCategoryTouched(false);
    setPickedCategory('');
    setMemo('');
    setVisited(false); // v2.33.4 — 새 사진이면 ✅ 가봤어요 미체크
    setStage(1); // 'AI 사진 분석'
    setPhotoBusy(true);
    try {
      const result = await extractFromImage(file, { onStage: (s) => setStage(s) });
      if (seq !== runSeq.current) return; // 다른 탭으로 옮겼으면 이전 결과는 버립니다
      if (!result.ok) {
        setError(result.message || '사진에서 가게를 찾지 못했어요. 다시 시도해 주세요.');
        return;
      }
      const list = result.candidates || [];
      setCandidates(list);
      // 여러 곳(목록형 캡처)이면 모두 선택, 한 곳이면 1순위만 — 링크 추출과 같은 규칙
      setSelectedIds(result.mode === 'multi' ? list.map((c) => c.id) : list[0] ? [list[0].id] : []);
      setMeta({
        mode: 'photo',
        multi: result.mode === 'multi',
        unmatched: result.unmatched || [],
        platform: '사진',
        platformKey: 'photo',
        usedAdapter: result.usedAdapter,
        query: result.query || '',
        sources: result.providersUsed || [],
        sourceTitle: '',
        // 올린 사진을 히어로 카드 배경으로 — 링크의 영상 썸네일과 같은 자리
        thumbnail: result.sourceThumbnail || '',
        titleStatus: 'photo',
        titleNotice: '',
        suggestedQuery: result.suggestedQuery || '',
        aiNote: result.aiNote || '',
      });
      // v2.20 — 사진에서 읽은 추천 메뉴·주차·아기/웨이팅으로 한줄 메모 초안을 채웁니다.
      const photoDraft = String(result.memoDraft || '').trim().slice(0, 120);
      setMemo(photoDraft);
      setMemoAutoFilled(Boolean(photoDraft));
      scrollToResults();
    } catch (e) {
      if (seq !== runSeq.current) return;
      setError('사진을 분석하는 중 문제가 생겼어요. 다시 시도해 주세요.');
    } finally {
      if (seq === runSeq.current) setPhotoBusy(false);
    }
  };

  const runPrimary = () => (isPhoto ? runPhoto() : isSearch ? runSearch() : runExtract());

  /**
   * 제목을 못 읽어온 링크에서 [가게명으로 찾기] 한 번으로 검색 모드로 넘어가고,
   * 추출해 둔 '동네 + 키워드'로 바로 조회합니다. (v1.2)
   */
  const switchToSearch = (suggested) => {
    const nextQuery = String(suggested || '').trim();
    setMode('search');
    setError('');
    setCandidates([]);
    setSelectedIds([]);
    setMeta(null);
    setStage(0);
    setVisited(false);
    setQuery(nextQuery);
    if (nextQuery.length >= 2) runSearch(nextQuery);
  };

  const selectedCandidates = candidates.filter((c) => selectedIds.indexOf(c.id) >= 0);
  const heroCandidate = selectedCandidates[0] || null;
  /**
   * v2.8 — 히어로 카드 배경 사진.
   *   1순위: 고른 후보 자체의 사진(coverImage·thumbnail)
   *   2순위: 링크에서 읽어 온 영상 썸네일(유튜브 hqdefault 등)
   *   없으면(가게명 직접 검색 등) **큰 배너를 그리지 않습니다**(v2.20.2 — 빈 이모지 타일 미노출).
   */
  const heroThumbnail = String(
    (heroCandidate && (heroCandidate.coverImage || heroCandidate.thumbnail)) ||
      (meta && meta.thumbnail) ||
      ''
  ).trim();
  const allSelected = candidates.length > 0 && selectedCandidates.length === candidates.length;

  /**
   * v2.2 — 저장할 분류의 기본값은 **자동 분류 결과**입니다.
   *   · 베이커리·디저트는 지도 칩과 같은 '맛집'으로 보여 줍니다 (예전 핀과 호환)
   *   · 사용자가 칩을 탭하면 그 분류로 저장됩니다. (선택이 바뀌어도 사용자가 고른 값은 유지)
   */
  const autoCategory = mapLegacyCategory(heroCandidate ? heroCandidate.category : '맛집') || '맛집';
  const saveCategory = categoryTouched && pickedCategory ? pickedCategory : autoCategory;

  const pickCategory = (name) => {
    setPickedCategory(name);
    setCategoryTouched(true);
  };

  /** 체크박스 — 저장할 곳을 고르는 일만 합니다. (지도 미리보기는 건드리지 않음) */
  const toggleSelected = (id) => {
    setSelectedIds((cur) => nextSelection(cur, id));
  };

  /**
   * v2.52 — 후보 카드의 **한 번의 탭이 두 상태를 함께 뒤집지 않게** 나눴습니다.
   *   · 체크박스 탭 → toggleSelected  (저장할 곳만 바뀌고, 지도는 그대로)
   *   · 행 본문 탭 → togglePreview   (그 가게 지도만 열고 닫히고, 저장 선택은 그대로)
   *   v2.46 의 pressCandidate 는 한 탭에 둘을 같이 뒤집었습니다. 그래서 두 상태가 한 번이라도
   *   어긋나면(전체 해제·새 결과로 미리보기만 닫힘 등) 그 뒤로는 체크할 때 지도가 닫히고
   *   체크를 풀 때 지도가 열리는 **역전이 그대로 굳었습니다** (상훈 님 2026-12-16 제보).
   *   이제 탭 하나는 상태 하나만 움직이므로 역전이 생길 수 없습니다. (utils/candidateTap.js)
   */
  const togglePreview = (id) => {
    setPreviewId((cur) => nextPreview(cur, id));
  };

  const toggleAll = () => {
    setSelectedIds(allSelected ? [] : candidates.map((c) => c.id));
  };

  const resetInputs = () => {
    setUrl('');
    setQuery('');
    setCandidates([]);
    setSelectedIds([]);
    setMeta(null);
    setCategoryTouched(false);
    setPickedCategory('');
    setMemo('');
    setMemoAutoFilled(false);
    // v2.33.4 — 저장한 뒤에는 ✅ 가봤어요를 다시 미체크로 (다음 저장에 끌려가지 않게)
    setVisited(false);
  };

  /** 선택한 후보를 핀으로 만들어 저장합니다. (1곳이든 N곳이든 같은 버튼) */
  const savePins = () => {
    if (!selectedCandidates.length) return;
    const searchMode = meta ? meta.mode === 'search' : isSearch;
    // v2.13 — 📸 사진으로 저장한 핀은 원본 링크가 없습니다. (상세 시트에 [원본 열기] 대신 '사진에서 저장')
    const photoMode = meta ? meta.mode === 'photo' : false;
    // 붙여넣은 게 '문구 + 링크' 덩어리여도 핀에는 링크만 저장합니다. (상세 시트의 [원본 열기]가 깨지지 않게)
    const sourceUrl = searchMode || photoMode ? '' : splitSharedText(url).url;
    const platform = photoMode
      ? 'photo'
      : searchMode
      ? 'search'
      : parseUrl(sourceUrl).platform || 'instagram';
    // v2.33.4 — ✅ 가봤어요를 체크했으면 **이번에 저장하는 모든 핀**이 방문 완료로 저장됩니다.
    // v2.49.0 — 📷 저장 화면 맨 위에 보이던 원본 썸네일(영상 그림·올린 사진)을 핀에 함께 저장합니다.
    //   (핀 상세·목록에서 같은 그림을 다시 보여 주기 위해 — 그림이 없으면 빈 문자열)
    const built = buildResultPins(selectedCandidates, {
      category: saveCategory,
      sourceUrl,
      platform,
      memo,
      visited,
      thumbnail: String((meta && meta.thumbnail) || ''),
    });
    if (!built.length) {
      setError('저장할 장소 정보가 비어 있어요. 후보를 다시 골라 주세요.');
      return;
    }
    if (typeof onSavedMany === 'function') onSavedMany(built);
    else if (typeof onSaved === 'function') built.forEach((pin) => onSaved(pin));
    resetInputs();
  };

  const sourceLabel = (meta && meta.sources ? meta.sources : [])
    .map((id) => ({ kakao: '카카오', naver: '네이버', google: '구글' }[id] || ''))
    .filter(Boolean)
    .join(' · ');

  return (
    /* v2.46 — 저장 화면의 스크롤 영역을 **플로팅 탭바 위에서 끝냅니다.**
       (바사팔 테스터 onelee · 갤럭시 A90 5G/Android 12 · 2.40.0)
       "저장 버튼 가운데를 하단 지도·＋·컬렉션 메뉴 바가 덮어서 가운데를 누르면 반응이 없고
        버튼 왼쪽을 눌러야 저장된다" — 스크롤 내용이 탭바 **아래로 지나가서**, 저장 버튼이
       탭바 높이(54px)에 들어오는 순간 가운데·오른쪽 탭은 탭바(＋/지도)가 받아 갔습니다.
       (탭바 알약은 화면 가운데 190px 라 저장 버튼 가운데를 정확히 덮습니다)
       내용 끝 여백만 늘리면 스크롤 위치에 따라 여전히 지나가므로, 스크롤 영역 자체를
       탭바 위(66px + 안전 영역)에서 잘라 어떤 스크롤 위치에서도 겹치지 않게 합니다. */
    <View style={[styles.root, { paddingBottom: tabBar.floatTop + bottomLift }]}>
      {/* 헤더 — v2.18: 저장 화면은 🔍 장소 검색(SearchOverlayModal)과 **같은 다크 차콜 헤더**를 씁니다.
          (OverlayHeader 한 컴포넌트 → 색·높이·✕ 버튼이 어긋날 수 없습니다. 풀페이지 모달 형태는 그대로.) */}
      <OverlayHeader
        icon="add"
        title="저장"
        onClose={onClose}
        closeLabel="닫기"
        testID="paste-header"
        closeTestID="paste-header-close"
      />

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          bottomLift ? { paddingBottom: 36 + tabBar.floatTop + bottomLift } : null,
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* 입력 방식 전환: 🔗 릴스 링크 ↔ 📸 사진으로 찾기 ↔ 🔍 가게명으로 찾기 */}
        <View style={styles.modeRow}>
          {tabs.map((m) => {
            const on = mode === m.key;
            return (
              <Pressable
                key={m.key}
                style={[styles.modeBtn, on && styles.modeBtnOn]}
                onPress={() => changeMode(m.key)}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                accessibilityLabel={m.label + ' 탭'}
                testID={'paste-tab-' + m.key}
              >
                {tabs.length > 2 ? null : <Ionicons name={m.icon} size={13} color={on ? colors.brandDark : colors.textSub} />}
                <Text
                  style={[styles.modeText, tabs.length > 2 && styles.modeTextTight, on && styles.modeTextOn]}
                  numberOfLines={1}
                >
                  {m.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* v2.1.1 — 자동 클립보드 감지 배너는 없앴습니다.
            아이폰 사파리에서 탭 진입만으로 붙여넣기 허용 팝업이 뜨지 않게 하기 위함입니다. */}

        {isPhoto ? (
          <>
            {/* 📸 사진 업로드 카드 — 점선 테두리 카드를 눌러도 바로 사진 고르기가 열립니다. */}
            <Pressable
              style={[styles.photoDrop, photoBusy && styles.photoDropBusy]}
              onPress={runPhoto}
              disabled={extracting || photoBusy}
              accessibilityRole="button"
              accessibilityLabel="인스타 캡처·스크린샷 올리기"
              testID="paste-photo-card"
            >
              <View style={styles.photoDropIcon}>
                {photoBusy ? (
                  <ActivityIndicator color={colors.brandDark} size="small" />
                ) : (
                  <Text style={styles.photoDropEmoji}>📸</Text>
                )}
              </View>
              <Text style={styles.photoDropTitle}>인스타 캡처·스크린샷 올리기</Text>
              <Text style={styles.photoDropDesc}>
                사진 속 가게 이름과 동네를 AI가 읽어 카카오·네이버 지도에서 찾아드려요.
              </Text>
              <View style={styles.photoDropHintRow}>
                <Ionicons name="images-outline" size={12} color={colors.textMuted} />
                <Text style={styles.photoDropHint}>JPG · PNG · 아이폰 스크린샷 그대로</Text>
              </View>
            </Pressable>

            <Pressable
              style={[styles.primaryBtn, (extracting || photoBusy) && styles.primaryBtnDisabled]}
              onPress={runPhoto}
              disabled={extracting || photoBusy}
              accessibilityRole="button"
              accessibilityLabel="사진·캡처 고르기"
              testID="paste-photo-button"
            >
              {photoBusy ? (
                <View style={styles.loadingRow}>
                  <ActivityIndicator color={colors.white} size="small" />
                  <Text style={styles.primaryBtnText}>{(PHOTO_STAGES[stage] || 'AI 사진 분석') + ' 중…'}</Text>
                </View>
              ) : (
                <View style={styles.loadingRow}>
                  <Ionicons name="camera" size={16} color={colors.white} />
                  <Text style={styles.primaryBtnText}>사진·캡처 고르기</Text>
                </View>
              )}
            </Pressable>
          </>
        ) : isSearch ? (
          <>
            <Text style={styles.label}>가게명 · 동네</Text>
            <View style={styles.inputWrap}>
              <TextInput
                value={query}
                onChangeText={(t) => {
                  setQuery(t);
                  setError('');
                }}
                placeholder="예) 성수동 소금빵, 연남동 딸기케이크"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
                autoCorrect={false}
                returnKeyType="search"
                onSubmitEditing={() => runSearch()}
                accessibilityLabel="가게명 검색 입력"
              />
              {query ? (
                <Pressable
                  style={styles.inputIconBtn}
                  onPress={() => {
                    setQuery('');
                    setError('');
                  }}
                  hitSlop={8}
                  accessibilityLabel="검색어 지우기"
                >
                  <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                </Pressable>
              ) : null}
            </View>
            <Text style={styles.helper}>
              카카오·네이버 지도에서 바로 찾아 좌표까지 채워요. 캡션을 못 긁어온 릴스도 이렇게 저장하세요.
            </Text>
          </>
        ) : (
          <>
            <Text style={styles.label}>릴스 · 쇼츠 링크</Text>
            <View style={styles.inputWrap}>
              <TextInput
                value={url}
                onChangeText={(t) => {
                  setUrl(t);
                  setError('');
                }}
                placeholder="https://www.instagram.com/reel/..."
                placeholderTextColor={colors.textMuted}
                style={styles.input}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                returnKeyType="done"
                onSubmitEditing={() => runExtract()}
                accessibilityLabel="릴스 링크 입력"
              />
              {/* v2.21 — 입력값이 있으면 맨 우측 ✕ 로 한 번에 지웁니다. (상훈 님 요청) */}
              {url ? (
                <Pressable
                  style={styles.inputIconBtn}
                  onPress={() => {
                    setUrl('');
                    setError('');
                    setStage(0);
                  }}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="링크 지우기"
                  testID="url-clear"
                >
                  <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                </Pressable>
              ) : null}
            </View>
            {/* v2.18 — `클립보드에서 붙여넣기` 버튼과 입력창 안의 클립보드 아이콘을 없앴습니다
                (상훈 님 요청). 붙여넣기는 아이폰 키보드의 길게 눌러 붙여넣기로 합니다. */}
            <Text style={styles.helper}>
              공유할 때 복사된 문구를 통째로 붙여넣어도 돼요. (예: “성수동 소금빵 맛집 베통
              https://...”) 유튜브는 제목을, 네이버 블로그는 페이지 제목을 읽어 가게를 찾아요.
            </Text>
          </>
        )}

        {/* 📸 사진으로 찾기 — 사진 탭이 이미 메인 CTA 를 갖고 있으므로 링크·검색 탭에서만 공통 버튼을 그립니다. */}
        {!isPhoto && (
          <Pressable
            style={[styles.primaryBtn, (extracting || photoBusy) && styles.primaryBtnDisabled]}
            onPress={runPrimary}
            disabled={extracting || photoBusy}
            accessibilityRole="button"
          >
            {extracting ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator color={colors.white} size="small" />
                <Text style={styles.primaryBtnText}>{stageLabels[stage]} 중…</Text>
              </View>
            ) : (
              <View style={styles.loadingRow}>
                <Ionicons name={isSearch ? 'search' : 'sparkles'} size={16} color={colors.white} />
                <Text style={styles.primaryBtnText}>{isSearch ? '가게 찾기' : '장소 추출하기'}</Text>
              </View>
            )}
          </Pressable>
        )}

        {!!error && (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle-outline" size={15} color={colors.brandDark} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {/* v2.18 — `원탭 테스트`(샘플 링크) 영역은 지웠습니다.
            가게명 탭의 `이렇게 찾아보세요` 추천 검색어만 남깁니다. */}
        {isSearch && (
          <>
            <View style={styles.presetHead}>
              <Text style={styles.sectionTitle}>이렇게 찾아보세요</Text>
              <Text style={styles.sectionHint}>한 번 눌러 바로 검색</Text>
            </View>
            <View style={styles.presetRow}>
              {DIRECT_PRESETS.map((q) => (
                <Pressable key={q} style={styles.presetChip} onPress={() => runSearch(q)}>
                  <Text style={styles.presetText} numberOfLines={1}>
                    {q}
                  </Text>
                </Pressable>
              ))}
            </View>
          </>
        )}

        {/* v2.44 — 가게를 못 찾았을 때: 가짜 후보 대신 안내 + [가게명으로 찾기] */}
        {!!notFound && !extracting && !photoBusy && candidates.length === 0 && (
          <View style={styles.notFoundCard} testID="paste-not-found">
            <View style={styles.notFoundHead}>
              <Ionicons name="search-outline" size={16} color={colors.brandDark} />
              <Text style={styles.notFoundTitle}>가게를 찾지 못했어요</Text>
            </View>
            <Text style={styles.notFoundText}>{notFound.message}</Text>
            <Pressable
              style={styles.notFoundBtn}
              onPress={() => switchToSearch(notFound.suggested)}
              accessibilityRole="button"
              testID="paste-not-found-search"
            >
              <Ionicons name="search" size={15} color={colors.white} />
              <Text style={styles.notFoundBtnText}>
                {notFound.suggested ? '‘' + notFound.suggested + '’ 가게명으로 찾기' : '가게명으로 찾기'}
              </Text>
            </Pressable>
            <Text style={styles.notFoundHint}>
              인스타·틱톡은 제목을 못 읽어오는 경우가 많아요. 가게 이름이나 동네만 알면 바로 꽂을 수 있어요.
            </Text>
          </View>
        )}

        {/* 안내 카드 */}
        {candidates.length === 0 && !extracting && !photoBusy && !notFound && (
          <View style={styles.guideCard}>
            <Text style={styles.guideTitle}>
              {isPhoto ? '사진 한 장이면 충분해요' : isSearch ? '이름만 알 때는 이렇게' : '저장은 3초면 끝나요'}
            </Text>
            {(isPhoto
              ? [
                  ['인스타 캡처·스크린샷', '위치 태그나 가게 이름이 보이게'],
                  ['[사진·캡처 고르기]', 'AI 가 사진 속 상호·동네를 읽어요'],
                  ['후보 확인 후 [지도에 핀 꽂기]', '여러 곳이면 한 번에 저장'],
                ]
              : isSearch
              ? [
                  ['가게명이나 동네를 입력', '예) 성수동 소금빵'],
                  ['지도에서 찾은 후보 확인', '출처 배지로 카카오·네이버 확인'],
                  ['[지도에 핀 꽂기]', '매장 정보 링크까지 함께 저장'],
                ]
              : [
                  ['릴스 공유 버튼 → 링크 복사', '인스타·유튜브 어디서든'],
                  ['위 칸에 붙여넣고 [장소 추출하기]', '캡션에서 가게·메뉴를 뽑아요'],
                  ['후보 확인 후 [지도에 핀 꽂기]', '그 동네 가면 알려드려요'],
                ]
            ).map((step, i) => (
              <View key={step[0]} style={styles.guideRow}>
                <View style={styles.guideNum}>
                  <Text style={styles.guideNumText}>{i + 1}</Text>
                </View>
                <View style={styles.guideTextWrap}>
                  <Text style={styles.guideText}>{step[0]}</Text>
                  <Text style={styles.guideSub}>{step[1]}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {candidates.length > 0 && (
          <View
            style={styles.resultWrap}
            onLayout={(e) => {
              resultYRef.current = e.nativeEvent.layout.y;
            }}
          >
            <View style={styles.resultHead}>
              <Text style={styles.sectionTitle}>
                {meta && meta.multi
                  ? (meta.mode === 'photo' ? '사진에서 찾은 가게 ' : '설명글에서 찾은 가게 ') + candidates.length + '곳'
                  : (meta && meta.mode === 'search' ? '찾은 가게 ' : '추출된 장소 ') + candidates.length + '곳'}
              </Text>
              <View style={styles.platformChip}>
                <Text style={styles.platformChipText}>{meta ? meta.platform : '링크'}</Text>
              </View>
            </View>

            {!!sourceLabel && (
              <View style={styles.sourceLine}>
                <Ionicons name="layers-outline" size={12} color={colors.textSub} />
                <Text style={styles.sourceLineText} numberOfLines={1}>
                  {sourceLabel} 지도에서 실시간 확인
                  {meta && meta.query ? ' · “' + meta.query + '”' : ''}
                  {meta && meta.distanceRanked ? ' · 내 위치에서 가까운 순' : ''}
                </Text>
              </View>
            )}

            {/* v2.9 — Gemini 가 영상 속 말·자막을 읽어 찾은 경우의 한 줄 근거 */}
            {meta && meta.aiNote ? (
              <View style={styles.aiLine}>
                <Ionicons name="sparkles" size={12} color={colors.brandDark} />
                <Text style={styles.aiLineText} numberOfLines={2}>
                  {meta.aiNote}
                </Text>
              </View>
            ) : null}

            {/* 읽어온 제목 · 인스타처럼 못 읽은 경우의 원탭 안내 (v1.2) */}
            <ExtractedTitleNote
              title={meta && meta.mode === 'link' ? meta.sourceTitle : ''}
              notice={meta && meta.mode === 'link' ? meta.titleNotice : ''}
              onSearchByName={() => switchToSearch(meta && meta.suggestedQuery)}
            />

            {/*
              v2.20.2 — 상훈 님 요청: "저 국수그림 나오는 큰 영역 … 없다면 그냥 미노출하는건 어떨까"
              실제 사진(유튜브 영상 썸네일 · 사진으로 찾기에서 올린 사진)이 **있을 때만** 큰 배너를 그립니다.
              가게명 직접 검색처럼 사진이 없는 결과에서는 베이지 타일 + 큰 분류 이모지(🍜)만 남던
              빈 배너 자리를 아예 렌더링하지 않아, 결과 목록이 화면 위쪽부터 바로 시작합니다.
            */}
            {!!heroThumbnail && (
              <View style={styles.heroCard}>
                <Image
                  source={{ uri: heroThumbnail }}
                  style={styles.heroImage}
                  resizeMode="cover"
                  accessibilityIgnoresInvertColors
                />
                <View style={styles.heroScrim} pointerEvents="none" />
                <View style={[styles.heroOverlay, styles.heroOverlayOnPhoto]}>
                  <Text style={styles.heroName} numberOfLines={1}>
                    {heroCandidate ? heroCandidate.name : '저장할 곳을 골라 주세요'}
                  </Text>
                  {heroCandidate ? <ProviderBadges item={heroCandidate} size="sm" style={styles.heroBadges} /> : null}
                </View>
              </View>
            )}

            {/* v2.0 — 전체 선택 토글 + 선택 개수 */}
            <View style={styles.selectRow}>
              <Pressable
                style={styles.selectAllBtn}
                onPress={toggleAll}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: allSelected }}
                accessibilityLabel={allSelected ? '전체 해제' : '전체 선택'}
              >
                <View style={[styles.checkbox, allSelected && styles.checkboxOn]}>
                  {allSelected ? <Ionicons name="checkmark" size={12} color={colors.white} /> : null}
                </View>
                <Text style={styles.selectAllText}>{allSelected ? '전체 해제' : '전체 선택'}</Text>
              </Pressable>
              <Text style={styles.selectCount}>선택 {selectedCandidates.length}곳</Text>
            </View>

            {candidates.map((c, i) => {
              const on = selectedIds.indexOf(c.id) >= 0;
              const previewOn = previewId === c.id;
              return (
                <React.Fragment key={c.id}>
                <View style={[styles.candCard, on && styles.candCardOn]} testID={'paste-cand-' + c.id}>
                  {/* v2.52 — 체크박스는 저장 선택만: 지도 미리보기를 열거나 닫지 않습니다 */}
                  <Pressable
                    style={styles.candCheckHit}
                    onPress={() => toggleSelected(c.id)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={c.name + (on ? ' 선택 해제' : ' 선택')}
                    testID={'paste-cand-check-' + c.id}
                  >
                    <View style={[styles.checkbox, on && styles.checkboxOn]} pointerEvents="none">
                      {on ? <Ionicons name="checkmark" size={12} color={colors.white} /> : null}
                    </View>
                  </Pressable>
                  {/* v2.52 — 행 본문은 그 가게의 위치 미리보기만: 저장 선택은 그대로 둡니다 */}
                  <Pressable
                    style={styles.candBody}
                    onPress={() => togglePreview(c.id)}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: previewOn }}
                    accessibilityLabel={c.name + ' 위치 미리보기'}
                    accessibilityHint="누르면 이 가게의 지도 위치를 보여 줍니다. 저장할 곳은 왼쪽 체크박스로 고르세요"
                    testID={'paste-cand-body-' + c.id}
                  >
                    <View style={[styles.candTile, { backgroundColor: TILE_BG[i % TILE_BG.length] }]}>
                      <Text style={styles.candEmoji}>{EMOJI_BY_CATEGORY[c.category] || '📍'}</Text>
                    </View>
                    <View style={styles.candTextWrap}>
                      <Text style={styles.candName} numberOfLines={1}>
                        {i + 1}. {c.name}
                      </Text>
                      <View style={styles.candMetaRow}>
                        <ProviderBadges item={c} size="sm" />
                        {/* v2.4 — 이 후보의 분류 색 (지도 핀·분류 칩과 같은 색) */}
                        <View
                          style={[styles.candCatDot, { backgroundColor: getCategoryColor(c.category, categories) }]}
                        />
                        {/* v2.34.0 — 내 위치에서 가까운 순서가 한눈에 보이게 거리 배지
                            (좌표·위치를 모를 때는 그리지 않고 주소만 남깁니다) */}
                        {Number.isFinite(Number(c.distanceM)) ? (
                          <View style={styles.candDist} testID={'paste-cand-distance-' + c.id}>
                            <Ionicons name="navigate" size={10} color={colors.brandDark} />
                            <Text style={styles.candDistText}>{formatDistance(c.distanceM)}</Text>
                          </View>
                        ) : null}
                        <Text style={styles.candAddr} numberOfLines={1}>
                          {c.address} · {mapLegacyCategory(c.category)}
                        </Text>
                      </View>
                    </View>
                  </Pressable>
                </View>
                {/* v2.46 — 누른 후보의 위치 미리보기 (다른 후보를 누르면 그 자리로 지도가 다시 맞춰집니다) */}
                {previewOn ? (
                  <PlacePreviewCard place={c} onClose={() => setPreviewId(null)} />
                ) : null}
                </React.Fragment>
              );
            })}

            {meta && meta.unmatched && meta.unmatched.length > 0 ? (
              <Text style={styles.unmatchedNote}>
                못 찾은 항목: {meta.unmatched.map((u) => u.label || u.name).join(' · ')}
              </Text>
            ) : null}

            {meta && String(meta.usedAdapter || '').indexOf('offline') === 0 && (
              <Text style={styles.adapterNote}>
                지도에서 확인하지 못해 설명글만으로 찾은 후보예요 · 저장 전에 주소를 한 번 확인해 주세요.
              </Text>
            )}

            {/* v2.33.4 — ✅ 가봤어요. 이미 다녀온 곳이면 저장과 함께 방문 완료로 표시됩니다.
                (링크·사진·가게명 찾기 결과 모두 이 카드 하나를 씁니다 · 저장하면 다시 풀립니다) */}
            <VisitedToggleCard
              visited={visited}
              onToggle={() => setVisited((prev) => prev !== true)}
              testID="paste-visited-toggle"
              boxTestID="paste-visited-box"
              labelTestID="paste-visited-label"
            />

            {/* v2.2 — 저장 전에 분류를 직접 고르거나, 새 분류를 그 자리에서 만듭니다 */}
            <View style={[styles.categoryCard, styles.categoryCardAfterVisit]}>
              <CategoryPicker
                value={saveCategory}
                onChange={pickCategory}
                categories={categories}
                onAddCategory={onAddCategory}
                label={'저장할 분류'}
                hint={
                  categoryTouched
                    ? '고른 분류로 저장해요'
                    : '자동 분류: ' + autoCategory + ' · 다른 칩을 누르면 바뀝니다'
                }
              />
            </View>

            {/* v2.10 — 📝 저장 전에 한줄 메모를 미리 적어 둡니다 (입력하지 않아도 저장됩니다)
                v2.20 — AI 가 읽은 추천 메뉴·주차·아기/웨이팅으로 **자동으로 채워** 둡니다.
                        그대로 [저장]만 눌러도 되고, 한 글자 고쳐도 됩니다. */}
            {memoAutoFilled && !!memo.trim() && (
              <View style={styles.memoAutoLine} testID="paste-memo-auto-line">
                <Ionicons name="sparkles" size={12} color={colors.brandDark} />
                <Text style={styles.memoAutoText} numberOfLines={2}>
                  AI가 한줄 메모 초안을 채웠어요 · 그대로 저장해도 되고, 고쳐도 돼요
                </Text>
              </View>
            )}
            <View style={styles.memoCard}>
              <View style={styles.memoHead}>
                <Ionicons
                  name={memoAutoFilled ? 'sparkles-outline' : 'create-outline'}
                  size={13}
                  color={colors.brandDark}
                />
                <Text style={styles.memoLabel}>한줄 메모</Text>
                <Text style={styles.memoHint}>
                  {memo.trim() ? memo.trim().length + '/120' : '선택 입력'}
                </Text>
              </View>
              <TextInput
                style={styles.memoInput}
                value={memo}
                onChangeText={(text) => {
                  setMemo(text);
                  // 사용자가 직접 고친 뒤에는 'AI 초안' 안내를 끕니다.
                  if (memoAutoFilled) setMemoAutoFilled(false);
                }}
                placeholder="추천 메뉴, 아기의자, 웨이팅 팁 등을 적어두세요"
                placeholderTextColor={colors.textMuted}
                maxLength={120}
                returnKeyType="done"
                accessibilityLabel="한줄 메모 (선택)"
                testID="paste-memo-input"
              />
            </View>

            <Pressable
              style={[styles.primaryBtn, styles.saveBtn, !selectedCandidates.length && styles.saveBtnOff]}
              onPress={savePins}
              disabled={!selectedCandidates.length}
              accessibilityRole="button"
              testID="paste-save-button"
            >
              <Ionicons name="location" size={16} color={colors.white} />
              <Text style={styles.primaryBtnText}>
                {selectedCandidates.length > 1
                  ? '선택한 ' + selectedCandidates.length + '곳 한 번에 저장'
                  : '선택한 ' + selectedCandidates.length + '곳 저장'}
              </Text>
            </Pressable>

            <Pressable style={styles.againBtn} onPress={runPrimary}>
              <Text style={styles.againText}>
                {isPhoto ? '다른 사진으로 찾기' : isSearch ? '다시 찾기' : '다시 추출하기'}
              </Text>
            </Pressable>
          </View>
        )}

        <View style={styles.footer}>
          <Text style={styles.footerText}>{'저장된 장소 ' + pinCount + '곳'}</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 20,
    // 다크 헤더 바로 아래에서 첫 항목이 붙어 보이지 않게 살짝 띄웁니다.
    paddingTop: 12,
    // v2.18 — 플로팅 탭바(70px) 아래로 마지막 안내·저장 버튼이 가리지 않게 여유를 둡니다.
    paddingBottom: 36 + tabBar.floatTop,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: colors.lineSoft,
    borderRadius: radius.md,
    padding: 4,
    marginBottom: 16,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 36,
    borderRadius: radius.sm,
  },
  modeBtnOn: {
    backgroundColor: colors.white,
    ...cardShadow,
  },
  modeText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.textSub,
  },
  modeTextOn: {
    color: colors.brandDark,
    fontWeight: '800',
  },
  // v2.14 — 3탭(릴스·사진·가게명)을 390px 한 줄에 넣기 위한 조금 작은 라벨
  modeTextTight: {
    fontSize: 11.5,
    letterSpacing: -0.2,
  },
  // v2.14 — 📸 사진으로 찾기 탭: 점선 업로드 카드 (카드를 눌러도 사진 고르기가 열립니다)
  photoDrop: {
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.brandSoft2,
    borderStyle: 'dashed',
    paddingHorizontal: 18,
    paddingVertical: 22,
    gap: 6,
  },
  photoDropBusy: {
    borderColor: colors.brand,
    backgroundColor: colors.brandSoft,
  },
  photoDropIcon: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  photoDropEmoji: {
    fontSize: 26,
  },
  photoDropTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: colors.text,
    textAlign: 'center',
  },
  photoDropDesc: {
    fontSize: 11.5,
    lineHeight: 17,
    color: colors.textSub,
    textAlign: 'center',
  },
  photoDropHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  photoDropHint: {
    fontSize: 10.5,
    fontWeight: '700',
    color: colors.textMuted,
  },
  label: {
    ...typography.sub,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 7,
  },
  helper: {
    fontSize: 11,
    lineHeight: 16,
    color: colors.textMuted,
    marginTop: 7,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingLeft: 14,
    paddingRight: 6,
    height: 52,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    paddingVertical: 0,
  },
  inputIconBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtn: {
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    shadowColor: colors.brandDark,
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  primaryBtnDisabled: {
    opacity: 0.85,
  },
  primaryBtnText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '800',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.brandSoft,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginTop: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: colors.brandDark,
  },
  presetHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginTop: 22,
    marginBottom: 9,
  },
  sectionTitle: {
    ...typography.h3,
    fontSize: 14,
  },
  sectionHint: {
    fontSize: 11,
    color: colors.textMuted,
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetChip: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  presetText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSub,
  },
  resultWrap: {
    marginTop: 24,
    backgroundColor: '#F0EFF4',
    borderRadius: radius.xl,
    padding: 14,
  },
  notFoundCard: {
    marginTop: 20,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: colors.line,
  },
  notFoundHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  notFoundTitle: {
    ...typography.h3,
    fontSize: 14,
  },
  notFoundText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.textSub,
    lineHeight: 18,
  },
  notFoundBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.brand,
  },
  notFoundBtnText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '800',
  },
  notFoundHint: {
    fontSize: 11,
    color: colors.textMuted,
    lineHeight: 16,
  },
  guideCard: {
    marginTop: 24,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: colors.line,
  },
  guideTitle: {
    ...typography.h3,
    fontSize: 14,
  },
  guideRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  guideNum: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideNumText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.brandDark,
  },
  guideTextWrap: { flex: 1 },
  guideText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  guideSub: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 1,
  },
  resultHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  platformChip: {
    backgroundColor: colors.card,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  platformChipText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.textSub,
  },
  sourceLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 10,
  },
  sourceLineText: {
    flex: 1,
    fontSize: 10.5,
    fontWeight: '700',
    color: colors.textSub,
  },
  aiLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.brandSoft,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    marginBottom: 10,
  },
  aiLineText: {
    flex: 1,
    fontSize: 10.5,
    fontWeight: '800',
    color: colors.brandDark,
  },
  heroCard: {
    height: 132,
    borderRadius: radius.lg,
    backgroundColor: '#E9E4DE',
    overflow: 'hidden',
    marginBottom: 12,
  },
  heroImage: {
    ...StyleSheet.absoluteFillObject,
  },
  /** 사진 아래쪽을 살짝 어둡게 — 흰 라벨 칩이 어떤 사진 위에서도 도드라지게 */
  heroScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 62,
    backgroundColor: 'rgba(20, 16, 12, 0.28)',
  },
  heroOverlay: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    backgroundColor: colors.white,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    maxWidth: '78%',
  },
  heroOverlayOnPhoto: {
    ...cardShadow,
  },
  heroName: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.text,
  },
  heroBadges: {
    marginTop: 5,
  },
  candCatDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  candCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: 'transparent',
    padding: 10,
    marginBottom: 8,
  },
  // v2.52 — 체크박스 전용 터치 영역 (저장 선택만) · 엄지로도 누르기 쉽게 34×44
  candCheckHit: {
    minWidth: 34,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // v2.52 — 행 본문(그 가게 지도 미리보기 전용) 터치 영역
  candBody: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
  },
  selectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  selectAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 4,
    paddingRight: 8,
  },
  selectAllText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: colors.textSub,
  },
  selectCount: {
    fontSize: 11.5,
    fontWeight: '800',
    color: colors.brandDark,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: '#D8D8E0',
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: {
    borderColor: colors.brand,
    backgroundColor: colors.brand,
  },
  unmatchedNote: {
    fontSize: 11,
    lineHeight: 16,
    color: colors.textSub,
    marginTop: 2,
    marginBottom: 4,
  },
  saveBtnOff: {
    opacity: 0.5,
  },
  candCardOn: {
    borderColor: colors.brand,
    backgroundColor: colors.white,
    ...cardShadow,
  },
  candTile: {
    width: 46,
    height: 46,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  candEmoji: {
    fontSize: 24,
  },
  candTextWrap: { flex: 1 },
  candName: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
  },
  candMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 4,
  },
  candAddr: {
    flex: 1,
    fontSize: 11,
    color: colors.textSub,
  },
  // v2.34.0 — 후보 카드의 거리 배지(`450m` · `1.3km`) — 주소 줄을 밀지 않게 작게
  candDist: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 999,
    backgroundColor: 'rgba(13,148,136,0.10)',
  },
  candDistText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.brandDark,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: '#D8D8E0',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  radioOn: {
    borderColor: colors.brand,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.brand,
  },
  adapterNote: {
    fontSize: 11,
    color: colors.textSub,
    lineHeight: 16,
    marginTop: 2,
    marginBottom: 4,
  },
  categoryCard: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 11,
    paddingVertical: 10,
    marginTop: 4,
    marginBottom: 4,
  },
  // v2.33.4 — ✅ 가봤어요 카드가 아래 여백 14px 를 이미 갖고 있으므로, 바로 아래 `저장할 분류`
  //            카드의 위 여백(4px)은 0 으로 두어 카드 ↔ 분류 사이가 **정확히 14px** 이 되게 합니다.
  categoryCardAfterVisit: {
    marginTop: 0,
  },
  saveBtn: {
    flexDirection: 'row',
    gap: 7,
  },
  // v2.10 — 📝 저장 전 한줄 메모 (선택)
  // v2.20 — AI 초안 안내 줄 (한줄 메모 카드 바로 위)
  memoAutoLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFF3EE',
    borderRadius: radius.sm,
    paddingHorizontal: 9,
    paddingVertical: 6,
    marginTop: 4,
  },
  memoAutoText: {
    flex: 1,
    fontSize: 11,
    color: colors.brandDark,
    fontWeight: '600',
  },
  memoCard: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 11,
    paddingTop: 9,
    paddingBottom: 10,
    marginTop: 4,
    marginBottom: 6,
  },
  memoHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  memoLabel: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '800',
    color: colors.brandDark,
  },
  memoHint: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textMuted,
  },
  memoInput: {
    marginTop: 6,
    height: 38,
    borderRadius: radius.sm,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 10,
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.text,
  },
  againBtn: {
    alignSelf: 'center',
    paddingVertical: 10,
    marginTop: 2,
  },
  againText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSub,
  },
  footer: {
    marginTop: 22,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '600',
  },
});
