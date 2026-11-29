# Panduan Admin DARUL HAROMAIN

Website utama: https://darulharomain.id  
Halaman utama admin: https://darulharomain.id/admin.html  
Admin Darul (gambar & logo): https://darulharomain.id/admin-darul.html  
Admin Darul (kelola perjalanan): https://darulharomain.id/admin-darul-perjalanan.html  
Admin Rohman: https://darulharomain.id/admin-rohman.html

## 1. Akun administrator
1. Buat akun admin melalui Supabase Dashboard → Authentication → Users.
2. Salin User UID akun tersebut.
3. Daftarkan UID pada tabel privat `private.darul_haramain_admins` melalui SQL Editor:

```sql
insert into private.darul_haramain_admins (user_id)
values ('GANTI_DENGAN_USER_UID_ADMIN')
on conflict (user_id) do nothing;
```

Jangan aktifkan pendaftaran publik untuk pengunjung. Gunakan password kuat dan jangan membagikan akun administrator.

## 2. Login dan pengelolaan konten
- Masuk melalui salah satu halaman admin dengan akun yang telah diberi izin.
- `admin.html` adalah halaman utama untuk memilih panel Darul Haromain atau Rohman Umroh.
- `admin-darul.html` mengelola logo utama, gambar jadwal, dan foto paket Darul Haromain.
- `admin-darul-perjalanan.html` mengelola paket, harga QUAD/TRIPLE/DOUBLE, jadwal, fasilitas, tambah paket, reset tulisan/harga, dan hapus paket Darul Haromain.
- `admin-rohman.html` mengelola gambar, logo, dan paket khusus Rohman Umroh.
- `admin-perjalanan.html` tetap tersedia sebagai pengalihan untuk tautan lama menuju `admin-darul-perjalanan.html`.
- Reset data paket hanya mengosongkan tulisan dan harga; foto paket tetap tersimpan.
- Hapus paket menghapus baris paket dari tabel `package_details` dan mencoba menghapus foto terkait dari Storage.
- Foto diterima dalam format JPG, PNG, atau WEBP dengan ukuran maksimal 10 MB.
- Paket dapat ditambah hingga batas 30 nomor paket.

## 3. Penyimpanan gambar
Gambar disimpan di Supabase Storage pada bucket `darul-haramain-images`:
- `logo-main` untuk logo website.
- `schedule-main` untuk gambar jadwal.
- `package-<nomor>` untuk foto masing-masing paket.

Setelah unggah atau perubahan data berhasil, halaman utama membaca data dan gambar dari Supabase. Jika perubahan belum terlihat, muat ulang halaman.

## 4. Pemesanan dan PDF
Pengunjung memilih paket, mengisi jumlah Pax dan data pemesan, lalu membuat PDF ukuran A4. Website mengunduh PDF dan membuka WhatsApp dengan ringkasan pemesanan. Pengguna tetap perlu melampirkan PDF secara manual di WhatsApp karena tautan WhatsApp dari website tidak dapat menyertakan lampiran file secara otomatis.

## 5. Catatan keamanan
- Halaman admin tidak menyediakan pendaftaran akun publik.
- Login dilakukan melalui endpoint Edge Function `admin-login`, lalu hak admin diperiksa dengan RPC `is_darul_haramain_admin`.
- Kunci publishable di frontend memang dirancang untuk digunakan pada aplikasi publik.
- Jangan pernah memasukkan `service_role` atau secret key ke HTML, JavaScript, atau repository.
- Akses tulis dan hapus data/gambar harus tetap dibatasi oleh kebijakan RLS dan pemeriksaan admin di sisi server/database.
