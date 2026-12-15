# Fase 3 — Frontend TitipTuntas (bukti)

Tanggal: 15 Des 2026 malam WIB. Persetujuan Naufal 19:53 WIB (QA tutup fase 2 lalu lanjut frontend).
Kontrak/INTERFACE tidak diubah. Testnet saja.

## Yang dibangun

Zero-build statis di `docs/` (GitHub Pages): `index.html` + `style.css` + `app.js`,
Stellar SDK 14.4.3 dan Freighter API 6.0.1 di-vendor lokal di `docs/vendor/`
(demo baca-saja tetap jalan walau CDN/wallet gagal). RPC `https://soroban-testnet.stellar.org`.

- Banner testnet mencolok; tanpa klaim USDC end-to-end/multisig/mainnet. USDC tampil
  allowlisted dengan preflight trustline+saldo Horizon dan disclosure belum smoke; default XLM.
- Demo juri tanpa wallet: escrow smoke 0 dan 1 dibaca live dari RPC (state persisten
  `get_escrow`/`get_milestone` = kuitansi utama; `getEvents` pelengkap dipindai per
  10.000 ledger karena range besar mengembalikan kosong di RPC ini), timeline, terms/proof
  hash, akuntansi, link explorer.
- Freighter connect + deteksi jaringan salah; 3 peran dari wallet vs pihak escrow.
- Buat escrow: form milestone dinamis 1–20, total otomatis, deadline ≤180 hari
  non-menurun, review default 72 jam + mode demo 60 dtk berlabel; link
  `?escrow=ID#terms=<base64url syarat kanonis>`; freelancer verifikasi SHA-256 syarat
  kanonis (network+contract+pihak/token/nominal/deadline/review/aturan cancel+fallback)
  cocok on-chain sebelum accept aktif; fund sesudah Accepted; submit proof hash terikat
  escrow+milestone; approve; claim_timeout; dispute; resolve bps; fallback permissionless
  sesudah deadline putusan; refund_expired; cancel. Tombol persis state machine
  per peran+status termasuk out-of-order, dengan alasan disabled.
- `get_token_allowlist()` diverifikasi persis konstanta INTERFACE §2 + contract ID
  diharapkan sebelum create/accept/fund; tolak bila beda.
- Tolak hash nol, pihak = alamat kontrak/token, pihak sama antar-peran; arbiter apa
  adanya + peringatan arbiter tak dikenal.
- Disclosure sebelum accept: cancel sepihak pra-submit, arbiter 0–100%, fallback 50/50
  14 hari sisa pembulatan ke klien, demo 60 dtk.
- TTL keeper: detail dibuka → `getLedgerEntries` instance+escrow+milestone, status sisa
  ledger/hari, tombol `extend_escrow_ttl` bila mendekati ambang, disclosure deadline
  >60 hari butuh keeper dan pembayar rent = pemanggil.
- Error kode 1–22 diterjemahkan Indonesia; kegagalan SAC trustline/saldo spesifik.
  Nominal 7 desimal. Alamat kontrak tidak pernah ditampilkan sebagai tujuan transfer manual.
- Write path: simulate → `assembleTransaction` (auth entries termasuk sub-invoke SAC) →
  Freighter `signTransaction` → submit → poll; state dibaca ulang sesudah tx.

## Yang teruji (jujur)

- Node, logika murni `app.js`: parse/format nominal 7 desimal, terjemahan error,
  terms kanonis + base64url round-trip, validasi pihak/hash nol, matriks aksi
  (batas dispute/claim, fallback permissionless, refund out-of-order) — PASS.
- Node, RPC live testnet: allowlist persis, escrow 0/1 `Completed` + akuntansi milestone,
  simulasi `create_escrow` dengan terms hash kanonis (tidak di-submit), pindai event
  escrow 0 = 8 event — PASS.
- HTTP lokal: `/`, `app.js`, `style.css`, kedua vendor bundle = 200.
- **Belum teruji di browser nyata:** tanda tangan Freighter end-to-end (tidak ada browser/
  ekstensi di mesin ini) dan render visual. Jalur baca demo teruji logikanya via node
  dengan SDK+RPC yang sama persis dengan yang dipakai halaman.

## Syarat QC fase 2 §5

1–10 terpenuhi di kode (allowlist+contract ID; terms kanonis+verifikasi sebelum accept;
tolak hash nol/pihak kontrak/sama + peringatan arbiter; preflight trustline USDC;
auth entries hasil simulasi — uji Freighter browser masih sisa; TTL keeper;
disclosure; tombol state machine + baca ulang; kuitansi state persisten; bukan alamat
deposit, 7 desimal, error Indonesia).
