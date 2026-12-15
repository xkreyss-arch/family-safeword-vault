# TitipTuntas — Threat Model (honest, testnet)

Scope: the Soroban escrow contract on Stellar **testnet**
(`CD3N653PHBSCWWR7Y74IN6XYSUOJEL4QQHCVXRDB3OR4FEUXWAPWHRQV`), the zero-build
static frontend in `docs/`, and the Freighter/Varial wallet flow. This is a
hackathon testnet build: no mainnet deployment, no real funds, no users, and
no market evidence yet. Where a protection is only unit-tested, this document
says so. Contract rules referenced below are frozen in `INTERFACE.md`.

## Trust assumptions in one paragraph

Neither party trusts the other, and neither trusts a platform: funds sit in a
contract with **no admin** — no pause, no withdraw, no setters, no upgrade
path in v1, and a token allowlist fixed immutably in the constructor. What
remains trusted is: (1) the arbiter both sides accepted before funding, for
disputes only and only within 14 days; (2) the frontend/RPC/wallet stack
showing each party the true on-chain terms before they sign; and (3) someone
paying Soroban rent (TTL keeper) on long-lived escrows. Everything else —
release, refund, timeout, fallback — is enforced by the contract state
machine, not by goodwill.

## Threats, mitigations, residual risk

| # | Threat | Mitigation in v1 | Residual risk / honest limit |
|---|---|---|---|
| 1 | **Arbiter goes silent** (lost key, refuses, colludes by inaction) after a dispute, locking funds forever | Arbiter decision deadline is 14 days (`disputed_at + 1_209_600`); after it, `resolve_dispute` is rejected and **anyone** can call permissionless `claim_dispute_fallback` for the pre-agreed 50/50 split (5,000 bps, rounding remainder to client). The split is part of the hashed terms both sides accepted before funding, so it is not a surprise. No arbiter replacement is built — the fallback is the exit. | **Proven by unit test only** (35/35 suite incl. boundary second); it cannot be demoed live in 14 days and has not run on testnet. 50/50 is neutral, not fair-on-the-merits: a party in the right still loses half if the arbiter never shows. |
| 2 | **Arbiter is malicious/active** — decides 0–100% for the wrong side, or is secretly controlled by one party | Arbiter must differ from client and freelancer at create; freelancer sees and accepts the exact arbiter address on-chain before any funding (`accept_escrow`); funding before acceptance is rejected. Arbiter power is bounded: only `Submitted` milestones the client disputed inside the review window, only within 14 days, split capped at 10,000 bps. | An active arbiter's decision is final — the fallback only helps against silence, never against a bad ruling. The contract cannot tell whether the arbiter is independent, competent, or a second key of one party. Choosing the arbiter is a social decision the UI can only display, not verify. Multisig arbiter 2-of-3 is **proven on testnet via SDK** (escrow #5: thresholds 2/2/2, resolve 70/30 signed by 2 non-master signers; the 1-signer `txBadAuth` rejection rests on the session record in `docs/inovasi-e2e.md`, as failed txs are not in Horizon) — but **not** via the Freighter browser popup, so a browser-only arbiter team is still an unproven path. |
| 3 | **Terms substitution** — client shows the freelancer friendly terms in the link but stores different amounts/arbiter/review window on-chain | `terms_hash` is stored at create; `accept_escrow` requires the exact same hash (`TermsHashMismatch` otherwise). Frontend additionally cross-checks **every field** — client/freelancer/arbiter, token + symbol, milestone count, amount, deadline, review window per milestone — against on-chain state before enabling accept, and distinguishes "hash matches but contents differ from chain — accept disabled" (frontend QC finding H-1, fixed and harness-tested 18/18). Allowlist is re-verified against the frozen constants before create/accept/fund. | Protection depends on the freelancer using this frontend (or verifying independently). A look-alike frontend, a compromised RPC response, or signing blindly in the wallet defeats the display layer; the contract only guarantees the hash the freelancer signs matches the hash stored, not that the human read the terms. Terms text itself lives off-chain in the link — anyone holding the link can read it; there is no confidentiality. |
| 4 | **Client ghosting** — work delivered, client never approves | Freelancer submits with a proof hash; if the client neither approves nor disputes within the review window (default 72 h; 60 s is labelled demo mode), freelancer calls `claim_timeout` and the milestone auto-releases. Dispute after the window is rejected, so the timeout right cannot be snatched back. | Auto-release pays for *submission*, not quality: a freelancer can submit junk and still collect if the client sleeps through the window. The review window is the client's only quality gate — missing it is final. |
| 5 | **Freelancer ghosting** — funded, then no delivery | Milestone stays `Pending`; after its deadline the client calls `refund_expired` for a full refund of that milestone. Submitted/disputed milestones cannot be refunded this way, protecting work already delivered. | Funds are locked until the deadline — the client cannot reclaim early just because the freelancer went quiet, except via cancel of still-`Pending` milestones (see #6, which cuts the other way). Off-chain work in progress is invisible to the contract. |
| 6 | **Unilateral cancel before submit** — client cancels a funded escrow after the freelancer has done off-chain work but not yet submitted | Cancel is client-only, and forbidden once any milestone is `Submitted`/`Disputed`; terminal milestones are untouched; remaining `Pending` milestones refund to the client with full accounting (no double-refund path). The cancel rule is part of the hashed terms disclosed before accept. | This is a real, disclosed asymmetry: pre-submit, the client can always walk away with all `Pending` funds, including after unsubmitted off-chain effort. Freelancers should submit early / split milestones small. The contract cannot see or compensate unsubmitted work. |
| 7 | **TTL / rent expiry** — Soroban persistent entries archive if rent lapses | Every mutating call extends instance + escrow + all milestone entries to 1,036,800 ledgers (~60 days; threshold 518,400 ≈ 30 days). `extend_escrow_ttl` is permissionless: anyone (party, keeper, UI visitor) can pay rent to extend an idle escrow without changing state or balances. Frontend checks entry TTL on detail view and only enables extend below threshold, with payer disclosure. | **~60-day TTL vs up to 224-day timeline** (180-day deadline + 30-day review + 14-day dispute): an escrow idle >~60 days (e.g. funded, waiting on a long deadline) **will archive if nobody calls the keeper**. Funds are not lost, but recovery needs a restore footprint + rent payment, and the archived escrow cannot transact until restored. There is no funded keeper service, no notification system, and archive/restore behaviour is **not proven on the live network**. Long escrows need a human/keeper visiting at least every ~30–60 days. |
| 8 | **Fake / malicious token** — escrow denominated in a worthless look-alike SAC | Token allowlist is immutable, set once in the constructor: only native XLM SAC and USDC SAC (testnet) are accepted at create (`TokenNotAllowed` otherwise); no setter exists for anyone, including the deployer; frontend reads `get_token_allowlist()` and compares to the frozen constants. | Immutability cuts both ways: a wrong or deprecated allowlist entry can never be fixed in this contract — only a new deployment helps. **USDC is proven end to end on testnet** (escrow #6: full browser Freighter flow, 2 USDC released; trustlines set up via SDK and testnet USDC acquired via DEX/LP path payment, **not** the Circle faucet — see `docs/inovasi-e2e.md` §3). Mainnet USDC behaviour remains unproven. |
| 9 | **No admin** — bug, stuck state, or mistaken transfer has no operator rescue | By design: no admin/pause/withdraw/setters means no privileged key can drain, freeze, or rewrite escrows; every non-terminal state has a time-bounded exit (timeout, refund, dispute, fallback, cancel). Accounting is written before every transfer (checks-effects-interactions); terminal states have no outgoing transitions, blocking double-release. | The same property means **no rescue**: tokens transferred directly to the contract address outside `fund_escrow` are stuck surplus forever (QC-verified); a contract bug cannot be patched in place; lost party keys mean relying on the time-bounded exits only (a lost freelancer key after submit still auto-releases — to the lost address). "No admin" is a trust feature and an operational risk at the same time. |
| 10 | **Frontend / RPC / extension compromise** — phishing page, poisoned RPC, malicious or buggy wallet extension, wrong network | Static zero-build frontend (auditable `docs/app.js`), hardcoded contract ID (no URL parameter can swap it), allowlist + terms field cross-checks before signing, network must verify as testnet before connect, HTML escaping of on-chain/RPC fields, public receipt reconstructable from persistent state (`get_escrow`/`get_milestone`) even after RPC event retention expires. Freighter write path is proven in a real browser for the approve, claim_timeout (60 s labelled demo window), dispute→resolve, and full USDC flows (below). | The frontend is served from GitHub Pages — whoever controls the repo/Pages or the user's DNS/browser controls what is displayed; there is no CSP meta yet (deferred deliberately until browser testing, still open). A single public RPC is trusted for reads; a lying RPC can mislead the UI (it cannot forge signatures or move funds). The wallet extension sees and signs everything: a compromised extension or a user approving a look-alike transaction loses funds regardless of contract correctness. Button timing uses the client clock; the contract is the final arbiter at boundaries. |
| 11 | **Spam / impersonation escrows** — anyone creates an escrow naming someone else as freelancer | Creation binds nobody: without freelancer `accept_escrow` no funds move and funding is rejected; UI hides unaccepted escrows from the freelancer's project list. | Link-based social engineering remains possible ("accept this escrow") — the defence is reading the cross-checked terms and arbiter before signing. Escrow existence on-chain proves nothing about identity; there is no identity/reputation layer. |
| 12 | **Proof-hash games** — reused or meaningless `proof_hash` on submit | Proof hash is stored per milestone and shown on the public receipt; frontend binds its preimage text to escrow + milestone. | The contract verifies a hash exists, not that work is real, original, or delivered. A pasted 64-hex hash can be reused across milestones. Quality is judged by client review / arbiter only. |

## What is proven vs not proven (15 Dec 2026)

Proven:

- Unit tests 35/35 (17 builder + 18 QC adversarial probes): double-release,
  unfunded-refund drain, wrong actor, accept gate, allowlist, 14-day
  fallback boundary, TTL constants, bounds, accounting on every terminal path.
- Testnet CLI smoke with three accounts: escrow 0 approve + `claim_timeout`,
  escrow 1 dispute → arbiter split 70/30, both `Completed`, contract balance 0.
- **Freighter in a real browser**: connect → create → accept → fund → submit →
  approve, escrow **#2** `Completed`, 1 XLM
  ([approve tx](https://stellar.expert/explorer/testnet/tx/e6d3e9a704664bb818850fb14b773b37f9cca41bee372ee35731f9b19c1fd695);
  full record in `docs/freighter-e2e.md`).
- **Freighter browser, three more flows** (`docs/inovasi-e2e.md`, independently
  re-verified against Horizon in `docs/judgement-fase5.md` §1):
  `claim_timeout` after the **60-second labelled demo** review window, escrow
  **#3** ([tx](https://stellar.expert/explorer/testnet/tx/f1cc66f07f5838b8fe0218dcbbff30c196109206932da88d303557683b2e0993));
  dispute → arbiter resolve 60/40, escrow **#4**
  ([tx](https://stellar.expert/explorer/testnet/tx/f79b87be06fcfa06bb419014056a85e5a2f0152977ab50c85f3f66a829e394de));
  full USDC escrow, 2 USDC released, escrow **#6**
  ([approve tx](https://stellar.expert/explorer/testnet/tx/ccff97c4e0d6d81cdb4bf60c6d96d3df1861836778312514fa5be23d7a8a639e);
  trustlines via SDK, testnet USDC via DEX/LP path payment, not Circle faucet).
- **Arbiter multisig 2-of-3 via SDK** (not browser): escrow **#5**, thresholds
  2/2/2 on Horizon, resolve 70/30 with exactly 2 non-master signatures
  ([tx](https://stellar.expert/explorer/testnet/tx/d88b9f522f3a11cb11790c8adf1e5524cf0e6b81aac61fa4a6f661510257fd15)).
  The 1-signer `txBadAuth` rejection is session-record evidence only.

Not proven — do not claim:

- 14-day dispute fallback on the live network (unit test only).
- Multisig arbiter signing through the Freighter browser popup (SDK only).
- USDC from the Circle faucet; mainnet USDC.
- `claim_timeout` at the production 72-hour window (proven at the labelled
  60-second demo window; same mechanism, demo label mandatory).
- Browser flows other than approve / claim_timeout (demo window) /
  dispute→resolve / USDC approve: fallback, cancel, refund_expired,
  TTL extend, multi-milestone, wrong-network rejection in UI.
- TTL archive/restore on the live network; any keeper service.
- Mainnet anything; real users; market demand (**evidence of market: zero** —
  no user interviews, waitlist, or usage beyond our own test accounts).

## Out of scope in v1

Mainnet deployment, tokens beyond the XLM/USDC allowlist, arbiter replacement
or decentralised/staked arbitration, off-chain notifications, reputation,
identity/KYC, rupiah off-ramp, confidentiality of terms, and any admin or
upgrade mechanism. Adding any of these changes the threat model and requires
re-review before real funds are involved.
