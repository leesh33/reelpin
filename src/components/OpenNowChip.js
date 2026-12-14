/**
 * src/components/OpenNowChip.js — v2.47
 * ─────────────────────────────────────────────────────────────
 * 지도 상단 필터 줄 **맨 오른쪽에 고정**되는 `지금 영업 중` 토글 칩.
 *
 *   꺼짐            [● 지금 영업 중]        ← 흰 반투명 알약(분류 칩과 같은 결) + 초록 점
 *   켜짐 · 확인 중  [● 확인 중… ⟳]          ← 딥 틸 알약 + 작은 스피너
 *   켜짐            [● 영업 중 3곳]         ← 딥 틸 알약, 지금 문 연 곳 개수
 *
 * · 분류 칩(FilterChips)과 **같은 높이·같은 반투명 재질**이라 한 줄로 자연스럽게 읽힙니다.
 * · 칩 줄은 가로로 넘치므로, 이 칩만 스크롤 밖(오른쪽 고정)에 두어 **항상 보이게** 합니다.
 * · 한 번 더 누르면 꺼지고 원래 핀 전체로 바로 돌아옵니다. (문구·규칙은 utils/openNow.js)
 */
import React from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from 'react-native';
import { AppText as Text } from './AppText';
import { colors } from '../theme';
import { openNowChipA11y, openNowChipText } from '../utils/openNow';

export default function OpenNowChip({
  openOnly = false,
  checking = false,
  openCount = 0,
  onPress,
  testID = 'map-open-now',
}) {
  const label = openNowChipText({ openOnly, checking, openCount });
  return (
    <Pressable
      style={[styles.chip, openOnly && styles.chipOn]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: openOnly }}
      accessibilityLabel={openNowChipA11y({ openOnly })}
      testID={testID}
    >
      <View style={[styles.dot, openOnly && styles.dotOn]} testID={testID + '-dot'} />
      <Text style={[styles.text, openOnly && styles.textOn]} numberOfLines={1}>
        {label}
      </Text>
      {openOnly && checking ? (
        <ActivityIndicator size="small" color={colors.white} style={styles.spinner} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(15,23,42,0.10)',
    backgroundColor: 'rgba(255,255,255,0.90)',
    shadowColor: '#0F172A',
    shadowOpacity: 0.10,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
    ...(Platform.OS === 'web' ? { backdropFilter: 'blur(8px)' } : null),
  },
  // 켜짐 — 브랜드 딥 틸(분류 '전체' 칩과 같은 색). 지도 위에서 한눈에 상태가 읽힙니다.
  chipOn: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.visit,
  },
  dotOn: {
    backgroundColor: '#A7F3D0',
  },
  text: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#1C1C1E',
    letterSpacing: -0.2,
  },
  textOn: {
    color: colors.white,
  },
  spinner: {
    marginLeft: 1,
    transform: [{ scale: 0.7 }],
    width: 12,
    height: 12,
  },
});
