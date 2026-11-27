// Play Console 업로드 한도(25MiB)에 맞추기 위해 에뮬레이터 전용 x86/x86_64 네이티브 라이브러리를
// 빌드에서 제외한다. 실제 기기용 arm64-v8a, armeabi-v7a는 그대로 포함된다.
const { withGradleProperties, withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const KEEP = 'arm64-v8a,armeabi-v7a';

function setGradleProperty(config) {
  return withGradleProperties(config, (cfg) => {
    cfg.modResults = (cfg.modResults || []).filter(
      (item) => !(item.type === 'property' && item.key === 'reactNativeArchitectures')
    );
    cfg.modResults.push({ type: 'property', key: 'reactNativeArchitectures', value: KEEP });
    return cfg;
  });
}

function patchAppBuildGradle(config) {
  return withDangerousMod(config, [
    'android',
    async (cfg) => {
      const file = path.join(cfg.modRequest.platformProjectRoot, 'app', 'build.gradle');
      if (!fs.existsSync(file)) return cfg;
      const before = fs.readFileSync(file, 'utf8');
      const src = before.replace(
        /\[\s*["']armeabi-v7a["']\s*,\s*["']x86["']\s*,\s*["']x86_64["']\s*,\s*["']arm64-v8a["']\s*\]/g,
        '["arm64-v8a", "armeabi-v7a"]'
      );
      if (src !== before) fs.writeFileSync(file, src);
      return cfg;
    },
  ]);
}

module.exports = function withAbiFilters(config) {
  config = setGradleProperty(config);
  config = patchAppBuildGradle(config);
  return config;
};
