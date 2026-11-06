-- =============================================================================
-- BarberAntri: skema awal
-- Jalankan sekali di Supabase: Dashboard -> SQL Editor -> tempel isi file -> Run.
--
-- Isi:
--   1. Tabel utama aplikasi
--   2. Profil otomatis dibuat saat ada akun baru
--   3. Row Level Security (RLS): siapa boleh lihat/ubah baris mana
--   4. Ringkasan antrean publik (tanpa nama pelanggan)
--   5. Realtime untuk queue_tickets dan barbershops
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. TABEL
-- -----------------------------------------------------------------------------

-- Profil pengguna. id sama dengan id akun di Supabase Auth.
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  role        text not null default 'customer' check (role in ('customer', 'owner')),
  name        text not null default '' check (char_length(name) <= 60),
  phone       text check (char_length(phone) <= 20),
  created_at  timestamptz not null default now()
);

create table public.barbershops (
  id                      uuid primary key default gen_random_uuid(),
  -- Boleh kosong untuk toko contoh yang belum punya pemilik.
  owner_id                uuid references public.profiles (id) on delete set null,
  name                    text not null check (char_length(name) between 2 and 60),
  -- Huruf awalan nomor tiket, mis. 'A' untuk A-016.
  initial                 text not null check (initial ~ '^[A-Z]$'),
  address                 text not null default '' check (char_length(address) <= 200),
  lat                     double precision not null check (lat between -90 and 90),
  lng                     double precision not null check (lng between -180 and 180),
  whatsapp                text check (char_length(whatsapp) <= 20),
  open_time               time not null default '09:00',
  close_time              time not null default '21:00',
  is_open                 boolean not null default false,
  accept_online           boolean not null default true,
  max_online_queue        integer not null default 30 check (max_online_queue >= 0),
  skip_after_min          integer not null default 10 check (skip_after_min >= 0),
  close_queue_before_min  integer not null default 30 check (close_queue_before_min >= 0),
  plan                    text not null default 'starter' check (plan in ('starter', 'pro', 'bisnis')),
  photo_url               text,
  rating_avg              numeric(2, 1) not null default 0 check (rating_avg between 0 and 5),
  created_at              timestamptz not null default now()
);

-- MVP: satu pemilik hanya punya satu barbershop (multi-cabang di luar MVP).
create unique index barbershops_one_per_owner on public.barbershops (owner_id)
  where owner_id is not null;

create table public.services (
  id             uuid primary key default gen_random_uuid(),
  barbershop_id  uuid not null references public.barbershops (id) on delete cascade,
  name           text not null check (char_length(name) between 2 and 60),
  description    text not null default '' check (char_length(description) <= 200),
  duration_min   integer not null check (duration_min between 5 and 480),
  price          integer not null check (price >= 0), -- dalam rupiah
  is_visible     boolean not null default true
);
create index services_barbershop_idx on public.services (barbershop_id);

create table public.barbers (
  id             uuid primary key default gen_random_uuid(),
  barbershop_id  uuid not null references public.barbershops (id) on delete cascade,
  name           text not null check (char_length(name) between 1 and 40),
  shift_text     text not null default '' check (char_length(shift_text) <= 40),
  is_on_duty     boolean not null default true
);
create index barbers_barbershop_idx on public.barbers (barbershop_id);

create table public.queue_tickets (
  id             uuid primary key default gen_random_uuid(),
  barbershop_id  uuid not null references public.barbershops (id) on delete cascade,
  -- Kosong untuk pelanggan walk-in.
  customer_id    uuid references public.profiles (id) on delete set null,
  customer_name  text not null default '' check (char_length(customer_name) <= 60),
  ticket_no      text not null,
  -- Tanggal antrean dalam WIB, dipakai untuk reset nomor setiap hari.
  queue_date     date not null default ((now() at time zone 'Asia/Jakarta')::date),
  service_id     uuid not null references public.services (id) on delete restrict,
  -- Kosong = "Siapa saja".
  barber_id      uuid references public.barbers (id) on delete set null,
  source         text not null check (source in ('app', 'walkin')),
  note           text check (char_length(note) <= 200),
  status         text not null default 'waiting'
                   check (status in ('waiting', 'called', 'serving', 'done', 'skipped', 'cancelled')),
  created_at     timestamptz not null default now(),
  called_at      timestamptz,
  finished_at    timestamptz,
  unique (barbershop_id, queue_date, ticket_no)
);
create index queue_tickets_shop_date_idx on public.queue_tickets (barbershop_id, queue_date, status);
create index queue_tickets_customer_idx on public.queue_tickets (customer_id);

-- Aturan bisnis: satu pelanggan maksimal 1 tiket aktif.
create unique index queue_tickets_one_active_per_customer on public.queue_tickets (customer_id)
  where customer_id is not null and status in ('waiting', 'called', 'serving');

create table public.reviews (
  id             uuid primary key default gen_random_uuid(),
  ticket_id      uuid not null unique references public.queue_tickets (id) on delete cascade,
  barbershop_id  uuid not null references public.barbershops (id) on delete cascade,
  customer_id    uuid not null references public.profiles (id) on delete cascade,
  stars          integer not null check (stars between 1 and 5),
  comment        text check (char_length(comment) <= 500),
  created_at     timestamptz not null default now()
);
create index reviews_barbershop_idx on public.reviews (barbershop_id);

create table public.favorites (
  customer_id    uuid not null references public.profiles (id) on delete cascade,
  barbershop_id  uuid not null references public.barbershops (id) on delete cascade,
  primary key (customer_id, barbershop_id)
);


-- -----------------------------------------------------------------------------
-- 2. FUNGSI BANTUAN DAN TRIGGER
-- -----------------------------------------------------------------------------

-- Saat akun baru dibuat di Supabase Auth, buat baris profiles otomatis.
-- Data diambil dari "metadata" yang dikirim saat daftar (name, phone, role).
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, role, name, phone)
  values (
    new.id,
    case when new.raw_user_meta_data ->> 'role' = 'owner' then 'owner' else 'customer' end,
    left(coalesce(new.raw_user_meta_data ->> 'name', ''), 60),
    left(new.raw_user_meta_data ->> 'phone', 20)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Apakah pengguna yang sedang masuk adalah pemilik barbershop ini?
-- "security definer" supaya bisa dipakai di dalam aturan RLS tanpa berputar-putar.
create function public.is_shop_owner(shop_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.barbershops
    where id = shop_id and owner_id = (select auth.uid())
  );
$$;

-- Hitung ulang rating barbershop setiap ada ulasan baru/berubah/terhapus.
create function public.refresh_barbershop_rating()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  shop uuid := coalesce(new.barbershop_id, old.barbershop_id);
begin
  update public.barbershops
  set rating_avg = coalesce(
    (select round(avg(stars)::numeric, 1) from public.reviews where barbershop_id = shop),
    0
  )
  where id = shop;
  return null;
end;
$$;

create trigger reviews_refresh_rating
  after insert or update or delete on public.reviews
  for each row execute function public.refresh_barbershop_rating();


-- -----------------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY
-- RLS = aturan di database tentang siapa boleh membaca/mengubah baris mana.
-- Peran Supabase: "anon" = tamu (belum masuk), "authenticated" = sudah masuk.
-- -----------------------------------------------------------------------------

alter table public.profiles      enable row level security;
alter table public.barbershops   enable row level security;
alter table public.services      enable row level security;
alter table public.barbers       enable row level security;
alter table public.queue_tickets enable row level security;
alter table public.reviews       enable row level security;
alter table public.favorites     enable row level security;

-- profiles: hanya pemilik akun yang boleh melihat dan mengubah profilnya.
-- Peran (role) tidak bisa diubah sendiri: hanya kolom name dan phone yang boleh diubah.
create policy "Lihat profil sendiri" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

create policy "Ubah profil sendiri" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (name, phone) on public.profiles to authenticated;

-- barbershops: semua orang boleh melihat; hanya pemiliknya yang boleh mengubah.
create policy "Semua orang lihat barbershop" on public.barbershops
  for select to anon, authenticated
  using (true);

create policy "Mitra daftarkan barbershop sendiri" on public.barbershops
  for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and exists (
      select 1 from public.profiles
      where id = (select auth.uid()) and role = 'owner'
    )
  );

create policy "Pemilik ubah barbershop sendiri" on public.barbershops
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

-- Kolom owner_id, initial, rating_avg tidak bisa diubah lewat aplikasi.
revoke insert, update, delete on public.barbershops from anon, authenticated;
grant insert (owner_id, name, initial, address, lat, lng, whatsapp, open_time, close_time,
              is_open, accept_online, max_online_queue, skip_after_min,
              close_queue_before_min, plan, photo_url)
  on public.barbershops to authenticated;
grant update (name, address, lat, lng, whatsapp, open_time, close_time, is_open,
              accept_online, max_online_queue, skip_after_min, close_queue_before_min,
              plan, photo_url)
  on public.barbershops to authenticated;

-- services: semua orang lihat layanan yang tampil; pemilik lihat & kelola semuanya.
create policy "Lihat layanan" on public.services
  for select to anon, authenticated
  using (is_visible or (select public.is_shop_owner(barbershop_id)));

create policy "Pemilik tambah layanan" on public.services
  for insert to authenticated
  with check ((select public.is_shop_owner(barbershop_id)));

create policy "Pemilik ubah layanan" on public.services
  for update to authenticated
  using ((select public.is_shop_owner(barbershop_id)))
  with check ((select public.is_shop_owner(barbershop_id)));

create policy "Pemilik hapus layanan" on public.services
  for delete to authenticated
  using ((select public.is_shop_owner(barbershop_id)));

revoke insert, update, delete on public.services from anon;

-- barbers: semua orang lihat; pemilik kelola.
create policy "Lihat kapster" on public.barbers
  for select to anon, authenticated
  using (true);

create policy "Pemilik tambah kapster" on public.barbers
  for insert to authenticated
  with check ((select public.is_shop_owner(barbershop_id)));

create policy "Pemilik ubah kapster" on public.barbers
  for update to authenticated
  using ((select public.is_shop_owner(barbershop_id)))
  with check ((select public.is_shop_owner(barbershop_id)));

create policy "Pemilik hapus kapster" on public.barbers
  for delete to authenticated
  using ((select public.is_shop_owner(barbershop_id)));

revoke insert, update, delete on public.barbers from anon;

-- queue_tickets: pelanggan hanya lihat tiketnya sendiri; pemilik lihat & kelola
-- semua tiket di barbershop-nya. Tamu tidak bisa melihat tiket sama sekali
-- (jumlah antrean untuk publik lewat fungsi queue_summary di bawah).
-- Membuat tiket (ambil antrean / walk-in) lewat fungsi khusus (migrasi antrean),
-- supaya nomor tiket dan aturan bisnis selalu dihitung di database.
create policy "Pelanggan lihat tiket sendiri" on public.queue_tickets
  for select to authenticated
  using (customer_id = (select auth.uid()));

create policy "Pemilik lihat tiket barbershop-nya" on public.queue_tickets
  for select to authenticated
  using ((select public.is_shop_owner(barbershop_id)));

create policy "Pelanggan batalkan tiket sendiri" on public.queue_tickets
  for update to authenticated
  using (customer_id = (select auth.uid()) and status in ('waiting', 'called'))
  with check (customer_id = (select auth.uid()) and status = 'cancelled');

create policy "Pemilik ubah tiket barbershop-nya" on public.queue_tickets
  for update to authenticated
  using ((select public.is_shop_owner(barbershop_id)))
  with check ((select public.is_shop_owner(barbershop_id)));

revoke insert, update, delete on public.queue_tickets from anon, authenticated;
grant update (status, called_at, finished_at, barber_id) on public.queue_tickets to authenticated;

-- reviews: hanya milik sendiri. Ulasan hanya untuk tiket sendiri yang sudah dipanggil/dilayani/selesai.
create policy "Lihat ulasan sendiri" on public.reviews
  for select to authenticated
  using (customer_id = (select auth.uid()));

create policy "Tulis ulasan untuk tiket sendiri" on public.reviews
  for insert to authenticated
  with check (
    customer_id = (select auth.uid())
    and exists (
      select 1 from public.queue_tickets t
      where t.id = ticket_id
        and t.customer_id = (select auth.uid())
        and t.barbershop_id = reviews.barbershop_id
        and t.status in ('called', 'serving', 'done')
    )
  );

create policy "Ubah ulasan sendiri" on public.reviews
  for update to authenticated
  using (customer_id = (select auth.uid()))
  with check (customer_id = (select auth.uid()));

revoke insert, update, delete on public.reviews from anon;
revoke update on public.reviews from authenticated;
grant update (stars, comment) on public.reviews to authenticated;

-- favorites: hanya milik sendiri.
create policy "Lihat favorit sendiri" on public.favorites
  for select to authenticated
  using (customer_id = (select auth.uid()));

create policy "Tambah favorit sendiri" on public.favorites
  for insert to authenticated
  with check (customer_id = (select auth.uid()));

create policy "Hapus favorit sendiri" on public.favorites
  for delete to authenticated
  using (customer_id = (select auth.uid()));

revoke insert, update, delete on public.favorites from anon;
revoke update on public.favorites from authenticated;


-- -----------------------------------------------------------------------------
-- 4. RINGKASAN ANTREAN PUBLIK
-- Boleh dipanggil tamu. Hanya angka dan nomor tiket, tanpa nama pelanggan.
-- Estimasi = total durasi tiket menunggu + sisa durasi tiket yang sedang dilayani.
-- -----------------------------------------------------------------------------

create function public.queue_summary(shop_ids uuid[] default null)
returns table (
  barbershop_id      uuid,
  waiting_count      integer,
  serving_ticket_no  text,
  est_wait_min       integer
)
language sql
stable
security definer
set search_path = ''
as $$
  with today as (
    select t.barbershop_id, t.ticket_no, t.status, t.called_at, s.duration_min
    from public.queue_tickets t
    join public.services s on s.id = t.service_id
    where t.queue_date = (now() at time zone 'Asia/Jakarta')::date
      and t.status in ('waiting', 'called', 'serving')
      and (shop_ids is null or t.barbershop_id = any (shop_ids))
  )
  select
    b.id as barbershop_id,
    count(*) filter (where today.status = 'waiting')::integer as waiting_count,
    (array_agg(today.ticket_no order by today.called_at desc)
       filter (where today.status in ('called', 'serving')))[1] as serving_ticket_no,
    coalesce(
      sum(
        case
          when today.status = 'waiting' then today.duration_min
          else greatest(
            today.duration_min
              - floor(extract(epoch from (now() - coalesce(today.called_at, now()))) / 60)::integer,
            0
          )
        end
      ),
      0
    )::integer as est_wait_min
  from public.barbershops b
  left join today on today.barbershop_id = b.id
  where shop_ids is null or b.id = any (shop_ids)
  group by b.id;
$$;

grant execute on function public.queue_summary(uuid[]) to anon, authenticated;

-- Fungsi bantuan internal tidak perlu dipanggil langsung dari aplikasi.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.refresh_barbershop_rating() from public, anon, authenticated;


-- -----------------------------------------------------------------------------
-- 5. REALTIME
-- Perubahan di tabel ini dikirim langsung ke aplikasi (tetap mengikuti RLS).
-- -----------------------------------------------------------------------------

alter publication supabase_realtime add table public.queue_tickets, public.barbershops;
