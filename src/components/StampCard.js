/**
 * src/components/StampCard.js — v2.51.0 「동네 정복 스탬프」 카드
 * ─────────────────────────────────────────────────────────────
 * 컬렉션 탭 맨 위에 붙는 카드. 저장한 핀을 동네별로 묶어 뱃지로 보여 줍니다.
 *
 *   · 접힌 상태 : 요약 한 줄 + 달성률 막대 + 많이 간 동네 3곳
 *   · [전체 보기] : 모든 동네를 3열 격자로 (정복한 동네 → 많이 간 동네 순)
 *   · 핀이 없으면 안내 한 줄만 (빈 화면에서 카드가 크게 자리 차지하지 않게)
 *
 * 계산은 `src/utils/stamps.js` 가 하고, 이 컴포넌트는 그리기만 합니다.
 */
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText as Text } from './AppText';
import { Ionicons } from '@expo/vector-icons';
import { buildStampBook, stampSummaryLine } from '../utils/stamps';
import { colors, radius } from '../theme';

const COLLAPSED_COUNT = 3;

function StampTile({ area }) {
  const locked = area.visited === 0;
  const conquered = area.conquered;
  return (
    <View
      style={[styles.tile, conquered && styles.tileConquered, locked && styles.tileLocked]}
      testID={'stamp-tile-' + area.key}
    >
      <Text style={[styles.tileEmoji, locked && styles.tileEmojiLocked]}>{area.emoji}</Text>
      <Text style={[styles.tileLabel, locked && styles.tileLabelLocked]} numberOfLines={1}>
        {area.label}
      </Text>
      <Text style={[styles.tileCount, conquered && styles.tileCountConquered]}>
        {area.visited}/{area.total}
      </Text>
      <View style={styles.tileBar}>
        <View
          style={[
            styles.tileBarFill,
            { width: Math.max(0, Math.min(100, area.rate)) + '%' },
            conquered && styles.tileBarFillConquered,
          ]}
        />
      </View>
    </View>
  );
}

export default function StampCard({ pins = [] }) {
  const book = useMemo(() => buildStampBook(pins), [pins]);
  const [expanded, setExpanded] = useState(false);

  // 저장한 곳이 없으면 카드 대신 한 줄 안내 (탭 첫 화면이 비어 보이지 않게)
  if (!book.total) {
    return (
      <View style={styles.emptyCard} testID="stamp-card-empty">
        <Text style={styles.emptyEmoji}>🏅</Text>
        <View style={styles.emptyText}>
          <Text style={styles.emptyTitle}>동네 정복 스탬프</Text>
          <Text style={styles.emptySub}>저장한 곳이 생기면 동네별로 모아 드려요</Text>
        </View>
      </View>
    );
  }

  const shown = expanded ? book.areas : book.areas.slice(0, COLLAPSED_COUNT);
  const hidden = book.areas.length - shown.length;

  return (
    <View style={styles.card} testID="stamp-card">
      <View style={styles.head}>
        <View style={styles.headLeft}>
          <Text style={styles.headEmoji}>{book.overall.emoji}</Text>
          <View>
            <Text style={styles.title}>동네 정복 스탬프</Text>
            <Text style={styles.summary} numberOfLines={1}>
              {stampSummaryLine(book)}
            </Text>
          </View>
        </View>
        <Pressable
          style={styles.moreBtn}
          onPress={() => setExpanded((v) => !v)}
          accessibilityRole="button"
          accessibilityLabel={expanded ? '동네 정복 스탬프 접기' : '동네 정복 스탬프 전체 보기'}
          testID="stamp-expand"
        >
          <Text style={styles.moreText}>{expanded ? '접기' : '전체 보기'}</Text>
          <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={13} color={colors.brandDark} />
        </Pressable>
      </View>

      <View style={styles.progressRow}>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: book.rate + '%' }]} />
        </View>
        <Text style={styles.progressText}>{book.rate}%</Text>
      </View>
      <View style={styles.metaRow}>
        <Text style={styles.metaText}>
          {book.areaCount}개 동네 · {book.total}곳 중 {book.visited}곳 가봄
        </Text>
        {book.conqueredCount > 0 ? (
          <Text style={styles.metaConquered}>🏅 정복 {book.conqueredCount}곳</Text>
        ) : null}
      </View>

      <View style={styles.tiles}>{shown.map((area) => <StampTile key={area.key} area={area} />)}</View>

      {hidden > 0 ? (
        <Pressable
          style={styles.hiddenRow}
          onPress={() => setExpanded(true)}
          accessibilityRole="button"
          testID="stamp-show-rest"
        >
          <Text style={styles.hiddenText}>동네 {hidden}곳 더 보기</Text>
          <Ionicons name="chevron-forward" size={13} color={colors.textMuted} />
        </Pressable>
      ) : null}
      {expanded && book.areas.length > COLLAPSED_COUNT ? (
        <Text style={styles.footNote}>정복한 동네부터, 많이 간 동네 순서로 보여 드려요</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 2,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    borderRadius: 18,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
  },
  head: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  headLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: 8 },
  headEmoji: { fontSize: 20, marginRight: 8 },
  title: { fontSize: 15, fontWeight: '700', color: colors.text },
  summary: { marginTop: 2, fontSize: 11.5, color: colors.textSub },
  moreBtn: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4, paddingLeft: 8 },
  moreText: { fontSize: 11.5, fontWeight: '700', color: colors.brandDark, marginRight: 2 },

  progressRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  progressBar: {
    flex: 1,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.brandSoft,
    overflow: 'hidden',
  },
  progressFill: { height: 7, borderRadius: 4, backgroundColor: colors.brand },
  progressText: { marginLeft: 8, fontSize: 11.5, fontWeight: '700', color: colors.brandDark },

  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 },
  metaText: { fontSize: 11, color: colors.textMuted },
  metaConquered: { fontSize: 11, fontWeight: '700', color: colors.visitDark },

  tiles: { flexDirection: 'row', marginTop: 12, gap: 8 },
  tile: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
    backgroundColor: colors.card,
  },
  tileConquered: { borderColor: colors.visitLine, backgroundColor: colors.visitSoft },
  tileLocked: { backgroundColor: colors.lineSoft, borderColor: colors.line },
  tileEmoji: { fontSize: 18 },
  tileEmojiLocked: { opacity: 0.55 },
  tileLabel: { marginTop: 4, fontSize: 11.5, fontWeight: '700', color: colors.text },
  tileLabelLocked: { color: colors.textMuted },
  tileCount: { marginTop: 1, fontSize: 10.5, color: colors.textSub },
  tileCountConquered: { color: colors.visitDark, fontWeight: '700' },
  tileBar: {
    marginTop: 6,
    width: '100%',
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.lineSoft,
    overflow: 'hidden',
  },
  tileBarFill: { height: 4, borderRadius: 2, backgroundColor: colors.brand },
  tileBarFillConquered: { backgroundColor: colors.visit },

  hiddenRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  hiddenText: { fontSize: 11.5, color: colors.textMuted, marginRight: 2 },
  footNote: { marginTop: 10, fontSize: 10.5, color: colors.textMuted },

  emptyCard: {
    marginTop: 2,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    flexDirection: 'row',
    alignItems: 'center',
  },
  emptyEmoji: { fontSize: 20, marginRight: 10 },
  emptyText: { flex: 1 },
  emptyTitle: { fontSize: 14.5, fontWeight: '700', color: colors.text },
  emptySub: { marginTop: 2, fontSize: 11.5, color: colors.textSub },
});
