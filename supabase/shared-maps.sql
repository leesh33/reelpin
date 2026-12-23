-- ─────────────────────────────────────────────────────────────
-- 릴스핀 v2.54 · 🔗 짧은 공유 링크 (?s=<id>, 약 42자)
-- ─────────────────────────────────────────────────────────────
-- Supabase 대시보드 → SQL Editor 에 이 파일을 통째로 붙여 넣고 Run 하면 됩니다.
-- (다시 실행해도 안전합니다 — `create table if not exists` · `create or replace function`)
--
--  · 왜: 지도 전체를 URL 안에 넣던 `?share=r2-…` 링크는 66곳이면 14,508자 —
--    iOS 사파리 주소창(4,096자)과 일부 메신저에서 잘렸습니다(2026-12-23 제보).
--    이제 공유할 때 서버에 스냅샷을 저장하고 짧은 id 를 받아
--      https://reelpin.vercel.app/?s=<12자>
--    (42자) 링크로 건넵니다. 서버에 못 저장하면 앱이 기존 `?share=r2-…` 링크로 조용히 대체합니다.
--
--  · 앱은 **anon(publishable) 키 + 아래 공개 함수 두 개**만 호출합니다.
--      reelpin_share_map(p_places jsonb) returns text   … 장소 배열을 저장하고 짧은 id 반환
--      reelpin_shared_map(p_id text) returns jsonb      … id 로 places 배열 조회 (없거나 만료면 null)
--    (앱은 이 두 함수를 `src/services/sharedMaps.js` 에서 부릅니다)
--
--  · `public.reelpin_shared_maps` 는 RLS 를 켜고 **정책을 만들지 않습니다** →
--    anon·authenticated 가 표를 직접 select/insert/update/delete 할 수 없고, 위 함수(security definer)로만 접근합니다.
--    (짧은 링크 목록을 통째로 긁어 갈 수 없게 하려는 것입니다 — curation.sql · collab.sql 과 같은 방식)
--
--  · 저장하는 필드는 **허용 목록(화이트리스트)** 만 보존합니다 —
--      name · category · area · lat · lng · placeUrl · placeUrlLabel · naverPlaceId ·
--      phone · address · visited · visitedAt · memo
--    계정 이메일·사용자 id·기기 정보·썸네일 같은 다른 필드는 담지 않습니다.
--    (기존 `?share=r2-` 링크가 담던 필드와 같은 범위입니다)
--
--  · 한 지도 **최대 500곳** · id 는 무작위 12자 base62(72비트) + 충돌 시 재시도(최대 8회).
--  · 링크 만료: **365일**(`expires_at = now() + interval '365 days'`). `expires_at is null` 이면 만료 없음.
--  · service_role 키는 어디에도 쓰지 않습니다.
-- ─────────────────────────────────────────────────────────────

-- 0. 공통 ────────────────────────────────────────────────────
-- 0-1. 짧은 id — 무작위 12자 base62 (대소문자 52 + 숫자 10 = 62글자, 72비트)
--      gen_random_uuid() 의 앞 9바이트에서 뽑습니다 (random() 보다 예측하기 어렵습니다).
create or replace function public.reelpin_share_new_id()
returns text
language plpgsql
volatile
set search_path = public, pg_catalog, pg_temp
as $$
declare
  alphabet constant text := 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  v_bytes  bytea := uuid_send(gen_random_uuid());
  v_n      numeric := 0;
  v_out    text := '';
  i        int;
begin
  for i in 0..8 loop
    v_n := v_n * 256 + get_byte(v_bytes, i);
  end loop;
  for i in 1..12 loop
    v_out := substr(alphabet, 1 + (v_n % 62)::int, 1) || v_out;
    v_n := div(v_n, 62);
  end loop;
  return v_out;
end;
$$;

comment on function public.reelpin_share_new_id() is 'v2.54 — 공유 지도 짧은 id 12자(무작위 base62)';

-- 0-2. 장소 배열 다듬기 — **허용 필드만** 남기고 길이·좌표를 안전하게 (최대 500곳)
create or replace function public.reelpin_share_map_places(p_places jsonb, p_max int default 500)
returns jsonb
language sql
immutable
as $$
  select coalesce(jsonb_agg(x.place order by x.ord), '[]'::jsonb)
  from (
    select
      e.ord,
      jsonb_build_object(
        'name',          left(btrim(coalesce(e.item ->> 'name', '')), 60),
        'category',      left(btrim(coalesce(e.item ->> 'category', '')), 20),
        'area',          left(btrim(coalesce(e.item ->> 'area', '')), 30),
        'lat',           case
                           when btrim(coalesce(e.item ->> 'lat', '')) ~ '^-?[0-9]{1,3}(\.[0-9]+)?$'
                                and (e.item ->> 'lat')::numeric between -90 and 90
                           then (e.item ->> 'lat')::numeric
                           else null
                         end,
        'lng',           case
                           when btrim(coalesce(e.item ->> 'lng', '')) ~ '^-?[0-9]{1,3}(\.[0-9]+)?$'
                                and (e.item ->> 'lng')::numeric between -180 and 180
                           then (e.item ->> 'lng')::numeric
                           else null
                         end,
        'placeUrl',      left(btrim(coalesce(e.item ->> 'placeUrl', '')), 300),
        'placeUrlLabel', left(btrim(coalesce(e.item ->> 'placeUrlLabel', '')), 20),
        'naverPlaceId',  left(regexp_replace(coalesce(e.item ->> 'naverPlaceId', ''), '[^0-9]', '', 'g'), 20),
        'phone',         left(btrim(coalesce(e.item ->> 'phone', '')), 24),
        'address',       left(btrim(coalesce(e.item ->> 'address', '')), 120),
        'visited',       case when (e.item -> 'visited') = 'true'::jsonb then true else false end,
        'visitedAt',     left(btrim(coalesce(e.item ->> 'visitedAt', '')), 32),
        'memo',          left(btrim(coalesce(e.item ->> 'memo', '')), 60)
      ) as place
    from jsonb_array_elements(
           case when jsonb_typeof(p_places) = 'array' then p_places else '[]'::jsonb end
         ) with ordinality as e(item, ord)
    where jsonb_typeof(e.item) = 'object'
      and btrim(coalesce(e.item ->> 'name', '')) <> ''
      and e.ord <= greatest(1, least(coalesce(p_max, 500), 500))
  ) x;
$$;

comment on function public.reelpin_share_map_places(jsonb, int) is
  'v2.54 — 공유 지도 장소 정리(허용 필드만·이름 필수·길이/좌표 검증·최대 500곳)';

-- 1. 테이블 ────────────────────────────────────────────────────
-- 🔗 공유된 내 맛집 지도 (짧은 링크 스냅샷)
create table if not exists public.reelpin_shared_maps (
  id          text primary key,
  places      jsonb not null,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz,
  constraint reelpin_shared_maps_id_fmt      check (id ~ '^[A-Za-z0-9]{8,32}$'),
  constraint reelpin_shared_maps_places_arr  check (jsonb_typeof(places) = 'array' and jsonb_array_length(places) between 1 and 500)
);

create index if not exists reelpin_shared_maps_created_idx
  on public.reelpin_shared_maps (created_at desc);

-- 2. RLS — 정책 없이 켜기만 합니다(직접 접근 차단, 함수로만 접근) ──────────
alter table public.reelpin_shared_maps enable row level security;

revoke all on table public.reelpin_shared_maps from anon, authenticated;
revoke all on function public.reelpin_share_new_id() from public;
revoke all on function public.reelpin_share_map_places(jsonb, int) from public;

-- 3. 공개(앱) 함수 ───────────────────────────────────────────────
-- 3-1. 내 지도 공유 — 장소 배열을 저장하고 짧은 id 를 돌려줍니다.
--      · 배열이 아니거나 비어 있으면 22023 예외 (앱은 이 실패를 보고 `?share=r2-` 로 대체)
--      · 500곳을 넘으면 앞의 500곳만 저장합니다 (앱도 500곳까지만 보냅니다)
create or replace function public.reelpin_share_map(p_places jsonb)
returns text
language plpgsql
security definer
set search_path = public, pg_catalog, pg_temp
as $$
declare
  v_places jsonb;
  v_id     text;
  v_try    int := 0;
begin
  if p_places is null or jsonb_typeof(p_places) <> 'array' then
    raise exception 'places must be an array' using errcode = '22023';
  end if;
  if jsonb_array_length(p_places) > 5000 then
    raise exception 'too many places' using errcode = '22023';
  end if;

  v_places := public.reelpin_share_map_places(p_places, 500);
  if jsonb_array_length(v_places) = 0 then
    raise exception 'places required' using errcode = '22023';
  end if;

  -- 짧은 id 충돌 방지 루프 (12자 base62 — 충돌은 사실상 없지만 primary key 가 막아 줍니다)
  loop
    v_try := v_try + 1;
    v_id := public.reelpin_share_new_id();
    begin
      insert into public.reelpin_shared_maps (id, places, expires_at)
      values (v_id, v_places, now() + interval '365 days');
      return v_id;
    exception when unique_violation then
      if v_try >= 8 then
        raise exception 'could not allocate share id' using errcode = '55000';
      end if;
    end;
  end loop;
end;
$$;

comment on function public.reelpin_share_map(jsonb) is
  'v2.54 — 앱: 내 지도 공유 → 짧은 id 저장·반환 (?s=<id>)';

revoke all on function public.reelpin_share_map(jsonb) from public;
grant execute on function public.reelpin_share_map(jsonb) to anon, authenticated;

-- 3-2. 공유 링크(?s=<id>)로 받은 지도 읽기 — places 배열, 없거나 만료면 null
create or replace function public.reelpin_shared_map(p_id text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_catalog, pg_temp
as $$
declare
  v_id     text := btrim(coalesce(p_id, ''));
  v_places jsonb;
begin
  if v_id !~ '^[A-Za-z0-9]{8,32}$' then
    return null;
  end if;

  select m.places into v_places
  from public.reelpin_shared_maps m
  where m.id = v_id
    and (m.expires_at is null or m.expires_at > now());

  if not found then
    return null;
  end if;
  return v_places;
end;
$$;

comment on function public.reelpin_shared_map(text) is
  'v2.54 — 앱: 짧은 공유 링크의 places 배열 (없거나 만료면 null)';

revoke all on function public.reelpin_shared_map(text) from public;
grant execute on function public.reelpin_shared_map(text) to anon, authenticated;
