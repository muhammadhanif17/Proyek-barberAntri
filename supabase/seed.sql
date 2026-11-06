-- =============================================================================
-- BarberAntri: data contoh
-- Jalankan SETELAH migrasi skema awal. Aman dijalankan ulang (tidak dobel).
--
-- 4 barbershop fiktif di sekitar Simpang Lima, Semarang.
-- Nama toko fiktif; alamat hanya perkiraan untuk keperluan demo.
-- Toko contoh belum punya pemilik (owner_id kosong) dan nomor WhatsApp-nya
-- dikosongkan supaya demo tidak menghubungi nomor orang sungguhan.
-- =============================================================================

insert into public.barbershops
  (id, name, initial, address, lat, lng, whatsapp, open_time, close_time,
   is_open, accept_online, plan, rating_avg)
values
  ('11111111-1111-4111-8111-000000000001', 'Kapster Corner', 'A',
   'Jl. Pandanaran No. 12, Semarang Tengah', -6.98930, 110.41760, null,
   '09:00', '21:00', true, true, 'pro', 4.8),
  ('11111111-1111-4111-8111-000000000002', 'Rapi Barber', 'B',
   'Jl. Pahlawan No. 4, Semarang Selatan', -7.00000, 110.42250, null,
   '09:00', '22:00', true, true, 'starter', 4.6),
  ('11111111-1111-4111-8111-000000000003', 'Gentleman''s Den', 'C',
   'Jl. Gajahmada No. 88, Semarang Tengah', -6.97800, 110.41300, null,
   '10:00', '21:00', true, true, 'bisnis', 4.9),
  ('11111111-1111-4111-8111-000000000004', 'Cukur Kilat', 'D',
   'Jl. Ahmad Yani No. 30, Semarang Timur', -6.99050, 110.44460, null,
   '09:00', '20:00', false, true, 'starter', 4.4)
on conflict (id) do nothing;

insert into public.services
  (id, barbershop_id, name, description, duration_min, price, is_visible)
values
  -- Kapster Corner
  ('22222222-2222-4222-8222-000000000101', '11111111-1111-4111-8111-000000000001',
   'Potong rambut', 'Potong, cuci, dan styling sederhana.', 30, 35000, true),
  ('22222222-2222-4222-8222-000000000102', '11111111-1111-4111-8111-000000000001',
   'Potong + cukur jenggot', 'Potong rambut lengkap dengan rapikan jenggot dan kumis.', 45, 50000, true),
  ('22222222-2222-4222-8222-000000000103', '11111111-1111-4111-8111-000000000001',
   'Hair color', 'Pewarnaan rambut satu warna.', 60, 120000, true),
  ('22222222-2222-4222-8222-000000000104', '11111111-1111-4111-8111-000000000001',
   'Creambath', 'Perawatan kulit kepala dan pijat ringan.', 30, 40000, false),
  -- Rapi Barber
  ('22222222-2222-4222-8222-000000000201', '11111111-1111-4111-8111-000000000002',
   'Potong rambut', 'Potong dan cuci rambut.', 30, 30000, true),
  ('22222222-2222-4222-8222-000000000202', '11111111-1111-4111-8111-000000000002',
   'Potong + cukur jenggot', 'Potong rambut dan rapikan jenggot.', 45, 45000, true),
  ('22222222-2222-4222-8222-000000000203', '11111111-1111-4111-8111-000000000002',
   'Cukur jenggot', 'Rapikan jenggot dan kumis.', 15, 15000, true),
  -- Gentleman's Den
  ('22222222-2222-4222-8222-000000000301', '11111111-1111-4111-8111-000000000003',
   'Potong rambut premium', 'Konsultasi gaya, potong, cuci, dan styling.', 45, 55000, true),
  ('22222222-2222-4222-8222-000000000302', '11111111-1111-4111-8111-000000000003',
   'Hot towel shave', 'Cukur klasik dengan handuk hangat.', 30, 45000, true),
  ('22222222-2222-4222-8222-000000000303', '11111111-1111-4111-8111-000000000003',
   'Hair color', 'Pewarnaan rambut satu warna.', 60, 150000, true),
  -- Cukur Kilat
  ('22222222-2222-4222-8222-000000000401', '11111111-1111-4111-8111-000000000004',
   'Potong rambut', 'Potong cepat tanpa cuci.', 20, 25000, true),
  ('22222222-2222-4222-8222-000000000402', '11111111-1111-4111-8111-000000000004',
   'Potong + cuci', 'Potong rambut dan cuci.', 30, 30000, true)
on conflict (id) do nothing;

insert into public.barbers
  (id, barbershop_id, name, shift_text, is_on_duty)
values
  -- Kapster Corner
  ('33333333-3333-4333-8333-000000000101', '11111111-1111-4111-8111-000000000001', 'Rendi', '09.00 – 17.00', true),
  ('33333333-3333-4333-8333-000000000102', '11111111-1111-4111-8111-000000000001', 'Agus', '13.00 – 21.00', true),
  ('33333333-3333-4333-8333-000000000103', '11111111-1111-4111-8111-000000000001', 'Fajar', 'Sabtu – Minggu', false),
  -- Rapi Barber
  ('33333333-3333-4333-8333-000000000201', '11111111-1111-4111-8111-000000000002', 'Bayu', '09.00 – 17.00', true),
  ('33333333-3333-4333-8333-000000000202', '11111111-1111-4111-8111-000000000002', 'Dedi', '14.00 – 22.00', true),
  -- Gentleman's Den
  ('33333333-3333-4333-8333-000000000301', '11111111-1111-4111-8111-000000000003', 'Hendra', '10.00 – 18.00', true),
  ('33333333-3333-4333-8333-000000000302', '11111111-1111-4111-8111-000000000003', 'Yusuf', '12.00 – 21.00', true),
  ('33333333-3333-4333-8333-000000000303', '11111111-1111-4111-8111-000000000003', 'Rio', '10.00 – 21.00', true),
  -- Cukur Kilat
  ('33333333-3333-4333-8333-000000000401', '11111111-1111-4111-8111-000000000004', 'Wawan', '09.00 – 20.00', true)
on conflict (id) do nothing;
