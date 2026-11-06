-- =============================================================================
-- KHUSUS PENGEMBANGAN: jadikan akun tes sebagai pemilik "Kapster Corner".
-- Bukan migrasi. Jalankan manual di Supabase -> SQL Editor bila perlu.
--
-- Cara pakai:
--   1. Daftar akun baru lewat aplikasi (halaman Daftar pelanggan).
--      Tips: pakai email kedua, mis. namamu+mitra@gmail.com, supaya akun
--      pelangganmu yang lain tetap bisa dipakai untuk tes sisi pelanggan.
--   2. Ganti email di baris "email_akun" di bawah, lalu Run.
--   3. Di aplikasi: Keluar, lalu masuk lagi dengan akun itu.
-- =============================================================================

do $$
declare
  email_akun text := 'ganti-dengan-emailmu@contoh.com';
  akun uuid;
begin
  select id into akun from auth.users where lower(email) = lower(email_akun);
  if akun is null then
    raise exception 'Akun dengan email % tidak ditemukan. Daftar dulu lewat aplikasi.', email_akun;
  end if;

  -- Peran asli (dipakai RLS dan layout mitra)
  update public.profiles set role = 'owner' where id = akun;

  -- Peran di data akun (dibaca proxy.ts untuk mengarahkan halaman)
  update auth.users
  set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || '{"role": "owner"}'::jsonb
  where id = akun;

  -- Lepas toko lain milik akun ini (kalau ada), lalu klaim Kapster Corner
  update public.barbershops set owner_id = null where owner_id = akun;
  update public.barbershops set owner_id = akun
  where id = '11111111-1111-4111-8111-000000000001';

  raise notice 'Selesai: % sekarang pemilik Kapster Corner. Keluar lalu masuk lagi di aplikasi.', email_akun;
end $$;
