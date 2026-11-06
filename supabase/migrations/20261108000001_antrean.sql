-- =============================================================================
-- BarberAntri: antrean
-- Jalankan sekali di Supabase: Dashboard -> SQL Editor -> tempel isi file -> Run.
--
-- Isi:
--   1. Kolom tambahan: preferensi notifikasi (profil) & posisi awal tiket
--   2. Fungsi antrean (dipanggil aplikasi lewat supabase.rpc):
--        take_ticket       pelanggan ambil antrean (nomor dihitung di sini)
--        add_walkin        mitra menambah pelanggan walk-in
--        call_next         mitra: selesaikan yang dilayani + panggil berikutnya
--        finish_my_ticket  pelanggan: "Sudah selesai dilayani"
--        my_active_ticket  pelanggan: tiket aktif + orang di depan + estimasi
--        my_history        pelanggan: riwayat kunjungan
--   3. Siaran real-time "antrean berubah" (tanpa data pribadi) untuk peta,
--      detail barbershop, tiket pelanggan, dan dashboard mitra.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. KOLOM TAMBAHAN
-- -----------------------------------------------------------------------------

alter table public.profiles
  add column notify_near   boolean not null default true,   -- tinggal 2 antrean
  add column notify_called boolean not null default true,   -- saat dipanggil
  add column notify_promo  boolean not null default false;  -- promo favorit
grant update (notify_near, notify_called, notify_promo) on public.profiles to authenticated;

-- Jumlah orang di depan saat tiket diambil (untuk progress bar).
alter table public.queue_tickets
  add column ahead_at_take integer not null default 0;


-- -----------------------------------------------------------------------------
-- 2. FUNGSI BANTUAN
-- -----------------------------------------------------------------------------

create function public.today_wib()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'Asia/Jakarta')::date;
$$;

-- Nomor tiket berikutnya hari ini, mis. A-016. Dipanggil dari fungsi yang
-- sudah mengunci baris barbershop, jadi tidak ada nomor dobel.
create function public.next_ticket_no(p_shop uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_initial text;
  v_count   integer;
begin
  select initial into v_initial from public.barbershops where id = p_shop;
  select count(*) into v_count
  from public.queue_tickets
  where barbershop_id = p_shop and queue_date = public.today_wib();
  return v_initial || '-' || lpad((v_count + 1)::text, 3, '0');
end;
$$;

-- Tiket aktif dari hari sebelumnya dianggap hangus (dilewati), supaya
-- pelanggan tidak tersangkut dengan tiket kemarin.
create function public.expire_old_tickets(p_customer uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.queue_tickets
  set status = 'skipped', finished_at = now()
  where customer_id = p_customer
    and status in ('waiting', 'called', 'serving')
    and queue_date < public.today_wib();
$$;


-- -----------------------------------------------------------------------------
-- 3. PELANGGAN: AMBIL ANTREAN
-- Error yang mungkin (dibaca aplikasi lalu diterjemahkan):
--   not_logged_in, not_customer, shop_not_found, shop_closed, online_paused,
--   queue_closing, queue_full, invalid_service, invalid_barber,
--   active_ticket_exists (kirim p_replace = true untuk mengganti tiket lama)
-- -----------------------------------------------------------------------------

create function public.take_ticket(
  p_shop    uuid,
  p_service uuid,
  p_barber  uuid default null,
  p_note    text default null,
  p_replace boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid      uuid := auth.uid();
  v_profile  public.profiles;
  v_shop     public.barbershops;
  v_now      time := (now() at time zone 'Asia/Jakarta')::time;
  v_active   uuid;
  v_online   integer;
  v_ahead    integer;
  v_no       text;
  v_id       uuid;
begin
  if v_uid is null then raise exception 'not_logged_in'; end if;
  select * into v_profile from public.profiles where id = v_uid;
  if v_profile.role is distinct from 'customer' then raise exception 'not_customer'; end if;

  -- Kunci barbershop ini sampai transaksi selesai (antre satu per satu).
  select * into v_shop from public.barbershops where id = p_shop for update;
  if not found then raise exception 'shop_not_found'; end if;
  if not v_shop.is_open then raise exception 'shop_closed'; end if;
  if not v_shop.accept_online then raise exception 'online_paused'; end if;
  if v_shop.close_time > v_shop.open_time
     and v_now > v_shop.close_time - make_interval(mins => v_shop.close_queue_before_min) then
    raise exception 'queue_closing';
  end if;

  select count(*) into v_online
  from public.queue_tickets
  where barbershop_id = p_shop and queue_date = public.today_wib()
    and source = 'app' and status <> 'cancelled';
  if v_online >= v_shop.max_online_queue then raise exception 'queue_full'; end if;

  if not exists (
    select 1 from public.services where id = p_service and barbershop_id = p_shop and is_visible
  ) then
    raise exception 'invalid_service';
  end if;
  if p_barber is not null and not exists (
    select 1 from public.barbers where id = p_barber and barbershop_id = p_shop and is_on_duty
  ) then
    raise exception 'invalid_barber';
  end if;

  perform public.expire_old_tickets(v_uid);
  select id into v_active
  from public.queue_tickets
  where customer_id = v_uid and status in ('waiting', 'called', 'serving')
  limit 1;
  if v_active is not null then
    if not p_replace then raise exception 'active_ticket_exists'; end if;
    update public.queue_tickets set status = 'cancelled', finished_at = now() where id = v_active;
  end if;

  select count(*) into v_ahead
  from public.queue_tickets
  where barbershop_id = p_shop and queue_date = public.today_wib() and status = 'waiting'
    and (p_barber is null or barber_id = p_barber);

  v_no := public.next_ticket_no(p_shop);
  insert into public.queue_tickets
    (barbershop_id, customer_id, customer_name, ticket_no, service_id, barber_id, source, note, ahead_at_take)
  values (
    p_shop, v_uid, coalesce(nullif(v_profile.name, ''), 'Pelanggan'), v_no, p_service, p_barber,
    'app', nullif(left(btrim(coalesce(p_note, '')), 200), ''), v_ahead
  )
  returning id into v_id;

  return jsonb_build_object('id', v_id, 'ticketNo', v_no);
end;
$$;


-- -----------------------------------------------------------------------------
-- 4. PELANGGAN: TIKET AKTIF, SELESAI, RIWAYAT
-- -----------------------------------------------------------------------------

-- Tiket aktif hari ini + posisi. Kalau memilih kapster tertentu, yang dihitung
-- hanya antrean kapster itu.
create function public.my_active_ticket()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid       uuid := auth.uid();
  v_t         record;
  v_ahead     integer;
  v_wait      integer;
  v_serving   text;
  v_remaining integer;
begin
  if v_uid is null then return null; end if;
  perform public.expire_old_tickets(v_uid);

  select t.id, t.ticket_no, t.status, t.barbershop_id, t.barber_id, t.note, t.created_at,
         t.called_at, t.ahead_at_take, s.name as shop_name, s.address, s.lat, s.lng,
         sv.name as service_name, sv.price, sv.duration_min, b.name as barber_name
  into v_t
  from public.queue_tickets t
  join public.barbershops s on s.id = t.barbershop_id
  join public.services sv on sv.id = t.service_id
  left join public.barbers b on b.id = t.barber_id
  where t.customer_id = v_uid and t.status in ('waiting', 'called', 'serving')
  order by t.created_at desc
  limit 1;
  if not found then return null; end if;

  select count(*), coalesce(sum(sv.duration_min), 0) into v_ahead, v_wait
  from public.queue_tickets q
  join public.services sv on sv.id = q.service_id
  where q.barbershop_id = v_t.barbershop_id and q.queue_date = public.today_wib()
    and q.status = 'waiting' and q.created_at < v_t.created_at
    and (v_t.barber_id is null or q.barber_id = v_t.barber_id);

  select q.ticket_no,
         greatest(sv.duration_min - floor(extract(epoch from (now() - q.called_at)) / 60)::integer, 0)
  into v_serving, v_remaining
  from public.queue_tickets q
  join public.services sv on sv.id = q.service_id
  where q.barbershop_id = v_t.barbershop_id and q.queue_date = public.today_wib()
    and q.status in ('called', 'serving') and q.id <> v_t.id
  order by q.called_at desc nulls last
  limit 1;

  return jsonb_build_object(
    'id', v_t.id,
    'ticketNo', v_t.ticket_no,
    'status', v_t.status,
    'shopId', v_t.barbershop_id,
    'shopName', v_t.shop_name,
    'address', v_t.address,
    'lat', v_t.lat,
    'lng', v_t.lng,
    'serviceName', v_t.service_name,
    'price', v_t.price,
    'durationMin', v_t.duration_min,
    'barberName', v_t.barber_name,
    'note', v_t.note,
    'createdAt', v_t.created_at,
    'calledAt', v_t.called_at,
    'aheadAtTake', v_t.ahead_at_take,
    'peopleAhead', case when v_t.status = 'waiting' then v_ahead else 0 end,
    'estWaitMin', case when v_t.status = 'waiting' then v_wait + coalesce(v_remaining, 0) else 0 end,
    'servingTicketNo', v_serving
  );
end;
$$;

-- "Sudah selesai dilayani": hanya untuk tiket sendiri yang sudah dipanggil.
create function public.finish_my_ticket(p_ticket uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.queue_tickets
  set status = 'done', finished_at = coalesce(finished_at, now())
  where id = p_ticket and customer_id = auth.uid() and status in ('called', 'serving');
  return found;
end;
$$;

-- Riwayat kunjungan (tiket selesai), termasuk layanan yang kini disembunyikan.
create function public.my_history()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(row_to_json(h) order by h."finishedAt" desc), '[]'::jsonb)
  from (
    select t.id as "ticketId", t.ticket_no as "ticketNo", t.barbershop_id as "shopId",
           s.name as "shopName", sv.name as "serviceName", sv.price,
           coalesce(t.finished_at, t.created_at) as "finishedAt",
           r.stars, r.comment
    from public.queue_tickets t
    join public.barbershops s on s.id = t.barbershop_id
    join public.services sv on sv.id = t.service_id
    left join public.reviews r on r.ticket_id = t.id
    where t.customer_id = auth.uid() and t.status = 'done'
    order by coalesce(t.finished_at, t.created_at) desc
    limit 50
  ) h;
$$;


-- -----------------------------------------------------------------------------
-- 5. MITRA: WALK-IN DAN PANGGIL BERIKUTNYA
-- -----------------------------------------------------------------------------

create function public.add_walkin(p_service uuid, p_name text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_shop public.barbershops;
  v_no   text;
  v_id   uuid;
begin
  select * into v_shop from public.barbershops where owner_id = auth.uid() for update;
  if not found then raise exception 'not_owner'; end if;
  if not exists (select 1 from public.services where id = p_service and barbershop_id = v_shop.id) then
    raise exception 'invalid_service';
  end if;

  v_no := public.next_ticket_no(v_shop.id);
  insert into public.queue_tickets (barbershop_id, customer_name, ticket_no, service_id, source)
  values (v_shop.id, coalesce(nullif(left(btrim(coalesce(p_name, '')), 60), ''), 'Walk-in'), v_no, p_service, 'walkin')
  returning id into v_id;

  return jsonb_build_object('id', v_id, 'ticketNo', v_no);
end;
$$;

-- Selesaikan tiket yang sedang dilayani, lalu panggil tiket menunggu paling awal.
create function public.call_next()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_shop public.barbershops;
  v_next record;
begin
  select * into v_shop from public.barbershops where owner_id = auth.uid() for update;
  if not found then raise exception 'not_owner'; end if;

  update public.queue_tickets
  set status = 'done', finished_at = now()
  where barbershop_id = v_shop.id and queue_date = public.today_wib()
    and status in ('called', 'serving');

  select id, ticket_no into v_next
  from public.queue_tickets
  where barbershop_id = v_shop.id and queue_date = public.today_wib() and status = 'waiting'
  order by created_at
  limit 1;
  if not found then return jsonb_build_object('called', null); end if;

  update public.queue_tickets set status = 'called', called_at = now() where id = v_next.id;
  return jsonb_build_object('called', v_next.ticket_no);
end;
$$;


-- -----------------------------------------------------------------------------
-- 6. HAK AKSES FUNGSI
-- -----------------------------------------------------------------------------

revoke execute on function public.next_ticket_no(uuid) from public, anon, authenticated;
revoke execute on function public.expire_old_tickets(uuid) from public, anon, authenticated;
revoke execute on function public.take_ticket(uuid, uuid, uuid, text, boolean) from public, anon;
revoke execute on function public.my_active_ticket() from public, anon;
revoke execute on function public.finish_my_ticket(uuid) from public, anon;
revoke execute on function public.my_history() from public, anon;
revoke execute on function public.add_walkin(uuid, text) from public, anon;
revoke execute on function public.call_next() from public, anon;
grant execute on function public.take_ticket(uuid, uuid, uuid, text, boolean) to authenticated;
grant execute on function public.my_active_ticket() to authenticated;
grant execute on function public.finish_my_ticket(uuid) to authenticated;
grant execute on function public.my_history() to authenticated;
grant execute on function public.add_walkin(uuid, text) to authenticated;
grant execute on function public.call_next() to authenticated;


-- -----------------------------------------------------------------------------
-- 7. SIARAN REAL-TIME "ANTREAN BERUBAH"
-- Setiap tiket berubah (atau toko buka/tutup/jeda), Supabase Realtime
-- menyiarkan pesan kecil berisi id barbershop saja (tanpa nama/data pribadi)
-- ke channel publik "antrean". Aplikasi lalu mengambil ulang datanya.
-- Kalau siaran gagal, perubahan tiket tetap tersimpan (aplikasi juga
-- memperbarui data berkala sebagai cadangan).
-- -----------------------------------------------------------------------------

create function public.broadcast_queue_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_shop uuid;
begin
  if tg_table_name = 'barbershops' then
    v_shop := new.id;
  else
    v_shop := coalesce(new.barbershop_id, old.barbershop_id);
  end if;

  begin
    perform realtime.send(jsonb_build_object('shopId', v_shop), 'antrean_berubah', 'antrean', false);
  exception when others then
    null; -- siaran gagal tidak boleh membatalkan perubahan tiket
  end;
  return null;
end;
$$;

revoke execute on function public.broadcast_queue_change() from public, anon, authenticated;

create trigger queue_tickets_broadcast
  after insert or update or delete on public.queue_tickets
  for each row execute function public.broadcast_queue_change();

create trigger barbershops_status_broadcast
  after update of is_open, accept_online on public.barbershops
  for each row execute function public.broadcast_queue_change();
