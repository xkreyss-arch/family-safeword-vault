# Freighter E2E — TitipTuntas (browser nyata, testnet)

Tanggal: 15 Des 2026, 20:48–20:54 WIB (sesi terekam; persiapan sebelumnya malam yang sama).
Frontend live: https://xkreyss-arch.github.io/titiptuntas/
Kontrak testnet: `CD3N653PHBSCWWR7Y74IN6XYSUOJEL4QQHCVXRDB3OR4FEUXWAPWHRQV`
**Vonis: Freighter write TERBUKTI end-to-end di browser nyata** untuk jalur
connect → create → accept → fund → submit → approve, selesai `Completed`.
Kontrak/INTERFACE/`docs/app.js` tidak diubah (tidak ditemukan bug alur).

## Ekstensi (sumber resmi, terverifikasi)

- Sumber: GitHub releases repo resmi `stellar/freighter`, rilis **5.54.0**
  (published 2026-12-10), aset `build-5.54.0.zip`:
  https://github.com/stellar/freighter/releases/download/5.54.0/build-5.54.0.zip
- SHA-256 file unduhan: `5c3d16c34ea1855543bcd9b2fbd243e413c1d16af51c7acefd78ac4cef1f6d84`
  — persis `digest` yang diterbitkan GitHub API untuk aset itu (diunduh dan
  diverifikasi dua kali; hasil sama). Bukan mirror.
- Catatan jujur: ekstensi kini bernama **"Varial Wallet"** ("Freighter is now
  Varial", manifest name `Varial Wallet`, version `5.54.0`). Dimuat unpacked di
  Chromium Playwright, jadi ID ekstensi lokal hasil derivasi path
  (`boohfmidnpghlgdohohpfapbnbliolhl`), bukan ID Chrome Web Store
  `bcacfldlkkdogcmkkibnjlakofdplcbk`. Isi paketnya yang resmi di atas.
- Mesin: Chromium Playwright 140.0.7339.16
  (`~/.cache/ms-playwright/chromium-1187`), headful di bawah Xvfb, profil
  terisolasi di luar repo, driver `playwright-core` 1.55.0 yang sudah ada di
  mesin. Egress mesin lewat proxy: Chromium diarahkan ke forwarder CONNECT
  lokal (127.0.0.1) menuju proxy egress yang sama dengan curl, dan CA egress
  diimpor ke NSS DB HOME terisolasi khusus proses Chromium ini (bukan
  ignore-certificate-errors, bukan mengubah trust store pengguna).

## Akun uji (baru, khusus E2E, Friendbot)

Secret disimpan mode 600 di luar repo (`~/.config/titiptuntas-e2e/`),
tidak pernah dicetak/di-commit/direkam. Tiga akun dibuat baru lalu didanai
Friendbot (masing-masing 10.000 XLM testnet):

| Peran | Alamat publik | Tx Friendbot |
|---|---|---|
| Klien (Account 2) | `GC7KOWH532QK3OI4LJ4FUCYWHN4J7UKP5VDF5U2K65BJZRGYP5O4ZAZ3` | `3aef4c2c05c81ad1856d412dc405bff66c1e1e6367b67f9581c85057e809bd0f` |
| Freelancer (Account 3) | `GDO7F2KPW5CY7ZPOLMBDYDS4GSQMOEJIVWH6PSKTBPJQBDH6N4ELUBSX` | `9a01fff2b25c9eebe800475cd50f0b99fab9ea33d152f26fbcbd715fdd244310` |
| Arbiter (Account 4) | `GA2G5MFZ5SIBMBGD5MOINVQR5MFQRLXUUP4A7AFB42T2D7BF4AEG3SZ5` | `c44d4570f77154c258ccdecddd4fd300f16a3c459d15b2c3b59d3de32ec99d6a` |

Impor lewat UI ekstensi sungguhan: wallet container dibuat via
*Import wallet* (mnemonic 12 kata yang dibuat lokal khusus uji, tersimpan
mode 600 di luar repo, tidak direkam), jaringan diganti di
Settings → Network → **Test Net**, lalu tiap akun diimpor via
*Add wallet → Import a Stellar secret key* (form secret+password+checkbox
otorisasi). Sheet akun menampilkan ketiganya `•Imported` dengan saldo
10.000 XLM. Pergantian peran selama alur = ganti akun aktif di sheet itu.

## Alur yang dijalankan lewat UI frontend LIVE

Escrow **#2**, 1 milestone **1 XLM**, review **60 detik MODE DEMO berlabel**,
judul "E2E Freighter — landing page uji". Semua tanda tangan di popup
Freighter/Varial sungguhan (popup menampilkan wallet, `Test Net`, fee;
tombol *Connect* untuk grant-access, *Confirm* untuk signTransaction).
Link terms dari hasil create dipakai apa adanya untuk langkah freelancer.

| Langkah | Akun aktif | Tx hash | Ledger | Status sesudah |
|---|---|---|---|---|
| create_escrow | Klien | `e45f209cf25f959183800d6620b1f6d41c17e3129efd3947077f6caf50fe09bb` | 6263792 | Created, link `?escrow=2#terms=…` |
| accept_escrow | Freelancer | `f08ede82d1856271e0b25aaf2a2910471525b0f00e7711efbceff714abc2a28e` | 6263802 | Accepted (badge hash+isi syarat cocok) |
| fund_escrow | Klien | `2b2755b7c7d30f5ec4acfa049640ee003baf685e34fe3544368b0c3f1d069c31` | 6263814 | Funded |
| submit_milestone | Freelancer | `fee0d5431b3b917447b8c364787d52c2d8d869cb3b8f0d1e17dafd1a46b03bee` | 6263826 | Submitted (proof hash via prompt UI) |
| approve_milestone | Klien | `e6d3e9a704664bb818850fb14b773b37f9cca41bee372ee35731f9b19c1fd695` | 6263840 | **Completed**, milestone Released |

Explorer: https://stellar.expert/explorer/testnet/tx/e6d3e9a704664bb818850fb14b773b37f9cca41bee372ee35731f9b19c1fd695 (HTTP 200 saat dicek).

## Verifikasi independen (di luar UI)

- RPC `getTransaction` untuk kelima tx: semua `SUCCESS` (ledger di tabel).
- RPC simulasi baca `escrow_count` = 3; `get_escrow(2)` = status `Completed`,
  total `10000000` stroop, pihak persis tiga akun di atas, token XLM SAC
  `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`, terms_hash
  `d8ebeecad284ca6fc6c5e4ea7b40ab3792480dc9bd70154e4c631b1d311dc8e5`.
- `get_milestone(2,0)` = `Released`, amount/released `10000000`,
  refunded `0`, review_window `60`, proof_hash
  `d99dae499ea76a58c6a50bced5b2e185a09303e95de9fe80ec3535fa48072f`.
- Saldo Horizon sesudah: klien 9998.6897397 XLM, freelancer
  10000.9872132 XLM (+1 XLM cair, bersih sesudah fee tx-nya), arbiter
  10000.0000000 XLM (tidak dipakai di jalur approve).

## Bukti media (di luar `docs/`, tidak terpublikasi mentah)

Di `media-e2e/` (workspace, belum di-commit — PM yang memutuskan):

- `freighter-e2e-frontend.webm` — video Playwright halaman frontend,
  299 detik, seluruh sesi alur di atas.
- `freighter-e2e-wallet.webm` — video Playwright tab wallet (ganti akun),
  319 detik.
- `video-raw/` — rekaman mentah per halaman/popup apa adanya dari
  Playwright (termasuk popup connect/sign dan sisa percobaan pertama yang
  gagal di otomasi popup, bukan di frontend).
- Screenshot langkah kunci `20-…` s.d. `36-completed.png` (form create,
  popup sign tiap langkah, state Accepted/Funded/Submitted/Completed),
  plus persiapan `00-…` s.d. `15-…` (welcome, import secret form kosong,
  sheet akun, Test Net, popup connect).
- `results.json` — escrow ID, link terms, tx hash, detail akhir (publik saja).

Catatan media jujur: Playwright merekam per halaman, jadi tidak ada satu
video komposit tunggal; video frontend + wallet + popup mentah bersama-sama
mencakup sesi. Screenshot Playwright berulang timeout menunggu font di
mesin ini, jadi screenshot diambil via CDP `Page.captureScreenshot`
sebagai fallback (isi sama, halaman yang sama). Persiapan wallet
(mnemonic/secret/password) sengaja tidak direkam/di-screenshot isinya.

## Bug ditemukan

- **Tidak ada bug alur frontend.** Create/accept/fund/submit/approve,
  verifikasi terms, deteksi peran, dan baca ulang state semua bekerja
  pada percobaan alur pertama yang lengkap. `docs/app.js` tidak diubah.
- Minor kosmetik: `favicon.ico` 404 (tidak ada favicon/link icon di
  `index.html`) — satu-satunya error konsol halaman. Tidak diperbaiki di
  sesi ini karena di luar alur dan perbaikannya butuh deploy ulang untuk
  terverifikasi live; dicatat untuk PM.

## Batas jujur

- Yang terbukti browser nyata: jalur approve XLM di atas, termasuk auth
  entries hasil simulasi + sub-invoke SAC pada fund/approve (fee popup
  create 0.3534807 XLM, submit 0.0145724 XLM — resource fee Soroban).
- Belum diuji di browser: dispute/resolve/fallback, claim_timeout,
  cancel, refund_expired, extend TTL, USDC, multi-milestone, wallet
  terkunci saat sign, jaringan salah (mainnet) ditolak UI. Jalur-jalur itu
  tetap berstatus teruji kontrak/smoke CLI/unit seperti dokumen fase 2–3,
  bukan klaim browser.
- Arbiter diimpor dan tampil di escrow, tapi tidak menandatangani apa pun
  di jalur approve ini.
- Otomasi mengklik tombol popup yang sama seperti pengguna
  (Connect/Confirm) dan mengisi dialog `confirm`/`prompt` bawaan UI;
  tidak ada injeksi provider, mock Freighter, atau tanda tangan di luar
  ekstensi.
