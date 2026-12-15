# Family SafeWord Vault — Kontrak Core (kill-gate 72 jam)

Tanggal: 16 Des 2026 (~03:48–04:05 WIB). Divisi Core Contract → PM.
Keputusan Naufal 16 Des 2026 03:47 WIB: "Gas gabung Family SafeWord Vault,
kill-gate 72 jam", batas 19 Des 03:47 WIB.

Kontrak baru terpisah di `contracts/family-vault/` (Soroban, soroban-sdk
30.0.0 sama dengan workspace). Kontrak escrow lama dan buktinya tidak
disentuh. Semua testnet, tanpa belanja, secret di luar repo (identitas CLI
di `~/.config/stellar-hacks/`, mode 600, tidak dicetak).

## Pertahanan: jujur soal safeword

Pertahanan utama adalah **delay wajib + veto guardian + persetujuan 2-of-3**.
Safeword hanya lapisan tambahan berupa shared secret: siapa pun yang
mengetahuinya lolos cek itu, jadi safeword **bukan bukti identitas** dan
tidak boleh dijual sebagai bukti identitas. Alur cair: satu guardian
meminta (safeword + cap darurat), guardian kedua menyetujui, delay penuh
lewat tanpa veto guardian mana pun, baru siapa pun bisa mengeksekusi ke
recipient yang tercatat saat request. Veto bersifat permanen.

## Interface (persis beku dari PM)

| Fungsi | Keterangan |
|---|---|
| `__constructor(xlm_token, usdc_token)` | Allowlist token imutabel, pola + konstanta testnet sama dengan escrow (XLM SAC `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`, USDC SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`). Pilihan dicatat: allowlist constructor, bukan validasi SAC bebas. Tidak ada setter/admin. |
| `create_vault(owner, guardians, token, safeword_hash, emergency_cap, delay_secs) -> u64` | Owner auth; guardians tepat 3 unik; token allowlist; cap > 0. Safeword asli tidak pernah ke chain, hanya hash sha256-nya. |
| `fund(vault_id, from, amount)` | `from` auth, transfer token ke kontrak, saldo tercatat bertambah. |
| `request_release(vault_id, requester, recipient, amount, safeword) -> u64` | Requester harus guardian + auth; `sha256(safeword) == safeword_hash`; `0 < amount <= emergency_cap`; `amount <= saldo tercatat`; `execute_after = ledger timestamp + delay_secs`; status Pending; approvals awal berisi requester. |
| `approve(vault_id, request_id, guardian)` | Guardian auth, unik per guardian, hanya Pending. Requester sudah terhitung approval pertama. |
| `veto(vault_id, request_id, guardian)` | Guardian auth, hanya Pending → Vetoed permanen. |
| `execute(vault_id, request_id)` | Siapa pun; hanya Pending; timestamp >= execute_after; approvals >= 2; saldo tercatat cukup (dicek ulang); status Executed + debit saldo sebelum transfer ke recipient tercatat. Anti double-execute. |
| `get_vault(vault_id)`, `get_request(vault_id, request_id)`, `vault_count()` | Baca publik. Struct `Vault {owner, guardians, token, safeword_hash, emergency_cap, delay_secs, balance, request_count, created_at}`, `ReleaseRequest {requester, recipient, amount, execute_after, status, approvals, created_at, vetoed_by}`, status `Pending/Vetoed/Executed`. |
| `extend_vault_ttl(vault_id)` | Keeper permissionless (pola escrow): extend instance + vault + semua request, threshold 518400 / extend_to 1036800 ledger. Mutasi juga meng-extend entry yang disentuh. |
| `get_token_allowlist() -> (Address, Address)` | Baca allowlist untuk verifikasi frontend. |

Events tiap transisi, topics `("vault", <nama>, vault_id[, request_id])`:
`VaultCreated`, `VaultFunded`, `ReleaseRequested`, `ReleaseApproved`,
`ReleaseVetoed`, `ReleaseExecuted`.

Error berkode stabil: `VaultNotFound=1, RequestNotFound=2, Unauthorized=3`
(bukan guardian), `InvalidGuardians=4, InvalidAmount=5, ExceedsCap=6,
InsufficientBalance=7, InvalidSafeword=8, InvalidStatus=9,
DelayNotElapsed=10, InsufficientApprovals=11, AlreadyApproved=12,
TokenNotAllowed=13, Overflow=14`.

Catatan desain: `delay_secs` tidak diberi minimum oleh kontrak (demo smoke
memakai 60 detik berlabel demo; keluarga produksi harus memakai jam/hari —
frontend wajib menegakkan pilihan aman). Request Pending bersamaan tidak
me-reserve saldo; `execute` mengecek ulang saldo tercatat sehingga tidak
bisa overdraw (request yang kalah tetap Pending dan bisa di-veto).

## Unit test

`cargo test` di `contracts/family-vault/`: **15/15 hijau, 0 warning**.
Cakupan: happy path delay+2-of-3+execute+akuntansi; veto permanen; bukan
guardian (request/approve/veto, owner bukan guardian otomatis); safeword
salah; over-cap; over-balance; amount nol; execute sebelum delay; execute
1 approval; veto lalu execute; double execute; guardian duplikat dan
jumlah bukan 3; token di luar allowlist; cap nol; approve duplikat;
state terminal tertutup; request bersamaan tidak overdraw; id tidak ada;
rilis kedua sesudah top-up; extend TTL permissionless + event.

## Deploy + smoke testnet (CLI, terbukti)

- Contract ID: `CB4YFKQIW4LNKT6TBB2LSXQDNJWCZGTBAVGZR2G7OAPJ5DYAEPRZ7S4H`
- WASM hash: `65cc45328b551ce37fcc63f40905ff7108a4c127d12cbc40f77e890420a315bd`
  (16.380 byte teroptimasi, 12 fungsi terekspos)
- Explorer: https://stellar.expert/explorer/testnet/contract/CB4YFKQIW4LNKT6TBB2LSXQDNJWCZGTBAVGZR2G7OAPJ5DYAEPRZ7S4H
- Akun smoke (publik, Friendbot testnet): owner
  `GAY7XDF66EBNJZRZ3QTGPMQ5NPJ6JN54NIF5S2L6Q75DNL6BBDYSFWVP`, guardian
  `GAPCI73NCI5Q5F5LSRJKB5LC3N74BF3ERADXQYZH5SPOUJM6K37E5VXT`,
  `GAUV5XY4TBBYBP2OKM5MMWOMNIDA4HF7MNXEGWU5FKZXWIHYY46VIDQP`,
  `GBTY6KH5QZR2QZ3K6ZYCLFBCTG3NCVF6HGZWJFVUEFISAC4PT3VF7R4B`, recipient
  `GDFU2ZDB6J57SDRBEPGWUWMSLDTWN63TNLRW6DYGGCST7OGWAQMTR5NS`.
- Vault 0: XLM SAC, cap 2 XLM, delay 60 detik **mode demo berlabel**,
  safeword demo (hash `b3c604a85334e1737ccb7b559b76c672518055c2ba9139a5c9d755f7cf37b6a8`).
  `get_token_allowlist()` live persis konstanta di atas.

| Langkah | Tx hash | Ledger | Hasil |
|---|---|---|---|
| Upload WASM | `2ab3856b655f0ef61cce2cfcd67ffea74999358964a343030f061139d130136e` | 6268884 | SUCCESS |
| Deploy | `24d32d25184ae6be73ddedcf753d59bb336fbc38d3a2963753be6e2981a86994` | 6268886 | SUCCESS |
| create_vault (vault 0) | `8609c762295f7b47a30bd4422cf3bd10c1b26d2636e0dc1f7f41550b33967e46` | 6268892 | SUCCESS |
| fund 5 XLM | `82807b2566af3a86e0e8822cf909d0b4ca0c43b4bd128983a7339059ef7573a0` | 6268894 | SUCCESS |
| request 1 XLM (guardian 1) | `062eaddd342b9964e1755c62dda34527ddd225fd9c2db825ae72f474f4cae456` | 6268918 | SUCCESS, execute_after = created_at + 60 |
| approve (guardian 2) | `11ab2272fe073fdda55e011331e4c9649b936326910cf58dfb06dda4d54e8e51` | 6268921 | SUCCESS, approvals = 2 |
| execute sesudah delay | `05435197881be9f0209d55b4886f50281e3e05b4a9e359b29482afb9ecb5211a` | 6268939 | SUCCESS, 1 XLM ke recipient, saldo vault 4 XLM |
| request 0,5 XLM (request 1) | `2f74928b24e1e830e13353ee4d5b08252ff7d23f7728be7e9910111b98711232` | 6268942 | SUCCESS |
| veto (guardian 3) | `ba755940162420a66999725f849bcbad106a4e16596967921c434512675ecd16` | 6268944 | SUCCESS |

Negatif live (simulasi ditolak, tidak ada tx terkirim): request 3 XLM >
cap 2 XLM → `Error(Contract, #6)` ExceedsCap; safeword salah → `#8`
InvalidSafeword; execute sebelum delay → `#10` DelayNotElapsed; double
execute → `#9` InvalidStatus; execute sesudah veto → `#9` InvalidStatus.

Verifikasi akhir live: `get_vault(0)` balance `40000000` stroop (4 XLM),
request_count 2; `get_request(0,0)` Executed dengan 2 approvals;
`get_request(0,1)` Vetoed oleh guardian 3; `vault_count()` = 1; saldo
Horizon recipient 10.001,0000000 XLM (10.000 Friendbot + 1 XLM rilis).
Kesembilan tx di atas diverifikasi `SUCCESS` via RPC `getTransaction`.

Yang belum dibuktikan di sini (jangan diklaim): alur Freighter/frontend
(divisi frontend, kill-gate mensyaratkan tx via Freighter), USDC di vault
(allowlist saja), delay produksi jam/hari, pengguna nyata.

## Reproduksi

```bash
export PATH="$HOME/.cargo/bin:$HOME/.local/bin:$PATH"
cd contracts/family-vault && cargo test && stellar contract build
# deploy (RPC forwarder lokal bila proxy egress, lihat docs/toolchain-deploy.md):
stellar --config-dir ~/.config/stellar-hacks contract deploy \
  --wasm target/wasm32v1-none/release/family_safeword_vault.wasm \
  --source deployer --rpc-url http://127.0.0.1:18080 \
  --network-passphrase 'Test SDF Network ; September 2015' \
  --alias family-vault -- \
  --xlm_token CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC \
  --usdc_token CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA
```

## Risiko

- Safeword bocor = lapisan itu hilang; delay+veto+2-of-3 tetap berdiri.
  Frontend tidak boleh memasarkan safeword sebagai bukti identitas.
- `delay_secs` kecil/nol melemahkan pertahanan utama; kontrak tidak
  menegakkan minimum demi demo — frontend wajib default aman (jam/hari).
- Guardian kehilangan key = 2-of-3 masih jalan; dua guardian hilang =
  dana terkunci (tidak ada admin/recovery di v1, disengaja).
- Testnet bisa di-reset SDF; deploy ulang dari source adalah pemulihan.
- TTL: entry bisa terarsip bila tidak ada mutasi/keeper ~60 hari;
  `extend_vault_ttl` permissionless adalah jalur keeper.
