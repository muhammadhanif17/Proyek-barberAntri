# BarberAntri

Aplikasi web antrean barbershop. Pelanggan bisa melihat barbershop di sekitarnya lewat peta beserta antreannya secara real-time, lalu mengambil nomor antrean dari rumah. Pemilik barbershop (mitra) mengelola antrean, layanan, kapster, dan tokonya dari satu dashboard.

**Coba aplikasinya: https://barberantrii.vercel.app**

Aplikasi berjalan di Vercel dan otomatis diperbarui setiap ada push ke branch `main`.

## Fitur

**Pelanggan (gratis)**
- Peta barbershop dengan pin berisi jumlah orang menunggu (Sepi / Sedang / Ramai / Tutup), titik lokasimu, pencarian, dan filter.
- Detail barbershop: layanan, kapster, antrean live, petunjuk arah, WhatsApp, dan simpan favorit.
- Ambil antrean (pilih layanan, kapster, catatan), lalu pantau tiket secara real-time sampai dipanggil.
- Riwayat kunjungan dengan rating, profil, pengaturan notifikasi, dan daftar favorit.
- Bisa melihat-lihat sebagai **tamu**; mengambil antrean wajib masuk.

**Mitra barbershop**
- Pendaftaran 3 langkah: akun, profil toko + pin lokasi, pilih paket.
- Antrean hari ini (real-time): panggil berikutnya, panggil ulang, lewati, tambah walk-in, jeda antrean online.
- Layanan & kapster, aturan antrean, dan pengaturan toko (buka/tutup, jam, alamat, lokasi, foto).

## Teknologi

- **Next.js 16** (App Router) + TypeScript + React 19
- **Tailwind CSS** + komponen **shadcn/ui**
- **Supabase**: Auth (login), Postgres (database dengan Row Level Security), Realtime, Storage (foto)
- **Leaflet** + peta **OpenStreetMap**
- **Vercel** untuk hosting

## Menjalankan di komputer sendiri

Butuh Node.js versi 20 atau lebih baru.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Isi `.env.local` dengan dua nilai dari dashboard Supabase (*Project Settings → API Keys*):

| Variabel | Isi |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL, mis. `https://abcdefghijkl.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key (`sb_publishable_...`) |

Lalu buka http://localhost:3000. Jangan pernah memakai *secret / service_role key* di aplikasi ini; data dijaga oleh aturan RLS di database.

## Menyiapkan database Supabase

Untuk project Supabase baru:

1. Buka **SQL Editor**, lalu jalankan file berikut **berurutan, masing-masing sekali**:
   1. `supabase/migrations/20261106000001_skema_awal.sql` — tabel, aturan akses (RLS), realtime
   2. `supabase/migrations/20261107000001_pendaftaran_mitra_dan_foto.sql` — pendaftaran mitra + penyimpanan foto
   3. `supabase/migrations/20261108000001_antrean.sql` — fungsi antrean + siaran real-time
   4. `supabase/seed.sql` — 4 barbershop contoh di Semarang (aman dijalankan ulang)
2. **Authentication → Sign In / Providers → Email**: matikan *Confirm email* selama masa uji coba.
3. **Authentication → URL Configuration**:
   - *Site URL*: alamat utama aplikasi (alamat Vercel).
   - *Redirect URLs*: `http://localhost:3000/**` dan `https://<alamat-vercel>/**`.
4. **Project Settings → Realtime**: pastikan *public access* untuk channel menyala.

Perubahan database berikutnya selalu dibuat sebagai **file migrasi baru** di `supabase/migrations/` (file lama tidak diubah), lalu dijalankan sekali di SQL Editor.

**Akun untuk mencoba**
- Pelanggan: daftar di halaman `/daftar`.
- Mitra: daftar di `/daftar-mitra`; barbershop-nya langsung dibuat. Supaya bisa diantre, tambahkan minimal satu layanan lalu klik **Buka toko** di Pengaturan.
- Untuk memakai toko contoh "Kapster Corner", jalankan `supabase/snippets/jadikan-pemilik-kapster-corner.sql` (tidak wajib).

## Deploy ke Vercel

1. Push kode ke GitHub (branch `main`).
2. Di vercel.com: *Add New → Project*, lalu import repo ini (framework Next.js terdeteksi otomatis).
3. Tambahkan *Environment Variables* `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, lalu klik *Deploy*.
4. Daftarkan alamat Vercel di Supabase → Authentication → URL Configuration (lihat bagian database).

`vercel.json` menaruh server di Tokyo (`hnd1`), satu wilayah dengan database Supabase, supaya halaman cepat. Setelah itu, setiap `git push` ke `main` otomatis memicu deploy ulang.

## Perintah

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Menjalankan aplikasi di http://localhost:3000 |
| `npm run build` | Mengecek build sebelum push/deploy |
| `npm run lint` | Mengecek aturan penulisan kode |

## Struktur folder

```
app/                      Halaman (folder dalam kurung tidak muncul di URL)
  (auth)/                 Masuk, daftar, daftar mitra, lupa & atur kata sandi
  (pelanggan)/            Peta, detail & ambil antrean, antrean saya, riwayat, profil
  (mitra)/mitra/          Antrean hari ini, layanan & kapster, paket, pengaturan
  auth/                   Tujuan tautan dari email (reset kata sandi, konfirmasi)
  globals.css             Warna, font, radius, dan breakpoint
components/
  ui/                     Komponen dasar (tombol, input, dialog, switch, toast)
  common/                 Komponen umum: kotak kosong, tampilan error, kartu bagian
  form/                   Kolom form, pesan form, pilihan berbentuk kartu
  layout/                 Rangka halaman: sidebar, rail tablet, tab bar HP, top bar
  auth/                   Form masuk, daftar, daftar mitra, kata sandi
  peta/  shop/            Halaman peta dan detail barbershop
  antrean/  profil/       Ambil antrean, tiket, rating, riwayat, profil
  mitra/                  Dashboard antrean, layanan & kapster, pengaturan toko
  map/                    Dasar peta Leaflet dan pemilih lokasi
lib/
  actions/                Aksi yang mengubah data (berjalan di server)
  data/                   Pengambilan data untuk halaman (di server)
  auth/                   Aturan halaman per peran & pengguna yang sedang masuk
  realtime/               Pembaruan antrean real-time
  supabase/               Koneksi ke Supabase
  queue.ts                Aturan & format antrean
  validation.ts           Validasi form
supabase/
  migrations/             Struktur database
  seed.sql                Data contoh
  snippets/               SQL bantu untuk pengujian
  templates/              Template email (dipakai setelah SMTP sendiri dipasang)
proxy.ts                  Menjaga sesi login & mengarahkan halaman sesuai peran
```

## Aturan antrean

- **Nomor tiket**: huruf awalan barbershop + nomor urut harian, mis. `K-016`. Mulai dari 001 lagi setiap hari (WIB).
- **Keramaian**: Sepi (0–2 menunggu), Sedang (3–5), Ramai (6+), Tutup (toko tutup).
- **Estimasi**: total durasi layanan orang di depan + sisa waktu yang sedang dilayani. Kalau memilih kapster tertentu, yang dihitung hanya antrean kapster itu.
- **Satu pelanggan, satu tiket aktif.** Mengambil antrean baru akan menawarkan untuk mengganti tiket lama.
- Antrean online ditolak kalau toko tutup, antrean online dijeda, kuota online hari itu penuh, atau sudah mendekati jam tutup.
- Tiket yang belum selesai sampai hari berganti otomatis dianggap dilewati.
- Pembayaran dilakukan di tempat.

## Hal yang perlu diketahui

- **Satu browser = satu akun.** Untuk mencoba akun pelanggan dan mitra bersamaan, pakai jendela InPrivate/Incognito atau browser lain.
- **Akun hanya bisa masuk lewat tab peran yang sesuai** (Pelanggan / Mitra Barbershop) di halaman Masuk.
- **Tautan reset kata sandi** harus dibuka di browser yang sama dengan saat memintanya, sampai SMTP sendiri dipasang.
- Notifikasi muncul di dalam aplikasi (saat halaman Antrean saya terbuka); belum ada push notification atau WhatsApp.

## Rencana berikutnya

- Halaman **Paket langganan** mitra (sekarang masih "segera hadir"); harga paket diisi di `lib/plans.ts`.
- Pasang **SMTP sendiri** di Supabase, pakai template email berbahasa Indonesia dari `supabase/templates/`, lalu nyalakan lagi *Confirm email*.
- Data demo yang lebih lengkap (antrean contoh, foto barbershop).
- Pertimbangkan login Google.
- Kalau trafik besar, pindah dari tile OpenStreetMap ke penyedia peta berbayar sesuai kebijakan pemakaian OSM.
- (Opsional) Lewati otomatis tiket yang tidak datang setelah dipanggil.
