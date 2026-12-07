/**
 * TileMiniMap — 후보의 위치를 **그 자리로 맞춘 작은 지도**.
 *
 * 저장 화면(가게명 찾기)에서 후보를 누르면 어디에 있는 곳인지 바로 보이도록,
 * 좌표를 중심에 고정한 3×3 타일(OpenStreetMap, 키 없음)을 깔고 가운데에 핀을 둡니다.
 * 후보를 바꿔 누르면 이 지도가 **그 좌표로 다시 맞춰집니다**(중심 이동 + 핀).
 *
 * · 키가 필요한 네이버 지도와 달리 어느 플랫폼에서나 같은 방식으로 그려집니다.
 * · 타일을 못 받아오면 좌표·주소만 남은 빈 판이 되고, 레이아웃은 그대로 유지됩니다.
 * · 지도 타일 이용 정책에 따라 출처(© OpenStreetMap)를 항상 표시합니다.
 */
import React, { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { AppText as Text } from './AppText';
import { colors, radius } from '../theme';

export const MINI_MAP_ZOOM = 16;
export const MINI_MAP_HEIGHT = 168;
export const TILE_SIZE = 256;

/** 위경도 → 타일 좌표(소수 포함). 줌 16에서 성수동 한 블록이 한 화면에 들어옵니다. */
export function tilePoint(lat, lng, zoom = MINI_MAP_ZOOM) {
  const la = Number(lat);
  const ln = Number(lng);
  if (!Number.isFinite(la) || !Number.isFinite(ln) || Math.abs(la) > 85.05 || Math.abs(ln) > 180) return null;
  const n = Math.pow(2, zoom);
  const x = ((ln + 180) / 360) * n;
  const rad = (la * Math.PI) / 180;
  const y = ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n;
  return { x, y };
}

/** 중심 좌표가 화면 가운데에 오도록 놓을 3×3 타일 목록 */
export function tilesAround(lat, lng, zoom = MINI_MAP_ZOOM) {
  const p = tilePoint(lat, lng, zoom);
  if (!p) return [];
  const baseX = Math.floor(p.x);
  const baseY = Math.floor(p.y);
  const n = Math.pow(2, zoom);
  const out = [];
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      const tx = baseX + dx;
      const ty = baseY + dy;
      if (ty < 0 || ty >= n) continue;
      const wrappedX = ((tx % n) + n) % n;
      out.push({
        key: tx + ':' + ty,
        dx,
        dy,
        x: tx,
        y: ty,
        url: `https://tile.openstreetmap.org/${zoom}/${wrappedX}/${ty}.png`,
      });
    }
  }
  return out;
}

export default function TileMiniMap({ lat, lng, name = '', testID = 'place-mini-map' }) {
  const [size, setSize] = useState({ width: 0, height: MINI_MAP_HEIGHT });
  const point = tilePoint(lat, lng);
  const tiles = tilesAround(lat, lng);
  const valid = Boolean(point) && tiles.length > 0;
  const width = size.width || 0;
  // 중심 타일(baseX, baseY)의 왼쪽 위가 놓일 자리 — 점의 소수 위치만큼 당겨 정확히 가운데.
  const originX = width / 2 - TILE_SIZE - (point ? (point.x - Math.floor(point.x)) * TILE_SIZE : 0);
  const originY = size.height / 2 - TILE_SIZE - (point ? (point.y - Math.floor(point.y)) * TILE_SIZE : 0);

  return (
    <View
      style={styles.wrap}
      onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        if (w && Math.abs(w - width) > 0.5) setSize({ width: w, height: MINI_MAP_HEIGHT });
      }}
      testID={testID}
    >
      {valid && width > 0 ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          {tiles.map((t) => (
            <Image
              key={t.key}
              source={{ uri: t.url }}
              style={[
                styles.tile,
                { left: originX + (t.dx + 1) * TILE_SIZE, top: originY + (t.dy + 1) * TILE_SIZE },
              ]}
              accessibilityIgnoresInvertColors
            />
          ))}
        </View>
      ) : null}
      <View style={styles.scrim} pointerEvents="none" />
      {/* 후보의 좌표가 항상 이 핀 — 후보를 바꾸면 지도가 그 자리로 다시 맞춰집니다 */}
      <View style={styles.pinWrap} pointerEvents="none" testID={testID + '-pin'}>
        <View style={styles.pinHalo} />
        <View style={styles.pinDot} />
      </View>
      {valid ? null : (
        <View style={styles.emptyBox} pointerEvents="none">
          <Text style={styles.emptyText}>{Number.isFinite(Number(lat)) ? '지도를 불러오는 중이에요' : '좌표가 없어 지도에 표시할 수 없어요'}</Text>
        </View>
      )}
      {!!name && (
        <View style={styles.namePill} pointerEvents="none">
          <Text style={styles.nameText} numberOfLines={1}>
            {name}
          </Text>
        </View>
      )}
      <Text style={styles.credit} pointerEvents="none">
        © OpenStreetMap
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    height: MINI_MAP_HEIGHT,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: '#E8EDF2',
    borderWidth: 1,
    borderColor: colors.line,
  },
  tile: { position: 'absolute', width: TILE_SIZE, height: TILE_SIZE },
  scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(15,23,42,0.03)' },
  pinWrap: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: 30,
    height: 30,
    marginLeft: -15,
    marginTop: -15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinHalo: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(13,148,136,0.22)',
  },
  pinDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.brand,
    borderWidth: 3,
    borderColor: colors.white,
  },
  emptyBox: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  emptyText: { color: colors.textSub, fontSize: 11.5, fontWeight: '600', textAlign: 'center' },
  namePill: {
    position: 'absolute',
    left: 8,
    bottom: 8,
    maxWidth: '70%',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(15,23,42,0.78)',
  },
  nameText: { color: '#fff', fontSize: 10.5, fontWeight: '800', letterSpacing: -0.2 },
  credit: {
    position: 'absolute',
    right: 6,
    bottom: 5,
    color: 'rgba(15,23,42,0.55)',
    fontSize: 8.5,
    fontWeight: '600',
  },
});
