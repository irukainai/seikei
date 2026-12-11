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

drop function if exists karaoke_names();
-- 登録プレイヤーの一覧は管理者（歯学部の王）だけが見られる
create or replace function karaoke_players(n text, k text) returns table(name text, created_at timestamptz)
language plpgsql security definer set search_path = public as $$
begin
  if n <> '歯学部の王' or not karaoke_ok(n, k) then return; end if;
  return query select a.name, a.created_at from karaoke_accounts a order by a.created_at;
end $$;

revoke all on function karaoke_ok(text, text) from public, anon, authenticated;
grant execute on function karaoke_players(text, text), karaoke_signup(text, text), karaoke_login(text, text), karaoke_name_taken(text),
  karaoke_add_score(text, text, text, real, bigint), karaoke_del_score(text, text, text, bigint),
  karaoke_set_profile(text, text, text, text, text), karaoke_add_play(text, text, text, bigint)
  to anon, authenticated;

-- 端末に残っていた記録をまとめて取り込む（同じ記録は二重に入らない）
create or replace function karaoke_import(j jsonb) returns int
language plpgsql security definer set search_path = public as $$
declare c int := 0;
begin
  if jsonb_array_length(coalesce(j->'scores','[]')) > 3000 then return 0; end if;
  insert into karaoke_scores(name, title, score, d)
  select distinct on (x->>'n', x->>'t', (x->>'d')::bigint) x->>'n', x->>'t', (x->>'s')::real, (x->>'d')::bigint
  from jsonb_array_elements(coalesce(j->'scores','[]')) x
  where length(x->>'n') between 1 and 12 and length(x->>'t') between 1 and 200
    and (x->>'s')::real between 0 and 100 and (x->>'d')::bigint > 0
    and not exists (select 1 from karaoke_scores s where s.name = x->>'n' and s.title = x->>'t' and s.d = (x->>'d')::bigint);
  get diagnostics c = row_count;
  insert into karaoke_plays(name, title, cnt, last)
  select x->>'n', x->>'t', least((x->>'c')::int, 500), coalesce((x->>'l')::bigint, 0)
  from jsonb_array_elements(coalesce(j->'plays','[]')) x
  where length(x->>'n') between 1 and 12 and length(x->>'t') between 1 and 200 and (x->>'c')::int > 0
  on conflict (name, title) do update set cnt = greatest(karaoke_plays.cnt, excluded.cnt), last = greatest(karaoke_plays.last, excluded.last);
  insert into karaoke_profiles(name, ava96, ava, bg)
  select x->>'n', x->>'a96', x->>'a', x->>'b'
  from jsonb_array_elements(coalesce(j->'profiles','[]')) x
  where length(x->>'n') between 1 and 12
    and length(coalesce(x->>'a','')) + length(coalesce(x->>'b','')) <= 1500000
  on conflict (name) do nothing;
  return c;
end $$;
grant execute on function karaoke_import(jsonb) to anon, authenticated;

-- 人気曲：曲ごとの歌われた回数（全員分）
create table if not exists karaoke_song_plays (
  title text primary key,
  cnt   int not null default 0,
  updated_at timestamptz default now()
);
alter table karaoke_song_plays enable row level security;
drop policy if exists karaoke_r_song_plays on karaoke_song_plays;
create policy karaoke_r_song_plays on karaoke_song_plays for select using (true);
grant select on karaoke_song_plays to anon, authenticated;

create or replace function karaoke_hit(t text) returns int
language plpgsql security definer set search_path = public as $$
declare c int;
begin
  if length(t) < 1 or length(t) > 200 then return null; end if;
  insert into karaoke_song_plays(title, cnt) values (t, 1)
  on conflict (title) do update set cnt = karaoke_song_plays.cnt + 1, updated_at = now()
  returning cnt into c;
  return c;
end $$;
grant execute on function karaoke_hit(text) to anon, authenticated;

-- 歌詞の手直し（管理者だけが書ける。全員に反映される）
create table if not exists karaoke_lyrics (
  title text primary key,
  lines jsonb not null,
  updated_at timestamptz default now()
);
alter table karaoke_lyrics enable row level security;
drop policy if exists karaoke_r_lyrics on karaoke_lyrics;
create policy karaoke_r_lyrics on karaoke_lyrics for select using (true);
grant select on karaoke_lyrics to anon, authenticated;

create or replace function karaoke_set_lyrics(n text, k text, t text, l jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if n <> '歯学部の王' or not karaoke_ok(n, k) then return false; end if;
  if l is null or jsonb_typeof(l) <> 'array' then
    delete from karaoke_lyrics where title = t;
  else
    insert into karaoke_lyrics(title, lines, updated_at) values (t, l, now())
    on conflict (title) do update set lines = excluded.lines, updated_at = now();
  end if;
  return true;
end $$;
grant execute on function karaoke_set_lyrics(text, text, text, jsonb) to anon, authenticated;

create or replace function karaoke_unplay(n text, k text, t text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not karaoke_ok(n, k) then return; end if;
  update karaoke_plays set cnt = cnt - 1 where name = n and title = t and cnt > 0;
  delete from karaoke_plays where name = n and title = t and cnt <= 0;
  update karaoke_song_plays set cnt = cnt - 1, updated_at = now() where title = t and cnt > 0;
end $$;
grant execute on function karaoke_unplay(text, text, text) to anon, authenticated;

create table if not exists karaoke_gone(name text, title text, d bigint, primary key(name, title, d));
alter table karaoke_gone enable row level security;
create or replace function karaoke_gone_chk() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists(select 1 from karaoke_gone g where g.name = new.name and g.title = new.title and g.d = new.d) then return null; end if;
  return new;
end $$;
drop trigger if exists karaoke_gone_trg on karaoke_scores;
create trigger karaoke_gone_trg before insert on karaoke_scores for each row execute function karaoke_gone_chk();

-- 利用状況（管理者だけが見られる）
create table if not exists karaoke_sessions(
  id bigserial primary key, name text not null, started timestamptz not null default now(),
  last timestamptz not null default now(), active int not null default 0, sing int not null default 0);
create index if not exists karaoke_sessions_name on karaoke_sessions(name, started desc);
alter table karaoke_sessions enable row level security;
create or replace function karaoke_sess_start(n text, k text) returns bigint
language plpgsql security definer set search_path = public as $$
declare i bigint;
begin
  if not karaoke_ok(n, k) then return null; end if;
  insert into karaoke_sessions(name) values (n) returning id into i;
  return i;
end $$;
create or replace function karaoke_sess_beat(n text, k text, i bigint, a int, s int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not karaoke_ok(n, k) then return; end if;
  update karaoke_sessions set last = now(),
    active = active + greatest(0, least(coalesce(a,0), 180)),
    sing = sing + greatest(0, least(coalesce(s,0), 180))
  where id = i and name = n;
end $$;
create or replace function karaoke_user_usage(n text, k text, t text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if n <> '歯学部の王' or not karaoke_ok(n, k) then return null; end if;
  return jsonb_build_object(
    'count', (select count(*) from karaoke_sessions where name = t),
    'active', (select coalesce(sum(active),0) from karaoke_sessions where name = t),
    'sing', (select coalesce(sum(sing),0) from karaoke_sessions where name = t),
    'recent', (select coalesce(jsonb_agg(x order by x.started desc), '[]'::jsonb) from
      (select started, last, active, sing from karaoke_sessions where name = t order by started desc limit 15) x));
end $$;
grant execute on function karaoke_sess_start(text, text), karaoke_sess_beat(text, text, bigint, int, int),
  karaoke_user_usage(text, text, text) to anon, authenticated;

-- 登録プレイヤー一覧（最終ログインつき）
drop function if exists karaoke_players(text, text);
create or replace function karaoke_players(n text, k text) returns table(name text, created_at timestamptz, last_seen timestamptz)
language plpgsql security definer set search_path = public as $$
begin
  if n <> '歯学部の王' or not karaoke_ok(n, k) then return; end if;
  return query select a.name, a.created_at, nullif(greatest(
      coalesce((select max(s.started) from karaoke_sessions s where s.name = a.name), 'epoch'::timestamptz),
      coalesce((select to_timestamp(max(p.last) / 1000.0) from karaoke_plays p where p.name = a.name and p.last > 0), 'epoch'::timestamptz),
      coalesce((select to_timestamp(max(c.d) / 1000.0) from karaoke_scores c where c.name = a.name), 'epoch'::timestamptz)), 'epoch'::timestamptz)
    from karaoke_accounts a;
end $$;
grant execute on function karaoke_players(text, text) to anon, authenticated;

-- 採点の確認用：ランキングに載せた回の歌声（管理者だけが聞ける）
create table if not exists karaoke_recs(
  id bigserial primary key, name text not null, title text not null, d bigint not null,
  mime text, data bytea, created_at timestamptz default now(), unique(name, title, d));
alter table karaoke_recs enable row level security;

create or replace function karaoke_put_rec(n text, k text, t text, dd bigint, m text, b text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not karaoke_ok(n, k) or length(b) > 6000000 or m !~ '^audio/[a-z0-9.+;=, -]{1,60}$' then return false; end if;
  insert into karaoke_recs(name, title, d, mime, data) values (n, t, dd, m, decode(b, 'base64'))
  on conflict (name, title, d) do update set mime = excluded.mime, data = excluded.data, created_at = now();
  return true;
end $$;

create or replace function karaoke_rec_list(n text, k text, u text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if n <> '歯学部の王' or not karaoke_ok(n, k) then return null; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('t', r.title, 'd', r.d, 's', s.score, 'z', length(r.data)) order by r.d desc), '[]'::jsonb)
    from karaoke_recs r left join karaoke_scores s on s.name = r.name and s.title = r.title and s.d = r.d where r.name = u);
end $$;

create or replace function karaoke_get_rec(n text, k text, u text, t text, dd bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if n <> '歯学部の王' or not karaoke_ok(n, k) then return null; end if;
  return (select jsonb_build_object('m', mime, 'b', encode(data, 'base64')) from karaoke_recs where name = u and title = t and d = dd);
end $$;

-- 記録を消したら録音も消す
create or replace function karaoke_recs_gc() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from karaoke_recs where name = old.name and title = old.title and d = old.d;
  return old;
end $$;
drop trigger if exists karaoke_recs_gc_trg on karaoke_scores;
create trigger karaoke_recs_gc_trg after delete on karaoke_scores for each row execute function karaoke_recs_gc();

grant execute on function karaoke_put_rec(text, text, text, bigint, text, text),
  karaoke_rec_list(text, text, text), karaoke_get_rec(text, text, text, text, bigint) to anon, authenticated;

-- 録音はやめる
drop function if exists karaoke_put_rec(text, text, text, bigint, text, text);
drop function if exists karaoke_rec_list(text, text, text);
drop function if exists karaoke_get_rec(text, text, text, text, bigint);
drop trigger if exists karaoke_recs_gc_trg on karaoke_scores;
drop function if exists karaoke_recs_gc();
drop table if exists karaoke_recs;

-- 100点はランキングに入れない
create or replace function karaoke_no100() returns trigger
language plpgsql as $$
begin
  if new.score >= 99.9995 then return null; end if;
  return new;
end $$;
drop trigger if exists karaoke_no100_trg on karaoke_scores;
create trigger karaoke_no100_trg before insert or update on karaoke_scores for each row execute function karaoke_no100();
