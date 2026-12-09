-- ベランダ教カラオケ: Supabase setup
-- Supabase の SQL Editor にこのファイルの中身を全部貼って「Run」を押してください。

create table if not exists accounts (
  name text primary key,
  ak   text not null,
  created_at timestamptz default now()
);

create table if not exists scores (
  id bigserial primary key,
  name  text not null,
  title text not null,
  score real not null,
  d     bigint not null,
  created_at timestamptz default now()
);
create index if not exists scores_title on scores(title);
create index if not exists scores_name on scores(name);

create table if not exists profiles (
  name text primary key,
  ava96 text,
  ava   text,
  bg    text,
  updated_at timestamptz default now()
);

create table if not exists plays (
  name  text not null,
  title text not null,
  n     int not null default 0,
  last  bigint not null default 0,
  primary key (name, title)
);

alter table accounts enable row level security;
alter table scores   enable row level security;
alter table profiles enable row level security;
alter table plays    enable row level security;

-- 読み取りは誰でも可（accounts は読めない）
drop policy if exists r_scores on scores;   create policy r_scores   on scores   for select using (true);
drop policy if exists r_profiles on profiles; create policy r_profiles on profiles for select using (true);
drop policy if exists r_plays on plays;     create policy r_plays    on plays    for select using (true);

-- 書き込みは合言葉を確かめる関数からだけ
create or replace function _ok(n text, k text) returns boolean
language sql security definer set search_path = public as
$$ select exists(select 1 from accounts where name = n and ak = k) $$;

create or replace function signup(n text, k text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if length(n) < 1 or length(n) > 12 or length(k) < 10 then return false; end if;
  insert into accounts(name, ak) values (n, k);
  return true;
exception when unique_violation then
  return false;
end $$;

create or replace function login(n text, k text) returns boolean
language sql security definer set search_path = public as
$$ select _ok(n, k) $$;

create or replace function name_taken(n text) returns boolean
language sql security definer set search_path = public as
$$ select exists(select 1 from accounts where name = n) $$;

create or replace function add_score(n text, k text, t text, s real, dd bigint) returns bigint
language plpgsql security definer set search_path = public as $$
declare i bigint;
begin
  if not _ok(n, k) or s < 0 or s > 100 then return null; end if;
  insert into scores(name, title, score, d) values (n, t, s, dd) returning id into i;
  return i;
end $$;

create or replace function del_score(n text, k text, t text, dd bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not _ok(n, k) then return; end if;
  delete from scores where name = n and title = t and d = dd;
end $$;

create or replace function set_profile(n text, k text, a96 text, a text, b text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not _ok(n, k) then return; end if;
  if length(coalesce(a,'')) + length(coalesce(b,'')) > 1500000 then return; end if;
  insert into profiles(name, ava96, ava, bg, updated_at) values (n, a96, a, b, now())
  on conflict (name) do update set ava96 = excluded.ava96, ava = excluded.ava, bg = excluded.bg, updated_at = now();
end $$;

create or replace function add_play(n text, k text, t text, dd bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not _ok(n, k) then return; end if;
  insert into plays(name, title, n, last) values (n, t, 1, dd)
  on conflict (name, title) do update set n = plays.n + 1, last = greatest(plays.last, excluded.last);
end $$;

revoke all on function _ok(text, text) from public, anon, authenticated;
grant execute on function signup(text, text), login(text, text), name_taken(text),
  add_score(text, text, text, real, bigint), del_score(text, text, text, bigint),
  set_profile(text, text, text, text, text), add_play(text, text, text, bigint)
  to anon, authenticated;
