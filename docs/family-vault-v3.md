# Family SafeWord Vault v3 — tutup M1 (griefing liveness rotasi)

Tanggal: 16 Des 2026. Divisi Kontrak → PM. Persetujuan Naufal 16 Des 2026
09:59 WIB. Objek: temuan Medium M1 di `docs/family-v2-qc-qa.md` — proposal
rotasi yang belum disetujui / sudah kedaluwarsa tetap memblokir
`request_release` di v2, dan hanya owner yang bisa membatalkannya, sehingga
satu guardian griefing atau owner jahat yang spam proposal bisa menahan
rilis darurat tanpa batas waktu.

Kontrak v3 adalah **deploy baru** dari crate yang sama
(`contracts/family-vault/`). Kontrak v1
`CB4YFKQIW4LNKT6TBB2LSXQDNJWCZGTBAVGZR2G7OAPJ5DYAEPRZ7S4H` dan v2
`CAARZDP6Q5XUUM56ZU72LZTAGATW3B3TAWDA67DHWT63QLKJRYCJVDCH` **tidak
disentuh** (terverifikasi sesudah deploy v3: `vault_count()` v1 = 2,
v2 = 1, state lama utuh). Frontend live masih menunjuk v1; memindahkan
frontend ke v3 = pekerjaan divisi frontend + E2E Freighter ulang,
**belum dilakukan dan tidak diklaim di sini**. Scope v3 hanya M1;
temuan Low L1 (delay tanpa batas atas), L2 (owner boleh jadi guardian),
L3 (muxed belum terbukti), L4 (`period_spent` tanpa checked_add) dari
QC v2 **tidak** diubah di v3.

## Contract ID v3 (testnet)

- Contract: `CD6NFUI6NXKPTKR5XCIKQRS3RLK57JQZHF4RUPEX6VQ6MT6HJG5CM7ZD`
- Explorer: https://stellar.expert/explorer/testnet/contract/CD6NFUI6NXKPTKR5XCIKQRS3RLK57JQZHF4RUPEX6VQ6MT6HJG5CM7ZD
- WASM hash: `e3e30fe8f6d009989617b8bbeb0c2c90bd271882d2b29f9da5f6e5cbe5806960`
  (32.071 byte teroptimasi, 19 fungsi terekspos)
- Upload WASM tx: `b14eec5d5dacba0e568a3d79d2f5d6a1f99aed3dd5df3ac026b22e6411456021`
- Deploy tx: `f8cb4497f6136eb855ccc18d51c8431c699c61c64c8066f568629a713a7fd811`
  (ledger 6273295, RPC `getTransaction` = SUCCESS)
- Allowlist constructor sama persis v1/v2: XLM SAC
  `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`, USDC SAC
  `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`
  (terbaca live via `get_token_allowlist()`).

## Perubahan persis (interface untuk frontend)

Satu variabel: proposal rotasi kedaluwarsa tidak lagi memblokir apa pun.

| Perubahan | Mekanisme persis |
|---|---|
| Auto-expire di `request_release` | Hanya proposal **hidup** (`now <= expires_at`) yang menolak dengan `RotationPending=23`. Proposal kedaluwarsa (`now > expires_at`) di-auto-clear atomik dalam tx yang sama yang membuat request (pola sama dengan auto-expire request C5); event `RotationExpired` diterbitkan sebelum `ReleaseRequested`. Bila cek lain di tx itu gagal, seluruh tx rollback dan proposal tetap tersimpan (bisa dibersihkan siapa pun via `expire_rotation`). |
| Fungsi baru `expire_rotation(vault_id)` | **Permissionless**, tanpa argumen caller/auth — siapa pun boleh membayar fee untuk membersihkan proposal kedaluwarsa, tanpa owner dan tanpa request. Proposal hidup tidak bisa di-expire: `now <= expires_at` → error baru `RotationNotExpired=28`. Tanpa proposal → `NoRotationPending=24` (sama seperti approve/execute/cancel). Vault tidak ada → `VaultNotFound=1`. |
| Event baru `RotationExpired` | Topics `("vault", "RotationExpired", vault_id)`, field `old_guardian`, `new_guardian`. Diterbitkan di tiga jalur pembersihan: `expire_rotation`, auto-expire di `request_release`, dan `propose_rotation` yang mengganti proposal kedaluwarsa (di v2 penggantian itu senyap). |
| Error baru | `RotationNotExpired=28`. Error 1–27 tidak berubah nomor maupun artinya. |

Tidak berubah: semua signature fungsi v2, struct `Vault`/`ReleaseRequest`/
`RotationProposal`, expiry proposal 7 hari (`expires_at = created_at +
604800`, batas konsisten: di `now == expires_at` proposal masih hidup —
approve/execute masih boleh, expire/auto-clear belum), eksklusivitas
rotasi↔request untuk proposal hidup, `cancel_rotation` tetap satu-satunya
cara menghentikan rotasi hidup dan tetap hanya owner.

Catatan frontend: jalur pemulihan tercepat sesudah expiry adalah langsung
`request_release` (auto-clear atomik, tidak ada jendela balapan);
`expire_rotation` terpisah berguna untuk membersihkan state/UI lebih dulu
tapi membuka jendela bagi griefer mengajukan proposal baru sebelum
request guardian masuk. UI sebaiknya menampilkan proposal kedaluwarsa
sebagai "kedaluwarsa — tidak memblokir rilis", bukan "rotasi pending".

## Unit test

`cargo test` di `contracts/family-vault/`: **28/28 hijau** (25 test v2
tanpa perubahan + 3 regresi M1):

- `m1_expired_unapproved_rotation_auto_cleared_by_request_release` —
  owner mengajukan rotasi tanpa approval: request ditolak `#23` selama
  hidup termasuk tepat di `expires_at`; 1 detik sesudah expiry request
  guardian berhasil **tanpa cancel owner**, proposal ter-clear atomik,
  lalu approve + delay + execute cair normal.
- `m1_expire_rotation_permissionless` — tanpa proposal `#24`, vault 99
  `#1`, proposal hidup (termasuk batas `expires_at`) `#28`; sesudah
  expiry siapa pun membersihkan tanpa argumen caller, expire kedua
  `#24`, request langsung bisa lagi.
- `m1_expired_approved_rotation_cannot_block_or_execute` — proposal
  dengan 2 approval penuh sesudah expiry: `execute_rotation` `#27`,
  request auto-clear berhasil, set guardian dan accept 3/3 tidak berubah.

## Smoke CLI testnet (terbukti live)

Vault 0 v3 = **mode DEMO berlabel** (`demo_mode=true`, delay 60 detik,
cap 2 XLM, safeword demo + salt demo dinyatakan publik), owner/guardian/
recipient akun smoke yang sama dengan v1/v2. Negatif = simulasi ditolak,
0 tx terkirim. **Batas jujur:** jalur sukses expire/auto-expire tidak
bisa di-smoke live karena expiry proposal 7 hari dan testnet tidak bisa
time-travel — jalur itu terbukti unit test di atas; yang terbukti live
adalah interface baru, penolakan-penolakannya, dan jalur rilis normal
tidak regresi (kelas batas yang sama dengan expiry request C5 di v2).

| Langkah | Tx hash / hasil |
|---|---|
| `expire_rotation` vault 99 (sim) | `Error(Contract, #1)` VaultNotFound ✓ |
| create_vault demo vault 0 | `7653bd7267f27dfb93dafd9b318b95aa70c8ac4d57a863ff688acd9de4c78440`, event `demo_mode: true` |
| `expire_rotation` tanpa proposal (sim) | `#24` NoRotationPending ✓ |
| accept guardian 1/2/3 | `e154e3723599bd07f811030dd0894f4a7781e46caaab5c19aa370a914358bf61`, `c15cc83a05147537f6683c7028d611b72b04ff028956889dbb4ecb8a27eb5510`, `22132bb0ab43cab0416fa780b5b6b0c0722d23a6d882cd1d07d720a33e62c3e5` |
| fund 5 XLM | `a36587e21c5a85714f8cc9132f004c5b78d0257329e0fe77438d60d6f7c35adb` |
| owner propose rotasi g3→recipient, tanpa approval (grief M1) | `68fb650a1a615858a7b50671a2777da33f7fc10f57a15fdfcae087f05aed196f` (ledger 6273313 SUCCESS) |
| request saat proposal hidup (sim) | `#23` RotationPending ✓ (blokir hidup tetap) |
| `expire_rotation` proposal hidup oleh non-owner (sim) | `#28` RotationNotExpired ✓ (rotasi hidup tidak bisa di-expire) |
| owner cancel rotasi | `d38160d09f34c796c19dc7aecc34eda0d7035df2b3c51621517b876a9960865d` |
| request 1 XLM (g1, safeword tersalt) | `192d35b5d1374a5acd57349d2c259d221440f27195610dd050d5e7dbeda93570` |
| approve g2 | `1b25e18977cd573f22e3519fccda04acd3bf8b7c1ab52b9fad284f126c2bc0ed` |
| execute sebelum delay (sim) | `#10` DelayNotElapsed |
| execute sesudah 65 dtk, permissionless oleh recipient | `4e0e37acdc6f5596f746dcf0dabad98a252b26c32a891d78f39ba76774428c3b` (ledger 6273336 SUCCESS), saldo vault 5→4 XLM |

State akhir terbaca live: vault 0 balance `40000000` stroop,
`demo_mode: true`, `accepted_guardians` 3/3, `active_request: null`,
`rotation: []`, `executed_releases: [{amount: 10000000}]`, request 0
`Executed` 2 approval, `expires_at = execute_after + 604800`.

## Batas klaim (jangan dilampaui)

- **M1 tertutup sebatas ini:** proposal kedaluwarsa tidak lagi memblokir
  rilis dan tidak butuh owner untuk dibersihkan. Proposal **hidup**
  tanpa approval tetap memblokir rilis sampai kedaluwarsa — maksimum
  7 hari per proposal. Griefer yang mengajukan proposal baru tepat
  sesudah expiry, sebelum request guardian masuk, bisa memperpanjang
  blokir 7 hari lagi; auto-clear atomik di `request_release` membuat
  jendela balapan itu sekecil satu tx guardian yang dikirim tepat
  sesudah expiry, tapi tidak menghapusnya secara matematis. Owner jahat
  tetap bisa membatalkan rotasi sah (cancel) — itu penyeimbang anti-
  kolusi yang disengaja, bukan bug.
- **Belum terbukti:** frontend/Freighter di atas v3 (frontend live masih
  v1), jalur sukses `expire_rotation`/auto-expire live (7 hari, unit
  test saja), vault non-demo delay jam/hari end-to-end, USDC di vault
  v3 (allowlist saja), pengguna nyata, mainnet. Skor panel/judgement
  tidak naik hanya karena dokumen ini.
- Batas v2 yang tidak berubah: safeword plaintext publik sesudah request
  pertama dan bukan bukti identitas; dua kunci guardian hilang = dana
  terkunci permanen; dua guardian berkolusi bisa cair sampai cap/24 jam
  dan merotasi guardian ketiga bila owner tidak membatalkan dalam
  jendela delay; cap/delay raksasa diterima kontrak (L1 belum ditutup);
  owner boleh menjadi guardian (L2, belum dinyatakan di UI).
- Testnet bisa di-reset SDF; deploy ulang dari source = pemulihan.

## Reproduksi

```bash
export PATH="$HOME/.cargo/bin:$HOME/.local/bin:$PATH"
cd contracts/family-vault && cargo test && stellar contract build
stellar --config-dir ~/.config/stellar-hacks contract deploy \
  --wasm target/wasm32v1-none/release/family_safeword_vault.wasm \
  --source deployer --rpc-url http://127.0.0.1:18080 \
  --network-passphrase 'Test SDF Network ; September 2015' \
  --alias family-vault-v3 -- \
  --xlm_token CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC \
  --usdc_token CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA
# expire proposal basi: contract invoke ... -- expire_rotation --vault_id <id>
```
