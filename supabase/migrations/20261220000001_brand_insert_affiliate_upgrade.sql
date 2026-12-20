-- =============================================================================
-- MARKA INSERT & KAMPANYA VİTRİNİ
--
--  * Proje şemasında `online_offers` yoktur; online fırsatlar `affiliate_offers`
--    tablosundadır. Bu migration insert/kampanya alanlarını ONA ekler.
--  * Marka (işletme) personeli kendi fırsatını yayınlayabilir (RLS aşağıda).
--    Sponsorlu/ağ bağlı/örnek kayıt açmak yalnızca yöneticidir.
--  * service_role kullanılmaz: cron bakımı SECURITY DEFINER RPC'lerle yapılır.
--  * Postback altyapısı (dv_affiliate_postback, token'lı, admin onaylı) AYNEN
--    korunur; bu migration ona dokunmaz.
--  Tüm komutlar tekrar çalıştırılabilir (idempotent).
-- =============================================================================

alter table public.affiliate_offers
  add column if not exists business_id uuid references public.businesses(id) on delete set null,
  add column if not exists insert_images text[] not null default '{}',
  add column if not exists discount_rate integer,
  add column if not exists coupon_code text,
  add column if not exists source_url text;

alter table public.affiliate_offers drop constraint if exists affiliate_offers_discount_rate_check;
alter table public.affiliate_offers
  add constraint affiliate_offers_discount_rate_check
  check (discount_rate is null or (discount_rate between 1 and 99));

alter table public.affiliate_offers drop constraint if exists affiliate_offers_source_url_check;
alter table public.affiliate_offers
  add constraint affiliate_offers_source_url_check
  check (source_url is null or source_url ~* '^https?://');

alter table public.affiliate_offers drop constraint if exists affiliate_offers_insert_images_check;
alter table public.affiliate_offers
  add constraint affiliate_offers_insert_images_check
  check (coalesce(array_length(insert_images, 1), 0) <= 12);

alter table public.affiliate_clicks
  add column if not exists referrer text;

-- NOT: prompttaki "where expires_at > now()" kısmi indeksi GEÇERSİZDİR
-- (now() IMMUTABLE değil). Sabit koşullu indeks kullanılır.
create index if not exists affiliate_offers_active_ends_idx
  on public.affiliate_offers (ends_at) where status = 'ACTIVE';
create index if not exists affiliate_offers_business_idx
  on public.affiliate_offers (business_id) where business_id is not null;
create index if not exists affiliate_offers_source_idx
  on public.affiliate_offers (last_updated) where source_url is not null;

-- ------------------------------------------------ marka personeli yazma RLS ---
drop policy if exists affiliate_offers_brand_insert on public.affiliate_offers;
create policy affiliate_offers_brand_insert on public.affiliate_offers for insert to authenticated
with check (
  business_id is not null
  and public.is_business_staff(business_id, array['owner', 'manager'])
  and is_sample = false
  and is_sponsored = false
  and network_id is null
  and status in ('ACTIVE', 'PAUSED')
);

drop policy if exists affiliate_offers_brand_update on public.affiliate_offers;
create policy affiliate_offers_brand_update on public.affiliate_offers for update to authenticated
using (business_id is not null and public.is_business_staff(business_id, array['owner', 'manager']))
with check (
  business_id is not null
  and public.is_business_staff(business_id, array['owner', 'manager'])
  and is_sample = false
  and is_sponsored = false
  and network_id is null
  and status in ('ACTIVE', 'PAUSED', 'EXPIRED')
);

drop policy if exists affiliate_offers_brand_delete on public.affiliate_offers;
create policy affiliate_offers_brand_delete on public.affiliate_offers for delete to authenticated
using (business_id is not null and public.is_business_staff(business_id, array['owner', 'manager']));

-- ------------------------------------------------------------ cron RPC'leri ---
-- Süresi dolanları kapat. Yalnızca zaten süresi geçmiş kayıtları etkiler;
-- bu yüzden anonim çağrılması zararsızdır.
create or replace function public.dv_expire_offers()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare v_n integer;
begin
  update affiliate_offers
     set status = 'EXPIRED', last_updated = now()
   where status = 'ACTIVE' and ends_at is not null and ends_at < now();
  get diagnostics v_n = row_count;
  return v_n;
end $$;

grant execute on function public.dv_expire_offers() to anon, authenticated;

-- Tarayıcının bulduğu insert görsellerini yazar. Kötüye kullanımı sınırlamak için:
--  * yalnızca source_url tanımlı fırsatlar,
--  * yalnızca https görseller ve görsel sunucusu kaynak sitenin kök alan adına ait,
--  * en çok 12 görsel; boş sonuç mevcut görselleri silmez.
create or replace function public.dv_sync_offer_inserts(
  p_offer_id uuid, p_images text[], p_discount integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_src text;
  v_host text;
  v_root text;
  v_ok text[] := '{}';
  v_img text;
  v_ihost text;
begin
  select source_url into v_src from affiliate_offers where id = p_offer_id and status = 'ACTIVE';
  if v_src is null then
    return jsonb_build_object('ok', false, 'reason', 'no_source');
  end if;

  v_host := lower(substring(v_src from '^https?://([^/:?#]+)'));
  v_root := substring(v_host from '([^.]+\.(?:com|net|org|gen|web|biz)\.tr|[^.]+\.[^.]+)$');
  if v_root is null then
    return jsonb_build_object('ok', false, 'reason', 'bad_host');
  end if;

  foreach v_img in array coalesce(p_images, '{}') loop
    exit when coalesce(array_length(v_ok, 1), 0) >= 12;
    continue when v_img !~* '^https://';
    v_ihost := lower(substring(v_img from '^https://([^/:?#]+)'));
    if v_ihost = v_root or v_ihost like '%.' || v_root then
      v_ok := array_append(v_ok, left(v_img, 600));
    end if;
  end loop;

  update affiliate_offers
     set insert_images = case when array_length(v_ok, 1) > 0 then v_ok else insert_images end,
         discount_rate = coalesce(discount_rate, case when p_discount between 1 and 99 then p_discount end),
         last_updated = now()
   where id = p_offer_id;

  return jsonb_build_object('ok', true, 'images', coalesce(array_length(v_ok, 1), 0));
end $$;

grant execute on function public.dv_sync_offer_inserts(uuid, text[], integer) to anon, authenticated;
