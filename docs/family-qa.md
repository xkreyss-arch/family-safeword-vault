# Family SafeWord Vault — QA Independen (divisi QA → PM)

Tanggal: 16 Des 2026 (~04:21–04:35 WIB). Persetujuan Naufal 16 Des 04:16 WIB.
Kontrak: `CB4YFKQIW4LNKT6TBB2LSXQDNJWCZGTBAVGZR2G7OAPJ5DYAEPRZ7S4H` (testnet).
Repo publik: https://github.com/xkreyss-arch/titiptuntas
Frontend live: https://xkreyss-arch.github.io/titiptuntas/family.html
Semua read-only / testnet; tidak ada tx terkirim, tidak ada belanja, secret
tidak dicetak dan tidak masuk repo.

**Vonis: PASS teknis, 1 temuan kemasan (README belum menyebut Family
Vault sama sekali — lihat §4, untuk divisi kemasan).**

Catatan timing penting: QA mulai di commit `0548a9c` (konteks brief).
Selama QA berjalan, divisi QC mendorong `79a0582` + `a470641` (perbaikan
frontend + `docs/family-qc.md`; kontrak dan README tidak berubah di kedua
commit itu — `git diff 0548a9c..a470641 -- contracts/ README.md` kosong).
Probe Pages diulang sesudahnya dan cocok dengan HEAD baru (§2).

## 1. Fresh clone + test + build — PASS

Fresh clone repo publik ke `/tmp/qa-family` (HEAD saat clone `0548a9c`).

- `cargo test` di `contracts/family-vault`: **15/15 hijau**, 0 gagal
  (happy path delay+2-of-3, veto permanen, bukan guardian, safeword salah,
  over-cap/over-balance/nol, execute sebelum delay, 1 approval, double
  execute, guardian duplikat/jumlah salah, token di luar allowlist, cap
  nol, approve duplikat, state terminal, request bersamaan tidak
  overdraw, id tidak ada, rilis kedua, extend TTL + event).
- `cargo test` di `contracts/escrow`: **35/35 hijau** (17 unit + 18 probe
  QC adversarial), 0 gagal. Kontrak escrow lama tidak regresi.
- `stellar contract build` di `contracts/family-vault` (stellar CLI
  30.0.1, cargo 1.100.1): sukses, **16.380 byte teroptimasi, 12 fungsi
  terekspos**, WASM hash
  `65cc45328b551ce37fcc63f40905ff7108a4c127d12cbc40f77e890420a315bd` —
  **persis sama** dengan hash ter-deploy di `docs/family-vault-contract.md`.
  Source di repo publik mereproduksi kontrak yang live.

Catatan lingkungan (bukan kegagalan produk): percobaan `cargo test`
pertama gagal `No space left on device` karena `/tmp` mesin ini tmpfs
512 MB dan target debug melebihi itu. Diulang dengan
`CARGO_TARGET_DIR` di home (source clone tetap di `/tmp`); hasil di atas
dari run ulang itu.

## 2. Probe Pages live — PASS

Probe pertama (sebelum push QC, HEAD `0548a9c`) dan probe ulang (sesudah
`a470641` ter-deploy ke Pages) keduanya HTTP 200 dan byte-identik dengan
source HEAD masing-masing:

| File | Probe 1 (`0548a9c`) | Probe ulang (`a470641`) |
|---|---|---|
| `family.html` | 200, 10.804 B, sha256 `12a9d099…c6142d8`, cocok clone | 200, 11.040 B, sha256 `71942069…663431e`, cocok HEAD |
| `family.js` | 200, 37.543 B, sha256 `ede47028…b91e9`, cocok clone | 200, 40.219 B, sha256 `e2810029…63f81f`, cocok HEAD |
| `index.html` | 200, 7.117 B, sha256 `637e001e…73288291b46a`, cocok clone | 200, 7.117 B, sha256 sama, cocok HEAD |

- Kalimat wajib QC tampil verbatim (sesudah normalisasi whitespace/tag,
  karena di HTML terbagi baris): *"Safeword is a shared secret, not proof
  of identity. The vault protects you even if the safeword leaks: no
  single person can move the money, every release waits, and any guardian
  can veto."* — ada di kedua probe.
- Banner TESTNET ada: "⚠️ STELLAR TESTNET — dana uji coba, bukan uang
  nyata. Bukan mainnet."
- Link dari `index.html` ke `family.html` ada ("Family SafeWord Vault
  (brankas keluarga 2-of-3)").

## 3. Verifikasi on-chain read-only — PASS

Via RPC testnet (forwarder lokal, ledger 6.269.254 saat cek health;
`stellar contract invoke --send=no`, tidak ada tx terkirim):

- `get_token_allowlist()` =
  `["CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
  "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA"]` — persis
  konstanta XLM/USDC SAC beku.
- `vault_count()` = **1**.
- `get_vault(0)`: balance `40000000` stroop (**4 XLM**), emergency_cap
  `20000000` (**2 XLM**), delay_secs **60** (mode demo berlabel),
  request_count 2, token XLM SAC, 3 guardian dan owner persis akun smoke
  publik di `docs/family-vault-contract.md`, safeword_hash
  `b3c604a8…37b6a8` persis dokumen.
- `get_request(0,0)`: status **Executed**, amount 1 XLM, **2 approvals**
  (guardian 1 + guardian 2), execute_after = created_at + 60, recipient
  persis akun smoke, vetoed_by null.
- `get_request(0,1)`: status **Vetoed**, amount 0,5 XLM, 1 approval,
  vetoed_by guardian 3 persis akun smoke.
- Explorer kontrak
  https://stellar.expert/explorer/testnet/contract/CB4YFKQIW4LNKT6TBB2LSXQDNJWCZGTBAVGZR2G7OAPJ5DYAEPRZ7S4H
  → **HTTP 200**.

## 4. Secret scan + kejujuran README — PASS secret, TEMUAN kemasan README

- Secret scan file ter-commit: clone publik 47 file tracked dan workspace
  48 file tracked (selisih = `docs/family-qc.md` dari push QC di tengah
  QA). Pola: Stellar secret key `S` + 55 karakter base32, PEM private
  key, AWS key, GitHub token, assignment secret/private-key/mnemonic.
  **0 hit** di keduanya; `git grep` pola secret Stellar di HEAD juga 0.
- **Temuan kemasan (untuk divisi kemasan, QA tidak mengedit README):**
  README belum menyebut Family Vault **sama sekali** — hitungan kata
  "family" 0, "safeword" 0, "vault" 0. Jadi tidak ada klaim tidak jujur
  soal Family Vault di README, tetapi juga tidak ada penyebutan produk
  hero use-case ini: kontrak, link `family.html`, maupun batas jujurnya
  (tx Freighter frontend **belum** dibuktikan, **belum** ada pengguna
  nyata, USDC allowlisted belum dibuktikan di vault, delay 60 detik vault
  0 adalah mode demo) belum tertulis di README. Batas-batas itu sudah
  jujur di `docs/family-vault-contract.md` dan `docs/family-frontend.md`;
  README perlu menyusul sebelum submit, tanpa mengklaim Freighter/pengguna
  nyata sebelum kill-gate E2E membuktikannya.

## Yang belum dibuktikan (jangan diklaim)

Tx write via Freighter di browser nyata (kill-gate berikutnya), USDC di
dalam vault, delay produksi jam/hari end-to-end, pengguna nyata. QA ini
membuktikan: source publik mereproduksi WASM ter-deploy, test 15/15 +
35/35, Pages live byte-identik dengan HEAD, state on-chain vault 0 persis
dokumen, dan tidak ada secret ter-commit.
