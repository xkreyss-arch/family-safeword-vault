# Family SafeWord Vault — attack video (real screen recording, redesigned UI)

Video: https://xkreyss-arch.github.io/titiptuntas/demo-family-attack.mp4
(`docs/demo-family-attack.mp4`, 74.3 s, 1280×720 H.264, English subtitles,
persistent "STELLAR TESTNET · DEMO DELAY 60s (PRODUCTION ≥1H)" label).
This file replaces the previous attack video at the same URL; the previous
80.6 s cut showed the pre-redesign UI on vault #1.

Honest format: unlike `demo-family-v3.mp4` (a labelled screenshot montage),
this is edited from the **raw Playwright screen recordings of the real
Freighter E2E run of the redesigned UI** (commit `027a373`, served locally
byte-identical to the repo; vault #4 on contract v3
`CD6NFUI6NXKPTKR5XCIKQRS3RLK57JQZHF4RUPEX6VQ6MT6HJG5CM7ZD`;
transactions and full evidence in `docs/family-e2e-ui-redesign.md`).
The run spanned three consecutive browser sessions on the same vault
(popup blank-render/crash and one runtime restart after the veto
transaction; on-chain state was re-verified between sessions, no duplicate
transactions). Only waiting/loading time is cut, and the label/subtitles
say so. The opening call screen and the end card are generated cards; the
call is labelled SIMULATED. Everything between them is the recording:
redesigned hero → setup (3 guardians, cap 2 XLM, labelled demo delay) →
vault #4 created, funding locked until accept 3/3 → funded 5 XLM →
attack request with the leaked correct safeword (tx `782a4aac…`, field
masked) → real Freighter popup → Pending panel with execute disabled →
guardian veto in the Freighter popup (tx `fbe99a83…`) → legitimate
request (tx `06b725fa…`) → visible delay countdown → second guardian
approves 2-of-3 (tx `a6e5b3ec…`) → money still waiting → execute after
the delay (tx `3b714802…`, exactly 1 XLM to the recorded recipient,
vault 5 → 4 XLM).

Execute-after-veto rejection (#9) was verified by simulation in that run,
not by a sent transaction; the subtitle says so. Testnet only; no real
funds, no real users yet. The safeword field is masked in every frame
(OCR-checked at 2 fps over the finished video: no safeword text found).
