/**
 * test/stubs/expo-share-intent.js — v2.51.0 테스트 스텁
 *
 * `expo-share-intent` 는 네이티브 모듈(expo-modules-core)을 부르는 패키지라 node 에서 그대로
 * 번들할 수 없습니다. 테스트는 공유 링크의 **내용**을 `src/services/shareIntent.js`(순수 함수)로
 * 검사하므로, 이 스텁은 "번들이 만들어지기만 하면" 충분합니다.
 */
export function getShareIntent() {
  return null;
}
export function clearShareIntent() {
  return false;
}
export function hasShareIntent() {
  return false;
}
export function addChangeListener() {
  return null;
}
export function addStateListener() {
  return null;
}
export function addErrorListener() {
  return null;
}
export default { getShareIntent, clearShareIntent, hasShareIntent, addChangeListener };
