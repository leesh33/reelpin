// 공유 시트에 보이는 이름을 한국어로 (`릴스핀`)
// ─────────────────────────────────────────────────────────────
// `expo-share-intent` 는 Xcode 타깃 이름과 CFBundleDisplayName 을 같은 값(`iosShareExtensionName`)
// 으로 씁니다. 타깃 이름에는 한글을 쓸 수 없어(플러그인이 영숫자만 남깁니다) `ReelpinShare` 로 두고,
// 이 플러그인이 **공유 시트에 보이는 이름만** `릴스핀` 으로 바꿉니다.
//
//   ios/ReelpinShare/ShareExtension-Info.plist 의 CFBundleDisplayName
//
// ※ mod 종류를 `withXcodeProject` 로 맞춘 이유
//   공유 확장 파일은 expo-share-intent 가 **xcodeproj mod 안에서** 씁니다. 같은 종류의 mod 는
//   플러그인 순서대로 실행되므로, 이 플러그인을 목록 뒤에 두면 파일이 다 쓰인 뒤에 고칠 수 있습니다.
//   (`withDangerousMod` 는 xcodeproj mod 보다 먼저 돌아 아직 없는 파일을 보게 됩니다)
const { withXcodeProject } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const DISPLAY_NAME = '릴스핀';
const EXTENSION_DIR = 'ReelpinShare';
const INFO_FILE = 'ShareExtension-Info.plist';

module.exports = function withShareExtensionName(config) {
  return withXcodeProject(config, (cfg) => {
    const file = path.join(cfg.modRequest.platformProjectRoot, EXTENSION_DIR, INFO_FILE);
    if (!fs.existsSync(file)) return cfg; // 공유 확장을 쓰지 않는 빌드(플러그인 미포함)는 그대로
    const src = fs.readFileSync(file, 'utf8');
    const next = src.replace(
      /<key>CFBundleDisplayName<\/key>\s*<string>[^<]*<\/string>/,
      '<key>CFBundleDisplayName</key>\n  <string>' + DISPLAY_NAME + '</string>'
    );
    if (next !== src) fs.writeFileSync(file, next);
    return cfg;
  });
};
