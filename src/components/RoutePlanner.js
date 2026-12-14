/**
 * src/components/RoutePlanner.js — v2.48
 * ─────────────────────────────────────────────────────────────
 * 🧭 **동선 짜기 모드의 두 조각** — 위쪽 안내 바와 아래쪽 순서 패널.
 *
 *   [ 🧭 동선 짜기  2 / 5곳 ]  ←── RouteTopBar (지도 위 · 검색창·분류 칩 자리를 대신함)
 *   │                         │
 *   │        지도 (핀·번호·선)  │
 *   │                         │
 *   [ ▁▁ 3곳 · 총 4.3km       ]  ←── RoutePanel (아래 · 탭바 위)
 *   [ 1 성수 베이커리   ↑ ↓ ✕ ]       담은 순서 · 구간 거리 · 순서 바꾸기 · 빼기
 *   [   맛집·성수동 1.2km 도보18분↗ ]
 *   [ 2 카페 온도 ...          ]
 *   [ 총 4.3km · 도보 약 63분   ]
 *   [ 최적 순서로 ] [ 코스 복사 ]
 *
 * · 지도는 가운데 그대로 보여야 하므로 **레이어 팝업(딤)이 아니라 지도 위 카드**입니다.
 * · 색은 지도 왼쪽 도구 메뉴(MapToolsMenu)와 같은 다크 카드 — 지도 위에서 같은 결로 읽힙니다.
 * · 순서 패널은 화면의 31%(390×844 에서 약 260px)까지만 차지하고, 넘치면 안에서 스크롤합니다.
 *   (지도에 코스가 한눈에 들어와야 하므로 5곳이면 목록이 살짝 스크롤됩니다)
 */
import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText as Text } from './AppText';
import { Ionicons } from '@expo/vector-icons';
import LayerSheet from './LayerSheet';
import { colors, mapControls, radius, typography } from '../theme';
import {
  ROUTE_COLOR,
  ROUTE_MAX,
  legSummary,
  routeEmptyText,
  routeProgressLabel,
  routeTotalText,
  stopLegText,
} from '../utils/route';

/** 패널이 차지하는 최대 높이 — 지도(핀)가 절반 이상 남아야 담을 수 있습니다 */
export const ROUTE_PANEL_MAX_HEIGHT = 260;

/**
 * 위쪽 안내 바 — 동선 모드임을 알리고 [그만두기]로 원래 지도로 돌아갑니다.
 * (검색창·분류 칩·`지금 영업 중` 은 이 모드에서 그리지 않습니다)
 */
export function RouteTopBar({ count = 0, onExit, onClear }) {
  return (
    <View style={styles.topWrap} testID="route-top-bar">
      <View style={styles.topIcon}>
        <Ionicons name="navigate" size={14} color={colors.white} />
      </View>
      <View style={styles.topTextWrap}>
        <View style={styles.topTitleRow}>
          <Text style={styles.topTitle}>동선 짜기</Text>
          <View style={styles.topCount} testID="route-top-count">
            <Text style={styles.topCountText}>{routeProgressLabel(count)}</Text>
          </View>
        </View>
        <Text style={styles.topSub} numberOfLines={1}>
          {count ? '탭해 더 담거나 순서를 바꾸세요' : '지도에서 장소를 탭하세요'}
        </Text>
      </View>
      {count > 0 && typeof onClear === 'function' ? (
        <Pressable
          style={styles.topClear}
          onPress={onClear}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="담은 장소 모두 빼기"
          testID="route-clear"
        >
          <Ionicons name="refresh" size={15} color="#C9D3E4" />
        </Pressable>
      ) : null}
      <Pressable
        style={styles.topExit}
        onPress={onExit}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="동선 짜기 그만두기"
        testID="route-exit"
      >
        <Text style={styles.topExitText}>그만두기</Text>
      </Pressable>
    </View>
  );
}

/**
 * 아래쪽 순서 패널.
 * @param {Array<{pin:object, coords:{lat,lng}}>} stops 담은 순서 그대로
 * @param {Array} legs buildRouteLegs 결과
 * @param {object} totals routeTotals 결과
 * @param {boolean} optimized 지금 순서가 가장 짧은 순서인지
 */
export function RoutePanel({
  stops = [],
  legs = [],
  totals = null,
  optimized = true,
  onMove,
  onRemove,
  onOptimize,
  onCopy,
  onOpenMap,
  onOpenPicker,
  bottomLift = 0,
}) {
  const list = Array.isArray(stops) ? stops : [];
  const legList = Array.isArray(legs) ? legs : [];
  const legFor = (index) => legList.find((leg) => leg.toIndex === index) || null;
  return (
    <View style={[styles.panel, { bottom: mapControls.floatLift + 6 + bottomLift }]} testID="route-panel">
      <View style={styles.handle} />
      <View style={styles.panelHead}>
        <Text style={styles.panelTitle}>{list.length ? '코스 ' + list.length + '곳' : '코스 만들기'}</Text>
        {typeof onOpenPicker === 'function' ? (
          <Pressable
            style={({ pressed }) => [styles.addBtn, pressed && styles.actionPressed]}
            onPress={onOpenPicker}
            accessibilityRole="button"
            accessibilityLabel="코스에 담을 곳 고르기"
            testID="route-add"
          >
            <Ionicons name="add" size={13} color={colors.white} />
            <Text style={styles.addText}>담기</Text>
          </Pressable>
        ) : null}
      </View>

      {list.length ? (
        <ScrollView
          style={styles.list}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          testID="route-list"
        >
          {list.map((stop, index) => {
            const pin = stop.pin || {};
            const leg = legFor(index);
            const meta = [pin.category, pin.area].filter(Boolean).join(' · ');
            const sub = [leg ? stopLegText(leg) : '', meta].filter(Boolean).join(' · ');
            return (
              <View key={String(pin.id)} style={styles.row} testID={'route-row-' + pin.id}>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{index + 1}</Text>
                </View>
                <View style={styles.rowText}>
                  <Text style={styles.rowName} numberOfLines={1}>
                    {pin.name || '이름 없는 장소'}
                  </Text>
                  <Text style={styles.rowSub} numberOfLines={1}>
                    {sub}
                  </Text>
                </View>
                {typeof onOpenMap === 'function' ? (
                  <Pressable
                    style={styles.rowMap}
                    onPress={() => onOpenMap(pin)}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel={pin.name + ' 네이버 지도에서 열기'}
                    testID={'route-map-' + pin.id}
                  >
                    <Ionicons name="open-outline" size={13} color={colors.brand} />
                  </Pressable>
                ) : null}
                <View style={styles.rowButtons}>
                  <Pressable
                    style={[styles.miniBtn, index === 0 && styles.miniBtnOff]}
                    onPress={() => onMove(index, -1)}
                    disabled={index === 0}
                    hitSlop={4}
                    accessibilityRole="button"
                    accessibilityLabel={pin.name + ' 위로'}
                    testID={'route-up-' + pin.id}
                  >
                    <Ionicons name="chevron-up" size={13} color={index === 0 ? '#5A6B87' : colors.white} />
                  </Pressable>
                  <Pressable
                    style={[styles.miniBtn, index === list.length - 1 && styles.miniBtnOff]}
                    onPress={() => onMove(index, 1)}
                    disabled={index === list.length - 1}
                    hitSlop={4}
                    accessibilityRole="button"
                    accessibilityLabel={pin.name + ' 아래로'}
                    testID={'route-down-' + pin.id}
                  >
                    <Ionicons
                      name="chevron-down"
                      size={13}
                      color={index === list.length - 1 ? '#5A6B87' : colors.white}
                    />
                  </Pressable>
                  <Pressable
                    style={styles.miniBtn}
                    onPress={() => onRemove(pin.id)}
                    hitSlop={4}
                    accessibilityRole="button"
                    accessibilityLabel={pin.name + ' 빼기'}
                    testID={'route-remove-' + pin.id}
                  >
                    <Ionicons name="close" size={14} color={colors.white} />
                  </Pressable>
                </View>
              </View>
            );
          })}
        </ScrollView>
      ) : (
        <View style={styles.emptyWrap} testID="route-empty">
          <Text style={styles.emptyTitle}>지도에서 장소를 탭하거나 [담기]</Text>
          <Text style={styles.emptySub}>
            저장한 핀을 {ROUTE_MAX}곳까지 담으면 가장 짧은 순서로 코스를 잡아 드려요.
          </Text>
        </View>
      )}

      <Text style={styles.panelTotal} numberOfLines={1} testID="route-total">
        {list.length >= 2 ? routeTotalText(totals || {}) : routeEmptyText(list.length)}
      </Text>

      <View style={styles.actions}>
        <Pressable
          style={({ pressed }) => [
            styles.actionBtn,
            styles.actionGhost,
            optimized && styles.actionGhostDim,
            pressed && styles.actionPressed,
          ]}
          onPress={onOptimize}
          disabled={list.length < 2}
          accessibilityRole="button"
          accessibilityLabel="가장 짧은 순서로 다시 맞추기"
          testID="route-optimize"
        >
          <Ionicons name="swap-vertical" size={14} color={optimized ? '#9FB0C8' : colors.white} />
          <Text style={[styles.actionText, optimized && styles.actionTextDim]}>최적 순서로</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [
            styles.actionBtn,
            styles.actionPrimary,
            list.length < 2 && styles.actionPrimaryDim,
            pressed && styles.actionPressed,
          ]}
          onPress={onCopy}
          disabled={list.length < 2}
          accessibilityRole="button"
          accessibilityLabel="코스 순서 복사"
          testID="route-copy"
        >
          <Ionicons name="copy-outline" size={14} color={colors.white} />
          <Text style={styles.actionText}>코스 복사</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  topWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginHorizontal: 12,
    paddingLeft: 10,
    paddingRight: 8,
    paddingVertical: 8,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(20,31,53,0.97)',
    borderWidth: 1,
    borderColor: colors.navyLine,
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 8,
  },
  topIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: ROUTE_COLOR,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTextWrap: { flex: 1, minWidth: 0 },
  topTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  topTitle: {
    color: colors.white,
    fontSize: 13.5,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  topCount: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 999,
    backgroundColor: 'rgba(13,148,136,0.22)',
    borderWidth: 1,
    borderColor: 'rgba(13,148,136,0.5)',
  },
  topCountText: {
    color: '#5EEAD4',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: -0.1,
  },
  topSub: {
    ...typography.tiny,
    fontSize: 10.5,
    marginTop: 2,
    color: '#9FB0C8',
  },
  topClear: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  topExit: {
    height: 28,
    paddingHorizontal: 10,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  topExitText: {
    color: colors.white,
    fontSize: 11.5,
    fontWeight: '800',
  },

  // ── 아래쪽 패널 ────────────────────────────────────────────
  panel: {
    position: 'absolute',
    left: 12,
    right: 12,
    maxHeight: ROUTE_PANEL_MAX_HEIGHT,
    paddingTop: 6,
    paddingHorizontal: 12,
    paddingBottom: 10,
    borderRadius: radius.xl,
    backgroundColor: 'rgba(20,31,53,0.98)',
    borderWidth: 1,
    borderColor: colors.navyLine,
    shadowColor: '#000',
    shadowOpacity: 0.34,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  handle: {
    alignSelf: 'center',
    width: 38,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.28)',
    marginBottom: 8,
  },
  panelHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  panelTitle: {
    flex: 1,
    minWidth: 0,
    color: colors.white,
    fontSize: 13.5,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  panelTotal: {
    color: '#9FB0C8',
    fontSize: 10.5,
    fontWeight: '700',
    textAlign: 'right',
    marginTop: 2,
    marginBottom: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    height: 24,
    paddingHorizontal: 9,
    borderRadius: 999,
    backgroundColor: ROUTE_COLOR,
  },
  addText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  list: {
    // 남은 높이에서만 스크롤 — 위 헤더·아래 버튼은 늘 보입니다.
    flexGrow: 0,
    flexShrink: 1,
    minHeight: 0,
  },
  listContent: {
    paddingBottom: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 5,
    paddingLeft: 7,
    paddingRight: 5,
    marginBottom: 4,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  badge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: ROUTE_COLOR,
    borderWidth: 2,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '900',
    lineHeight: 13,
  },
  rowText: { flex: 1, minWidth: 0 },
  rowName: {
    color: colors.white,
    fontSize: 12.5,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  rowSub: {
    color: '#9FB0C8',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 1,
  },
  rowMap: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(13,148,136,0.18)',
  },
  rowButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  miniBtn: {
    width: 24,
    height: 24,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  miniBtnOff: {
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  emptyWrap: {
    paddingVertical: 12,
    paddingHorizontal: 2,
  },
  emptyTitle: {
    color: colors.white,
    fontSize: 12.5,
    fontWeight: '800',
  },
  emptySub: {
    color: '#9FB0C8',
    fontSize: 10.5,
    fontWeight: '600',
    marginTop: 3,
    lineHeight: 15,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 36,
    borderRadius: 999,
  },
  actionGhost: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  actionGhostDim: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderColor: 'rgba(255,255,255,0.08)',
  },
  actionPrimary: {
    backgroundColor: ROUTE_COLOR,
  },
  actionPrimaryDim: {
    backgroundColor: 'rgba(13,148,136,0.45)',
  },
  actionPressed: {
    opacity: 0.82,
  },
  actionText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  actionTextDim: {
    color: '#9FB0C8',
  },
  // ── 담을 곳 고르기 (목록) ──────────────────────────────────
  pickerList: {
    padding: 14,
    paddingBottom: 22,
  },
  pickerHint: {
    ...typography.tiny,
    fontSize: 11.5,
    color: '#64748B',
    marginBottom: 10,
  },
  pickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 7,
    borderRadius: radius.lg,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
  },
  pickRowOn: {
    borderColor: ROUTE_COLOR,
    backgroundColor: colors.brandSoft,
  },
  pickRowPressed: {
    opacity: 0.85,
  },
  pickBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
  },
  pickBadgeOn: {
    backgroundColor: ROUTE_COLOR,
  },
  pickBadgeText: {
    color: colors.white,
    fontSize: 11.5,
    fontWeight: '900',
  },
  pickTextWrap: { flex: 1, minWidth: 0 },
  pickName: {
    color: colors.text,
    fontSize: 13.5,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  pickMeta: {
    ...typography.tiny,
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  pickerFooter: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 14,
  },
  pickerDone: {
    height: 44,
    borderRadius: 999,
    backgroundColor: ROUTE_COLOR,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerDoneText: {
    color: colors.white,
    fontSize: 13.5,
    fontWeight: '800',
  },
});

/**
 * 코스에 담을 곳 고르기 — 지도에서 18px 핀을 정확히 누르기 어려울 때를 위한 **이름 목록**.
 * (지도 탭·목록 선택 둘 다 같은 `toggleRoutePin` 을 쓰므로 담긴 순서·자동 정렬이 똑같습니다)
 */
export function RoutePickerSheet({ visible = false, pins = [], selectedIds = [], max = ROUTE_MAX, onToggle, onClose }) {
  const list = Array.isArray(pins) ? pins : [];
  const ids = (Array.isArray(selectedIds) ? selectedIds : []).map((id) => String(id));
  const selected = new Set(ids);
  const full = ids.length >= max;
  return (
    <LayerSheet
      visible={visible}
      onClose={onClose}
      icon="add"
      title="코스에 담을 곳"
      closeLabel="담기 닫기"
      height="66%"
      overlayTestID="route-picker-overlay"
      testID="route-picker"
      headerTestID="route-picker-header"
      closeTestID="route-picker-close"
      zIndex={50}
      footer={
        <View style={styles.pickerFooter}>
          <Pressable
            style={({ pressed }) => [styles.pickerDone, pressed && styles.actionPressed]}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="담기 완료"
            testID="route-picker-done"
          >
            <Text style={styles.pickerDoneText}>완료 · {ids.length}곳 담음</Text>
          </Pressable>
        </View>
      }
    >
      <ScrollView contentContainerStyle={styles.pickerList} testID="route-picker-list">
        <Text style={styles.pickerHint}>
          {full
            ? max + '곳을 모두 담았어요 · 하나를 빼야 더 담을 수 있어요'
            : '눌러서 담기 · ' + ids.length + ' / ' + max + '곳'}
        </Text>
        {list.map((pin) => {
          const on = selected.has(String(pin.id));
          const order = on ? ids.indexOf(String(pin.id)) + 1 : 0;
          return (
            <Pressable
              key={String(pin.id)}
              style={({ pressed }) => [styles.pickRow, on && styles.pickRowOn, pressed && styles.pickRowPressed]}
              onPress={() => onToggle(pin.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={(on ? '빼기 ' : '담기 ') + pin.name}
              testID={'route-picker-row-' + pin.id}
            >
              <View style={[styles.pickBadge, on && styles.pickBadgeOn]}>
                {on ? (
                  <Text style={styles.pickBadgeText}>{order}</Text>
                ) : (
                  <Ionicons name="add" size={13} color="#64748B" />
                )}
              </View>
              <View style={styles.pickTextWrap}>
                <Text style={styles.pickName} numberOfLines={1}>
                  {pin.name || '이름 없는 장소'}
                </Text>
                <Text style={styles.pickMeta} numberOfLines={1}>
                  {[pin.category, pin.area].filter(Boolean).join(' · ')}
                </Text>
              </View>
              <Ionicons
                name={on ? 'checkmark-circle' : 'ellipse-outline'}
                size={18}
                color={on ? ROUTE_COLOR : '#CBD5E1'}
              />
            </Pressable>
          );
        })}
        {!list.length ? <Text style={styles.pickerHint}>좌표가 있는 저장 핀이 없어요</Text> : null}
      </ScrollView>
    </LayerSheet>
  );
}

export default RoutePanel;
