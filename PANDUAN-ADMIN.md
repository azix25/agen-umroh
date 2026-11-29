# Panduan Admin DARUL HAROMAIN & HARAMAINKU

Website utama: https://darulharomain.id  
Halaman utama admin: https://darulharomain.id/admin.html

## 1. Halaman admin
- `admin.html` adalah halaman pemilih panel Darul Haromain atau Haramainku.
- `admin-darul.html` mengelola logo, gambar jadwal, dan foto paket Darul Haromain.
- `admin-darul-perjalanan.html` mengelola paket, harga QUAD/TRIPLE/DOUBLE, jadwal, fasilitas, tambah/reset/hapus paket Darul Haromain.
- `admin-rohman.html` mengelola logo, gambar jadwal, dan foto paket Haramainku.
- `admin-haramainku-perjalanan.html` mengelola paket, harga QUAD/TRIPLE/DOUBLE, jadwal, fasilitas, tambah/reset/hapus paket Haramainku.
- `admin-perjalanan.html` tetap menjadi pengalihan untuk tautan lama menuju `admin-darul-perjalanan.html`.

## 2. Pemisahan data katalog
Data paket dan gambar kedua katalog disimpan terpisah:
- Darul Haromain: tabel `public.package_details`, bucket Storage `darul-haramain-images`.
- Haramainku: tabel `public.rohman_package_details`, bucket Storage `rohman-umroh-images`.
- Nama aset gambar: `logo-main`, `schedule-main`, dan `package-<nomor>` di bucket masing-masing.
- Kode bersama `js/admin.js` dan `js/script.js` memilih tabel serta bucket berdasarkan atribut `data-catalog`. Jangan menghapus atau mengganti atribut ini tanpa menyesuaikan seluruh halaman terkait.

## 3. Akun administrator dan batas izin
1. Buat akun melalui Supabase Dashboard → Authentication → Users.
2. Login dilakukan melalui Edge Function `admin-login`; izin admin diperiksa melalui RPC `is_darul_haramain_admin`.
3. **Catatan audit:** saat panduan ini diperbarui, kedua katalog masih menggunakan satu daftar UID admin yang sama, yaitu `private.darul_haramain_admins`. Data paket dan bucket sudah terpisah, tetapi hak akses admin Darul dan Haramainku belum dipisahkan per akun. Untuk membuat dua admin dengan izin yang benar-benar terpisah, diperlukan tabel/RPC dan kebijakan RLS/Storage khusus Haramainku serta pendaftaran UID admin Haramainku.
4. Jangan aktifkan pendaftaran publik untuk pengunjung. Jangan pernah memasukkan `service_role` atau secret key ke HTML, JavaScript, atau repository. Kunci publishable boleh digunakan pada frontend.
5. Akses tulis/hapus harus tetap dibatasi oleh RLS dan pemeriksaan admin di sisi server/database.

## 4. Pengelolaan gambar dan paket
- Foto diterima dalam format JPG, PNG, atau WEBP maksimal 10 MB.
- Paket dapat ditambah hingga batas 30 nomor paket.
- Reset data paket hanya mengosongkan tulisan dan harga; foto paket tetap tersimpan.
- Hapus paket menghapus baris pada tabel katalog terkait dan mencoba menghapus foto dengan nomor paket yang sama dari bucket katalog tersebut.

## 5. Pemesanan dan PDF
Pengunjung memilih paket, mengisi jumlah Pax dan data pemesan, lalu membuat PDF ukuran A4. Website mengunduh PDF dan membuka WhatsApp dengan ringkasan pemesanan. Pengguna tetap perlu melampirkan PDF secara manual di WhatsApp karena tautan WhatsApp dari website tidak dapat menyertakan lampiran file secara otomatis.
