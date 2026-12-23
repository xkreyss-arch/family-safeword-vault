# Family SafeWord Vault v3 — USDC at production delay (1 hour, testnet, 23 Dec 2026)

**Verdict: PASS.** A non-demo USDC vault (`delay_secs=3600`,
`demo_mode=false`) was created on the live v3 contract, all 3 guardians
accepted, it was funded with 2 USDC, a 1 USDC release was requested and
approved 2-of-3, an early `execute` was rejected by the contract
(`Error(Contract, #10)` DelayNotElapsed, simulation — no transaction
sent), and after a real one-hour wait `execute` released exactly
1.0000000 USDC to the recipient. Run via Stellar CLI against testnet RPC.
This closes the previous boundary "USDC proven only at the labelled DEMO
delay" (vault 5, `docs/family-usdc-e2e.md`). USDC via the Freighter popup
remains unproven and is not claimed; the Freighter proof is XLM
(vault 1, `docs/family-e2e-v3.md`).

Contract testnet v3: `CD6NFUI6NXKPTKR5XCIKQRS3RLK57JQZHF4RUPEX6VQ6MT6HJG5CM7ZD`
USDC asset: `USDC:GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`,
SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`.

Verify it yourself, no wallet: https://xkreyss-arch.github.io/family-safeword-vault/proof.html
(reads vault 6 + Horizon receipts live in the browser; collects nothing).

## Vault #6

- Owner `GBZRUMOS5IXPX5HQVZVZQPH2FHJP7ZFUJZAY2QTV5NJ4WS76RRV5CHHE`
  (same testnet owner as vault 5; funded from its remaining 2.0000000 USDC)
- Guardians `GAMO5E5TIAKF7R2AHF2UL4VQRLTQTUQ5EKCWJKAGJNHBXDWOJGSZJUWZ`,
  `GCFBGJGVIILPGA6TPQNHWJFNH26RMDGISGI7MNUHKUMIEBWVVP4BAPUW`,
  `GDGQKKSZ4L476LN2TGQQSFA4PUIEUJ5VM45AETLLL62J6C5ZRM6ZNBGP`
- Recipient `GDEDK5MRS4XRVD6IHHUTJZYGRACS6QDMYCMLUNW2YJ3KQK3HZ3MQVUDD`
  (USDC trustline already existed from vault 5; recipient signed nothing
  in the release itself)
- Cap 2 USDC, delay 3600 s, `demo_mode=false`. Safeword is a disclosed
  demo phrase. Approval 2-of-3 = requester guardian 1 (counted by the
  contract at request time) + 1 `approve` transaction from guardian 2.

## Transactions (all SUCCESS, verified via Horizon)

| Step | Tx hash | Ledger | UTC |
|---|---|---|---|
| `create_vault` #6 (USDC, non-demo, 3600 s) | `dc7573d2c29692c6a09b04638c6ec887f1da7276fec5dd118635255e0c6fb036` | 6399562 | 10:24:28 |
| `accept_guardian` 1/3 | `1e7ab9d05b7a1f796c5317955da88820eb2cb8e72b2cd14e6d2678e62de7c9a0` | 6399565 | 10:24:43 |
| `accept_guardian` 2/3 | `b3eaa4d96d7c9fd4bcffdecdd47d5444b4caaa59b8d481bf5743d5a93150b06c` | 6399568 | 10:24:58 |
| `accept_guardian` 3/3 | `1e92be3c47df485e2deb3c213f27a9deda8a7eea0fb1dba81ae36eee0f965418` | 6399571 | 10:25:13 |
| `fund` 2 USDC | `312eb50bea5ebf3a364a707b80698cfd0dc51fdd30b67ad6f45e9a72d7fc6114` | 6399574 | 10:25:28 |
| `request_release` #0, 1 USDC | `54564534a2ef2fa0f5de3f7ce75b884dd4b0e2231fd3ca70f182a7b1a5b8229b` | 6399577 | 10:25:43 |
| `approve` (2/3) | `b6ea5f1525fe0b3543671ff537f8dd248d17b75180f506b02e9687096831247d` | 6399580 | 10:25:58 |
| early `execute` | rejected in simulation `Error(Contract, #10)` DelayNotElapsed, 0 tx sent | — | 10:26 |
| `execute` after the full hour | `1e72a88658dde02b66fc5df4b420a6b5f6da8c8f4b35e1d346dc8f9e7abaa283` | 6400319 | 11:27:33 |

Request `created_at=1798021543`, `execute_after=1798025143`
(= created + 3600 s exactly), executed at ledger time 1798025253 —
3,710 s after the request, 110 s after the production delay elapsed.
No ledger-time travel: testnet time is real time.

## Final state (read back on-chain)

- `get_request(6,0)`: status **Executed**, 1 USDC (`10000000`),
  approvals [guardian 1, guardian 2], recipient as above.
- `get_vault(6)`: token = USDC SAC, balance `10000000`
  (**1 USDC** = fund 2 − released 1), `delay_secs=3600`,
  `demo_mode=false`, accepted 3/3, active request null,
  `executed_releases=[{amount: 10000000, executed_at: 1798025253}]`.
- Horizon effects of the execute tx: `account_credited` recipient
  **1.0000000 USDC**; recipient Horizon balance 1.0000000 →
  **2.0000000 USDC exactly**; owner USDC 2.0000000 → 0.0000000
  (2 funded into the vault).

## Claim boundary

Proven: USDC end-to-end inside family vault v3 on testnet at the
production-minimum 1-hour delay — create/accept 3/3/fund/request/
approve 2-of-3, early-execute rejection (#10, simulation, 0 tx), exact
1 USDC release only after a real hour, via Stellar CLI. Combined with
vault 5 (USDC, DEMO delay) and vault 2 (XLM, production delay), the
asset × delay matrix is now covered by CLI runs. Not claimed: USDC via
Freighter popup, delays longer than 1 hour live (same code path,
unit-tested), mainnet, real users or real money.
