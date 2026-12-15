/**
 * candidateTap — 저장 화면(+) 후보 카드에서 **한 번의 탭이 무엇을 바꾸는지** 한 곳에서 정합니다.
 *
 * v2.52 (2026-12-16 — 상훈 님 제보)
 *   "릴스핀은 체크 누르면 지도가 뜨고 오히려 안 누르면 지도가 뜨는거같네"
 *
 * v2.46 의 후보 카드는 한 탭에 두 가지를 함께 뒤집었습니다.
 *   `toggleSelected(id)` (저장할 곳 체크) + `setPreviewId(prev => prev === id ? null : id)` (지도 미리보기)
 * 둘을 따로 토글하면, 두 상태가 한 번이라도 어긋난 순간부터(전체 해제로 선택만 풀리거나,
 * 새 결과로 미리보기만 닫히거나) **탭마다 서로 반대 방향으로 움직여** 역전이 굳습니다.
 *   (체크됨 · 지도 없음) --탭--> (체크 풀림 · 지도 있음) --탭--> (체크됨 · 지도 없음) …
 * 그래서 "체크하면 지도가 닫히고, 체크를 풀면 지도가 열리는" 것처럼 보였습니다.
 *
 * 이제 역할을 나눕니다.
 *   · 체크박스  → `nextSelection` : 저장할 곳만 바뀝니다. (지도는 그대로)
 *   · 행 본문  → `nextPreview`   : 그 가게 지도만 열고 닫힙니다. (저장 선택은 그대로)
 * 탭 하나가 상태 하나만 움직이므로, 두 상태가 서로를 뒤집는 일 자체가 생길 수 없습니다.
 */

/** 체크박스 탭 — 저장할 후보 목록에서 이 id 를 넣거나 뺍니다. */
export function nextSelection(selectedIds, id) {
  const cur = Array.isArray(selectedIds) ? selectedIds : [];
  if (id == null || id === '') return cur.slice();
  return cur.indexOf(id) >= 0 ? cur.filter((x) => x !== id) : cur.concat(id);
}

/** 행 본문 탭 — 지금 펼쳐 둔 미리보기를 이 id 로 바꾸거나(다른 후보), 같은 후보면 닫습니다. */
export function nextPreview(previewId, id) {
  if (id == null || id === '') return previewId ?? null;
  return previewId === id ? null : id;
}

/**
 * 두 상태를 한 번에 다루는 예전 방식(v2.46) — **회귀 확인용**으로만 남깁니다.
 * `nextSelection` + `nextPreview` 를 같이 적용한 것과 같습니다.
 * (지금 화면은 이 함수를 쓰지 않습니다. 테스트가 "예전에는 이랬다"를 재현하는 데 씁니다.)
 */
export function legacyPressCandidate(state, id) {
  const selectedIds = nextSelection(state.selectedIds, id);
  const previewId = nextPreview(state.previewId, id);
  return { selectedIds, previewId };
}
