# Usulan diff README — pitch TitipTuntas (PM yang memutuskan)

Status: **usulan teks saja, README tidak diedit (PM yang menggabungkan).**
Diperbarui 16 Des 2026 ke batas klaim `docs/judgement-fase5.md` §1
(USDC/multisig/claim/dispute kini terbukti dengan batas persisnya).
Sumber: `docs/intel-update-15des.md` §4 (rekomendasi pitch), bukti
`docs/freighter-e2e.md` (escrow #2) + `docs/inovasi-e2e.md` (escrow #3
claim_timeout demo 60 dtk, #4 dispute→resolve 60/40, #5 multisig 2-of-3
via SDK, #6 USDC penuh 2 USDC), `docs/threat-model.md` (sudah diperbarui
ke batas yang sama).

## Prasyarat sebelum diff ini diterapkan (wajib, urutan PM)

1. `docs/threat-model.md` ikut ter-commit bersama diff README (link-nya
   relatif, aman begitu file ada di repo).
2. **`docs/demo.mp4` saat ini BELUM ada di workspace.** Baris video di Hunk 3
   hanya boleh masuk README sesudah file video benar-benar ada, ter-commit,
   dan URL Pages `https://xkreyss-arch.github.io/titiptuntas/demo.mp4`
   terverifikasi HTTP 200. Bila video belum siap saat README diperbarui,
   terapkan Hunk 1–2 + baris threat-model saja, tahan baris video.
3. Klaim USDC/multisig/claim/dispute di diff ini persis batas
   judgement-fase5 §1: USDC terbukti escrow #6 (trustline SDK + perolehan
   path payment DEX/LP testnet, **bukan** faucet Circle); multisig 2-of-3
   terbukti **via SDK** escrow #5, bukan popup Freighter; claim_timeout
   terbukti pada jendela **demo 60 detik berlabel**, bukan 72 jam produksi;
   fallback 14 hari tetap unit test. Tidak ada klaim: pertama/“first”
   (selain negasi yang sudah ada), mainnet, pengguna/angka pasar. Nama
   lawan **tidak disebut** — hanya kategorinya, sesuai intel §4.1/§4.3.
4. Badge CI (`.github/workflows/ci.yml`, dibuat divisi QC+Kemasan 16 Des):
   baris badge di Hunk 2 hanya boleh masuk README sesudah workflow benar-benar
   hijau di GitHub Actions pada commit yang memuatnya. Badge merah/belum
   jalan yang dipasang = klaim belum terbukti.

## Ringkasan perubahan (3 hunk)

- **Hunk 1 — kalimat pembuka dipertajam** (intel §4.2): anti-ghosting +
  accept-on-chain + fallback arbiter di kalimat pertama, bukan lagi
  “milestone escrow” generik.
- **Hunk 2 — badge CI + status Freighter terbukti**: badge GitHub Actions
  (kondisional prasyarat 4) + escrow #2/#3/#4/#6 browser dan #5 multisig
  SDK, masing-masing dengan batas jujurnya di kalimat yang sama.
- **Hunk 3 — paragraf pembeda payment link** (intel §4.3 persis) menggantikan
  paragraf “Honest positioning” lama, plus link threat model + video demo
  di daftar Status.

---

## Diff persis (unified, terhadap README.md saat ini)

```diff
--- a/README.md
+++ b/README.md
@@
 # TitipTuntas
 
-Milestone escrow for Indonesian freelancers who work outside platforms, built on Stellar testnet (Soroban) for Stellar Hacks: Full Orbit.
+TitipTuntas is anti-ghosting milestone escrow for Indonesian freelancers who work outside platforms: the client locks funds in a Soroban contract on Stellar testnet, the freelancer accepts the exact terms on-chain before any money moves, and the contract — not a platform, and not either party's goodwill — releases each milestone, auto-releases when a client goes silent past the review window, refunds when a freelancer misses a deadline, and splits disputes by a pre-agreed fallback if the arbiter never shows up. Built for Stellar Hacks: Full Orbit.
+
+[![CI](https://github.com/xkreyss-arch/titiptuntas/actions/workflows/ci.yml/badge.svg)](https://github.com/xkreyss-arch/titiptuntas/actions/workflows/ci.yml)
++
++**Freighter E2E proven (testnet, real browser):** approve (escrow **#2** `Completed`, [approve tx `e6d3e9a7…f9b19c1fd695`](https://stellar.expert/explorer/testnet/tx/e6d3e9a704664bb818850fb14b773b37f9cca41bee372ee35731f9b19c1fd695)), `claim_timeout` after the labelled 60-second demo review window (escrow **#3**), dispute → arbiter resolve 60/40 (escrow **#4**), and a full USDC escrow with 2 USDC released (escrow **#6**; trustlines via SDK, testnet USDC via DEX/LP path payment, not the Circle faucet). Arbiter multisig 2-of-3 is proven **via SDK** (escrow **#5**, 2 non-master signers, 70/30), not via the Freighter popup. Records: `docs/freighter-e2e.md`, `docs/inovasi-e2e.md`. Honest scope: the 14-day dispute fallback is unit-tested only; cancel/refund/TTL-extend/multi-milestone are not browser-proven; no mainnet, no real users yet.
 
 ## Status (honest)
 
-Phase 2 core contract is **live on Stellar testnet** and smoke-tested end to end with three accounts (client / freelancer / arbiter). Phase 3 adds a zero-build static frontend (`docs/`, GitHub Pages): **https://xkreyss-arch.github.io/titiptuntas/** — judge demo without a wallet, Freighter wallet flow for create/accept/fund/submit/approve/timeout/dispute/resolve/fallback/refund/cancel. Testnet only; no mainnet deployment, no real funds. USDC is allowlisted but not yet smoked end to end (trustline preflight in UI, XLM default); no multisig claim.
+Phase 2 core contract is **live on Stellar testnet** and smoke-tested end to end with three accounts (client / freelancer / arbiter). Phase 3 adds a zero-build static frontend (`docs/`, GitHub Pages): **https://xkreyss-arch.github.io/titiptuntas/** — judge demo without a wallet, Freighter wallet flow for create/accept/fund/submit/approve/timeout/dispute/resolve/fallback/refund/cancel. Testnet only; no mainnet deployment, no real funds. USDC is proven end to end on testnet (escrow #6, 2 USDC released; not via Circle faucet) and arbiter multisig 2-of-3 is proven via SDK (escrow #5), not via the Freighter popup.
 
 - Escrow contract (testnet): `CD3N653PHBSCWWR7Y74IN6XYSUOJEL4QQHCVXRDB3OR4FEUXWAPWHRQV`
 - Explorer: https://stellar.expert/explorer/testnet/contract/CD3N653PHBSCWWR7Y74IN6XYSUOJEL4QQHCVXRDB3OR4FEUXWAPWHRQV
 - WASM hash: `22223bb515c4face3fc32542c34cb4314a58c5d0623597ac6e6561e93c89f682`
-- Token allowlist (immutable, set in constructor, readable via `get_token_allowlist`): XLM native SAC `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`, USDC SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`. Smoke used XLM; USDC is allowlisted but not yet smoked end to end (trustlines required, see `INTERFACE.md` §3/§8).
+- Token allowlist (immutable, set in constructor, readable via `get_token_allowlist`): XLM native SAC `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`, USDC SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`. XLM smoke escrows #0–#5; USDC proven end to end in escrow #6 (trustlines required, see `INTERFACE.md` §3/§8).
 - Unit tests: 35/35 green (`cargo test` in `contracts/escrow` = 17 builder tests + 18 QC adversarial probes in `contracts/escrow/tests/`), covering the QC negative cases (unfunded-refund drain, double release, wrong actor, accept gate, allowlist, 14-day dispute fallback, TTL constants, bounds, accounting on every terminal path). QC verdict and frontend conditions: `docs/qc-fase2.md`; independent QA closure (fresh clone + live contract check): `docs/qa-fase2.md`.
 - Smoke evidence (tx hashes, balances, accounting): `docs/fase2-core.md`. The 14-day dispute fallback cannot be demoed live; it is proven by unit test and stated as a contract rule, not a demo.
+- Freighter browser evidence: `docs/freighter-e2e.md` (escrow #2 approve) and `docs/inovasi-e2e.md` (escrow #3 claim_timeout demo window, #4 dispute→resolve 60/40, #5 multisig 2-of-3 via SDK, #6 USDC full flow).
+- Threat model (arbiter trust, 14-day fallback limits, TTL/rent keeper, cancel asymmetry, what is not proven): [`docs/threat-model.md`](docs/threat-model.md).
+- Demo video: https://xkreyss-arch.github.io/titiptuntas/demo.mp4 (`docs/demo.mp4`, served by GitHub Pages).
 
 Earlier toolchain proof (counter skeleton, superseded): `CAFHIDINVCE7MGIVHR2DE33XWMQYD6GEB7J544DHXCI7ZGXUA6YTQPVB`.
 
 ## How it works
@@
 5. Disputes go to the agreed arbiter for a percentage split; if the arbiter stays silent for 14 days, anyone can trigger the pre-agreed 50/50 fallback (`claim_dispute_fallback`), so funds can never be locked forever.
 6. No admin, no pause, no withdraw, no setters — the token allowlist is fixed at deploy. Every step emits a public event receipt; persistent state (`get_escrow` / `get_milestone`) reconstructs the receipt even after RPC event retention expires.
 
-Honest positioning: escrow milestone products already exist on Stellar (e.g. Trustless Work). TitipTuntas does not claim to be first. The difference is a peer-to-peer link flow with on-chain term acceptance, contract-enforced auto-release and dispute fallback, no platform fee, and a focus on Indonesian freelancers outside platforms.
+A payment link solves getting money across the border; it does not solve who holds the money while the work is being done. Outside platforms, that gap is where Indonesian freelancers get ghosted after delivery and clients get ghosted after paying upfront. TitipTuntas closes that gap with a contract neither side controls: funding before on-chain term acceptance is rejected, silence has a deadline on both sides, and no admin key can pause, withdraw, or rewrite the token allowlist after deploy.
+
+Honest positioning: escrow milestone products already exist on Stellar (e.g. Trustless Work), and payment links for Indonesian freelancers already exist too. TitipTuntas does not claim to be first at either. The difference is the peer-to-peer link flow with on-chain term acceptance, contract-enforced auto-release and dispute fallback, no platform fee, and a focus on Indonesian freelancers outside platforms. Residual risks and unproven parts are listed plainly in [`docs/threat-model.md`](docs/threat-model.md).
```

## Catatan penerapan untuk PM

- Hunk 1 kalimat pembuka = intel §4.2 persis + ekor “Built for Stellar
  Hacks: Full Orbit.” (kalimat lama memuat konteks itu; jangan hilang).
  Bila PM menilai terlalu panjang, potong di “never shows up.” dan pindah
  konteks hackathon ke baris Status — isi pembeda jangan dipotong.
- Badge CI = badge resmi GitHub Actions workflow `ci.yml` (bukan
  shields.io), kondisional prasyarat 4: hanya sesudah run hijau pertama.
  Status Freighter sengaja teks tebal + link tx: klaim terikat bukti yang
  bisa diklik juri, batas scope (demo 60 dtk, multisig SDK, USDC bukan
  faucet Circle, fallback unit test) ditulis di kalimat yang sama agar
  tidak terbaca “semua jalur terbukti browser”.
- Paragraf pembeda = intel §4.3 persis, tanpa nama lawan; pengakuan
  “payment links … already exist too” mempertahankan kejujuran posisi
  terhadap Trustless Work yang sudah ada. Opsi potong intel: kalimat
  pertama paragraf “Honest positioning” bisa dibuang bila terasa defensif,
  sisanya tetap utuh.
- Baris video kondisional (prasyarat 2 di atas): URL Pages baru valid
  sesudah `docs/demo.mp4` ter-commit dan Pages selesai deploy; verifikasi
  200 sebelum baris itu masuk README publik. Jangan umumkan URL video
  sebelum itu.
- Yang sengaja **tidak** diubah: contract ID/explorer/WASM hash/alamat
  allowlist, “Try it in 60 seconds (judges, no wallet)”, run instructions,
  lisensi. Sesuai intel §4.4. Yang **wajib** ikut berubah di luar diff ini
  (divisi frontend/PM): disclosure basi di `docs/index.html` + `docs/app.js`
  ("USDC BELUM smoke end-to-end") dan tombol demo escrow #2–#6
  (judgement-fase5 §2) — README jujur tapi UI menyangkal tetap kontradiksi
  di mata juri.
