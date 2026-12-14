/**
 * src/components/BoardSheet.js — v2.50.0 🤝 공동 보드 · 🗳️ 맛집 투표
 * ─────────────────────────────────────────────────────────────
 * 한 컴포넌트를 두 곳이 같이 씁니다.
 *   · 컬렉션 탭 → 내가 만든(또는 참여 중인) 공동 보드를 열면
 *   · `?board=CODE` 링크·코드로 들어온 사람이 참여하면
 *
 * 틀은 다른 레이어 팝업과 **같은 LayerSheet**(높이 86% · 딤 · 다크 차콜 헤더)입니다.
 *   · 위쪽: 참여 코드 + [복사] [공유] · `N곳 · 투표 M표 · N명 참여` + [새로고침]
 *   · 내 닉네임 — 한 번 적으면 기억하고, 이 이름으로 표가 보입니다
 *   · 🗳️ 장소 목록 — **득표 많은 순**, 1위에 👑·`1위` 배지, 오른쪽 [👍 N] 을 눌러 투표/취소
 *   · ＋ 내 핀에서 장소 더 담기 (보드에 장소를 늘림 — 표는 그대로)
 *   · 발끝: [내 지도에 담기] · [상위 득표로 코스] (2곳 이상 득표했을 때)
 *
 * 서버 저장 여부는 App 이 정합니다 — 이 파일은 보여 주고 요청만 합니다.
 */
import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText as Text, AppTextInput as TextInput } from './AppText';
import { Ionicons } from '@expo/vector-icons';
import LayerSheet from './LayerSheet';
import { useSheetBodyScroll } from './useSheetSwipeDismiss';
import {
  BOARD_NICK_MAX,
  boardSummary,
  boardTopKeys,
  boardVoteRows,
  boardVoteTotal,
} from '../utils/boards';
import { colors, radius, typography } from '../theme';

export default function BoardSheet({
  visible = false,
  board = null,
  voterId = '',
  nick = '',
  onClose,
  onNickChange,
  onVote,
  onCopyCode,
  onShare,
  onRefresh,
  onImport,
  onCourse,
  onAddPlace,
  onPublish,
  onRemove,
  myPins = [],
  pendingKey = '',
  busy = false,
  message = '',
  testID = 'board-sheet',
}) {
  const sheetScroll = useSheetBodyScroll();
  const [addOpen, setAddOpen] = useState(false);

  const rows = useMemo(() => (board ? boardVoteRows(board, voterId) : []), [board, voterId]);
  const topKeys = useMemo(() => (board ? boardTopKeys(board) : []), [board]);
  const total = board ? boardVoteTotal(board) : 0;

  const toggleAdd = useCallback(() => setAddOpen((open) => !open), []);

  if (!visible || !board) return null;

  return (
    <LayerSheet
      visible
      onClose={onClose}
      icon="people"
      title={(board.emoji ? board.emoji + ' ' : '') + board.title}
      titleTestID={testID + '-title'}
      testID={testID}
      overlayTestID={testID + '-overlay'}
      closeTestID={testID + '-close'}
      zIndex={47}
      footer={
        <View style={styles.footer}>
          <View style={styles.footerRow}>
            <Pressable
              style={[styles.footerBtn, styles.footerGhost]}
              onPress={() => onImport && onImport(board)}
              accessibilityRole="button"
              accessibilityLabel="보드 장소를 내 지도에 담기"
              testID={testID + '-import'}
            >
              <Ionicons name="download-outline" size={16} color={colors.text} />
              <Text style={styles.footerGhostText}>내 지도에 담기</Text>
            </Pressable>
            <Pressable
              style={[styles.footerBtn, styles.footerPrimary, !topKeys.length && styles.footerOff]}
              onPress={() => topKeys.length && onCourse && onCourse(board)}
              disabled={!topKeys.length}
              accessibilityRole="button"
              accessibilityLabel="상위 득표 장소로 코스 짜기"
              accessibilityState={{ disabled: !topKeys.length }}
              testID={testID + '-course'}
            >
              <Ionicons name="navigate-outline" size={16} color={colors.white} />
              <Text style={styles.footerPrimaryText}>상위 득표로 코스</Text>
            </Pressable>
          </View>
          <Text style={styles.footerHint} testID={testID + '-course-hint'}>
            {topKeys.length
              ? '득표 상위 ' + topKeys.length + '곳으로 동선을 짜요'
              : '표가 2곳 이상 모이면 코스를 제안해요'}
          </Text>
        </View>
      }
    >
      <ScrollView {...sheetScroll} contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {!board.shareId ? (
          <View style={styles.offlineCard} testID={testID + '-offline'}>
            <Ionicons name="cloud-offline-outline" size={16} color="#B45309" />
            <View style={styles.offlineBody}>
              <Text style={styles.offlineTitle}>아직 이 기기에만 있어요</Text>
              <Text style={styles.offlineSub}>링크로 친구를 부르려면 한 번 더 올려야 해요.</Text>
            </View>
            <Pressable
              style={styles.publishBtn}
              onPress={() => onPublish && onPublish(board)}
              accessibilityRole="button"
              accessibilityLabel="보드를 서버에 올리기"
              testID={testID + '-publish'}
            >
              <Text style={styles.publishText}>{busy ? '올리는 중…' : '다시 올리기'}</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.codeCard} testID={testID + '-code-card'}>
          <View style={styles.codeBody}>
            <Text style={styles.codeLabel}>참여 코드</Text>
            <Text style={styles.code} testID={testID + '-code'}>
              {board.code || '— — — — — —'}
            </Text>
            <Text style={styles.codeHint}>친구에게 불러 주거나 링크를 보내세요</Text>
          </View>
          <View style={styles.codeActions}>
            <Pressable
              style={styles.codeBtn}
              onPress={() => onCopyCode && onCopyCode(board)}
              accessibilityRole="button"
              accessibilityLabel="참여 코드 복사"
              testID={testID + '-copy'}
            >
              <Ionicons name="copy-outline" size={15} color={colors.textSub} />
              <Text style={styles.codeBtnText}>복사</Text>
            </Pressable>
            <Pressable
              style={[styles.codeBtn, styles.codeBtnPrimary]}
              onPress={() => onShare && onShare(board)}
              accessibilityRole="button"
              accessibilityLabel="보드 링크 공유"
              testID={testID + '-share'}
            >
              <Ionicons name="share-social-outline" size={15} color={colors.white} />
              <Text style={styles.codeBtnPrimaryText}>공유</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.summaryRow}>
          <Text style={styles.summary} numberOfLines={1} testID={testID + '-summary'}>
            {boardSummary(board)}
          </Text>
          <Pressable
            style={styles.refreshBtn}
            onPress={() => onRefresh && onRefresh(board)}
            accessibilityRole="button"
            accessibilityLabel="보드 새로고침"
            testID={testID + '-refresh'}
          >
            <Ionicons name="refresh" size={13} color={colors.brandDark} />
            <Text style={styles.refreshText}>{busy ? '불러오는 중…' : '새로고침'}</Text>
          </Pressable>
        </View>

        {!!message && (
          <Text style={styles.message} testID={testID + '-message'}>
            {message}
          </Text>
        )}

        <View style={styles.nickCard}>
          <Text style={styles.nickLabel}>내 닉네임</Text>
          <TextInput
            style={styles.nickInput}
            value={nick}
            onChangeText={(text) => onNickChange && onNickChange(text)}
            placeholder="예: 희연"
            placeholderTextColor={colors.textMuted}
            maxLength={BOARD_NICK_MAX}
            autoCorrect={false}
            returnKeyType="done"
            accessibilityLabel="투표 닉네임"
            testID={testID + '-nick'}
          />
          <Text style={styles.nickHint}>투표할 때 이 이름이 보여요 · 한 번 적으면 기억해요</Text>
        </View>

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>맛집 투표</Text>
          <Text style={styles.sectionCount} testID={testID + '-vote-total'}>
            {total + '표'}
          </Text>
        </View>
        <Text style={styles.sectionSub}>👍 가고 싶은 곳에 한 표 · 다시 누르면 취소돼요</Text>

        {rows.map((row) => (
          <View key={row.key} style={[styles.row, row.top && styles.rowTop]} testID={testID + '-place-' + row.key}>
            <View style={[styles.rank, row.top && styles.rankTop]}>
              <Text style={[styles.rankText, row.top && styles.rankTextTop]} testID={testID + '-rank-' + row.key}>
                {row.top ? '👑' : row.rank}
              </Text>
            </View>
            <View style={styles.rowBody}>
              <View style={styles.nameRow}>
                <Text style={styles.name} numberOfLines={1} testID={testID + '-name-' + row.key}>
                  {row.place.name}
                </Text>
                {row.top ? (
                  <Text style={styles.topBadge} testID={testID + '-top-' + row.key}>
                    1위
                  </Text>
                ) : null}
              </View>
              <Text style={styles.meta} numberOfLines={1}>
                {[row.place.category, row.place.area].filter(Boolean).join(' · ') || '분류 없음'}
              </Text>
              {row.voters.length ? (
                <Text style={styles.voters} numberOfLines={1} testID={testID + '-voters-' + row.key}>
                  👍 {row.voters.slice(0, 3).join(' · ')}
                  {row.voters.length > 3 ? ' +' + (row.voters.length - 3) : ''}
                </Text>
              ) : (
                <Text style={styles.votersEmpty} testID={testID + '-voters-' + row.key}>
                  아직 표가 없어요
                </Text>
              )}
            </View>
            <Pressable
              style={[styles.voteBtn, row.mine && styles.voteBtnMine]}
              onPress={() => onVote && onVote(row.key)}
              accessibilityRole="button"
              accessibilityState={{ selected: row.mine }}
              accessibilityLabel={row.place.name + (row.mine ? ' 투표 취소' : ' 가고 싶어요 한 표')}
              testID={testID + '-vote-' + row.key}
            >
              <Text style={[styles.voteCount, row.mine && styles.voteCountMine]} testID={testID + '-count-' + row.key}>
                {pendingKey === row.key ? '…' : row.count}
              </Text>
              <Text style={[styles.voteLabel, row.mine && styles.voteLabelMine]}>👍</Text>
            </Pressable>
          </View>
        ))}

        {myPins.length ? (
          <View style={styles.addCard} testID={testID + '-add-card'}>
            <Pressable
              style={styles.addToggle}
              onPress={toggleAdd}
              accessibilityRole="button"
              accessibilityState={{ expanded: addOpen }}
              accessibilityLabel="내 핀에서 장소 더 담기"
              testID={testID + '-add-toggle'}
            >
              <Ionicons name={addOpen ? 'remove' : 'add'} size={15} color={colors.brandDark} />
              <Text style={styles.addToggleText}>내 핀에서 장소 더 담기</Text>
            </Pressable>
            {addOpen ? (
              <View style={styles.addList}>
                {myPins.map((pin) => {
                  const already = rows.some((row) => row.place.name === String(pin.name || '').trim());
                  return (
                    <Pressable
                      key={pin.id}
                      style={styles.addRow}
                      onPress={() => !already && onAddPlace && onAddPlace(board, pin)}
                      accessibilityRole="button"
                      accessibilityState={{ disabled: already }}
                      accessibilityLabel={String(pin.name || '') + (already ? ' 이미 담긴 곳' : ' 보드에 담기')}
                      testID={testID + '-add-' + pin.id}
                    >
                      <Text style={styles.addName} numberOfLines={1}>
                        {pin.name}
                      </Text>
                      <Text style={[styles.addState, already && styles.addStateDone]}>
                        {already ? '담김' : '＋ 담기'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
          </View>
        ) : null}

        <Text style={styles.note}>
          보드에는 이름·분류·동네·주소·좌표만 담겨요. 한줄 메모와 전화번호는 함께 가지 않습니다.
        </Text>

        {typeof onRemove === 'function' ? (
          <Pressable
            style={styles.removeBtn}
            onPress={() => onRemove(board)}
            accessibilityRole="button"
            accessibilityLabel="이 기기 목록에서 보드 빼기"
            testID={testID + '-remove'}
          >
            <Ionicons name="trash-outline" size={12} color={colors.textMuted} />
            <Text style={styles.removeText}>이 기기 목록에서 빼기 · 서버 보드는 그대로</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </LayerSheet>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 18, paddingTop: 14, paddingBottom: 24, gap: 10 },
  offlineCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radius.lg,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  offlineBody: { flex: 1, minWidth: 0 },
  offlineTitle: { fontSize: 12, fontWeight: '800', color: '#92400E' },
  offlineSub: { fontSize: 10.5, fontWeight: '600', color: '#B45309', marginTop: 1 },
  publishBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 9,
    backgroundColor: '#B45309',
  },
  publishText: { color: colors.white, fontSize: 10.5, fontWeight: '800' },
  codeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: radius.xl,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
  },
  codeBody: { flex: 1, minWidth: 0 },
  codeLabel: { ...typography.tiny, fontSize: 10.5, fontWeight: '700' },
  code: {
    marginTop: 2,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    letterSpacing: 3,
    color: colors.brandDark,
  },
  codeHint: { ...typography.tiny, fontSize: 10.5, marginTop: 1 },
  codeActions: { gap: 6 },
  codeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minWidth: 64,
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 9,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.line,
  },
  codeBtnText: { fontSize: 10.5, fontWeight: '800', color: colors.textSub },
  codeBtnPrimary: { backgroundColor: colors.charcoal, borderColor: colors.charcoal },
  codeBtnPrimaryText: { fontSize: 10.5, fontWeight: '800', color: colors.white },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 2 },
  summary: { flex: 1, minWidth: 0, ...typography.tiny, fontSize: 11.5, fontWeight: '700' },
  refreshBtn: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingVertical: 4, paddingHorizontal: 2 },
  refreshText: { fontSize: 10.5, fontWeight: '800', color: colors.brandDark },
  message: {
    fontSize: 11,
    fontWeight: '700',
    color: '#B45309',
    backgroundColor: '#FFFBEB',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  nickCard: {
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    gap: 5,
  },
  nickLabel: { ...typography.tiny, fontSize: 10.5, fontWeight: '800', color: colors.textSub },
  nickInput: {
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bg,
    paddingHorizontal: 11,
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.text,
  },
  nickHint: { ...typography.tiny, fontSize: 10 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 },
  sectionTitle: { ...typography.h2, fontSize: 16 },
  sectionCount: { ...typography.tiny, fontSize: 11.5, fontWeight: '800', color: colors.brandDark },
  sectionSub: { ...typography.tiny, fontSize: 10.5, marginTop: -4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 11,
    paddingVertical: 10,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
  },
  rowTop: { borderColor: '#F5D67B', backgroundColor: '#FFFCF2' },
  rank: {
    width: 26,
    height: 26,
    borderRadius: 9,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankTop: { backgroundColor: '#FDF0C4' },
  rankText: { fontSize: 11.5, fontWeight: '800', color: colors.brandDark },
  rankTextTop: { fontSize: 13 },
  rowBody: { flex: 1, minWidth: 0 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  name: { flexShrink: 1, fontSize: 13.5, fontWeight: '800', color: colors.text },
  topBadge: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#92400E',
    backgroundColor: '#FDF0C4',
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  meta: { ...typography.tiny, fontSize: 10.5, marginTop: 1 },
  voters: { fontSize: 10.5, fontWeight: '700', color: colors.brandDark, marginTop: 2 },
  votersEmpty: { fontSize: 10.5, fontWeight: '600', color: colors.textMuted, marginTop: 2 },
  voteBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 50,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 11,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.line,
  },
  voteBtnMine: { backgroundColor: colors.brand, borderColor: colors.brand },
  voteCount: { fontSize: 13, fontWeight: '800', color: colors.text },
  voteCountMine: { color: colors.white },
  voteLabel: { fontSize: 10, marginTop: -1 },
  voteLabelMine: { opacity: 0.95 },
  addCard: {
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
  },
  addToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  addToggleText: { fontSize: 12, fontWeight: '800', color: colors.brandDark },
  addList: { borderTopWidth: 1, borderTopColor: colors.lineSoft },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: colors.lineSoft,
  },
  addName: { flex: 1, minWidth: 0, fontSize: 12.5, fontWeight: '700', color: colors.text },
  addState: { fontSize: 11, fontWeight: '800', color: colors.brandDark },
  addStateDone: { color: colors.textMuted },
  note: { ...typography.tiny, fontSize: 10.5, lineHeight: 16, marginTop: 4, color: colors.textMuted },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 9,
  },
  removeText: { fontSize: 10.5, fontWeight: '700', color: colors.textMuted },
  footer: { gap: 6, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 16 },
  footerRow: { flexDirection: 'row', gap: 8 },
  footerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 46,
    borderRadius: 12,
  },
  footerGhost: { backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.line },
  footerGhostText: { fontSize: 12.5, fontWeight: '800', color: colors.text },
  footerPrimary: { backgroundColor: colors.charcoal, flex: 1.2 },
  footerPrimaryText: { fontSize: 12.5, fontWeight: '800', color: colors.white },
  footerOff: { opacity: 0.45 },
  footerHint: { ...typography.tiny, fontSize: 10.5, textAlign: 'center' },
});
