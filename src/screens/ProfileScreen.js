import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText as Text, AppTextInput as TextInput } from '../components/AppText';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { canNativeShare, nativeShare, shareMessage, shareUrlLengthWarning } from '../utils/shareMap';
// v2.54 — 🔗 짧은 공유 링크 (?s=<id>, 약 42자) 우선 · 실패하면 기존 ?share=r2- 로 조용히 대체
import { resolveShareLink } from '../services/sharedMaps';
import { OAUTH_PENDING_MESSAGE, OAUTH_PROVIDERS, oauthProviderReady } from '../services/cloudSync';
import { SUPABASE_SETUP_HINT } from '../services/supabase';
// v2.20.1 — 로그아웃 상태의 상단 카드는 `게스트` (예전 기본 이름 '이상훈' 대신)
import { GUEST_HINT, GUEST_NAME } from '../utils/profileIdentity';
// 2026-11-20 — 로그인 카드의 이용약관·개인정보처리방침 링크(☰ 시트 발끝과 같은 주소)
import { LEGAL_LINKS, openLegalPage } from '../utils/legal';
import {
  CATEGORY_MAX_LENGTH,
  allCategories,
  getCategoryColor,
  isDefaultCategory,
  normalizeHexColor,
  pinsInCategory,
  suggestCategoryColor,
} from '../utils/categories';
import { cardShadow, colors, radius, tabBar, typography } from '../theme';
// v2.42 — 앱이 화면 끝(홈 인디케이터)까지 그리므로 내 정보·서브 페이지 끝 여백을 이만큼 더합니다.
import { useBottomLift } from '../utils/safeArea';
// v2.36.0 — ☰ 내 정보 시트: 본문 스크롤이 맨 위일 때 헤더처럼 아래로 당겨 닫기
import { useSheetBodyScroll } from '../components/useSheetSwipeDismiss';
import CategoryColorPicker from '../components/CategoryColorPicker';
// v2.40.0 — 🗑️ 회원탈퇴 2단계 확인 (App Store 5.1.1(v))
import DeleteAccountModal from '../components/DeleteAccountModal';
// v2.51.0 — 📍 앱을 꺼도 근처 500m 알림 (네이티브 전용 · 웹은 안내만)
import {
  disableBackgroundNearby,
  enableBackgroundNearby,
  isBackgroundNearbySupported,
  readNearbyState,
} from '../services/backgroundNearby';

const RADIUS_OPTIONS = [
  { value: 300, label: '300m', hint: '골목 단위' },
  { value: 500, label: '500m', hint: '동네 한 바퀴' },
  { value: 1000, label: '1km', hint: '여행지에서' },
];

const PRO_FEATURES = [
  '친구와 함께 쓰는 공동 편집 지도',
  '여러 기기 실시간 동기화',
  '방문 기록 · 메모 백업',
];

/**
 * v2.1 — 계정 · 클라우드 동기화 카드.
 *
 *   · 비로그인: 이메일/비밀번호 로그인·회원가입 전환 + 매직링크 + 소셜(카카오·구글·Apple)
 *   · 로그인  : 이메일 · `클라우드 동기화 켜짐 · N개 저장됨` · [지금 동기화] · [로그아웃]
 *   · Supabase 설정이 없으면 입력은 그대로 보이되, 누르면 안내 토스트만 뜨고 아무 것도 보내지 않습니다.
 */
export function AccountCard({
  cloudConfigured,
  cloudUser,
  cloudPinCount,
  cloudBusy,
  cloudSyncing,
  cloudMessage,
  onSignIn,
  onSignUp,
  onMagicLink,
  onOAuth,
  onSignOut,
  onSyncNow,
  onToast,
  embedded = false,
  // v2.40.0 — Apple 스위치를 반영한 목록을 넘길 수 있습니다 (검사에서 켜짐/꺼짐 두 상태를 모두 확인)
  providers = OAUTH_PROVIDERS,
}) {
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const signedIn = !!(cloudUser && (cloudUser.email || cloudUser.id));
  const busy = !!cloudBusy;
  const toast = (m) => onToast && onToast(m);

  const guardOffline = () => {
    if (cloudConfigured) return false;
    toast('로그인 연결이 아직 준비되지 않았어요 — 지금은 이 기기에만 저장됩니다');
    return true;
  };

  const submit = () => {
    if (busy) return;
    if (guardOffline()) return;
    if (!email.trim()) {
      toast('이메일을 먼저 적어 주세요');
      return;
    }
    if (!password) {
      toast('비밀번호를 적어 주세요');
      return;
    }
    const fn = mode === 'signup' ? onSignUp : onSignIn;
    if (fn) fn(email.trim(), password);
  };

  const magic = () => {
    if (busy) return;
    if (guardOffline()) return;
    if (!email.trim()) {
      toast('매직링크를 받을 이메일을 적어 주세요');
      return;
    }
    if (onMagicLink) onMagicLink(email.trim());
  };

  const social = (provider) => {
    if (busy) return;
    // v2.20.1 — Apple 은 준비 중: Supabase 오류 페이지로 넘기지 않고 안내만
    //   (Supabase 설정 여부와 상관없이 Apple 은 아직 쓸 수 없으므로 이 안내가 먼저입니다)
    if (!oauthProviderReady(provider, providers)) {
      toast(OAUTH_PENDING_MESSAGE);
      return;
    }
    if (guardOffline()) return;
    if (onOAuth) onOAuth(provider);
  };

  return (
    // v2.18 — 통합 계정 카드 안에 들어갈 때(embedded)는 테두리·그림자 없이 내용만 그립니다.
    <View style={embedded ? styles.cardBare : styles.card} testID={embedded ? 'account-card-body' : 'account-card'}>
      <View style={styles.cardHead}>
        <Text style={embedded ? styles.cardSubTitle : styles.cardTitle}>계정 · 클라우드 동기화</Text>
        <View style={[styles.syncChip, signedIn && styles.syncChipOn]}>
          <Ionicons
            name={signedIn ? 'cloud-done' : 'cloud-offline-outline'}
            size={11}
            color={signedIn ? colors.brandDark : colors.textMuted}
          />
          <Text style={[styles.syncChipText, signedIn && styles.syncChipTextOn]}>
            {signedIn ? '켜짐' : '꺼짐'}
          </Text>
        </View>
      </View>

      {signedIn ? (
        <>
          <View style={styles.accountRow}>
            <View style={styles.accountAvatar}>
              <Ionicons name="person" size={16} color={colors.white} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.accountEmail} numberOfLines={1}>
                {cloudUser.email || '로그인됨'}
              </Text>
              <Text style={styles.accountSub}>
                클라우드 동기화 켜짐 · {cloudPinCount || 0}개 저장됨
              </Text>
            </View>
          </View>
          <View style={styles.accountBtnRow}>
            <Pressable
              style={[styles.syncBtn, cloudSyncing && styles.syncBtnBusy]}
              onPress={() => !cloudSyncing && onSyncNow && onSyncNow()}
              accessibilityRole="button"
            >
              {cloudSyncing ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Ionicons name="sync" size={14} color={colors.white} />
              )}
              <Text style={styles.syncBtnText}>{cloudSyncing ? '동기화 중…' : '지금 동기화'}</Text>
            </Pressable>
            <Pressable
              style={styles.signOutBtn}
              onPress={() => !busy && onSignOut && onSignOut()}
              accessibilityRole="button"
            >
              <Text style={styles.signOutBtnText}>{busy ? '로그아웃 중…' : '로그아웃'}</Text>
            </Pressable>
          </View>
          <Text style={styles.cardHint}>
            다른 기기에서 저장한 핀도 로그인하면 이 지도에 합쳐져요. 기기에 저장된 핀은 로그아웃해도 그대로 남습니다.
          </Text>
        </>
      ) : (
        <>
          <View style={styles.authToggle}>
            {['signin', 'signup'].map((key) => {
              const on = mode === key;
              return (
                <Pressable
                  key={key}
                  style={[styles.authToggleItem, on && styles.authToggleItemOn]}
                  onPress={() => setMode(key)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                >
                  <Text style={[styles.authToggleText, on && styles.authToggleTextOn]}>
                    {key === 'signin' ? '로그인' : '회원가입'}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="이메일 (you@example.com)"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="emailAddress"
            editable={!busy}
            accessibilityLabel="이메일"
          />
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            placeholder={mode === 'signup' ? '비밀번호 (6자 이상)' : '비밀번호'}
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            editable={!busy}
            onSubmitEditing={submit}
            accessibilityLabel="비밀번호"
          />

          <Pressable
            style={[styles.authPrimary, busy && styles.authPrimaryBusy]}
            onPress={submit}
            accessibilityRole="button"
          >
            {busy ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Text style={styles.authPrimaryText}>{mode === 'signup' ? '회원가입' : '로그인'}</Text>
            )}
          </Pressable>

          <Pressable onPress={magic} hitSlop={6} accessibilityRole="button">
            <Text style={styles.magicLink}>비밀번호 없이 매직링크(이메일 인증 링크) 받기</Text>
          </Pressable>

          <View style={styles.orRow}>
            <View style={styles.orLine} />
            <Text style={styles.orText}>또는</Text>
            <View style={styles.orLine} />
          </View>

          <View style={styles.socialRow}>
            {providers.map((p) => {
              const pending = p.pending === true;
              return (
                <Pressable
                  key={p.id}
                  style={[styles.socialBtn, { backgroundColor: p.color }, pending && styles.socialBtnPending]}
                  onPress={() => social(p.id)}
                  accessibilityRole="button"
                  accessibilityLabel={p.label + ' 로 로그인' + (pending ? ' (준비 중)' : '')}
                  accessibilityState={{ disabled: pending }}
                  testID={pending ? 'social-' + p.id + '-pending' : 'social-' + p.id}
                >
                  <Ionicons
                    name={p.icon}
                    size={15}
                    color={p.id === 'kakao' ? colors.kakaoText : p.id === 'apple' ? colors.white : colors.textSub}
                  />
                  <Text
                    style={[
                      styles.socialLabel,
                      p.id === 'kakao' && { color: colors.kakaoText },
                      p.id === 'apple' && { color: colors.white },
                    ]}
                  >
                    {p.label}
                  </Text>
                  {pending ? (
                    <Text style={[styles.socialPendingBadge, p.id === 'apple' && { color: colors.white }]}>준비 중</Text>
                  ) : null}
                </Pressable>
              );
            })}
          </View>

          {/* v2.20.1 — Apple 은 유료 개발자 계정 준비 후 열립니다 (준비 중) */}
          {providers.some((p) => p.pending === true) ? (
            <Text style={styles.socialPendingLine} testID="social-pending-line">
              Apple 로그인은 준비 중이에요 · 카카오나 구글로 로그인해 주세요
            </Text>
          ) : null}

          <Text style={styles.cardHint}>
            {cloudConfigured
              ? '로그인하면 핀이 클라우드에 저장돼 아이폰·아이패드 어디서든 같은 지도를 봅니다. 비밀번호는 앱에 저장하지 않아요.'
              : SUPABASE_SETUP_HINT}
          </Text>

          {/* 2026-11-20 — 계속하면 약관·개인정보처리방침에 동의(두 낱말만 눌리는 링크) */}
          <Text style={styles.legalConsent} testID="login-legal-consent">
            계속하면 릴스핀의{' '}
            <Text
              style={styles.legalConsentLink}
              onPress={() => openLegalPage(LEGAL_LINKS[1].path)}
              accessibilityRole="link"
              accessibilityLabel="이용약관 열기"
              testID="login-legal-terms"
              suppressHighlighting
            >
              이용약관
            </Text>
            과{' '}
            <Text
              style={styles.legalConsentLink}
              onPress={() => openLegalPage(LEGAL_LINKS[0].path)}
              accessibilityRole="link"
              accessibilityLabel="개인정보처리방침 열기"
              testID="login-legal-privacy"
              suppressHighlighting
            >
              개인정보처리방침
            </Text>
            에 동의하는 것으로 봅니다.
          </Text>
        </>
      )}

      {cloudMessage ? <Text style={styles.cloudMessage}>{cloudMessage}</Text> : null}
    </View>
  );
}

/**
 * v2.2 — 분류 관리 카드 (만들기 · 이름 바꾸기 · 지우기)
 *
 *   · 기본 3개(맛집·카페·가볼곳)는 **자물쇠**로 표시하고 지우기·수정 버튼을 주지 않습니다
 *   · 커스텀 분류는 [수정] → 이름 입력 → [저장] / [삭제] → 한 번 더 확인 → 핀을 맛집으로 옮김
 *   · 이름 검사·핀 일괄 반영은 상위(App)의 핸들러가 하고, 여기서는 돌려받은 안내를 그대로 보여 줍니다
 */
export function CategoryManager({
  categories,
  pins,
  onAddCategory,
  onRenameCategory,
  onRemoveCategory,
  onToast,
  // v2.18 — 서브 페이지에서는 화면 제목(`분류 관리`)이 이미 있어 카드 제목을 감춥니다.
  hideTitle = false,
}) {
  const [newName, setNewName] = useState('');
  // v2.36.2 — 새 분류에 고른 색 (처음엔 예전 자동 배정색)
  const [newColor, setNewColor] = useState('');
  const [addError, setAddError] = useState('');
  const [editing, setEditing] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [editError, setEditError] = useState('');
  const [confirming, setConfirming] = useState(null);

  const list = allCategories(categories);
  const countOf = (category) => pinsInCategory(pins, category).length;

  const submitAdd = () => {
    if (typeof onAddCategory !== 'function') return;
    const picked = normalizeHexColor(newColor) || suggestCategoryColor(list);
    const result = onAddCategory(newName, picked);
    if (!result || !result.ok) {
      setAddError((result && result.message) || '분류를 추가하지 못했어요');
      return;
    }
    setNewName('');
    setNewColor('');
    setAddError('');
  };

  const startEdit = (category) => {
    setConfirming(null);
    setEditing(category);
    setEditValue(category);
    setEditError('');
  };

  const submitEdit = () => {
    if (!editing || typeof onRenameCategory !== 'function') return;
    const result = onRenameCategory(editing, editValue);
    if (!result || !result.ok) {
      setEditError((result && result.message) || '이름을 바꾸지 못했어요');
      return;
    }
    setEditing(null);
    setEditValue('');
    setEditError('');
  };

  const removeConfirmed = (category) => {
    if (typeof onRemoveCategory !== 'function') return;
    const result = onRemoveCategory(category);
    if (!result || !result.ok) {
      if (onToast && result && result.message) onToast(result.message);
      return;
    }
    setConfirming(null);
  };

  return (
    <View style={styles.card}>
      <View style={[styles.cardHead, hideTitle && styles.cardHeadEnd]}>
        {hideTitle ? null : <Text style={styles.cardTitle}>분류 관리</Text>}
        <View style={styles.catCountChip}>
          <Text style={styles.catCountChipText}>{list.length}개</Text>
        </View>
      </View>
      <Text style={styles.cardHint}>
        지도 필터와 저장할 때 쓰는 분류예요. 기본 3개는 잠겨 있고, 내가 만든 분류는 이름을 바꾸거나 지울 수 있어요.
      </Text>

      {list.map((category) => {
        const isDefault = isDefaultCategory(category);
        const count = countOf(category);
        if (!isDefault && editing === category) {
          return (
            <View key={category} style={styles.catEditBox}>
              <View style={styles.catRowTop}>
                <TextInput
                  style={styles.catInput}
                  value={editValue}
                  onChangeText={(t) => {
                    setEditValue(t);
                    setEditError('');
                  }}
                  maxLength={CATEGORY_MAX_LENGTH}
                  autoCorrect={false}
                  returnKeyType="done"
                  onSubmitEditing={submitEdit}
                  accessibilityLabel={'분류 이름 수정 ' + category}
                />
                <Pressable
                  style={styles.catSaveBtn}
                  onPress={submitEdit}
                  accessibilityRole="button"
                  accessibilityLabel={category + ' 이름 저장'}
                >
                  <Text style={styles.catSaveText}>저장</Text>
                </Pressable>
                <Pressable
                  style={styles.catCancelBtn}
                  onPress={() => {
                    setEditing(null);
                    setEditValue('');
                    setEditError('');
                  }}
                  accessibilityRole="button"
                >
                  <Text style={styles.catCancelText}>취소</Text>
                </Pressable>
              </View>
              {!!editError && <Text style={styles.catError}>{editError}</Text>}
            </View>
          );
        }
        return (
          <View key={category}>
            <View style={styles.catRow}>
              <View
                style={[styles.catDot, { backgroundColor: getCategoryColor(category, list) }]}
                testID={'category-dot-' + category}
              />
              <Text style={styles.catName} numberOfLines={1}>
                {category}
              </Text>
              <Text style={styles.catPinCount}>{'핀 ' + count + '개'}</Text>
              {isDefault ? (
                <View style={styles.catLock}>
                  <Ionicons name="lock-closed" size={10} color={colors.textMuted} />
                  <Text style={styles.catLockText}>기본</Text>
                </View>
              ) : (
                <View style={styles.catActions}>
                  <Pressable
                    style={styles.catActionBtn}
                    onPress={() => startEdit(category)}
                    accessibilityRole="button"
                    accessibilityLabel={category + ' 이름 수정'}
                  >
                    <Text style={styles.catActionText}>수정</Text>
                  </Pressable>
                  <Pressable
                    style={styles.catActionBtn}
                    onPress={() => setConfirming(confirming === category ? null : category)}
                    accessibilityRole="button"
                    accessibilityLabel={category + ' 삭제'}
                  >
                    <Text style={[styles.catActionText, styles.catDeleteText]}>삭제</Text>
                  </Pressable>
                </View>
              )}
            </View>
            {confirming === category && (
              <View style={styles.catConfirm}>
                <Ionicons name="alert-circle" size={13} color={colors.brandDark} />
                <Text style={styles.catConfirmText}>
                  {count > 0
                    ? '지울까요? 핀 ' + count + '개는 맛집으로 옮겨요'
                    : '지울까요? 이 분류를 쓰는 핀은 없어요'}
                </Text>
                <Pressable
                  style={styles.catConfirmBtn}
                  onPress={() => removeConfirmed(category)}
                  accessibilityRole="button"
                  accessibilityLabel={category + ' 삭제 확인'}
                >
                  <Text style={styles.catConfirmBtnText}>삭제</Text>
                </Pressable>
              </View>
            )}
          </View>
        );
      })}

      <View style={styles.catAddRow}>
        <TextInput
          style={styles.catInput}
          value={newName}
          onChangeText={(t) => {
            setNewName(t);
            setAddError('');
            // v2.36.2 — 색을 아직 고르지 않았으면 이름을 적는 동안 자동 배정색을 보여 줍니다
            setNewColor((prev) => normalizeHexColor(prev) || suggestCategoryColor(list));
          }}
          placeholder="새 분류 이름 (예: 아이랑)"
          placeholderTextColor={colors.textMuted}
          maxLength={CATEGORY_MAX_LENGTH}
          autoCorrect={false}
          returnKeyType="done"
          onSubmitEditing={submitAdd}
          accessibilityLabel="새 분류 이름"
        />
        <Pressable
          style={styles.catAddBtn}
          onPress={submitAdd}
          accessibilityRole="button"
          accessibilityLabel="새 분류 추가"
        >
          <Ionicons name="add" size={13} color={colors.white} />
          <Text style={styles.catAddText}>추가</Text>
        </Pressable>
      </View>
      {/* v2.36.2 — 추가하기 전에 고르는 분류 색 (10색 · 처음엔 자동 배정색) */}
      <CategoryColorPicker
        value={normalizeHexColor(newColor) || suggestCategoryColor(list)}
        onChange={setNewColor}
        hint="지도 핀과 칩에 이 색이 쓰여요"
        testIDPrefix="category-manager-color"
      />
      {!!addError && <Text style={styles.catError}>{addError}</Text>}
    </View>
  );
}


// ── v2.18 — 내 정보 화면의 설정 목록·서브 페이지 ────────────────────────────
//   상훈 님 요청: "분류관리는 별도의 페이지로 / 지오펜스 알림 반경 설정도 별도의 페이지로 /
//                 앱버전 번들ID 영역도 별도의 페이지로 들어가서 설정할 수 있게 해줘"
export const SUB_PAGES = {
  categories: { title: '분류 관리', icon: 'pricetags-outline' },
  radius: { title: '지오펜스 알림 반경', icon: 'navigate-circle-outline' },
  // v2.19.1 — 반경 내 알림 ON/OFF + 알림 반경 연결
  alerts: { title: '알림 설정', icon: 'notifications-outline' },
  about: { title: '앱 정보', icon: 'information-circle-outline' },
};

/** v2.40.0 — 회원탈퇴처럼 되돌릴 수 없는 행의 색 */
const DANGER = '#B91C1C';

export const APP_INFO_VERSION = '릴스핀 v2.41.0';
export const APP_INFO_BUNDLE = 'com.odol.reelpin';

/**
 * 🙈 2026-11-21 — `내 정보` 맨 아래 **릴스핀 프로(PRO) 결제/업그레이드 카드** 노출 스위치.
 *
 * 상훈 님 요청(IMG_9294): 아직 결제가 붙지 않은 프로 안내 카드가 설정 목록 끝에 붙어 있어
 * 지금은 화면에서 감춥니다. 카드를 지운 것이 아니라 **이 스위치로 감싼 것**이라,
 * 결제(앱스토어 인앱결제)를 연결할 때 `true` 로 한 줄만 바꾸면 그대로 돌아옵니다.
 * (`CollectionsScreen` 의 `SHOW_CURATED_FEED` 와 같은 방식 — 컴포넌트는 그대로 두고 그리지 않음)
 */
export const SHOW_PRO_CARD = false;

/** 설정 목록의 한 줄 — 아이콘 · 제목 · 설명 · `›` */
export function SettingsRow({ icon, title, sub, onPress, testID, danger = false }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.settingRow, pressed && styles.settingRowPressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      testID={testID}
    >
      {/* v2.40.0 — danger: 회원탈퇴처럼 되돌릴 수 없는 행은 빨강 */}
      <View style={[styles.settingIcon, danger && styles.settingIconDanger]}>
        <Ionicons name={icon} size={17} color={danger ? DANGER : colors.brandDark} />
      </View>
      <View style={styles.settingText}>
        <Text style={[styles.settingTitle, danger && styles.settingTitleDanger]} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.settingSub} numberOfLines={1}>
          {sub}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color={danger ? DANGER : colors.textMuted} />
    </Pressable>
  );
}

/** 지오펜스 알림 반경 — 서브 페이지 본문 (기존 세그먼트 그대로) */
export function RadiusSetting({ radiusMeters, onChangeRadius }) {
  return (
    <View style={styles.card} testID="radius-setting">
      <Text style={styles.cardTitle}>알림 반경</Text>
      <Text style={styles.cardHint}>
        저장한 곳 반경 {radiusMeters >= 1000 ? '1km' : radiusMeters + 'm'} 안에 들어가면 알려드려요.
      </Text>
      <View style={styles.segment}>
        {RADIUS_OPTIONS.map((opt) => {
          const on = radiusMeters === opt.value;
          return (
            <Pressable
              key={opt.value}
              style={[styles.segmentItem, on && styles.segmentItemOn]}
              onPress={() => onChangeRadius(opt.value)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              testID={'radius-option-' + opt.value}
            >
              <Text style={[styles.segmentLabel, on && styles.segmentLabelOn]}>{opt.label}</Text>
              <Text style={[styles.segmentHint, on && styles.segmentHintOn]}>{opt.hint}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.noticeRow}>
        <Ionicons name="information-circle-outline" size={14} color={colors.textMuted} />
        <Text style={styles.noticeText}>
          iOS는 앱당 감시 가능한 구역이 20개라, 가까운 핀 20개만 등록하고 회전합니다.
        </Text>
      </View>
    </View>
  );
}

/**
 * v2.19.1 — 알림 설정 서브 페이지 본문.
 *
 * 상훈 님 요청: "4. 내정보 화면 안에 알림 설정 추가"
 *
 *   · 반경 내 알림 ON/OFF — 켜면 브라우저 알림 권한을 묻고, 저장한 곳 반경 안에 들어오면 알려드립니다
 *   · 지오펜스 알림 반경 — 바로 아래에서 같은 반경 설정(300m/500m/1km)으로 이어집니다
 *   · 권한이 없거나 알림창이 없는 환경은 **앱 안 배너로 알려드린다**는 사실을 그대로 적습니다
 */
export function AlertsSetting({
  alertsOn = false,
  onToggleAlerts,
  radiusMeters = 300,
  notifyPermission = 'default',
  onOpenRadius,
  // v2.51.0 — 📍 앱을 꺼도 근처 500m 알림 (감시할 핀 목록 · 안내 토스트)
  pins = [],
  onToast,
}) {
  const radiusLabel = radiusMeters >= 1000 ? '1km' : radiusMeters + 'm';
  const permissionNote =
    notifyPermission === 'unsupported'
      ? '이 브라우저에는 알림창이 없어 앱 안 배너로 알려드려요.'
      : notifyPermission === 'denied'
      ? '브라우저 알림이 꺼져 있어 앱 안 배너로만 알려드려요.'
      : notifyPermission === 'granted'
      ? '브라우저 알림창으로도 함께 알려드려요.'
      : '켜면 브라우저에 알림 권한을 한 번 여쭤봐요.';

  return (
    <View style={styles.card} testID="alerts-setting">
      <View style={styles.alertHead}>
        <View style={styles.alertHeadText}>
          <Text style={styles.cardTitle}>반경 내 알림</Text>
          <Text style={styles.cardHint}>
            저장한 곳 반경 {radiusLabel} 안에 들어오면 알려드려요.
          </Text>
        </View>
        <Pressable
          style={[styles.switchTrack, alertsOn && styles.switchTrackOn]}
          onPress={() => onToggleAlerts && onToggleAlerts(!alertsOn)}
          accessibilityRole="switch"
          accessibilityLabel={'반경 내 알림 ' + (alertsOn ? '끄기' : '켜기')}
          accessibilityState={{ checked: alertsOn }}
          aria-checked={alertsOn}
          testID="alerts-setting-toggle"
        >
          <View style={[styles.switchThumb, alertsOn && styles.switchThumbOn]} />
        </Pressable>
      </View>

      <View style={[styles.alertState, alertsOn && styles.alertStateOn]}>
        <Ionicons
          name={alertsOn ? 'notifications' : 'notifications-off-outline'}
          size={13}
          color={alertsOn ? colors.visitDark : colors.textMuted}
        />
        <Text style={[styles.alertStateText, alertsOn && styles.alertStateTextOn]}>
          {alertsOn ? '켜짐 · 반경 ' + radiusLabel + ' 안에서 알려드려요' : '꺼짐 · 반경 안에 들어와도 알리지 않아요'}
        </Text>
      </View>

      <View style={styles.noticeRow}>
        <Ionicons name="information-circle-outline" size={14} color={colors.textMuted} />
        <Text style={styles.noticeText}>{permissionNote}</Text>
      </View>

      <View style={styles.rowDivider} />

      <SettingsRow
        icon="navigate-circle-outline"
        title="지오펜스 알림 반경"
        sub={'지금 반경 ' + radiusLabel + ' · 300m / 500m / 1km'}
        onPress={onOpenRadius}
        testID="alerts-setting-radius"
      />

      {/* v2.51.0 — 📍 앱을 꺼 두어도 알려 주는 근처 500m 알림 */}
      <View style={styles.rowDivider} />
      <BackgroundNearbySetting pins={pins} onToast={onToast} />
    </View>
  );
}

/**
 * v2.51.0 — 📍 「앱을 꺼도 근처 500m 알림」 설정 줄.
 *
 *   · 기본 OFF. 사용자가 직접 켰을 때만 위치(항상 허용)·알림 권한을 묻고 백그라운드 감시를 시작합니다.
 *   · 웹에서는 켤 수 없습니다(브라우저가 앱을 꺼 둔 위치 감시를 허용하지 않음) → 같은 자리에 안내만 보여 줍니다.
 *   · 실패(권한 거절 등)는 그 이유를 토스트로 그대로 알려 줍니다. 체크가 켜진 척하지 않습니다.
 */
export function BackgroundNearbySetting({ pins = [], onToast }) {
  const supported = isBackgroundNearbySupported();
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pinCount, setPinCount] = useState(0);

  useEffect(() => {
    let alive = true;
    readNearbyState()
      .then((state) => {
        if (!alive) return;
        setEnabled(Boolean(state.enabled));
        setPinCount(Number(state.pinCount) || 0);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [supported]);

  const toggle = async () => {
    if (busy || !supported) return;
    setBusy(true);
    let result;
    try {
      result = enabled ? await disableBackgroundNearby() : await enableBackgroundNearby(pins);
    } catch (e) {
      result = { ok: false, message: '잠시 후 다시 시도해 주세요' };
    }
    const next = await readNearbyState().catch(() => ({ enabled: false, pinCount: 0 }));
    setEnabled(Boolean(next.enabled));
    setPinCount(Number(next.pinCount) || 0);
    setBusy(false);
    if (typeof onToast === 'function' && result && result.message) {
      onToast(result.message, result.ok ? 'pro' : undefined);
    }
  };

  const hint = !supported
    ? '웹에서는 앱을 열어 둘 때만 알려드려요 · 아이폰·안드로이드 앱에서 켤 수 있어요'
    : enabled
    ? '앱을 꺼 두어도 저장한 곳 500m 안에서 알려드려요 · 같은 곳은 24시간에 한 번'
    : '켜면 위치를 "항상 허용"으로 한 번 묻습니다 · 같은 곳은 24시간에 한 번만';

  return (
    <View testID="background-nearby-setting">
      <View style={styles.alertHead}>
        <View style={styles.alertHeadText}>
          <Text style={styles.cardTitle}>앱을 꺼도 알림</Text>
          <Text style={styles.cardHint}>{hint}</Text>
        </View>
        <Pressable
          style={[styles.switchTrack, enabled && styles.switchTrackOn, !supported && styles.switchTrackOff]}
          onPress={toggle}
          accessibilityRole="switch"
          accessibilityLabel={'앱을 꺼도 알림 ' + (enabled ? '끄기' : '켜기')}
          accessibilityState={{ checked: enabled, disabled: !supported || busy }}
          aria-checked={enabled}
          disabled={!supported || busy}
          testID="background-nearby-toggle"
        >
          <View style={[styles.switchThumb, enabled && styles.switchThumbOn]} />
        </Pressable>
      </View>
      <View style={[styles.alertState, enabled && styles.alertStateOn]}>
        <Ionicons
          name={enabled ? 'walk-outline' : 'walk'}
          size={13}
          color={enabled ? colors.visitDark : colors.textMuted}
        />
        <Text style={[styles.alertStateText, enabled && styles.alertStateTextOn]}>
          {enabled
            ? '켜짐 · 안 가본 ' + pinCount + '곳을 지켜보는 중'
            : '꺼짐 · 앱을 열었을 때만 알려드려요'}
        </Text>
      </View>
      <View style={styles.noticeRow}>
        <Ionicons name="shield-checkmark-outline" size={14} color={colors.textMuted} />
        <Text style={styles.noticeText}>
          위치는 알림을 보낼지 판단하는 데만 쓰고, 어디로도 보내지 않아요.
        </Text>
      </View>
    </View>
  );
}

/** 앱 정보 — 서브 페이지 본문 (버전 · 번들 ID · 데이터 저장 위치) */
export function AppInfoCard({ cloudUser }) {
  const cloud = !!(cloudUser && (cloudUser.email || cloudUser.id));
  return (
    <View style={styles.infoCard} testID="app-info-card">
      <View style={styles.infoRow}>
        <Text style={styles.infoKey}>앱 버전</Text>
        <Text style={styles.infoValue}>{APP_INFO_VERSION}</Text>
      </View>
      <View style={styles.infoDivider} />
      <View style={styles.infoRow}>
        <Text style={styles.infoKey}>번들 ID</Text>
        <Text style={styles.infoValue}>{APP_INFO_BUNDLE}</Text>
      </View>
      <View style={styles.infoDivider} />
      <View style={styles.infoRow}>
        <Text style={styles.infoKey}>데이터 저장</Text>
        <Text style={styles.infoValue}>
          {cloud ? '이 기기 + 내 계정 클라우드' : '이 기기 안에만'}
        </Text>
      </View>
    </View>
  );
}

export default function ProfileScreen({
  name,
  handle,
  pins,
  categories,
  onAddCategory,
  onRenameCategory,
  onRemoveCategory,
  radiusMeters,
  onChangeRadius,
  // v2.19.1 — 🔔 알림 설정 (반경 내 알림 ON/OFF)
  alertsOn = false,
  notifyPermission = 'default',
  onToggleAlerts,
  isPro,
  onStartPro,
  onGoPaste,
  onToast,
  cloudConfigured,
  cloudUser,
  cloudPinCount,
  cloudBusy,
  cloudSyncing,
  cloudMessage,
  onSignIn,
  onSignUp,
  onMagicLink,
  onOAuth,
  onSignOut,
  onSyncNow,
  header,
  accountFocus,
  categoriesFocus,
  // v2.18 — 서브 페이지를 바로 열어 두는 시작값 (검사·딥링크용. 기본 null)
  initialSub = null,
  // ── v2.19 — 「내 정보」 탭이 없어지고 헤더 ☰ 메뉴 시트에 머지되었습니다 ──
  //   panel     : ☰ 시트 본문으로 들어갈 때 true — 자체 상단 헤더 없이 내용만
  //   onOpenSub : 설정 3행을 누를 때 상위(☰ 시트)가 서브 페이지를 열도록 알립니다
  //               (없으면 예전처럼 이 컴포넌트 안에서 서브 페이지를 엽니다)
  panel = false,
  onOpenSub = null,
  onShareMap = null,
  // v2.21 🛡️ 어드민 진입점 — 관리자 계정으로 로그인했을 때만 보입니다.
  isAdminAccount = false,
  onGoAdmin = null,
  // v2.23 💬 제안 · 버그 제보 게시판 — 설정 목록 맨 아래(앱 정보 다음)에서 엽니다.
  onOpenFeedback = null,
  // v2.40.0 🗑️ 회원탈퇴 — 서버(Supabase delete_my_account)에 지우고 `{ ok, message }` 를 돌려줍니다.
  onDeleteAccount = null,
}) {
  // v2.42 — 아래 안전 영역(홈 인디케이터)만큼 스크롤 끝 여백을 더합니다.
  const bottomLift = useBottomLift();
  const [copied, setCopied] = useState(false);
  // v2.40.0 🗑️ 회원탈퇴 — 확인 창 열림 · 요청 중 · 실패 문구
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteDeleting, setDeleteDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  // v2.18 — 설정 서브 페이지: null | 'categories' | 'radius' | 'about'
  const [sub, setSub] = useState(() => (SUB_PAGES[initialSub] ? initialSub : null));
  const closeSub = () => setSub(null);
  /** 설정 행 → 서브 페이지. ☰ 시트 안(panel)에서는 시트가 대신 열어 줍니다. */
  const openSub = (key) => {
    if (typeof onOpenSub === 'function') {
      onOpenSub(key);
      return;
    }
    setSub(key);
  };
  const count = pins.length;
  // v2.20.1 — 이름은 **로그인한 계정에서 온 값**만 씁니다. 없으면 게스트(비로그인) 카드.
  const accountName = String(name || '').trim();
  const signedInProfile = Boolean(accountName);
  const accountHandle = String(handle || '').trim().replace(/^@+/, '');
  const profileName = signedInProfile ? accountName : GUEST_NAME;
  const profileSubline = signedInProfile
    ? [accountHandle ? '@' + accountHandle : '', isPro ? '프로 플랜' : '무료 플랜'].filter(Boolean).join(' · ')
    : GUEST_HINT;
  /**
   * v2.15 — 헤더의 👤(로그인/계정) 아이콘을 누르면 '내 정보' 탭의 계정 카드로 바로 내려갑니다.
   * (상위 App 이 `accountFocus` 를 1씩 올려 요청합니다.)
   */
  const scrollRef = useRef(null);
  // v2.36.0 — 레이어 팝업(☰ 내 정보) 안이면 스크롤 위치를 시트에 알려 줍니다 (밖이면 빈 객체)
  const sheetScroll = useSheetBodyScroll();
  const accountYRef = useRef(0);
  const accountSeenRef = useRef(0);
  // v2.16 — ☰ 메뉴의 [분류 관리] 요청 → v2.18 부터는 분류 관리 **서브 페이지**를 엽니다.
  const categoriesSeenRef = useRef(0);
  const scrollToY = (y, offset = 8) => {
    const node = scrollRef.current;
    if (!node) return;
    const target = Math.max(0, y - offset);
    if (typeof node.scrollTo === 'function') {
      node.scrollTo({ y: target, animated: true });
      return;
    }
    const dom = typeof node.getScrollableNode === 'function' ? node.getScrollableNode() : node;
    if (dom && typeof dom.scrollTo === 'function') {
      dom.scrollTo({ top: target, behavior: 'smooth' });
    }
  };
  useEffect(() => {
    if (!categoriesFocus || categoriesSeenRef.current === categoriesFocus) return undefined;
    categoriesSeenRef.current = categoriesFocus;
    setSub('categories');
    return undefined;
  }, [categoriesFocus]);
  useEffect(() => {
    if (!accountFocus || accountSeenRef.current === accountFocus) return undefined;
    accountSeenRef.current = accountFocus;
    const timer = setTimeout(() => scrollToY(accountYRef.current), 140);
    return () => clearTimeout(timer);
  }, [accountFocus]);
  // v2.10 — 무료 플랜 10개 한도를 없앴습니다. 이제 누구나 개수 제한 없이 저장합니다.
  const visitedCount = pins.filter((p) => p && p.visited === true).length;

  // v2.40.0 — 로그인한 계정이 있을 때만 회원탈퇴 행을 보여 줍니다
  const signedInAccount = !!(cloudUser && (cloudUser.id || cloudUser.email));

  /**
   * 회원탈퇴 실행 — 부모(App)의 핸들러가 서버 삭제 + 세션 정리를 맡고 결과를 돌려줍니다.
   *   · 성공: 창을 닫습니다(부모가 토스트로 알려 줌)
   *   · 실패: 창을 열어 둔 채 실패 문구를 안에 보여 줍니다 — 다시 누를 수 있습니다
   */
  const runDeleteAccount = async () => {
    if (deleteDeleting || typeof onDeleteAccount !== 'function') return;
    setDeleteDeleting(true);
    setDeleteError('');
    const res = await onDeleteAccount();
    setDeleteDeleting(false);
    if (res && res.ok) {
      setDeleteOpen(false);
      return;
    }
    setDeleteError((res && res.message) || '탈퇴하지 못했어요 · 잠시 뒤 다시 시도해 주세요');
  };

  const shareMap = async () => {
    if (!pins.length) {
      onToast('공유할 핀이 아직 없어요');
      return;
    }
    // ☰ 시트가 공유를 직접 처리할 때는 그쪽으로 넘깁니다(같은 동작).
    if (typeof onShareMap === 'function') {
      onShareMap();
      return;
    }
    // v2.54 — 먼저 짧은 공유 링크(`?s=<id>`)를 만들고, 실패하면 기존 `?share=` 링크로 조용히 대체합니다.
    const link = await resolveShareLink(pins);
    const url = link.url;
    const text = shareMessage(pins);
    const lengthNote = shareUrlLengthWarning(url) || link.lengthNote || '';
    if (canNativeShare()) {
      const result = await nativeShare(url, { title: text, text });
      if (result.shared) {
        onToast(lengthNote ? '공유 시트를 열었어요 · ' + lengthNote : '공유 시트를 열었어요');
        return;
      }
      if (result.cancelled) return;
    }
    try {
      await Clipboard.setStringAsync(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
      onToast(lengthNote ? '내 지도 공유 링크를 복사했어요 · ' + lengthNote : '내 지도 공유 링크를 복사했어요 · ' + text);
    } catch (e) {
      onToast('복사에 실패했어요. 다시 시도해 주세요');
    }
  };

  return (
    <View style={[styles.root, panel && styles.rootPanel]} testID={panel ? 'profile-panel' : 'profile-screen'}>
      <ScrollView
        ref={scrollRef}
        {...sheetScroll}
        contentContainerStyle={[
          styles.content,
          panel && styles.contentPanel,
          bottomLift ? { paddingBottom: (panel ? 28 : 32 + tabBar.floatTop) + bottomLift } : null,
        ]}
        showsVerticalScrollIndicator={false}
        testID="profile-scroll"
      >
        {/* ── v2.18 통합 계정 카드 ────────────────────────────────────────
            상훈 님 요청: "상단에 이름 영역과 맨 하단에 클라우드 동기화 & 로그아웃 영역을
                          합쳐서 맨 상단으로 올려줘"
            → 이름·플랜(프로필) + 계정·클라우드 동기화(로그인/로그아웃)를 한 카드로. */}
        <View
          style={styles.card}
          testID="profile-account-card"
          onLayout={(e) => {
            accountYRef.current = (e && e.nativeEvent && e.nativeEvent.layout ? e.nativeEvent.layout.y : 0) || 0;
          }}
        >
          <View style={styles.profileRow}>
            <View style={[styles.avatar, !signedInProfile && styles.avatarGuest]}>
              {signedInProfile ? (
                <Text style={styles.avatarText}>{profileName.slice(0, 1)}</Text>
              ) : (
                <Ionicons name="person-outline" size={22} color={colors.textMuted} />
              )}
            </View>
            <View style={styles.profileText}>
              <Text style={styles.profileName} numberOfLines={1} testID="profile-display-name">
                {profileName}
              </Text>
              {/* v2.20.1 — 로그아웃이면 안내 문장이 한 줄에 다 들어가게 두 줄까지 · 플랜 칩은 숨김 */}
              <Text style={styles.profileHandle} numberOfLines={signedInProfile ? 1 : 2} testID="profile-display-sub">
                {profileSubline}
              </Text>
            </View>
            {signedInProfile && (
              <View style={[styles.planChip, isPro && styles.planChipPro]}>
                <Ionicons
                  name={isPro ? 'sparkles' : 'leaf-outline'}
                  size={12}
                  color={isPro ? colors.white : colors.textSub}
                />
                <Text style={[styles.planChipText, isPro && styles.planChipTextPro]}>
                  {isPro ? 'PRO' : 'FREE'}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.cardDivider} />

          <AccountCard
            embedded
            cloudConfigured={cloudConfigured}
            cloudUser={cloudUser}
            cloudPinCount={cloudPinCount}
            cloudBusy={cloudBusy}
            cloudSyncing={cloudSyncing}
            cloudMessage={cloudMessage}
            onSignIn={onSignIn}
            onSignUp={onSignUp}
            onMagicLink={onMagicLink}
            onOAuth={onOAuth}
            onSignOut={onSignOut}
            onSyncNow={onSyncNow}
            onToast={onToast}
          />
        </View>

        {/* ── v2.19.1 저장 요약 — 예전 ☰ 메뉴의 요약을 이 카드로 가져왔습니다 ───── */}
        <View style={styles.card} testID="profile-summary">
          <View style={styles.cardHead}>
            <Text style={styles.cardTitle}>저장한 장소</Text>
            <Pressable onPress={onGoPaste} hitSlop={8} accessibilityRole="button" accessibilityLabel="핀 추가">
              <Text style={styles.linkText}>+ 핀 추가</Text>
            </Pressable>
          </View>
          <View style={styles.summaryRow}>
            <View style={styles.summaryCell}>
              <Text style={styles.summaryValue}>{count}</Text>
              <Text style={styles.summaryLabel}>저장된 핀</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryCell}>
              <Text style={[styles.summaryValue, { color: colors.visit }]}>{visitedCount}</Text>
              <Text style={styles.summaryLabel}>가본 곳</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryCell}>
              <Text style={styles.summaryValue}>{Math.max(0, count - visitedCount)}</Text>
              <Text style={styles.summaryLabel}>안 가본 곳</Text>
            </View>
          </View>
        </View>

        {/* 지도 공유 */}
        <Pressable style={styles.shareCard} onPress={shareMap} accessibilityRole="button" testID="menu-share">
          <View style={styles.shareIcon}>
            <Ionicons name={copied ? 'checkmark' : 'share-social'} size={18} color={colors.brand} />
          </View>
          <View style={styles.shareText}>
            <Text style={styles.shareTitle}>{copied ? '링크를 복사했어요!' : '내 지도 공유하기'}</Text>
            <Text style={styles.shareSub}>
              {count}곳을 담은 링크 하나로 건네줘요 · 받는 사람은 바로 지도로 열립니다
            </Text>
          </View>
          <Ionicons name="copy-outline" size={17} color={colors.textMuted} />
        </Pressable>

        {/* ── 설정 목록 — 각각 별도 서브 페이지·페이지로 들어갑니다 ──────
            상훈 님 요청: "저장한 장소 · 내지도 공유하기는 분류 관리 상단으로
                          이동 · 내정보 화면 안에 알림 설정 추가"
            v2.40.0 — 상훈 님 요청(IMG_9293): 제보 다음에 `개인정보처리방침` · `이용약관`을
            별도 행으로 두고, `앱 정보`는 그 아래로 내립니다. (시트 하단 고정 푸터는 없앴습니다) */}
        <View style={styles.card} testID="profile-settings-rows">
          <SettingsRow
            icon="pricetags-outline"
            title="분류 관리"
            sub={allCategories(categories).length + '개 분류 · 만들기 · 이름 바꾸기 · 지우기'}
            onPress={() => openSub('categories')}
            testID="profile-row-categories"
          />
          <View style={styles.rowDivider} />
          <SettingsRow
            icon="navigate-circle-outline"
            title="지오펜스 알림 반경"
            sub={'지금 반경 ' + (radiusMeters >= 1000 ? '1km' : radiusMeters + 'm') + ' · 저장한 곳에 가까워지면 알림'}
            onPress={() => openSub('radius')}
            testID="profile-row-radius"
          />
          <View style={styles.rowDivider} />
          <SettingsRow
            icon="notifications-outline"
            title="알림 설정"
            sub={'반경 내 알림 ' + (alertsOn ? '켜짐' : '꺼짐') + ' · 반경 ' + (radiusMeters >= 1000 ? '1km' : radiusMeters + 'm')}
            onPress={() => openSub('alerts')}
            testID="profile-row-alerts"
          />
          <View style={styles.rowDivider} />
          {/* ── v2.23 💬 제안 · 버그 제보 ─────────────────────────────────
              상훈 님 요청: "제안/버그 제보 게시판 있으면 좋겠다" */}
          <SettingsRow
            icon="chatbubble-ellipses-outline"
            title="제안 · 버그 제보"
            sub="기능 아이디어 · 버그 신고 · 👍 공감"
            onPress={() => {
              if (typeof onOpenFeedback === 'function') onOpenFeedback();
            }}
            testID="profile-row-feedback"
          />
          {/* ── v2.40.0 📄 개인정보처리방침 · 이용약관 — 제보 아래 별도 행 ──
              상훈 님 요청(IMG_9293): 시트 발끝의 두 글자 링크 대신 메뉴 행으로.
              주소·이름은 `src/utils/legal.js` 한 곳(로그인 카드와 같은 값)에서 옵니다. */}
          {LEGAL_LINKS.map((item) => (
            <React.Fragment key={item.key}>
              <View style={styles.rowDivider} />
              <SettingsRow
                icon={item.key === 'privacy' ? 'document-text-outline' : 'reader-outline'}
                title={item.label}
                sub={item.desc}
                onPress={() => openLegalPage(item.path)}
                testID={'profile-row-' + item.key}
              />
            </React.Fragment>
          ))}
          <View style={styles.rowDivider} />
          <SettingsRow
            icon="information-circle-outline"
            title="앱 정보"
            sub={APP_INFO_VERSION + ' · ' + APP_INFO_BUNDLE}
            onPress={() => openSub('about')}
            testID="profile-row-about"
          />
          {/* v2.21 — 관리자 계정에만 보이는 어드민 진입점 (일반 사용자 화면에는 노출하지 않음) */}
          {isAdminAccount && typeof onGoAdmin === 'function' ? (
            <>
              <View style={styles.rowDivider} />
              <SettingsRow
                icon="shield-checkmark-outline"
                title="어드민"
                sub="회원 · 장소(핀) 관리 · 인기 장소 지표"
                onPress={onGoAdmin}
                testID="profile-row-admin"
              />
            </>
          ) : null}
          {/* ── v2.40.0 🗑️ 회원탈퇴 — App Store 5.1.1(v): 로그인한 계정은 앱 안에서 지울 수 있어야 합니다.
              설정 목록 맨 끝(어드민 다음)에 두어, 평소에는 눈에 덜 띄고 필요할 때는 찾을 수 있게 했습니다. */}
          {signedInAccount ? (
            <>
              <View style={styles.rowDivider} />
              <SettingsRow
                danger
                icon="person-remove-outline"
                title="회원탈퇴"
                sub="계정과 클라우드에 저장한 데이터를 지웁니다"
                onPress={() => {
                  setDeleteError('');
                  setDeleteOpen(true);
                }}
                testID="profile-row-delete-account"
              />
            </>
          ) : null}
        </View>

        {/* 프로 안내 — 2026-11-21 🙈 상훈 님 요청(IMG_9294): `SHOW_PRO_CARD = false` 동안 DOM 에 아예 없습니다.
            (스위치를 true 로 되돌리면 아래 카드가 예전 그대로 다시 그려집니다) */}
        {SHOW_PRO_CARD ? (
          <View style={styles.proCard} testID="profile-pro-card">
            <View style={styles.proHead}>
              <View style={styles.proBadge}>
                <Ionicons name="sparkles" size={12} color={colors.navy} />
                <Text style={styles.proBadgeText}>PRO</Text>
              </View>
              <Text style={styles.proTitle}>릴스핀 프로</Text>
            </View>
            <View style={styles.priceRow}>
              <Text style={styles.price}>월 2,900원</Text>
              <Text style={styles.priceSub}>연 24,900원 (28% 할인)</Text>
            </View>
            {PRO_FEATURES.map((f) => (
              <View key={f} style={styles.featureRow}>
                <Ionicons name="checkmark" size={15} color={colors.brand} />
                <Text style={styles.featureText}>{f}</Text>
              </View>
            ))}
            <Pressable
              style={[styles.proBtn, isPro && styles.proBtnOn]}
              onPress={onStartPro}
              accessibilityRole="button"
            >
              <Text style={styles.proBtnText}>{isPro ? '프로 플랜 사용 중' : '프로 시작하기'}</Text>
            </Pressable>
          </View>
        ) : null}

        <Text style={styles.footer}>기획 이상훈 · 개발 오돌</Text>
      </ScrollView>

      {/* ── v2.18 서브 페이지 (분류 관리 · 지오펜스 반경 · 앱 정보) ──────────
          v2.19 — ☰ 시트 안(panel)에서는 시트의 헤더가 서브 페이지 제목·뒤로를 맡습니다.
          (그래서 panel 일 때는 여기서 그리지 않습니다) */}
      {sub && !panel ? (
        <View style={styles.subLayer} testID={'profile-sub-' + sub}>
          <View style={styles.subHeader}>
            <Pressable
              style={styles.subBack}
              onPress={closeSub}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="뒤로"
              testID="profile-sub-back"
            >
              {/* v2.19.2 — 상훈 님 요청: 서브 페이지 뒤로 버튼의 한글을 빼고 `‹` 만 보이게 */}
              <Ionicons name="chevron-back" size={20} color={colors.text} />
            </Pressable>
            <Text style={styles.subTitle} numberOfLines={1}>
              {SUB_PAGES[sub].title}
            </Text>
            <View style={styles.subRight} />
          </View>
          <ScrollView
            contentContainerStyle={[
              styles.subContent,
              bottomLift ? { paddingBottom: 32 + tabBar.floatTop + bottomLift } : null,
            ]}
            showsVerticalScrollIndicator={false}
          >
            {sub === 'categories' ? (
              <CategoryManager
                hideTitle
                categories={categories}
                pins={pins}
                onAddCategory={onAddCategory}
                onRenameCategory={onRenameCategory}
                onRemoveCategory={onRemoveCategory}
                onToast={onToast}
              />
            ) : null}
            {sub === 'radius' ? (
              <RadiusSetting radiusMeters={radiusMeters} onChangeRadius={onChangeRadius} />
            ) : null}
            {sub === 'alerts' ? (
              <AlertsSetting
                alertsOn={alertsOn}
                onToggleAlerts={onToggleAlerts}
                radiusMeters={radiusMeters}
                notifyPermission={notifyPermission}
                onOpenRadius={() => setSub('radius')}
                pins={pins}
                onToast={onToast}
              />
            ) : null}
            {sub === 'about' ? <AppInfoCard cloudUser={cloudUser} /> : null}
          </ScrollView>
        </View>
      ) : null}

      {/* ── v2.40.0 🗑️ 회원탈퇴 확인 창 — 두 단계(경고 → 최종)로 한 번 더 읽고 누릅니다 */}
      <DeleteAccountModal
        visible={deleteOpen}
        email={cloudUser && cloudUser.email ? cloudUser.email : ''}
        pinCount={cloudPinCount || 0}
        busy={deleteDeleting}
        error={deleteError}
        onCancel={() => {
          setDeleteOpen(false);
          setDeleteError('');
        }}
        onConfirm={runDeleteAccount}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  // v2.19 — ☰ 시트 본문 모드: 틀은 시트가 잡고, 여기는 내용만.
  rootPanel: { backgroundColor: colors.card },
  contentPanel: {
    backgroundColor: colors.bg,
    paddingBottom: 28,
  },
  // v2.19 — 저장 요약 (예전 ☰ 메뉴의 요약 카드)
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  summaryCell: { flex: 1, alignItems: 'center', gap: 2 },
  summaryDivider: { width: 1, height: 26, backgroundColor: colors.line },
  summaryValue: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.4,
  },
  summaryLabel: { ...typography.tiny, fontSize: 10 },
  headerBadge: {
    backgroundColor: colors.brandSoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  headerBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.brandDark,
  },
  content: {
    paddingHorizontal: 20,
    // v2.15 — 다크 헤더 바로 아래에 첫 카드가 붙어 보이지 않게 살짝 띄웁니다(저장 화면과 같은 규칙).
    paddingTop: 12,
    // v2.18 — 플로팅 탭바(70px) 아래로 마지막 카드가 가리지 않게 여유를 둡니다.
    paddingBottom: 32 + tabBar.floatTop,
    gap: 12,
  },
  // ── v2.18 통합 계정 카드 ────────────────────────────────
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cardBare: {
    // 계정 카드가 통 합 카드 안에 들어갈 때 — 테두리·그림자 없이 내용만
    gap: 10,
  },
  cardSubTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textSub,
    letterSpacing: -0.1,
  },
  cardDivider: {
    height: 1,
    backgroundColor: colors.lineSoft,
    marginVertical: 2,
  },
  rowDivider: {
    height: 1,
    backgroundColor: colors.lineSoft,
    marginLeft: 42,
  },
  // ── v2.18 설정 목록 행 ──────────────────────────────────
  settingIconDanger: { backgroundColor: '#FEE2E2' },
  settingTitleDanger: { color: DANGER },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
  },
  settingRowPressed: {
    opacity: 0.6,
  },
  settingIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingText: {
    flex: 1,
    minWidth: 0,
  },
  settingTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.2,
  },
  settingSub: {
    ...typography.tiny,
    fontSize: 10.5,
    marginTop: 2,
  },
  // ── v2.18 서브 페이지 ───────────────────────────────────
  subLayer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.bg,
    zIndex: 30,
    elevation: 30,
  },
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 11,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  subBack: {
    // v2.19.2 — 화면에는 `‹` 하나(한글 `뒤로` 없음). 제목이 가운데 오도록 자리는 그대로 둡니다.
    minWidth: 68,
    height: 28,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  subTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.2,
  },
  subRight: {
    minWidth: 68,
  },
  subContent: {
    paddingHorizontal: 20,
    paddingTop: 14,
    // v2.18 — 플로팅 탭바가 서브 페이지 위에도 떠 있으므로 그만큼 아래를 비웁니다.
    paddingBottom: 32 + tabBar.floatTop,
    gap: 12,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 16,
    ...cardShadow,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // v2.20.1 — 로그아웃(게스트) 아바타는 브랜드 색 대신 차분한 회색 + 사람 아이콘
  avatarGuest: {
    backgroundColor: colors.lineSoft,
  },
  avatarText: {
    color: colors.white,
    fontSize: 20,
    fontWeight: '800',
  },
  profileText: { flex: 1 },
  profileName: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.3,
  },
  profileHandle: {
    ...typography.sub,
    fontSize: 12,
    marginTop: 3,
  },
  planChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.lineSoft,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
  },
  planChipPro: {
    backgroundColor: colors.brand,
  },
  planChipText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.textSub,
  },
  planChipTextPro: {
    color: colors.white,
  },
  // ── v2.19.1 알림 설정 서브 페이지 ───────────────────────
  alertHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  alertHeadText: {
    flex: 1,
    gap: 4,
  },
  switchTrack: {
    width: 48,
    height: 28,
    borderRadius: 999,
    backgroundColor: colors.line,
    padding: 3,
    justifyContent: 'center',
  },
  switchTrackOn: {
    backgroundColor: colors.visit,
  },
  // v2.51.0 — 지원하지 않는 환경(웹)의 스위치: 눌러도 안 된다는 게 보이게 흐리게
  switchTrackOff: {
    opacity: 0.45,
  },
  switchThumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.white,
    shadowColor: '#0F172A',
    shadowOpacity: 0.18,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  switchThumbOn: {
    alignSelf: 'flex-end',
  },
  alertState: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.lineSoft,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  alertStateOn: {
    backgroundColor: colors.visitSoft,
  },
  alertStateText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '800',
    color: colors.textSub,
  },
  alertStateTextOn: {
    color: colors.visitDark,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 16,
    gap: 10,
    ...cardShadow,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardHeadEnd: {
    justifyContent: 'flex-end',
  },
  cardTitle: { ...typography.h3 },
  linkText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.brand,
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  counterValue: {
    fontSize: 34,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -1,
  },
  counterLimit: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textMuted,
  },
  // v2.10 — 가봤어요 현황 알약
  visitPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 'auto',
    backgroundColor: colors.visitSoft,
    borderWidth: 1,
    borderColor: colors.visitLine,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  visitPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.visitDark,
  },
  progressTrack: {
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.lineSoft,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: colors.brand,
  },
  cardHint: {
    fontSize: 12,
    color: colors.textSub,
    lineHeight: 17,
  },
  // 2026-11-20 — 로그인 카드 맨 아래 동의 안내(두 낱말만 링크)
  legalConsent: {
    marginTop: 10,
    fontSize: 11.5,
    color: colors.textMuted,
    lineHeight: 17,
  },
  legalConsentLink: {
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.brandDark,
    textDecorationLine: 'underline',
  },
  // ── v2.2 분류 관리 카드 ──────────────────────
  catCountChip: {
    backgroundColor: colors.brandSoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  catCountChipText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.brandDark,
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 9,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  catDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  catName: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '800',
    color: colors.text,
  },
  catPinCount: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
  },
  catLock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.lineSoft,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
  },
  catLockText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: colors.textMuted,
  },
  catActions: {
    flexDirection: 'row',
    gap: 4,
  },
  catActionBtn: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: colors.lineSoft,
  },
  catActionText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textSub,
  },
  catDeleteText: {
    color: colors.brandDark,
  },
  catEditBox: {
    paddingVertical: 9,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  catRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  catInput: {
    flex: 1,
    height: 38,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bg,
    paddingHorizontal: 10,
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  catSaveBtn: {
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catSaveText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: colors.white,
  },
  catCancelBtn: {
    height: 34,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: colors.lineSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catCancelText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: colors.textSub,
  },
  catConfirm: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.brandSoft,
    borderRadius: radius.sm,
    paddingHorizontal: 9,
    paddingVertical: 7,
    marginBottom: 6,
  },
  catConfirmText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
    color: colors.brandDark,
  },
  catConfirmBtn: {
    height: 28,
    paddingHorizontal: 11,
    borderRadius: 999,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catConfirmBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.white,
  },
  catAddRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  catAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    height: 38,
    paddingHorizontal: 13,
    borderRadius: radius.sm,
    backgroundColor: colors.navy,
  },
  catAddText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.white,
  },
  catError: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.brandDark,
    marginTop: 5,
  },
  // ── v2.1 계정 · 클라우드 동기화 카드 ──────────────────────
  syncChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.mutedBadge,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  syncChipOn: {
    backgroundColor: colors.brandSoft,
  },
  syncChipText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.mutedBadgeText,
  },
  syncChipTextOn: {
    color: colors.brandDark,
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    padding: 12,
  },
  accountAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountEmail: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.text,
  },
  accountSub: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSub,
    marginTop: 2,
  },
  accountBtnRow: {
    flexDirection: 'row',
    gap: 8,
  },
  syncBtn: {
    flex: 1,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.brand,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  syncBtnBusy: {
    backgroundColor: colors.brandSoft2,
  },
  syncBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.white,
  },
  signOutBtn: {
    flex: 1,
    height: 40,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signOutBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.textSub,
  },
  authToggle: {
    flexDirection: 'row',
    backgroundColor: colors.lineSoft,
    borderRadius: radius.md,
    padding: 3,
    gap: 3,
  },
  authToggleItem: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: radius.sm,
    alignItems: 'center',
  },
  authToggleItemOn: {
    backgroundColor: colors.card,
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  authToggleText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textMuted,
  },
  authToggleTextOn: {
    color: colors.text,
  },
  input: {
    height: 42,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.bg,
    paddingHorizontal: 12,
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  authPrimary: {
    height: 42,
    borderRadius: radius.md,
    backgroundColor: colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  authPrimaryBusy: {
    backgroundColor: colors.navyCard,
  },
  authPrimaryText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.white,
  },
  magicLink: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.brand,
    textAlign: 'center',
    paddingVertical: 2,
  },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  orLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.line,
  },
  orText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textMuted,
  },
  socialRow: {
    flexDirection: 'row',
    gap: 8,
  },
  socialBtn: {
    flex: 1,
    height: 40,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  socialLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textSub,
  },
  // v2.20.1 — 준비 중(Apple) 버튼은 흐리게 + `준비 중` 꼬리표
  socialBtnPending: {
    opacity: 0.45,
  },
  socialPendingBadge: {
    fontSize: 8.5,
    fontWeight: '800',
    color: colors.textSub,
    opacity: 0.9,
  },
  socialPendingLine: {
    fontSize: 10.5,
    fontWeight: '700',
    color: colors.textMuted,
    marginTop: 6,
    lineHeight: 15,
  },
  cloudMessage: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.brandDark,
    lineHeight: 16,
  },
  segment: {
    flexDirection: 'row',
    gap: 8,
  },
  segmentItem: {
    flex: 1,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.bg,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 2,
  },
  segmentItemOn: {
    borderColor: colors.brand,
    backgroundColor: colors.brandSoft,
  },
  segmentLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.textSub,
  },
  segmentLabelOn: {
    color: colors.brandDark,
  },
  segmentHint: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textMuted,
  },
  segmentHintOn: {
    color: colors.brandDark,
  },
  noticeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  noticeText: {
    flex: 1,
    fontSize: 11,
    color: colors.textMuted,
    lineHeight: 16,
  },
  proCard: {
    backgroundColor: colors.navy,
    borderRadius: radius.lg,
    padding: 18,
    gap: 9,
    shadowColor: '#0F172A',
    shadowOpacity: 0.24,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  proHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  proBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.brand,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  proBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.white,
  },
  proTitle: {
    ...typography.h3,
    color: colors.white,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  price: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.white,
    letterSpacing: -0.5,
  },
  priceSub: {
    fontSize: 11,
    fontWeight: '600',
    color: '#8FA0BC',
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  featureText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#D5DCEA',
    flex: 1,
  },
  proBtn: {
    marginTop: 4,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  proBtnOn: {
    backgroundColor: '#2A3B5A',
  },
  proBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.white,
  },
  shareCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 14,
    ...cardShadow,
  },
  shareIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareText: { flex: 1 },
  shareTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
  },
  shareSub: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  infoCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    paddingHorizontal: 16,
    paddingVertical: 6,
    ...cardShadow,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
  },
  infoKey: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSub,
  },
  infoValue: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
  },
  infoDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.line,
  },
  footer: {
    textAlign: 'center',
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 6,
  },
});
