-- ベランダ教カラオケ: Supabase setup
-- 政経と同じ Supabase プロジェクトで使います。名前はすべて karaoke_ で始まるので、政経のデータとは混ざりません。
-- Supabase の SQL Editor にこのファイルの中身を全部貼って「Run」を押してください。

create table if not exists karaoke_accounts (
  name text primary key,
  ak   text not null,
  created_at timestamptz default now()
);

create table if not exists karaoke_scores (
  id bigserial primary key,
  name  text not null,
  title text not null,
  score real not null,
  d     bigint not null,
  created_at timestamptz default now()
);
create index if not exists karaoke_scores_title on karaoke_scores(title);
create index if not exists karaoke_scores_name on karaoke_scores(name);

create table if not exists karaoke_profiles (
  name text primary key,
  ava96 text,
  ava   text,
  bg    text,
  updated_at timestamptz default now()
);

create table if not exists karaoke_plays (
  name  text not null,
  title text not null,
  cnt   int not null default 0,
  last  bigint not null default 0,
  primary key (name, title)
);

alter table karaoke_accounts enable row level security;
alter table karaoke_scores   enable row level security;
alter table karaoke_profiles enable row level security;
alter table karaoke_plays    enable row level security;

-- 読み取りは誰でも可（karaoke_accounts は読めない）
drop policy if exists karaoke_r_scores on karaoke_scores;   create policy karaoke_r_scores   on karaoke_scores   for select using (true);
drop policy if exists karaoke_r_profiles on karaoke_profiles; create policy karaoke_r_profiles on karaoke_profiles for select using (true);
drop policy if exists karaoke_r_plays on karaoke_plays;     create policy karaoke_r_plays    on karaoke_plays    for select using (true);

grant select on karaoke_scores, karaoke_profiles, karaoke_plays to anon, authenticated;
revoke all on karaoke_accounts from anon, authenticated;

-- 書き込みは合言葉を確かめる関数からだけ
create or replace function karaoke_ok(n text, k text) returns boolean
language sql security definer set search_path = public as
$$ select exists(select 1 from karaoke_accounts where name = n and ak = k) $$;

create or replace function karaoke_signup(n text, k text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if length(n) < 1 or length(n) > 12 or length(k) < 10 then return false; end if;
  insert into karaoke_accounts(name, ak) values (n, k);
  return true;
exception when unique_violation then
  return false;
end $$;

create or replace function karaoke_login(n text, k text) returns boolean
language sql security definer set search_path = public as
$$ select karaoke_ok(n, k) $$;

create or replace function karaoke_name_taken(n text) returns boolean
language sql security definer set search_path = public as
$$ select exists(select 1 from karaoke_accounts where name = n) $$;

create or replace function karaoke_add_score(n text, k text, t text, s real, dd bigint) returns bigint
language plpgsql security definer set search_path = public as $$
declare i bigint;
begin
  if not karaoke_ok(n, k) or s < 0 or s > 100 then return null; end if;
  insert into karaoke_scores(name, title, score, d) values (n, t, s, dd) returning id into i;
  return i;
end $$;

create or replace function karaoke_del_score(n text, k text, t text, dd bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not karaoke_ok(n, k) then return; end if;
  delete from karaoke_scores where name = n and title = t and d = dd;
end $$;

create or replace function karaoke_set_profile(n text, k text, a96 text, a text, b text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not karaoke_ok(n, k) then return; end if;
  if length(coalesce(a,'')) + length(coalesce(b,'')) > 1500000 then return; end if;
  insert into karaoke_profiles(name, ava96, ava, bg, updated_at) values (n, a96, a, b, now())
  on conflict (name) do update set ava96 = excluded.ava96, ava = excluded.ava, bg = excluded.bg, updated_at = now();
end $$;

create or replace function karaoke_add_play(n text, k text, t text, dd bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not karaoke_ok(n, k) then return; end if;
  insert into karaoke_plays(name, title, cnt, last) values (n, t, 1, dd)
  on conflict (name, title) do update set cnt = karaoke_plays.cnt + 1, last = greatest(karaoke_plays.last, excluded.last);
end $$;

create or replace function karaoke_names() returns setof text
language sql security definer set search_path = public as
$$ select name from karaoke_accounts order by created_at $$;

revoke all on function karaoke_ok(text, text) from public, anon, authenticated;
grant execute on function karaoke_names(), karaoke_signup(text, text), karaoke_login(text, text), karaoke_name_taken(text),
  karaoke_add_score(text, text, text, real, bigint), karaoke_del_score(text, text, text, bigint),
  karaoke_set_profile(text, text, text, text, text), karaoke_add_play(text, text, text, bigint)
  to anon, authenticated;
