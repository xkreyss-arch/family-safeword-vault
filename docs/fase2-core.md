# Fase 2 — Core Contract TitipTuntas (bukti)

Tanggal: 15 Des 2026 malam WIB. Persetujuan Naufal 19:26 WIB: "Boleh, lanjutkan fase 2 Stellar di workspace itu". Implementasi persis `INTERFACE.md` beku (tidak diubah). Testnet saja, tanpa belanja/mainnet/frontend.

## Kontrak

- Source: `contracts/escrow/` (`src/lib.rs`, `src/test.rs`, soroban-sdk 30.0.0, Stellar CLI 30.0.1).
- Fungsi terekspos hasil build: 17 = `__constructor` + 16 publik (`create_escrow`, `accept_escrow`, `fund_escrow`, `submit_milestone`, `approve_milestone`, `claim_timeout`, `dispute_milestone`, `resolve_dispute`, `claim_dispute_fallback`, `refund_expired`, `cancel_escrow`, `extend_escrow_ttl`, `get_escrow`, `get_milestone`, `escrow_count`, `get_token_allowlist`). **Tidak ada admin/pause/withdraw/setter** (M-4 terbukti dari daftar fungsi).
- Event `#[contractevent]` topik `("escrow", <nama>, escrow_id[, milestone_idx])`, 10 event sesuai INTERFACE §4.
- TTL 518.400 / 1.036.800 ledger di semua mutasi + `extend_escrow_ttl` permissionless.
- Error 1–22 persis INTERFACE §6.

## Unit test

Perintah: `cd contracts/escrow && cargo test` → **17 passed, 0 failed**, 0 warning.

Cakupan INTERFACE §7: happy penuh approve; batas simetris timeout/dispute; resolve 70/30 + 0/100 + 100/0 + pembulatan ganjil; refund batas; multi-milestone/multi-escrow + konservasi; **C-1** drain refund tak-terdanai (korban terdanai utuh), cancel→refund error, refund sebagian→cancel sisa persis, double-release semua jalur; **H-1** fallback 50/50 ganjil oleh permissionless sesudah 14 hari + batas detiknya; **H-2** fund sebelum accept, accept salah pihak/hash, token luar allowlist (termasuk SAC mock ketiga), kedua token allowlist sah; **H-3** orang asing di semua mutator; **H-4** konstanta TTL + extend permissionless; **M-1** Completed lewat tiap jalur terminal; **M-2** akuntansi semua jalur termasuk cancel dua jalur; **M-3/L-1/L-2** batas deadline/review/amount/20 milestone/cap total + nilai tepat batas sah; **L-3** baca ID tak-ada error berkode; auth tree eksplisit `mock_auths` + tanpa auth gagal.

## Deploy testnet

Derivasi SAC diverifikasi sebelum deploy dan cocok persis INTERFACE §2:
`stellar contract id asset --asset native --network testnet` → `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`;
`--asset USDC:GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5` → `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`.

- Contract ID: `CD3N653PHBSCWWR7Y74IN6XYSUOJEL4QQHCVXRDB3OR4FEUXWAPWHRQV`
- Explorer: https://stellar.expert/explorer/testnet/contract/CD3N653PHBSCWWR7Y74IN6XYSUOJEL4QQHCVXRDB3OR4FEUXWAPWHRQV
- WASM hash: `22223bb515c4face3fc32542c34cb4314a58c5d0623597ac6e6561e93c89f682` (22 KB teroptimasi)
- Tx upload WASM: `892b2a7f870677c3f244b9d355b995bd54bf2c139a24b7347b1c7f2c74a7d77a`
- Tx deploy (constructor allowlist XLM+USDC): `9f194c79d016c583bee24c7fc5460e89b63e3582ed26f525ef0b03b240ad0a50`
- `get_token_allowlist()` live: `["CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC","CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA"]` — persis konstanta INTERFACE §2.
- Deployer publik `GBTY6KH5QZR2QZ3K6ZYCLFBCTG3NCVF6HGZWJFVUEFISAC4PT3VF7R4B`, saldo akhir 9.954,5437637 XLM testnet (upload WASM mendominasi rent). Secret mode 600 di `~/.config/stellar-hacks/identity/`, di luar repo, tidak dicetak.
- RPC lewat forwarder lokal `scripts/rpc_fwd.py` (proxy egress mesin), penandatanganan lokal.

## Smoke 3 akun (scripts/smoke-testnet.sh, exit 0)

Akun publik: klien `GAY7XDF66EBNJZRZ3QTGPMQ5NPJ6JN54NIF5S2L6Q75DNL6BBDYSFWVP`, freelancer `GAPCI73NCI5Q5F5LSRJKB5LC3N74BF3ERADXQYZH5SPOUJM6K37E5VXT`, arbiter `GAUV5XY4TBBYBP2OKM5MMWOMNIDA4HF7MNXEGWU5FKZXWIHYY46VIDQP` (masing-masing Friendbot 10.000 XLM testnet).

Escrow 0 (total 3 XLM; milestone 0 = 1 XLM review 3.600 dtk, milestone 1 = 2 XLM review demo 60 dtk):

| Langkah | Tx hash |
|---|---|
| create | `3b776fa54d22181726a7185167944b9e23ddf5bf659a5d23248d96cc31382291` |
| accept (terms_hash cocok) | `7e67a64e5503cd0543e80a6bbad16cd58180b94f66ca54182d1c27da3cae19c1` |
| fund | `0345e8dfe68a15254cc24d4f394af66b9dfbfdedf35f9b61025b463b2baa6b60` |
| submit m0 | `ee0994d7bf9d3d8c1ec66f81f69f6f6b770f6cd6248e153400674960365c852b` |
| approve m0 (1 XLM ke freelancer) | `2777009386d04249c4a39371f3254679b4eb05cbc4fba19c8216aa547e8755d9` |
| submit m1 | `4c8768209326363ef4e3e335f083e72daa1a1e14d0a77724e635faba1f7871f8` |
| claim_timeout m1 sesudah tunggu 70 dtk (2 XLM, event via Timeout + EscrowCompleted) | `de4180aa7d1a8f719fbb56e1988686179e2de5eb29b20a15dd94f73554977a4a` |

Escrow 1 (3 XLM, dispute → resolve 7.000 bps):

| Langkah | Tx hash |
|---|---|
| create | `e1aae493b4fc5a94366fb2b7dc9e915ba9958990e3b75b44bcc3369b005f1c19` |
| accept | `f46f984ff88815f6914939f86ad66f1aba495476923c30fb747895966d6fae8b` |
| fund | `0d5ea9debd9deaaa654689e17a700508cc1b1bce9df33931c3b340ac4c197d27` |
| submit | `7ecdf257d52a71471c1c0e31e452271f3eac97fb32270abd18bafe67dd8b1a73` |
| dispute | `11e71320e80870b6fc084b504c5e559bf27fee6cc4015ac2fd6f81d476d25bbe` |
| resolve 70/30 (2,1 XLM freelancer + 0,9 XLM klien, EscrowCompleted) | `390fa3151fdb4ae9b369c75b1f41ea732f264ce586b2e7c4ee9546232565505f` |

Explorer per tx: `https://stellar.expert/explorer/testnet/tx/<hash>`.

Hasil akhir terverifikasi live: kedua escrow `Completed`, `escrow_count = 2`, akuntansi milestone escrow 1 `released_to_freelancer = 21000000`, `refunded_to_client = 9000000`; saldo SAC XLM kontrak = 0; saldo Horizon klien 9.994,1242032 XLM (danai 6, kembali 0,9, sisanya fee/rent), freelancer 10.005,0602003 XLM (+1 +2 +2,1 dikurangi fee), arbiter 9.999,9974560 XLM (fee saja).

Jujur: fallback 14 hari **tidak** didemokan live (tidak bisa), dibuktikan unit test `h1_dispute_fallback_after_14_days`. USDC allowlisted tapi belum smoke end-to-end (butuh trustline kedua pihak). Arbiter multisig 2-of-3 belum dibuktikan — jangan diklaim di pitch/README sebelum bukti ada (INTERFACE §7.2).

## Sisa / risiko

- Frontend belum dibangun (fase berikutnya sesuai rundown 19–20 Des).
- Testnet bisa di-reset SDF; deploy ulang dari source + Friendbot adalah pemulihan.
- `cargo fmt` tidak terpasang di toolchain mesin ini; kode diformat manual, 0 warning compiler.
- Snapshot test Soroban (`test_snapshots/`) di-gitignore sebagai artefak generate.
