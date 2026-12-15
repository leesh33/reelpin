/**
 * src/services/shareIntentNative.js — v2.51.0 네이티브 공유 시트 다리
 * ─────────────────────────────────────────────────────────────
 * `expo-share-intent`(2.7.0 · Expo SDK 51)를 **필요할 때만** 불러 씁니다.
 *   · 웹 번들·node 테스트에서는 이 파일을 지나도 아무 것도 require 하지 않습니다 (Platform.OS 체크).
 *   · 모듈이 없는 빌드(예전 빌드·Expo Go)에서도 예외 없이 null 을 돌려줍니다.
 *
 * 쓰는 곳(App.js):
 *   const link = readNativeShare(Linking.getInitialURL 값);   // 앱이 공유로 새로 열렸을 때
 *   const off = onNativeShare((link) => …);                  // 앱이 이미 켜져 있을 때
 */
import { Linking, Platform } from 'react-native';

let modRef;
function api() {
  if (modRef !== undefined) return modRef;
  if (Platform.OS === 'web') {
    modRef = null;
    return modRef;
  }
  try {
    // eslint-disable-next-line global-require
    modRef = require('expo-share-intent');
  } catch (e) {
    modRef = null;
  }
  return modRef;
}

/** 이 빌드에서 공유 시트로 링크를 받을 수 있는가 (웹은 항상 false — 웹은 쿼리로 받습니다) */
export function isNativeShareAvailable() {
  return Boolean(api() && typeof api().getShareIntent === 'function');
}

/**
 * 네이티브가 넘겨 준 공유 내용을 `{ url, text, title }` 로 꺼냅니다.
 *   · iOS  : 공유 확장이 App Group 에 써 두고 `reelpin://dataUrl=reelpinShareKey` 로 앱을 엽니다.
 *            → `getShareIntent(url)` 로 읽습니다.
 *   · Android: 현재 액티비티의 인텐트에서 읽습니다. → `getShareIntent()`
 * 꺼낸 뒤에는 `clearShareIntent()` 로 지워, 앱을 다시 열 때 같은 링크가 또 뜨지 않게 합니다.
 * @param {string} [initialUrl] Linking.getInitialURL() 결과
 */
export function readNativeShare(initialUrl) {
  const mod = api();
  if (!mod || typeof mod.getShareIntent !== 'function') return null;
  try {
    const intent =
      Platform.OS === 'ios'
        ? mod.getShareIntent(String(initialUrl || ''))
        : mod.getShareIntent();
    if (!intent) return null;
    const url = String(intent.webUrl || '').trim();
    const text = String(intent.text || '').trim();
    const title = String((intent.meta && intent.meta.title) || '').trim();
    if (!url && !text) return null;
    try {
      if (typeof mod.clearShareIntent === 'function') mod.clearShareIntent();
    } catch (e) {
      /* 지우기 실패는 무시 — 화면은 그대로 진행 */
    }
    return normalizePlatformPayload({ url, text, title });
  } catch (e) {
    return null;
  }
}

function normalizePlatformPayload(payload) {
  return { ...payload, app: Platform.OS === 'ios' ? 'ios' : 'android' };
}

/**
 * 앱이 켜져 있는 동안 새 공유가 들어오면 부릅니다. (앱을 닫았다 열지 않아도 바로 저장 화면으로)
 * @param {(payload:{url?:string,text?:string,title?:string,app:string}) => void} handler
 * @returns {() => void} 해지 함수
 */
export function onNativeShare(handler) {
  const mod = api();
  if (!mod || typeof mod.addChangeListener !== 'function') return () => {};
  try {
    const sub = mod.addChangeListener((event) => {
      if (!event) return;
      const url = String(event.webUrl || '').trim();
      const text = String(event.text || '').trim();
      const title = String((event.meta && event.meta.title) || '').trim();
      if (!url && !text) return;
      handler(normalizePlatformPayload({ url, text, title }));
      try {
        if (typeof mod.clearShareIntent === 'function') mod.clearShareIntent();
      } catch (e) {
        /* 무시 */
      }
    });
    return () => {
      try {
        if (sub && typeof sub.remove === 'function') sub.remove();
      } catch (e) {
        /* 무시 */
      }
    };
  } catch (e) {
    return () => {};
  }
}

/** 지금 열린 앱을 연 주소 (iOS 공유 확장이 넘긴 딥링크 확인용) */
export function initialUrl() {
  try {
    return Linking.getInitialURL();
  } catch (e) {
    return Promise.resolve(null);
  }
}
