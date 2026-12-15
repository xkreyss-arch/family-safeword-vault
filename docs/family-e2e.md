# Family SafeWord Vault — E2E Freighter Kill-Gate (browser nyata, testnet)

Divisi E2E Freighter → PM. 16 Des 2026 (~04:28–05:05 WIB; jam rantai UTC
15 Des 21:35–22:03). Persetujuan Naufal 16 Des 04:16 WIB; kill-gate disetujui
03:47 WIB, batas 19 Des 03:47 WIB.
Frontend live: https://xkreyss-arch.github.io/titiptuntas/family.html?vault=1
Kontrak testnet: `CB4YFKQIW4LNKT6TBB2LSXQDNJWCZGTBAVGZR2G7OAPJ5DYAEPRZ7S4H`

**Vonis kill-gate: LULUS K1–K6** (K1 dengan deviasi accept peran yang sudah
dinyatakan sejak QC — lihat §4). Semua tx tulis lewat UI live + popup
Freighter/Varial 5.54.0 sungguhan (pola `docs/freighter-e2e.md`: ekstensi
resmi unpacked, Chromium Playwright headful/Xvfb, profil terisolasi di luar
repo, proxy CONNECT lokal + CA egress di NSS DB terisolasi). Tidak ada
SDK/CLI/mock untuk tx tulis; simulasi RPC hanya untuk membuktikan kode error
kontrak pada aksi yang memang harus ditolak (tidak ada tx terkirim untuk
penolakan itu — itu bukti yang benar).

Safeword uji adalah frasa demo yang **dinyatakan bocor**:
`demo-bocor-keluarga-ungu-42` — plaintext-nya memang terlihat publik di tx
`request_release`, sesuai disclosure UI. Bukan kata sandi nyata.
Vault uji **#1**: cap **2 XLM**, delay **60 detik MODE DEMO berlabel**,
token XLM SAC, fund 5 XLM.

## 1. Akun uji (baru, Friendbot, masing-masing 10.000 XLM testnet)

Secret mode 600 di luar repo (`~/.config/family-e2e/`), tidak dicetak,
tidak direkam saat persiapan wallet, tidak masuk repo. Owner + 3 guardian
diimpor ke ekstensi (Test Net); recipient tidak perlu tanda tangan.

| Peran | Alamat publik | Tx Friendbot |
|---|---|---|
| Owner | `GA5LQQO7F5MYD3KYQCRNGZZOG5BCSRH3UKOX2DDFXLQEIJUHN7QPDMG6` | `4e6fe98640601178509481642c0b23600f8f922ffa838a7a8b89ef8026af29b6` |
| Guardian 1 | `GBRE6XOOXPXJTJS2ZVVT3QLMLVHY76M2KMZJQ2FTUXKJPGGAQTM2JJVW` | `f4d3c6bbac2338283848b989d3a069b048342b8af7c61605164e4cb69bcc8eea` |
| Guardian 2 | `GDYE3WX3HLUMBNCSKO4T7LR36YFF32X4U3NOBARG5DR2HJ432RMZPUCN` | `5006778c8527fcbad7ffcab7e0cb9cf86db31f79af9f5a6cefd6d91ce436401d` |
| Guardian 3 | `GBVUM7GXR7FHXE5BCRVJZH5U4ZWVK4QKKTK4UBNOSJETUDXHCJY3BLG3` | `8554b8a37ff3dcb1260994143a83c952e5c410f9fb8b8f16b42018f729064ab5` |
| Recipient | `GCYEWJ6PJVUJS2PQMRHHGNXJH4BIQFYSNVRYE2QZVQ5M5GHXIDEJQQLU` | `a7b596b66d92d652d279f4e3bf5308bad608cbee2bc22918b59d01984dd53ed8` |

## 2. Tx kill-gate (semua UI live + popup Freighter, SUCCESS)

| Langkah | Akun aktif | Tx hash | Ledger |
|---|---|---|---|
| K1 `create_vault` (3 guardian berbeda, cap 2, delay 60 DEMO, safeword di-hash browser) | Owner | `7fff984390594bb51524186831294829c9e680d6bab42ee451ef6d9888cad8dc` | 6269375 |
| K1 `fund` 5 XLM | Owner | `7b47005db5938c7e29eecf46c7762f774a26d1822e0ed530e7181b9cd4274e85` | 6269379 |
| K3 serangan `request_release` #0: 1 XLM, safeword **benar/bocor** | Guardian 1 | `42a3401a7bbe33ceb24651f6d0b1138f0ac3869ff1db96dfe1bb001ce1af73cc` | 6269446 |
| K3 `veto` request #0 | Guardian 3 | `80ad8ad1523e3fd79e4ee905f9f1b04ed198f1ad4c916e7270a8bdd481b9417c` | 6269479 |
| K2/K5 sah `request_release` #1: 1 XLM | Guardian 1 | `592fc0aaa8a804985d4648cf471ff3dea134e6a83e24f31b5d683e5623e4710e` | 6269497 |
| K5 `approve` request #1 (2/3) | Guardian 2 | `93da2be4b516185071ef217cd4c0693d416d683c86563544d3b0611285c9066d` | 6269508 |
| Bukti delay `request_release` #2: 1 XLM (lihat deviasi §4) | Guardian 1 | `0eefb4eea7996484e60425298656ca42d1554eeff5b48391aae89648f7a96f0e` | 6269650 |
| `approve` request #2 (2/3) | Guardian 2 | `737ede215e884ec3cac8de4751b874ab776bdfdfcfdf65d780646e2fda784be1` | 6269685 |
| `veto` request #2 (pembersihan, dana tidak bergerak) | Guardian 3 | `67c9bea73c801f4efef645fb2fa0306aeff6f1a94a18e043c5cbfebcf25a5fea` | 6269699 |
| K2/K5 `execute` request #1 sesudah delay | Owner | `d9e2760014849974488dcf637d4a80e6febef68e2fa794963be9c82646f45626` | 6269713 |

Explorer contoh: https://stellar.expert/explorer/testnet/tx/d9e2760014849974488dcf637d4a80e6febef68e2fa794963be9c82646f45626

## 3. Bukti penolakan (UI + simulasi kontrak, 0 tx terkirim)

| Kode | Skenario persis | Hasil teramati |
|---|---|---|
| K4 cap | Request **3 XLM > cap 2** dengan safeword **benar** via UI | Toast UI: "Nominal melebihi cap darurat 2.0000000 XLM — ditolak di UI; kontrak juga menegakkan cap yang sama." Tidak ada popup/tx. Simulasi RPC request yang sama (safeword benar): `HostError: Error(Contract, #6)` |
| K6 safeword salah | Request 1 XLM safeword salah via UI | Toast: "Kontrak menolak (#8): Safeword salah — request ditolak. (Safeword benar pun tidak mencairkan apa pun sendirian.)" Simulasi di jalur `invoke` UI menolak sebelum tanda tangan; tidak ada tx |
| #11 1 approval | Request serangan #0 **sesudah delay lewat**, baru 1/3 persetujuan | Tombol execute nonaktif ("Baru 1/2 persetujuan guardian"); simulasi `execute` → `Error(Contract, #11)` |
| #9 sesudah veto | `execute` request #0 sesudah diveto guardian 3 | Status Vetoed permanen di UI; simulasi `execute` → `Error(Contract, #9)` |
| #10 sebelum delay | Request #2 baru dibuat (delay 60 dtk belum lewat), simulasi `execute` segera | `Error(Contract, #10)` (kontrak memeriksa delay sebelum approvals); tombol execute UI nonaktif. Pada request sah #1, tombol execute juga nonaktif sesudah approve dengan alasan delay ("Delay wajib belum lewat…") |

Safeword benar tanpa persetujuan kedua tidak mencairkan apa pun: terbukti
jalur serangan #0 (safeword bocor benar → Pending 1/3 → execute nonaktif →
#11 → veto → #9, saldo recipient tidak berubah oleh request itu).

## 4. Vonis per K + deviasi jujur

- **K1 setup 2-of-3 — LULUS dengan deviasi tercatat.** Create + fund via
  UI/popup; tiga guardian berbeda membuktikan memegang kunci masing-masing
  lewat aksi nyata (G1 request, G2 approve, G3 veto). Deviasi: kontrak v1
  tidak punya langkah *accept peran guardian* (temuan QC C3, sudah
  dinyatakan di UI) — jadi K1 terpenuhi sebagai setup + bukti kunci per
  guardian, bukan accept formal.
- **K2 delay wajib — LULUS.** Execute sebelum 60 detik ditolak kontrak #10
  (request #2) dan tombol execute UI nonaktif sebelum delay (request #1
  sesudah approve + request #2); execute request #1 hanya berhasil sesudah
  delay lewat. Deviasi urutan: simulasi #10 pertama pada request #1
  dijalankan sesudah pergantian akun+approve memakan >60 detik, sehingga
  delay sudah lewat dan simulasi diterima (bukan kegagalan produk; judul
  tombol UI saat itu masih render sebelum delay lewat). Karena itu dibuat
  request bukti-delay #2 khusus: simulasi segera → #10, lalu approve +
  veto pembersihan agar saldo akhir tetap persis rencana (vault 4 XLM,
  recipient +1 XLM). Request #2 adalah request latihan tambahan, tercatat
  apa adanya di tabel tx.
- **K3 veto serangan — LULUS.** Safeword bocor benar membuka request #0,
  guardian 3 memveto via UI/popup, status Vetoed permanen, execute sesudah
  veto ditolak #9.
- **K4 cap darurat — LULUS.** 3 XLM > cap 2 dengan safeword benar ditolak
  guard UI sebelum tanda tangan dan kontrak #6 pada simulasi yang sama.
  Tx over-cap memang tidak terkirim karena ditolak — itu bukti yang benar.
- **K5 cair sah 2-of-3 terdelay — LULUS.** Request G1 → approve G2 (2/3) →
  tunggu delay → execute owner → **1 XLM persis** cair ke recipient.
- **K6 safeword — LULUS.** Safeword salah ditolak #8 via UI; safeword benar
  sendirian tidak mencairkan (jalur veto + #11).

Deviasi/lingkungan lain, dicatat apa adanya:

- **Bug UI nyata ditemukan E2E dan diperbaiki sekali** (commit `2085ef3`,
  `docs/family.js` saja, sudah live di Pages sebelum retest): pada request
  Pending yang delay-nya sudah lewat, `loadVault` menghapus tanda
  `countdownFired` miliknya sendiri sehingga countdown memicu reload tanpa
  henti — detail terjebak "Memuat…" dan form/tombol execute terus terhapus.
  QC tidak menangkapnya karena vault 0 tidak punya request Pending. Fix:
  kunci fired per `vault:request:execute_after`, tidak di-clear saat load.
  Retest sesudah fix + clear cache browser: form stabil, execute aktif,
  cair. Catatan: pengguna dengan `family.js` lama di cache browser bisa
  masih melihat loop sampai cache kedaluwarsa/dibersihkan.
- Form request terhapus bila state dimuat ulang sesudah toast error
  (render ulang) — otomasi harus mengisi ulang; untuk pengguna ini berarti
  ketikan hilang sesudah error. Minor UX, tidak diperbaiki di sesi ini.
- Langkah rencana "connect jaringan salah (Public) ditolak UI" tidak
  dijalankan di sesi ini (wallet langsung Test Net); jangan diklaim dari
  E2E ini. Deteksi jaringan salah tetap berstatus teruji kode/QC.
- CA egress mesin berotasi dua kali selama sesi (termasuk restart layanan
  yang membunuh browser di tengah tahap bukti-delay, sesudah #10 terbukti);
  CA aktif diimpor ulang ke NSS DB terisolasi dan sesi dilanjutkan dari
  state on-chain yang sama. Tidak ada tx ganda: request_count akhir 3
  persis tabel di atas.
- Delay yang dibuktikan adalah 60 detik MODE DEMO berlabel; delay produksi
  jam/hari, USDC di vault, dan pengguna nyata tetap belum dibuktikan.

## 5. Verifikasi independen (di luar UI)

- RPC `getTransaction` kesepuluh tx di §2: semua **SUCCESS**, ledger persis
  tabel. Event kontrak vault #1 cocok satu-satu: VaultCreated 6269375,
  VaultFunded 6269379, ReleaseRequested #0 6269446, ReleaseVetoed #0
  6269479, ReleaseRequested #1 6269497, ReleaseApproved #1 6269508,
  ReleaseRequested #2 6269650, ReleaseApproved #2 6269685,
  ReleaseVetoed #2 6269699, ReleaseExecuted #1 6269713.
- `get_vault(1)`: balance `40000000` stroop (**4 XLM** = fund 5 − cair 1),
  emergency_cap `20000000` (2 XLM), delay_secs 60 DEMO, request_count 3,
  owner + 3 guardian persis §1, token XLM SAC
  `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`,
  safeword_hash `574ddd5c9e0eba3c7eefe9896462af75c08c61e69b89c499a340e276171e1d92`.
- `get_request(1,0)` Vetoed oleh guardian 3, 1 approval;
  `get_request(1,1)` **Executed**, approvals [guardian 1, guardian 2],
  amount `10000000`, recipient persis §1;
  `get_request(1,2)` Vetoed oleh guardian 3, 2 approvals.
- Saldo Horizon sesudah: recipient **10001.0000000 XLM** (awal tepat
  10000.0000000 → **+1 XLM persis**, recipient tidak menandatangani tx apa
  pun); owner 9994.7979495 (fund 5 + fee), guardian 1 9999.5269250,
  guardian 2 9999.9712209, guardian 3 9999.9737744 (selisih = fee tx
  masing-masing).

## 6. Media (tidak di-commit)

Di `media-e2e-family/` (workspace): screenshot `00-…` s.d. `29-…` tiap
langkah kunci (form create cap/delay DEMO, popup sign tiap tx, penolakan
over-cap UI, toast #8, serangan Pending execute nonaktif, sesudah delay
1 approval tetap nonaktif, vetoed, approve 2/3 execute nonaktif delay,
bukti-delay #2, execute-ready, final Executed + timeline), `results.json`
(hash/status publik saja), dan `video-raw/` rekaman Playwright per
halaman/popup apa adanya (tidak ada satu video komposit tunggal;
persiapan wallet berisi secret tidak direkam). Media tidak di-commit;
PM yang memutuskan pemakaiannya untuk video/pitch.
