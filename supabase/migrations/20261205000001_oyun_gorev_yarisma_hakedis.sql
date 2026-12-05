-- ============================================================================
-- FAZ 13 — Oyun · Görev · İlçe yarışması · Hakediş (dm2 prototipinin Supabase portu)
--
-- Tasarım kuralları (dm2'den bilinçli farklar):
--   * Yazma YALNIZCA security-definer RPC/trigger ile; istemci yazması RLS ile kapalı.
--   * Puan bakiyesi sayaç DEĞİL, `earnings` defterinin toplamıdır (yarış durumu / sahte artış yok).
--   * PUAN (oyun/görev) ile NAKİT (iade) aynı kayıtta karışmaz: earnings.kind = POINTS | CASH.
--   * İlçe puanı ve sipariş puanı yalnızca İŞLETME/ADMIN siparişi COMPLETED yaptığında (trigger)
--     yazılır. Müşteri kendi siparişini ilerletemez.
--   * Görev doğrulaması: SELF (hafif keşif) | ORDER (tamamlanmış sipariş şart) | MANUAL (admin onayı).
-- Tekrar çalıştırılabilir.
-- ============================================================================

create table if not exists public.scoring_rules (
  key text primary key,
  label text not null,
  points integer not null check (points between 0 and 10000),
  active boolean not null default true
);
insert into public.scoring_rules (key, label, points) values
  ('order_completed', 'Tamamlanan sipariş (ilçe + üye puanı)', 50),
  ('order_cashback_bp', 'Sipariş iadesi (baz puan: 100 = %1; 0 = kapalı)', 0)
on conflict (key) do nothing;

create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null check (char_length(name) between 1 and 120),
  description text not null default '',
  image_url text,
  district text,
  business_id uuid references public.businesses(id) on delete set null,
  reward_points integer not null default 50 check (reward_points between 0 and 500),
  active boolean not null default true,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.game_participations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_id uuid not null references public.games(id) on delete cascade,
  points integer not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, game_id)
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 160),
  description text not null default '',
  type text not null default 'DAILY' check (type in ('DAILY','REGIONAL','SPONSOR','DISCOVERY')),
  verify_kind text not null default 'SELF' check (verify_kind in ('SELF','ORDER','MANUAL')),
  district text,
  business_id uuid references public.businesses(id) on delete set null,
  reward_points integer not null default 25 check (reward_points between 0 and 500),
  active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.task_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  status text not null default 'PENDING' check (status in ('PENDING','APPROVED','REJECTED')),
  points integer not null default 0,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  unique (user_id, task_id)
);

create table if not exists public.district_competitions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  type text not null default 'weekly' check (type in ('weekly','monthly','sponsored')),
  prize text not null default '',
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.district_scores (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.district_competitions(id) on delete cascade,
  district text not null,
  score integer not null default 0,
  order_count integer not null default 0,
  task_count integer not null default 0,
  updated_at timestamptz not null default now(),
  unique (competition_id, district)
);

-- Doğrulanmış olay defteri: ilçe puanının denetlenebilir kaynağı.
create table if not exists public.score_events (
  id uuid primary key default gen_random_uuid(),
  district text,
  user_id uuid references public.profiles(id) on delete set null,
  order_id uuid references public.orders(id) on delete set null,
  task_id uuid references public.tasks(id) on delete set null,
  source text not null check (source in ('order_completed','task')),
  points integer not null,
  created_at timestamptz not null default now()
);
-- Aynı siparişten / aynı görev tamamlamasından ikinci kez puan YOK.
create unique index if not exists score_events_order_once on public.score_events (order_id, source) where order_id is not null;
create unique index if not exists score_events_task_once on public.score_events (task_id, user_id) where task_id is not null and source = 'task';

create table if not exists public.earnings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('POINTS','CASH')),
  type text not null check (type in ('game','task','order','referral')),
  points integer not null default 0,
  amount_cents integer not null default 0 check (amount_cents >= 0),
  currency text not null default 'TRY',
  status text not null default 'PENDING' check (status in ('PENDING','APPROVED','PAID','REJECTED')),
  description text not null default '',
  ref_id uuid,
  created_at timestamptz not null default now(),
  -- Puan kaydında para, nakit kaydında puan olmaz: iki sistem karışmaz.
  constraint earnings_kind_pure check ((kind = 'POINTS' and amount_cents = 0) or (kind = 'CASH' and points = 0))
);
create unique index if not exists earnings_once_per_ref on public.earnings (user_id, type, kind, ref_id) where ref_id is not null;
create index if not exists earnings_user_idx on public.earnings (user_id, created_at desc);

-- ------------------------------ RLS ------------------------------------- *
alter table public.scoring_rules enable row level security;
alter table public.games enable row level security;
alter table public.game_participations enable row level security;
alter table public.tasks enable row level security;
alter table public.task_completions enable row level security;
alter table public.district_competitions enable row level security;
alter table public.district_scores enable row level security;
alter table public.score_events enable row level security;
alter table public.earnings enable row level security;

drop policy if exists games_read on public.games;
create policy games_read on public.games for select using (active or public.is_admin());
drop policy if exists tasks_read on public.tasks;
create policy tasks_read on public.tasks for select using (active or public.is_admin());
drop policy if exists comps_read on public.district_competitions;
create policy comps_read on public.district_competitions for select using (is_active or public.is_admin());
drop policy if exists dscores_read on public.district_scores;
create policy dscores_read on public.district_scores for select using (true);
drop policy if exists rules_read on public.scoring_rules;
create policy rules_read on public.scoring_rules for select using (public.is_admin());
drop policy if exists gp_own on public.game_participations;
create policy gp_own on public.game_participations for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists tc_own on public.task_completions;
create policy tc_own on public.task_completions for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists earn_own on public.earnings;
create policy earn_own on public.earnings for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists se_admin on public.score_events;
create policy se_admin on public.score_events for select using (public.is_admin());
-- Yönetici içerik yönetimi (oyun/görev/yarışma/kural): yalnızca admin.
drop policy if exists games_admin on public.games;
create policy games_admin on public.games for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists tasks_admin on public.tasks;
create policy tasks_admin on public.tasks for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists comps_admin on public.district_competitions;
create policy comps_admin on public.district_competitions for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists rules_admin on public.scoring_rules;
create policy rules_admin on public.scoring_rules for all using (public.is_admin()) with check (public.is_admin());

-- ---------------------------- iç yardımcı ------------------------------- *
-- İlçe olayı + aktif yarışma skoru. YALNIZCA diğer definer fonksiyonlar çağırır.
create or replace function public.dv_apply_score(
  p_district text, p_points integer, p_source text, p_user uuid, p_order uuid, p_task uuid
) returns boolean language plpgsql security definer set search_path = public as $$
declare v_ins uuid;
begin
  insert into score_events (district, user_id, order_id, task_id, source, points)
  values (nullif(btrim(p_district), ''), p_user, p_order, p_task, p_source, p_points)
  on conflict do nothing
  returning id into v_ins;
  if v_ins is null then return false; end if;
  if nullif(btrim(p_district), '') is not null then
    insert into district_scores (competition_id, district, score, order_count, task_count)
    select c.id, btrim(p_district), p_points,
           case when p_source = 'order_completed' then 1 else 0 end,
           case when p_source = 'task' then 1 else 0 end
    from district_competitions c
    where c.is_active and c.starts_at <= now() and (c.ends_at is null or c.ends_at >= now())
    on conflict (competition_id, district) do update
      set score = district_scores.score + excluded.score,
          order_count = district_scores.order_count + excluded.order_count,
          task_count = district_scores.task_count + excluded.task_count,
          updated_at = now();
  end if;
  return true;
end $$;
revoke all on function public.dv_apply_score(text, integer, text, uuid, uuid, uuid) from public, anon, authenticated;

-- ------------------------------ RPC: oyun -------------------------------- *
create or replace function public.dv_game_join(p_game_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); g record;
begin
  if v_uid is null then raise exception 'Giriş yapmalısınız.'; end if;
  select * into g from games
  where id = p_game_id and active
    and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at >= now());
  if g.id is null then raise exception 'Oyun bulunamadı veya aktif değil.'; end if;
  insert into game_participations (user_id, game_id, points) values (v_uid, g.id, g.reward_points)
  on conflict (user_id, game_id) do nothing;
  if not found then raise exception 'Bu oyuna zaten katıldınız.'; end if;
  insert into earnings (user_id, kind, type, points, status, description, ref_id)
  values (v_uid, 'POINTS', 'game', g.reward_points, 'APPROVED', 'Oyun: ' || g.name, g.id);
  return jsonb_build_object('ok', true, 'points', g.reward_points);
end $$;

-- ------------------------------ RPC: görev ------------------------------- *
create or replace function public.dv_task_complete(p_task_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); t record; v_district text; v_status text;
begin
  if v_uid is null then raise exception 'Giriş yapmalısınız.'; end if;
  select * into t from tasks where id = p_task_id and active;
  if t.id is null then raise exception 'Görev bulunamadı.'; end if;
  if t.expires_at is not null and t.expires_at < now() then raise exception 'Görev süresi dolmuş.'; end if;
  select district into v_district from profiles where id = v_uid;
  if t.district is not null and lower(coalesce(v_district, '')) <> lower(t.district) then
    raise exception 'Bu görev % ilçesi içindir.', t.district;
  end if;
  if t.verify_kind = 'ORDER' and not exists (
    select 1 from orders o
    where o.customer_id = v_uid and o.status = 'COMPLETED' and o.created_at >= t.created_at
      and (t.business_id is null or o.business_id = t.business_id)
  ) then
    raise exception 'Bu görev için tamamlanmış bir sipariş gerekir.';
  end if;
  v_status := case when t.verify_kind = 'MANUAL' then 'PENDING' else 'APPROVED' end;
  insert into task_completions (user_id, task_id, status, points, reviewed_at)
  values (v_uid, t.id, v_status, t.reward_points, case when v_status = 'APPROVED' then now() end)
  on conflict (user_id, task_id) do nothing;
  if not found then raise exception 'Bu görevi zaten gönderdiniz.'; end if;
  if v_status = 'APPROVED' then
    insert into earnings (user_id, kind, type, points, status, description, ref_id)
    values (v_uid, 'POINTS', 'task', t.reward_points, 'APPROVED', 'Görev: ' || t.title, t.id);
    perform dv_apply_score(v_district, t.reward_points, 'task', v_uid, null, t.id);
  end if;
  return jsonb_build_object('ok', true, 'status', v_status, 'points', case when v_status = 'APPROVED' then t.reward_points else 0 end);
end $$;

-- Admin: MANUAL görev onay/ret.
create or replace function public.dv_admin_review_task(p_completion_id uuid, p_approve boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c record; t record; v_district text;
begin
  if not public.is_admin() then raise exception 'Yetkisiz.'; end if;
  select * into c from task_completions where id = p_completion_id for update;
  if c.id is null then raise exception 'Kayıt bulunamadı.'; end if;
  if c.status <> 'PENDING' then raise exception 'Bu kayıt zaten değerlendirilmiş.'; end if;
  select * into t from tasks where id = c.task_id;
  update task_completions set status = case when p_approve then 'APPROVED' else 'REJECTED' end, reviewed_at = now() where id = c.id;
  if p_approve then
    select district into v_district from profiles where id = c.user_id;
    insert into earnings (user_id, kind, type, points, status, description, ref_id)
    values (c.user_id, 'POINTS', 'task', c.points, 'APPROVED', 'Görev: ' || t.title, t.id)
    on conflict do nothing;
    perform dv_apply_score(v_district, c.points, 'task', c.user_id, null, t.id);
  end if;
  return jsonb_build_object('ok', true, 'status', case when p_approve then 'APPROVED' else 'REJECTED' end);
end $$;

-- --------------------- Sipariş TAMAMLANINCA puanlama --------------------- *
-- Mevcut sipariş durum güncelleme yolu (işletme/admin; RLS) aynen çalışır; müşteri
-- kendi siparişini COMPLETED yapamaz (orders için müşteri UPDATE politikası yoktur).
create or replace function public.orders_score_on_completed()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_pts integer; v_bp integer; v_district text; v_new boolean;
begin
  if new.status = 'COMPLETED' and old.status is distinct from 'COMPLETED' and new.customer_id is not null then
    select points into v_pts from scoring_rules where key = 'order_completed' and active;
    select points into v_bp from scoring_rules where key = 'order_cashback_bp' and active;
    v_pts := coalesce(v_pts, 0); v_bp := coalesce(v_bp, 0);
    select coalesce(nullif(btrim(new.customer_district), ''), p.district) into v_district from profiles p where p.id = new.customer_id;
    v_district := coalesce(v_district, nullif(btrim(new.customer_district), ''));
    v_new := dv_apply_score(v_district, v_pts, 'order_completed', new.customer_id, new.id, null);
    if v_new then
      if v_pts > 0 then
        insert into earnings (user_id, kind, type, points, status, description, ref_id)
        values (new.customer_id, 'POINTS', 'order', v_pts, 'APPROVED', 'Tamamlanan sipariş', new.id) on conflict do nothing;
      end if;
      if v_bp > 0 and new.total_cents > 0 then
        -- Nakit iade: ASLA otomatik onaylanmaz; admin onayı + ödeme ayrı adımlardır.
        insert into earnings (user_id, kind, type, amount_cents, status, description, ref_id)
        values (new.customer_id, 'CASH', 'order', (new.total_cents::bigint * v_bp / 10000)::integer, 'PENDING', 'Sipariş iadesi (onay bekliyor)', new.id)
        on conflict do nothing;
      end if;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists orders_score_completed on public.orders;
create trigger orders_score_completed after update of status on public.orders
  for each row execute function public.orders_score_on_completed();

-- ---------------------------- Liderlik tablosu --------------------------- *
create or replace function public.dv_leaderboard(p_limit integer default 20)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(r order by (r->>'score')::int desc), '[]'::jsonb) from (
    select jsonb_build_object(
      'district', s.district, 'score', s.score, 'orderCount', s.order_count, 'taskCount', s.task_count,
      'memberCount', (select count(*) from profiles p where lower(p.district) = lower(s.district)),
      'competition', c.title, 'endsAt', c.ends_at) as r
    from district_scores s join district_competitions c on c.id = s.competition_id
    where c.is_active and c.starts_at <= now() and (c.ends_at is null or c.ends_at >= now())
    order by s.score desc limit greatest(1, least(coalesce(p_limit, 20), 100))
  ) q
$$;

grant execute on function public.dv_game_join(uuid) to authenticated;
grant execute on function public.dv_task_complete(uuid) to authenticated;
grant execute on function public.dv_admin_review_task(uuid, boolean) to authenticated;
grant execute on function public.dv_leaderboard(integer) to anon, authenticated;
