# QA Fase 2 — Penutup Core Contract TitipTuntas

Tanggal: 15 Des 2026 malam WIB. QA independen, persetujuan Naufal
19:53 WIB untuk fresh clone + tutup fase 2.

## Vonis

**QA PASS** — fase 2 ditutup, lanjut frontend sesuai rundown dengan
syarat wajib QC `docs/qc-fase2.md` §5.

## Bukti

1. **Fresh clone** repo publik `xkreyss-arch/titiptuntas` ke `/tmp`
   (commit `e1ec216`): `cargo test` di `contracts/escrow` =
   **17 passed, 0 failed** — sesuai ekspektasi, clone publik saat QA
   hanya memuat 17 test builder karena 18 probe QC belum ter-commit.
   Catatan mesin: `/tmp` tmpfs 512 MB, target build dialihkan via
   `CARGO_TARGET_DIR` ke workspace; source tetap dari clone.
2. **Build dari clone**: `stellar contract build` sukses, 17 exported
   functions (`__constructor` + 16 publik, tanpa admin/pause/withdraw).
   SHA-256 WASM hasil build clone
   `22223bb515c4face3fc32542c34cb4314a58c5d0623597ac6e6561e93c89f682`
   sama persis WASM hash ter-deploy testnet.
3. **Kontrak live testnet**
   `CD3N653PHBSCWWR7Y74IN6XYSUOJEL4QQHCVXRDB3OR4FEUXWAPWHRQV`
   (read-only `--send=no` via forwarder `scripts/rpc_fwd.py`, tanpa
   signing):
   - `get_token_allowlist()` =
     `["CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC","CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA"]`
     persis konstanta INTERFACE §2 (XLM + USDC SAC).
   - `escrow_count()` = 2.
   - `get_escrow(0)` status `Completed`, 2 milestone, total 30000000.
   - `get_escrow(1)` status `Completed`, 1 milestone, total 30000000.
   - Explorer stellar.expert testnet contract page: HTTP 200.
4. **README jujur**: perintah `cargo test` dan `stellar contract build`
   benar-benar jalan dari clone; status frontend belum dibangun, USDC
   belum smoke, fallback 14 hari unit-test-only — semua dinyatakan apa
   adanya. Dua catatan kecil diperbaiki di commit penutup ini: jumlah
   test diperbarui 17 → 35 sesudah probe QC masuk repo, dan prasyarat
   toolchain (Rust + Stellar CLI) dinyatakan eksplisit di bagian Run it.
   Smoke testnet tidak dijalankan ulang QA (butuh 3 identity Friendbot
   dan akan membuat escrow baru); prasyaratnya tertulis di README +
   header script, bukti smoke builder di `docs/fase2-core.md`.
5. **Secret scan** workspace + clone (pola secret key Stellar `S`+55,
   mnemonic/seed/private key, assignment api_key/password/token,
   file `.env`/`*.pem`/`*.key`): **bersih** — hanya hit kata generik di
   dokumen audit dan `.gitignore`, tidak ada nilai secret.
6. **Workspace sesudah QC masuk**: `cargo test` = **35 passed**
   (17 unit builder + 18 probe QC), 0 failed.

## Batas klaim (tetap berlaku)

USDC end-to-end, arbiter multisig, fallback 14 hari live, dan
penandatanganan Freighter belum terbukti — jangan diklaim. Syarat
frontend QC §5 (verifikasi allowlist+contract ID, terms_hash kanonis,
TTL keeper M-QC1, disclosure cancel/arbiter, dll.) adalah gerbang
fase frontend.
