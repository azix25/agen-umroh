# Folder images

Folder ini menyimpan aset gambar statis pengganti (placeholder) yang digunakan ketika gambar belum tersedia:
- `jadwal-placeholder.svg`: pengganti gambar jadwal.
- `logo-placeholder.svg`: pengganti logo.
- `paket-placeholder.svg`: pengganti foto paket.

Gambar yang diunggah melalui halaman admin tidak disimpan di folder GitHub ini. Gambar disimpan di Supabase Storage pada bucket `darul-haramain-images`, lalu dibaca oleh website secara langsung.

Untuk mengganti gambar website, gunakan halaman admin:
- `admin.html` untuk logo, jadwal, dan foto paket.
- `admin-perjalanan.html` untuk data dan rincian paket perjalanan.

Jangan menghapus file placeholder kecuali seluruh referensi fallback pada website sudah diperbarui.
