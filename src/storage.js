import AsyncStorage from '@react-native-async-storage/async-storage';
import { stripSamplePins } from './utils/pins';
import { normalizeCollections } from './utils/collections';
// v2.50.0 — 🤝 공동 컬렉션(보드) · 🗳️ 투표 · 내 닉네임 · 이 기기의 투표자 id
import { normalizeBoards } from './utils/boards';
import { normalizeCategoryColors } from './utils/categories';

const PINS_KEY = 'reelpin.pins.v1';
const RADIUS_KEY = 'reelpin.radius.v1';
const PRO_KEY = 'reelpin.pro.v1';
// v2.2 — 사용자가 만든 커스텀 분류 이름 목록 (기본 3개는 여기에 저장하지 않습니다)
const CATEGORIES_KEY = 'reelpin.categories.v1';
// v2.36.2 — 커스텀 분류별로 사용자가 고른 색 {'아이랑': '#8B5CF6'}
const CATEGORY_COLORS_KEY = 'reelpin.categoryColors.v1';
// v2.19 — 테마·코스별 핀 묶음 '컬렉션' (웹은 localStorage, 앱은 AsyncStorage — 같은 코드)
const COLLECTIONS_KEY = 'reelpin.collections.v1';
// v2.44 — 이 기기의 핀이 **어느 계정 것인지**. 로그아웃 뒤 다른 계정으로 들어올 때
//   이전 계정의 핀이 새 계정으로 넘어가지 않게 하는 기준값입니다.
const OWNER_KEY = 'reelpin.owner.v1';
// v2.50.0 — 공유받았거나 내가 만든 공동 보드 목록 (웹 localStorage · 앱 AsyncStorage)
const BOARDS_KEY = 'reelpin.boards.v1';
// v2.50.0 — 투표할 때 보여 줄 내 닉네임 (한 번 적으면 기억)
const BOARD_NICK_KEY = 'reelpin.boardNick.v1';
// v2.50.0 — 이 기기의 투표자 id — 로그인 없이도 사람을 구분하는 임의 UUID
const BOARD_VOTER_KEY = 'reelpin.boardVoterId.v1';

/**
 * 저장된 핀 목록을 읽습니다.
 *
 * v2.45 — **처음 실행이면 빈 목록([])** 입니다. (샘플 핀을 더 이상 만들지 않습니다)
 *   · 예전 버전이 저장해 둔 예시 핀(`seed-…`)은 읽을 때 걸러 냅니다.
 */
export async function loadPins() {
  try {
    const raw = await AsyncStorage.getItem(PINS_KEY);
    if (raw == null) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? stripSamplePins(parsed) : [];
  } catch (e) {
    return [];
  }
}

export async function savePins(pins) {
  try {
    await AsyncStorage.setItem(PINS_KEY, JSON.stringify(pins));
  } catch (e) {
    // 저장 실패는 조용히 무시하고 메모리 상태를 유지합니다.
  }
}

export async function resetPins() {
  await savePins([]);
  return [];
}

/** 기기에 저장된 핀을 모두 지웁니다 (로그아웃·탈퇴·계정 전환). */
export async function clearPins() {
  await savePins([]);
}

/** 이 기기의 핀이 어느 계정 것인지 읽습니다 (없으면 '') */
export async function loadDataOwner() {
  try {
    return String((await AsyncStorage.getItem(OWNER_KEY)) || '');
  } catch (e) {
    return '';
  }
}

export async function saveDataOwner(userId) {
  try {
    await AsyncStorage.setItem(OWNER_KEY, String(userId || ''));
  } catch (e) {
    // 저장 실패는 조용히 무시합니다 — 다음 로그인에서 한 번 더 맞춰 봅니다.
  }
}

/** 지오펜스 알림 반경(300 / 500 / 1000 m) */
export async function loadRadius() {
  try {
    const raw = await AsyncStorage.getItem(RADIUS_KEY);
    const value = Number(raw);
    return [300, 500, 1000].includes(value) ? value : 300;
  } catch (e) {
    return 300;
  }
}

export async function saveRadius(radius) {
  try {
    await AsyncStorage.setItem(RADIUS_KEY, String(radius));
  } catch (e) {}
}

export async function loadPro() {
  try {
    return (await AsyncStorage.getItem(PRO_KEY)) === 'true';
  } catch (e) {
    return false;
  }
}

export async function savePro(isPro) {
  try {
    await AsyncStorage.setItem(PRO_KEY, isPro ? 'true' : 'false');
  } catch (e) {}
}

/**
 * v2.2 — 커스텀 분류 목록. 웹은 localStorage, 앱은 AsyncStorage 에 같은 코드로 저장됩니다.
 * 읽기 실패·값이 깨졌을 때는 빈 목록(기본 3개만)으로 조용히 돌아갑니다.
 */
export async function loadCategories() {
  try {
    const raw = await AsyncStorage.getItem(CATEGORIES_KEY);
    if (raw == null) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((name) => typeof name === 'string' && name.trim());
  } catch (e) {
    return [];
  }
}

export async function saveCategories(categories) {
  try {
    const list = (Array.isArray(categories) ? categories : []).filter(
      (name) => typeof name === 'string' && name.trim()
    );
    await AsyncStorage.setItem(CATEGORIES_KEY, JSON.stringify(list));
  } catch (e) {
    // 저장 실패는 조용히 무시하고 화면 상태를 유지합니다.
  }
}

/**
 * v2.36.2 — 커스텀 분류 색 표. 웹은 localStorage, 앱은 AsyncStorage 에 같은 코드로 저장됩니다.
 * 깨진 값·기본 3색·빈 이름은 normalizeCategoryColors 가 조용히 걸러 냅니다.
 */
export async function loadCategoryColors() {
  try {
    const raw = await AsyncStorage.getItem(CATEGORY_COLORS_KEY);
    if (raw == null) return {};
    return normalizeCategoryColors(JSON.parse(raw));
  } catch (e) {
    return {};
  }
}

export async function saveCategoryColors(colorMap) {
  try {
    await AsyncStorage.setItem(CATEGORY_COLORS_KEY, JSON.stringify(normalizeCategoryColors(colorMap)));
  } catch (e) {
    // 저장 실패는 조용히 무시하고 화면 상태를 유지합니다.
  }
}

/**
 * v2.19 — 컬렉션 목록을 읽습니다.
 *   · 처음 실행·저장값 없음 → 빈 목록(샘플을 만들지 않습니다 — 상훈 님이 직접 만드는 것이 자연스러움)
 *   · 깨진 값 → normalizeCollections 가 이름 없는 항목을 조용히 걸러 냅니다
 */
export async function loadCollections() {
  try {
    const raw = await AsyncStorage.getItem(COLLECTIONS_KEY);
    if (raw == null) return [];
    const parsed = JSON.parse(raw);
    return normalizeCollections(parsed);
  } catch (e) {
    return [];
  }
}

export async function saveCollections(collections) {
  try {
    const list = normalizeCollections(collections);
    await AsyncStorage.setItem(COLLECTIONS_KEY, JSON.stringify(list));
  } catch (e) {
    // 저장 실패는 조용히 무시하고 화면 상태를 유지합니다.
  }
}

/** 기기에 저장된 컬렉션을 모두 지웁니다 (로그아웃·탈퇴·계정 전환). */
export async function clearCollections() {
  await saveCollections([]);
}

// ── v2.50.0 🤝 공동 보드 · 🗳️ 투표 ─────────────────────────────
/**
 * 공동 보드 목록 (내가 만든 것 + 링크·코드로 참여한 것).
 *   · 깨진 값·장소가 없는 보드는 normalizeBoards 가 조용히 걸러 냅니다.
 */
export async function loadBoards() {
  try {
    const raw = await AsyncStorage.getItem(BOARDS_KEY);
    if (raw == null) return [];
    return normalizeBoards(JSON.parse(raw));
  } catch (e) {
    return [];
  }
}

export async function saveBoards(boards) {
  try {
    await AsyncStorage.setItem(BOARDS_KEY, JSON.stringify(normalizeBoards(boards)));
  } catch (e) {
    // 저장 실패는 조용히 무시하고 화면 상태를 유지합니다.
  }
}

/** 기기에 저장된 공동 보드를 모두 지웁니다 (로그아웃·탈퇴·계정 전환 · 서버 보드는 그대로). */
export async function clearBoards() {
  await saveBoards([]);
}

/** 투표 닉네임 — 없으면 '' (화면이 '닉네임을 적어 주세요' 로 안내) */
export async function loadBoardNick() {
  try {
    return String((await AsyncStorage.getItem(BOARD_NICK_KEY)) || '').replace(/\s+/g, ' ').trim().slice(0, 12);
  } catch (e) {
    return '';
  }
}

export async function saveBoardNick(nick) {
  try {
    const text = String(nick == null ? '' : nick).replace(/\s+/g, ' ').trim().slice(0, 12);
    await AsyncStorage.setItem(BOARD_NICK_KEY, text);
  } catch (e) {}
}

/** 이 기기의 투표자 id — 없으면 만들어 저장합니다 (8~64자 영문·숫자·하이픈) */
export async function loadBoardVoterId() {
  try {
    const saved = String((await AsyncStorage.getItem(BOARD_VOTER_KEY)) || '').trim();
    if (/^[A-Za-z0-9-]{8,64}$/.test(saved)) return saved;
  } catch (e) {
    // 읽기 실패 → 아래에서 새로 만듭니다.
  }
  return '';
}

export async function saveBoardVoterId(id) {
  try {
    const text = String(id == null ? '' : id).trim();
    if (!/^[A-Za-z0-9-]{8,64}$/.test(text)) return;
    await AsyncStorage.setItem(BOARD_VOTER_KEY, text);
  } catch (e) {}
}

/**
 * 이 기기의 투표자 id 를 **보장**합니다 — 없으면 임의 UUID 를 만들어 저장.
 * (exp `crypto.randomUUID` 가 없는 환경도 있어 Math.random 으로 만듭니다 — 비밀 키가 아니라
 *  '이 기기' 를 구분하는 값입니다. 로그인 계정과는 무관합니다.)
 */
export async function ensureBoardVoterId() {
  const saved = await loadBoardVoterId();
  if (saved) return saved;
  let id = '';
  try {
    if (typeof crypto !== 'undefined' && crypto && typeof crypto.randomUUID === 'function') {
      id = crypto.randomUUID();
    }
  } catch (e) {
    id = '';
  }
  if (!id) {
    const hex = () => Math.floor(Math.random() * 0xffffffff).toString(16).padStart(8, '0');
    id = [hex(), hex().slice(0, 4), '4' + hex().slice(0, 3), hex(), hex() + hex()].join('-');
  }
  await saveBoardVoterId(id);
  return id;
}

/** v2.10 — 저장 개수 한도 없음 (예전 화면·테스트 호환용 이름) */
export function pinLimit() {
  return Infinity;
}

// ── v2.19.1 — 🔔 알림 설정 (반경 내 알림 ON/OFF) ─────────────────────
const ALERTS_KEY = 'reelpin.alerts.v1';

/** 반경 내 알림을 켜 둔 상태인가 (저장값 없음·실패 = 꺼짐) */
export async function loadAlerts() {
  try {
    return (await AsyncStorage.getItem(ALERTS_KEY)) === 'true';
  } catch (e) {
    return false;
  }
}

export async function saveAlerts(enabled) {
  try {
    await AsyncStorage.setItem(ALERTS_KEY, enabled ? 'true' : 'false');
  } catch (e) {
    // 저장 실패는 조용히 무시하고 화면 상태를 유지합니다.
  }
}
