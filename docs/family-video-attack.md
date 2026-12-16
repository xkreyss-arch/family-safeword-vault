# Family SafeWord Vault v3 — attack video (real screen recording)

Video: https://xkreyss-arch.github.io/titiptuntas/demo-family-attack.mp4
(`docs/demo-family-attack.mp4`, 80.6 s, 1280×720 H.264, English subtitles,
persistent "STELLAR TESTNET · DEMO DELAY 60s (PRODUCTION ≥1H)" label).

Honest format: unlike `demo-family-v3.mp4` (a labelled screenshot montage),
this is edited from the **raw Playwright screen recordings of the real
Freighter E2E run** of 16 Dec 2026 (vault #1 on contract v3
`CD6NFUI6NXKPTKR5XCIKQRS3RLK57JQZHF4RUPEX6VQ6MT6HJG5CM7ZD`; raw files in
`media-e2e-family-v3/video-raw/`, transactions in `docs/family-e2e-v3.md`).
Only waiting/loading time is cut, and the label/subtitles say so. The opening
call screen and the end card are generated cards; the call is labelled
SIMULATED. Everything between them is the recording: attack request with the
leaked correct safeword (tx `8c4c6adc…`) → Pending with execute disabled →
guardian veto in the Freighter popup (tx `35d23c02…`) → Vetoed → legitimate
request (tx `c3be3f52…`) → visible delay countdown → second guardian approves
2-of-3 (tx `4bc85da0…`) → execute after the delay (tx `b879e233…`, exactly
1 XLM to the recorded recipient).

Execute-after-veto rejection (#9) was verified by simulation in that run, not
by a sent transaction; the subtitle says so. Testnet only; no real funds, no
real users yet. The safeword field is masked in every frame.
