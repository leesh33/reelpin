-- ─────────────────────────────────────────────────────────────
-- 릴스핀 v2.50.0 · 🤝 공동 컬렉션(보드) · 🗳️ 맛집 투표
-- ─────────────────────────────────────────────────────────────
-- Supabase 대시보드 → SQL Editor 에 이 파일을 통째로 붙여 넣고 Run 하면 됩니다.
-- (다시 실행해도 안전합니다 — `create table if not exists` · `create or replace function`)
--
--  · 앱은 **anon(publishable) 키 + 아래 공개 함수**만 호출합니다.
--      reelpin_board_create(p_title, p_description, p_emoji, p_color, p_places, p_owner_nick)
--          … 내 컬렉션을 공동 보드로 올리고 참여 코드(6자리)를 발급
--      reelpin_board_get(p_code, p_id)
--          … 코드 또는 링크(id)로 보드 하나 읽기 — 장소 + 지금까지의 표 전체
--      reelpin_board_vote(p_id, p_place_key, p_voter_id, p_nick, p_voted)
--          … 👍 한 표 / 취소 — 한 사람·한 장소에 한 표(PK), 결과로 보드 전체
--      reelpin_board_add_places(p_id, p_places)
--          … 보드에 장소 더하기 — 기존 키는 건드리지 않아 표가 사라지지 않음
--
--  · 두 테이블은 RLS 를 켜고 **정책을 만들지 않습니다** → anon·authenticated 가 표를 직접
--    읽거나 쓸 수 없고, 위 함수(security definer)로만 접근합니다.
--    (보드 목록을 통째로 긁어 갈 수 없게 하려는 것입니다 — 기존 curation.sql 과 같은 방식)
--  · 투표자는 **로그인 없이** 이 기기가 만든 임의 UUID + 닉네임으로만 구분합니다.
--    보드·표에는 이름·분류·동네·주소·좌표만 담고, 메모·전화번호·계정 이메일은 담지 않습니다.
--  · service_role 키는 어디에도 쓰지 않습니다.
--  · 남용 방지: 제목 28자·장소 40곳·닉네임 12자·보드당 표 4,000개 상한.
-- ─────────────────────────────────────────────────────────────

-- 0. 공통 ────────────────────────────────────────────────────
-- 0-1. 참여 코드 무작위 6자리 (헷갈리는 I·O·0·1 은 뺀 32글자)
create or replace function public.reelpin_board_new_code()
returns text
language plpgsql
volatile
as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  out_code text := '';
  i int;
begin
  for i in 1..6 loop
    out_code := out_code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
  end loop;
  return out_code;
end;
$$;

comment on function public.reelpin_board_new_code() is 'v2.50 — 공동 보드 참여 코드 6자리';

-- 0-2. 장소 배열 다듬기 — 이름 필수 · 길이/좌표 검증 · **키는 이름+좌표 해시**(없으면 md5)
create or replace function public.reelpin_board_normalize_places(p_places jsonb, p_max int default 40)
returns jsonb
language sql
immutable
as $$
  select coalesce(jsonb_agg(x.place order by x.ord), '[]'::jsonb)
  from (
    select
      e.ord,
      jsonb_build_object(
        'key', case
                 when lower(btrim(coalesce(e.item ->> 'key', ''))) ~ '^[a-z0-9-]{3,40}$'
                 then lower(btrim(e.item ->> 'key'))
                 else 'p' || substr(md5(
                        lower(btrim(coalesce(e.item ->> 'name', ''))) || '|' ||
                        coalesce(btrim(coalesce(e.item ->> 'lat', '')), '') || '|' ||
                        coalesce(btrim(coalesce(e.item ->> 'lng', '')), '')
                      ), 1, 10)
               end,
        'name',     left(btrim(coalesce(e.item ->> 'name', '')), 80),
        'category', left(btrim(coalesce(e.item ->> 'category', '')), 20),
        'area',     left(btrim(coalesce(e.item ->> 'area', '')), 40),
        'address',  left(btrim(coalesce(e.item ->> 'address', '')), 160),
        'lat',      case
                      when btrim(coalesce(e.item ->> 'lat', '')) ~ '^-?[0-9]{1,3}(\.[0-9]+)?$'
                      then (e.item ->> 'lat')::numeric
                      else null
                    end,
        'lng',      case
                      when btrim(coalesce(e.item ->> 'lng', '')) ~ '^-?[0-9]{1,3}(\.[0-9]+)?$'
                      then (e.item ->> 'lng')::numeric
                      else null
                    end
      ) as place
    from jsonb_array_elements(
           case when jsonb_typeof(p_places) = 'array' then p_places else '[]'::jsonb end
         ) with ordinality as e(item, ord)
    where btrim(coalesce(e.item ->> 'name', '')) <> ''
      and e.ord <= greatest(1, least(coalesce(p_max, 40), 40))
  ) x;
$$;

comment on function public.reelpin_board_normalize_places(jsonb, int) is
  'v2.50 — 보드 장소 정리(이름 필수·길이·좌표 검증·키 생성)';

-- 1. 테이블 ────────────────────────────────────────────────────
-- 1-1. 🤝 공동 보드 (모임·테마 컬렉션)
create table if not exists public.reelpin_boards (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique,
  title       text not null,
  description text not null default '',
  emoji       text not null default '🗳️',
  color       text not null default '#0D9488',
  places      jsonb not null default '[]'::jsonb,
  owner_id    uuid references auth.users (id) on delete set null,
  owner_nick  text not null default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint reelpin_boards_code_fmt    check (code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  constraint reelpin_boards_title_len   check (char_length(btrim(title)) between 1 and 28),
  constraint reelpin_boards_desc_len    check (char_length(description) <= 40),
  constraint reelpin_boards_emoji_len   check (char_length(emoji) <= 8),
  constraint reelpin_boards_color_hex   check (color ~ '^#[0-9a-fA-F]{6}$'),
  constraint reelpin_boards_owner_len   check (char_length(owner_nick) <= 12),
  constraint reelpin_boards_places_arr  check (jsonb_typeof(places) = 'array' and jsonb_array_length(places) between 1 and 40)
);

create index if not exists reelpin_boards_created_idx on public.reelpin_boards (created_at desc);

-- 1-2. 🗳️ 보드 장소별 투표 — (보드, 장소, 투표자) 하나가 한 표
create table if not exists public.reelpin_board_votes (
  board_id   uuid not null references public.reelpin_boards (id) on delete cascade,
  place_key  text not null,
  voter_id   text not null,
  nick       text not null default '',
  created_at timestamptz not null default now(),
  constraint reelpin_board_votes_pkey      primary key (board_id, place_key, voter_id),
  constraint reelpin_board_votes_key_fmt   check (place_key ~ '^[a-z0-9-]{3,40}$'),
  constraint reelpin_board_votes_voter_fmt check (voter_id ~ '^[A-Za-z0-9-]{8,64}$'),
  constraint reelpin_board_votes_nick_len  check (char_length(nick) <= 12)
);

create index if not exists reelpin_board_votes_board_idx on public.reelpin_board_votes (board_id, place_key);

-- 2. RLS — 정책 없이 켜기만 합니다(직접 접근 차단, 함수로만 접근) ──────────
alter table public.reelpin_boards       enable row level security;
alter table public.reelpin_board_votes  enable row level security;

revoke all on table public.reelpin_boards      from anon, authenticated;
revoke all on table public.reelpin_board_votes from anon, authenticated;
revoke all on function public.reelpin_board_new_code() from public;
revoke all on function public.reelpin_board_normalize_places(jsonb, int) from public;

-- 3. 내부 헬퍼 — 보드 하나의 응답 모양 (함수 안에서만 씁니다) ────────────────
create or replace function public.reelpin_board_payload(p_id uuid)
returns jsonb
language sql
security definer
set search_path = public, auth
as $$
  select jsonb_build_object(
           'id',               b.id,
           'code',             b.code,
           'title',            b.title,
           'description',      b.description,
           'emoji',            b.emoji,
           'color',            b.color,
           'places',           b.places,
           'ownerNick',        b.owner_nick,
           'placeCount',       jsonb_array_length(b.places),
           'votes',            coalesce((
                                 select jsonb_agg(
                                          jsonb_build_object(
                                            'placeKey', v.place_key,
                                            'voterId',  v.voter_id,
                                            'nick',     v.nick,
                                            'at',       v.created_at
                                          )
                                          order by v.created_at asc
                                        )
                                 from public.reelpin_board_votes v
                                 where v.board_id = b.id
                               ), '[]'::jsonb),
           'voteCount',        (select count(*) from public.reelpin_board_votes v where v.board_id = b.id),
           'participantCount', (select count(distinct v.voter_id) from public.reelpin_board_votes v where v.board_id = b.id),
           'createdAt',        b.created_at,
           'updatedAt',        b.updated_at
         )
  from public.reelpin_boards b
  where b.id = p_id;
$$;

comment on function public.reelpin_board_payload(uuid) is 'v2.50 — 보드 응답 모양(내부용)';

revoke all on function public.reelpin_board_payload(uuid) from public;
revoke all on function public.reelpin_board_payload(uuid) from anon;
revoke all on function public.reelpin_board_payload(uuid) from authenticated;

-- 4. 공개(앱) 함수 ───────────────────────────────────────────────
-- 4-1. 보드 만들기 — 참여 코드 발급 (충돌하면 다시 뽑기)
create or replace function public.reelpin_board_create(
  p_title text,
  p_description text default '',
  p_emoji text default '🗳️',
  p_color text default '#0D9488',
  p_places jsonb default '[]'::jsonb,
  p_owner_nick text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_title  text  := left(btrim(coalesce(p_title, '')), 28);
  v_places jsonb := public.reelpin_board_normalize_places(p_places, 40);
  v_code   text;
  v_try    int   := 0;
  v_id     uuid;
  v_owner  uuid  := auth.uid();
begin
  if v_title = '' then
    raise exception 'board title required' using errcode = '22023';
  end if;
  if jsonb_array_length(v_places) = 0 then
    raise exception 'board places required' using errcode = '22023';
  end if;

  loop
    v_try := v_try + 1;
    v_code := public.reelpin_board_new_code();
    begin
      insert into public.reelpin_boards (code, title, description, emoji, color, places, owner_id, owner_nick)
      values (
        v_code,
        v_title,
        left(btrim(coalesce(p_description, '')), 40),
        left(coalesce(nullif(btrim(coalesce(p_emoji, '')), ''), '🗳️'), 8),
        case when coalesce(p_color, '') ~ '^#[0-9a-fA-F]{6}$' then p_color else '#0D9488' end,
        v_places,
        v_owner,
        left(btrim(coalesce(p_owner_nick, '')), 12)
      )
      returning id into v_id;
      exit;
    exception when unique_violation then
      if v_try >= 25 then
        raise exception 'board code exhausted' using errcode = '54000';
      end if;
    end;
  end loop;

  return jsonb_build_object('ok', true, 'board', public.reelpin_board_payload(v_id));
end;
$$;

comment on function public.reelpin_board_create(text, text, text, text, jsonb, text) is
  'v2.50 — 앱: 공동 보드 만들기(참여 코드 발급)';

revoke all on function public.reelpin_board_create(text, text, text, text, jsonb, text) from public;
grant execute on function public.reelpin_board_create(text, text, text, text, jsonb, text) to anon, authenticated;

-- 4-2. 코드·링크로 보드 읽기
create or replace function public.reelpin_board_get(p_code text default null, p_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_id uuid;
begin
  if p_id is not null then
    select b.id into v_id from public.reelpin_boards b where b.id = p_id;
  else
    select b.id into v_id
      from public.reelpin_boards b
     where b.code = upper(regexp_replace(coalesce(p_code, ''), '[\s-]', '', 'g'));
  end if;

  if v_id is null then
    return jsonb_build_object('ok', false, 'error', 'not-found');
  end if;

  return jsonb_build_object('ok', true, 'board', public.reelpin_board_payload(v_id));
end;
$$;

comment on function public.reelpin_board_get(text, uuid) is 'v2.50 — 앱: 코드·링크로 공동 보드 하나';

revoke all on function public.reelpin_board_get(text, uuid) from public;
grant execute on function public.reelpin_board_get(text, uuid) to anon, authenticated;

-- 4-3. 👍 한 표 / 취소
create or replace function public.reelpin_board_vote(
  p_id uuid,
  p_place_key text,
  p_voter_id text,
  p_nick text,
  p_voted boolean default true
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_board  public.reelpin_boards;
  v_key    text := lower(btrim(coalesce(p_place_key, '')));
  v_voter  text := btrim(coalesce(p_voter_id, ''));
  v_nick   text := left(btrim(coalesce(p_nick, '')), 12);
  v_count  int;
begin
  select * into v_board from public.reelpin_boards b where b.id = p_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not-found');
  end if;
  if v_voter !~ '^[A-Za-z0-9-]{8,64}$' then
    raise exception 'voter id required' using errcode = '22023';
  end if;
  if v_nick = '' then
    raise exception 'nickname required' using errcode = '22023';
  end if;
  if not exists (
    select 1 from jsonb_array_elements(v_board.places) e where e.value ->> 'key' = v_key
  ) then
    raise exception 'place not found in board' using errcode = '22023';
  end if;

  if coalesce(p_voted, true) then
    -- 남용 방지 — 한 보드에 40곳 × 100명(4,000표)을 넘으면 받지 않습니다.
    select count(*) into v_count from public.reelpin_board_votes v where v.board_id = p_id;
    if v_count >= 4000 then
      raise exception 'board votes full' using errcode = '54000';
    end if;
    insert into public.reelpin_board_votes (board_id, place_key, voter_id, nick)
    values (p_id, v_key, v_voter, v_nick)
    on conflict (board_id, place_key, voter_id) do update set nick = excluded.nick;
  else
    delete from public.reelpin_board_votes v
     where v.board_id = p_id and v.place_key = v_key and v.voter_id = v_voter;
  end if;

  update public.reelpin_boards b set updated_at = now() where b.id = p_id;

  return jsonb_build_object('ok', true, 'board', public.reelpin_board_payload(p_id));
end;
$$;

comment on function public.reelpin_board_vote(uuid, text, text, text, boolean) is
  'v2.50 — 앱: 보드 장소에 👍 한 표 / 취소(한 사람 한 표)';

revoke all on function public.reelpin_board_vote(uuid, text, text, text, boolean) from public;
grant execute on function public.reelpin_board_vote(uuid, text, text, text, boolean) to anon, authenticated;

-- 4-4. 보드에 장소 더하기 (기존 장소·표는 그대로, 40곳까지)
create or replace function public.reelpin_board_add_places(p_id uuid, p_places jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_board  public.reelpin_boards;
  v_new    jsonb := public.reelpin_board_normalize_places(p_places, 40);
  v_merged jsonb;
begin
  select * into v_board from public.reelpin_boards b where b.id = p_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not-found');
  end if;

  select coalesce(jsonb_agg(item order by pri, ord), '[]'::jsonb)
    into v_merged
  from (
    select *
    from (
      select e.value as item, e.ord, 0 as pri
        from jsonb_array_elements(v_board.places) with ordinality as e(value, ord)
      union all
      select n.value as item, n.ord, 1 as pri
        from jsonb_array_elements(v_new) with ordinality as n(value, ord)
       where not exists (
         select 1 from jsonb_array_elements(v_board.places) z
          where z.value ->> 'key' = n.value ->> 'key'
       )
    ) u
    order by pri asc, ord asc
    limit 40
  ) q;

  update public.reelpin_boards b
     set places = v_merged,
         updated_at = now()
   where b.id = p_id;

  return jsonb_build_object('ok', true, 'board', public.reelpin_board_payload(p_id));
end;
$$;

comment on function public.reelpin_board_add_places(uuid, jsonb) is
  'v2.50 — 앱: 보드에 장소 더하기(기존 키 유지)';

revoke all on function public.reelpin_board_add_places(uuid, jsonb) from public;
grant execute on function public.reelpin_board_add_places(uuid, jsonb) to anon, authenticated;

-- 5. 확인용 (선택) ────────────────────────────────────────────
-- select public.reelpin_board_get('K7M2QP', null);
-- select tablename, rowsecurity from pg_tables where tablename like 'reelpin_board%';
-- select proname from pg_proc where proname like 'reelpin_board%';
