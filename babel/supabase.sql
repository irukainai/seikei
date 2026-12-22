-- Babel Apocalypse ランキング: Supabase setup
-- 政経と同じ Supabase プロジェクトで使います。名前はすべて babel_ で始まるので、ほかのアプリのデータとは混ざりません。
-- SQL Editor に全部貼って「Run」を押してください（何度実行しても大丈夫。記録は消えません）。

create table if not exists babel_users (
  key text primary key,                  -- 名前から作った番号
  hash text not null,                    -- 合言葉そのものは保存しない
  name text not null,
  country text,
  flag text,
  fails int not null default 0,
  fail_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists babel_scores (
  sid text not null,                     -- 会談
  key text not null references babel_users(key) on delete cascade,
  level int not null check (level between 0 and 5),
  total int not null check (total between 0 and 600),
  rapport int not null check (rapport between 0 and 100),
  at timestamptz not null default now(),
  primary key (sid, key)
);
create index if not exists babel_scores_rank on babel_scores(sid, level desc, total desc, rapport desc, at);
alter table babel_users  enable row level security;
alter table babel_scores enable row level security;
revoke all on babel_users, babel_scores from anon, authenticated;

-- 記録をのせる。はじめての名前なら登録、2回目からは合言葉を確かめる。前より良い記録だけ残す
-- recs = [[会談, Lv, 点, 会談の空気], ...]
create or replace function babel_submit(n text, h text, c text, f text, recs jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare nm text; k text; hh text; u babel_users; r jsonb; up jsonb := '[]'; cnt int;
  sids text[] := array['norvale','aqualia','technovia','lumen','verda','celesta','portova','silvana','noctis','s1','s2','s3','s4','s5','s6','s7','s8','s9','s10'];
begin
  nm := btrim(regexp_replace(regexp_replace(normalize(coalesce(n, ''), NFKC), '[\u0001-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]', '', 'g'), '\s+', ' ', 'g'));
  if char_length(nm) not between 1 and 16 or h is null or h !~ '^[0-9a-f]{64}$'
     or recs is null or jsonb_typeof(recs) <> 'array' or jsonb_array_length(recs) not between 1 and 19 then return jsonb_build_object('st', 'invalid'); end if;
  c := nullif(left(btrim(coalesce(c, '')), 12), '');
  if f is null or f !~ '^[0-9a-f]{96}$' then f := null; end if;
  for r in select * from jsonb_array_elements(recs) loop
    if jsonb_typeof(r) <> 'array' or jsonb_array_length(r) <> 4 or jsonb_typeof(r->0) <> 'string' or not (r->>0 = any(sids)) then return jsonb_build_object('st', 'invalid'); end if;
    if jsonb_typeof(r->1) <> 'number' or jsonb_typeof(r->2) <> 'number' or jsonb_typeof(r->3) <> 'number' then return jsonb_build_object('st', 'invalid'); end if;
    if (r->>1)::numeric not between 0 and 5 or (r->>2)::numeric not between 0 and 600 or (r->>3)::numeric not between 0 and 100 then return jsonb_build_object('st', 'invalid'); end if;
  end loop;

  k := substr(encode(sha256(convert_to('babel-name:' || lower(nm), 'UTF8')), 'hex'), 1, 32);
  hh := encode(sha256(convert_to('babel:' || k || ':' || h, 'UTF8')), 'hex');
  select * into u from babel_users where key = k for update;
  if not found then
    if (select count(*) from babel_users) >= 5000 then return jsonb_build_object('st', 'full'); end if;
    insert into babel_users(key, hash, name) values (k, hh, nm) on conflict do nothing;
    select * into u from babel_users where key = k for update;
  end if;
  if u.fails >= 10 and u.fail_at > now() - interval '15 minutes' then return jsonb_build_object('st', 'wait'); end if;
  if u.hash <> hh then
    update babel_users set fails = case when fail_at > now() - interval '15 minutes' then fails + 1 else 1 end, fail_at = now() where key = k;
    return jsonb_build_object('st', 'bad');
  end if;
  update babel_users set fails = 0, name = nm, country = coalesce(c, country), flag = coalesce(f, flag) where key = k;

  for r in select * from jsonb_array_elements(recs) loop
    insert into babel_scores as s (sid, key, level, total, rapport)
      values (r->>0, k, round((r->>1)::numeric), round((r->>2)::numeric), round((r->>3)::numeric))
    on conflict (sid, key) do update set level = excluded.level, total = excluded.total, rapport = excluded.rapport, at = now()
      where (excluded.level, excluded.total, excluded.rapport) > (s.level, s.total, s.rapport);
    get diagnostics cnt = row_count;
    if cnt > 0 then up := up || jsonb_build_array(r->>0); end if;
  end loop;
  return jsonb_build_object('st', 'ok', 'id', k, 'name', nm, 'up', up);
end $$;

-- 見るのは誰でも。上位50人と、me を渡すとその人の順位も返す。合言葉は返さない
create or replace function babel_board(s text, me text default null) returns jsonb
language sql stable security definer set search_path = public as $$
  with b as (select row_number() over (order by x.level desc, x.total desc, x.rapport desc, x.at) no, x.*, u.name, u.country, u.flag
             from babel_scores x join babel_users u using (key) where x.sid = s),
  j as (select no, key, jsonb_build_object('no', no, 'id', key, 'name', name, 'country', country, 'flag', flag, 'level', level, 'total', total, 'rapport', rapport) o from b)
  select jsonb_build_object('n', (select count(*) from b),
    'rows', coalesce((select jsonb_agg(o order by no) from j where no <= 50), '[]'),
    'me', (select o from j where key = me)) $$;

revoke all on function babel_submit(text, text, text, text, jsonb), babel_board(text, text) from public;
grant execute on function babel_submit(text, text, text, text, jsonb), babel_board(text, text) to anon, authenticated;
notify pgrst, 'reload schema';
