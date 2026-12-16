# Family SafeWord Vault v3 — demo video

Video: https://xkreyss-arch.github.io/titiptuntas/demo-family-v3.mp4
(`docs/demo-family-v3.mp4`, 80 s, 1280×720 H.264, English subtitles,
persistent "STELLAR TESTNET — DEMO DELAY 60s" label).

Honest format: this is a **screenshot montage of the real Freighter E2E
run** of 16 Dec 2026 (vault #1 on contract v3
`CD6NFUI6NXKPTKR5XCIKQRS3RLK57JQZHF4RUPEX6VQ6MT6HJG5CM7ZD`, 20 testnet
transactions, see `docs/family-e2e-v3.md`), not a screen recording. The
raw Playwright recordings were per-page fragments, so curated screenshots
from that same run are shown instead, labelled as such on the title card.
No staged or fabricated screens; the safeword shown in the run is a
disclosed demo phrase.

Scenes: live demo vault without wallet → create (2 XLM cap, 60 s delay
labelled DEMO; production minimum 1 hour) → funding locked until 3/3
guardian accept → fund 5 XLM → wrong safeword rejected (#8) →
leaked-safeword attack pending with execute disabled → guardian veto →
legitimate 2-of-3 approval → 1 XLM released (vault 5→4) → rolling 24 h
cap blocks 1.5 XLM (#16) → guardian rotation → re-accept → new guardian
releases 0.5 XLM (recipient +1.5 total, vault 3.5) → delay proof with
execute disabled (#10).

The older 82 s video (`docs/demo-family.mp4`) remains the v1 kill-gate
screen recording. Testnet only; no real funds.
