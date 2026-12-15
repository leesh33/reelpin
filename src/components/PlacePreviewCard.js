/**
 * PlacePreviewCard — 저장 후보를 눌렀을 때 펼치는 **위치 미리보기**.
 *
 * QA 리포트(#222): "성수동 소금빵" 후보를 눌러도 지도가 움직이지 않고 상세도 안 열림.
 * 저장 화면은 후보 체크만 되고 그 가게가 어디인지 볼 방법이 없었습니다.
 * 이제 후보를 누르면 그 카드 아래에
 *   · 그 좌표로 맞춘 작은 지도(TileMiniMap, 후보를 바꾸면 지도도 그 자리로 이동)
 *   · 주소 · 분류 · 거리 · 전화 · 출처 배지
 *   · [네이버 지도에서 보기] · [매장 정보 보기]
 * 를 펼칩니다. 체크(선택 저장)는 그대로 유지됩니다.
 */
import React from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { AppText as Text } from './AppText';
import { Ionicons } from '@expo/vector-icons';
import ProviderBadges from './ProviderBadge';
import TileMiniMap from './TileMiniMap';
import { colors, radius } from '../theme';
import { formatDistance } from '../services/location';
import { mapLegacyCategory } from '../utils/categories';
import { naverPlaceSearchUrl, naverMapWebUrl, normalizePlaceUrl } from '../utils/links';

export function previewAddressOf(place) {
  if (!place) return '';
  return String(place.roadAddress || place.address || '').trim();
}

export function previewDistanceText(place) {
  const m = place && Number(place.distanceM);
  return Number.isFinite(m) && m >= 0 ? formatDistance(m) : '';
}

export default function PlacePreviewCard({ place, onClose }) {
  if (!place) return null;
  const address = previewAddressOf(place);
  const distance = previewDistanceText(place);
  const lat = Number(place.lat);
  const lng = Number(place.lng);
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0);
  const placePage = normalizePlaceUrl(place.placeUrl);
  const naverPage = naverPlaceSearchUrl(place);
  const mapUrl = hasCoords
    ? `https://map.naver.com/p/search/${encodeURIComponent(place.name || '')}`
    : naverMapWebUrl(place);
  const open = (url) => {
    if (!url) return;
    Linking.openURL(url).catch(() => {});
  };

  return (
    <View style={styles.card} testID={'paste-preview-' + (place.id || 'place')}>
      <View style={styles.head}>
        <View style={styles.headText}>
          <Text style={styles.title} numberOfLines={1}>
            {place.name || '이름 없는 장소'}
          </Text>
          <View style={styles.metaRow}>
            <ProviderBadges item={place} size="sm" />
            <Text style={styles.meta} numberOfLines={1}>
              {[address, mapLegacyCategory(place.category), distance].filter(Boolean).join(' · ')}
            </Text>
          </View>
        </View>
        {typeof onClose === 'function' ? (
          <Pressable
            style={styles.closeBtn}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="미리보기 닫기"
            testID="paste-preview-close"
          >
            <Ionicons name="close" size={15} color={colors.textSub} />
          </Pressable>
        ) : null}
      </View>

      <TileMiniMap lat={lat} lng={lng} name={place.name || ''} testID="paste-preview-map" />

      {!!String(place.phone || '').trim() && (
        <Text style={styles.phone} numberOfLines={1}>
          ☎ {String(place.phone).trim()}
        </Text>
      )}

      <View style={styles.actions}>
        <Pressable
          style={[styles.actionBtn, styles.actionPrimary]}
          onPress={() => open(mapUrl)}
          accessibilityRole="button"
          accessibilityLabel="네이버 지도에서 크게 보기"
          testID="paste-preview-open-map"
        >
          <Ionicons name="map-outline" size={13} color={colors.white} />
          <Text style={styles.actionPrimaryText} numberOfLines={1}>
            네이버 지도에서 보기
          </Text>
        </Pressable>
        {placePage || naverPage ? (
          <Pressable
            style={styles.actionBtn}
            onPress={() => open(placePage || naverPage)}
            accessibilityRole="button"
            accessibilityLabel="매장 정보 보기"
            testID="paste-preview-open-place"
          >
            <Ionicons name="storefront-outline" size={13} color={colors.brandDark} />
            <Text style={styles.actionText} numberOfLines={1}>
              매장 정보
            </Text>
          </Pressable>
        ) : null}
      </View>
      <Text style={styles.hint}>저장할 곳은 왼쪽 체크박스로 고르세요 — 미리보기는 저장에 영향을 주지 않습니다.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 6,
    marginBottom: 8,
    padding: 10,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.brandSoft2,
  },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 8 },
  headText: { flex: 1, minWidth: 0 },
  title: { color: colors.text, fontSize: 13.5, fontWeight: '800', letterSpacing: -0.3 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4, flexWrap: 'wrap' },
  meta: { flexShrink: 1, color: colors.textSub, fontSize: 10.5, fontWeight: '600' },
  closeBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
  },
  phone: { marginTop: 6, color: colors.textSub, fontSize: 10.5, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: 6, marginTop: 8 },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    height: 34,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.brandSoft,
  },
  actionPrimary: { flex: 1, backgroundColor: colors.brand },
  actionPrimaryText: { color: colors.white, fontSize: 11.5, fontWeight: '800' },
  actionText: { color: colors.brandDark, fontSize: 11.5, fontWeight: '800' },
  hint: { marginTop: 7, color: colors.textMuted, fontSize: 9.5, fontWeight: '600' },
});
