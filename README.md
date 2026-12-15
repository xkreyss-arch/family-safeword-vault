# TitipTuntas

Milestone escrow for Indonesian freelancers who work outside platforms, built on Stellar testnet (Soroban) for Stellar Hacks: Full Orbit.

Status: phase 1 complete (rules/competitor intel, interface frozen after QC revision, toolchain verified). The escrow contract is in development; the live testnet contract today is a counter skeleton used to verify the toolchain end to end:

- Counter skeleton (testnet): `CAFHIDINVCE7MGIVHR2DE33XWMQYD6GEB7J544DHXCI7ZGXUA6YTQPVB`
- Explorer: https://stellar.expert/explorer/testnet/contract/CAFHIDINVCE7MGIVHR2DE33XWMQYD6GEB7J544DHXCI7ZGXUA6YTQPVB

## How it will work

1. A client creates an escrow link with milestones, amounts, deadlines, and an arbiter both sides can inspect.
2. The freelancer reviews the exact terms and accepts on-chain (`terms_hash` bound) before any funds move.
3. The client funds the escrow. Funds release per approved milestone.
4. Anti-ghosting: if the client stays silent past the review window, the freelancer claims. If the freelancer misses a deadline, the client refunds.
5. Disputes go to the agreed arbiter for a percentage split; if the arbiter stays silent for 14 days, a 50/50 fallback releases automatically.
6. Every step emits a public event receipt.

Honest status: escrow milestone products already exist on Stellar (e.g. Trustless Work). TitipTuntas does not claim to be first. The difference is a peer-to-peer link flow with on-chain term acceptance, contract-enforced auto-release and dispute fallback, no platform fee, and a focus on Indonesian freelancers outside platforms.

See `INTERFACE.md` for the frozen contract interface and `STATUS.md` for progress. License: MIT.
