# Family SafeWord Vault — E2E Freighter UI redesign (browser nyata, testnet)

Divisi E2E+video → PM. 16 Des 2026, tx rantai 11:45–12:04 UTC
(18:45–19:04 WIB). Persetujuan repo Stellar Naufal 16 Des 17:11 WIB.
Kontrak testnet v3: `CD6NFUI6NXKPTKR5XCIKQRS3RLK57JQZHF4RUPEX6VQ6MT6HJG5CM7ZD`
Frontend yang diuji: UI redesign commit `027a373` (`docs/family.html` +
`docs/family.css` + `docs/family.js`, sha256 `family.js`
`712ed37a40f380271a1db0076001bf7d32a996dd69f330cb01c0f30b1ccfbd18`)
disajikan **lokal** (`http://127.0.0.1:8902/family.html`, sha256 file yang
disajikan identik file repo). E2E ini membuktikan UI repo commit itu persis;
halaman Pages tidak diklaim dari run ini.

**Vonis: jalur penuh LULUS** di vault **#4** (cap 2 XLM, delay 60 detik
MODE DEMO berlabel, fund 5 XLM): create → accept 3/3 → fund → serangan
safeword benar/bocor → veto penjaga lain → execute ditolak (#9, simulasi)
→ request sah → approve penjaga kedua (2/3) → tunggu delay → execute cair
tepat 1 XLM. Semua tx tulis lewat UI redesign + popup Freighter/Varial
5.54.0 sungguhan (ekstensi resmi unpacked, sha256 zip
`5c3d16c34ea1855543bcd9b2fbd243e413c1d16af51c7acefd78ac4cef1f6d84` persis
rilis GitHub `stellar/freighter`; Chromium Playwright headful/Xvfb, profil
terisolasi di luar repo, proxy CONNECT lokal + CA egress di NSS DB
terisolasi, bypass loopback). Tanpa mock provider, tanpa SDK/CLI untuk tx
tulis. Dialog `confirm()` browser diterima eksplisit per langkah.
Simulasi RPC hanya untuk penolakan execute-sesudah-veto (0 tx terkirim
untuk penolakan itu). Tidak ada bug UI redesign ditemukan; logika kontrak
dan `family.js` tidak diubah.

Safeword uji adalah frasa demo yang **dinyatakan bocor**:
`demo-bocor-ui2-keluarga-hijau-42` — plaintext-nya terlihat publik di tx
`request_release`, sesuai disclosure UI. Bukan kata sandi nyata. Di video
dan screenshot field safeword selalu ter-mask (password dots).

Catatan sesi jujur: run berjalan dalam tiga sesi browser yang berurutan
pada vault yang sama (sesi 1: create + accept penjaga 1; sesi 2: accept
penjaga 2–3, fund, serangan, veto; sesi 3: request sah, approve, execute)
karena popup ekstensi sekali render kosong/crash dan satu restart runtime
di tengah sesi 2 sesudah tx veto tercatat. State on-chain diverifikasi
ulang lewat RPC/Horizon sebelum sesi berikutnya dilanjutkan; tidak ada tx
ganda (request_count akhir tepat 2). Video diedit dari rekaman ketiga sesi
itu; hanya jeda tunggu yang dipotong dan dinyatakan di layar.

## Akun uji (baru, Friendbot, masing-masing tepat 10.000 XLM testnet)

Secret mode 600 di luar repo (`~/.config/family-e2e-ui2/`), tidak dicetak,
tidak direkam saat persiapan wallet, tidak masuk repo. Owner + 3 guardian
diimpor ke ekstensi (Test Net); recipient tidak menandatangani.

| Peran | Alamat publik | Tx Friendbot |
|---|---|---|
| Owner | `GAY2FPSQDHXBZYPF3RW2MWI3UVLOJHVHILCIUSZAXEGMU6FJRUEOHX2H` | `1964db3c47914acfac5038cb1a52a38fec8623d9b533e552e50dbdb3b692fdf5` |
| Guardian 1 | `GAVUBXEHA2CADTVN2LU55V4EQ24MAE4A4ZKYUBFLD6TO7EH3SEHQARMB` | `65ce299f719c2762b688cbddf2b3ab7548d41fdb3d534712eafb71c411f812e7` |
| Guardian 2 | `GBLM234MOXOPSQDJXRW4E3S2ZER77YEFPRD67Z5YU7KHVSXETF7HPTRS` | `ee0b89029672884f52fb0f5b26c5411ca04d7b55d03030c3b0e1ec0ee1be350e` |
| Guardian 3 | `GDWJPJGXHIEBJGGIGQ5AMKMUZCNRXBLUYK54MSLQHOPYUDHIKG5E5Z2G` | `9be5553d08df23be4ce4253cdcf970f017d63face39c943ebc9a00c920fc75e4` |
| Recipient | `GAFHRF6WJJF4W7ON7B5CRFHAQ6FFJHTY6SI6QW6ZYQI3MORILUDNJETK` | `99f95b3d362539159f6a71ed5f0e147cffccd6a2035f00cefd55bd6c55ca9255` |

## Tx E2E (semua UI redesign lokal + popup Freighter, SUCCESS)

| Langkah | Akun aktif | Tx hash | Ledger |
|---|---|---|---|
| `create_vault` vault #4 (cap 2, delay 60 DEMO) | Owner | `c15ae08094574a4e737a7ff15a9fe84c6e236022b60f709fa4b276605419e8fa` | 6279578 |
| `accept_guardian` (1/3) | Guardian 1 | `3f7b0ea7d45a4ea0c0fb16861fceef62a82cdac37ef67446218a0378a86fd44c` | 6279583 |
| `accept_guardian` (2/3) | Guardian 2 | `31127390553cf375c4169dcd24e88bb3b3a198dfd1cbae28dd56b518be129e23` | 6279601 |
| `accept_guardian` (3/3, fund terbuka) | Guardian 3 | `827d1813cf1560d133659bf9bb63c46f7a9592ebe6273511916b7961b00c9802` | 6279608 |
| `fund` 5 XLM | Owner | `8bef0717f206483c74bc2268664d2a170b921ed831fd2cee3a84feb07489f31d` | 6279613 |
| Serangan `request_release` #0: 1 XLM, safeword **benar/bocor** | Guardian 1 | `782a4aac17adf0765aab3a3f3c5fc395850bae41a24c11db5ea4f854afc9d474` | 6279619 |
| `veto` request #0 → Vetoed | Guardian 3 | `fbe99a830bad3a9cb62ff0d751e47760d0b45c6fba925848904dc6df8c495a6c` | 6279626 |
| Sah `request_release` #1: 1 XLM | Guardian 2 | `06b725fa04bbf5832662fdd0716f540e7b8e52a6e4ae9685d8f2c16540b35820` | 6279784 |
| `approve` request #1 (2/3) | Guardian 1 | `a6e5b3ec62c72da27a4bdcb797ba16e161221f030d921acc1d235741d66e4a2e` | 6279791 |
| `execute` request #1 sesudah delay → recipient +1 XLM persis, vault 5→4 | Owner | `3b714802343dd215867d4cc4b24512819b4bfcc07754e5df9b9aff77c6980922` | 6279800 |

Explorer contoh: https://stellar.expert/explorer/testnet/tx/3b714802343dd215867d4cc4b24512819b4bfcc07754e5df9b9aff77c6980922

## Bukti per jalur

1. **Create DEMO**: konfirmasi mode demo + ringkasan guardian/cap/delay
   diterima eksplisit; vault #4 dibuat, status manusia besar "Uang belum
   boleh masuk. Menunggu 3 penjaga lagi menerima peran."
2. **Accept 3/3**: tiap penjaga connect dari akunnya sendiri, tombol
   "Saya menerima peran penjaga brankas ini", popup Freighter; hitungan
   status turun 3→2→1→lengkap. Fund sebelum 3/3 tidak dicoba ulang di run
   ini (sudah terbukti #17 di run v3 vault #1).
3. **Fund 5 XLM** → isi brankas tampil 5 XLM, batas 2 XLM, waktu tunggu
   60 detik mode contoh.
4. **Serangan diveto**: Guardian 1 request 1 XLM safeword bocor benar →
   panel menunggu besar (nominal 1 XLM, lingkaran persetujuan 1/3,
   hitung mundur, tombol "Cairkan sekarang" mati dengan alasan tertulis
   "Baru 1 dari 2 persetujuan penjaga"); Guardian 3 menekan tombol merah
   "Batalkan — ini bukan keluarga saya" + popup Freighter → Vetoed.
   Simulasi `execute` sesudah veto → `Error(Contract, #9)`, 0 tx.
   Screenshot keadaan Pending asli (sebagai Guardian 3, sebelum veto):
   `docs/ui-redesign/after-pending-live-1280.png` (1280×720, bukan
   suntikan data).
5. **Cair sah**: Guardian 2 request 1 XLM → Guardian 1 approve (2/3) →
   status "Sudah disetujui 2 penjaga. Uang masih menunggu." → sesudah
   delay 60 detik lewat, execute oleh owner → recipient
   10000.0000000 → **10001.0000000 (+1 persis)**, vault 4 XLM, sisa kuota
   24 jam tampil 1 XLM.

## Verifikasi independen (di luar UI)

- RPC `getTransaction` kesepuluh tx di atas: semua **SUCCESS**, ledger
  persis tabel.
- `vault_count` = 5. `get_vault(4)`: balance 4 XLM (fund 5 − cair 1),
  emergency_cap 2 XLM, delay_secs 60, demo_mode true, request_count 2,
  active_request null, rotation [], guardians persis tabel akun,
  accepted 3/3, executed_releases [1 XLM], token XLM SAC
  `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`.
- `get_request(4,0)` **Vetoed** oleh guardian 3, 1 approval;
  `get_request(4,1)` **Executed** 1 XLM, approvals [guardian 2,
  guardian 1], `execute_after` = `created_at` + 60 detik persis.
  Recipient kedua request persis tabel akun.
- Saldo Horizon akhir: recipient **10001.0000000 XLM** (awal tepat
  10000.0000000 → **+1 persis**, tidak menandatangani tx apa pun);
  owner 9994.3377771 (fund 5 + fee), guardian 1 9999.7175533,
  guardian 2 9999.7500784, guardian 3 9999.9685950 (selisih = fee tx
  masing-masing).

## Media

Video serangan UI redesign: `docs/demo-family-attack.mp4` (URL Pages yang
sama seperti sebelumnya, file diganti), 74,3 detik, 1280×720 H.264,
subtitle Inggris, label persisten "STELLAR TESTNET · DEMO DELAY 60s
(PRODUCTION ≥1H)", kartu panggilan pembuka generated berlabel SIMULATED,
hanya jeda tunggu dipotong dan dinyatakan. Disclosure:
`docs/family-video-attack.md`. Rekaman mentah per halaman/popup dan
screenshot langkah kunci disimpan lokal di luar repo (tidak di-commit);
persiapan wallet berisi secret tidak direkam.

## Batas klaim

Terbukti: UI redesign commit `027a373` (disajikan lokal, file identik) +
Freighter nyata menjalankan create/accept 3/3/fund/serangan-veto/
execute-ditolak-#9 (simulasi)/cair sah terdelay di kontrak v3 testnet,
saldo recipient persis. Belum terbukti/tidak diklaim dari run ini: UI
redesign live di Pages, delay produksi via Freighter (terbukti terpisah
via CLI vault #2), USDC vault, pengguna nyata, mainnet. Vault #3 adalah
sisa percobaan sesi sebelumnya yang berhenti di accept 1/3 karena popup
blank (create `483e9c2765e6cbc90d39cc80a9e40a8339d4a07da25eda979bf5ccc18f2498d5`);
tidak dipakai untuk klaim apa pun.
