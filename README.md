# Family SafeWord Vault — on the TitipTuntas escrow engine

[![CI](https://github.com/xkreyss-arch/family-safeword-vault/actions/workflows/ci.yml/badge.svg)](https://github.com/xkreyss-arch/family-safeword-vault/actions/workflows/ci.yml)

> **CI status:** public CI is live and green — first green run
> [50622361402](https://github.com/xkreyss-arch/family-safeword-vault/actions/runs/50622361402)
> (20 Dec 2026): cargo test for every contract crate (family-vault 28,
> escrow 35, counter-skeleton), static frontend probes, and a
> tracked-file secret scan.

**A voice clone can sound exactly like your child. Family money must not move on a voice.**

Family SafeWord Vault is a family emergency vault on **Stellar testnet**
(Soroban), built for Stellar Hacks: Full Orbit on top of the TitipTuntas
milestone-escrow engine in this same repo. No single person — and no voice
clone — can move family money alone: releases need **2 of 3 guardians**,
must **wait out a mandatory delay**, survive **any guardian's veto**, and
stay **under a cap that applies per request and cumulatively per 24 hours**.
The safeword is an extra layer, not
identity proof.

> Safeword is a shared secret, not proof of identity. The vault protects
> you even if the safeword leaks: no single person can move the money,
> every release waits, and any guardian can veto.

This is **not** an unqualified "anti-deepfake" claim: a deepfake that
convincingly fools two guardians at once still wins (see *Honest limits*).
What the contract guarantees is narrower and provable — panic, one stolen
key, or a leaked safeword alone cannot move the money.

- **Live frontend (testnet):** https://xkreyss-arch.github.io/family-safeword-vault/
- **Live proof check (judges, no wallet):** https://xkreyss-arch.github.io/family-safeword-vault/proof.html — verify vault state and transaction receipts live from testnet RPC + Horizon in your browser; collects nothing.
- **Demo videos (English subtitles, Stellar testnet):**
  **attack video — real screen recording** of the redesigned-UI
  Freighter run on vault #4 (setup → accept 3/3 → fund → leaked-safeword
  request → guardian veto → legitimate 2-of-3 release),
  74.3 s, only waiting/loading time cut (disclosed on screen; opening
  call card is generated and labelled SIMULATED), persistent
  "STELLAR TESTNET · DEMO DELAY 60s (PRODUCTION ≥1H)" label —
  https://xkreyss-arch.github.io/family-safeword-vault/demo-family-attack.mp4
  (same URL as the previous pre-redesign cut; file
  `docs/demo-family-attack.mp4`; disclosure
  `docs/family-video-attack.md`, E2E evidence
  `docs/family-e2e-ui-redesign.md`); v1 kill-gate screen
  recording, 82 s —
  https://xkreyss-arch.github.io/family-safeword-vault/demo-family.mp4; and,
  distinct from the attack recording, the v3 end-to-end **screenshot
  montage** of the same Freighter run (not a screen recording, labelled
  as such), 80 s —
  https://xkreyss-arch.github.io/family-safeword-vault/demo-family-v3.mp4
  (live on Pages, byte-identical to `docs/demo-family-v3.mp4`;
  `docs/family-video-v3.md`). The v3 proof itself is the transactions
  below.
- **Family vault contract v3 (testnet, current frontend target):**
  `CD6NFUI6NXKPTKR5XCIKQRS3RLK57JQZHF4RUPEX6VQ6MT6HJG5CM7ZD`
  ([explorer](https://stellar.expert/explorer/testnet/contract/CD6NFUI6NXKPTKR5XCIKQRS3RLK57JQZHF4RUPEX6VQ6MT6HJG5CM7ZD))
  — rolling 24 h cap, guardian rotation/recovery, guardian accept-role
  gate (3/3 before funding), contract delay floor (≥1 h; 60 s only as a
  labelled on-chain DEMO mode), cooldown/expiry/one-active-request,
  plain-account-only guardians/recipients, salted safeword hash, and the
  M1 fix: an expired rotation proposal no longer blocks releases (it is
  auto-cleared atomically by the next `request_release`, or anyone can
  clear it via the permissionless `expire_rotation`).
  Evidence: `docs/family-vault-v3.md`, `docs/family-frontend-v3.md`.
- **Family vault contract v2 (testnet, superseded proof):**
  `CAARZDP6Q5XUUM56ZU72LZTAGATW3B3TAWDA67DHWT63QLKJRYCJVDCH`
  ([explorer](https://stellar.expert/explorer/testnet/contract/CAARZDP6Q5XUUM56ZU72LZTAGATW3B3TAWDA67DHWT63QLKJRYCJVDCH))
  — the C1–C8 deploy; its QC found the M1 rotation-liveness issue that v3
  closes. Evidence: `docs/family-vault-v2.md`, `docs/family-v2-qc-qa.md`.
- **Family vault contract v1 (testnet, kill-gate proof below):**
  `CB4YFKQIW4LNKT6TBB2LSXQDNJWCZGTBAVGZR2G7OAPJ5DYAEPRZ7S4H`
  ([explorer](https://stellar.expert/explorer/testnet/contract/CB4YFKQIW4LNKT6TBB2LSXQDNJWCZGTBAVGZR2G7OAPJ5DYAEPRZ7S4H))
- **Escrow contract (testnet, the foundation):**
  `CD3N653PHBSCWWR7Y74IN6XYSUOJEL4QQHCVXRDB3OR4FEUXWAPWHRQV`
  ([explorer](https://stellar.expert/explorer/testnet/contract/CD3N653PHBSCWWR7Y74IN6XYSUOJEL4QQHCVXRDB3OR4FEUXWAPWHRQV))

## Try it in 60 seconds (judges, no wallet)

1. Open https://xkreyss-arch.github.io/family-safeword-vault/ — the judge
   demo reads **vault 0 of contract v3** live from testnet RPC (no wallet):
   a labelled DEMO vault where all 3 guardians accepted their role, no
   rotation proposal is stored, and request #0 is **Executed** (1 XLM,
   counted against the 24 h cap; vault balance 4 XLM). Pages serves
   `docs/` from this repo and the v3 frontend is live there
   (QA-verified byte-identical to this repo, `docs/family-v3-qa.md`).
2. The current-contract proof is **vault 1 of contract v3**: a 20-transaction
   Freighter end-to-end run (guardian accept 3/3 with funding locked before,
   leaked-safeword attack vetoed, legitimate 1 XLM release after the DEMO
   delay, cumulative 24 h cap blocking an over-quota request, guardian
   rotation + re-accept + new guardian releasing 0.5 XLM; recipient
   10000 → 10001.5 XLM exactly, vault balance 3.5 XLM). Key transactions:
   [attack veto](https://stellar.expert/explorer/testnet/tx/35d23c02653b7252631baaac1248d672ef2bd99b444d2fba22c7e885228a8118),
   [legitimate release](https://stellar.expert/explorer/testnet/tx/b879e23357c7531f38c861c35a5c1b7960c2b004d7215faa731741e9ea56f5bc),
   [rotation executed](https://stellar.expert/explorer/testnet/tx/16809cdf1d097759e395d401136fe2f0b6f2ec13814a8f05b0803b253c663e5c),
   [new guardian release](https://stellar.expert/explorer/testnet/tx/49f6fd9904725b437a44d719d6ab0b9be72456ba9484a512260d14fc5ce61cb1).
   Full table: `docs/family-e2e-v3.md`. The redesigned UI was then run
   end to end again on **vault #4** (create → accept 3/3 → fund 5 XLM →
   leaked-safeword attack vetoed → legitimate release after the DEMO
   delay, recipient +1 XLM exactly, vault 4 XLM; 10 transactions, all
   SUCCESS): [attack veto](https://stellar.expert/explorer/testnet/tx/fbe99a830bad3a9cb62ff0d751e47760d0b45c6fba925848904dc6df8c495a6c),
   [legitimate release](https://stellar.expert/explorer/testnet/tx/3b714802343dd215867d4cc4b24512819b4bfcc07754e5df9b9aff77c6980922).
   Full table: `docs/family-e2e-ui-redesign.md`; live Pending screenshot
   `docs/ui-redesign/after-pending-live-1280.png`. Watch it as a real
   screen recording (74.3 s, English subtitles, waiting time cut and
   disclosed, testnet/DEMO-delay label throughout):
   https://xkreyss-arch.github.io/family-safeword-vault/demo-family-attack.mp4
3. The production-delay proof is **vault 2 of contract v3**: a non-demo
   vault (`delay_secs=3600`, `demo_mode=false`) driven end to end via
   Stellar CLI on testnet — create → guardian accept 3/3 → fund 3 XLM →
   request 1 XLM → approve 2-of-3 → early execute rejected in simulation
   (error #10 DelayNotElapsed, 0 transactions sent) → after a real
   1-hour wait, execute released exactly 1 XLM (recipient +1.0000000 XLM
   exactly, vault balance 2 XLM):
   [production-delay execute](https://stellar.expert/explorer/testnet/tx/6ea35f82e071db6bbae728167ee3d681d5516b0ac96535ba7e1128dae258c980).
   This run was CLI, not Freighter popups (Freighter is proven in the
   vault 1 run above, at the labelled DEMO delay) — the two are not
   combined into a "production delay via Freighter" claim. Full table:
   `docs/family-prod-delay-e2e.md`. The same production delay is now also
   proven with **USDC** on **vault 6** (non-demo, `delay_secs=3600`, via
   Stellar CLI: accept 3/3 → fund 2 USDC → request 1 USDC → approve 2-of-3
   → early execute rejected #10 in simulation → after a real 1-hour wait,
   exactly 1.0000000 USDC released, recipient 1.0000000 → 2.0000000 USDC,
   vault 1 USDC left):
   [USDC production-delay execute](https://stellar.expert/explorer/testnet/tx/1e72a88658dde02b66fc5df4b420a6b5f6da8c8f4b35e1d346dc8f9e7abaa283).
   Full table: `docs/family-usdc-prod-delay-e2e.md`. USDC via the Freighter
   popup remains unproven and is not claimed. Verify all of it live, no
   wallet: https://xkreyss-arch.github.io/family-safeword-vault/proof.html
4. The kill-gate vault from the video recording is **vault 1 of contract
   v1** (explorer link above): request #0 is the leaked-safeword attack,
   **Vetoed**; request #1 is **Executed** (+1 XLM exactly to the
   recipient); request #2 is the delay-proof request, vetoed in cleanup.
   Verify:
   [veto of the attack](https://stellar.expert/explorer/testnet/tx/80ad8ad1523e3fd79e4ee905f9f1b04ed198f1ad4c916e7270a8bdd481b9417c)
   and
   [legitimate release](https://stellar.expert/explorer/testnet/tx/d9e2760014849974488dcf637d4a80e6febef68e2fa794963be9c82646f45626).
5. Optional wallet flow: install Freighter, switch to **Testnet**, fund via
   Friendbot, connect, and create your own vault. Guardians must each
   accept their role (3/3) before funding opens; the page includes a
   plain-language assisted-guardian guide. The 60-second delay exists only
   as a labelled on-chain **DEMO** mode; family vaults require ≥1 hour,
   enforced by the contract itself.

## Prior art — what already exists, and what is different here

Delay, veto, multisig, guardian recovery and spending caps are **not new
primitives** on Stellar, and this project does not claim to be the first or
only family/guardian wallet. What we sell is one specific moment — a fake
family voice demanding urgent money — plus on-chain proof that the defense
holds in that moment.

| Project | What it does | How this vault differs |
|---|---|---|
| [Lifeboat](https://github.com/codemagician1949/lifeboat) (Full Orbit, Dec 2026) | Broader family smart wallet, live on testnet: large transfers wait 24/48/72 h and can be vetoed by guardians (separate-device `/join` flow), a duress PIN opens a decoy wallet that really pays while the real one freezes, rescue goes only to the owner's vault, plus recovery, an inheritance switch (contract-tested), a risk copilot, Web Push/Telegram alerts and a sourced market section. Zero outside users yet, by its own README. | Lifeboat protects against more situations, above all physical coercion. This vault is narrower on purpose: one moment — a cloned family voice demanding urgent money — defended by positive 2-of-3 guardian approval (not merely the absence of a veto), a mandatory delay, any guardian's veto, a per-request plus rolling-24 h emergency cap, and a safeword that is assumed leaked. |
| [Family Haven](https://lumenloop.com/media/stellar-vietnam-builder-series-2-inside-family-haven-apac) (APAC hackathon winner) | Non-custodial family wallet: daily payments, guardian protection, recovery + inheritance, passkey, spending policy; recovery needs ≥3 guardians + 24 h timelock + owner veto. Guardian approval was still a database record, not an on-chain signature (Aug 2026). | Family Haven is a daily wallet + recovery product with better passkey UX. Here guardian approval and veto are enforced by the contract itself, and the product is only the emergency-release moment, not daily spending. |
| [Perch](https://theaha.co/open-source/perch/) + [Nido](https://www.nido.fyi/how-recovery-works/) | Policy layer / passkey smart wallet: spending caps, session keys, guardian or ZK recovery with a waiting period and veto. Perch contracts live on mainnet (Oct 2026); Nido wallets run on Perch accounts. | Perch/Nido are account infrastructure with real deployment we do not have. We are a consumer family flow on top of plain accounts: no passkey, no session keys — three named guardians, a delay, a veto, a cap, a safeword. |
| [Volta Circuit](https://docs.voltacircuit.com/stellar/v2/) | Enterprise multisig vault: proposal voting, execution/config timelocks, cancel, reject threshold; audited (Zellic, Oak Security). | Volta proves delay + veto + threshold is audited commodity infrastructure for treasuries. Our difference is who it protects and when: a panicked family member, not a treasury team. |

Why narrowness is the design here, with receipts: the attack we test is a
request made with the *correct, leaked* safeword — it still cannot move
money alone, and a guardian veto kills it permanently (vault 1,
tx `35d23c02…`; redesigned-UI run on vault 4, tx `fbe99a83…`; real screen
recording, 74.3 s, DEMO delay labelled). Funding cannot open until all 3
guardians have accepted their role on-chain (error #17 before 3/3), a
sequence of small requests cannot drain past the 24 h cap (error #16),
guardian rotation plus re-accept is proven end to end (tx `16809cdf…`),
and the production delay floor is proven with a real one-hour wait, not a
ledger-time jump (vault 2, early execute rejected #10, then exactly 1 XLM
released, tx `6ea35f82…`; CLI run, labelled as such). The interface speaks
plain Indonesian for the elderly parent at the centre of the call. What we
do not have, stated plainly: no duress decoy, no inheritance, no built-in
push (guardian alerts run through an optional watcher), and zero real
users — the same zero our broader neighbour honestly reports. Delay, veto,
caps and guardians are not new primitives; the claim is only that this one
family moment is defended end to end, on testnet, with transactions anyone
can open.

### Key end-to-end transactions (contract v3; vault 1 Freighter, vault 2 CLI)

| Step | Transaction |
|---|---|
| Create vault 1 (cap 2 XLM, labelled DEMO delay 60 s) | [d47f6c11…](https://stellar.expert/explorer/testnet/tx/d47f6c1123803f9f4eceb3e6b9c5f444db4d5802bd983df05d4ae22e757d1a60) |
| Guardian accept 3/3 (funding locked before) | [d6415c64…](https://stellar.expert/explorer/testnet/tx/d6415c64a0854865e079b48f59d962f1d9b228c3fc5714f37ae96bb35853309c) · [0a2842ba…](https://stellar.expert/explorer/testnet/tx/0a2842ba9253a036dd8b4b1c4ee80ec291d7399b96c7e02c5874782c101ac2bf) · [c39a43b7…](https://stellar.expert/explorer/testnet/tx/c39a43b7859b96077536e4a4541fd717418f05cc3956747404e9f63c3550b444) |
| Fund 5 XLM | [d244699b…](https://stellar.expert/explorer/testnet/tx/d244699b84c432fe9d1a3e2b318ad766d0ef8fca66695f8f44c4d1b6768bfbbf) |
| Attack: request with leaked correct safeword | [8c4c6adc…](https://stellar.expert/explorer/testnet/tx/8c4c6adc456c0ad0234d7008d1a182a34a318886e3654c1dae263843afecc2ba) |
| Guardian veto → Vetoed (execute then rejected #9) | [35d23c02…](https://stellar.expert/explorer/testnet/tx/35d23c02653b7252631baaac1248d672ef2bd99b444d2fba22c7e885228a8118) |
| Legitimate request + approve 2-of-3 | [c3be3f52…](https://stellar.expert/explorer/testnet/tx/c3be3f521279da304ebdbde0022f242fc161a801457da19067a3ba427f37a6bd) · [4bc85da0…](https://stellar.expert/explorer/testnet/tx/4bc85da081523fceaa879f5098a58b79cbec894b42c15525ace7c13bc936b269) |
| Execute after delay → recipient +1 XLM exactly | [b879e233…](https://stellar.expert/explorer/testnet/tx/b879e23357c7531f38c861c35a5c1b7960c2b004d7215faa731741e9ea56f5bc) |
| Guardian rotation executed + re-accept 3/3 | [16809cdf…](https://stellar.expert/explorer/testnet/tx/16809cdf1d097759e395d401136fe2f0b6f2ec13814a8f05b0803b253c663e5c) · [9be9089a…](https://stellar.expert/explorer/testnet/tx/9be9089a983d278f4779ddfd7cbd81e792a5b3c1a2dc19df9205717d49639037) |
| New guardian release 0.5 XLM | [49f6fd99…](https://stellar.expert/explorer/testnet/tx/49f6fd9904725b437a44d719d6ab0b9be72456ba9484a512260d14fc5ce61cb1) |
| Production delay (vault 2, non-demo 3600 s, via Stellar CLI — not Freighter; early execute rejected #10) | [6ea35f82…](https://stellar.expert/explorer/testnet/tx/6ea35f82e071db6bbae728167ee3d681d5516b0ac96535ba7e1128dae258c980) |
| USDC end to end (vault 5, via Stellar CLI at the labelled DEMO delay — not Freighter; fund 3 USDC, early execute rejected #10, recipient +1.0000000 USDC exactly, vault 2 USDC left) | [b5de3880…](https://stellar.expert/explorer/testnet/tx/b5de38802848d3b1b9502180c6898ff656b41fc6efcc55d2c0d59291277437cc) |
| USDC at production delay (vault 6, non-demo 3600 s, via Stellar CLI — not Freighter; fund 2 USDC, early execute rejected #10, real 1-hour wait, recipient +1.0000000 USDC exactly, vault 1 USDC left) | [1e72a886…](https://stellar.expert/explorer/testnet/tx/1e72a88658dde02b66fc5df4b420a6b5f6da8c8f4b35e1d346dc8f9e7abaa283) |

Rejected without a transaction (simulation): wrong safeword #8, over-cap #6,
cumulative-cap #16, fund-before-accept #17, execute-before-delay #10,
execute-after-veto #9. Full 20-tx table: `docs/family-e2e-v3.md`;
production-delay table: `docs/family-prod-delay-e2e.md`; USDC tables:
`docs/family-usdc-e2e.md` (DEMO delay) and
`docs/family-usdc-prod-delay-e2e.md` (production delay).

## Market — who this is for, with numbers (and what we do not have)

**Named first buyers (hypothesis, not traction):** (1) Indonesian migrant
workers who already send money home — the worker abroad funds a capped
emergency vault that parents at home cannot be rushed into releasing by
a fake voice; (2) adult children / caregivers of elderly parents in
Indonesia who coordinate family money across distance. **We have zero
real users, zero paying customers, and zero interviews completed.**
Outreach material is prepared and a waitlist page exists
(https://xkreyss-arch.github.io/family-safeword-vault/waitlist.html — it
collects nothing server-side), but nothing has been sent. Everything
below is problem size from public data, not demand for this product.
Full sourced table, scope labels, and rejected statistics:
`docs/pasar-data-publik-20des.md` (accessed 20 Dec 2026).

**Why now — the exact scam is officially named, and AI reports are
climbing from a small base.** Indonesia's OJK/Satgas PASTI warned on
15 Nov 2025 about AI voice cloning of family members and deepfakes
([OJK](https://ojk.go.id:443/id/berita-dan-kegiatan/info-terkini/Pages/Satgas-PASTI-Imbau-Masyarakat-Waspadai-Penipuan-Menggunakan-AI.aspx));
Komdigi repeated the family-voice warning in Oct 2026. Reports to
Indonesia's Anti-Scam Centre (IASC) indicated as AI-assisted grew from
13 at end-2024 to 1,379 by Jun 2026 and about 2,200 by 10 Dec 2026,
nearly 40% deepfake-related (face/voice/chatbot/trading combined — not
family voice alone; OJK statements via press, labelled secondary in our
doc). For scale only: *all* IASC fraud reports reached 780,706 by
30 Nov 2026, and reported losses for all fraud were Rp7.8 trillion in
the year to 11 Nov 2025 — that is all fraud, not deepfake, and we do
not claim otherwise. In the US, the FBI IC3's 2025
report puts reported losses to grandparent/"distress" voice-cloning
scams at over US$5 million (a small reported floor, not a total), inside
22,364 AI-mentioning complaints with US$893 million in associated
losses (all AI modes, mostly investment). Deloitte's often-quoted
US$40 billion by 2027 is a projection for *all* genAI fraud in US
banking, not a measured family-scam loss.

**Reported cases — this call has already happened to real people
(news background, not our users).** None of the people below used this
product; they prove the problem and its pattern, not demand for this
vault. In Indonesia, a Malang resident transferred Rp80 million after
a call from a new number in a voice exactly like a close friend asking
for a transfer — disclosed by OJK Malang in Oct 2026, which said the
perpetrator studied the target's speech from social media and cloned
the friend's voice ([OALA.id, 25 Nov 2026](https://oala.id/kloning-suara-ai-warga-malang-rugi-rp80-juta/);
adjacent pattern — a friend's voice, not family's). OJK's 4 Aug 2026
press conference put AI-indicated IASC reports at 1,379 to end-Jun
2026, including fake calls using voice/face cloning, while noting the
most-reported mode was investment deepfakes of public figures
([RCTI+](https://www.rctiplus.com/news/detail/ekonomi/5444163/ojk-terima-1-379-aduan-kasus-penipuan-berbasis-ai--modus-paling-banyak-deepfake-tokoh-publik)).
Globally the exact family version is on record: in Jan 2023 a
Scottsdale mother heard her 15-year-old daughter's crying voice saying
she had been kidnapped, then a man demanded US$50,000 cash — her
daughter was safe and no money moved (US Senate hearing account,
Nov 2023, [Sen. Kelly](https://www.kelly.senate.gov/newsroom/press-releases/watch-sen-kelly-highlights-danger-of-ai-scams-in-senate-hearing/));
a Philadelphia father testified a call in his son's exact voice and
cadence claimed a car accident and arrest, after which a supposed
lawyer pressed him to wire US$9,000 bail within two hours — he stopped
only when his real son FaceTimed him ([AARP, updated 13 Feb 2025](https://Www.Aarp.org/money/scams-fraud/info-2019/grandparent.html?intcmp=AE-FRDSC-GCP-FRC-SS3)).
Regulators name the same pattern: the FBI warned on 3 Dec 2024 that
criminals clone a loved one's voice to impersonate a relative in
crisis asking for immediate money or ransom, and advised a family
secret word ([FBI IC3](https://www.ic3.gov/PSA/2024/PSA241203)); the
FTC warned in Mar 2023 that a short online clip is enough to clone a
family member's voice for a fake jail emergency ([FTC](https://consumer.ftc.gov/articles/scammers-use-fake-emergencies-steal-your-money)).
The pattern in every case is urgency plus secrecy plus a second
"authority" caller, so one panicked person moves money alone and
immediately — which is why this vault answers with delay, positive
2-of-3 approval, any-guardian veto, and a cap, with the safeword
assumed leaked. Full sourced table with honest limits per case:
`docs/berita-latar-masalah-23des.md`. **Zero real users remains the
position; news is not traction.**

**The money and the receiving generation are both large.** Remittances
from Indonesian migrant workers reached about Rp288 trillion in 2025,
up about 14% from Rp253 trillion in 2024 (Bank Indonesia data cited by
the migrant-worker ministry; stock about 4.2 million workers abroad) —
money already moving across distance to family at home, the exact
geometry a fake emergency call targets. People aged 60+ were 11.97% of
Indonesia's 284.67 million people in 2025, up from 9.93% in 2020
(BPS SUPAS 2025), heading toward about 20% by 2045. Elder-fraud losses
are measured in the US, not Indonesia: complainants 60+ reported
US$7.748 billion to FBI IC3 in 2025 (+59% year on year, all internet
crime), and the FTC recorded reported fraud losses at 60+ rising about
fourfold from 2020 to 2024 (US$2.4 billion; separate reporting systems —
not added together, and not proof of Indonesian demand).

**Unit cost, measured from our own testnet transactions (not a mainnet
quote).** Recomputed from final Horizon balance deltas in our two full
Freighter runs (`docs/family-e2e-v3.md`, `docs/family-e2e-ui-redesign.md`):
1.43 XLM in fees across the 20-transaction vault-1 run and 1.23 XLM
across the 10-transaction vault-4 run — **0.07–0.12 XLM per transaction**
on testnet, so a request + approve + execute release is on the order of
0.2–0.4 XLM in fees. Testnet fees do not predict mainnet fees, and this
excludes support/onboarding/notification costs we have not built.

**Price hypothesis (untested, labelled as such):** Rp15,000–30,000/month
per family, or free with a small release fee. Anchors, not proof: our
direct rival Lifeboat hypothesises about US$1.99/month per protected
parent (also untested, zero paying users by its own README); no public
consumer price was found for Family Haven, Perch/Nido, or Volta; US
family-money controls that do charge (Greenlight Family Shield
US$19.98/month per family, True Link US$12/month per card) show the
category can be paid for in a mature market, not that Indonesian
families will pay us. No one has agreed to pay anything.

**What would change our mind:** if interviewed migrant-worker families
say the emergency money already sits in a bank account a parent can
drain in one transfer and they would not move it, or if elderly
guardians cannot complete the accept/approve/veto flow even assisted,
this is a good contract with no market. Those tests are prepared, not
done.

## How the defense works (in this order)

1. **No unilateral movement** — a release needs approvals from 2 of the 3
   guardians (the requester counts as the first; a second, different
   guardian must approve).
2. **Mandatory delay** — every release waits out the vault's delay, even
   with two instant approvals. Fast approval never cuts the delay.
3. **Any guardian can veto** — one veto cancels the request permanently,
   at any point before execution, including after the delay has passed.
4. **Cap per request and per 24 hours** — no single request, and no
   sequence of small requests within a day, can exceed the family's
   emergency cap (rolling window, enforced in the contract).
5. **Safeword last** — a correct safeword only *opens* a request. It does
   not release anything, does not shorten the delay, and does not lower
   the 2-of-3 threshold. A wrong safeword is rejected by the contract.

No admin, no pause, no withdraw, no setters; the token allowlist (XLM and
USDC SACs on testnet) is immutable from the constructor. Every step emits
a public event, and persistent state (`get_vault` / `get_request`)
reconstructs the receipt after RPC event retention expires.

## Proof on testnet (real transactions; Freighter and CLI runs labelled)

**Current contract v3, end to end (16 Dec 2026).** Vault 1 of v3 (cap
2 XLM, **60-second labelled DEMO delay**, funded 5 XLM) was driven through
this repo's UI with real Freighter popups — 20 write transactions, all
SUCCESS, independently re-verified via RPC/Horizon: create → guardian
accept 1/3 → 2/3 → 3/3 (funding locked with error #17 before 3/3) → fund
5 XLM → leaked-safeword attack request **Vetoed** by guardian 3 →
legitimate 1 XLM release executed after the delay (recipient +1 XLM
exactly) → cumulative 24 h cap rejecting a 1.5 XLM salami request (#16)
→ guardian rotation (both other guardians approve, delay, execute,
replacement re-accepts) → new guardian releasing 0.5 XLM (recipient
10000 → 10001.5 XLM exactly, vault 3.5 XLM). Wrong-safeword (#8),
over-cap (#6), execute-after-veto (#9) and execute-before-delay (#10)
rejections are proven by simulation (0 transactions sent for rejections).
The run drove the repo UI served locally; the same files are now live on
Pages, QA-verified byte-identical to this repo (`docs/family-v3-qa.md`:
fresh clone, 28/28 family-vault + 35/35 escrow tests, deployed WASM hash
reproduced from this source). Full evidence: `docs/family-e2e-v3.md`.

**Production-delay end to end (contract v3, vault 2, 16 Dec 2026).**
A non-demo vault at the production minimum delay (`delay_secs=3600`,
`demo_mode=false`, cap 2 XLM, funded 3 XLM) was driven via Stellar CLI
against testnet RPC: create → guardian accept 3/3 → fund → request
1 XLM → approve 2-of-3 → early execute rejected (error #10
DelayNotElapsed, proven by simulation, 0 transactions sent) → after a
real 1-hour wait (executed 3,645 s after the request, 45 s after the
delay elapsed; `execute_after` = `created_at` + 3600 s exactly),
[execute](https://stellar.expert/explorer/testnet/tx/6ea35f82e071db6bbae728167ee3d681d5516b0ac96535ba7e1128dae258c980)
released exactly 1 XLM (recipient +1.0000000 XLM exactly, vault balance
2 XLM), all write transactions SUCCESS on Horizon. Boundaries, stated
exactly: this run was **CLI, not Freighter popups** — Freighter is
proven in the vault 1 run above at the labelled 60-second DEMO delay,
and the two are not combined into a "production delay via Freighter"
claim; testnet only; delays longer than 1 hour are the same code path,
unit-tested, not run live. Full evidence:
`docs/family-prod-delay-e2e.md`.

**Kill-gate K1–K6 (contract v1, the video recording).** Vault 1 (cap
2 XLM, **60-second DEMO delay**, funded 5 XLM) was driven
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

**v3 status, stated exactly:** contract v3 is deployed on testnet with
28/28 unit tests and a CLI smoke of the changed paths (a live unapproved
rotation still blocks requests with #23 and refuses expiry with #28,
owner cancel, then a normal delayed release) — `docs/family-vault-v3.md`;
the v2 QC/QA that found the M1 liveness issue is `docs/family-v2-qc-qa.md`.
The frontend in this repo targets v3 and is live on Pages byte-identical
(QA above); read-only RPC/render probes pass against it
(`scripts/family-v2-e2e/`). Public CI is green (see badge at the top), the successful expire/auto-expire path is proven by unit
tests only (7-day proposal expiry cannot be time-travelled on testnet).
Videos: the attack video is a real screen recording (waits cut, disclosed); v1 is a screen recording; v3 is a labelled screenshot montage
of the real run, not a recording.

## Honest limits

- **Testnet only.** No mainnet deployment, no real funds, **no real users
  yet** — every account above is a Friendbot test account.
- **Both delays are proven, by different runs.** The Freighter UI run
  (vault 1) used the labelled 60-second DEMO delay; the production
  minimum 1-hour delay is proven end to end on vault 2 via Stellar CLI
  (early execute rejected #10 in simulation, real 1-hour wait, execute
  tx `6ea35f82…` above) — not via Freighter popups. In v2/v3 the
  contract itself enforces the floor: non-demo vaults require ≥1 hour
  and 60 seconds is only possible as stored, labelled `demo_mode`.
  Delays longer than 1 hour (days) are the same code path, unit-tested,
  not run live.
- **The safeword is not identity proof, and its plaintext is public** in
  the `request_release` transaction forever. v2/v3 salt the stored hash
  (`sha256(salt || safeword)`, public salt), which stops rainbow tables
  but not offline brute force of a weak phrase. Assume it leaks — the
  2-of-3 + delay + veto + caps must hold without it. Never reuse a real
  password as a safeword.
- **Colluding 2-of-3 guardians win.** Two guardians acting together (or
  one person holding two keys, or two guardians fooled by the same
  deepfake) can release funds after the delay if the third does not veto.
  The vault protects against outside scammers and one-person panic, not
  against a malicious or deceived majority.
- **Rotation rescues one guardian, not two.** v2/v3 add the cumulative
  24 h cap, guardian accept-role (3/3 before funding), and rotation (both
  other guardians approve + delay + replacement re-accepts; the replaced
  guardian cannot block their own removal; the owner can only cancel).
  Two lost guardian keys still lock funds permanently, and two colluding
  guardians can release up to the 24 h cap. The v2 QC Medium M1 is closed
  in v3 only to this extent: an *expired* rotation proposal no longer
  blocks releases and needs no owner to clear (auto-cleared atomically by
  the next request, or anyone's permissionless `expire_rotation`). A
  *live* unapproved proposal still blocks releases until it expires —
  at most 7 days per proposal — and a griefer who files a fresh proposal
  right after expiry, before a guardian's request lands, can extend the
  block by another 7 days; the atomic auto-clear shrinks that race window
  to one guardian transaction sent right after expiry but does not remove
  it mathematically. The successful expire/auto-expire path is unit-test
  proven only, not live (7-day expiry). The owner can still cancel a
  legitimate rotation — a deliberate anti-collusion counterweight.
- **USDC is proven inside the family vault v3 via Stellar CLI, at both
  the labelled DEMO delay and the production delay** (vault 5, 23 Dec
  2026: trustlines, DEX acquisition, exactly 1 USDC after 60 s;
  vault 6, 23 Dec 2026: non-demo 3600 s, early execute rejected #10,
  exactly 1 USDC after a real 1-hour wait;
  `docs/family-usdc-e2e.md`, `docs/family-usdc-prod-delay-e2e.md`).
  USDC via the Freighter popup is not proven — the Freighter proof is
  XLM (vault 1); the runs are not combined into stronger claims.
- Balances, requests, and vetoes are public on-chain. This is not a
  privacy product. An idle vault can be archived if nobody extends its
  TTL; archive/restore is not yet proven live.

## The foundation: TitipTuntas milestone escrow

Family SafeWord Vault reuses the patterns proven first in **TitipTuntas**,
a milestone escrow for Indonesian freelancers who work outside platforms
(live at https://xkreyss-arch.github.io/family-safeword-vault/escrow.html): on-chain term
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

## How to run

One command starts the demo (zero-build static frontend in `docs/`, the
same files GitHub Pages serves; no environment variables or secrets are
required, Python 3 only):

```bash
python3 -m http.server --directory docs 8000
# then open http://localhost:8000/ — demo vault 0 reads live testnet
# state with no wallet; Freighter (testnet) only for signing paths.
```

Contract tests (Rust toolchain / cargo; Stellar CLI only for
building/deploying):

```bash
cargo test --manifest-path contracts/family-vault/Cargo.toml  # 28 tests
cargo test --manifest-path contracts/escrow/Cargo.toml        # 35 tests
```

CI (`.github/workflows/ci.yml`, live and green — see badge at the top)
runs `cargo test` for every contract crate, probes the static frontend
(including the family page, waitlist and demo video), syntax-checks the
JavaScript and guardian-notification watcher, and scans tracked files for
Stellar secret keys. A read-only
live probe of the frontend's contract config can be run any time with
`node scripts/family-v2-e2e/probe-readonly.cjs` (simulations only, no
transactions, no secrets).

See `STATUS.md` for project status and the road to submission,
`docs/family-vault-v3.md` for the current vault contract,
`docs/family-frontend-v3.md` for the v3 frontend/E2E status, `INTERFACE.md`
for the frozen escrow interface, and `docs/family-threat-qc.md` for the
threat model behind every claim on this page. License: MIT.
