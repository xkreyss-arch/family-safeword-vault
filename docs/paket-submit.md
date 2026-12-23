# Paket Submit — Stellar Hacks: Full Orbit (DoraHacks)

Kemasan Submit → PM Stellar. Disusun 16 Des 2026, **difinalkan 20 Des
2026** (jalur tanpa interaksi manusia/outreach: waitlist publik
https://xkreyss-arch.github.io/family-safeword-vault/waitlist.html —
tanpa pengumpulan data server, pengunjung menyusun + mengirim teksnya
sendiri; nol pendaftar diklaim). Nilai terakhir terukur Judgement
**82/100 Stellar** per 20 Des malam (W29/I18/M16/C19 sesudah CI publik
hijau; standar 85 belum tercapai tanpa pengguna nyata). Keadaan terbukti:
frontend v3 + video v3 live GitHub Pages byte-identik repo (QA
`docs/family-v3-qa.md`), kontrak v3 testnet, E2E Freighter v3 20/20 tx
SUCCESS (`docs/family-e2e-v3.md`), E2E delay produksi 1 jam vault #2 via
CLI tx execute `6ea35f82…` (`docs/family-prod-delay-e2e.md`), panel eksternal malam 20 Des 2/2 model hidup OK
(`docs/panel-judgement-20des-malam.md`, internal), CI publik hijau run 50622361402 (20 Des 2026, badge terpasang).

Target submit internal **28 Des 2026**; deadline 29 Des 2026 20.00 UTC
= 30 Des 03.00 WIB (metadata resmi /detail ter-fetch; /rules masih 405). **Rules resmi DoraHacks belum
ter-fetch langsung (HTTP 405)** — field form persis di bawah adalah
jawaban siap tempel untuk pertanyaan yang mungkin, bukan kutipan form
resmi. Verifikasi browser-live rules + form wajib sebelum submit
(checklist §9). Placeholder ditandai `[BELUM ADA: …]` — hanya untuk yang
memang belum ada; jangan submit dengan placeholder tersisa tanpa
keputusan PM.

---

## 1. Judul + tagline (siap tempel)

**Project name:**
```
Family SafeWord Vault
```

**Tagline / one-liner:**
```
A voice clone can sound exactly like your child. Family money must not move on a voice.
```

**Short description (≤ ~280 karakter):**
```
Family emergency vault on Stellar testnet: no single person — and no voice clone — can move family money alone. Releases need 2-of-3 guardians, a mandatory delay, survive any guardian's veto, and stay under per-request and rolling 24h caps.
```

## 2. Deskripsi panjang (siap tempel, Markdown)

```markdown
## The problem

AI voice cloning has made "Mum, it's me, send money now" a working scam.
Families agree on a safeword — but a safeword is a shared secret: it
leaks, it gets guessed, and a panicking parent can be talked past it.
One person, one key, or one leaked word should never be enough to move
family emergency money.

## What we built

Family SafeWord Vault is a family emergency vault on Stellar testnet
(Soroban), built on the TitipTuntas milestone-escrow engine in the same
repo. The defense is ordered, and the safeword is deliberately last:

1. **No unilateral movement** — a release needs 2 of 3 guardians.
2. **Mandatory delay** — every release waits out the vault's delay, even
   with two instant approvals. Fast approval never cuts the delay.
3. **Any guardian can veto** — one veto cancels the request permanently,
   at any point before execution.
4. **Caps** — per request and cumulatively per rolling 24 hours, so a
   sequence of small "salami" requests cannot drain the vault in a day.
5. **Safeword last** — a correct safeword only *opens* a request. It
   releases nothing, shortens no delay, and lowers no threshold.

Guardians must each accept their role on-chain (3/3) before funding
opens, so nobody is silently made a guardian. A lost guardian can be
rotated out (both other guardians approve + delay + replacement
re-accepts; the replaced guardian cannot block their own removal). The
contract enforces a delay floor: family vaults require ≥1 hour; 60
seconds exists only as a stored, labelled on-chain DEMO mode. No admin,
no pause, no withdraw, no setters; the token allowlist (XLM and USDC
SACs on testnet) is immutable from the constructor.

## Proof (testnet, real Freighter, real transactions)

- Live frontend (judge demo, no wallet): https://xkreyss-arch.github.io/family-safeword-vault/
- Contract v3: CD6NFUI6NXKPTKR5XCIKQRS3RLK57JQZHF4RUPEX6VQ6MT6HJG5CM7ZD
- 20-transaction end-to-end run on vault 1: guardian accept 3/3 with
  funding locked before, leaked-safeword attack vetoed, legitimate
  1 XLM release after the delay, cumulative 24h cap blocking an
  over-quota request, guardian rotation + re-accept + new guardian
  releasing 0.5 XLM. Recipient 10000 → 10001.5 XLM exactly.
- Production-delay end-to-end run on vault 2 (non-demo, delay 3600 s,
  via Stellar CLI on testnet — not Freighter popups): early execute
  rejected (error #10, simulation, 0 tx sent), then after a real
  1-hour wait execute released exactly 1 XLM (recipient +1.0000000 XLM
  exactly): https://stellar.expert/explorer/testnet/tx/6ea35f82e071db6bbae728167ee3d681d5516b0ac96535ba7e1128dae258c980
- USDC end-to-end run on vault 5 (23 Dec 2026, via Stellar CLI at the
  labelled 60-second DEMO delay — not Freighter): trustlines, 5 USDC via
  DEX path payment, fund 3 USDC, early execute rejected (#10, simulation),
  execute released exactly 1.0000000 USDC (recipient 0 → 1.0000000, vault
  2 USDC left):
  https://stellar.expert/explorer/testnet/tx/b5de38802848d3b1b9502180c6898ff656b41fc6efcc55d2c0d59291277437cc
  (full table docs/family-usdc-e2e.md)
- USDC at production delay on vault 6 (23 Dec 2026, non-demo delay
  3600 s, via Stellar CLI — not Freighter): accept 3/3, fund 2 USDC,
  request 1 USDC, approve 2-of-3, early execute rejected (#10,
  simulation, 0 tx sent), after a real 1-hour wait execute released
  exactly 1.0000000 USDC (recipient 1.0000000 → 2.0000000, vault 1 USDC
  left): https://stellar.expert/explorer/testnet/tx/1e72a88658dde02b66fc5df4b420a6b5f6da8c8f4b35e1d346dc8f9e7abaa283
  (full table docs/family-usdc-prod-delay-e2e.md)
- Live proof check for judges (no wallet, collects nothing):
  https://xkreyss-arch.github.io/family-safeword-vault/proof.html —
  vault state + Horizon receipts verified live in the browser.
- 28/28 family-vault + 35/35 escrow unit tests; fresh-clone QA
  reproduced the deployed WASM hash from this source; the live Pages
  frontend is byte-identical to the repo.
- Demo videos (English subtitles, Stellar testnet): attack video — real
  screen recording of the redesigned-UI Freighter run on vault #4
  (setup, accept 3/3, fund, leaked-safeword request, guardian veto,
  legitimate 2-of-3 release; 74.3 s, only waiting/loading
  time cut and disclosed, opening call card generated and labelled
  SIMULATED, persistent testnet/DEMO-delay label;
  evidence `docs/family-e2e-ui-redesign.md`)
  https://xkreyss-arch.github.io/family-safeword-vault/demo-family-attack.mp4 ;
  v1 kill-gate screen recording (82 s)
  https://xkreyss-arch.github.io/family-safeword-vault/demo-family.mp4 ; and,
  distinct from the attack recording, a v3 screenshot montage of the
  same Freighter run (80 s, labelled not a screen recording)
  https://xkreyss-arch.github.io/family-safeword-vault/demo-family-v3.mp4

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

Guardian notification is a **watcher feature, not built-in push**: the
contract itself sends no push notification. Alerts to guardians only
happen while a watcher process is running and configured to watch the
contract's public events; if the watcher is off, no alert is sent, and
the delay + veto window is the protection that remains. Do not describe
this as native/built-in push in any form answer.

Market size (public data, not traction): remittances from Indonesian
migrant workers reached about Rp288 trillion in 2025 (Bank Indonesia
data cited by the migrant-worker ministry; about 4.2 million workers
abroad); people aged 60+ were 11.97% of Indonesia's population in 2025
(BPS SUPAS 2025, heading to about 20% by 2045); reports to Indonesia's
Anti-Scam Centre (IASC) indicated as AI-assisted grew from 13 at
end-2024 to about 2,200 by 10 Dec 2026, nearly 40% deepfake-related
(face/voice/chatbot/trading combined, not family voice alone), while
reported losses for **all** fraud were Rp7.8 trillion in the year to
11 Nov 2025. Full sourced table: docs/pasar-data-publik-20des.md.

Reported cases (news background, **not our users — zero real users
remains the position**): a Malang resident transferred Rp80 million
after a call from a new number in a cloned close friend's voice,
disclosed by OJK Malang in Oct 2026 (OALA.id, 25 Nov 2026; friend's
voice, adjacent pattern); OJK's 4 Aug 2026 press conference counted
1,379 AI-indicated IASC reports to end-Jun 2026 including fake
voice/face-cloning calls, most-reported mode still investment
deepfakes (RCTI+). The exact family version is on record globally: a
Scottsdale mother heard her 15-year-old daughter's crying voice
claiming kidnapping and a US$50,000 cash demand in Jan 2023, daughter
safe, no money moved (US Senate hearing account, Nov 2023); a
Philadelphia father testified a call in his son's exact voice claimed
accident and arrest, then a supposed lawyer pressed a US$9,000 bail
wire within two hours, stopped only by his real son's FaceTime (AARP,
updated 13 Feb 2025). FBI IC3 (3 Dec 2024) and FTC (Mar 2023) warn of
the same loved-one-in-crisis clone pattern. Urgency + secrecy + a
second "authority" caller is the pattern; delay + 2-of-3 + veto + cap
is the structural answer. Full sourced table with per-case limits:
docs/berita-latar-masalah-23des.md.

Honest limits stay as stated below: two guardians fooled at once still win;
the safeword is a shared secret, not identity proof; there are no real
users yet; this is testnet.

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

Rejected without a transaction (simulation): wrong safeword #8, over-cap #6,
cumulative-cap #16, fund-before-accept #17, execute-before-delay #10,
execute-after-veto #9. Full 20-tx table: `docs/family-e2e-v3.md`;
production-delay table: `docs/family-prod-delay-e2e.md`.

## Honest limits

Testnet only; no mainnet, no real funds, no real users yet. Both delays
are proven by different runs: the Freighter run used the labelled
60-second DEMO delay, and the production minimum 1-hour delay was run
end to end on vault 2 via Stellar CLI (not Freighter popups); delays
longer than 1 hour are the same code path, unit-tested, not run live.
The safeword is not identity proof and its
plaintext is public in the request transaction — assume it leaks; the
2-of-3 + delay + veto + caps must hold without it. Two colluding (or
simultaneously fooled) guardians can release up to the 24h cap. Two
lost guardian keys lock funds permanently. USDC is proven inside the
family vault via Stellar CLI at both the labelled 60-second DEMO delay
(vault 5) and the production 1-hour delay (vault 6, non-demo, exactly
1 USDC released after a real hour; docs/family-usdc-prod-delay-e2e.md)
— not via Freighter. Public CI is live and green (first green run 50622361402, 20 Dec 2026). This is not an unqualified "anti-deepfake" claim: what the
contract guarantees is narrower and provable — panic, one stolen key,
or a leaked safeword alone cannot move the money.

## What's next

The real gate — putting the vault in front of
actual families (assisted-guardian onboarding for non-technical parents
is already in the UI; it has not been usability-tested with them yet).
```

## 3. Tautan + ID (persis, jangan diubah)

| Item | Nilai |
|---|---|
| Repo publik | https://github.com/xkreyss-arch/family-safeword-vault |
| Frontend hero (Pages, live, byte-identik) | https://xkreyss-arch.github.io/family-safeword-vault/ |
| Frontend fondasi escrow | https://xkreyss-arch.github.io/family-safeword-vault/escrow.html |
| Video demo 82 dtk (rekaman kill-gate **v1**, subtitle Inggris) | https://xkreyss-arch.github.io/family-safeword-vault/demo-family.mp4 |
| Kontrak family vault **v3** (target frontend) | `CD6NFUI6NXKPTKR5XCIKQRS3RLK57JQZHF4RUPEX6VQ6MT6HJG5CM7ZD` |
| Explorer v3 | https://stellar.expert/explorer/testnet/contract/CD6NFUI6NXKPTKR5XCIKQRS3RLK57JQZHF4RUPEX6VQ6MT6HJG5CM7ZD |
| Kontrak v2 (superseded, bukti QC M1) | `CAARZDP6Q5XUUM56ZU72LZTAGATW3B3TAWDA67DHWT63QLKJRYCJVDCH` |
| Kontrak v1 (kill-gate/video) | `CB4YFKQIW4LNKT6TBB2LSXQDNJWCZGTBAVGZR2G7OAPJ5DYAEPRZ7S4H` |
| Kontrak escrow TitipTuntas (fondasi) | `CD3N653PHBSCWWR7Y74IN6XYSUOJEL4QQHCVXRDB3OR4FEUXWAPWHRQV` |
| Jaringan | Stellar **testnet** saja |
| Lisensi | MIT |
| BUIDL URL DoraHacks | `[BELUM ADA: terisi sesudah submit 28 Des]` |
| Video serangan UI redesign (utama) | https://xkreyss-arch.github.io/family-safeword-vault/demo-family-attack.mp4 (URL sama seperti cut lama; file `docs/demo-family-attack.mp4`; 74,3 dtk **rekaman layar nyata** run Freighter UI redesign vault #4, subtitle Inggris, hanya jeda tunggu dipotong dan dinyatakan, kartu panggilan pembuka generated berlabel SIMULATED, label persisten testnet/DEMO-delay; disclosure `docs/family-video-attack.md`, bukti E2E `docs/family-e2e-ui-redesign.md`) |
| Video v3 montase | https://xkreyss-arch.github.io/family-safeword-vault/demo-family-v3.mp4 (live Pages, byte-identik `docs/demo-family-v3.mp4` di repo; 80 dtk montase screenshot run nyata yang sama, berlabel bukan rekaman — berbeda dari video serangan) |
| Unggahan YouTube | `[BELUM ADA: bila form mewajibkan YouTube]` |

## 4. Tx kunci (explorer, semua SUCCESS)

**Vault 1 kontrak v3 — E2E 20 tx** (tabel penuh `docs/family-e2e-v3.md`):

| Langkah | Tx |
|---|---|
| Create vault (cap 2 XLM, delay 60 dtk DEMO) | `d47f6c1123803f9f4eceb3e6b9c5f444db4d5802bd983df05d4ae22e757d1a60` |
| Accept guardian 3/3 (fund terbuka) | `c39a43b7859b96077536e4a4541fd717418f05cc3956747404e9f63c3550b444` |
| Serangan request safeword bocor benar | `8c4c6adc456c0ad0234d7008d1a182a34a318886e3654c1dae263843afecc2ba` |
| **Veto serangan** (guardian 3) | `35d23c02653b7252631baaac1248d672ef2bd99b444d2fba22c7e885228a8118` |
| **Cair sah 1 XLM** sesudah delay | `b879e23357c7531f38c861c35a5c1b7960c2b004d7215faa731741e9ea56f5bc` |
| Rotasi guardian dieksekusi | `16809cdf1d097759e395d401136fe2f0b6f2ec13814a8f05b0803b253c663e5c` |
| **Guardian baru cair 0,5 XLM** | `49f6fd9904725b437a44d719d6ab0b9be72456ba9484a512260d14fc5ce61cb1` |

Penolakan terbukti simulasi (0 tx): safeword salah #8, over-cap #6,
execute sesudah veto #9, execute sebelum delay #10, cap kumulatif 24 jam
#16, fund sebelum accept 3/3 #17.

**Vault 2 kontrak v3 — E2E delay produksi 1 jam via CLI** (non-demo,
`delay_secs=3600`, `demo_mode=false`; tabel penuh
`docs/family-prod-delay-e2e.md`; jalur ini CLI, bukan popup Freighter):

| Langkah | Tx |
|---|---|
| Create vault #2 (delay 3600 dtk, non-demo) | `730434ba8c9616ab798265351391ed56d245c3cd01398399f2d9876e7de6be61` |
| Fund 3 XLM (sesudah accept 3/3) | `d915f76efe04822fb433a461427dc19d9d75221b19830b0302aeb4a2cc6fcb99` |
| Request cair 1 XLM | `6c80efc92335bc649e580592a5f7e95159d488ae2abb9ec4cc258d31315bea46` |
| Approve guardian ke-2 (2/3) | `eaa8f7373d85578ccb4a3980908abcffcdd89c9813213a7e3c06686e8c917005` |
| Execute dini | ditolak simulasi error #10 DelayNotElapsed, 0 tx terkirim |
| **Execute sesudah delay produksi 1 jam nyata** (recipient +1,0000000 XLM persis, vault sisa 2 XLM) | `6ea35f82e071db6bbae728167ee3d681d5516b0ac96535ba7e1128dae258c980` |

**Vault 4 kontrak v3 — E2E UI redesign via Freighter** (cap 2 XLM,
delay 60 dtk DEMO, fund 5 XLM; tabel penuh
`docs/family-e2e-ui-redesign.md`):

| Langkah | Tx |
|---|---|
| Create vault #4 | `c15ae08094574a4e737a7ff15a9fe84c6e236022b60f709fa4b276605419e8fa` |
| Accept guardian 3/3 | `827d1813cf1560d133659bf9bb63c46f7a9592ebe6273511916b7961b00c9802` |
| Serangan request safeword bocor benar | `782a4aac17adf0765aab3a3f3c5fc395850bae41a24c11db5ea4f854afc9d474` |
| **Veto serangan** (guardian 3; execute sesudahnya ditolak #9 simulasi) | `fbe99a830bad3a9cb62ff0d751e47760d0b45c6fba925848904dc6df8c495a6c` |
| **Cair sah 1 XLM** sesudah delay (recipient +1,0000000 persis, vault sisa 4 XLM) | `3b714802343dd215867d4cc4b24512819b4bfcc07754e5df9b9aff77c6980922` |

**Vault 1 kontrak v1 — kill-gate/video:** veto serangan
`80ad8ad1523e3fd79e4ee905f9f1b04ed198f1ad4c916e7270a8bdd481b9417c`,
cair sah `d9e2760014849974488dcf637d4a80e6febef68e2fa794963be9c82646f45626`.

## 5. Judge path 60 detik (tanpa wallet)

Urutan berwaktu (total ≤60 detik baca-klik, video opsional di luar
hitungan): **0–15 dtk** langkah 1, **15–45 dtk** langkah 2,
**45–60 dtk** langkah 4 bila berwallet; langkah 3 video untuk yang
ingin melihat serangan bergerak.

1. Buka https://xkreyss-arch.github.io/family-safeword-vault/ — demo
   juri membaca **vault 0 kontrak v3** live dari RPC testnet: MODE DEMO
   berlabel, accept 3/3, request #0 **Executed** 1 XLM terhitung cap
   24 jam, saldo vault 4 XLM.
2. Klik tx kunci §4 di explorer: serangan diveto → cair sah → rotasi →
   guardian baru cair. Saldo akhir vault 1 v3 = 3,5 XLM. Lalu tx
   execute vault 2 `6ea35f82…`: cair delay produksi 1 jam nyata via CLI
   (bukan Freighter), recipient +1,0000000 XLM persis.
3. (Opsional) Tonton video serangan 74,3 detik =
   https://xkreyss-arch.github.io/family-safeword-vault/demo-family-attack.mp4
   rekaman layar nyata run Freighter UI redesign vault #4 (subtitle
   Inggris, jeda tunggu dipotong dan dinyatakan, label
   testnet/DEMO-delay persisten); 82
   detik = rekaman kill-gate v1; 80 detik
   https://xkreyss-arch.github.io/family-safeword-vault/demo-family-v3.mp4 =
   montase screenshot run v3 yang sama (bukan rekaman), live di Pages.
4. (Opsional, wallet) Freighter → Testnet → Friendbot → buat vault
   sendiri; guardian wajib accept 3/3 sebelum fund; delay 60 detik
   hanya MODE DEMO berlabel, vault keluarga ≥1 jam dipaksa kontrak.

How to run (README): satu command demo
`python3 -m http.server --directory docs 8000` lalu buka `/`;
test kontrak terpisah: `cargo test --manifest-path contracts/family-vault/Cargo.toml` (28/28),
`cargo test --manifest-path contracts/escrow/Cargo.toml` (35/35).

## 6. Batas klaim jujur (persis — jangan dilonggarkan di form mana pun)

- Testnet saja; tanpa mainnet, dana nyata, atau **pengguna nyata**
  (semua akun Friendbot). Traksi = nol; paket pasar siap, nol terkirim.
- Delay terbukti dua jalur, jangan digabung: **60 detik MODE DEMO
  berlabel via Freighter** (vault 1) dan **delay produksi minimum 1 jam
  E2E via CLI** (vault 2 non-demo, execute tx `6ea35f82…`, execute dini
  ditolak #10 simulasi 0 tx, tunggu nyata 1 jam, recipient +1,0000000
  XLM persis). Lantai ≥1 jam dipaksa kontrak v2/v3. Bukan klaim "delay
  produksi via Freighter"; delay >1 jam jalur kode sama, unit-test saja,
  belum live. Testnet saja.
- Safeword bukan bukti identitas; plaintext-nya publik permanen di tx
  `request_release`. Salt menghentikan rainbow table, bukan brute force
  frasa lemah. Anggap bocor.
- Kolusi/tertipu bersama 2 guardian menang sampai cap 24 jam; 2 kunci
  guardian hilang = terkunci permanen; rotasi menyelamatkan 1, bukan 2.
- USDC **terbukti di family vault v3 via CLI, termasuk delay produksi
  1 jam** (vault 5 DEMO 60 detik + vault 6 non-demo 3600 detik, 23 Des
  2026: accept 3/3, fund 2 USDC, cair tepat 1 USDC sesudah 1 jam nyata,
  execute dini ditolak #10; docs/family-usdc-prod-delay-e2e.md). USDC via
  Freighter belum terbukti; jangan digabung dengan bukti XLM vault 1.
- Expire/auto-expire rotasi terbukti unit test saja (ekspirasi 7 hari
  tidak bisa time-travel testnet); proposal rotasi hidup belum disetujui
  tetap memblokir cair maks 7 hari per proposal, griefer bisa
  memperpanjang — jendela race menyempit, tidak hilang matematis.
- Video serangan = rekaman layar nyata run Freighter UI redesign
  vault #4 (74,3 dtk, jeda tunggu dipotong dan dinyatakan, kartu
  panggilan generated berlabel SIMULATED; tiga sesi browser berurutan
  pada vault yang sama, dinyatakan di `docs/family-video-attack.md`),
  URL Pages yang sama seperti cut lama
  https://xkreyss-arch.github.io/family-safeword-vault/demo-family-attack.mp4
  file `docs/demo-family-attack.mp4`; video v1 = rekaman layar; video
  v3 = montase
  screenshot berlabel (bukan rekaman, berbeda dari video serangan),
  live di Pages
  https://xkreyss-arch.github.io/family-safeword-vault/demo-family-v3.mp4
  byte-identik repo; frontend live = v3 byte-identik; E2E v3 dijalankan
  atas UI repo disajikan lokal (file sama persis dengan Pages).
- **CI publik hijau** (workflow `.github/workflows/ci.yml`, run hijau
  pertama 50622361402 pada 20 Des 2026, badge README terpasang sesudah
  hijau terbukti). Klaim "CI passing" sah sebatas run itu dan sesudahnya.
- **Notifikasi penjaga = fitur watcher, bukan push bawaan.** Kontrak
  tidak mengirim push apa pun; kabar ke penjaga hanya terjadi bila
  proses watcher sedang jalan dan terkonfigurasi memantau event publik
  kontrak. Watcher mati = tidak ada kabar; yang tetap melindungi adalah
  waktu tunggu + jendela veto. Jangan tulis "push notification bawaan /
  native push" di form mana pun.
- Bukan klaim "anti-deepfake" tanpa kualifikasi; jaminan persisnya:
  panik, satu kunci curian, atau safeword bocor sendirian tidak bisa
  memindahkan uang.
- Fondasi escrow: USDC E2E + multisig arbiter 2-of-3 via SDK (bukan
  popup Freighter), fallback dispute 14 hari unit-test saja; escrow
  Stellar sudah ada (mis. Trustless Work), tidak klaim pertama.

## 7. Jawaban form yang mungkin (siap tempel, Inggris)

**Problem:** "Voice-clone scams impersonate children/grandchildren to
panic families into sending emergency money. A family safeword is a
shared secret — it leaks and can be talked past. One person or one
leaked word should never move family money."

**Solution / how it works:** "A Soroban vault where releases need
2-of-3 guardians, wait out a mandatory delay, survive any guardian's
veto, and stay under per-request + rolling-24h caps. The safeword only
opens a request; it releases nothing. Guardians accept their role
on-chain (3/3) before funding; a lost guardian can be rotated out by
the other two after a delay."

**How Stellar/Soroban is used:** "Soroban contract on Stellar testnet
holds the funds and enforces threshold, delay floor (≥1h; 60s only as
labelled DEMO mode), veto, cumulative cap, rotation and an immutable
XLM/USDC SAC allowlist. No admin/pause/withdraw. Zero-build static
frontend reads state live via RPC and signs via Freighter; every step
emits a public event and persistent state reconstructs the receipt."

**What's proven / demo:** "Live judge demo without a wallet (vault 0),
a 20-transaction Freighter end-to-end run on vault 1 (attack vetoed,
delayed release, cumulative-cap block, guardian rotation), a
production-delay (1 hour, non-demo) end-to-end run on vault 2 via
Stellar CLI (early execute rejected, real wait, exactly 1 XLM released,
tx 6ea35f82…), USDC end-to-end runs on vault 5 (labelled DEMO delay) and vault 6
(production 1-hour delay, non-demo) via CLI (exactly 1 USDC released
each), a no-wallet live proof page, 28/28 +
35/35 unit tests, fresh-clone QA reproducing the deployed WASM hash,
Pages frontend byte-identical to the repo. Links and tx hashes in the
description."

**Traction / users (jujur):** "No real users yet — all accounts are
Friendbot test accounts and we claim zero traction. Market materials
are prepared but not yet sent, and a public waitlist page collects
nothing server-side (visitors compose and send the text themselves; we
claim zero signups); assisted-guardian onboarding for
non-technical parents is in the UI but not yet usability-tested with
real families. That validation is our next gate."

**Challenges:** "Making the safeword the weakest layer on purpose:
assuming it leaks (its plaintext is public on-chain) and still
guaranteeing safety via threshold + delay + veto + caps; closing
rotation-liveness (an expired proposal must never block releases);
and keeping every claim exactly as strong as the testnet proof."

**Market (public data, not traction):** "Remittances from Indonesian
migrant workers reached about Rp288 trillion in 2025 (Bank Indonesia
data via the migrant-worker ministry; ~4.2M workers abroad); 60+ were
11.97% of Indonesia's population in 2025 (BPS), heading to ~20% by
2045; AI-indicated reports to Indonesia's Anti-Scam Centre grew from
13 at end-2024 to ~2,200 by 10 Dec 2026 (~40% deepfake-related,
combined modes), while all-fraud reported losses were Rp7.8T in the
year to 11 Nov 2025. Reported cases (news, not our users): a Malang
resident lost Rp80M to a cloned friend's voice call (OJK Malang
disclosure, Oct 2026); US Senate testimony records a fake kidnapping
call in a 15-year-old's cloned voice demanding US$50,000 (Jan 2023,
no money moved) and a father pressed to wire US$9,000 bail after a
call in his son's exact voice. Sources:
docs/pasar-data-publik-20des.md, docs/berita-latar-masalah-23des.md."

**Notifications (exact boundary):** "Guardian alerts are a watcher
feature, not built-in push: the contract sends no push; alerts happen
only while a watcher process runs and watches the contract's public
events. With the watcher off, the mandatory delay and veto window are
the protection."

**What's next:** "Real-family usability validation
before any mainnet discussion."

**Team:** `[BELUM ADA: nama/role anggota tim untuk form — isi atas
keputusan Naufal/PM; jangan karang]`

**Kontak / sosial:** `[BELUM ADA: email/X/Telegram untuk form — isi atas
keputusan Naufal/PM]`

**Logo / screenshot / banner:** `[BELUM ADA: aset visual form DoraHacks
— screenshot E2E ada lokal tidak di-commit; pilih/buat atas keputusan PM]`

**Kategori/track:** `[BELUM ADA: pilihan persis form belum terverifikasi
browser-live; tema Full Orbit terbuka menurut intel agregator]`

## 8. CI — AKTIF DAN HIJAU (20 Des 2026)

Keadaan: workflow terbit di **`.github/workflows/ci.yml`**, run hijau
pertama **50622361402** pada 20 Des 2026 (commit `936a180`):
https://github.com/xkreyss-arch/family-safeword-vault/actions/runs/50622361402
Isi: `cargo test` family-vault 28 + escrow 35 + counter-skeleton,
`node --check` family.js/app.js/guardian-notify.mjs, probe statis file
frontend + video + waitlist (label jujur wajib, tanpa fetch/form-action
pengumpul data) + target kontrak v3 + routing pasca-rename, secret scan
file ter-track. Probe RPC read-only sengaja tidak masuk CI (flaky
jaringan testnet). Badge README dipasang sesudah hijau terbukti
(URL badge HTTP 200 terverifikasi).

Jalur aktivasi yang benar-benar terjadi: scope `workflow` ternyata sudah
ada di akun kedua Naufal (`NaufalFairuzZaini`), tetapi akun itu belum
punya akses push ke repo; akun owner mengundangnya sebagai collaborator
write, undangan diterima, workflow di-push dari akun berscope itu.
Langkah token dari Naufal **tidak lagi dibutuhkan**. Akun kedua tetap
collaborator sampai freeze agar perbaikan workflow masih bisa di-push;
cabut sesudah submit bila Naufal mau.

## 9. Rundown freeze → submit + checklist pra-submit

- **25–26 Des — rules browser-live (parent/PM, bukan divisi ini):**
  buka rules resmi DoraHacks di browser hidup (fetch teks = HTTP 405,
  jangan andalkan agregator): deadline jam persis (pegangan konservatif
  29 Des 20.00 UTC = 30 Des 03.00 WIB), negara terlarang, umur,
  multi-entry, ukuran tim, klausul AI, branding, field form persis,
  kewajiban video/YouTube, kategori/track. Hasilnya menimpa placeholder
  kategori/YouTube di §3/§7.
- **27 Des — freeze:** tidak ada fitur/klaim baru sesudah freeze; hanya
  perbaikan cacat terbukti. QA final fresh-clone (cargo test 28/28 +
  35/35, node --check, Pages byte-identik, secret scan), judge path §5
  diklik ulang dari Pages publik, tx §4 terbuka, README tidak memuat
  klaim lebih kuat dari §6, badge CI hijau terpasang (§8),
  angka pasar final sudah terintegrasi (§2/§7), verifikasi ulang
  Lifeboat prior-art (join ZK mereka terbuka 21 Des).
- **28 Des — submit:** tempel §1/§2/§7 sesuai field form hasil cek
  25–26 Des, verifikasi entri tampil, catat BUIDL URL ke §3 + STATUS.
  Sisa margin ke deadline ≈2 hari untuk perbaikan form,
  bukan untuk fitur baru.

Checklist placeholder form yang tersisa (jangan submit dengan ini tanpa
keputusan PM):

- [ ] `[BELUM ADA: BUIDL URL]` §3 — terisi sesudah submit 28 Des.
- [ ] `[BELUM ADA: unggahan YouTube]` §3 — hanya bila form mewajibkan
      (diputuskan cek browser-live 25–26 Des).
- [ ] `[BELUM ADA: tim]` §7 — nama/role, keputusan Naufal/PM.
- [ ] `[BELUM ADA: kontak/sosial]` §7 — keputusan Naufal/PM.
- [ ] `[BELUM ADA: logo/screenshot/banner]` §7 — aset visual form.
- [ ] `[BELUM ADA: kategori/track]` §7 — pilihan persis form.
- [x] Angka pasar final divisi pasar terintegrasi §2 + §7 (20 Des,
      docs/pasar-data-publik-20des.md).
