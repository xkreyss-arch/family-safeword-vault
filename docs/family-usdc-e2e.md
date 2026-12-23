# Family SafeWord Vault v3 — USDC end-to-end (testnet, 23 Dec 2026)

**Verdict: PASS.** A USDC vault was created on the live v3 contract,
funded with testnet USDC, and a 1 USDC emergency release was requested,
approved 2-of-3, rejected when executed early, and released exactly
1.0000000 USDC to the recipient after the labelled DEMO delay. Run via
Stellar CLI against testnet RPC (the Freighter UI path is proven
separately with XLM in `docs/family-e2e-v3.md`; this run proves the
USDC asset path inside the family vault, which was previously only
allowlisted).

Contract testnet v3: `CD6NFUI6NXKPTKR5XCIKQRS3RLK57JQZHF4RUPEX6VQ6MT6HJG5CM7ZD`
USDC asset: `USDC:GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`,
SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`.

## Vault #5

- Owner `GBZRUMOS5IXPX5HQVZVZQPH2FHJP7ZFUJZAY2QTV5NJ4WS76RRV5CHHE`
- Guardians `GAMO5E5TIAKF7R2AHF2UL4VQRLTQTUQ5EKCWJKAGJNHBXDWOJGSZJUWZ`,
  `GCFBGJGVIILPGA6TPQNHWJFNH26RMDGISGI7MNUHKUMIEBWVVP4BAPUW`,
  `GDGQKKSZ4L476LN2TGQQSFA4PUIEUJ5VM45AETLLL62J6C5ZRM6ZNBGP`
- Recipient `GDEDK5MRS4XRVD6IHHUTJZYGRACS6QDMYCMLUNW2YJ3KQK3HZ3MQVUDD`
  (fresh Friendbot account, USDC trustline created before the release;
  recipient signed nothing in the release itself)
- Cap 2 USDC, delay 60 s, `demo_mode=true` (labelled DEMO delay;
  production delay ≥1 h is proven separately on vault #2 with XLM,
  `docs/family-prod-delay-e2e.md` — the two are not combined into a
  "USDC production delay" claim). Safeword is a disclosed demo phrase.
- Testnet USDC obtained by the owner via DEX path payment
  (5.0000000 USDC received, ≈2.364 XLM testnet paid), not a faucet.

## Transactions (all SUCCESS, verified via Horizon)

| Step | Tx hash | Ledger | UTC |
|---|---|---|---|
| USDC trustline (owner) | `3a07223d4dc97289b16c8c47fb320b30cb7c5bcd82de0f3a9cdfdddb8358c3ee` | 6394578 | 03:29:07 |
| USDC trustline (recipient) | `53d3ad9f6be3e2c351746dcefe7e5ef312bce491fe39be73d1546ee3ab61a960` | 6394579 | 03:29:12 |
| Path payment: receive 5.0000000 USDC | `516d90c589ff5c335779d195e1b351a6c72c389ec73f68cdc5486042af5ee6fd` | 6394584 | 03:29:37 |
| `create_vault` #5 (USDC, DEMO delay) | `fe0ab752fb45f695e9a2d1deeb6fa26beb4d02419fed1e4c381bedc48ccc56e5` | 6394592 | 03:30:17 |
| `accept_guardian` 1/3 | `41039cdb41f25ab3463cf3d860cf8bedeb2a6a9865018070302afe3dd8c0442e` | 6394595 | 03:30:32 |
| `accept_guardian` 2/3 | `7726cc4b879239e5dc1f7bfc359d4ec3dd85871a3cd138d04f8b44901c4c9ea5` | 6394597 | 03:30:42 |
| `accept_guardian` 3/3 | `0abc7a1389748e81e818ea6441f9f158c11149cd5372ad7ddd17c35ba6ff444d` | 6394600 | 03:30:57 |
| `fund` 3 USDC | `84614966aa7494405de3031591185155156fb72b4b9ccff5dd4ecffc6582fd5c` | 6394603 | 03:31:12 |
| `request_release` #0, 1 USDC | `d10534ba987e1b9ac1a295c57871f268affe7262084d97e8721204cf1fcdc698` | 6394606 | 03:31:27 |
| `approve` (2/3) | `a6a94bd321af1c72f63e5f95067199ab0ab457050d7b2ac0918bf6295c266785` | 6394609 | 03:31:42 |
| early `execute` | rejected in simulation `Error(Contract, #10)` DelayNotElapsed, 0 tx sent | — | 03:31:46 |
| `execute` after delay | `b5de38802848d3b1b9502180c6898ff656b41fc6efcc55d2c0d59291277437cc` | 6394630 | 03:33:27 |

Request `created_at=1797996687`, `execute_after=1797996747`
(= created + 60 s exactly), executed at ledger time 1797996807 —
120 s after the request, 60 s after the DEMO delay elapsed.

## Final state (read back on-chain)

- `get_request(5,0)`: status **Executed**, 1 USDC (`10000000`),
  approvals [guardian 1, guardian 2], recipient as above.
- `get_vault(5)`: token = USDC SAC, balance `20000000`
  (**2 USDC** = fund 3 − released 1), `delay_secs=60`,
  `demo_mode=true`, accepted 3/3, active request null,
  `executed_releases=[{amount: 10000000, executed_at: 1797996807}]`.
- Recipient Horizon balance: 0.0000000 → **1.0000000 USDC exactly**;
  owner USDC 5.0000000 → 2.0000000 (3 funded into the vault).

## Claim boundary

Proven: USDC end-to-end inside family vault v3 on testnet — trustlines,
DEX acquisition, create/accept 3/3/fund/request/approve 2-of-3,
early-execute rejection (#10), exact 1 USDC release after the labelled
60-second DEMO delay, via Stellar CLI. Not claimed: USDC via Freighter
popup, USDC at production delay (≥1 h proven with XLM on vault #2),
mainnet, real users or real money.
