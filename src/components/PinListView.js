/**
 * src/components/PinListView.js — v2.5
 * ─────────────────────────────────────────────────────────────
 * 📋 목록 보기 — 지도 ↔ 목록 전환의 '목록' 쪽 화면.
 *
 *   · 위에서부터 검색창 · 분류 칩 · ✅ 방문 상태 필터 · (몇 곳 · 가까운 순/최신순) 요약
 *   · 현재 분류 필터 **AND** 검색어 **AND** 방문 상태에 맞는 핀만, **내 위치가 있으면 가까운 순,
 *     없으면 최신순** 카드 목록으로 (정렬 규칙은 utils/searchPins.js)
 *   · 각 행 = 분류 색 점 + 분류 배지 + 가게 이름 + 지역/주소 + 내 위치와의 거리
 *   · v2.10 — 가봤어요 핀은 `✓ 방문완료` 배지, 메모가 있으면 한 줄 미리보기
 *   · v2.49.0 — 📷 **원본 썸네일**(46px)이 행 왼쪽에 서고(그림이 없으면 분류 아이콘 타일),
 *     📖 로그북에 기록이 있으면 `📖 2회 방문 · 최근 12.14 · 연인` 한 줄이 붙습니다.
 *     방문 상태 칩에도 `📖 로그북` 이 더해져 **기록을 남긴 곳만** 모아 볼 수 있습니다.
 *   · 행을 누르면 그 핀의 상세 시트가 열립니다 (지도로 돌아가지 않아도 됨)
 *   · 검색 결과가 없으면 빈 상태 안내 ([검색어 지우기])
 *   · v2.19.1 — 지도의 `☰ 목록` 버튼으로 열리면 **내 정보·돋보기·알림 모음과 같은 레이어 팝업**
 *     (LayerSheet) 안에 들어갑니다. 그때는 `embedded` 로 전체 화면을 차지하지 않고
 *     시트 본문을 채웁니다.
 *   · v2.24.0 — 헤더 안의 `지도 보기` 버튼을 없앴습니다. 시트 헤더 ✕ 나 바깥 탭으로 닫으면
 *     바로 지도로 돌아가므로 같은 일을 하는 버튼이 두 개였습니다.
 */
import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText as Text } from './AppText';
import { Ionicons } from '@expo/vector-icons';
import FilterChips from './FilterChips';
import VisitFilterChips from './VisitFilterChips';
import PinSearchBar from './PinSearchBar';
import { colors, cardShadow, radius, tabBar, typography } from '../theme';
// v2.49.0 — 📷 원본 썸네일 · 📖 로그북 미리보기
import { categoryIconName, thumbnailUrlFor } from '../utils/pinMedia';
import { deriveAutoTags } from '../utils/pinTags';
import { normalizeVisitLog, visitSummary } from '../utils/visitLog';
import {
  categoryTextColor,
  categoryTint,
  getCategoryColor,
  mapLegacyCategory,
} from '../utils/categories';
import { pinDistanceMeters } from '../utils/pins';
import { listSortLabel, sortPinsForList, usableOrigin, VISIT_DONE, VISIT_LOGBOOK, VISIT_TODO } from '../utils/searchPins';
import { formatDistance } from '../services/location';
// v2.36.0 — 목록 보기 레이어 팝업: 본문 스크롤이 맨 위일 때 헤더처럼 아래로 당겨 닫기
import { useSheetBodyScroll } from './useSheetSwipeDismiss';

/**
 * v2.49.0 — 📷 목록 행의 원본 썸네일 (46px).
 *   · 그림이 없거나 주소가 깨졌으면 분류 색 틴트 타일 + 분류 아이콘 (빈 회색 상자 방지)
 */
function PinRowThumb({ pin, color, categories }) {
  const [broken, setBroken] = useState(false);
  const uri = broken ? '' : thumbnailUrlFor(pin);
  return (
    <View style={[styles.thumb, { borderColor: color + '55' }]} testID={'pin-thumb-' + pin.id}>
      {uri ? (
        <Image
          source={{ uri }}
          style={styles.thumbImage}
          resizeMode="cover"
          onError={() => setBroken(true)}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <View style={[styles.thumbFallback, { backgroundColor: categoryTint(pin.category, categories, 0.14) }]}>
          <Ionicons name={categoryIconName(pin.category)} size={17} color={color} />
        </View>
      )}
    </View>
  );
}

export default function PinListView({
  pins = [],
  query = '',
  onQueryChange,
  onClearQuery,
  filter,
  onChangeFilter,
  counts,
  visitFilter = '전체',
  onChangeVisitFilter,
  visitCounts = null,
  categories,
  myCoords = null,
  onSelectPin,
  onOpenPin,
  onGoPaste,
  // v2.19.1 — 레이어 팝업(LayerSheet) 본문으로 들어갈 때 true (전체 화면 absoluteFill 아님)
  embedded = false,
  // v2.42 — 아래 안전 영역(홈 인디케이터)만큼 목록 끝 여백을 더합니다
  bottomLift = 0,
}) {
  // v2.36.0 — 레이어 팝업 안이면 스크롤 위치를 시트에 알려 줍니다 (밖이면 빈 객체)
  const sheetScroll = useSheetBodyScroll();
  const origin = usableOrigin(myCoords);
  const rows = useMemo(() => sortPinsForList(pins, myCoords), [pins, myCoords]);
  const sortLabel = listSortLabel(myCoords);
  const keyword = String(query || '').trim();
  const total = Array.isArray(pins) ? pins.length : 0;

  const summary = keyword
    ? "'" + keyword + "' 검색 · " + rows.length + '곳'
    : rows.length + '곳 · ' + sortLabel;

  return (
    <View style={embedded ? styles.rootEmbedded : styles.root}>
      <View style={styles.header}>
        <PinSearchBar value={query} onChange={onQueryChange} onClear={onClearQuery} />
        <View style={styles.chipWrap}>
          <FilterChips
            value={filter}
            onChange={onChangeFilter}
            counts={counts}
            categories={categories}
          />
        </View>
        {/* v2.10 — ✅ 방문 상태 필터 (전체 · 미방문 · 가봤어요)
            v2.37.0 — 목록에서는 분류 줄의 `전체 N` 과 겹치지 않게 '전체' 칩을 빼고
              `방문` 머리말 + `안 가본 곳 N` / `✓ 가본 곳 N` 두 칩만 둡니다.
              켜진 칩을 한 번 더 누르면 전체로 돌아가고, 그 안내도 옆에 보입니다. */}
        <View style={styles.visitWrap}>
          <VisitFilterChips
            value={visitFilter}
            onChange={onChangeVisitFilter}
            counts={visitCounts}
            onDark={false}
            showAll={false}
            showLogbook
            rowLabel="방문"
          />
        </View>
        <View style={styles.metaRow} testID="pin-list-meta">
          <Text style={styles.metaText} numberOfLines={1}>
            {summary}
          </Text>
        </View>
      </View>

      {rows.length > 0 ? (
        <ScrollView
          style={styles.scroll}
          {...sheetScroll}
          contentContainerStyle={[styles.scrollBody, embedded && styles.scrollBodyEmbedded,
            // v2.42 — 앱이 화면 끝까지 그리므로 홈 인디케이터만큼 더 비웁니다.
            bottomLift ? { paddingBottom: (embedded ? 20 : 28 + tabBar.floatTop) + bottomLift } : null,
          ]}
          showsVerticalScrollIndicator={false}
        >
          {rows.map((pin) => {
            const color = getCategoryColor(pin.category, categories);
            const category = mapLegacyCategory(pin.category) || '맛집';
            const distance = origin ? pinDistanceMeters(origin, pin) : null;
            const place = [pin.area, pin.address].filter(Boolean).join(' · ');
            const tags = Array.isArray(pin.menuTags) ? pin.menuTags.slice(0, 3) : [];
            const visited = pin.visited === true;
            const memo = String(pin.memo || '').trim();
            // v2.49.0 — ✨ 자동 태그가 먼저, 그 뒤에 추출된 메뉴 태그 (최대 3개 · 중복 없음)
            const rowTags = deriveAutoTags(pin, { max: 2 })
              .concat(tags)
              .filter((tag, index, list) => list.indexOf(tag) === index)
              .slice(0, 3);
            // v2.49.0 — 📖 로그북 요약 (최근 방문 + 그날 누구와)
            const log = normalizeVisitLog(pin.visits);
            const visitInfo = visitSummary(log);
            const latestCompanion = log.length ? String(log[0].companion || '') : '';
            return (
              <Pressable
                key={pin.id}
                style={styles.row}
                onPress={() => {
                  // v2.6 — 지도로 돌아가 그 핀을 확대하고 상세 시트를 엽니다 (onOpenPin)
                  if (typeof onOpenPin === 'function') onOpenPin(pin);
                  else if (typeof onSelectPin === 'function') onSelectPin(pin.id);
                }}
                accessibilityRole="button"
                accessibilityLabel={pin.name + ', ' + category + (place ? ', ' + place : '')}
                testID={'pin-row-' + pin.id}
              >
                <View style={[styles.colorBar, { backgroundColor: color }]} testID={'pin-dot-' + pin.id} />
                <PinRowThumb pin={pin} color={color} categories={categories} />
                <View style={styles.rowBody}>
                  <View style={styles.rowTop}>
                    <Text style={styles.name} numberOfLines={1}>
                      {pin.name}
                    </Text>
                    {distance != null && Number.isFinite(distance) ? (
                      <Text style={styles.distance}>{formatDistance(distance)}</Text>
                    ) : null}
                  </View>
                  <View style={styles.rowBottom}>
                    <View
                      style={[styles.badge, { backgroundColor: categoryTint(pin.category, categories, 0.14) }]}
                    >
                      <Text
                        style={[styles.badgeText, { color: categoryTextColor(pin.category, categories) }]}
                        numberOfLines={1}
                      >
                        {category}
                      </Text>
                    </View>
                    {/* v2.10 — ✅ 가봤어요 핀은 초록 배지로 한눈에 */}
                    {visited && (
                      <View style={styles.visitBadge} testID={'pin-visited-badge-' + pin.id}>
                        <Text style={styles.visitBadgeText}>✓ 방문완료</Text>
                      </View>
                    )}
                    <Text style={styles.place} numberOfLines={1}>
                      {place || '위치 정보 없음'}
                    </Text>
                  </View>
                  {/* v2.49.0 — 행 태그 = ✨ 자동 태그(분위기·테마) + 추출된 메뉴 태그 (최대 3개, # 붙임) */}
                  {rowTags.length > 0 && (
                    <Text style={styles.tags} numberOfLines={1} testID={'pin-tags-' + pin.id}>
                      {rowTags.map((tag) => '#' + tag).join('  ')}
                    </Text>
                  )}
                  {/* v2.49.0 — 📖 로그북 미리보기 (최근 방문·횟수·그날 누구와) */}
                  {visitInfo.count > 0 && (
                    <View style={styles.logbookLine} testID={'pin-logbook-preview-' + pin.id}>
                      <Text style={styles.logbookText} numberOfLines={1}>
                        {'📖 ' + visitInfo.line}
                      </Text>
                      {!!latestCompanion && (
                        <View style={styles.logbookChip}>
                          <Text style={styles.logbookChipText}>{latestCompanion}</Text>
                        </View>
                      )}
                    </View>
                  )}
                  {/* v2.10 — 📝 한줄 메모 미리보기 */}
                  {!!memo && (
                    <Text style={styles.memo} numberOfLines={1} testID={'pin-memo-preview-' + pin.id}>
                      {'📝 ' + memo}
                    </Text>
                  )}
                </View>
                <Ionicons name="chevron-forward" size={15} color={colors.textMuted} />
              </Pressable>
            );
          })}
        </ScrollView>
      ) : (
        <View style={styles.emptyWrap}>
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <Ionicons name={keyword ? 'search' : 'document-text-outline'} size={20} color={colors.brand} />
            </View>
            <Text style={styles.emptyTitle}>
              {keyword
                ? '검색 결과가 없어요'
                : total === 0
                ? '아직 저장한 핀이 없어요'
                : visitFilter === VISIT_DONE
                ? '아직 가본 곳이 없어요'
                : visitFilter === VISIT_LOGBOOK
                ? '아직 로그북 기록이 없어요'
                : visitFilter === VISIT_TODO
                ? '안 가본 곳이 남아 있지 않아요'
                : '조건에 맞는 핀이 없어요'}
            </Text>
            <Text style={styles.emptySub}>
              {keyword
                ? "'" + keyword + "' 와 맞는 핀이 없어요. 다른 낱말로 찾아보세요."
                : total === 0
                ? '릴스 링크 하나면 3초 만에 핀이 꽂힙니다.'
                : visitFilter === VISIT_DONE
                ? '가본 곳은 상세 시트에서 [가봤어요]를 누르면 여기 모입니다.'
                : visitFilter === VISIT_LOGBOOK
                ? '다녀온 곳 상세에서 [방문 기록 남기기]를 누르면 여기에 쌓여요.'
                : visitFilter === VISIT_TODO
                ? '저장한 곳을 모두 다녀오셨네요. 전체로 보면 한눈에 볼 수 있어요.'
                : '다른 분류를 골라 보세요.'}
            </Text>
            {keyword ? (
              <Pressable
                style={styles.emptyBtn}
                onPress={() => {
                  if (typeof onClearQuery === 'function') onClearQuery();
                }}
                accessibilityRole="button"
                accessibilityLabel="검색어 지우기"
              >
                <Ionicons name="close" size={14} color={colors.white} />
                <Text style={styles.emptyBtnText}>검색어 지우기</Text>
              </Pressable>
            ) : total === 0 && typeof onGoPaste === 'function' ? (
              <Pressable style={styles.emptyBtn} onPress={onGoPaste} accessibilityRole="button">
                <Ionicons name="link-outline" size={14} color={colors.white} />
                <Text style={styles.emptyBtnText}>링크 붙여넣으러 가기</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.bg,
  },
  // v2.19.1 — 레이어 팝업(LayerSheet) 본문일 때: 시트 안을 그대로 채웁니다.
  rootEmbedded: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    paddingTop: 8,
    paddingBottom: 6,
    backgroundColor: colors.bg,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  chipWrap: {
    marginTop: 8,
  },
  visitWrap: {
    marginTop: 6,
  },
  visitBadge: {
    backgroundColor: colors.visitSoft,
    borderWidth: 1,
    borderColor: colors.visitLine,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  visitBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: colors.visitDark,
  },
  memo: {
    ...typography.tiny,
    fontSize: 10.5,
    color: colors.textSub,
    fontWeight: '600',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  metaText: {
    flex: 1,
    color: colors.textSub,
    fontSize: 11.5,
    fontWeight: '700',
  },
  scroll: {
    flex: 1,
  },
  scrollBody: {
    paddingHorizontal: 12,
    paddingTop: 10,
    // v2.18 — 플로팅 탭바(floatTop 70px) 아래로 마지막 카드가 가리지 않게 여유를 둡니다.
    paddingBottom: 28 + tabBar.floatTop,
    gap: 8,
  },
  // v2.19.1 — 시트 안에서는 탭바가 이미 시트 밖(아래)에 있어 여백을 줄입니다.
  scrollBodyEmbedded: {
    paddingBottom: 20,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 12,
    paddingVertical: 11,
    ...cardShadow,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  // v2.49.0 — 행 왼쪽 분류 색 띠 (예전 점을 띠로 — 썸네일과 나란히 서도 깔끔하게)
  colorBar: {
    width: 4,
    alignSelf: 'stretch',
    borderRadius: 2,
  },
  // v2.49.0 — 📷 원본 썸네일 타일
  thumb: {
    width: 46,
    height: 46,
    borderRadius: 10,
    borderWidth: 1.5,
    overflow: 'hidden',
    backgroundColor: colors.lineSoft,
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  thumbFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // v2.49.0 — 📖 로그북 미리보기
  logbookLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  logbookText: {
    flexShrink: 1,
    fontSize: 10.5,
    fontWeight: '800',
    color: colors.visitDark,
  },
  logbookChip: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 999,
    backgroundColor: colors.visitSoft,
    borderWidth: 1,
    borderColor: colors.visitLine,
  },
  logbookChipText: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.visitDark,
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    flex: 1,
    minWidth: 0,
    color: colors.text,
    fontSize: 14.5,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  distance: {
    color: colors.brandDark,
    fontSize: 11.5,
    fontWeight: '800',
  },
  rowBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  place: {
    flex: 1,
    minWidth: 0,
    ...typography.tiny,
    fontSize: 10.5,
  },
  tags: {
    ...typography.tiny,
    fontSize: 10,
    color: colors.textMuted,
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  emptyCard: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 22,
    paddingHorizontal: 18,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    maxWidth: 320,
  },
  emptyIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  emptyTitle: {
    ...typography.h3,
    fontSize: 15,
  },
  emptySub: {
    ...typography.sub,
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
  },
  emptyBtn: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.brand,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: radius.md,
  },
  emptyBtnText: {
    color: colors.white,
    fontSize: 12.5,
    fontWeight: '800',
  },
});
