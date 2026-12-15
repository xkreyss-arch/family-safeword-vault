# QA Fase 1 — Stellar Hacks: Full Orbit (independen, untuk PM)

QA independen, 15 Des 2026 ~14:15–14:25 WIB. Semua bukti di bawah hasil
reproduksi QA sendiri (curl/CLI/stat/grep saat QA berjalan), bukan menyalin
laporan divisi. Tanpa belanja, tanpa membaca isi secret, tanpa mengubah file
divisi lain.

## Vonis ringkas

**Inti teknis fase 1: PASS semua.** Contract live di testnet, state terbaca,
toolchain sesuai klaim, secret terkunci mode 600 di luar workspace.
**Administratif: 2 FAIL wajib revisi** (rundown spare revisi belum ada;
STATUS.md basi) — sesuai gerbang STATUS, revisi dulu sebelum lapor ke Naufal.

## Hasil per item

### 1. Contract live di testnet — PASS
Contract `CAFHIDINVCE7MGIVHR2DE33XWMQYD6GEB7J544DHXCI7ZGXUA6YTQPVB`,
triangulasi 3 sumber independen:

- Horizon testnet (`horizon-testnet.stellar.org`): root HTTP 200,
  passphrase `Test SDF Network ; September 2015`, protocol 30,
  history_latest_ledger 6259052 saat QA. Ketiga tx klaim terverifikasi
  `successful=True` dari deployer
  `GBTY6KH5QZR2QZ3K6ZYCLFBCTG3NCVF6HGZWJFVUEFISAC4PT3VF7R4B`:
  upload `0d3f8f25…` ledger 6259037 fee 3.774.459 stroop;
  deploy `a7ebbc90…` ledger 6259039 fee 38.761;
  increment `1814597b…` ledger 6259042 fee 12.031.
  Total fee 0,3825251 XLM; 10.000 − total = 9.999,6174749 = persis saldo
  deployer di Horizon saat QA (last_modified_ledger 6259042). Aritmetika cocok.
- RPC publik (`soroban-rpc.testnet.stellar.gateway.fm`, via curl):
  `getHealth` = healthy (latestLedger 6259054), `getNetwork` protocol 30,
  `getTransaction` tx deploy = `status: SUCCESS`.
- Explorer: halaman HTML stellar.expert HTTP 200 tapi hanya shell SPA
  (bukan bukti isi — QA tidak menghitungnya); API-nya membuktikan:
  `api.stellar.expert/explorer/testnet/contract/<ID>` HTTP 200 →
  creator = deployer di atas, wasm =
  `4aa6d792bb3c8ef7c1db91cadcfe8623de428b05e1196490b8483e0036f4725c`
  (persis klaim toolchain), invocations 2, errors 0, storage_entries 1.
- Catatan wajar: Horizon `/accounts/<contract-id>` = HTTP 400 (contract ID
  bukan akun G…) — bukan kegagalan, memang begitu.

### 2. Invoke baca tanpa secret — PASS
`stellar contract invoke --send=no --source-account <alamat publik deployer>`
(tanpa config-dir identitas, tanpa secret; RPC via forwarder lokal
127.0.0.1:18080 yang masih hidup):
- `get_count` → `1` (exit 0) — state increment persisten terbaca kembali.
- `hello` → `42` (exit 0).
- `stellar contract info interface` on-chain: persis 3 fungsi
  `hello/get_count/increment -> u32`, sesuai source `lib.rs`.
- `stellar contract info hash` on-chain = wasm hash klaim di atas.

### 3. Toolchain versi — PASS
Reproduksi langsung: `stellar 30.0.1 (f2a7b741…)`, `stellar-xdr 30.0.0`,
`rustc 1.100.1`, `cargo 1.100.1` — semua persis klaim docs/toolchain-deploy.md.
`Cargo.toml` pin `soroban-sdk = "30.0.0"` dan `Cargo.lock` mengunci 30.0.0.
Selaras protocol testnet 30 (Horizon + RPC). Risiko proxy/forwarder di
dokumen toolchain terkonfirmasi nyata (CLI butuh forwarder; curl langsung
jalan) dan `scripts/rpc_fwd.py` terinspeksi QA: bind hanya `127.0.0.1`,
hanya meneruskan body JSON-RPC via curl, tidak menyentuh secret.

### 4. Secret terkunci — PASS
Stat saja, isi tidak dibaca: `~/.config/stellar-hacks` mode 700,
`identity/` mode 700, `identity/deployer.toml` mode **600** (173 byte).
Di luar workspace. Grep workspace (di luar Cargo.lock) untuk pola
secret/seed/private-key dan string `S`+55 char: hanya hit kata "secret" di
prose dokumen, tidak ada material kunci.

### 5. Kelengkapan file workspace fase 1 — PASS dengan catatan
Ada (9 file): `STATUS.md`, `INTERFACE.md` (227 baris),
`docs/dokumen-gebrakan.md`, `docs/intel-aturan-lawan.md`,
`docs/toolchain-deploy.md`, `contracts/counter-skeleton/{Cargo.toml,
Cargo.lock,.gitignore,src/lib.rs}`, `scripts/rpc_fwd.py`.
Source skeleton sesuai interface on-chain (item 2).
Belum ada — wajar untuk fase 1, tapi wajib sebelum submit: repo git
(`.git` tidak ada), `README.md`/`AGENTS.md` instruksi run satu command
(syarat submission intel §1.4), kontrak escrow + frontend (fase build).
Jangan sampai ketiganya baru dikejar di akhir; masukkan ke rundown (item 7).

### 6. Konsistensi dokumen — PASS dengan catatan minor
- Deadline konsisten di STATUS/intel/gebrakan: target submit 28 Des 2026,
  resmi 29 Des 20.00 UTC = 30 Des 03.00 WIB (QA cek kalender: 28 Des Senin,
  29 Des Selasa, 30 Des Rabu; dari 15 Des 14:15 WIB tersisa ±348,75 jam ke
  deadline resmi). Intel jujur menandai rules resmi belum terverifikasi
  langsung (DoraHacks 405) + daftar verifikasi browser-live untuk PM —
  itu sikap benar, bukan celah tersembunyi.
- INTERFACE.md: state machine, invariant anti double-release, batas
  dispute/claim_timeout komplementer (`<=` vs `>`), error enum 1–16,
  rencana test — koheren untuk draft beku. Catatan sebelum build (bukan
  FAIL fase 1): batas `review_window` dan nilai `extend_ttl` masih "mis."
  (belum angka beku), keputusan Admin/pause masih opsional-terbuka, perilaku
  `get_escrow` untuk ID tidak ada belum dispesifikasi (error vs panic).
  PM bekukan tiga hal ini di brief builder agar tidak jadi improvisasi.

### 7. Rundown + spare revisi — FAIL (wajib revisi)
Tidak ada rundown bertanggal di workspace. STATUS hanya memuat aturan
"Rundown wajib spare revisi eksplisit" dan target 28 Des; grep
rundown/spare/jadwal di semua dokumen tidak menemukan jadwal fase
(build kontrak → test → deploy escrow → frontend → smoke → README/video →
QC/QA/Judgement/panel → submit) apalagi slot spare revisi eksplisit.
Dengan sisa ±13,5 hari dan gerbang QC/QA/Judgement 85 + panel eksternal,
rundown tanpa spare = risiko terbesar sprint saat ini, bukan teknis.
**Revisi wajib:** PM tulis rundown bertanggal dengan spare revisi eksplisit
(minimal 1 slot revisi pasca-QA dan 1 slot pasca-judgement), termasuk
milestone git+README dan verifikasi rules resmi browser-live.

### 8. STATUS.md mutakhir — FAIL (wajib revisi, ringan)
STATUS masih berbunyi fase 1 "berjalan"/"diluncurkan" (~13:54 WIB), belum
mencatat hasil 3 divisi, contract ID testnet, maupun bahwa QC/QA/Judgement/
panel adalah langkah berikutnya. PM perbarui log STATUS saat menutup fase 1
agar status tidak menyesatkan pembaca berikutnya.

## Kesimpulan QA

Fase 1 lolos secara teknis dengan bukti on-chain yang bisa direproduksi
siapa pun dari contract ID + tx hash di atas. Dua FAIL administratif
(item 7–8) tidak membatalkan hasil teknis, tapi menurut gerbang STATUS
sendiri wajib direvisi sebelum laporan ke Naufal. Sesudah rundown +
STATUS diperbarui, QA menilai sprint layak lanjut ke fase build escrow
sesuai INTERFACE.md (dengan 3 pembekuan minor item 6).
