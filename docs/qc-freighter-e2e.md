# QC/QA — Verifikasi Freighter E2E (escrow #2)

QC/QA → PM. 15 Des 2026 malam WIB. Sumber teks: `docs/freighter-e2e.md`,
`docs/judgement-fase3.md`, `docs/threat-model.md`, `STATUS.md`.
Verifikasi independen sesi ini hanya lewat RPC testnet publik
(`soroban-testnet.stellar.org` `getTransaction` + `getEvents`) dan
Horizon testnet publik. Tanpa git/build, tanpa menyentuh workspace
selain dokumen ini, tanpa secret.

## Vonis

**QC GO untuk klaim terbatas: jalur approve XLM Freighter terbukti
end-to-end di browser nyata. QA PASS untuk bukti on-chain escrow #2.**
Klaim yang lebih luas dari batas §3 adalah **NO-GO** sampai bukti
browser-nya ada. Satu cacat dokumen Minor ditemukan (§2.4), tidak
mengubah vonis, wajib diperbaiki sebelum dikutip di README/submission.

## 1. Yang diverifikasi ulang independen (RPC/Horizon publik)

Kelima tx escrow #2 dicek ulang sesi ini, bukan menyalin dokumen E2E:

| Langkah | Tx (prefix) | RPC status | Ledger | Horizon |
|---|---|---|---|---|
| create_escrow | `e45f209cf25f…` | SUCCESS | 6263792 | successful, source = klien |
| accept_escrow | `f08ede82d185…` | SUCCESS | 6263802 | successful, source = freelancer |
| fund_escrow | `2b2755b7c7d3…` | SUCCESS | 6263814 | successful, source = klien |
| submit_milestone | `fee0d5431b3b…` | SUCCESS | 6263826 | successful, source = freelancer |
| approve_milestone | `e6d3e9a70466…` | SUCCESS | 6263840 | successful, source = klien |

Tx approve penuh:
`e6d3e9a704664bb818850fb14b773b37f9cca41bee372ee35731f9b19c1fd695`
(2026-12-15T13:54:13Z). Nama fungsi di envelope XDR tiap tx cocok
persis langkahnya (`create_escrow`, `accept_escrow`, `fund_escrow`
+ sub-invoke `transfer`, `submit_milestone`, `approve_milestone`),
dan source account bergantian klien/freelancer persis peran yang
diklaim — konsisten dengan tanda tangan dua akun berbeda, bukan satu
akun memainkan semua peran.

Event kontrak `CD3N653PHBSCWWR7Y74IN6XYSUOJEL4QQHCVXRDB3OR4FEUXWAPWHRQV`
dari `getEvents` ledger 6263790–6263900, semua topic escrow id **2**:

`EscrowCreated` → `EscrowAccepted` → `EscrowFunded` →
`MilestoneSubmitted` → `MilestoneReleased` + `EscrowCompleted`
(dua event terakhir di tx approve yang sama).

- `terms_hash` di event Created **dan** Accepted identik:
  `d8ebeecad284ca6fc6c5e4ea7b40ab3792480dc9bd70154e4c631b1d311dc8e5`
  — freelancer menerima hash syarat yang sama dengan yang dibuat
  klien, terbukti on-chain, bukan hanya badge UI.
- Amount `10000000` stroop (1 XLM) muncul di event Created, Funded,
  Released, dan Completed.
- Effects Horizon tx approve: freelancer
  `GDO7F2KPW5CY7ZPOLMBDYDS4GSQMOEJIVWH6PSKTBPJQBDH6N4ELUBSX`
  dikredit **1.0000000 XLM** native.
- Saldo Horizon saat dicek cocok persis dokumen E2E: klien
  9998.6897397, freelancer 10000.9872132, arbiter 10000.0000000 XLM
  (arbiter tidak menandatangani apa pun di jalur ini — konsisten).

Kesimpulan QA: rantai create→accept→fund→submit→approve→Completed
dengan pelepasan 1 XLM ke freelancer **terkonfirmasi penuh dari data
publik**, tanpa bergantung pada screenshot/video/saksi divisi E2E.

## 2. Batas verifikasi QC sesi ini (jujur)

1. **Yang QC buktikan = hasil on-chain.** Bahwa tanda tangan berasal
   dari popup ekstensi Freighter/Varial resmi di browser nyata
   (bukan CLI/mock) tidak bisa dibuktikan dari RPC — itu bersandar
   pada catatan `docs/freighter-e2e.md`: ekstensi stellar/freighter
   5.54.0, sha256 unduhan cocok digest GitHub, dimuat unpacked,
   otomasi mengklik Connect/Confirm popup yang sama seperti
   pengguna, tanpa injeksi provider. Catatan itu konsisten internal
   dan jujur soal batasnya (ID ekstensi lokal ≠ Chrome Web Store,
   nama kini "Varial Wallet", video per-halaman bukan komposit).
   QC menerima klaim browser-nya atas dasar catatan itu + hasil
   on-chain yang cocok; QC tidak mengulang sesi browser.
2. State `get_escrow(2)`/`get_milestone(2,0)` tidak di-simulate
   ulang sesi ini (tanpa SDK/build); status Completed/Released
   dibuktikan lewat event `EscrowCompleted`/`MilestoneReleased` +
   effects + saldo, yang setara untuk klaim ini.
3. Media E2E (video/screenshot di `media-e2e/`) tidak diperiksa
   isinya sesi ini (tugas teks saja) dan belum terpublikasi —
   juri belum bisa melihatnya. Bukti yang bisa dikonfirmasi juri
   hari ini = tx hash + escrow #2 di demo baca + explorer.
4. **Cacat Minor dokumen:** `proof_hash` di `docs/freighter-e2e.md`
   tertulis 62 karakter hex (31 byte, tengahnya rusak). Nilai
   sebenarnya dari event `MilestoneSubmitted`:
   `d99dae499ea76a587d077e7cb4d1b6e185a09303e95de9fe80ec352335fa48070`.
   Perbaiki sebelum dikutip; jangan salin versi dokumen ke README.

## 3. Batas klaim persis untuk README/submission

BOLEH diklaim (persis sejauh ini):

> Freighter write path proven in a real browser on testnet for the
> approve flow: connect → create → accept (terms hash verified
> on-chain) → fund → submit → approve, escrow #2 Completed, 1 XLM
> released — approve tx `e6d3e9a7…f9b19c1fd695`, all five
> transactions SUCCESS on public RPC.

JANGAN diklaim sebelum bukti browser masing-masing ada:

- dispute/resolve/fallback, claim_timeout, cancel, refund_expired,
  extend TTL, multi-milestone, wallet terkunci, penolakan jaringan
  salah — statusnya tetap teruji kontrak/CLI smoke/unit, bukan browser.
- USDC end-to-end (allowlisted + preflight saja), arbiter multisig,
  fallback 14 hari live (unit test saja), mainnet, pengguna nyata.
- "Freighter terbukti" tanpa kualifikasi jalur approve XLM — frasa
  tanpa batas itu mengklaim semua jalur tulis, yang belum benar.
- Video demo sebagai bukti publik selama media belum terpublikasi
  dan ter-link; rekaman mentah per-halaman ≠ video demo jadi.

## 4. Sisa risiko QA menuju submit

1. Jalur browser lain (dispute/timeout/cancel) adalah risiko
   "tombol gagal di tangan juri" terbesar yang tersisa; minimal
   claim_timeout mode demo 60 dtk + satu dispute→resolve di browser
   akan menutup sebagian besar celah klaim.
2. Favicon 404 (satu-satunya error konsol, dicatat divisi E2E) —
   kosmetik, perbaiki sekalian deploy berikutnya.
3. Escrow contoh 0/1/2 harus tetap terbaca sampai penjurian selesai
   (TTL ~60 hari cukup untuk jendela ini, tapi jangan andalkan tanpa
   cek ulang pra-submit).

*Dokumen ini tidak di-commit oleh QC/QA; PM yang meng-commit.*
