/**
 * src/components/VisitLogbookCard.js — v2.49.0
 * ─────────────────────────────────────────────────────────────
 * 📖 재방문 로그북 — 핀 상세 시트 안에서 **다녀온 날 · 한줄평 · 누구와 · 또 갈래요**를 남깁니다.
 *
 *   · 기록이 없을 때 … 안내 한 줄 + [방문 기록 남기기]
 *   · 기록이 있을 때 … `2회 방문 (최근 2026.12.14)` + 타임라인(최근이 위) + [기록 추가]
 *   · 기록 한 줄 = 날짜 · 동행 · 재방문 의사 · 한줄평, 오른쪽 ✕ 로 지우기(한 번 더 확인)
 *   · 편집기는 시트 안에서 **그 자리에 펼쳐집니다**(모달 없이) — 날짜(오늘 기본·◀▶·오늘/어제/그저께),
 *     누구와(연인·친구·가족·혼자), 재방문(👍 또 갈래요 / 쏘쏘), 한줄평(80자)
 *   · 오늘보다 뒤 날짜는 고를 수 없습니다(아직 안 간 날을 기록하지 않게).
 *
 * 규칙(날짜 검사·정렬·요약·저장 모양)은 전부 `utils/visitLog.js` 에 있고, 이 파일은 그리고 넘깁니다.
 */
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText as Text, AppTextInput as TextInput } from './AppText';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../theme';
import {
  VISIT_AGAIN_OPTIONS,
  VISIT_COMPANIONS,
  VISIT_MAX_MEMO,
  VISIT_QUICK_DAYS,
  formatVisitDate,
  makeVisitEntry,
  normalizeVisitLog,
  shiftVisitDate,
  todayVisitDate,
  visitSummary,
} from '../utils/visitLog';

export default function VisitLogbookCard({
  pin,
  onAddVisit,
  onRemoveVisit,
  onToast,
  readOnly = false,
  testID = 'pin-logbook',
}) {
  const visits = normalizeVisitLog(pin && pin.visits);
  const summary = visitSummary(visits);
  const [open, setOpen] = useState(false);
  const [confirmId, setConfirmId] = useState('');
  const [draft, setDraft] = useState(() => ({
    visitedOn: todayVisitDate(),
    memo: '',
    companion: '',
    again: null,
  }));

  // 다른 핀으로 바뀌면 편집기·확인 상태를 접습니다.
  useEffect(() => {
    setOpen(false);
    setConfirmId('');
    setDraft({ visitedOn: todayVisitDate(), memo: '', companion: '', again: null });
  }, [pin && pin.id]);

  const today = todayVisitDate();
  const openEditor = () => {
    setDraft({ visitedOn: today, memo: '', companion: '', again: null });
    setConfirmId('');
    setOpen(true);
  };
  const closeEditor = () => setOpen(false);

  const save = () => {
    const entry = makeVisitEntry({
      visitedOn: draft.visitedOn,
      memo: draft.memo,
      companion: draft.companion,
      again: draft.again,
    });
    if (!entry) {
      if (onToast) onToast('방문 날짜를 확인해 주세요');
      return;
    }
    if (typeof onAddVisit === 'function') onAddVisit(pin.id, entry);
    setOpen(false);
    if (onToast) {
      onToast('로그북에 남겼어요 · ' + formatVisitDate(entry.visitedOn));
    }
  };

  const remove = (visit) => {
    if (typeof onRemoveVisit === 'function') onRemoveVisit(pin.id, visit.id);
    setConfirmId('');
    if (onToast) onToast('방문 기록을 지웠어요');
  };

  const canGoNext = draft.visitedOn < today;

  return (
    <View style={styles.card} testID={testID}>
      <View style={styles.head}>
        <Text style={styles.headEmoji}>📖</Text>
        <Text style={styles.headTitle}>로그북</Text>
        <Text style={styles.headMeta} numberOfLines={1} testID="pin-logbook-count">
          {summary.count ? summary.count + '회 방문' : '아직 기록 없음'}
        </Text>
      </View>

      {summary.count > 0 && (
        <Text style={styles.summary} testID="pin-logbook-summary">
          {summary.label}
        </Text>
      )}

      {summary.count > 0 && (
        <View style={styles.timeline} testID="pin-logbook-timeline">
          {visits.map((visit) => {
            const again = VISIT_AGAIN_OPTIONS.find(
              (option) => visit.again !== null && option.value === visit.again
            );
            return (
              <View key={visit.id} style={styles.entry} testID={'pin-logbook-entry-' + visit.id}>
                <View style={styles.entryRail}>
                  <View style={styles.entryDot} />
                  <View style={styles.entryLine} />
                </View>
                <View style={styles.entryBody}>
                  <View style={styles.entryTop}>
                    <Text style={styles.entryDate}>{formatVisitDate(visit.visitedOn)}</Text>
                    {!!visit.companion && (
                      <View style={styles.entryChip}>
                        <Text style={styles.entryChipText}>{visit.companion}</Text>
                      </View>
                    )}
                    {!!again && (
                      <View style={[styles.entryChip, styles.entryChipAgain]}>
                        <Text style={styles.entryChipAgainText}>
                          {(again.emoji ? again.emoji + ' ' : '') + again.label}
                        </Text>
                      </View>
                    )}
                    <View style={styles.entryGap} />
                    {!readOnly && confirmId !== visit.id && (
                      <Pressable
                        onPress={() => setConfirmId(visit.id)}
                        hitSlop={8}
                        accessibilityRole="button"
                        accessibilityLabel={'방문 기록 지우기 ' + formatVisitDate(visit.visitedOn)}
                        testID={'pin-logbook-remove-' + visit.id}
                      >
                        <Ionicons name="close" size={13} color={colors.textMuted} />
                      </Pressable>
                    )}
                  </View>
                  {!!visit.memo && <Text style={styles.entryMemo}>{visit.memo}</Text>}
                  {confirmId === visit.id && (
                    <View style={styles.confirmRow} testID={'pin-logbook-remove-confirm-' + visit.id}>
                      <Text style={styles.confirmText}>이 기록을 지울까요?</Text>
                      <Pressable
                        onPress={() => setConfirmId('')}
                        style={styles.confirmBtn}
                        accessibilityRole="button"
                        accessibilityLabel="기록 삭제 취소"
                      >
                        <Text style={styles.confirmCancel}>취소</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => remove(visit)}
                        style={[styles.confirmBtn, styles.confirmOk]}
                        accessibilityRole="button"
                        accessibilityLabel="기록 삭제 확인"
                        testID={'pin-logbook-remove-ok-' + visit.id}
                      >
                        <Text style={styles.confirmOkText}>지우기</Text>
                      </Pressable>
                    </View>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      )}

      {!readOnly && !open && (
        <Pressable
          style={[styles.addBtn, summary.count > 0 && styles.addBtnCompact]}
          onPress={openEditor}
          accessibilityRole="button"
          accessibilityLabel="방문 기록 남기기"
          testID="pin-logbook-add"
        >
          <Ionicons name={summary.count ? 'add' : 'create-outline'} size={14} color={colors.brandDark} />
          <Text style={styles.addBtnText}>{summary.count ? '기록 추가' : '방문 기록 남기기'}</Text>
        </Pressable>
      )}

      {!readOnly && summary.count === 0 && !open && (
        <Text style={styles.emptyHint}>
          다녀온 날·한줄평·누구와 갔는지를 남기면 여기에 쌓여요
        </Text>
      )}

      {!readOnly && open && (
        <View style={styles.editor} testID="pin-logbook-editor">
          <View style={styles.editorRow}>
            <Text style={styles.editorLabel}>방문 날짜</Text>
            <View style={styles.stepRow}>
              <Pressable
                onPress={() => setDraft((d) => ({ ...d, visitedOn: shiftVisitDate(d.visitedOn, -1) }))}
                style={styles.stepBtn}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel="방문 날짜 하루 전"
                testID="pin-logbook-date-prev"
              >
                <Ionicons name="chevron-back" size={14} color={colors.textSub} />
              </Pressable>
              <Text style={styles.stepValue} testID="pin-logbook-date">
                {formatVisitDate(draft.visitedOn)}
              </Text>
              <Pressable
                onPress={() => setDraft((d) => ({ ...d, visitedOn: canGoNext ? shiftVisitDate(d.visitedOn, 1) : d.visitedOn }))}
                style={[styles.stepBtn, !canGoNext && styles.stepBtnOff]}
                hitSlop={6}
                disabled={!canGoNext}
                accessibilityRole="button"
                accessibilityLabel="방문 날짜 하루 뒤"
                testID="pin-logbook-date-next"
              >
                <Ionicons name="chevron-forward" size={14} color={!canGoNext ? colors.textMuted : colors.textSub} />
              </Pressable>
            </View>
          </View>
          <View style={styles.chipRow}>
            {VISIT_QUICK_DAYS.map((day) => {
              const value = shiftVisitDate(today, day.offset);
              const on = draft.visitedOn === value;
              return (
                <Pressable
                  key={day.label}
                  onPress={() => setDraft((d) => ({ ...d, visitedOn: value }))}
                  style={[styles.chip, on && styles.chipOn]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={'방문 날짜 ' + day.label}
                  testID={'pin-logbook-day-' + day.offset}
                >
                  <Text style={[styles.chipText, on && styles.chipTextOn]}>{day.label}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.editorLabel}>누구와 갔나요</Text>
          <View style={styles.chipRow}>
            {VISIT_COMPANIONS.map((name) => {
              const on = draft.companion === name;
              return (
                <Pressable
                  key={name}
                  onPress={() => setDraft((d) => ({ ...d, companion: on ? '' : name }))}
                  style={[styles.chip, on && styles.chipOn]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={'동행 ' + name}
                  testID={'pin-logbook-companion-' + name}
                >
                  <Text style={[styles.chipText, on && styles.chipTextOn]}>{name}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.editorLabel}>또 가고 싶나요</Text>
          <View style={styles.chipRow}>
            {VISIT_AGAIN_OPTIONS.map((option) => {
              const on = draft.again === option.value;
              return (
                <Pressable
                  key={option.label}
                  onPress={() => setDraft((d) => ({ ...d, again: on ? null : option.value }))}
                  style={[styles.chip, on && styles.chipOn]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={'재방문 의사 ' + option.label}
                  testID={'pin-logbook-again-' + (option.value ? 'yes' : 'no')}
                >
                  <Text style={[styles.chipText, on && styles.chipTextOn]}>
                    {(option.emoji ? option.emoji + ' ' : '') + option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <TextInput
            style={styles.memoInput}
            value={draft.memo}
            onChangeText={(text) => setDraft((d) => ({ ...d, memo: String(text || '').slice(0, VISIT_MAX_MEMO) }))}
            placeholder="한줄평 (예: 브런치 맛있었어요 · 주차 편해요)"
            placeholderTextColor={colors.textMuted}
            maxLength={VISIT_MAX_MEMO}
            returnKeyType="done"
            accessibilityLabel="방문 한줄평"
            testID="pin-logbook-memo"
          />
          <Text style={styles.count}>{draft.memo.length}/{VISIT_MAX_MEMO}</Text>

          <View style={styles.editorFoot}>
            <Pressable
              style={[styles.editorBtn, styles.editorCancel]}
              onPress={closeEditor}
              accessibilityRole="button"
              accessibilityLabel="방문 기록 취소"
              testID="pin-logbook-cancel"
            >
              <Text style={styles.editorCancelText}>취소</Text>
            </Pressable>
            <Pressable
              style={[styles.editorBtn, styles.editorSave]}
              onPress={save}
              accessibilityRole="button"
              accessibilityLabel="방문 기록 저장"
              testID="pin-logbook-save"
            >
              <Ionicons name="checkmark" size={14} color={colors.white} />
              <Text style={styles.editorSaveText}>기록 저장</Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 14,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.visitLine,
    backgroundColor: colors.visitSoft,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headEmoji: { fontSize: 12 },
  headTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.visitDark,
  },
  headMeta: {
    flex: 1,
    textAlign: 'right',
    fontSize: 11,
    fontWeight: '700',
    color: colors.visitDark,
    opacity: 0.8,
  },
  summary: {
    marginTop: 5,
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.visitDark,
    opacity: 0.9,
  },
  timeline: {
    marginTop: 8,
  },
  entry: {
    flexDirection: 'row',
    gap: 8,
  },
  entryRail: {
    width: 8,
    alignItems: 'center',
  },
  entryDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginTop: 5,
    backgroundColor: colors.visit,
  },
  entryLine: {
    flex: 1,
    width: 1.5,
    marginTop: 2,
    backgroundColor: colors.visitLine,
    minHeight: 6,
  },
  entryBody: {
    flex: 1,
    minWidth: 0,
    paddingBottom: 9,
  },
  entryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  entryDate: {
    fontSize: 11.5,
    fontWeight: '800',
    color: colors.visitDark,
  },
  entryChip: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderWidth: 1,
    borderColor: colors.visitLine,
  },
  entryChipText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: colors.visitDark,
  },
  entryChipAgain: {
    backgroundColor: colors.visit,
    borderColor: colors.visit,
  },
  entryChipAgainText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: colors.white,
  },
  entryGap: { flex: 1 },
  entryMemo: {
    marginTop: 2,
    fontSize: 11.5,
    lineHeight: 16,
    fontWeight: '600',
    color: colors.text,
  },
  confirmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  confirmText: {
    flex: 1,
    fontSize: 10.5,
    fontWeight: '700',
    color: colors.textSub,
  },
  confirmBtn: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
  },
  confirmCancel: {
    fontSize: 10.5,
    fontWeight: '800',
    color: colors.textSub,
  },
  confirmOk: {
    backgroundColor: colors.visit,
    borderColor: colors.visit,
  },
  confirmOkText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: colors.white,
  },
  addBtn: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.visitLine,
    backgroundColor: colors.card,
  },
  addBtnCompact: {
    marginTop: 2,
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.visitDark,
  },
  emptyHint: {
    marginTop: 4,
    fontSize: 10.5,
    fontWeight: '600',
    color: colors.visitDark,
    opacity: 0.75,
  },
  editor: {
    marginTop: 8,
    padding: 10,
    borderRadius: radius.sm,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.visitLine,
  },
  editorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  editorLabel: {
    marginTop: 9,
    marginBottom: 5,
    fontSize: 10.5,
    fontWeight: '800',
    color: colors.textSub,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  stepBtn: {
    width: 24,
    height: 24,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.lineSoft,
  },
  stepBtnOff: { opacity: 0.45 },
  stepValue: {
    minWidth: 74,
    textAlign: 'center',
    fontSize: 12.5,
    fontWeight: '800',
    color: colors.text,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  chip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bg,
  },
  chipOn: {
    backgroundColor: colors.visit,
    borderColor: colors.visit,
  },
  chipText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSub,
  },
  chipTextOn: {
    color: colors.white,
    fontWeight: '800',
  },
  memoInput: {
    marginTop: 9,
    minHeight: 38,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12,
    color: colors.text,
    backgroundColor: colors.bg,
  },
  count: {
    marginTop: 3,
    textAlign: 'right',
    fontSize: 9.5,
    fontWeight: '600',
    color: colors.textMuted,
  },
  editorFoot: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 9,
  },
  editorBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 9,
    borderRadius: radius.sm,
  },
  editorCancel: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bg,
  },
  editorCancelText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textSub,
  },
  editorSave: {
    flex: 1.4,
    backgroundColor: colors.visit,
  },
  editorSaveText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.white,
  },
});
