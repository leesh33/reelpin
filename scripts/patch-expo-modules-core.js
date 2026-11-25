/**
 * expo-modules-core 1.x + compileSdk 36 패치 (2026-11-25)
 *
 * 구글 플레이는 신규 앱에 targetSdk 36(안드로이드 16)을 요구합니다. SDK 51 기본값(34) 대신
 * compileSdk 36 으로 올리면, API 33+ 에서 `PackageInfo.requestedPermissions` 가 nullable 로
 * 바뀌어 expo-modules-core 의 PermissionsService.kt 가 Kotlin 컴파일 오류를 냅니다.
 *   e: ... PermissionsService.kt:166:36 Only safe (?.) or non-null asserted (!!.) calls are allowed
 * 한 줄만 null-safe 로 바꿔 빌드를 통과시킵니다. (Expo SDK 54+ 로 올리면 이 패치는 필요 없음)
 *
 * `npm install` 뒤 자동 실행되도록 package.json 의 postinstall 에 걸어 두었습니다.
 * 이미 패치된 파일이면 아무 것도 하지 않습니다.
 */
const fs = require('fs');
const path = require('path');

const rel = 'node_modules/expo-modules-core/android/src/main/java/expo/modules/adapters/react/permissions/PermissionsService.kt';
const file = path.join(__dirname, '..', rel);
const FROM = 'return requestedPermissions.contains(permission)';
const TO = 'return requestedPermissions?.contains(permission) == true';

try {
  if (!fs.existsSync(file)) {
    console.log('[patch-expo-modules-core] 대상 없음 — 건너뜀');
    process.exit(0);
  }
  const src = fs.readFileSync(file, 'utf8');
  if (src.includes(TO)) {
    console.log('[patch-expo-modules-core] 이미 적용됨');
    process.exit(0);
  }
  if (!src.includes(FROM)) {
    console.log('[patch-expo-modules-core] 패턴 불일치 — 건너뜀(버전 확인 필요)');
    process.exit(0);
  }
  fs.writeFileSync(file, src.replace(FROM, TO));
  console.log('[patch-expo-modules-core] 적용 완료');
} catch (e) {
  console.error('[patch-expo-modules-core] 실패:', e.message);
  process.exit(0); // 빌드 자체를 막지는 않습니다
}
