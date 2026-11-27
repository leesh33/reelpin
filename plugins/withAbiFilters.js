// Play Console 업로드 한도(25MiB)에 맞추기 위해 에뮬레이터 전용 x86/x86_64 네이티브 라이브러리를
// 빌드에서 제외한다. 실제 기기용 arm64-v8a, armeabi-v7a는 그대로 포함된다.
//
// Expo SDK 51의 android/app/build.gradle 에는 ndk.abiFilters 가 없어서, gradle.properties 의
// reactNativeArchitectures 만으로는 패키징 ABI가 줄지 않는다(의존성에 들어 있는 4개 ABI .so 가
// 모두 들어간다). 그래서 defaultConfig 블록에 ndk.abiFilters 를 직접 넣어 준다.
const { withGradleProperties, withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const KEEP = ['arm64-v8a', 'armeabi-v7a'];

function setGradleProperty(config) {
  return withGradleProperties(config, (cfg) => {
    cfg.modResults = (cfg.modResults || []).filter(
      (item) => !(item.type === 'property' && item.key === 'reactNativeArchitectures')
    );
    cfg.modResults.push({ type: 'property', key: 'reactNativeArchitectures', value: KEEP.join(',') });
    return cfg;
  });
}

function patchAppBuildGradle(config) {
  return withDangerousMod(config, [
    'android',
    async (cfg) => {
      const file = path.join(cfg.modRequest.platformProjectRoot, 'app', 'build.gradle');
      if (!fs.existsSync(file)) return cfg;
      let src = fs.readFileSync(file, 'utf8');
      if (src.includes('abiFilters')) return cfg;
      const marker = 'defaultConfig {';
      const idx = src.indexOf(marker);
      if (idx === -1) return cfg;
      const block = `\n        ndk {\n            abiFilters ${KEEP.map((a) => `"${a}"`).join(', ')}\n        }`;
      src = src.slice(0, idx + marker.length) + block + src.slice(idx + marker.length);
      fs.writeFileSync(file, src);
      return cfg;
    },
  ]);
}

module.exports = function withAbiFilters(config) {
  config = setGradleProperty(config);
  config = patchAppBuildGradle(config);
  return config;
};
