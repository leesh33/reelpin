/**
 * src/services/backgroundNearby.js — v2.51.0 「앱을 꺼도 근처 500m 알림」
 * ─────────────────────────────────────────────────────────────
 * 저장한 곳(아직 안 가본 곳) 500m 안에 들어가면 **앱을 보지 않아도** 알려 줍니다.
 *
 *   · 켜는 사람만: 내 정보 › 알림 설정의 토글(기본 OFF) → 누를 때 위치·알림 권한을 한 번 묻습니다.
 *   · 같은 곳은 24시간에 한 번만: 기기(AsyncStorage)에 마지막 알림 시각을 남기고 비교합니다.
 *   · 웹에서는 아무 것도 하지 않습니다: `isBackgroundNearbySupported()` 가 false 이고
 *     모든 함수가 `{ ok:false, reason:'web' }` 으로 **조용히** 돌아갑니다. (화면은 안내만)
 *
 * 구현: `expo-location` 백그라운드 위치 업데이트 + `expo-task-manager`(헤드리스) + `expo-notifications`(로컬 알림)
 *   · 위치는 **알림 판단에만** 쓰고 어디로도 보내지 않습니다(서버 전송 없음).
 *   · iOS: `UIBackgroundModes: location` · 위치 Always 권한
 *   · Android: `ACCESS_BACKGROUND_LOCATION` · 위치 전경 서비스(알림에 "근처 500m 알림 켜짐" 상시 표시)
 */
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { distanceMeters } from './location';

export const NEARBY_TASK_NAME = 'reelpin-nearby-500m';
export const NEARBY_RADIUS_M = 500;
export const NEARBY_COOLDOWN_MS = 24 * 60 * 60 * 1000;
export const NEARBY_CHANNEL_ID = 'nearby';

export const NEARBY_STORAGE = {
  enabled: 'reelpin:nearby_bg.v1.enabled',
  pins: 'reelpin:nearby_bg.v1.pins',
  sent: 'reelpin:nearby_bg.v1.sent',
};

/* ── 순수 계산 (테스트가 그대로 부릅니다) ───────────────────── */

function toNum(value) {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') return NaN;
  return Number(value);
}

/** 좌표가 유효한가 (0,0 · 범위 밖 제외) */
export function validPoint(point) {
  if (!point || typeof point !== 'object') return null;
  const lat = toNum(point.lat !== undefined ? point.lat : point.latitude);
  const lng = toNum(point.lng !== undefined ? point.lng : point.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  if (lat === 0 && lng === 0) return null;
  return { lat, lng };
}

/** 기기에 저장할 핀 모양만 남깁니다 (좌표·이름·분류·방문 여부) */
export function pinSnapshot(pins) {
  return (Array.isArray(pins) ? pins : [])
    .filter((pin) => pin && pin.id && pin.visited !== true)
    // v2.51.0 — 첫 실행 예시 핀은 내가 저장한 곳이 아니므로 감시하지 않습니다
    .filter((pin) => pin.isSeed !== true && String(pin.id).indexOf('seed-') !== 0)
    .map((pin) => ({
      id: String(pin.id),
      name: String(pin.name || '저장한 장소'),
      category: String(pin.category || ''),
      area: String(pin.area || ''),
      lat: toNum(pin.lat),
      lng: toNum(pin.lng),
    }))
    .filter((pin) => Number.isFinite(pin.lat) && Number.isFinite(pin.lng) && !(pin.lat === 0 && pin.lng === 0))
    .slice(0, 200); // 기기 저장·계산 부담을 줄이는 상한
}

/**
 * 지금 위치에서 알림을 보낼 핀을 고릅니다.
 *   · 아직 안 가본 곳(`visited !== true`) 중 반경 안
 *   · 마지막 알림이 `cooldownMs`(24시간)보다 오래된 곳만
 * @param {Array<object>} pins 스냅샷
 * @param {{lat:number,lng:number}} coords
 * @param {object} sent { [pinId]: timestampMs }
 * @param {number} now 지금 시각(ms)
 * @returns {Array<{pin:object, distanceMeters:number}>} 가까운 순
 */
export function notifiableNearby(pins, coords, sent, now, options = {}) {
  const origin = validPoint(coords);
  if (!origin) return [];
  const radius = Number.isFinite(Number(options.radiusMeters)) ? Number(options.radiusMeters) : NEARBY_RADIUS_M;
  const cooldown = Number.isFinite(Number(options.cooldownMs)) ? Number(options.cooldownMs) : NEARBY_COOLDOWN_MS;
  const stamp = Number.isFinite(Number(now)) ? Number(now) : Date.now();
  const sentMap = sent && typeof sent === 'object' ? sent : {};
  const out = [];
  (Array.isArray(pins) ? pins : []).forEach((pin) => {
    if (!pin || !pin.id || pin.visited === true) return;
    const point = validPoint(pin);
    if (!point) return;
    const d = distanceMeters(origin.lat, origin.lng, point.lat, point.lng);
    if (d === null || d > radius) return;
    const last = Number(sentMap[pin.id]);
    if (Number.isFinite(last) && stamp - last < cooldown) return;
    out.push({ pin, distanceMeters: d });
  });
  out.sort((a, b) => a.distanceMeters - b.distanceMeters);
  return out;
}

/** 알림을 보낸 기록에 지금 시각을 남깁니다. (오래된 기록은 30일 뒤 정리) */
export function markSent(sent, ids, now) {
  const stamp = Number.isFinite(Number(now)) ? Number(now) : Date.now();
  const next = {};
  const source = sent && typeof sent === 'object' ? sent : {};
  Object.keys(source).forEach((key) => {
    const value = Number(source[key]);
    if (Number.isFinite(value) && stamp - value < 30 * 24 * 60 * 60 * 1000) next[key] = value;
  });
  (Array.isArray(ids) ? ids : []).forEach((id) => {
    if (id) next[String(id)] = stamp;
  });
  return next;
}

/** 알림 문구 — 어디에 왔는지, 몇 m 앞인지 (스팸처럼 보이지 않게 짧게) */
export function nearbyPushMessage(pin, distanceMeters) {
  const name = (pin && pin.name) || '저장한 장소';
  const meters = Math.max(0, Math.round(Number(distanceMeters) || 0));
  const where = pin && pin.area ? pin.area + ' · ' : '';
  return {
    title: '📍 근처에 저장한 곳이 있어요',
    body: where + name + ' · ' + (meters >= 1000 ? Math.round(meters / 100) / 10 + 'km' : meters + 'm') + ' 앞',
  };
}

/* ── 네이티브 전용 구현 ─────────────────────────────────────── */

/** 웹에서는 항상 false — 화면은 "웹은 앱을 열어 둘 때만" 안내를 보여 줍니다 */
export function isBackgroundNearbySupported() {
  return Platform.OS === 'ios' || Platform.OS === 'android';
}

function nativeModules() {
  if (!isBackgroundNearbySupported()) return null;
  try {
    // eslint-disable-next-line global-require
    const Location = require('expo-location');
    // eslint-disable-next-line global-require
    const TaskManager = require('expo-task-manager');
    // eslint-disable-next-line global-require
    const Notifications = require('expo-notifications');
    return { Location, TaskManager, Notifications };
  } catch (e) {
    return null;
  }
}

/** 화면(포그라운드)에서도 배너가 보이게 — 알림 표시 규칙 */
function installNotificationHandler(Notifications) {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: false,
        shouldSetBadge: false,
      }),
    });
  } catch (e) {
    /* 같은 핸들러를 여러 번 넣어도 무해 */
  }
}

async function ensureChannel(Notifications) {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(NEARBY_CHANNEL_ID, {
      name: '근처 500m 알림',
      description: '저장한 곳 근처에 도착했을 때 알려드려요',
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: '#0D9488',
    });
  } catch (e) {
    /* 채널이 이미 있으면 그대로 */
  }
}

/** 백그라운드에서 위치가 올 때마다 도는 작업 — 앱이 꺼져 있어도 헤드리스로 실행됩니다 */
function defineTask() {
  const mods = nativeModules();
  if (!mods) return;
  const { Location, TaskManager, Notifications } = mods;
  if (!TaskManager || typeof TaskManager.defineTask !== 'function') return;
  try {
    if (TaskManager.isTaskDefined && TaskManager.isTaskDefined(NEARBY_TASK_NAME)) return;
  } catch (e) {
    /* 아래 defineTask 에서 중복 오류가 나면 무시 */
  }
  try {
    TaskManager.defineTask(NEARBY_TASK_NAME, async ({ data, error }) => {
      if (error) return;
      const locations = (data && data.locations) || [];
      if (!locations.length) return;
      const last = locations[locations.length - 1];
      const point = validPoint({
        lat: last.coords && last.coords.latitude,
        lng: last.coords && last.coords.longitude,
      });
      if (!point) return;
      try {
        const [pinsRaw, sentRaw] = await Promise.all([
          AsyncStorage.getItem(NEARBY_STORAGE.pins),
          AsyncStorage.getItem(NEARBY_STORAGE.sent),
        ]);
        const pins = pinsRaw ? JSON.parse(pinsRaw) : [];
        const sent = sentRaw ? JSON.parse(sentRaw) : {};
        const now = Date.now();
        const hits = notifiableNearby(pins, point, sent, now);
        if (!hits.length) return;
        await ensureChannel(Notifications);
        const delivered = [];
        for (let i = 0; i < hits.length && i < 3; i += 1) {
          const hit = hits[i];
          const message = nearbyPushMessage(hit.pin, hit.distanceMeters);
          await Notifications.scheduleNotificationAsync({
            content: {
              title: message.title,
              body: message.body,
              data: { pinId: hit.pin.id, kind: 'nearby-500m' },
              ...(Platform.OS === 'android' ? { channelId: NEARBY_CHANNEL_ID } : {}),
            },
            trigger: null,
          });
          delivered.push(hit.pin.id);
        }
        if (delivered.length) {
          await AsyncStorage.setItem(NEARBY_STORAGE.sent, JSON.stringify(markSent(sent, delivered, now)));
        }
      } catch (e) {
        /* 백그라운드 실패는 조용히 — 다음 위치에서 다시 시도합니다 */
      }
    });
  } catch (e) {
    /* 이미 정의됨 */
  }
}

// 모듈이 로드되면(앱 시작) 작업을 등록합니다. 앱이 꺼진 뒤 OS 가 깨워도 찾을 수 있어야 합니다.
if (isBackgroundNearbySupported()) defineTask();

/** 기기에 저장된 설정·스냅샷 읽기 (웹은 기본값) */
export async function readNearbyState() {
  if (!isBackgroundNearbySupported()) {
    return { supported: false, enabled: false, pinCount: 0, running: false };
  }
  const mods = nativeModules();
  let running = false;
  try {
    if (mods && mods.TaskManager && typeof mods.TaskManager.isTaskRegisteredAsync === 'function') {
      running = await mods.TaskManager.isTaskRegisteredAsync(NEARBY_TASK_NAME);
    }
  } catch (e) {
    running = false;
  }
  let enabled = false;
  let pinCount = 0;
  try {
    enabled = (await AsyncStorage.getItem(NEARBY_STORAGE.enabled)) === '1';
    const raw = await AsyncStorage.getItem(NEARBY_STORAGE.pins);
    const pins = raw ? JSON.parse(raw) : [];
    pinCount = Array.isArray(pins) ? pins.length : 0;
  } catch (e) {
    /* 저장값 없음 */
  }
  return { supported: true, enabled: enabled && running, pinCount, running };
}

/**
 * 토글 ON — 권한 2종(알림 · 위치 Always)을 묻고 백그라운드 감시를 시작합니다.
 * @returns {Promise<{ok:boolean, reason?:string, message:string, pinCount?:number}>}
 */
export async function enableBackgroundNearby(pins) {
  if (!isBackgroundNearbySupported()) {
    return {
      ok: false,
      reason: 'web',
      message: '웹에서는 앱을 열어 둘 때만 알려드려요. 앱(iOS·Android)에서 켤 수 있어요',
    };
  }
  const mods = nativeModules();
  if (!mods) {
    return { ok: false, reason: 'unsupported', message: '이 기기에서는 근처 알림을 켤 수 없어요' };
  }
  const { Location, TaskManager, Notifications } = mods;
  installNotificationHandler(Notifications);
  await ensureChannel(Notifications);

  try {
    const notifyPerm = await Notifications.requestPermissionsAsync();
    const notifyOk = notifyPerm && (notifyPerm.granted || notifyPerm.status === 'granted');
    if (!notifyOk) {
      return { ok: false, reason: 'notification-denied', message: '알림 권한이 꺼져 있어요. 설정 › 릴스핀 › 알림에서 허용해 주세요' };
    }
  } catch (e) {
    return { ok: false, reason: 'notification-denied', message: '알림 권한을 확인하지 못했어요' };
  }

  try {
    const fg = await Location.requestForegroundPermissionsAsync();
    if (!fg || fg.status !== 'granted') {
      return { ok: false, reason: 'location-denied', message: '위치 권한이 꺼져 있어요. 설정 › 릴스핀 › 위치에서 허용해 주세요' };
    }
    const bg = await Location.requestBackgroundPermissionsAsync();
    if (!bg || bg.status !== 'granted') {
      return {
        ok: false,
        reason: 'background-denied',
        message: '위치를 "항상 허용"으로 바꿔야 앱을 꺼 두어도 알려드릴 수 있어요',
      };
    }
  } catch (e) {
    return { ok: false, reason: 'location-denied', message: '위치 권한을 확인하지 못했어요' };
  }

  const snapshot = pinSnapshot(pins);
  try {
    await AsyncStorage.setItem(NEARBY_STORAGE.pins, JSON.stringify(snapshot));
    await AsyncStorage.setItem(NEARBY_STORAGE.enabled, '1');
  } catch (e) {
    /* 저장 실패해도 감시는 시작해 봅니다 */
  }

  try {
    const already = await TaskManager.isTaskRegisteredAsync(NEARBY_TASK_NAME);
    if (already) await Location.stopLocationUpdatesAsync(NEARBY_TASK_NAME);
    await Location.startLocationUpdatesAsync(NEARBY_TASK_NAME, {
      accuracy: Location.Accuracy.Balanced,
      distanceInterval: 100,
      deferredUpdatesInterval: 60 * 1000,
      pausesUpdatesAutomatically: false,
      showsBackgroundLocationIndicator: false,
      activityType: Location.ActivityType.Other,
      ...(Platform.OS === 'android'
        ? {
            foregroundService: {
              notificationTitle: '근처 500m 알림이 켜져 있어요',
              notificationBody: '저장한 곳 근처에 도착하면 알려드려요',
              notificationColor: '#0D9488',
              killServiceOnDestroy: false,
            },
          }
        : {}),
    });
  } catch (e) {
    return { ok: false, reason: 'start-failed', message: '백그라운드 위치를 시작하지 못했어요. 잠시 후 다시 시도해 주세요' };
  }

  return { ok: true, message: '앱을 꺼 두어도 근처 500m에서 알려드려요', pinCount: snapshot.length };
}

/** 토글 OFF — 감시를 멈춥니다 (권한은 OS 설정에서 그대로 남습니다) */
export async function disableBackgroundNearby() {
  if (!isBackgroundNearbySupported()) return { ok: true, message: '웹에서는 앱 안에서만 알려드려요' };
  const mods = nativeModules();
  try {
    if (mods && mods.Location) await mods.Location.stopLocationUpdatesAsync(NEARBY_TASK_NAME);
  } catch (e) {
    /* 이미 멈춤 */
  }
  try {
    await AsyncStorage.setItem(NEARBY_STORAGE.enabled, '0');
  } catch (e) {
    /* 무시 */
  }
  return { ok: true, message: '근처 500m 알림을 껐어요' };
}

/** 핀이 바뀌면(추가·삭제·방문 체크) 감시 목록만 조용히 갱신합니다. 꺼져 있으면 아무 것도 하지 않습니다. */
export async function syncBackgroundNearbyPins(pins) {
  if (!isBackgroundNearbySupported()) return { ok: false, reason: 'web', pinCount: 0 };
  try {
    const enabled = (await AsyncStorage.getItem(NEARBY_STORAGE.enabled)) === '1';
    if (!enabled) return { ok: true, pinCount: 0, skipped: true };
    const snapshot = pinSnapshot(pins);
    await AsyncStorage.setItem(NEARBY_STORAGE.pins, JSON.stringify(snapshot));
    return { ok: true, pinCount: snapshot.length };
  } catch (e) {
    return { ok: false, reason: 'storage', pinCount: 0 };
  }
}
