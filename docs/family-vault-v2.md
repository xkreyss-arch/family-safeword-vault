# Family SafeWord Vault v2 — revisi kontrak C1–C8

Tanggal: 16 Des 2026. Divisi Core Contract → PM. Perintah Naufal 16 Des 2026
07:05 WIB: perbaiki alasan dua model panel NO (Groq 62: Code 12, rotasi
hilang; Kilo Nemotron 75: delay floor kontrak + salt hash safeword), revisi
temuan QC C1–C8 (`docs/family-qc.md`) sejauh aman.

Kontrak v2 adalah **deploy baru** dari crate yang sama
(`contracts/family-vault/`). Kontrak v1
`CB4YFKQIW4LNKT6TBB2LSXQDNJWCZGTBAVGZR2G7OAPJ5DYAEPRZ7S4H` **tidak disentuh**
dan tetap fallback bukti kill-gate (terverifikasi sesudah deploy v2:
`vault_count()` v1 = 2, state lama utuh). Frontend live masih menunjuk v1;
memindahkan frontend ke v2 = pekerjaan divisi frontend + E2E Freighter ulang,
**belum dilakukan dan tidak diklaim di sini**.

## Contract ID v2 (testnet)

- Contract: `CAARZDP6Q5XUUM56ZU72LZTAGATW3B3TAWDA67DHWT63QLKJRYCJVDCH`
- Explorer: https://stellar.expert/explorer/testnet/contract/CAARZDP6Q5XUUM56ZU72LZTAGATW3B3TAWDA67DHWT63QLKJRYCJVDCH
- WASM hash: `1519ebc38210358ba059ec2f0bb498b140a55e0f896f8682de23d2c228bce983`
  (30.588 byte teroptimasi, 18 fungsi terekspos)
- Upload WASM tx: `cb7f141df2bd17fbab6de63b91eb091841df0bfc1639ca3c403ce75f177dd422`
- Deploy tx: `3b448480f702863afbf225209123d304413e2a6a956f74863a5b6bd434129dbf`
  (ledger 6271220, RPC `getTransaction` = SUCCESS)
- Allowlist constructor sama persis v1: XLM SAC
  `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`, USDC SAC
  `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`
  (terbaca live via `get_token_allowlist()`).

## C1–C8: yang berubah persis

| # | Perbaikan | Mekanisme persis | Error baru |
|---|---|---|---|
| C1 | Cap kumulatif anti-salami | `emergency_cap` juga cap kumulatif rolling 24 jam: total executed dalam `(now-86400, now]` + request baru ≤ cap, dicek di `request_release` dan ulang di `execute`. Record executed di-prune tiap request/execute. | `ExceedsPeriodCap=16` |
| C2 | Rotasi guardian/recovery | `propose_rotation` (owner/guardian) → kedua guardian **selain** yang diganti wajib `approve_rotation` (yang diganti tidak bisa memblokir pemecatannya sendiri = jalan keluar veto-griefing) → `execute_rotation` permissionless sesudah delay vault. Owner bisa `cancel_rotation` (satu-satunya kuasa owner; owner tidak bisa rotasi/cairkan sendiri). Proposal kedaluwarsa 7 hari. Rotasi dan request saling eksklusif (tidak ada rotasi saat request Pending, tidak ada request saat rotasi pending) agar set guardian tidak berubah di tengah request. | `RotationPending=23`, `NoRotationPending=24`, `RotationNotReady=25`, `RotationExpired=27` |
| C3 | Accept peran guardian | `accept_guardian` per guardian (auth + membership). `fund` dan `request_release` ditolak sampai 3/3 accept. Guardian hasil rotasi wajib accept lagi sebelum fund/request lanjut. | `GuardiansNotAccepted=17`, `AlreadyAccepted=18` |
| C4 | Delay floor di kontrak + mode demo eksplisit | `create_vault(..., demo_mode)`: non-demo wajib `delay_secs >= 3600` **di kontrak** (pemanggil langsung tidak bisa bypass, delay 0 ditolak). Demo = `demo_mode=true` tersimpan di state + event `VaultCreated`, delay wajib tepat 60 detik, tidak bisa diubah sesudah create. Tidak ada jalur delay pendek lain. | `InvalidDelay=15` |
| C5 | Cooldown/expiry/satu-aktif | Maks 1 request Pending per vault (`active_request`); cooldown per-guardian 3600 detik (60 detik di mode demo berlabel); request kedaluwarsa 7 hari sesudah `execute_after` — approve/execute sesudah itu ditolak, `expire_request` permissionless, request baru meng-auto-expire yang basi. Veto tetap bisa selama Pending termasuk sesudah expiry (kill switch). | `ActiveRequestExists=19`, `RequestCooldown=20`, `RequestExpired=21` |
| C6 | Tolak alamat kontrak | Guardian, guardian hasil rotasi, dan recipient wajib alamat akun polos `G...`; alamat kontrak `C...` dan muxed `M...` ditolak (cek byte pertama strkey). Release tidak bisa lagi terperangkap di kontrak tanpa withdraw. | `InvalidAddress=22` |
| C7 | Salt safeword + komentar jujur | `create_vault` menerima `safeword_salt: BytesN<16>` (nol ditolak), hash tersimpan = `sha256(salt \|\| safeword)`, salt publik tersimpan on-chain. Komentar salah v1 ("safeword itself never touches the chain") dihapus; lib.rs kini menyatakan eksplisit: safeword plaintext di tx `request_release` pertama menjadi publik selamanya, salt hanya anti-rainbow-table/precompute lintas vault, **tidak** menghentikan brute-force offline safeword lemah. | `InvalidSafewordSalt=26` |
| C8 | TTL keeper terbatas | `extend_vault_ttl` kini instance + vault + request aktif saja (biaya terbatas, tidak mengiterasi riwayat); `extend_request_ttl_entry(vault_id, request_id)` permissionless untuk satu request bernama. Entry request terminal bisa terarsip bila tidak ada keeper; dana tidak terpengaruh. | — |

Interface berubah (frontend v2 wajib menyesuaikan): `create_vault` +2 argumen
(`safeword_salt`, `demo_mode`); fungsi baru `accept_guardian`,
`expire_request`, `propose_rotation`, `approve_rotation`, `cancel_rotation`,
`execute_rotation`, `extend_request_ttl_entry`; struct `Vault` +field
(`safeword_salt`, `demo_mode`, `accepted_guardians`, `active_request`,
`executed_releases`, `cooldowns`, `rotation` vec 0/1 — soroban contracttype
tidak mendukung `Option<struct>`), `ReleaseRequest` +`expires_at`, status
+`Expired`; event baru `GuardianAccepted`, `RequestExpired`,
`RotationProposed/Approved/Cancelled`, `GuardianRotated`. Error lama 1–14
tidak berubah nomornya.

## Unit test

`cargo test` di `contracts/family-vault/`: **25/25 hijau, 0 warning**
(15 test v1 disesuaikan interface + 10 test v2: `c1_…salami` termasuk batas
prune tepat 24 jam, `c2_…happy_recovery_and_reaccept`,
`c2_…negatives_cancel_and_expiry`, `c3_…accept_gate`, `c4_…delay_floor`,
`c5_…cooldown`, `c5_…expiry_auto_expire`, `c6_…contract_addresses`,
`c7_…salt`, `c8_…ttl_keeper`; test konkurensi v1 ditulis ulang jadi
satu-aktif C5). Catatan fixture: `Address::generate` testutils menghasilkan
alamat `C...`, jadi fixture memakai strkey `G...` tetap + entry akun/trustline
test SAC — persis alasan C6 tidak tertangkap test v1.

## Smoke CLI testnet (jalur berubah, terbukti)

Vault 0 v2 = **mode DEMO berlabel** (`demo_mode=true`, delay 60 detik, cap
2 XLM, safeword demo + salt demo dinyatakan publik), owner/guardian/recipient
akun smoke yang sama dengan v1. Negatif = simulasi ditolak, 0 tx terkirim.

| Langkah | Tx hash / hasil |
|---|---|
| create delay 0 non-demo (sim) | `Error(Contract, #15)` InvalidDelay ✓ C4 |
| create guardian alamat kontrak (sim) | `#22` InvalidAddress ✓ C6 |
| create_vault demo vault 0 | `df0cd14133cfe9e12222fc40b6330a3c456c6d7a049381129db13a446f65a42c`, event `demo_mode: true` |
| fund sebelum accept (sim) | `#17` GuardiansNotAccepted ✓ C3 |
| accept guardian 1/2/3 | `807ddc6411ed406397ef570759dee10f345705cf3ef1043ff48b438bfdae0ab7`, `5ced19e3c1cf8a296dbf3a428f90b7b039a2507217d5559dd82a148a765868ae`, `eee1b4b4d39507ebfa6a9a6a12b45444c6e5268246c9015cbe66487807594d00` |
| fund 5 XLM | `cc1854fd2186f73a93ccb3e8c64420d319c2901f8b81e1f2763c00e85b10deb2` |
| propose rotasi g3→recipient | `3752e25e8fccc40341c534b0cc5997723cbbf16b2fab8a33cf5f2b9087999d55` |
| approve rotasi oleh yang diganti (sim) | `#3` Unauthorized ✓ C2 |
| approve rotasi g1 + g2 | `392cb9ff6a710d87c24eaf919d7d06a5d121c124f5ffc0dacc24fa557cf3a99b`, `61a757467e29fe3605a6454ee16549d02b1b310f81a6c9a333804cc6654cc6e4` |
| execute rotasi sebelum delay (sim) | `#25` RotationNotReady ✓ C2 |
| execute rotasi sesudah 65 dtk | `af4563854335d8cbf838113a5c190f075a0e70b209868f5428544d6727f9c378` (ledger 6271267 SUCCESS) |
| fund sebelum guardian baru accept (sim) | `#17` ✓ C3 pasca-rotasi |
| accept guardian baru | `a23c5fb17c74d93e51ad10e4c1528f47712b99bc4213f51a1cb87dfb0fea8f34` |
| request 1 XLM (g1, safeword tersalt) | `abed14e94d736d883604517e0fc93efe6c3d62294c80632897cceda0d55a6755` ✓ C7 |
| approve g2 | `e8e30982c6f16036fbfa0476ddd88d2b05793abf704fa0803693f7ebd63e905b` |
| execute sebelum delay (sim) | `#10` DelayNotElapsed |
| execute sesudah 65 dtk | `21c160121320653e938b1654f287e32d82ba03fc5ae9cb57d65e20f36a0ec891` (ledger 6271296 SUCCESS), saldo vault 5→4 XLM |
| request 1,5 XLM (sim, 1+1,5 > cap 2) | `#16` ExceedsPeriodCap ✓ C1 anti-salami live |
| request 0,5 XLM (g2) lalu veto guardian baru | `7b46f03ce1ebedc5d3b18035e1974c5a11c7c675b75de2118f6a676c68ce2fbf`, `86f6e772894b809a4dafcb75b23516f11bd63a4b8f6c9124f219a0e874e12a9e` |
| re-request g2 seketika (sim) | `#20` RequestCooldown ✓ C5 |
| request recipient alamat kontrak (sim) | `#22` InvalidAddress ✓ C6 |
| extend_vault_ttl + extend_request_ttl_entry (`--send=yes`) | `0ef53749a53356a24d1cc5d52a835b4248b2895ea56197fbfb37f8d8161d5e79`, `9b350cb8eeb77600f0eaf579646562b6f4399e2f28a9cb3a35ab5970df29cc9d` ✓ C8 |

State akhir terbaca live: vault 0 balance `40000000` stroop, `demo_mode:
true`, guardians sesudah rotasi, `accepted_guardians` 3/3, `active_request:
null`, `executed_releases: [{amount: 10000000}]`, request 0 `Executed`
2 approval, request 1 `Vetoed` oleh guardian baru, `expires_at =
execute_after + 604800`. Kejujuran proses: percobaan smoke pertama gagal di
langkah request karena `xxd` tidak terpasang di VM (argumen safeword kosong,
CLI exit 2, 0 tx terkirim); jalur rotasi/accept dari percobaan itu tetap
valid dan dipakai, jalur request diulang bersih di percobaan kedua.

## Batas klaim (jangan dilampaui)

- **Belum terbukti:** frontend/Freighter di atas v2 (frontend live masih v1),
  vault non-demo delay jam/hari end-to-end (floor 3600 terbukti unit +
  penolakan live; cair delay produksi tidak di-smoke), USDC di vault v2
  (allowlist saja), pengguna nyata, mainnet. Skor panel/judgement tidak
  naik hanya karena dokumen ini — nilai ulang urusan Judgement/panel.
- Safeword tetap bukan bukti identitas dan plaintext-nya publik sesudah
  request pertama; salt tidak menyelamatkan safeword lemah dari brute-force
  offline sebelum request pertama. Pertahanan yang berdiri: 2-of-3 + delay
  floor + veto + cap per-request & per-24-jam.
- Rotasi menyelamatkan **satu** guardian hilang/griefing. Dua kunci guardian
  hilang = dana terkunci permanen (tanpa admin, disengaja). Dua guardian
  berkolusi tetap bisa mencairkan sampai cap per 24 jam dan merotasi
  guardian ketiga bila owner tidak membatalkan dalam jendela delay.
  Owner yang jahat/terkompromi bisa memblokir rotasi (cancel) tapi tidak
  bisa mencairkan atau merotasi sendiri.
- Cap adalah pilihan pembuat vault; cap raksasa tetap diterima kontrak
  (batas laju per 24 jam = cap itu sendiri). Cooldown bisa menahan retry
  sah guardian yang sama sampai 1 jam (guardian lain bisa request).
  Recipient muxed `M...` ditolak — penerima harus akun polos.
- Testnet bisa di-reset SDF; deploy ulang dari source = pemulihan.
  TTL: tanpa keeper/mutasi ~60 hari entry bisa terarsip; archive/restore
  belum dibuktikan live.

## Reproduksi

```bash
export PATH="$HOME/.cargo/bin:$HOME/.local/bin:$PATH"
cd contracts/family-vault && cargo test && stellar contract build
stellar --config-dir ~/.config/stellar-hacks contract deploy \
  --wasm target/wasm32v1-none/release/family_safeword_vault.wasm \
  --source deployer --rpc-url http://127.0.0.1:18080 \
  --network-passphrase 'Test SDF Network ; September 2015' \
  --alias family-vault-v2 -- \
  --xlm_token CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC \
  --usdc_token CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA
# create demo: --safeword_salt <16 byte hex> --delay_secs 60 --demo_mode true
# safeword_hash = sha256(salt_bytes || safeword_bytes)
```
