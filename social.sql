-- 共通テスト演習（政経ほか）：フレンドとオープンチャット
-- Supabase の SQL Editor に全部貼って「Run」を押してください（何度実行しても大丈夫。記録は消えません）。
-- 名前はすべて soc_ で始まるので、ほかのデータとは混ざりません。
-- ログインの確認には、すでにある acc_load / acc_salt をそのまま使います。

create table if not exists soc_users (
  id text primary key,                       -- アカウントと同じ番号（u + 40桁）
  name text not null,
  seen_at timestamptz not null default now(),
  last_post timestamptz,
  posts_win timestamptz,
  posts_n int not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists soc_tokens (           -- 端末ごとのチャット用の合鍵（ハッシュだけ保存）
  uid text not null references soc_users(id) on delete cascade,
  tok text not null,
  at timestamptz not null default now(),
  primary key (uid, tok)
);
create table if not exists soc_friends (
  a text not null references soc_users(id) on delete cascade,   -- 申請した人
  b text not null references soc_users(id) on delete cascade,   -- 申請された人
  ok boolean not null default false,
  at timestamptz not null default now(),
  primary key (a, b),
  check (a <> b)
);
create index if not exists soc_friends_b on soc_friends(b);
create table if not exists soc_rooms (
  id bigserial primary key,
  name text not null,
  owner text references soc_users(id) on delete set null,
  fixed boolean not null default false,
  created_at timestamptz not null default now(),
  last_at timestamptz not null default now()
);
create table if not exists soc_msgs (
  id bigserial primary key,
  room text not null,                        -- r:部屋番号 / d:番号:番号（1対1）
  uid text not null references soc_users(id) on delete cascade,
  body text not null,
  at timestamptz not null default now(),
  hidden boolean not null default false,
  reports int not null default 0
);
create index if not exists soc_msgs_room on soc_msgs(room, id desc);
create table if not exists soc_reports (
  msg bigint not null references soc_msgs(id) on delete cascade,
  uid text not null,
  primary key (msg, uid)
);
create table if not exists soc_blocks (
  uid text not null,
  target text not null,
  primary key (uid, target)
);
alter table soc_users enable row level security;
alter table soc_tokens enable row level security;
alter table soc_friends enable row level security;
alter table soc_rooms enable row level security;
alter table soc_msgs enable row level security;
alter table soc_reports enable row level security;
alter table soc_blocks enable row level security;
revoke all on soc_users, soc_tokens, soc_friends, soc_rooms, soc_msgs, soc_reports, soc_blocks from anon, authenticated;

insert into soc_rooms(name, fixed)
select x, true from unnest(array['雑談・質問','政治・経済','倫理','日本史','世界史','地理','共通テスト直前']) x
where not exists (select 1 from soc_rooms where fixed);

-- 内部用 ---------------------------------------------------------------
create or replace function soc_hash(s text) returns text language sql immutable set search_path = public as $$
  select encode(sha256(convert_to(coalesce(s, ''), 'UTF8')), 'hex') $$;
create or replace function soc_nid(n text) returns text language sql immutable set search_path = public as $$
  select 'u' || left(encode(sha256(convert_to('seikei-acc:' || lower(btrim(normalize(coalesce(n, ''), NFKC))), 'UTF8')), 'hex'), 40) $$;
create or replace function soc_clean(s text, mx int) returns text language sql immutable set search_path = public as $$
  select left(btrim(regexp_replace(regexp_replace(coalesce(s, ''),
    '[\u0001-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]', '', 'g'), '\n{3,}', E'\n\n', 'g')), mx) $$;
create or replace function soc_ok(i text, t text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from soc_tokens where uid = i and tok = soc_hash(t) and at > now() - interval '180 days') $$;
create or replace function soc_dm(x text, y text) returns text language sql immutable set search_path = public as $$
  select 'd:' || least(x, y) || ':' || greatest(x, y) $$;
create or replace function soc_isfr(x text, y text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from soc_friends where ok and ((a = x and b = y) or (a = y and b = x))) $$;
create or replace function soc_can(i text, r text) returns boolean language plpgsql stable security definer set search_path = public as $$
declare p text[];
begin
  if r ~ '^r:[0-9]{1,12}$' then return exists (select 1 from soc_rooms where id = substr(r, 3)::bigint); end if;
  if r ~ '^d:u[0-9a-f]{40}:u[0-9a-f]{40}$' then
    p := string_to_array(substr(r, 3), ':');
    return (i = p[1] or i = p[2]) and soc_isfr(p[1], p[2]);
  end if;
  return false;
end $$;
revoke execute on function soc_ok(text, text), soc_isfr(text, text), soc_can(text, text) from public, anon, authenticated;

-- ログイン：アカウントの合言葉の確認（acc_load）が通れば、チャット用の合鍵を渡す
create or replace function soc_login(i text, v text, n text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare nm text; j jsonb; t text;
begin
  nm := btrim(normalize(coalesce(n, ''), NFKC));
  if i is null or i !~ '^u[0-9a-f]{40}$' or char_length(nm) not between 2 and 24 or i <> soc_nid(nm) then
    return jsonb_build_object('st', 'invalid'); end if;
  select jsonb_agg(to_jsonb(x)) into j from acc_load(p_id => i, p_ver => v) x;
  if j is null or position('"ct"' in j::text) = 0 then return jsonb_build_object('st', 'bad'); end if;
  t := soc_hash(gen_random_uuid()::text || gen_random_uuid()::text || clock_timestamp()::text);
  insert into soc_users(id, name) values (i, nm) on conflict (id) do update set name = excluded.name, seen_at = now();
  insert into soc_tokens(uid, tok) values (i, soc_hash(t));
  delete from soc_tokens where uid = i and tok not in (select tok from soc_tokens where uid = i order by at desc limit 8);
  return jsonb_build_object('st', 'ok', 'tok', t, 'name', nm);
end $$;

-- フレンド・申請・部屋の一覧
create or replace function soc_home(i text, t text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not soc_ok(i, t) then return jsonb_build_object('st', 'auth'); end if;
  update soc_users set seen_at = now() where id = i;
  return jsonb_build_object('st', 'ok',
    'fr', coalesce((select jsonb_agg(jsonb_build_object('id', u.id, 'n', u.name, 'seen', u.seen_at,
              'last', (select max(m.id) from soc_msgs m where m.room = soc_dm(i, u.id) and not m.hidden and m.uid <> i)) order by u.name)
            from soc_friends f join soc_users u on u.id = case when f.a = i then f.b else f.a end
            where f.ok and (f.a = i or f.b = i)), '[]'),
    'inc', coalesce((select jsonb_agg(jsonb_build_object('id', u.id, 'n', u.name) order by f.at desc)
            from soc_friends f join soc_users u on u.id = f.a where f.b = i and not f.ok
            and not exists (select 1 from soc_blocks k where k.uid = i and k.target = f.a)), '[]'),
    'out', coalesce((select jsonb_agg(jsonb_build_object('id', u.id, 'n', u.name) order by f.at desc)
            from soc_friends f join soc_users u on u.id = f.b where f.a = i and not f.ok), '[]'),
    'bl', coalesce((select jsonb_agg(jsonb_build_object('id', k.target, 'n', coalesce(u.name, '（不明）')))
            from soc_blocks k left join soc_users u on u.id = k.target where k.uid = i), '[]'),
    'rooms', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'n', r.name, 'fx', r.fixed, 'at', r.last_at,
              'c', (select count(*) from soc_msgs m where m.room = 'r:' || r.id and not m.hidden),
              'last', (select max(m.id) from soc_msgs m where m.room = 'r:' || r.id and not m.hidden)) order by r.fixed desc, case when r.fixed then r.id end, r.last_at desc)
            from (select * from soc_rooms order by fixed desc, case when fixed then id end, last_at desc limit 60) r), '[]'));
end $$;

-- フレンド申請（相手から申請が来ていれば、そのままフレンドになる）
create or replace function soc_req(i text, t text, n text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare o text; nm text; f soc_friends;
begin
  if not soc_ok(i, t) then return jsonb_build_object('st', 'auth'); end if;
  nm := btrim(normalize(coalesce(n, ''), NFKC));
  if char_length(nm) not between 2 and 24 then return jsonb_build_object('st', 'notfound'); end if;
  o := soc_nid(nm);
  if o = i then return jsonb_build_object('st', 'self'); end if;
  if not exists (select 1 from soc_users where id = o) then
    if not exists (select 1 from (select acc_salt(p_id => o) as s) z where z.s is not null) then
      return jsonb_build_object('st', 'notfound'); end if;
    insert into soc_users(id, name, seen_at) values (o, nm, '2000-01-01') on conflict do nothing;
  end if;
  if exists (select 1 from soc_blocks where (uid = o and target = i) or (uid = i and target = o)) then
    return jsonb_build_object('st', 'notfound'); end if;
  select * into f from soc_friends where a = o and b = i;
  if found then
    if f.ok then return jsonb_build_object('st', 'already'); end if;
    update soc_friends set ok = true, at = now() where a = o and b = i;
    return jsonb_build_object('st', 'accepted');
  end if;
  select * into f from soc_friends where a = i and b = o;
  if found then return jsonb_build_object('st', case when f.ok then 'already' else 'sent' end); end if;
  if (select count(*) from soc_friends where a = i and not ok) >= 30 then return jsonb_build_object('st', 'many'); end if;
  if (select count(*) from soc_friends where ok and (a = i or b = i)) >= 200 then return jsonb_build_object('st', 'many'); end if;
  insert into soc_friends(a, b) values (i, o);
  return jsonb_build_object('st', 'sent');
end $$;

create or replace function soc_resp(i text, t text, o text, yes boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not soc_ok(i, t) then return jsonb_build_object('st', 'auth'); end if;
  if yes then update soc_friends set ok = true, at = now() where a = o and b = i;
  else delete from soc_friends where a = o and b = i and not ok; end if;
  return jsonb_build_object('st', 'ok');
end $$;

-- フレンド解除・申請の取り消し
create or replace function soc_unfriend(i text, t text, o text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not soc_ok(i, t) then return jsonb_build_object('st', 'auth'); end if;
  delete from soc_friends where (a = i and b = o) or (a = o and b = i);
  return jsonb_build_object('st', 'ok');
end $$;

create or replace function soc_block(i text, t text, o text, yes boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not soc_ok(i, t) then return jsonb_build_object('st', 'auth'); end if;
  if o is null or o !~ '^u[0-9a-f]{40}$' or o = i then return jsonb_build_object('st', 'invalid'); end if;
  if yes then
    insert into soc_blocks(uid, target) values (i, o) on conflict do nothing;
    delete from soc_friends where (a = i and b = o) or (a = o and b = i);
  else delete from soc_blocks where uid = i and target = o; end if;
  return jsonb_build_object('st', 'ok');
end $$;

-- オープンチャットの部屋を作る（1人1日2部屋まで）
create or replace function soc_room_new(i text, t text, n text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare nm text; rid bigint;
begin
  if not soc_ok(i, t) then return jsonb_build_object('st', 'auth'); end if;
  nm := regexp_replace(soc_clean(n, 20), '\s+', ' ', 'g');
  if char_length(nm) < 2 then return jsonb_build_object('st', 'invalid'); end if;
  select id into rid from soc_rooms where lower(name) = lower(nm) limit 1;
  if found then return jsonb_build_object('st', 'ok', 'id', rid, 'dup', true); end if;
  if (select count(*) from soc_rooms where owner = i and created_at > now() - interval '1 day') >= 2 then
    return jsonb_build_object('st', 'many'); end if;
  if (select count(*) from soc_rooms) >= 300 then return jsonb_build_object('st', 'full'); end if;
  insert into soc_rooms(name, owner) values (nm, i) returning id into rid;
  return jsonb_build_object('st', 'ok', 'id', rid);
end $$;

-- メッセージを読む（after より新しいもの。0 なら最新60件）
create or replace function soc_get(i text, t text, r text, after bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not soc_ok(i, t) then return jsonb_build_object('st', 'auth'); end if;
  if not soc_can(i, r) then return jsonb_build_object('st', 'denied'); end if;
  return jsonb_build_object('st', 'ok', 'm', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'u', x.uid, 'n', u.name, 'b', x.body, 'at', x.at) order by x.id)
    from (select * from soc_msgs m where m.room = r and not m.hidden and m.id > coalesce(after, 0)
            and not exists (select 1 from soc_blocks k where k.uid = i and k.target = m.uid)
          order by m.id desc limit case when coalesce(after, 0) > 0 then 200 else 60 end) x
    join soc_users u on u.id = x.uid), '[]'));
end $$;

-- 送る（2秒に1回・1分に15回まで、300文字まで）
create or replace function soc_send(i text, t text, r text, b text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare tx text; u soc_users; mid bigint;
begin
  if not soc_ok(i, t) then return jsonb_build_object('st', 'auth'); end if;
  if not soc_can(i, r) then return jsonb_build_object('st', 'denied'); end if;
  tx := soc_clean(b, 300);
  if char_length(tx) < 1 then return jsonb_build_object('st', 'invalid'); end if;
  select * into u from soc_users where id = i for update;
  if u.last_post > now() - interval '2 seconds' then return jsonb_build_object('st', 'fast'); end if;
  if u.posts_win > now() - interval '1 minute' and u.posts_n >= 15 then return jsonb_build_object('st', 'fast'); end if;
  update soc_users set last_post = now(),
    posts_n = case when posts_win > now() - interval '1 minute' then posts_n + 1 else 1 end,
    posts_win = case when posts_win > now() - interval '1 minute' then posts_win else now() end where id = i;
  insert into soc_msgs(room, uid, body) values (r, i, tx) returning id into mid;
  if r like 'r:%' then update soc_rooms set last_at = now() where id = substr(r, 3)::bigint; end if;
  return jsonb_build_object('st', 'ok', 'id', mid);
end $$;

create or replace function soc_del(i text, t text, m bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not soc_ok(i, t) then return jsonb_build_object('st', 'auth'); end if;
  delete from soc_msgs where id = m and uid = i;
  return jsonb_build_object('st', 'ok');
end $$;

-- 通報：3人から通報されたメッセージは見えなくなる
create or replace function soc_report(i text, t text, m bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare cnt int;
begin
  if not soc_ok(i, t) then return jsonb_build_object('st', 'auth'); end if;
  if not exists (select 1 from soc_msgs where id = m and uid <> i and soc_can(i, room)) then return jsonb_build_object('st', 'invalid'); end if;
  insert into soc_reports(msg, uid) values (m, i) on conflict do nothing;
  get diagnostics cnt = row_count;
  if cnt > 0 then update soc_msgs set reports = reports + 1, hidden = hidden or reports + 1 >= 3 where id = m; end if;
  return jsonb_build_object('st', 'ok');
end $$;

grant execute on function soc_login(text, text, text), soc_home(text, text), soc_req(text, text, text),
  soc_resp(text, text, text, boolean), soc_unfriend(text, text, text), soc_block(text, text, text, boolean),
  soc_room_new(text, text, text), soc_get(text, text, text, bigint), soc_send(text, text, text, text),
  soc_del(text, text, bigint), soc_report(text, text, bigint) to anon, authenticated;

-- 欲しい問題の目安箱：ログインしている人なら誰でも入れられる。読めるのは「歯学部の王」のアカウントだけ
create table if not exists soc_box (
  id bigserial primary key,
  uid text references soc_users(id) on delete set null,
  name text,
  sub text,
  body text not null,
  at timestamptz not null default now(),
  done boolean not null default false
);
alter table soc_box enable row level security;
revoke all on soc_box from anon, authenticated;

create or replace function soc_box_add(i text, t text, s text, b text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare tx text;
begin
  if not soc_ok(i, t) then return jsonb_build_object('st', 'auth'); end if;
  tx := soc_clean(b, 500);
  if char_length(tx) < 2 then return jsonb_build_object('st', 'invalid'); end if;
  if (select count(*) from soc_box where uid = i and at > now() - interval '1 day') >= 10 then return jsonb_build_object('st', 'many'); end if;
  insert into soc_box(uid, name, sub, body) values (i, (select name from soc_users where id = i), left(soc_clean(s, 20), 20), tx);
  return jsonb_build_object('st', 'ok');
end $$;

create or replace function soc_box_list(i text, t text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not soc_ok(i, t) then return jsonb_build_object('st', 'auth'); end if;
  if i <> soc_nid('歯学部の王') then return jsonb_build_object('st', 'denied'); end if;
  return jsonb_build_object('st', 'ok', 'm', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'n', name, 's', sub, 'b', body, 'at', at, 'd', done) order by done, id desc)
    from (select * from soc_box order by id desc limit 500) x), '[]'));
end $$;

create or replace function soc_box_done(i text, t text, m bigint, d boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not soc_ok(i, t) then return jsonb_build_object('st', 'auth'); end if;
  if i <> soc_nid('歯学部の王') then return jsonb_build_object('st', 'denied'); end if;
  update soc_box set done = d where id = m;
  return jsonb_build_object('st', 'ok');
end $$;

grant execute on function soc_box_add(text, text, text, text), soc_box_list(text, text), soc_box_done(text, text, bigint, boolean) to anon, authenticated;
