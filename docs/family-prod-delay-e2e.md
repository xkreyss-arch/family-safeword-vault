# Family SafeWord Vault v3 — production-delay E2E (1 hour, testnet)

Divisi Video+E2E → PM. 16 Dec 2026, 13:30–14:32 WIB (06:30–07:32 UTC).
Contract testnet v3: `CD6NFUI6NXKPTKR5XCIKQRS3RLK57JQZHF4RUPEX6VQ6MT6HJG5CM7ZD`

**Verdict: PASS.** A non-demo vault with the production minimum delay
(`delay_secs=3600`, `demo_mode=false`) was created, funded, requested,
approved 2-of-3, an early `execute` was rejected by the contract
(`Error(Contract, #10)` DelayNotElapsed, simulation — no tx sent), and
after a real ~1-hour wait `execute` released exactly 1 XLM to the
recorded recipient. Run via Stellar CLI against testnet RPC (the
Freighter UI path was already proven in `docs/family-e2e-v3.md`; this run
proves the production delay, which cannot be time-travelled on testnet).

## Vault #2

- Owner `GAY7XDF66EBNJZRZ3QTGPMQ5NPJ6JN54NIF5S2L6Q75DNL6BBDYSFWVP`
- Guardians `GAPCI73NCI5Q5F5LSRJKB5LC3N74BF3ERADXQYZH5SPOUJM6K37E5VXT`,
  `GAUV5XY4TBBYBP2OKM5MMWOMNIDA4HF7MNXEGWU5FKZXWIHYY46VIDQP`,
  `GCHWMIXPP43J2WONLLW7S3BK3DNAH5V4ZG6F66OPPUZRD5SVBXOAL3VM`
  (guardian 3 newly generated + Friendbot-funded, tx
  `77ca51c15693119c5ced8857d2f8df7c999c7d7bd4d6cdab60b3deafe846f45f`)
- Recipient `GDFU2ZDB6J57SDRBEPGWUWMSLDTWN63TNLRW6DYGGCST7OGWAQMTR5NS`
- Cap 2 XLM, delay 3600 s, `demo_mode=false`, token XLM SAC
  `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`.
  Safeword is a disclosed demo phrase (plaintext public by design).

## Transactions (all SUCCESS, verified via Horizon)

| Step | Tx hash | Ledger | UTC |
|---|---|---|---|
| `create_vault` #2 (delay 3600, non-demo) | `730434ba8c9616ab798265351391ed56d245c3cd01398399f2d9876e7de6be61` | 6275795 | 06:30:29 |
| `accept_guardian` 1/3 | `c1252bc8291e2fbf1956598d8d995fa00f7326badc7537dfd992bcdafeaee92f` | 6275797 | 06:30:39 |
| `accept_guardian` 2/3 | `1a956bc7698f95c83c2d40107e497ecc3337e77e987a08859b127e3af7734baa` | 6275799 | 06:30:49 |
| `accept_guardian` 3/3 | `e7f5da1bfaed2eae266f06ceab7b657dc01e94309a28a87ac35cb0b2bbd42b36` | 6275802 | 06:31:04 |
| `fund` 3 XLM | `d915f76efe04822fb433a461427dc19d9d75221b19830b0302aeb4a2cc6fcb99` | 6275804 | 06:31:14 |
| `request_release` #0, 1 XLM | `6c80efc92335bc649e580592a5f7e95159d488ae2abb9ec4cc258d31315bea46` | 6275806 | 06:31:24 |
| `approve` (2/3) | `eaa8f7373d85578ccb4a3980908abcffcdd89c9813213a7e3c06686e8c917005` | 6275809 | 06:31:39 |
| early `execute` | rejected in simulation `Error(Contract, #10)` DelayNotElapsed, 0 tx sent | — | 06:31:40 |
| `execute` after delay | `6ea35f82e071db6bbae728167ee3d681d5516b0ac96535ba7e1128dae258c980` | 6276535 | 07:32:09 |

Request `created_at=1797402684`, `execute_after=1797406284`
(= created + 3600 s exactly, 07:31:24 UTC), executed at ledger time
1797406329 — 3,645 s after the request, 45 s after the delay elapsed.

## Final state (read back on-chain)

- `get_request(2,0)`: status **Executed**, 1 XLM, approvals
  [guardian 1, guardian 2], recipient as above.
- `get_vault(2)`: balance `20000000` stroop (**2 XLM** = fund 3 − released 1),
  `delay_secs=3600`, `demo_mode=false`, accepted 3/3, active request null,
  `executed_releases=[{amount: 10000000, executed_at: 1797406329}]`.
- Recipient Horizon balance: 10002.9463054 → **10003.9463054 XLM
  (+1.0000000 exactly)**; recipient signed nothing.

## Claim boundary

Proven: production-minimum 1-hour delay end-to-end on testnet (early
execute rejected #10, release only after the real delay). Not claimed:
mainnet, real users, USDC in vault, delays longer than 1 hour live
(same code path, unit-tested), expire-rotation live.
