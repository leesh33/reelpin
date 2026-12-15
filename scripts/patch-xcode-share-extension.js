/**
 * xcode 3.0.1 + expo-share-intent(2.7.0) 패치 (2026-12-15)
 *
 * 공유 시트(인스타·유튜브 → 릴스핀)로 저장하려면 iOS **공유 확장(Share Extension)** 타깃이
 * 필요한데, `expo-share-intent` 의 config plugin 이 Xcode 프로젝트에 리소스 파일을 넣을 때
 * `xcode` 3.0.1 의 아래 함수가 프로젝트에 `Resources` 그룹이 없으면 null 을 참조해 죽습니다.
 *
 *   TypeError: [ios.xcodeproj]: withIosXcodeprojBaseMod: Cannot read properties of null (reading 'path')
 *       at correctForPath (node_modules/xcode/lib/pbxProject.js)
 *       at correctForResourcesPath
 *       at pbxProject.addResourceFile
 *
 * 원래는 `patch-package` + `patches/xcode+3.0.1.patch` 로 해결하라고 안내하지만,
 * 이 저장소는 이미 postinstall 스크립트로 네이티브 패치를 하고 있어(같은 방식) 그대로 따릅니다.
 *   · 하는 일: `project.pbxGroupByName(group)` 이 null 이면 그냥 넘어가게(경로 보정 생략) 한 줄만 감쌉니다.
 *   · 이미 패치된 파일이면 아무 것도 하지 않습니다. (여러 번 실행해도 결과가 같음)
 *   · xcode 패키지가 없거나 버전이 달라 패턴이 없으면 조용히 건너뜁니다.
 *
 * `npm install` 뒤 자동 실행되도록 package.json 의 postinstall 에 걸어 두었습니다.
 */
const fs = require('fs');
const path = require('path');

const rel = 'node_modules/xcode/lib/pbxProject.js';
const file = path.join(__dirname, '..', rel);
const FROM = `    if (project.pbxGroupByName(group).path)
        file.path = file.path.replace(r_group_dir, '');`;
const TO = `    var _group = project.pbxGroupByName(group);
    if (_group && _group.path)
        file.path = file.path.replace(r_group_dir, '');`;

try {
  if (!fs.existsSync(file)) {
    console.log('[patch-xcode-share-extension] 대상 없음 — 건너뜀');
    process.exit(0);
  }
  const src = fs.readFileSync(file, 'utf8');
  if (src.includes(TO)) {
    console.log('[patch-xcode-share-extension] 이미 적용됨');
    process.exit(0);
  }
  if (!src.includes(FROM)) {
    console.log('[patch-xcode-share-extension] 패턴 불일치 — 건너뜀(xcode 버전 확인 필요)');
    process.exit(0);
  }
  fs.writeFileSync(file, src.replace(FROM, TO));
  console.log('[patch-xcode-share-extension] 적용 완료');
} catch (e) {
  console.error('[patch-xcode-share-extension] 실패:', e.message);
  process.exit(0); // 빌드 자체를 막지는 않습니다
}
