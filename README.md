# Family SafeWord Vault — on the TitipTuntas escrow engine

[![CI](https://github.com/xkreyss-arch/titiptuntas/actions/workflows/ci.yml/badge.svg)](https://github.com/xkreyss-arch/titiptuntas/actions/workflows/ci.yml)

**A voice clone can sound exactly like your child. Family money must not move on a voice.**

Family SafeWord Vault is a family emergency vault on **Stellar testnet**
(Soroban), built for Stellar Hacks: Full Orbit on top of the TitipTuntas
milestone-escrow engine in this same repo. No single person — and no voice
clone — can move family money alone: releases need **2 of 3 guardians**,
must **wait out a mandatory delay**, survive **any guardian's veto**, and
stay **under a per-request cap**. The safeword is an extra layer, not
identity proof.

> Safeword is a shared secret, not proof of identity. The vault protects
> you even if the safeword leaks: no single person can move the money,
> every release waits, and any guardian can veto.

This is **not** an unqualified "anti-deepfake" claim: a deepfake that
convincingly fools two guardians at once still wins (see *Honest limits*).
What the contract guarantees is narrower and provable — panic, one stolen
key, or a leaked safeword alone cannot move the money.

- **Live frontend (testnet):** https://xkreyss-arch.github.io/titiptuntas/family.html
- **Demo video (82 s, real testnet recording, English subtitles):**
  https://xkreyss-arch.github.io/titiptuntas/demo-family.mp4
- **Family vault contract (testnet):**
  `CB4YFKQIW4LNKT6TBB2LSXQDNJWCZGTBAVGZR2G7OAPJ5DYAEPRZ7S4H`
  ([explorer](https://stellar.expert/explorer/testnet/contract/CB4YFKQIW4LNKT6TBB2LSXQDNJWCZGTBAVGZR2G7OAPJ5DYAEPRZ7S4H))
- **Escrow contract (testnet, the foundation):**
  `CD3N653PHBSCWWR7Y74IN6XYSUOJEL4QQHCVXRDB3OR4FEUXWAPWHRQV`
  ([explorer](https://stellar.expert/explorer/testnet/contract/CD3N653PHBSCWWR7Y74IN6XYSUOJEL4QQHCVXRDB3OR4FEUXWAPWHRQV))

## Try it in 60 seconds (judges, no wallet)

1. Open https://xkreyss-arch.github.io/titiptuntas/family.html — the judge
   demo reads **vault 0** live from testnet RPC: request #0 released
   legitimately (2-of-3 + delay), request #1 vetoed. No wallet needed.
2. Open https://xkreyss-arch.github.io/titiptuntas/family.html?vault=1 —
   **vault 1** is the kill-gate vault from the real Freighter recording:
   request #0 is the leaked-safeword attack, **Vetoed**; request #1 is
   **Executed** (+1 XLM exactly to the recipient); request #2 is the
   delay-proof request, vetoed during cleanup.
3. Verify the two key transactions on the explorer:
   [veto of the attack](https://stellar.expert/explorer/testnet/tx/80ad8ad1523e3fd79e4ee905f9f1b04ed198f1ad4c916e7270a8bdd481b9417c)
   and
   [legitimate release](https://stellar.expert/explorer/testnet/tx/d9e2760014849974488dcf637d4a80e6febef68e2fa794963be9c82646f45626).
4. Optional wallet flow: install Freighter, switch to **Testnet**, fund via
   Friendbot, connect, and create your own vault. The 60-second delay is
   labelled **DEMO** everywhere it appears; production delays are hours to
   days, chosen by the family at setup.

## How the defense works (in this order)

1. **No unilateral movement** — a release needs approvals from 2 of the 3
   guardians (the requester counts as the first; a second, different
   guardian must approve).
2. **Mandatory delay** — every release waits out the vault's delay, even
   with two instant approvals. Fast approval never cuts the delay.
3. **Any guardian can veto** — one veto cancels the request permanently,
   at any point before execution, including after the delay has passed.
4. **Per-request cap** — no single request can exceed the family's
   emergency cap.
5. **Safeword last** — a correct safeword only *opens* a request. It does
   not release anything, does not shorten the delay, and does not lower
   the 2-of-3 threshold. A wrong safeword is rejected by the contract.

No admin, no pause, no withdraw, no setters; the token allowlist (XLM and
USDC SACs on testnet) is immutable from the constructor. Every step emits
a public event, and persistent state (`get_vault` / `get_request`)
reconstructs the receipt after RPC event retention expires.

## Proof: kill-gate K1–K6 on testnet (real Freighter, real transactions)

Vault 1 (cap 2 XLM, **60-second DEMO delay**, funded 5 XLM) was driven
end to end through the live frontend and real Freighter popups. The demo
safeword was **leaked on purpose** — its plaintext is public in the
request transaction, exactly as the UI discloses. Full evidence, including
the rejection proofs (contract errors #6 cap, #8 wrong safeword, #9 after
veto, #10 before delay, #11 one approval): `docs/family-e2e.md`.

| Step | Result | Transaction |
|---|---|---|
| Create vault (3 distinct guardians) + fund 5 XLM | SUCCESS | [`7fff9843…`](https://stellar.expert/explorer/testnet/tx/7fff984390594bb51524186831294829c9e680d6bab42ee451ef6d9888cad8dc) |
| Attack request #0, 1 XLM, **correct leaked safeword** | Pending, 1/3, execute disabled | [`42a3401a…`](https://stellar.expert/explorer/testnet/tx/42a3401a7bbe33ceb24651f6d0b1138f0ac3869ff1db96dfe1bb001ce1af73cc) |
| Guardian 3 vetoes the attack | **Vetoed**, balance untouched | [`80ad8ad1…`](https://stellar.expert/explorer/testnet/tx/80ad8ad1523e3fd79e4ee905f9f1b04ed198f1ad4c916e7270a8bdd481b9417c) |
| Legitimate request #1 + guardian 2 approval (2/3) | Pending until delay passed | [`592fc0aa…`](https://stellar.expert/explorer/testnet/tx/592fc0aaa8a804985d4648cf471ff3dea134e6a83e24f31b5d683e5623e4710e) |
| Execute after the DEMO delay | **Executed**, recipient +1 XLM exactly, vault 5 → 4 XLM | [`d9e27600…`](https://stellar.expert/explorer/testnet/tx/d9e2760014849974488dcf637d4a80e6febef68e2fa794963be9c82646f45626) |

Adversarial QC (96/96 independent probes) and independent QA (fresh clone,
15/15 family-vault tests + 35/35 escrow tests, deployed WASM hash
reproduced from this source): `docs/family-qc.md`, `docs/family-qa.md`.
Threat model and claim boundaries: `docs/family-threat-qc.md`.

## Honest limits

- **Testnet only.** No mainnet deployment, no real funds, **no real users
  yet** — every account above is a Friendbot test account.
- **The proven delay is a labelled 60-second DEMO delay.** Production
  delays (hours/days) use the same mechanism but are not what the video
  shows; the contract currently also accepts a zero delay from a direct
  caller (the UI enforces safe choices) — a contract-level delay floor is
  queued post-kill-gate (finding C4 in `docs/family-qc.md`).
- **The safeword is not identity proof, and its plaintext is public** in
  the `request_release` transaction forever; before first use, its
  unsalted SHA-256 hash can be brute-forced offline. Assume it leaks —
  the 2-of-3 + delay + veto layers must hold without it. Never reuse a
  real password as a safeword.
- **Colluding 2-of-3 guardians win.** Two guardians acting together (or
  one person holding two keys, or two guardians fooled by the same
  deepfake) can release funds after the delay if the third does not veto.
  The vault protects against outside scammers and one-person panic, not
  against a malicious or deceived majority.
- **Not yet in the contract:** cumulative per-period cap (repeated
  under-cap requests are each still 2-of-3 + delay + veto, but there is
  no rolling quota), guardian rotation/recovery (one veto-griefing
  guardian can stall legitimate releases; two lost keys lock funds
  permanently — no admin reset), and a guardian accept-role step
  (guardians currently prove key ownership by acting, not by a formal
  accept transaction). All three are declared in the UI and queued as
  the post-kill-gate contract revision.
- **USDC is allowlisted but not yet proven inside the family vault.**
  The vault proof above is XLM. (USDC *is* proven end to end in the
  escrow engine below — claims are not transferred between contracts.)
- Balances, requests, and vetoes are public on-chain. This is not a
  privacy product. An idle vault can be archived if nobody extends its
  TTL; archive/restore is not yet proven live.

## The foundation: TitipTuntas milestone escrow

Family SafeWord Vault reuses the patterns proven first in **TitipTuntas**,
a milestone escrow for Indonesian freelancers who work outside platforms
(live at https://xkreyss-arch.github.io/titiptuntas/): on-chain term
acceptance before funding, anti-ghosting auto-release after a review
window, arbiter dispute splits with a 14-day 50/50 fallback so funds can
never lock forever, immutable token allowlist, no admin, public receipts.

Proven on testnet, with boundaries stated exactly: Freighter browser
flows (approve, claim after the labelled 60-second demo review window,
dispute → resolve), USDC end to end (2 USDC released in escrow #6;
obtained via testnet DEX path payment, not a Circle faucet), and a
2-of-3 multisig arbiter resolving 70/30 **via SDK** (escrow #5, two
non-master signatures — not via the Freighter popup). The 14-day dispute
fallback is proven by unit test, not live. Evidence:
`docs/freighter-e2e.md`, `docs/inovasi-e2e.md`, `docs/threat-model.md`.
Escrow products already exist on Stellar (e.g. Trustless Work);
TitipTuntas does not claim to be first — its difference is the
peer-to-peer link flow with on-chain acceptance, contract-enforced
auto-release and dispute fallback, and no platform fee.

## Run it

Prerequisites: Rust toolchain (cargo); Stellar CLI only for building/deploying.

```bash
# Unit tests — both contracts (15 family-vault + 35 escrow)
cargo test --manifest-path contracts/family-vault/Cargo.toml
cargo test --manifest-path contracts/escrow/Cargo.toml

# Frontend: zero-build static files in docs/ (GitHub Pages).
# Serve locally with any static server, e.g.:
python3 -m http.server --directory docs 8000
# then open http://localhost:8000/family.html
```

CI (badge above) runs `cargo test` for every contract crate, probes the
static frontend (including the family page and demo video), syntax-checks
the JavaScript, and scans tracked files for Stellar secret keys.

See `STATUS.md` for project status and the road to submission,
`docs/family-vault-contract.md` for the vault contract, `INTERFACE.md`
for the frozen escrow interface, and `docs/family-threat-qc.md` for the
threat model behind every claim on this page. License: MIT.
