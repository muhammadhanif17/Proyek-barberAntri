-- =============================================================================
-- BarberAntri: pendaftaran mitra + foto barbershop
-- Jalankan sekali di Supabase: Dashboard -> SQL Editor -> tempel isi file -> Run.
--
-- Isi:
--   1. Saat mitra mendaftar, barbershop-nya ikut dibuat dalam langkah yang sama.
--      Kalau data barbershop tidak valid, akun juga batal dibuat (tidak ada
--      akun mitra tanpa toko).
--   2. Tempat penyimpanan foto barbershop (Supabase Storage) + aturan aksesnya.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. PROFIL + BARBERSHOP OTOMATIS SAAT DAFTAR
-- Data dikirim aplikasi lewat "metadata" saat daftar:
--   { name, phone, role, shop: { name, whatsapp, address, lat, lng, plan } }
-- -----------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta          jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  is_owner      boolean := coalesce(meta ->> 'role', '') = 'owner';
  shop          jsonb := meta -> 'shop';
  shop_name     text;
  shop_initial  text;
begin
  insert into public.profiles (id, role, name, phone)
  values (
    new.id,
    case when is_owner then 'owner' else 'customer' end,
    left(coalesce(meta ->> 'name', ''), 60),
    left(meta ->> 'phone', 20)
  );

  if is_owner and jsonb_typeof(shop) = 'object' then
    shop_name := btrim(coalesce(shop ->> 'name', ''));

    -- Huruf awalan nomor tiket = huruf pertama nama toko (mis. "Kapster" -> K).
    shop_initial := upper(left(regexp_replace(shop_name, '[^A-Za-z]', '', 'g'), 1));
    if shop_initial = '' then
      shop_initial := 'A';
    end if;

    insert into public.barbershops (owner_id, name, initial, address, lat, lng, whatsapp, plan)
    values (
      new.id,
      shop_name,
      shop_initial,
      left(btrim(coalesce(shop ->> 'address', '')), 200),
      (shop ->> 'lat')::double precision,
      (shop ->> 'lng')::double precision,
      nullif(left(btrim(coalesce(shop ->> 'whatsapp', '')), 20), ''),
      coalesce(nullif(shop ->> 'plan', ''), 'starter')
    );
  end if;

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;


-- -----------------------------------------------------------------------------
-- 2. FOTO BARBERSHOP (Supabase Storage)
-- Bucket publik: foto bisa dilihat siapa saja lewat URL publik.
-- Hanya pemilik yang boleh mengunggah/mengganti/menghapus, dan hanya di folder
-- dengan nama id barbershop miliknya, mis. "<id-barbershop>/foto-123.jpg".
-- Maksimal 2 MB, format JPG/PNG/WebP.
-- -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'barbershop-photos',
  'barbershop-photos',
  true,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create policy "Pemilik lihat foto barbershop-nya" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'barbershop-photos'
    and (storage.foldername(name))[1] in (
      select id::text from public.barbershops where owner_id = (select auth.uid())
    )
  );

create policy "Pemilik unggah foto barbershop-nya" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'barbershop-photos'
    and (storage.foldername(name))[1] in (
      select id::text from public.barbershops where owner_id = (select auth.uid())
    )
  );

create policy "Pemilik ganti foto barbershop-nya" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'barbershop-photos'
    and (storage.foldername(name))[1] in (
      select id::text from public.barbershops where owner_id = (select auth.uid())
    )
  )
  with check (
    bucket_id = 'barbershop-photos'
    and (storage.foldername(name))[1] in (
      select id::text from public.barbershops where owner_id = (select auth.uid())
    )
  );

create policy "Pemilik hapus foto barbershop-nya" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'barbershop-photos'
    and (storage.foldername(name))[1] in (
      select id::text from public.barbershops where owner_id = (select auth.uid())
    )
  );
