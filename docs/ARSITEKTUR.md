# SI KSKK — Arsitektur dan Struktur Folder

Status: rancangan v0.1, 18 Des 2026. Acuan: PRD SI KSKK v0.2 dan prototipe klik SI KSKK.

## 1. Stack

| Lapisan | Pilihan | Catatan |
|---|---|---|
| Kerangka web | Next.js 16.5.x (versi dikunci persis), React 19, TypeScript strict | Turbopack. Build di laptop/CI, server menjalankan `output: "standalone"`. `typedRoutes` aktif. |
| Database | PostgreSQL + berkas migrasi `.sql` bernomor + Kysely | Tipe tabel dibuat otomatis (kysely-codegen). Aturan penting dijaga CHECK dan trigger. |
| Formulir | Server Actions + Zod + React Hook Form | Route Handler hanya untuk berkas, ekspor, dan health check. |
| Tampilan | Tailwind CSS 4 + shadcn/ui | Tema warna prototipe SI KSKK. |
| Tes | `node:test` ke database berakhiran `_test`, Playwright untuk e2e | |

## 2. Struktur folder

Prinsipnya **modul vertikal**: semua kode satu fitur (skema, query, aturan bisnis, aksi, tampilan, tes) ada di satu folder. digides memisah kode per lapisan (`features/`, `services/`, `repositories/`, `lib/`), sehingga satu fitur tersebar di empat tempat. Di SI KSKK, satu fitur berada di satu folder.

```text
si-kskk/
├─ database/
│  ├─ migrations/          0001_inti.sql, 0002_pengguna.sql, ... (berurutan, tidak pernah diubah setelah diterapkan)
│  └─ seeds/dev/           akun uji per peran, master OPD & dimensi, rencana aksi DKP
├─ scripts/                migrate.ts, seed.ts, buat-tipe-db.ts (kysely-codegen)
├─ docs/
│  ├─ ARSITEKTUR.md        dokumen ini
│  └─ keputusan/           catatan keputusan teknis (satu berkas per keputusan)
├─ storage/                berkas unggahan untuk pengembangan saja (di produksi: FILE_STORAGE_DIR di luar folder aplikasi)
├─ tests/
│  ├─ helpers/             koneksi DB uji, pembuat data, login sebagai peran
│  └─ e2e/                 Playwright: alur lintas modul
└─ src/
   ├─ app/                 HANYA rute. Halaman tipis: panggil modul, tampilkan komponen.
   │  ├─ (publik)/masuk/
   │  ├─ (aplikasi)/       layout dengan sidebar per peran + pengecekan sesi
   │  │  ├─ beranda/       diarahkan ke halaman awal sesuai peran aktif
   │  │  ├─ akun/          ganti kata sandi, ganti peran aktif
   │  │  └─ ...            rute modul ditambah per tahap
   │  └─ api/              berkas/[id] (unduh dengan cek hak), ekspor/*, health
   ├─ core/                INFRASTRUKTUR, tanpa aturan bisnis KSKK
   │  ├─ config/           env.ts: variabel lingkungan divalidasi Zod saat start
   │  ├─ db/               client Kysely, transaksi, db.d.ts (dibuat otomatis)
   │  ├─ auth/             sesi, hash kata sandi, requireUser/requireRole
   │  ├─ berkas/           simpan/baca berkas di disk, batas ukuran & tipe
   │  ├─ audit/            catat audit log
   │  ├─ notifikasi/       kirim notifikasi dalam aplikasi
   │  ├─ ui/               komponen shadcn (button, dialog, table, ...)
   │  └─ lib/              format tanggal Indonesia, angka, util kecil
   ├─ components/layout/   sidebar, bilah atas, panel "Tentang menu ini"
   └─ modules/             FITUR KSKK, satu folder per modul PRD
      ├─ autentikasi/      M1: masuk, keluar, lupa/ganti kata sandi
      ├─ pengguna/         M1: akun, peran, cakupan OPD/dimensi (dikelola Admin)
      ├─ master/           M2: OPD, dimensi, susunan tim, periode
      ├─ rencana-aksi/     M3: impor Form KSKK, langkah, persetujuan
      ├─ penilaian/        M4–M6: isi realisasi & bukti, periksa, tetapkan, skor
      ├─ koordinator/      M7: pantauan, register masalah, rapat, rekomendasi
      ├─ monev/            M8: monev triwulan, pengendalian data
      ├─ laporan/          M8: draf laporan, laporan ke Bupati
      ├─ kendali/          M9: ruang kendali, kotak masuk, disposisi, arahan, dokumen, siklus
      ├─ pengarah/         M10: keputusan dan arahan Pengarah
      ├─ dashboard/        M12: rekap, peringkat, matriks, peringatan dini
      └─ ekspor/           M14: Excel Instrumen Monev, PDF laporan
```

### Isi standar setiap modul

```text
modules/<nama>/
├─ index.ts          PINTU MASUK untuk modul lain, service, dan tes: data + logika murni.
│                    Tidak boleh mengekspor sesuatu yang memuat Next.js (actions, komponen, requireRole).
├─ ui.ts             PINTU MASUK khusus app/: kueri halaman (dengan cek peran), Server Action, komponen.
├─ data.ts           fungsi data untuk modul lain (tanpa cek peran; pemanggil sudah requireRole)
├─ schema.ts         skema Zod input formulir (dipakai klien dan server)
├─ repository.ts     query Kysely. Tidak ada aturan bisnis.
├─ service.ts        aturan bisnis (mis. mesin status langkah, rumus skor)
├─ actions.ts        "use server": requireRole → validasi Zod → service → revalidate
├─ queries.ts        fungsi baca untuk halaman (dengan filter cakupan pengguna)
├─ permissions.ts    siapa boleh apa di modul ini
├─ components/       komponen tampilan khusus modul
└─ __tests__/        tes unit & integrasi modul
```

Berkas yang belum dibutuhkan tidak perlu dibuat. Modul kecil boleh hanya punya `index.ts`, `actions.ts`, dan `components/`.

### Aturan ketergantungan (dijaga ESLint `no-restricted-imports`)

1. `app/` → boleh mengimpor `modules/*` (lewat `index.ts`), `components/`, `core/`.
2. `modules/A` → boleh mengimpor `core/` dan `modules/B` **hanya lewat `modules/B/index.ts`**. `app/` juga boleh lewat `modules/B/ui.ts`.
   Pemisahan ini perlu karena Server Action dan komponen memuat Next.js; bila ikut terimpor ke service modul lain, service itu tidak bisa dites di luar Next.js.
3. `core/` → tidak boleh mengimpor `modules/` atau `app/`.
4. `repository.ts` hanya dipanggil dari `service.ts`/`queries.ts` modulnya sendiri.

Akibatnya modul bisa dikerjakan, diuji, dan diubah sendiri-sendiri, dan menambah modul baru tidak menyentuh modul lain.

## 3. Sistem login (versi 1, tanpa 2FA)

### 3.1 Keputusan

| Hal | Keputusan | Beda dengan digides |
|---|---|---|
| Cara masuk | **Email, NIP (18 digit), atau username** + kata sandi. PRD F1.1 hanya menyebut NIP/username; email ditambahkan 19 Des 2026 ([keputusan 0012](keputusan/0012-masuk-dengan-email.md)) | digides memakai email/telepon |
| Token sesi | **Token acak 32 byte**, cookie hanya berisi token; di database disimpan **hash SHA-256**-nya | digides menaruh userId dan peran di cookie bertanda tangan HMAC. Di SI KSKK peran dibaca dari database setiap permintaan, sehingga perubahan peran oleh Sekretariat langsung berlaku |
| Cookie | `httpOnly`, `SameSite=Lax`, `Secure` + awalan `__Host-` di produksi | sama |
| Hash kata sandi | **Argon2id** (`@node-rs/argon2`, biner siap pakai, tanpa node-gyp) | digides bcrypt. Argon2id adalah anjuran utama OWASP dan sesuai PRD bagian 9 |
| Batas sesi | Idle **30 menit** (PRD F1.1 logout otomatis), mutlak **12 jam**. Diatur di tabel pengaturan | sama polanya |
| Cabut sesi | Per sesi atau semua sesi akun (saat akun dinonaktifkan atau kata sandi direset) | sama |
| Batas percobaan | 5 kali gagal per akun → kunci 15 menit; dibatasi juga per IP. Pesan kesalahan selalu sama ("Email/NIP/username atau kata sandi salah") | sama polanya |
| CSRF | Server Actions sudah memeriksa Origin. Route Handler yang mengubah data memakai pemeriksaan Origin yang sama | |
| Lupa kata sandi | **Tahap 1:** Sekretariat mereset → kata sandi sementara → wajib diganti saat masuk. **Tahap 2:** tautan reset lewat email setelah SMTP Diskominfo tersedia | |
| 2FA | **Ditunda** (PRD F1.4, P2). Tabel dan alur login disiapkan agar 2FA bisa disisipkan sebagai langkah setelah kata sandi benar | |

### 3.2 Peran dan cakupan

Satu akun bisa memegang beberapa peran, dan setiap peran bisa dibatasi cakupannya (PRD bagian 4):

| Kode peran | Cakupan | Contoh |
|---|---|---|
| `pengarah` | – | Bupati, Wakil Bupati |
| `ketua` | – | Sekretaris Daerah |
| `sekretaris` | – | Asisten Ekonomi dan Pembangunan |
| `sekretariat` | – (juga admin) | Staf Bagian Administrasi Pembangunan |
| `koordinator` | satu atau beberapa **dimensi** | Kepala Bappeda → dimensi 1 dan 9 |
| `kepala_opd` | satu **OPD** | Kepala Dinas Ketahanan Pangan |
| `operator` | satu **OPD** | Staf yang ditunjuk Kepala OPD |

Setelah masuk, pengguna dengan beberapa peran memilih **peran aktif** dari bilah atas. Peran aktif disimpan di baris sesi, dan menu mengikuti peran aktif.

Pengecekan hak akses ada di satu tempat, `core/auth`:

```ts
const user = await requireUser();                       // belum masuk → /masuk
const user = await requireRole("sekretariat");          // peran salah → 403
const user = await requireRole("operator", { opdId });  // hanya OPD-nya sendiri
const user = await requireRole("koordinator", { dimensi: 3 });
```

Setiap `actions.ts` dan `queries.ts` wajib memanggil salah satunya. Query daftar data juga memakai filter cakupan dari `user`, jadi OPD tidak pernah menerima baris milik OPD lain.

### 3.3 Tabel (migrasi `0002_pengguna.sql`)

```text
pengguna         id, nip (unik, boleh kosong), username (unik), nama, email, no_hp,
                 hash_sandi, wajib_ganti_sandi, aktif, gagal_masuk, terkunci_sampai,
                 dibuat_pada, diubah_pada
peran_pengguna   id, pengguna_id, peran (CHECK 7 kode), opd_id (null/terisi),
                 dimensi_no (null/1–9), aktif
                 CHECK: peran opd ↔ opd_id wajib; koordinator ↔ dimensi_no wajib; lainnya keduanya kosong
sesi             id, pengguna_id, hash_token (unik), peran_aktif_id, dibuat_pada,
                 aktif_terakhir, kedaluwarsa, ip, user_agent, dicabut_pada
percobaan_masuk  id, pengenal, ip, berhasil, waktu    (untuk batas percobaan dan audit)
```

### 3.4 Alur masuk

1. Formulir `/masuk` → Server Action `masuk()` → validasi Zod.
2. Cek batas percobaan (akun dan IP).
3. Cari pengguna berdasarkan email (bila ada `@`), NIP (18 angka), atau username → verifikasi Argon2id. Jika akun tidak ada, tetap jalankan verifikasi tiruan supaya waktu jawab sama.
4. Gagal → catat percobaan, naikkan `gagal_masuk`, kunci bila mencapai 5.
5. Berhasil → buat baris `sesi` + cookie, catat audit, reset `gagal_masuk`.
6. Jika `wajib_ganti_sandi` → arahkan ke `/akun/ganti-sandi` sebelum menu lain bisa dibuka.
7. Arahkan ke halaman awal sesuai peran aktif (mis. operator → Rencana aksi, sekretariat → Pemeriksaan berkas).

### 3.5 Memudahkan pengujian

- `database/seeds/dev` membuat **satu akun uji untuk setiap peran**, ditambah Kepala Bappeda dengan dua dimensi dan dua peran, dengan kata sandi uji dari `.env`.
- Halaman `/masuk` menampilkan kotak **Masuk cepat** (tanpa kata sandi) berisi semua akun aktif dari database: tombol pintas untuk 9 peran utama (label `AKUN_UJI`), akun lainnya lewat pilihan **Akun lain…** per kelompok SK lalu per OPD. Selalu ada saat `NODE_ENV !== "production"`; di produksi hanya bila `MASUK_CEPAT=aktif`, berjudul "Mode demo" dengan satu baris peringatan ([keputusan 0013](keputusan/0013-masuk-cepat-mode-demo.md)). Server ikut menolak bila saklar mati.
- `tests/helpers` menyediakan `masukSebagai("sekretariat")` untuk tes integrasi dan e2e.

### 3.6 Tampilan halaman masuk

Pratinjau statis halaman masuk hanya disimpan lokal (`docs/pratinjau/`, tidak masuk Git).

- **Tampilan** mengikuti login KSKK-CC (`login-v3`): sisi kiri foto Kantor Bupati dengan lapisan navy, logo KSKK, foto Bupati dan Wakil Bupati; sisi kanan formulir putih, tombol navy bergradasi.
- **Isi** mengikuti PRD v0.2: nama "SI KSKK", Kebijakan **Strategi** Kecepatan dan Ketepatan, Pemerintah Kabupaten Gorontalo Utara, angka 9 dimensi / skor 100-50-0 / ≥ 85 Sangat Baik, dasar SK.104.V.2026. Kolom **email, NIP, atau username** (email sejak keputusan 0012). Tidak ada pemilih peran di halaman masuk; peran berasal dari akun.
- **Ponsel**: sisi visual diringkas menjadi merek dan judul saja, supaya formulir langsung terlihat.
- **Aset** di `public/brand/` sudah dikonversi ke WebP: dari ±6,4 MB menjadi ±400 KB.
- Kotak **Masuk cepat**: kotak kuning bergaris putus-putus, sama di pengembangan dan di produksi bila `MASUK_CEPAT=aktif`; hanya judulnya yang berbeda ("Mode pengembangan" atau "Mode demo").
- **Animasi memuat** dengan logo KSKK (`src/components/kskk/memuat-kskk.tsx`): layar penuh saat masuk (formulir dan masuk cepat), keluar, dan ganti peran (`MemuatSaatKirim`, memakai `useFormStatus`); di area isi saat berpindah halaman (`app/(aplikasi)/loading.tsx`). Muncul setelah jeda 0,1 detik supaya aksi yang cepat tidak berkedip, dan **paling lama 1 detik**: bilahnya penuh dalam 1 detik lalu logo memudar. Bila halaman belum siap, yang tersisa hanya bilah tipis di atas layar (dan kerangka isi di area halaman), jadi layar tidak pernah tertutup lebih dari 1 detik. Diatur CSS saja, jadi berlaku juga sebelum JavaScript siap. "Kurangi gerakan" menghentikan semua gerak, batas 1 detiknya tetap.

### 3.7 Kerangka aplikasi dan ponsel

- `src/components/layout/app-shell.tsx` (server) menyusun isi menu; `kerangka-aplikasi.tsx` (klien) mengatur tata letaknya.
- **Layar lebar** (≥ 768 px): menu samping tetap di kiri dan header berisi nama, peran, pemilih peran, Panduan, dan Akun.
- **Ponsel**: bilah atas navy dengan tombol menu (hamburger, berangka merah bila ada yang perlu dibuka), logo, nama menu aktif, dan Panduan. Menu samping menjadi **laci** yang bergeser dari kiri, berisi nama dan peran, pemilih peran, menu, Panduan, Akun, dan Keluar. Laci tertutup dengan tombol X, Esc, ketuk latar, memilih menu, mengirim formulir di dalamnya, atau saat layar melebar. Selama terbuka, isi halaman `inert` dan tidak bergulir; fokus pindah ke tombol tutup lalu kembali ke tombol menu.
- Angka merah menu diambil sekali per perpindahan halaman (`/api/angka-menu`) dan dibagi lewat konteks ke menu dan tombol hamburger.

### 3.8 Kecepatan

- **Wilayah server**: database Supabase ada di Singapura (`ap-southeast-1`). `vercel.json` menjalankan fungsi Vercel di `sin1` (Singapura); tanpa itu Vercel memakai Amerika Serikat dan setiap kueri menyeberang Pasifik (±200 ms per perjalanan). Di VPS, pilih server yang dekat dengan database.
- **Koneksi database di Vercel** (`src/core/db/pool.ts`): alamat Session pooler Supabase (port 5432) otomatis diganti ke Transaction pooler (port 6543), pool 5 koneksi, koneksi menganggur dilepas setelah 5 detik. Mode Session hanya memberi 15 slot (`pool_size`) dan instans Vercel yang dibekukan tetap memegang koneksinya, sehingga beberapa instans saja sudah menghabiskan slot dan halaman gagal dengan `EMAXCONNSESSION` (terjadi 19 Des 2026: Beranda dan menu lain tidak bisa dibuka). Di VPS alamat dipakai apa adanya, pool 10. `DB_POOL_MAX` mengubah ukuran pool.
- **Sesi satu kueri**: `ambilPenggunaDariToken` mengambil sesi, akun, dan perannya sekaligus (`jsonArrayFrom`).
- **Cache per render** (`cache` dari React) untuk data yang diminta beberapa bagian halaman sekaligus: `penggunaSaatIni`, `dataPeriodeBerjalan`, `dataKatalog`, `dataPeristiwa`, `angkaMenu`, `ringkasArahan`. Hanya berlaku selama satu render; Server Action dan tes selalu membaca database.
- **exceljs** dimuat hanya saat berkas Excel dibuat atau dibaca (`src/core/lib/excel.ts`), tidak setiap kali fungsi server bangun.
