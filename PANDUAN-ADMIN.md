# Panduan Admin ABDULROHMANDARULHARAMAIN

Halaman admin: https://azix25.github.io/agen-umroh/admin.html

## 1. Buat akun admin
1. Buka Supabase Dashboard untuk project `nqwqlhcwiwprsbcdadhy`.
2. Masuk ke **Authentication → Users → Add user**.
3. Buat satu akun admin dengan email dan password yang kuat. Jangan aktifkan pendaftaran publik untuk pengunjung.
4. Salin **User UID** akun yang baru dibuat.

## 2. Berikan izin admin
Buka **SQL Editor** di project Supabase, lalu jalankan SQL berikut dengan mengganti UID contoh:

```sql
insert into private.darul_haramain_admins (user_id)
values ('GANTI_DENGAN_USER_UID_ADMIN')
on conflict (user_id) do nothing;
```

Hanya UID yang tercatat pada tabel privat ini yang memperoleh izin mengelola gambar. Jangan pernah menaruh service_role/secret key di HTML atau JavaScript.

## 3. Masuk dan unggah gambar
1. Buka halaman admin di atas.
2. Masuk dengan email dan password admin.
3. Pilih gambar jadwal atau salah satu dari tujuh foto paket.
4. Klik **Simpan Gambar**. Gambar akan disimpan permanen di Supabase Storage.
5. Buka halaman utama untuk melihat hasilnya.

Format yang diterima: JPG, PNG, WEBP. Maksimal 10 MB per gambar.

## Keamanan yang diterapkan
- Tidak ada formulir pendaftaran pada halaman admin.
- Login memakai Supabase Auth.
- Izin admin diperiksa lewat fungsi database `is_darul_haramain_admin()`.
- Bucket `abdulrohmandarulharamain-images` hanya dapat dibaca publik.
- INSERT, UPDATE, dan DELETE pada bucket dibatasi dengan RLS untuk admin.
- Kunci publishable di frontend memang dirancang untuk publik; service_role/secret key tidak digunakan di website.
