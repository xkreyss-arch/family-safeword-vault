# Stellar Hacks: Full Orbit — STATUS

PM bertanggung jawab ke Naufal. Perintah: 15 Des 2026 13:53 WIB "stellar aja". Target submit 28 Des 2026. Deadline (agregator, verifikasi browser-live pra-submit): 29 Des 2026 20.00 UTC = 30 Des 03.00 WIB.

## Konsep terpilih PM
**TitipTuntas** — escrow milestone freelancer Indonesia di Soroban testnet: dana terkunci di muka, auto-release timeout anti-ghosting, dispute split arbiter, link escrow + accept freelancer, kuitansi publik. Alternatif: arisan ROSCA (ditolak, sudah diambil lawan Arisan Orbit), deposit sewa kos (lebih lemah).

## Hasil fase 1 (15 Des)
- Intel: pool $10.000 XLM top 10, tema terbuka, syarat repo publik + testnet/mainnet + one-command run, video opsional. Juri Working 30/Innovation 25/Market 25/Code 20. Lawan efektif estimasi 50-90 untuk 10 slot. Rules resmi belum ter-fetch langsung (HTTP 405), wajib verifikasi browser-live pra-submit.
- Toolchain: Stellar CLI 30.0.1, Rust 1.100.1, soroban-sdk 30.0.0. Counter skeleton live testnet contract `CAFHIDINVCE7MGIVHR2DE33XWMQYD6GEB7J544DHXCI7ZGXUA6YTQPVB`, deployer publik `GBTY6KH5QZR2QZ3K6ZYCLFBCTG3NCVF6HGZWJFVUEFISAC4PT3VF7R4B`, biaya 0,3825251 XLM testnet Friendbot. Secret mode 600 di luar workspace.
- QC: NO-GO interface versi awal (1 Critical double-refund, 4 High) → revisi berjalan.
- QA: inti teknis PASS triangulasi, FAIL rundown/STATUS → rundown ditulis docs/rundown.md, STATUS ini diperbarui.
- Judgement: proyeksi Stellar 71/100, skala user total 68,8 technical 32,8/40 lulus ambang technical, total di bawah 85. Peluang top-10 15-30%, syarat peningkat penuh 35-50%. Prior-art Trustless Work membatasi Innovation.
- Panel eksternal 4 model hidup: 2 OK / 2 NO, proyeksi realistis 70-74.

## Gerbang
- Gagal QC/QA wajib revisi dulu sebelum lapor ke Naufal.
- Rundown spare revisi: 18 Des, 23-24 Des, 27 Des (docs/rundown.md).
- Tanpa belanja/top-up, testnet saja, tanpa hubungi pihak luar, outreach JejakPanen dibatalkan tidak dikirim.
- JejakPanen tidak diganggu (mainnet check 16 Des 20.05 WIB terpisah).
- Repo GitHub publik hanya sesudah QC GO revisi interface + QA PASS.

## Hasil fase 2 core contract (15 Des malam)
- Persetujuan Naufal 19:26 WIB "Boleh, lanjutkan fase 2 Stellar di workspace itu".
- Kontrak escrow v1 persis INTERFACE beku di `contracts/escrow/`: constructor allowlist imutabel, create→accept(terms_hash)→fund, submit/approve/claim_timeout/dispute/resolve bps/fallback 50-50/refund_expired/cancel dua jalur/extend_escrow_ttl, baca lengkap, 10 event, TTL 518400/1036800, error 1-22, tanpa admin (17 fungsi terekspos = constructor + 16 publik).
- Unit test `cargo test`: **17/17 hijau**, 0 warning; cakupan negatif QC C-1/H-1..H-4/M-1..M-3/L-3 (docs/fase2-core.md).
- Deploy testnet: contract `CD3N653PHBSCWWR7Y74IN6XYSUOJEL4QQHCVXRDB3OR4FEUXWAPWHRQV`, WASM hash `22223bb515c4face3fc32542c34cb4314a58c5d0623597ac6e6561e93c89f682`, `get_token_allowlist()` persis konstanta INTERFACE §2 (derivasi SAC diverifikasi cocok sebelum deploy).
- Smoke 3 akun lolos (`scripts/smoke-testnet.sh`): escrow 0 approve 1 XLM + claim_timeout 2 XLM (review demo 60 dtk), escrow 1 dispute→resolve 70/30 (2,1/0,9 XLM); kedua escrow Completed, saldo kontrak 0. Semua tx hash di docs/fase2-core.md. Fallback 14 hari hanya unit test (jujur); USDC allowlisted belum smoke; arbiter multisig belum dibuktikan, jangan diklaim.
- Frontend: dibangun di fase 3 (di bawah), mendahului rundown 19-20 Des.
- QC fase 2 (15 Des malam): GO frontend, 18 probe adversarial hijau (total 35 test), tanpa Critical/High; syarat wajib frontend 10 poin di docs/qc-fase2.md §5 (termasuk TTL keeper M-QC1). Judgement fase 2 di docs/judgement-fase2.md.
- QA penutup fase 2 (15 Des malam, persetujuan Naufal 19:53 WIB): **QA PASS** — fresh clone publik 17/17 test, build clone WASM hash sama persis ter-deploy, allowlist live persis INTERFACE, escrow 0+1 Completed, explorer 200, secret scan bersih, workspace 35/35. Bukti docs/qa-fase2.md. **Fase 2 DITUTUP, lanjut frontend.**

## Hasil fase 3 frontend (15 Des malam)
- QA penutup fase 2 PASS commit `dbb325a` (di atas), fase 2 ditutup.
- Frontend zero-build live GitHub Pages https://xkreyss-arch.github.io/titiptuntas/ commit `a95d4a7`: demo juri tanpa wallet (escrow 0/1 dibaca live RPC), Freighter flow create/accept/fund/submit/approve/claim/dispute/resolve/fallback/refund/cancel, terms kanonis terverifikasi, TTL keeper. Bukti docs/frontend-fase3.md.
- QC+QA frontend (15 Des malam): **QC GO, QA PASS** jalur baca/Pages/fresh-clone; 1 High diperbaiki langsung (hash syarat cocok saja tidak cukup — isi syarat kini wajib sama persis state on-chain sebelum accept) + 7 Medium + Low murah. Bukti docs/qc-frontend-fase3.md. **Batas: Freighter sign end-to-end belum teruji browser nyata — jangan diklaim terbukti.**

## Log
- 15 Des 13:54 WIB Fase 1 dimulai, 7 divisi selesai, revisi interface diluncurkan.
- 15 Des 14:24 WIB QC diff GO build fase 2, interface beku disahkan PM. Repo publik https://github.com/xkreyss-arch/titiptuntas commit df011ec. Vonis PM fase 1: GO fase 2 dengan syarat Judgement/panel.
- 15 Des ~19:43 WIB Fase 2 core selesai: kontrak + 17 test hijau + deploy + smoke testnet, bukti docs/fase2-core.md.
- 15 Des ~20:16 WIB QC+QA frontend fase 3: QC GO/QA PASS sesudah fix High terms cross-check; Freighter write belum teruji browser.
