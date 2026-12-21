# Website FUTSAL MPI — UINSSC

Website publik dan dashboard admin untuk Futsal Manajemen Pendidikan Islam, UIN Siber Syekh Nurjati Cirebon.

## Teknologi
- React + Vite
- Supabase Auth (email/password)
- Supabase Database + Row Level Security
- Supabase Storage untuk upload foto

## 1. Jalankan di komputer
Install Node.js versi LTS. Ekstrak ZIP ini, buka terminal di folder proyek, lalu jalankan:

```bash
npm install
cp .env.example .env.local
npm run dev
```

Buka URL lokal yang muncul di terminal.

## 2. Hubungkan Supabase
Di Supabase Dashboard:
1. Buka **Project Settings → API**.
2. Salin **Project URL** dan **anon/public key**.
3. Isi `.env.local`:

```env
VITE_SUPABASE_URL=https://PROJECT-ID.supabase.co
VITE_SUPABASE_ANON_KEY=ANON_PUBLIC_KEY_ANDA
```

Jangan pernah memasukkan `service_role` key ke website/frontend.

4. Buka **SQL Editor**, jalankan seluruh isi `supabase/schema.sql`.
5. Pastikan akun admin yang sudah dibuat memiliki baris pada tabel `profiles`:
   - `id` harus sama dengan UUID user di Authentication → Users.
   - `role` harus bernilai `admin`.
   - `name` boleh diisi `Admin Futsal MPI`.

   SQL pemeriksaan (ganti email dengan email admin):
```sql
select u.id, u.email, p.role, p.name
from auth.users u
left join public.profiles p on p.id = u.id
where u.email = 'EMAIL_ADMIN_ANDA';
```

Jika baris profil belum ada, tambahkan (sesuaikan email):
```sql
insert into public.profiles (id, role, name)
select id, 'admin', 'Admin Futsal MPI'
from auth.users
where email = 'EMAIL_ADMIN_ANDA'
on conflict (id) do update set role = 'admin', name = 'Admin Futsal MPI';
```
Jalankan hanya jika tabel `profiles` memang memiliki kolom `id`, `role`, dan `name`. Jika struktur tabel Anda berbeda, sesuaikan query dengan kolom yang tersedia.

## 3. Deploy ke Netlify
1. Upload folder proyek ke GitHub.
2. Di Netlify pilih **Add new site → Import an existing project**.
3. Build command: `npm run build`
4. Publish directory: `dist`
5. Di **Site configuration → Environment variables**, tambahkan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.
6. Deploy / trigger deploy ulang setelah mengisi environment variables.

## 4. Masukkan daftar pemain awal
Setelah `schema.sql` berhasil dijalankan, buka Supabase **SQL Editor** lalu jalankan isi `supabase/seed-players.sql`. Script ini menambahkan 11 nama pemain tanpa mengarang nomor punggung atau posisi.

## 5. Login admin
Buka website, klik tombol **Admin**, lalu masuk menggunakan email/password akun admin Supabase. Dashboard hanya bisa dipakai oleh user dengan `profiles.role = 'admin'`.

## 6. Mengelola konten
Dashboard mendukung:
- Pemain: nama, nomor, posisi, angkatan, foto, keterangan.
- Pertandingan: lawan, kompetisi, tanggal, lokasi, skor, status.
- Prestasi: judul, turnamen, tahun, keterangan, gambar.
- Berita: judul, slug, ringkasan, isi, gambar, status publikasi.
- Galeri: judul, gambar, keterangan.

Foto dapat diunggah melalui dashboard ke bucket `futsal-media`. Foto awal dan logo yang dikirim sudah disertakan di `public/images`.

## Catatan
- Website ini adalah proyek baru; tidak mengubah website lama.
- Isi daftar pemain belum dimasukkan karena data nama/foto pemain belum dikirim.
- Koneksi Supabase belum aktif sampai URL dan anon/public key dimasukkan ke `.env.local` dan Netlify.
- Poster Juara 3 Samudra Fest dan foto tim yang sudah dikirim dipasang sebagai konten awal.
