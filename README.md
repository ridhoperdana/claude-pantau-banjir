# Pantau Banjir

[![listed on skills.pub](https://skills.pub/api/claim/badge?repo=ridhoperdana%2Fclaude-pantau-banjir)](https://skills.pub/repo/ridhoperdana/claude-pantau-banjir)

Alat pemantauan dan peringatan dini banjir untuk Jabodetabek. Fokusnya adalah sungai yang mengaliri sebuah lokasi, kondisi di hulunya, dan peringatan hujan BMKG, bukan laporan banjir yang sudah terjadi. Skill-nya bisa dipakai untuk lokasi mana pun. Widget-nya memantau **Kali Cipinang** dan **Kali Sunter** di Jakarta Timur.

## Tampilan widget

| Kecil | Sedang (panjang) |
|---|---|
| <img src="docs/widget-kecil.png" alt="Widget kecil: tinggi Kali Cipinang hilir, arah, status siaga, dan hujan di hulu" width="220"> | <img src="docs/widget-sedang.png" alt="Widget sedang: status siaga, garis Kali Cipinang (Ciracas, Kp. Rambutan, Tipala) dan Kali Sunter (Hulu, Cimel) dengan tinggi air dalam cm" width="460"> |

**Besar**

<img src="docs/widget-besar.png" alt="Widget besar: status siaga, alasan, peringatan hujan, garis Kali Cipinang 3 pos dan Kali Sunter 4 pos dengan nama pos, serta jam data" width="320">

*Contoh tampilan dengan data pukul 22.50 WIB, 16 Desember 2026.*

Repo ini berisi dua bagian:

| Folder | Isi |
|---|---|
| `skill/pantau-banjir-jakarta/` | Skill Claude untuk analisis lengkap sesuai permintaan (tinggi air, hujan, laporan warga) |
| `widget/` | Widget iPhone Claude yang bisa di-refresh untuk melihat status sungai dengan cepat |

## Sumber data

| Data | Sumber | Catatan |
|---|---|---|
| Tinggi muka air | Dinas SDA DKI Jakarta, `https://poskobanjir.dsdadki.web.id/datatmalaststatus.json` | `TINGGI_AIR` dalam **mm** (bagi 10 untuk cm). `STATUS_SIAGA` berisi "Normal" / "Siaga 3" / "Siaga 2" / "Siaga 1" |
| Peringatan hujan jangka pendek | BMKG nowcast, `https://www.bmkg.go.id/alerts/nowcast/id/rss.xml` | RSS. Dicari peringatan untuk DKI Jakarta dan kecamatan hulu di Jawa Barat |
| Laporan warga (skill saja) | Instagram, Threads | Perlu login. X menolak login dari browser cloud |

Urutan pos pantau yang dipakai widget, dari hulu ke hilir (skill punya tabel untuk semua sungai utama):
- **Kali Cipinang:** Waduk Kaja Ciracas → Waduk Kampung Rambutan → Rumah Pompa Tipala
- **Kali Sunter:** Jembatan Jalan Raya Tapos → P.S. Sunter Hulu → Taman Jati Cimel → P.A. Pulo Gadung
- **Ciliwung (pembanding hulu):** Bendung Katulampa → P.S. Depok

Status siaga: **Siaga 3** = Waspada, **Siaga 2** = Siaga, **Siaga 1** = Bahaya.

---

## 1. Skill `pantau-banjir-jakarta`

### Cara pakai
Skill ini menerima satu parameter: **lokasi** (kelurahan, kecamatan, jalan, koordinat, atau tangkapan layar peta). Kalau lokasi tidak disebut, Claude akan menanyakannya dulu.

Kalau skill ini sudah ditambahkan ke Claude, cukup ketik misalnya:
- `/pantau-banjir-jakarta Grogol, Jakarta Barat`
- "cek potensi banjir di Pondok Labu"
- "gimana kondisi sungai dan hujan di hulu untuk Cawang sekarang?"

Claude akan:
1. Menentukan sungai yang mengaliri lokasi itu dan pos pantaunya dari hulu ke hilir.
2. Membaca tinggi air live dari Dinas SDA dan membandingkan dengan pembacaan sebelumnya (naik, turun, stabil).
3. Mengecek nowcast BMKG dan peringatan hujan hari ini dan besok untuk daerah hulu sungai-sungai itu.
4. Kalau diminta, mengecek laporan warga di Instagram atau Threads (perlu login).
5. Memberi kesimpulan, tabel per sungai, pos yang perlu dipantau, dan sumbernya.

### Cara memasang
Di Claude: **Settings → Capabilities → Skills**, lalu unggah folder `skill/pantau-banjir-jakarta` (atau zip berisi `SKILL.md`).

---

## 2. Widget iPhone "Pantau Banjir"

### Yang ditampilkan
- **Status utama:** Stabil, Hulu naik, Hujan di hulu, Kiriman lewat, Mulai surut, atau Siaga 3/2/1 beserta nama posnya.
- **Garis sungai** dari hulu (kiri) ke hilir (kanan). Satu penanda per pos:
  - 💧 tetes biru = Normal
  - ⚠️ segitiga = siaga (kuning Siaga 3, jingga Siaga 2, merah Siaga 1)
  - ↑ / ↓ = naik atau turun minimal 1 cm dari pembacaan sebelumnya
- **Peringatan hujan BMKG** untuk daerah hulu.
- Jam data terakhir dari Dinas SDA.

Per ukuran:
- **Kecil:** tinggi Kali Cipinang hilir (Tipala), arah, status, hujan di hulu.
- **Sedang:** status + garis Kali Cipinang (Ciracas, Kp.Ramb, Tipala) dan Kali Sunter (Hulu, Cimel), dengan nama pos di bawah setiap angka.
- **Besar:** status, alasan, hujan, garis Cipinang (3 pos) dan Sunter (4 pos).
- **Ekstra besar:** ditambah Ciliwung hulu (Katulampa, Depok) dan cara membaca.
- **Lock Screen:** lingkaran (tinggi Tipala), persegi panjang (Kali Cipinang, tinggi hilir, status), baris atas (tinggi dan arah).

### Cara memasang
Butuh **iOS 26.4 atau lebih baru** dan **aplikasi Claude versi terbaru**.
1. Buka chat tempat widget dibuat di aplikasi Claude, ketuk kartu widget, lalu ketuk **Allow** untuk akses ke poskobanjir.dsdadki.web.id dan www.bmkg.go.id.
2. Di Home Screen: tekan lama → **Edit** → **Add Widget** → **Claude** → pilih **Widgets**, lalu tekan lama widgetnya → **Edit Widget** → pilih "Pantau Banjir".
3. Lock Screen: tekan lama → **Customize** → tambahkan **Widgets** dari Claude → ketuk untuk memilih widget ini.

### Pembaruan
Widget meminta data baru tiap 30 menit, juga saat Claude tertutup. iOS yang menentukan waktunya (sekitar 15–60 menit). Ketuk **↻** di kanan atas untuk data terbaru saat itu juga.

### Cara membuat atau mengubah widget
Widget dibuat dengan skill `iphone-widget-builder` milik Claude. File di folder `widget/`:
- `widget.js`: kode widget (JavaScript, berjalan di JavaScriptCore, digambar dengan SwiftUI WidgetKit).
- `widget.json`: nama, prompt, gaya tampilan, daftar host (`poskobanjir.dsdadki.web.id`, `www.bmkg.go.id`), dan jadwal pembaruan.

Untuk mengubahnya, minta Claude di aplikasi Claude, misalnya: "tambahkan pos Manggarai ke widget Pantau Banjir" atau "ganti warna widget banjir". Claude akan membaca versi terbaru widget, mengubahnya, mengujinya di semua ukuran, lalu menerbitkan versi baru. Kode di repo ini adalah salinan, dan widget di iPhone tidak membaca dari repo.

Hal yang perlu diingat kalau mengedit `widget.js`:
- Konversi mm → cm (`TINGGI_AIR / 10`).
- Status dibaca dari angka di "Siaga N".
- Pos dicocokkan lewat potongan nama di `NAMA_PINTU_AIR` (daftar `ST`).
- Ambang tren 1 cm.

## Batasan
- Data bergantung pada sensor Dinas SDA. Beberapa pos kadang terlambat atau dalam perbaikan (lihat jam data).
- Widget tidak bisa mengirim notifikasi atau alarm. Untuk peringatan otomatis, pakai scheduled task Claude.
- Ini alat bantu pemantauan, bukan pengganti informasi resmi BPBD DKI Jakarta. Dalam keadaan darurat, hubungi **112**.
