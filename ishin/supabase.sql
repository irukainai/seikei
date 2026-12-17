-- 医進代ゼミパック: Supabase setup
-- 政経と同じ Supabase プロジェクトで使います。表と関数はすべて ishin_ で始まります。
-- SQL Editor に全部貼って「Run」で作り直せます（何度実行しても大丈夫）。

create table if not exists ishin_users (
  id bigserial primary key,
  k text not null unique,            -- 合言葉のハッシュ（端末で SHA-256 にしてから送る）
  name text not null default '匿名',
  sci1 text not null default 'phy',
  sci2 text not null default 'chem',
  soc  text not null default 'rin',
  created_at timestamptz default now()
);
create table if not exists ishin_exams (
  id serial primary key,
  title text not null unique,
  sort int not null default 0,
  created_at timestamptz default now()
);
create table if not exists ishin_scores (
  uid bigint not null references ishin_users(id) on delete cascade,
  eid int not null references ishin_exams(id) on delete cascade,
  subj text not null,
  score int not null,
  updated_at timestamptz default now(),
  primary key (uid, eid, subj)
);
alter table ishin_users  enable row level security;
alter table ishin_exams  enable row level security;
alter table ishin_scores enable row level security;
revoke all on ishin_users, ishin_scores from anon, authenticated;
drop policy if exists ishin_r_exams on ishin_exams;
create policy ishin_r_exams on ishin_exams for select using (true);
grant select on ishin_exams to anon, authenticated;

insert into ishin_exams(title, sort) values ('2027 共通テスト本番', 100), ('共通テスト模試', 10) on conflict do nothing;

-- 科目ごとの満点（国語200、ほかは100で合計1000）
create or replace function ishin_max(s text) returns int language sql immutable as $$
  select case when s = 'kok' then 200
    when s in ('m1','m2','er','el','inf','phy','chem','bio','ear','geo','jhi','whi','rin','pol','kou') then 100 else null end $$;

create or replace function ishin_uid(k text) returns bigint
language sql security definer set search_path = public as
$$ select id from ishin_users where ishin_users.k = ishin_uid.k $$;
revoke all on function ishin_uid(text) from public, anon, authenticated;

create or replace function ishin_me(u bigint) returns jsonb
language sql security definer set search_path = public as
$$ select jsonb_build_object('id', id, 'name', name, 'sci1', sci1, 'sci2', sci2, 'soc', soc) from ishin_users where id = u $$;
revoke all on function ishin_me(bigint) from public, anon, authenticated;

create or replace function ishin_signup(k text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u bigint;
begin
  if k !~ '^[0-9a-f]{64}$' then return null; end if;
  if (select count(*) from ishin_users) >= 60 then return jsonb_build_object('full', true); end if;
  insert into ishin_users(k) values (k) returning id into u;
  return ishin_me(u);
exception when unique_violation then return null;
end $$;

create or replace function ishin_login(k text) returns jsonb
language sql security definer set search_path = public as
$$ select ishin_me(ishin_uid(k)) $$;

create or replace function ishin_set_name(k text, n text) returns text
language plpgsql security definer set search_path = public as $$
declare u bigint := ishin_uid(k);
begin
  if u is null then return 'auth'; end if;
  n := btrim(n);
  if n = '' then n := '匿名'; end if;
  if char_length(n) > 12 then return 'long'; end if;
  if n <> '匿名' and exists(select 1 from ishin_users where name = n and id <> u) then return 'taken'; end if;
  update ishin_users set name = n where id = u;
  return 'ok';
end $$;

create or replace function ishin_set_choice(k text, a text, b text, c text) returns boolean
language plpgsql security definer set search_path = public as $$
declare u bigint := ishin_uid(k);
begin
  if u is null or a not in ('phy','chem','bio','ear') or b not in ('phy','chem','bio','ear') or a = b
     or c not in ('geo','jhi','whi','rin','pol','kou') then return false; end if;
  update ishin_users set sci1 = a, sci2 = b, soc = c where id = u;
  return true;
end $$;

-- j = {"kok": 180, "m1": null, ...}  null は削除。理科・社会は選んでいない科目を自動で消す
create or replace function ishin_set_scores(k text, e int, j jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
declare u bigint := ishin_uid(k); r record; me ishin_users;
begin
  if u is null or not exists(select 1 from ishin_exams where id = e) or jsonb_typeof(j) <> 'object' then return false; end if;
  select * into me from ishin_users where id = u;
  for r in select key, value from jsonb_each(j) loop
    if ishin_max(r.key) is null then continue; end if;
    if r.value is null or jsonb_typeof(r.value) = 'null' then
      delete from ishin_scores where uid = u and eid = e and subj = r.key;
    elsif jsonb_typeof(r.value) = 'number' and (r.value)::text ~ '^[0-9]+$'
          and (r.value)::int between 0 and ishin_max(r.key) then
      insert into ishin_scores(uid, eid, subj, score) values (u, e, r.key, (r.value)::int)
      on conflict (uid, eid, subj) do update set score = excluded.score, updated_at = now();
    end if;
  end loop;
  delete from ishin_scores where uid = u and eid = e and (
    (subj in ('phy','chem','bio','ear') and subj not in (me.sci1, me.sci2)) or
    (subj in ('geo','jhi','whi','rin','pol','kou') and subj <> me.soc));
  return true;
end $$;

create or replace function ishin_add_exam(k text, t text) returns int
language plpgsql security definer set search_path = public as $$
declare i int;
begin
  if ishin_uid(k) is null then return null; end if;
  t := btrim(t);
  if char_length(t) < 1 or char_length(t) > 24 then return null; end if;
  if (select count(*) from ishin_exams) >= 40 then return null; end if;
  insert into ishin_exams(title, sort) values (t, (select coalesce(max(sort),0) + 1 from ishin_exams))
  on conflict (title) do update set title = excluded.title returning id into i;
  return i;
end $$;

-- 成績表：名前と点数だけ（合言葉は出さない）
create or replace function ishin_board(e int) returns jsonb
language sql security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('u', u.id, 'n', u.name, 's', x.s)), '[]'::jsonb)
  from (select uid, jsonb_object_agg(subj, score) s from ishin_scores where eid = e group by uid) x
  join ishin_users u on u.id = x.uid $$;

create or replace function ishin_count() returns int
language sql security definer set search_path = public as $$ select count(*)::int from ishin_users $$;

grant execute on function ishin_signup(text), ishin_login(text), ishin_set_name(text, text),
  ishin_set_choice(text, text, text, text), ishin_set_scores(text, int, jsonb), ishin_add_exam(text, text),
  ishin_board(int), ishin_count(), ishin_max(text) to anon, authenticated;

-- 非表示にしたユーザー（荒らし・ふざけた入力など）は、本人以外の成績表・平均・順位から外す
alter table ishin_users add column if not exists hidden boolean not null default false;
drop function if exists ishin_board(int);
create or replace function ishin_board(e int, k text default null) returns jsonb
language sql security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('u', u.id, 'n', u.name, 's', x.s)), '[]'::jsonb)
  from (select uid, jsonb_object_agg(subj, score) s from ishin_scores where eid = e group by uid) x
  join ishin_users u on u.id = x.uid
  where not u.hidden or u.k = ishin_board.k $$;
grant execute on function ishin_board(int, text) to anon, authenticated;
update ishin_users set hidden = true where name = 'Vityaz';

-- 傾斜配点：本人が設定した配点で総合の得点率(%)を出す。配点の中身は本人以外に返さない
alter table ishin_users add column if not exists w jsonb;
create or replace function ishin_wkey(s text) returns text language sql immutable as $$
  select case when s in ('phy','chem','bio','ear') then 'sci' when s in ('geo','jhi','whi','rin','pol','kou') then 'soc' else s end $$;

create or replace function ishin_me(u bigint) returns jsonb
language sql security definer set search_path = public as
$$ select jsonb_build_object('id', id, 'name', name, 'sci1', sci1, 'sci2', sci2, 'soc', soc, 'w', w) from ishin_users where id = u $$;
revoke all on function ishin_me(bigint) from public, anon, authenticated;

-- x = {"p": "handai", "w": {"kok":100, ...}}  null で傾斜なし
create or replace function ishin_set_weights(k text, x jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
declare u bigint := ishin_uid(k); key text; tot numeric := 0; v numeric;
begin
  if u is null then return false; end if;
  if x is null or jsonb_typeof(x) = 'null' then update ishin_users set w = null where id = u; return true; end if;
  if jsonb_typeof(x->'w') <> 'object' then return false; end if;
  foreach key in array array['kok','m1','m2','er','el','sci','soc','inf'] loop
    if jsonb_typeof(x->'w'->key) <> 'number' then return false; end if;
    v := (x->'w'->>key)::numeric;
    if v < 0 or v > 1000 then return false; end if;
    tot := tot + v * case when key = 'sci' then 2 else 1 end;
  end loop;
  if tot <= 0 then return false; end if;
  update ishin_users set w = jsonb_build_object('p', left(coalesce(x->>'p',''), 20),
    'w', (select jsonb_object_agg(k2, (x->'w'->>k2)::numeric) from unnest(array['kok','m1','m2','er','el','sci','soc','inf']) k2))
  where id = u;
  return true;
end $$;

drop function if exists ishin_board(int, text);
create or replace function ishin_board(e int, k text default null) returns jsonb
language sql security definer set search_path = public as $$
  with x as (
    select sc.uid, jsonb_object_agg(sc.subj, sc.score) s, count(*) c, sum(sc.score) raw,
      sum(sc.score::numeric / ishin_max(sc.subj) * coalesce((u.w->'w'->>ishin_wkey(sc.subj))::numeric, 0)) ws
    from ishin_scores sc join ishin_users u on u.id = sc.uid where sc.eid = e group by sc.uid)
  select coalesce(jsonb_agg(jsonb_build_object('u', u.id, 'n', u.name, 's', x.s, 't', u.w is not null,
    'p', case when x.c < 9 then null
              when u.w is null then x.raw / 10.0
              else x.ws / nullif((select sum((value)::numeric * case when key = 'sci' then 2 else 1 end) from jsonb_each_text(u.w->'w')), 0) * 100 end)), '[]'::jsonb)
  from x join ishin_users u on u.id = x.uid
  where not u.hidden or u.k = ishin_board.k $$;
grant execute on function ishin_board(int, text), ishin_set_weights(text, jsonb) to anon, authenticated;

-- 模試をパック名に（本番前に入れた点数は代ゼミパックとして残す）
update ishin_exams set title = '代ゼミパック', sort = 100 where id = 1;
update ishin_exams set title = '青パック', sort = 90 where id = 2;
