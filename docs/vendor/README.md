# Vendor bundles (zero-build, self-hosted)

Vendored so the read-only demo works even if a CDN is down. No build step.

- `stellar-sdk.min.js` — @stellar/stellar-sdk 14.4.3 browser bundle
  (https://cdn.jsdelivr.net/npm/@stellar/stellar-sdk@14.4.3/dist/stellar-sdk.min.js),
  Apache-2.0, exposes `window.StellarSdk`.
- `freighter-api.min.js` — @stellar/freighter-api 6.0.1 browser bundle
  (https://cdn.jsdelivr.net/npm/@stellar/freighter-api@6.0.1/build/index.min.js),
  Apache-2.0, exposes `window.freighterApi`. If this file or the Freighter
  extension is unavailable, wallet actions are disabled but the public
  read-only demo/receipt still works.
- SHA-256 bundle terpasang (dicatat QC fase 3, 15 Des 2026):
  `stellar-sdk.min.js` `11efcfe0b4c719db28acec927fe06f796172a65609ca0936d05882d1ec925034`,
  `freighter-api.min.js` `d797429cf97f9a67f1999910830a89dc01d565aedebafb651a11b1ed003a7e9d`.
