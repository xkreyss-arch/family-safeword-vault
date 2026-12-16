# Family SafeWord Vault v3 — QA fresh clone

Tanggal: 16 Des 2026 12:47 WIB. Divisi QA independen → PM Stellar.
Persetujuan Naufal 16 Des 2026 09:59 WIB mencakup QA fresh clone ini.
Objek: repo publik `xkreyss-arch/titiptuntas`, `main` commit
`c9efa261d322bbf263589f3342c6c87ec0910cfa` (`c9efa26`), kontrak v3
`CD6NFUI6NXKPTKR5XCIKQRS3RLK57JQZHF4RUPEX6VQ6MT6HJG5CM7ZD`, E2E vault 1.
Semua cek read-only/testnet: 0 transaksi terkirim, tanpa belanja, tanpa
mainnet, tanpa kirim luar/kontak, JejakPanen tidak disentuh, tidak ada
secret dicetak.

## Vonis: PASS (semua cek)

| Cek | Hasil persis |
|---|---|
| Fresh clone ke `/tmp/titiptuntas-qa-v3` | PASS — HEAD `c9efa261d322bbf263589f3342c6c87ec0910cfa`, working tree clone bersih sesudah semua cek |
| `cargo test` `contracts/family-vault` | PASS — **28 passed; 0 failed; 0 ignored** (+ doc-tests 0), termasuk 3 regresi M1 `m1_expired_unapproved_rotation_auto_cleared_by_request_release`, `m1_expire_rotation_permissionless`, `m1_expired_approved_rotation_cannot_block_or_execute` |
| `cargo test` `contracts/escrow` | PASS — **35/35**: unit 17 passed + `tests/qc_probe.rs` 18 passed; 0 failed, 0 ignored (+ doc-tests 0) |
| `stellar contract build` family-vault | PASS — WASM hash `e3e30fe8f6d009989617b8bbeb0c2c90bd271882d2b29f9da5f6e5cbe5806960`, **persis sama** dengan dokumen v3 (`docs/family-vault-v3.md`); 32.071 byte teroptimasi (asli 35.970), 20 fungsi terekspos termasuk `__constructor` dan `expire_rotation`. Toolchain: cargo/rustc 1.100.1, stellar 30.0.1 |
| `node --check docs/family.js` | PASS — exit 0, tanpa error sintaks (node v24.22.1) |
| `node scripts/family-v2-e2e/probe-readonly.cjs` (dari clone) | PASS — `PROBE PASS (read-only, 0 transactions sent)`; `vault_count = 2`; vault 0 DEMO, accept 3/3, rotasi kosong, saldo 4 XLM, catatan kumulatif 1 XLM, req0 Executed (2 approval); simulasi negatif persis: delay #15 ×3, salt nol #26, guardian=kontrak #22, accept ulang #18, approve rotasi tanpa proposal #24, `expire_rotation` tanpa proposal #24, `expire_rotation` vault 99 #1; create delay 3600 simulasi OK |
| `node scripts/family-v2-e2e/render-probe.cjs` (dari clone) | PASS — `RENDER PROBE PASS (read-only, no wallet, 0 transactions sent)`; allowlist terverifikasi XLM+USDC, vault terdaftar 2; detail render label MODE DEMO, accept 3/3, cap kumulatif + sisa kuota 24 jam, panel rotasi kosong, Executed, contract ID v3 |
| Secret scan clone (82 file ter-track) | PASS — 0 hit pola secret Stellar `S`+55 base32, 0 PEM private key, 0 token GitHub, 0 AWS key, 0 nama file sensitif (`.env`/`*.key`/`*.pem`/`*.pfx`/`*.keystore`/`*.seed`). Satu hit pola assignment generik di `docs/vendor/freighter-api.min.js` adalah false positive enum `PASSWORD: "CONFIRM_PASS…"` (16 char), bukan kredensial |
| README badge/CI | PASS — tidak ada badge/shields/actions-badge URL; README baris 3–8 jujur: workflow belum ter-publish (token tanpa scope `workflow`), badge URL 404 sehingga badge **dihapus**, restore hanya sesudah CI publik hijau pertama. Tidak ada klaim CI hijau palsu |
| GitHub Pages `family.html` | PASS — HTTP 200, 16.273 byte, sha256 `24fa7877ee83edab8e8b4e0351c1a52812fded897b6f8fd3d4aa45652d1d1c62`, **byte-identik** dengan `docs/family.html` di clone `c9efa26` |
| GitHub Pages `family.js` | PASS — HTTP 200, 61.495 byte, sha256 `1c51e7b33b70f102a9d3f03852c6a9ad0ef80bd0fed44f4876a04de0b67bac15`, **byte-identik** dengan clone; `CONTRACT_ID` menunjuk v3 `CD6NFUI6NXKPTKR5XCIKQRS3RLK57JQZHF4RUPEX6VQ6MT6HJG5CM7ZD` (ID v1/v2 dan SAC XLM/USDC juga ada sebagai konstanta bukti/allowlist) |
| On-chain v3 via RPC testnet read-only (simulasi, 0 tx) | PASS — `vault_count() = 2`; vault 1 `balance = 35000000` stroops = **3,5 XLM persis**, `demo_mode = true`, `delay_secs = 60`, `request_count = 4`, rotasi pending 0; vault 0 saldo `40000000` stroops = 4 XLM |

## Catatan metode (transparansi)

- Percobaan pertama `cargo test` family-vault gagal link karena `/tmp`
  adalah tmpfs 512 MB dan `target/` di dalam clone mengisinya
  (`No space left on device`) — kegagalan environment, bukan kode.
  `target/` dihapus, lalu semua build/test diulang dengan
  `CARGO_TARGET_DIR` di luar clone (`~/.cache/qa-v3-target/…`); source
  tetap fresh clone `c9efa26` tanpa perubahan (clone bersih di akhir).
- Pages sudah ter-rebuild ke `c9efa26` saat dicek (byte-identik di atas);
  tidak perlu retry.
- QA ini memverifikasi klaim yang ada; tidak mengulang E2E Freighter
  vault 1 dan tidak menilai ulang temuan Low L1–L4 yang memang tidak
  diubah di v3.
