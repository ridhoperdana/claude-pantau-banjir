---
name: pantau-banjir-jakarta
description: Pantau dan prediksi potensi banjir untuk satu lokasi di Jabodetabek (lokasi diberikan pengguna): tinggi muka air sungai hulu–hilir, curah hujan dan peringatan BMKG, plus laporan warga. Gunakan saat diminta cek banjir, kondisi sungai, atau hujan di hulu.
---

# Pantau & Prediksi Banjir (Jabodetabek)

Tujuan: memberi **peringatan dini** untuk lokasi yang diminta, bukan laporan banjir yang sudah terjadi. Fokus utama adalah **sungai yang mengaliri lokasi itu, kondisi di hulunya, dan curah hujan (sekarang dan ke depan)**. Laporan warga di media sosial hanya pelengkap. Kalau sudah ada video banjir, artinya banjir sudah terjadi.

Jawab dalam bahasa pengguna (default Bahasa Indonesia), ringkas dan cocok dibaca di HP.

## Parameter: `lokasi`

Skill ini butuh satu parameter, yaitu **lokasi** yang dipantau. Bentuknya bisa:
- nama kelurahan, kecamatan, atau kota (contoh: "Grogol, Jakarta Barat", "Cawang", "Pondok Labu");
- nama jalan atau tempat;
- koordinat, atau tangkapan layar peta yang dikirim pengguna.

Cara mendapatkannya:
1. Pakai lokasi yang disebut pengguna di pesannya. Kalau skill dipanggil sebagai perintah, argumennya adalah lokasi, misalnya `/pantau-banjir-jakarta Grogol, Jakarta Barat`.
2. Kalau pengguna mengirim peta atau tangkapan layar, baca nama jalan, kelurahan, atau tempat di sekitarnya.
3. Kalau tidak ada lokasi, **tanyakan dulu** dalam satu kalimat, lalu tunggu. Jangan menebak dari IP atau zona waktu.

Lokasi adalah data pribadi pengguna:
- Jangan menyimpannya ke file, repo, atau memori kecuali diminta.
- Dalam jawaban, cukup sebut tingkat kelurahan atau kecamatan. Jangan menulis ulang alamat lengkapnya.
- Lokasi hanya dipakai untuk menentukan sungai, bukan dikirim ke layanan lain.

## Langkah 0: tentukan sungai dan pos pantaunya

1. Petakan lokasi ke sungai yang mengalirinya, dan ke daerah hulu sungai itu. Kalau ragu, cari dengan WebSearch, misalnya "[kelurahan] banjir luapan kali", untuk melihat sungai yang biasanya meluap di sana.
2. Ambil 1–3 sungai yang paling relevan, lalu daftar pos pantaunya dari hulu ke hilir (lihat tabel). Pos hilir yang paling dekat ke lokasi menjadi pos kunci.
3. Cari juga riwayat banjir lokasi itu (WebSearch "[kelurahan] banjir [tahun]") untuk konteks: RW mana yang biasa terendam dan dari sungai mana.

### Pos pantau Dinas SDA DKI, kira-kira hulu → hilir

Urutan disusun dari garis lintang di data sumber. Cocokkan lewat `NAMA_PINTU_AIR`.

| Sungai (`LOKASI`) | Hulu → hilir | Daerah hulu untuk cek hujan |
|---|---|---|
| Ciliwung | Bendung Cibalok - Gadog → Bendung Katulampa → Jembatan Pasir Jambu → Jembatan Kuning Cikambangan → P.S. Depok → Jembatan MT. Haryono → P.A. Manggarai → P.A. Istiqlal → P.A. Jembatan Merah | Puncak, Kab./Kota Bogor, Depok |
| Cipinang | Waduk Kaja Ciracas → Waduk Kampung Rambutan → Rumah Pompa Tipala | Cimanggis, Tapos, Cibubur, Ciracas |
| Sunter / Kali Sunter | Jembatan Jalan Raya Tapos → P.S. Sunter Hulu → Taman Jati Cimel → P.A. Pulo Gadung → Pompa Yos Sudarso → Pompa Lagoa | Tapos, Cibubur, Gunung Putri, Cileungsi |
| Krukut / Kali Krukut | Jembatan Kali Krukut → P.S. Krukut Hulu → Rumah Pompa Kemang-2 → Rumah Pompa Atma Jaya | Depok (Sawangan, Limo, Cinere) |
| Pesanggrahan | P.S. Pesanggrahan | Depok, Bojongsari, Kab. Bogor (Parung) |
| Angke | P.S. Angke Hulu | Tangerang Selatan, Kab. Bogor |
| Kali Grogol | Posko SDA Palmerah | Jakarta Selatan dan Barat |
| Kali Baru Timur | P.A. HEK Kramat Jati | Cibubur, Cimanggis |
| Laut (rob) | Pompa Pasar Ikan, P.A. Marina Ancol (Laut), Rumah Pompa Pluit | Pasang laut, bukan hujan |

Pos dan namanya bisa berubah. Kalau ada pos baru di sungai yang sama, susun ulang urutannya berdasarkan `LATITUDE`: makin ke selatan, makin hulu.

## Langkah 1: tinggi muka air live (sumber utama)

- Ambil **https://poskobanjir.dsdadki.web.id/datatmalaststatus.json** lewat browser (cloud browser boleh, tanpa login). Jangan pakai WebFetch karena hasilnya bisa versi cache. Halaman tabelnya ada di https://poskobanjir.dsdadki.web.id/.
- **Penting:** `TINGGI_AIR` dan `TINGGI_AIR_SEBELUMNYA` dalam **milimeter**. Bagi 10 untuk cm. Ambang `SIAGA1/2/3` juga dalam mm.
- `STATUS_SIAGA` berisi teks seperti "Status : Normal", "Status : Siaga 3", "Status : Siaga 2", "Status : Siaga 1". Siaga 3 = Waspada, Siaga 2 = Siaga, Siaga 1 = Bahaya. Baca angkanya dengan tepat.
- Untuk tiap pos di sungai yang relevan, catat tinggi (cm), arah (bandingkan dengan `TINGGI_AIR_SEBELUMNYA`), status, dan jam (`TANGGAL`). Pos yang jamnya jauh tertinggal ditandai sebagai data lama.
- Untuk pembanding yang lebih panjang, pakai pembacaan sebelumnya di percakapan ini atau berita BPBD terbaru (biasanya mengutip akun X @bpbdjakarta). Cari dengan WebSearch, misalnya "pintu air siaga hari ini [tanggal]".
- **Jangan menebak ambang batas sendiri.** Status diambil dari sumber.

## Langkah 2: curah hujan dan peringatan BMKG

- **Nowcast (beberapa jam ke depan)**: buka **https://www.bmkg.go.id/alerts/nowcast/id** (RSS). Cari item "DKI Jakarta", "Banten", dan "Jawa Barat". Periksa apakah daftar kecamatannya memuat **daerah hulu sungai di lokasi tadi** (lihat tabel). Hati-hati, nama seperti "DEPOK" atau "CISARUA" juga dipakai di kabupaten lain, jadi lihat kecamatan di sekitarnya.
- **Peringatan harian (hari ini dan besok)**: WebSearch "BMKG peringatan dini hujan Jabodetabek [tanggal]". Catat daerah berstatus Waspada, Siaga, atau Awas, terutama daerah hulu dan kota tempat lokasi berada.

## Langkah 3: laporan warga (pelengkap, opsional)

Gunakan hanya untuk mengecek **hujan atau kenaikan air di hulu**, bukan untuk mencari banjir yang sudah terjadi.
- Cari akun info warga setempat di Instagram (misalnya akun info kecamatan atau kelurahan), akun Sudin SDA kota terkait (@sda.jaktim, @sda.jaksel, @sda.jakbar, @sda.jakut, @sudinsdajakpus), dan @dinas_sda. Story sering lebih cepat dari feed.
- Threads (perlu login), pencarian dengan tab **Recent**: "hujan [daerah hulu]", "kali [nama sungai]", "banjir [kecamatan]".
- **X biasanya menolak login dari cloud browser** ("Something went wrong"). Jangan dicoba berulang kali. Sarankan pengguna mengecek dari HP lalu mengirim tangkapan layar.
- Kalau perlu login: pengguna login sendiri lewat Take control lalu Hand back, atau lewat formulir login aman. **Jangan pernah meminta password atau kode OTP di chat.** Jangan membuat akun baru (misalnya "Join" Threads) atas nama pengguna. Matikan "Trust this device" di halaman verifikasi.

## Langkah 4: analisis

- **Hulu turun, hilir naik** berarti air kiriman sedang lewat. Risiko di hilir masih ada sampai pos hilir stagnan lalu turun.
- **Hulu naik dan ada hujan atau peringatan di hulu** berarti tanda peringatan dini paling kuat untuk lokasi di hilirnya.
- Gabungkan dengan prakiraan BMKG besok. Hujan lebat saat sungai belum surut berarti kenaikan berikutnya bisa lebih cepat.
- Jangan memberi perkiraan jam tiba air yang pasti kecuali ada sumber resmi. Sebutkan saja pos mana yang perlu dipantau dan tanda apa yang perlu diperhatikan.

## Format jawaban

1. **Kesimpulan 1–2 kalimat** di awal untuk lokasi itu: risiko malam ini atau beberapa jam ke depan, dan risiko besok.
2. **Sungai yang dipantau** dan alasannya, dalam satu baris.
3. **Tabel per sungai** (hulu → hilir): pos | pembacaan sebelumnya | sekarang (jam) | arah | status.
4. **Curah hujan**: nowcast aktif, peringatan hari ini dan besok untuk daerah hulu.
5. **Yang perlu dipantau**: 1–3 pos kunci beserta tanda bahayanya.
6. Tambahkan saran keselamatan singkat kalau status Siaga 2 atau lebih tinggi (amankan barang dan dokumen, siapkan tas siaga, darurat 112).
7. Daftar "Sources:" berisi tautan poskobanjir dan nowcast BMKG yang dibaca langsung, plus jam pembacaannya.

## Pemantauan berkala (opsional)

Kalau pengguna mau dipantau terus, tawarkan scheduled task (misalnya tiap jam saat hujan) yang menjalankan skill ini **dengan lokasi yang sama sebagai parameter** dan memberi tahu hanya kalau ada pos di sungai lokasi itu yang naik ke Siaga 3 atau lebih tinggi, atau kalau ada nowcast BMKG untuk daerah hulunya. Sebelum membuatnya, tanyakan dulu frekuensi dan jam pemantauannya.
