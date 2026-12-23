/**
 * test/short-share-test.mjs — v2.54
 * ─────────────────────────────────────────────────────────────
 * 🔗 짧은 공유 링크 `?s=<12자>` (https://reelpin.vercel.app/?s=… = 42자)
 *
 *   A. 순수 함수 — id 읽기 · 링크 만들기 · 허용 필드만 보내기 · 서버 places → 공유 핀
 *   B. 서비스 — RPC `reelpin_share_map` 성공/실패/시간 초과 · `reelpin_shared_map` 읽기 ·
 *              실패하면 기존 `?share=r2-` 링크로 조용히 대체(폴백)
 *   C. SQL — 테이블·제약·RLS·security definer·권한·허용 필드·충돌 방지 루프·만료 처리
 *   D. 화면 배선 — App(?s= 읽기·안내 배너) · MapScreen · ProfileScreen
 *
 * 실행: npm run test:shortshare   (또는 npm test)
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  clearShareFromLocation,
  buildShareUrl,
  buildShortShareUrl,
  decodeSharePins,
  encodeSharedPlaces,
  encodeSharePins,
  parseShortShareFromUrl,
  pinsFromSharedPlaces,
  shareMessage,
  SHARE_URL_SAFE_LEN,
  SHORT_SHARE_ID_LENGTH,
  SHORT_SHARE_ID_PATTERN,
  SHORT_SHARE_MAX_PINS,
  SHORT_SHARE_NOT_FOUND_MESSAGE,
  SHORT_SHARE_PARAM,
} from '../src/utils/shareMap.js';
import {
  SHARED_MAPS_RPC,
  createShortShareLink,
  fetchSharedMap,
  friendlySharedMapError,
  resolveShareLink,
} from '../src/services/sharedMaps.js';
import { __setSupabaseClient, resetSupabaseConfigCache, setSupabaseConfig } from '../src/services/supabase.js';

let fails = 0;
const check = (label, cond, extra) => {
  if (cond) console.log('OK   ' + label);
  else {
    fails += 1;
    console.log('FAIL ' + label + (extra !== undefined ? '  -> ' + extra : ''));
  }
};
const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');

// ── 0. 테스트 재료 ───────────────────────────────────────────
const PINS = [
  {
    id: 'pin-1',
    name: '베통 성수',
    category: '카페',
    area: '성수동',
    lat: 37.5429,
    lng: 127.0552,
    placeUrl: 'https://place.map.kakao.com/123456',
    placeUrlLabel: '카카오맵',
    naverPlaceId: '1234567890',
    phone: '02-1234-5678',
    address: '서울 성동구 연무장7가길 8',
    visited: true,
    visitedAt: '2026-12-20T03:00:00.000Z',
    memo: '점심만 · 웨이팅 20분',
    // ↓ 허용 목록 밖 — 서버로 보내면 안 됩니다
    thumbnail: 'data:image/png;base64,' + 'A'.repeat(200),
    visits: [{ id: 'v1', visitedOn: '2026-12-20' }],
    sourceUrl: 'https://www.instagram.com/reel/xyz/',
    email: 'someone@example.com',
  },
  { id: 'pin-2', name: '연남동 딸기 케이크', category: '디저트', area: '연남동', lat: 37.56, lng: 126.925, address: '서울 마포구 성미산로 0' },
  { id: 'pin-3', name: '좌표 없는 곳', category: '맛집', area: '망원동', lat: null, lng: null },
  { id: 'seed-1', name: '예시 핀', category: '맛집', area: '샘플', lat: 37.5, lng: 127, isSeed: true },
];
const manyPins = Array.from({ length: 66 }, (_, i) => ({
  id: 'pin-' + i,
  name: '가게 ' + i + ' 번호',
  category: i % 10 === 0 ? '카페' : '맛집',
  area: '영등포동',
  lat: 37.5 + i * 0.01,
  lng: 126.9 + i * 0.01,
  placeUrl: 'https://place.map.kakao.com/' + (10000000 + i),
  naverPlaceId: String(10000000 + i),
  phone: '02-0000-' + String(1000 + i),
  address: '서울 영등포구 영등포로 ' + i,
  visited: i % 3 === 0,
  memo: i % 4 === 0 ? '메모 ' + i : '',
}));

// ── A. 순수 함수 ─────────────────────────────────────────────
check('상수: 파라미터 이름 s', SHORT_SHARE_PARAM === 's');
check('상수: id 12자 · 상한 500곳', SHORT_SHARE_ID_LENGTH === 12 && SHORT_SHARE_MAX_PINS === 500);
const shortUrl = buildShortShareUrl('AbCdEf123456');
check(
  '짧은 링크: https://reelpin.vercel.app/?s=<id> · 42자',
  shortUrl === 'https://reelpin.vercel.app/?s=AbCdEf123456' && shortUrl.length === 42,
  shortUrl.length + ' · ' + shortUrl
);
check('짧은 링크: 4,096자 미만 (iOS 사파리 주소창에 안 잘림)', shortUrl.length < SHARE_URL_SAFE_LEN);
check('짧은 링크: origin 끝 슬래시 정리', buildShortShareUrl('AbCdEf123456', { origin: 'https://x.test/' }) === 'https://x.test/?s=AbCdEf123456');
check('짧은 링크: 66곳 r2- 링크(수천 자)와 비교', buildShareUrl(manyPins).length > 4096 && shortUrl.length === 42, buildShareUrl(manyPins).length + ' vs ' + shortUrl.length);

check('id 모양: 12자 base62 통과', SHORT_SHARE_ID_PATTERN.test('AbCdEf123456') && SHORT_SHARE_ID_PATTERN.test('a1B2c3D4e5F6'));
check('id 모양: 너무 짧거나 기호는 거부', !SHORT_SHARE_ID_PATTERN.test('abc') && !SHORT_SHARE_ID_PATTERN.test('abc!@#$%^&*'));

check('주소 읽기: ?s=<id>', parseShortShareFromUrl('?s=AbCdEf123456') === 'AbCdEf123456');
check('주소 읽기: ?tab=paste&s=<id>', parseShortShareFromUrl('?tab=paste&s=AbCdEf123456') === 'AbCdEf123456');
check('주소 읽기: #s=<id>', parseShortShareFromUrl('#s=AbCdEf123456') === 'AbCdEf123456');
check('주소 읽기: ?share=r2-… 는 s 가 아님', parseShortShareFromUrl('?share=r2-AbCdEf123456') === '');
check('주소 읽기: ?ss=1 같은 다른 파라미터는 무시', parseShortShareFromUrl('?ss=AbCdEf123456') === '');
check('주소 읽기: 파라미터 없음 → 빈 값', parseShortShareFromUrl('') === '' && parseShortShareFromUrl('?tab=map') === '');

const sent = encodeSharedPlaces(PINS);
check('보내기: 예시 핀·좌표 없는 핀은 빼고 2곳', sent.length === 2, String(sent.length));
check('보내기: 허용 필드 13개만 담는다', Object.keys(sent[0]).sort().join(',') === ['address', 'area', 'category', 'lat', 'lng', 'memo', 'name', 'naverPlaceId', 'phone', 'placeUrl', 'placeUrlLabel', 'visited', 'visitedAt'].sort().join(','), Object.keys(sent[0]).join(','));
check('보내기: 썸네일·방문 기록·이메일 등 다른 필드는 안 담는다', !('thumbnail' in sent[0]) && !('visits' in sent[0]) && !('email' in sent[0]) && !('sourceUrl' in sent[0]) && JSON.stringify(sent).indexOf('data:image') < 0 && JSON.stringify(sent).indexOf('someone@example.com') < 0);
check('보내기: 메모·방문·전화·매장 URL·naverPlaceId 보존', sent[0].memo === '점심만 · 웨이팅 20분' && sent[0].visited === true && sent[0].phone === '02-1234-5678' && sent[0].placeUrl === 'https://place.map.kakao.com/123456' && sent[0].naverPlaceId === '1234567890');
check('보내기: 좌표는 숫자', sent[0].lat === 37.5429 && sent[0].lng === 127.0552);
check('보내기: 66곳 그대로', encodeSharedPlaces(manyPins).length === 66);
const huge = Array.from({ length: 620 }, (_, i) => ({ name: '곳 ' + i, category: '맛집', lat: 37.5, lng: 127 }));
check('보내기: 500곳 상한', encodeSharedPlaces(huge).length === SHORT_SHARE_MAX_PINS);
check('보내기: 긴 값은 상한 길이로 자른다', encodeSharedPlaces([{ name: '가'.repeat(99), memo: '나'.repeat(99), address: '다'.repeat(200), lat: 37.5, lng: 127 }])[0].name.length === 60);

// 서버(places 배열) → 화면 공유 핀: 기존 ?share=r2- 디코더와 같은 모양
const fromServer = pinsFromSharedPlaces(JSON.parse(JSON.stringify(sent)));
check('읽기: 2곳 → 공유 핀 2개', fromServer.length === 2, String(fromServer.length));
check('읽기: id share-<순번> · shared:true · platform share', fromServer[0].id === 'share-0' && fromServer[0].shared === true && fromServer[0].platform === 'share' && fromServer[1].id === 'share-1');
check('읽기: 메모·방문·전화·매장 URL·주소 그대로', fromServer[0].memo === '점심만 · 웨이팅 20분' && fromServer[0].visited === true && fromServer[0].phone === '02-1234-5678' && fromServer[0].placeUrl === 'https://place.map.kakao.com/123456' && fromServer[0].address === '서울 성동구 연무장7가길 8');
check('읽기: 기본값은 r2- 디코더와 같다', fromServer[1].category === '디저트' && fromServer[1].note === '공유받은 맛집 지도' && fromServer[1].menuTags.length === 0 && fromServer[1].visitedAt === '' && fromServer[1].menuTags !== fromServer[0].menuTags);
const viaR2 = decodeSharePins(encodeSharePins(PINS)).pins;
check('읽기: r2- 디코더 결과와 같은 필드 구성', Object.keys(fromServer[0]).sort().join(',') === Object.keys(viaR2[0]).sort().join(','), Object.keys(fromServer[0]).join(',') + ' vs ' + Object.keys(viaR2[0]).join(','));
check('읽기: 이름 없는 항목 + 잘못된 좌표는 버린다', pinsFromSharedPlaces([{ name: '', lat: 37.5, lng: 127 }, { name: '위도 초과', lat: 999, lng: 127 }, { name: '좌표 없음' }, { name: '정상', lat: 37.5, lng: 127 }]).map((p) => p.name).join(',') === '정상');
check('읽기: 배열이 아니면 빈 배열', pinsFromSharedPlaces(null).length === 0 && pinsFromSharedPlaces('nope').length === 0);

// 주소창의 s 지우기 (window 가짜)
const store = {
  location: { href: 'https://reelpin.vercel.app/?s=AbCdEf123456&tab=map', search: '?s=AbCdEf123456&tab=map', hash: '', pathname: '/' },
  history: {
    last: null,
    replaceState(_a, _b, url) {
      this.last = url;
    },
  },
};
globalThis.window = store;
check('정리: 주소에서 s 만 지운다(다른 파라미터 유지)', clearShareFromLocation() === true && store.history.last === '/?tab=map', String(store.history.last));
store.location.href = 'https://reelpin.vercel.app/?share=r2-abc';
store.location.search = '?share=r2-abc';
store.history.last = null;
check('정리: 기존 share 파라미터도 그대로 지운다', clearShareFromLocation() === true && store.history.last === '/', String(store.history.last));
store.location.href = 'https://reelpin.vercel.app/?tab=map';
store.location.search = '?tab=map';
store.history.last = null;
check('정리: 지울 파라미터 없으면 false', clearShareFromLocation() === false && store.history.last === null);
delete globalThis.window;

// ── B. 서비스 (가짜 Supabase 클라이언트) ─────────────────────
const rpcCalls = [];
const makeClient = (handlers) => ({
  rpc: async (name, params) => {
    rpcCalls.push({ name, params });
    const h = handlers[name];
    if (typeof h === 'function') return h(params);
    return { data: null, error: { code: 'PGRST202', message: 'Could not find the function' } };
  },
});

// B-1. 짧은 링크 만들기 성공
rpcCalls.length = 0;
const shortId = 'AbCdEf123456';
const okClient = makeClient({
  reelpin_share_map: () => ({ data: shortId, error: null }),
  reelpin_shared_map: () => ({ data: null, error: null }),
});
const created = await createShortShareLink(manyPins, { client: okClient });
check('생성: RPC 이름 reelpin_share_map · p_places 로 보낸다', rpcCalls.length === 1 && rpcCalls[0].name === SHARED_MAPS_RPC.create && Array.isArray(rpcCalls[0].params.p_places), JSON.stringify(rpcCalls[0] && rpcCalls[0].name));
check('생성: 66곳 전송', rpcCalls[0].params.p_places.length === 66);
check('생성: 허용 필드만 전송(썸네일·이메일 없음)', Object.keys(rpcCalls[0].params.p_places[0]).every((k) => ['name', 'category', 'area', 'lat', 'lng', 'placeUrl', 'placeUrlLabel', 'naverPlaceId', 'phone', 'address', 'visited', 'visitedAt', 'memo'].indexOf(k) >= 0));
check('생성: 성공 → ok · id · 42자 URL · 66곳', created.ok === true && created.id === shortId && created.url === 'https://reelpin.vercel.app/?s=' + shortId && created.url.length === 42 && created.placeCount === 66, JSON.stringify(created).slice(0, 200));

// B-2. 실패들 → 예외 없이 ok:false
const missingClient = makeClient({});
const missing = await createShortShareLink(manyPins, { client: missingClient });
check('생성: SQL 미적용(PGRST202) → ok:false + 안내', missing.ok === false && missing.message.indexOf('shared-maps.sql') >= 0, missing.message);
check('생성: 안내 문구 매핑', friendlySharedMapError({ code: 'PGRST202', message: 'Could not find the function' }).indexOf('shared-maps.sql') >= 0 && friendlySharedMapError({ code: '42501', message: 'permission denied' }).indexOf('권한') >= 0);
const throwClient = { rpc: async () => { throw new Error('offline'); } };
const thrown = await createShortShareLink(manyPins, { client: throwClient });
check('생성: 네트워크 예외 → ok:false (throw 없음)', thrown.ok === false && !!thrown.message);
const badIdClient = makeClient({ reelpin_share_map: () => ({ data: '', error: null }) });
const badId = await createShortShareLink(manyPins, { client: badIdClient });
check('생성: 빈 id 응답 → ok:false', badId.ok === false);
const badId2 = await createShortShareLink(manyPins, { client: makeClient({ reelpin_share_map: () => ({ data: '!!', error: null }) }) });
check('생성: 모양이 틀린 id → ok:false', badId2.ok === false);
const noPins = await createShortShareLink([], { client: okClient });
check('생성: 핀 0곳 → ok:false', noPins.ok === false);
const slowClient = { rpc: () => new Promise(() => {}) };
const timedOut = await createShortShareLink(manyPins, { client: slowClient, timeoutMs: 40 });
check('생성: 응답 없음(시간 초과) → ok:false', timedOut.ok === false, timedOut.message);

// B-3. 읽기
rpcCalls.length = 0;
const store2 = new Map([[shortId, JSON.parse(JSON.stringify(sent))]]);
const roundTripClient = makeClient({
  reelpin_share_map: (p) => ({ data: shortId, error: null }),
  reelpin_shared_map: (p) => ({ data: store2.get(p.p_id) || null, error: null }),
});
const fetched = await fetchSharedMap(shortId, { client: roundTripClient });
check('읽기: RPC 이름 reelpin_shared_map · p_id', rpcCalls[0] && rpcCalls[0].name === SHARED_MAPS_RPC.read && rpcCalls[0].params.p_id === shortId, JSON.stringify(rpcCalls[0]));
check('읽기: 성공 → 공유 핀 2곳 · 메모 보존', fetched.ok === true && fetched.count === 2 && fetched.pins[0].memo === '점심만 · 웨이팅 20분', JSON.stringify(fetched).slice(0, 160));
const notFound = await fetchSharedMap('ZzZzZzZzZzZz', { client: roundTripClient });
check('읽기: 없는 id(null) → ok:false · 명확한 안내 문구', notFound.ok === false && notFound.message === SHORT_SHARE_NOT_FOUND_MESSAGE && SHORT_SHARE_NOT_FOUND_MESSAGE === '공유 링크를 찾을 수 없어요 · 만료되었거나 잘못된 링크예요.', notFound.message);
rpcCalls.length = 0;
const invalidId = await fetchSharedMap('abc!', { client: roundTripClient });
check('읽기: 모양이 틀린 id → RPC 를 부르지 않고 안내', invalidId.ok === false && rpcCalls.length === 0 && invalidId.message === SHORT_SHARE_NOT_FOUND_MESSAGE);
const readErr = await fetchSharedMap(shortId, { client: missingClient });
check('읽기: RPC 오류(SQL 미적용) → ok:false · 예외 없음', readErr.ok === false && !!readErr.message);

// B-4. 공유 버튼 진입점 — 짧은 링크 우선 · 실패하면 r2- 폴백
const linkOk = await resolveShareLink(manyPins, { client: okClient });
check('공유: 짧은 링크 성공 → 42자 · short:true · 길이 경고 없음', linkOk.short === true && linkOk.url.length === 42 && linkOk.url.indexOf('?s=') > 0 && linkOk.lengthNote === '', JSON.stringify(linkOk).slice(0, 200));
const linkFallback = await resolveShareLink(manyPins, { client: missingClient });
check('공유: RPC 실패 → 기존 ?share=r2- 링크로 조용히 대체', linkFallback.short === false && linkFallback.url === buildShareUrl(manyPins) && linkFallback.url.indexOf('?share=r2-') > 0, linkFallback.url.slice(0, 60));
check('공유: 대체 링크가 길면(66곳 > 4,096자) 기존 길이 경고가 붙는다', linkFallback.url.length > 4096 && linkFallback.lengthNote.indexOf(String(linkFallback.url.length)) >= 0 && linkFallback.lengthNote.indexOf('잘릴 수') >= 0, linkFallback.lengthNote);
const linkThrow = await resolveShareLink(manyPins, { client: throwClient });
check('공유: 네트워크 예외에도 r2- 폴백(중단 없음)', linkThrow.short === false && linkThrow.url.indexOf('?share=r2-') > 0);
const linkSlow = await resolveShareLink(manyPins, { client: slowClient, timeoutMs: 40 });
check('공유: 시간 초과에도 r2- 폴백', linkSlow.short === false && linkSlow.url.indexOf('?share=r2-') > 0);

// 설정 없음(로컬 전용) — Node 에서는 /api/auth-config 를 부르지 않고 not-web → 설정 없음 → 폴백
setSupabaseConfig(null);
resetSupabaseConfigCache();
__setSupabaseClient(null);
const linkNoConfig = await resolveShareLink(PINS);
check('공유: Supabase 설정 없음 → r2- 폴백', linkNoConfig.short === false && linkNoConfig.url.indexOf('?share=r2-') > 0 && linkNoConfig.fallbackReason.length > 0, linkNoConfig.fallbackReason);
check('공유: 짧은 링크 45자 → 42자 · 메시지 문구', shareMessage(manyPins).indexOf('66곳') > 0);

// ── C. SQL (파일 텍스트 검사) ─────────────────────────────────
const sql = read('supabase/shared-maps.sql');
check('SQL: 테이블 reelpin_shared_maps · id text PK · places jsonb · created_at · expires_at', sql.indexOf('create table if not exists public.reelpin_shared_maps') > 0 && /id\s+text primary key/.test(sql) && /places\s+jsonb not null/.test(sql) && /created_at\s+timestamptz not null default now\(\)/.test(sql) && /expires_at\s+timestamptz/.test(sql));
check('SQL: places 배열 · 1~500곳 제약', sql.indexOf("jsonb_typeof(places) = 'array' and jsonb_array_length(places) between 1 and 500") > 0);
check('SQL: id 모양 제약(base62 8~32자)', sql.indexOf("check (id ~ '^[A-Za-z0-9]{8,32}$')") > 0);
check('SQL: RLS 켜고 anon·authenticated 직접 접근 회수', /alter table public\.reelpin_shared_maps enable row level security/.test(sql) && /revoke all on table public\.reelpin_shared_maps from anon, authenticated/.test(sql));
check('SQL: 정책(policy)을 만들지 않는다', !/create policy/i.test(sql));
check('SQL: 공개 함수 두 개 + security definer', sql.indexOf('function public.reelpin_share_map(p_places jsonb)') > 0 && sql.indexOf('function public.reelpin_shared_map(p_id text)') > 0 && (sql.match(/security definer/g) || []).length >= 2);
check('SQL: 반환형 — share_map → text · shared_map → jsonb', /function public\.reelpin_share_map\(p_places jsonb\)\s*\nreturns text/.test(sql) && /function public\.reelpin_shared_map\(p_id text\)\s*\nreturns jsonb/.test(sql));
check('SQL: anon·authenticated 에 두 함수 실행 권한만', sql.indexOf('grant execute on function public.reelpin_share_map(jsonb) to anon, authenticated') > 0 && sql.indexOf('grant execute on function public.reelpin_shared_map(text) to anon, authenticated') > 0);
check('SQL: 허용 필드 화이트리스트(이름·분류·동네·좌표·placeUrl·naverPlaceId·phone·address·visited·memo)', ['name', 'category', 'area', 'lat', 'lng', 'placeUrl', 'placeUrlLabel', 'naverPlaceId', 'phone', 'address', 'visited', 'visitedAt', 'memo'].every((k) => sql.indexOf("'" + k + "'") > 0));
check('SQL: 계정·썸네일·방문기록 같은 다른 필드는 저장하지 않는다', !/'email'/.test(sql) && !/'thumbnail'/.test(sql) && !/'visits'/.test(sql) && !/'user_id'/.test(sql) && !/'userId'/.test(sql));
check('SQL: 무작위 base62 12자 id + 충돌 시 unique_violation 재시도', sql.indexOf('reelpin_share_new_id') > 0 && sql.indexOf('ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789') > 0 && sql.indexOf('for i in 1..12 loop') > 0 && sql.indexOf('exception when unique_violation') > 0 && sql.indexOf('v_try >= 8') > 0);
check('SQL: 입력 검증 — 배열 여부·비어 있음·상한', sql.indexOf("jsonb_typeof(p_places) <> 'array'") > 0 && sql.indexOf("jsonb_array_length(v_places) = 0") > 0 && sql.indexOf('jsonb_array_length(p_places) > 5000') > 0 && sql.indexOf('least(coalesce(p_max, 500), 500)') > 0);
check('SQL: 만료 확인 — expires_at is null or expires_at > now()', sql.indexOf('m.expires_at is null or m.expires_at > now()') > 0);
check('SQL: 만료 365일 · null 이면 만료 없음 주석', sql.indexOf("interval '365 days'") > 0 && sql.indexOf('expires_at is null') > 0);
check('SQL: 없는/만료 id → null 반환', /if not found then\s*\n\s*return null;/.test(sql));
check('SQL: service_role 키를 쓰지 않는다', !/service_role\s*[=:]/.test(sql) && sql.indexOf('SUPABASE_SERVICE') < 0);
check('SQL: 기존 테이블·데이터를 건드리지 않는다', !/drop table|truncate|delete from|insert into public\.pins/i.test(sql) && (sql.match(/create table if not exists public\./g) || []).length === 1);
check('SQL: 다시 실행해도 안전(if not exists · create or replace)', sql.indexOf('create table if not exists') > 0 && (sql.match(/^create or replace function/gm) || []).length === 4);

// ── D. 화면 배선 ─────────────────────────────────────────────
const app = read('App.js');
const map = read('src/screens/MapScreen.js');
const profile = read('src/screens/ProfileScreen.js');
const service = read('src/services/sharedMaps.js');

check('서비스: RPC 이름 reelpin_share_map / reelpin_shared_map', service.indexOf("create: 'reelpin_share_map'") > 0 && service.indexOf("read: 'reelpin_shared_map'") > 0);
check('서비스: 실패하면 buildShareUrl(pins, options) 로 대체', service.indexOf('buildShareUrl(pins, options)') > 0 && service.indexOf('shareUrlLengthWarning(url)') > 0);
check('App: ?s=<id> 를 읽어 reelpin_shared_map 으로 불러온다', app.indexOf('readShortShareIdFromLocation()') > 0 && app.indexOf('fetchSharedMap(shortId)') > 0 && app.indexOf('setSharedPins(res.pins)') > 0);
check('App: 없는/만료 id 안내 배너 문구', app.indexOf('SHORT_SHARE_NOT_FOUND_MESSAGE') > 0 || app.indexOf('공유 링크를 찾을 수 없어요') > 0);
check('App: ?s= 는 ?share= 가 있을 때 양보(하위 호환)', /if \(readShareFromLocationDetailed\(\)\.status !== 'none'\) return undefined;/.test(app));
check('App: 지도 공유가 resolveShareLink(pins) 를 쓴다', app.indexOf('resolveShareLink(pins)') > 0);
check('MapScreen: 지도 공유가 resolveShareLink(pins) 를 쓴다', map.indexOf('resolveShareLink(pins)') > 0 && map.indexOf('link.url') > 0);
check('MapScreen: 공유 길이 경고는 실제 링크 기준(shareUrlLengthWarning(url))', map.indexOf('shareUrlLengthWarning(url)') > 0);
check('ProfileScreen: 내 지도 공유가 resolveShareLink(pins) 를 쓴다', profile.indexOf('resolveShareLink(pins)') > 0 && profile.indexOf('shareUrlLengthWarning(url)') > 0);
check('기존 r2- 링크 읽기·미리보기 배선은 그대로', app.indexOf('readShareFromLocationDetailed()') > 0 && app.indexOf('sharedNotice={shareNotice}') > 0 && map.indexOf('previewPins.concat(own)') > 0);
check('clearShareFromLocation: share 와 s 둘 다 지운다', read('src/utils/shareMap.js').indexOf('url.searchParams.delete(SHORT_SHARE_PARAM)') > 0);

if (fails) {
  console.log('\nSHORT_SHARE_FAILED (' + fails + ')');
  process.exit(1);
}
console.log('\nSHORT_SHARE_OK');
