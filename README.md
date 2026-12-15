# TitipTuntas

Milestone escrow for Indonesian freelancers who work outside platforms, built on Stellar testnet (Soroban) for Stellar Hacks: Full Orbit.

## Status (honest)

Phase 2 core contract is **live on Stellar testnet** and smoke-tested end to end with three accounts (client / freelancer / arbiter). Phase 3 adds a zero-build static frontend (`docs/`, GitHub Pages): **https://xkreyss-arch.github.io/titiptuntas/** — judge demo without a wallet, Freighter wallet flow for create/accept/fund/submit/approve/timeout/dispute/resolve/fallback/refund/cancel. Testnet only; no mainnet deployment, no real funds. USDC is allowlisted but not yet smoked end to end (trustline preflight in UI, XLM default); no multisig claim.

- Escrow contract (testnet): `CD3N653PHBSCWWR7Y74IN6XYSUOJEL4QQHCVXRDB3OR4FEUXWAPWHRQV`
- Explorer: https://stellar.expert/explorer/testnet/contract/CD3N653PHBSCWWR7Y74IN6XYSUOJEL4QQHCVXRDB3OR4FEUXWAPWHRQV
- WASM hash: `22223bb515c4face3fc32542c34cb4314a58c5d0623597ac6e6561e93c89f682`
- Token allowlist (immutable, set in constructor, readable via `get_token_allowlist`): XLM native SAC `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`, USDC SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`. Smoke used XLM; USDC is allowlisted but not yet smoked end to end (trustlines required, see `INTERFACE.md` §3/§8).
- Unit tests: 35/35 green (`cargo test` in `contracts/escrow` = 17 builder tests + 18 QC adversarial probes in `contracts/escrow/tests/`), covering the QC negative cases (unfunded-refund drain, double release, wrong actor, accept gate, allowlist, 14-day dispute fallback, TTL constants, bounds, accounting on every terminal path). QC verdict and frontend conditions: `docs/qc-fase2.md`; independent QA closure (fresh clone + live contract check): `docs/qa-fase2.md`.
- Smoke evidence (tx hashes, balances, accounting): `docs/fase2-core.md`. The 14-day dispute fallback cannot be demoed live; it is proven by unit test and stated as a contract rule, not a demo.

Earlier toolchain proof (counter skeleton, superseded): `CAFHIDINVCE7MGIVHR2DE33XWMQYD6GEB7J544DHXCI7ZGXUA6YTQPVB`.

## How it works

1. A client creates an escrow link with milestones, amounts, deadlines, and an arbiter both sides can inspect.
2. The freelancer reviews the exact terms and accepts on-chain (`terms_hash` bound) before any funds move. Funding before acceptance is rejected by the contract.
3. The client funds the escrow. Funds release per approved milestone.
4. Anti-ghosting: if the client stays silent past the review window, the freelancer claims (`claim_timeout`). If the freelancer misses a deadline, the client refunds (`refund_expired`).
5. Disputes go to the agreed arbiter for a percentage split; if the arbiter stays silent for 14 days, anyone can trigger the pre-agreed 50/50 fallback (`claim_dispute_fallback`), so funds can never be locked forever.
6. No admin, no pause, no withdraw, no setters — the token allowlist is fixed at deploy. Every step emits a public event receipt; persistent state (`get_escrow` / `get_milestone`) reconstructs the receipt even after RPC event retention expires.

Honest positioning: escrow milestone products already exist on Stellar (e.g. Trustless Work). TitipTuntas does not claim to be first. The difference is a peer-to-peer link flow with on-chain term acceptance, contract-enforced auto-release and dispute fallback, no platform fee, and a focus on Indonesian freelancers outside platforms.

## Try it in 60 seconds (judges, no wallet)

1. Open https://xkreyss-arch.github.io/titiptuntas/ — escrow **0** (approve 1 XLM + auto-release timeout 2 XLM) loads live from testnet RPC.
2. Click escrow **1** (dispute → arbiter split 70/30). Read the public receipt: parties, terms/proof hashes, per-milestone accounting, event timeline with explorer tx links.
3. Optional wallet flow: install Freighter, switch to **Testnet**, fund via Friendbot, connect, and create your own escrow link (60-second review window is labelled demo mode; default is 72 hours).

## Run it

Prerequisites: Rust toolchain (cargo) and Stellar CLI on PATH.

```bash
# Unit tests
cd contracts/escrow && cargo test

# Build WASM
stellar contract build

# Testnet smoke (needs CLI identities client/freelancer/arbiter funded by
# Friendbot; see script header). Secrets stay outside this repo.
CONTRACT_ID=CD3N653PHBSCWWR7Y74IN6XYSUOJEL4QQHCVXRDB3OR4FEUXWAPWHRQV \
  bash scripts/smoke-testnet.sh
```

See `INTERFACE.md` for the frozen contract interface, `STATUS.md` for progress, and `docs/fase2-core.md` for phase-2 evidence. License: MIT.
