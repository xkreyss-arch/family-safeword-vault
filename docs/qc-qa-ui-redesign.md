# QC+QA — Redesign UI Family SafeWord Vault (16 Des 2026 malam)

Ruang lingkup: commit `027a373` (redesign total `family.html` +
`family.css` baru + render ulang `family.js`) dan `b67fe86` (E2E
Freighter vault #4 di UI redesign + video serangan 74,3 dtk menggantikan
potongan lama di URL yang sama + screenshot pending-live). Persetujuan
repo Stellar Naufal 16 Des 17:11 WIB. Tanpa kirim pihak luar (panel
model eksternal netral saja, dokumen terpisah), tanpa belanja, tanpa
mainnet, JejakPanen tidak diganggu.

## Vonis

**QC GO (sesudah satu perbaikan High di bawah), QA PASS.** Satu temuan
High ditemukan dan diperbaiki di sesi ini (toast persisten menutupi
tombol Setujui); tidak ada Critical. Sisa temuan Medium/Low dicatat,
tidak memblokir gerbang.

## QC independen — feel per persona (dari screenshot sesudah)

Screenshot yang dibaca: `after-desktop-1280`, `after-mobile-390`,
`after-detail-desktop-1280`, `after-detail-mobile-390`,
`after-pending-mobile-390`, `after-pending-live-1280` di
`docs/ui-redesign/`.

- **Juri asing 60 detik — lolos.** Kesan 3 detik: produk keluarga
  sungguhan, bukan template crypto. Judul serif berbahasa manusia
  ("Suara anakmu bisa dipalsukan. Uang keluarga tidak boleh bergerak
  karena suara itu."), panel hijau lingkaran 3 penjaga, banner mode uji
  coba jujur di paling atas, status brankas contoh live tepat sesudah
  hero. Ini menjawab keluhan "UI jelek" secara langsung: dunia visual
  rumah keluarga konsisten, bukan dashboard gelap generik.
- **Ibu lansia di HP — lolos dengan satu cacat (diperbaiki).** Layar
  pertama mobile memuat judul, penjelasan, dan dua tombol utama tanpa
  scroll; teks besar, tombol setinggi 52–64px. Di keadaan menunggu,
  tombol merah "Batalkan — ini bukan keluarga saya" adalah elemen
  terbesar dan tidak pernah tertutup. Cacatnya: toast hasil transaksi
  (fixed, bawah layar, tanpa auto-hilang dan tanpa tombol tutup)
  menutupi tombol hijau Setujui di screenshot pending-live — lansia
  tidak akan tahu harus scroll. Lihat temuan High.
- **Anak perantau memasang untuk orang tua — lolos.** Panduan penjaga
  dan form setup berbahasa manusia, bisa dibacakan apa adanya;
  peringatan kata sandi keluarga eksplisit; batas jujur tidak
  disembunyikan di permukaan.

## Uji awam 10 detik (screenshot saja, penilaian QC independen)

- Hero desktop/mobile: apa ini = brankas darurat keluarga yang tidak
  cair karena suara palsu; status = mode uji coba, bukan uang nyata;
  tombol = hijau "Lihat brankas contoh — tanpa dompet". **Lolos.**
- Detail brankas 0: status kalimat besar "Pencairan terakhir sudah
  cair. Tidak ada permintaan baru.", isi 4 XLM, batas 2 XLM, tiga
  penjaga sudah menerima peran, pengunjung tanpa dompet hanya melihat.
  **Lolos** tanpa membaca jargon.
- Permintaan menunggu (mobile, sebagai Penjaga 2): "Uang belum
  bergerak. Menunggu persetujuan 1 penjaga lagi.", nominal 25 XLM
  raksasa, lingkaran persetujuan berlabel teks, hitung mundur
  "Uang cair paling cepat dalam 22 jam 59 menit 50 detik". Ragu →
  batalkan; yakin sesudah telepon nomor lama → setujui. **Lolos.**
  Catatan: screenshot pending mobile/desktop adalah data suntikan
  berlabel di `docs/ui-redesign.md`; pending-live adalah keadaan live
  sungguhan dari E2E vault #4 (1 XLM, 46 detik) — keduanya konsisten
  secara layout.

## Jargon permukaan utama, kontras, target sentuh, reflow

- Jargon di `family.html`: guardian/execute/pending/recipient/cap/
  delay/owner/fund/request/approve sudah hilang dari permukaan utama
  (grep: sisa hanya Freighter, testnet/mainnet, XLM, safeword/hash/
  salt di lapisan disclosure/detail teknis, dan nama produk
  "Family SafeWord Vault"). Itu sisa yang jujur dan perlu.
- Kontras dihitung ulang independen (rumus luminansi WCAG): tinta/
  kertas 13,31:1, teks sekunder/kertas 7,08:1, putih/hijau 11,08:1,
  putih/merah bata 6,57:1, amber/tint 6,28:1, tombol mati 5,43:1 —
  semua cocok tabel `docs/ui-redesign.md` dan lolos ≥4,5:1.
- Target sentuh dari CSS: tombol min-height 52px, `.btn-big` 64px,
  tombol salin dan nav 48px, input 52px, summary detail 52px,
  focus-visible 3px, `prefers-reduced-motion` ada. Reflow: probe
  builder 320px tanpa scroll horizontal; screenshot mobile 390 bersih
  tanpa overflow (sebelumnya 594px).
- Informasi tidak hanya warna: lingkaran persetujuan berlabel
  "Sudah setuju/Belum setuju", status kalimat teks.

## Diff redesign tidak mengubah logika

- `git diff 3655171..b67fe86 -- contracts/` kosong — kontrak tidak
  disentuh sama sekali.
- `family.js`: tidak ada fungsi yang dihapus; yang ditambah hanya
  helper tampilan (`statusSentence`, `approvalCircles`,
  `fmtAmountTrim`, `requestButtons`). `parseAmount7`, `validateDelay`,
  `requestActions`, `verifyAllowlist`, `buildInvoke`,
  `translateError` byte-identik; `validateGuardians`,
  `validateRecipient`, `invoke` hanya berubah teks pesan error
  (guardian→penjaga, recipient→penerima). Argumen invoke dan
  `data-act`/`data-req` utuh (approve/veto kini juga muncul literal
  untuk pengurutan tombol, fn-nya tetap dari `requestActions`).
  Id elemen lama semua dipertahankan; id baru hanya `panduan`/`batas`.
- `index.html`/`style.css` tidak berubah.

## Temuan

- **High (diperbaiki sesi ini): toast persisten menutupi aksi utama.**
  Bukti: `after-pending-live-1280.png` — toast bukti transaksi
  menutupi tombol Setujui dan sebagian alasan tombol mati; kode lama
  `toast` tidak pernah mengosongkan diri dan tidak bisa ditutup.
  Perbaikan display-only di `docs/family.js`: auto-hilang 12 detik,
  ketuk untuk menutup, timer dibersihkan tiap pesan baru. Logika
  kontrak/validasi/invoke tidak disentuh; `node --check` lolos.
  Konsekuensi jujur: sha `family.js` berubah dari yang diuji E2E
  `b67fe86` — perubahan hanya lapisan toast; klaim E2E tetap untuk
  jalur transaksi UI redesign, bukan byte file ini.
- **Medium: halaman tetap panjang dan disclosure dinding teks.**
  Disengaja demi kejujuran sebelum fund; juri 60 detik tidak wajib
  membacanya karena status dan demo ada di atas. Tidak diperbaiki.
- **Low: format tanggal "16/12/2026, 11.49.09"** teknis untuk lansia;
  hitung mundur relatif sudah menanggung beban pemahaman. **Low:
  alamat terpotong "GAFH…JETK"** masih terlihat di permukaan —
  perlu untuk verifikasi, sudah diperkecil + tombol Salin/Explorer.
  **Low: font display stack sistem** (Georgia/Charter), jatuh ke serif
  sistem di perangkat lain; diterima demi zero-build.

## QA — bukti

- **Pages live byte-identik repo: YA** (sebelum perbaikan toast;
  sesudah push perbaikan, `family.js` live harus cocok sha baru —
  diverifikasi ulang sesudah push dan dicatat di laporan PM).
  `family.html` 200 sha256 `56599ef8…`, `family.css` 200 `3f82b300…`,
  `family.js` 200 `712ed37a…`, `demo-family-attack.mp4` 200
  6.529.681 byte `dfc5fa53…` — keempatnya `cmp` bersih lawan repo.
- **Demo vault 0 terbaca live:** simulasi RPC testnet independen
  (SDK vendor repo): `vault_count` 5; vault 0 balance 4 XLM, cap
  2 XLM, delay 60 detik demo_mode true, accepted 3/3, active_request
  null, 1 executed release 1 XLM — persis yang ditampilkan screenshot
  detail. Kontrak `CD6NFUI6NXKPTKR5XCIKQRS3RLK57JQZHF4RUPEX6VQ6MT6HJG5CM7ZD`.
- **Fresh clone publik** (`github.com/xkreyss-arch/titiptuntas`, HEAD
  `b67fe86`): `node --check docs/family.js` lolos; `cargo test`
  family-vault **28/28 hijau**, escrow **35/35 hijau** (17 unit +
  18 probe). Catatan jujur: percobaan pertama di `/tmp` gagal
  "No space left on device" (tmpfs 512 MB, sama seperti QA
  sebelumnya) — clone dipindah ke workspace dan target dir bersama
  dipakai ulang; kegagalan ruang disk, bukan kode. Clone dibersihkan
  sesudahnya.
- **Secret scan:** pola secret Stellar (S + 55 base32), `sk-`, `ghp_`,
  AKIA, header private key di seluruh file ter-track: **nol hasil**.
- Video serangan baru 74,3 dtk: byte-identik Pages (di atas); isi
  frame tidak di-OCR ulang sesi ini — bukti frame/OCR ada di
  `docs/family-e2e-ui-redesign.md` dan commit `b67fe86`.

Batas jujur: belum ada pengguna lansia nyata yang menguji (uji 10 detik
= penilaian dari screenshot); E2E Freighter di atas byte `family.js`
sesudah perbaikan toast belum dijalankan ulang (perubahan hanya
toast); testnet saja, nol pengguna, nol outreach.
