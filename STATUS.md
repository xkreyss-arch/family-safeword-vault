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

## Family SafeWord Vault — kill-gate LULUS + kemasan (16 Des 2026)
- Keputusan Naufal 16 Des 03:47 WIB gabung Family SafeWord Vault hero di mesin TitipTuntas, kill-gate 72 jam (batas 19 Des 03:47 WIB); persetujuan frontend/repo 04:16 WIB.
- Kontrak `contracts/family-vault/` live testnet `CB4YFKQIW4LNKT6TBB2LSXQDNJWCZGTBAVGZR2G7OAPJ5DYAEPRZ7S4H`, frontend live https://xkreyss-arch.github.io/titiptuntas/family.html (demo juri vault 0 tanpa wallet; vault 1 = kill-gate).
- **Kill-gate K1–K6 LULUS** via UI live + popup Freighter nyata (docs/family-e2e.md, commit 0bcab14; fix countdown UI 2085ef3): serangan safeword bocor benar diveto guardian 3 (tx 80ad8ad1…), cap #6, safeword salah #8, 1 approval #11, sebelum delay #10, cair sah delay DEMO 60 detik + 2-of-3 persis +1 XLM (tx d9e27600…, vault 5→4 XLM). Deviasi tercatat: accept peran guardian formal belum ada (K1 = setup + bukti kunci per guardian).
- QC adversarial GO (96/96 probe mandiri, docs/family-qc.md), QA independen PASS (fresh clone 15/15 + 35/35, WASM hash cocok ter-deploy, Pages byte-identik, secret scan bersih, docs/family-qa.md); temuan QA README belum menyebut Family Vault ditutup kemasan ini.
- Nilai terakhir sebelum kemasan: judgement fase 5 = 68/100 Stellar apa adanya, proyeksi 72 sesudah kemasan mendarat (docs/judgement-fase5.md); standar 85 belum tercapai, technical lulus. Nilai ulang sesudah kemasan + video + CI = antrean Judgement berikutnya, jangan kutip 72 sebagai terukur.
- Kemasan 16 Des: video demo dua jalur 82 detik dari rekaman nyata + screenshot kill-gate (docs/demo-family.mp4, subtitle Inggris, label TESTNET + delay DEMO 60 detik + safeword demo dinyatakan bocor), CI GitHub Actions (cargo test family-vault + escrow + counter, probe frontend statis termasuk family.html/demo video, secret scan) + badge README, README hero Family Vault dengan batas klaim QC persis (docs/family-threat-qc.md) dan TitipTuntas sebagai fondasi escrow jujur (USDC/multisig terbukti dengan batasnya), commit docs kemasan layak publik sesudah secret scan (media mentah media-e2e*/ tidak di-commit; paket-pilot.md tidak di-commit karena berisi daftar kontak bisnis target outreach).
- **Antrean berikutnya — revisi kontrak pasca kill-gate** (temuan QC C1–C8, docs/family-qc.md): cap kumulatif per periode (C1), rotasi guardian/recovery (C2), accept peran guardian (C3), delay floor di kontrak — delay 0 dari pemanggil langsung ditolak/mode demo eksplisit (C4), cooldown/kedaluwarsa request (C5), tolak guardian/recipient alamat kontrak (C6), safeword salt + komentar lib.rs jujur soal plaintext di tx (C7), TTL keeper (C8). Revisi = kontrak baru + redeploy testnet + E2E ulang jalur yang berubah; jangan klaim sebelum terbukti.
- Rundown submit tetap **28 Des 2026** (deadline 30 Des 03.00 WIB): spare revisi **23–24 Des** dan **27 Des** (freeze + QA final fresh-clone) sesuai docs/rundown.md; spare hanya untuk temuan QC/QA/Judgement/panel + revisi kontrak di atas bila lolos gerbangnya, bukan scope baru. Verifikasi rules resmi browser-live + checklist submission 25–26 Des.

## Log
- 15 Des 13:54 WIB Fase 1 dimulai, 7 divisi selesai, revisi interface diluncurkan.
- 15 Des 14:24 WIB QC diff GO build fase 2, interface beku disahkan PM. Repo publik https://github.com/xkreyss-arch/titiptuntas commit df011ec. Vonis PM fase 1: GO fase 2 dengan syarat Judgement/panel.
- 15 Des ~19:43 WIB Fase 2 core selesai: kontrak + 17 test hijau + deploy + smoke testnet, bukti docs/fase2-core.md.
- 15 Des ~20:16 WIB QC+QA frontend fase 3: QC GO/QA PASS sesudah fix High terms cross-check; Freighter write belum teruji browser.

## Family Vault v2/v3 + E2E (16 Des 2026, persetujuan 09:59 WIB)
- Kontrak v2 C1-C8 live `CAARZDP6Q5XUUM56ZU72LZTAGATW3B3TAWDA67DHWT63QLKJRYCJVDCH` (25/25 test), v3 M1 live `CD6NFUI6NXKPTKR5XCIKQRS3RLK57JQZHF4RUPEX6VQ6MT6HJG5CM7ZD` (28/28 test, expire_rotation permissionless + auto-clear proposal kedaluwarsa).
- Frontend v3 (config v3, accept 3/3, rotasi, cap kumulatif 24 jam, delay floor/demo label, salt safeword, onboarding guardian dibantu, demo vault 0 tanpa wallet) probe read-only/render PASS.
- E2E Freighter v3 vault #1 LULUS 20 tx SUCCESS (docs/family-e2e-v3.md): veto serangan safeword bocor, cair sah 1 XLM sesudah delay DEMO, cap kumulatif #16, rotasi+re-accept+guardian baru 0,5 XLM, recipient 10000→10001,5 persis. UI diuji disajikan lokal identik repo; Pages v3 sesudah push stack ini.
- CI: workflow disiapkan lokal, push file workflow tertahan token tanpa workflow scope; badge dicabut jujur (404), stack diterbitkan tanpa file workflow. CI hijau publik belum diklaim; butuh aksi token Naufal.
- Panel sebelum frontend v3/E2E: 2 OK 2 NO bersyarat frontend v1+CI tak terlihat+nol traksi; panel ulang + QA fresh clone + Judgement sesudah publish.
- Paket pasar keluarga siap, nol dikirim; pengiriman per target atas persetujuan Naufal.
- Publish 16 Des: stack diterbitkan tanpa file workflow (c9efa26), Pages v3 live byte-identik (QA PASS docs/family-v3-qa.md, fresh clone 28/28+35/35, WASM hash cocok). Panel ulang 4/4 OK (73,3 rata-rata), Judgement 77 Stellar / 74,4 skala Naufal, technical 36,0/40 LULUS, top-10 37–49%, standar 85 belum tercapai tanpa pengguna nyata (docs/panel-judgement-v3.md).
- Kemasan Submit 16 Des: README diaudit (klaim live v3 sudah benar sejak 9fa9b08; diperbaiki sisa basi: path CI `.github/workflows/ci.yml` yang tidak ada di repo → `ci/ci.yml.pending`, video v1/v3 dilabeli persis di atas, bukti E2E v3 20 tx diangkat ke judge-path + bagian Proof sebelum kill-gate v1), paket submit lengkap `docs/paket-submit.md` (judul/tagline/deskripsi siap tempel, ID/tx kunci, judge path 60 dtk, batas klaim persis, jawaban form, placeholder `[BELUM ADA]` untuk BUIDL/YouTube/tim/kontak/aset/kategori; video v3 montase 32d248d dicatat apa adanya (Pages-nya kemudian live, lihat fase sore di bawah)), workflow CI siap di `ci/ci.yml.pending` (di luar `.github/workflows/` agar push tidak terblokir; aktivasi = token `workflow` scope Naufal + git mv + push, langkah persis paket §8; CI hijau TIDAK diklaim, badge tetap dicabut), `.gitignore` kini memblokir paket pasar/media v3 mentah. Paket pasar/kontak tidak di-commit.
- Fase sore 16 Des (sesudah kemasan): video v3 live di Pages https://xkreyss-arch.github.io/titiptuntas/demo-family-v3.mp4 byte-identik repo (80 dtk montase screenshot, berlabel bukan rekaman); E2E delay produksi vault #2 LULUS via CLI testnet (non-demo delay 3600 dtk, execute dini ditolak #10 simulasi 0 tx, tunggu nyata 1 jam, execute tx `6ea35f82e071db6bbae728167ee3d681d5516b0ac96535ba7e1128dae258c980` cair tepat 1 XLM, recipient +1,0000000 persis, vault sisa 2 XLM; docs/family-prod-delay-e2e.md, commit 8f8faf7) — jalur CLI, bukan popup Freighter, jangan digabung jadi klaim delay produksi via Freighter. QC+QA sore: GO fase, M1 (README/paket/STATUS under-claim basi delay produksi + video belum live) dan M2 (pasar/intel belum ter-gitignore) wajib tutup sebelum submit — ditutup revisi dokumen ini; intel rules + pasar gelombang 1 nol kirim, keduanya kini di-.gitignore agar tidak terpublikasi ceroboh. Sisa What's next: USDC vault E2E, CI publik, validasi keluarga nyata. Traksi tetap nol.

## Prior-art + video serangan (16 Des 2026 malam, persetujuan 17:11 WIB)
- Tabel prior-art bersumber (Lifeboat/Family Haven/Perch+Nido/Volta, tanpa klaim pertama/unik) + tabel tx kunci di halaman pertama README dan paket submit (commit 6ac8827); video serangan 80,6 dtk rekaman layar nyata Freighter v3 (jeda dipotong dinyatakan, kartu panggilan SIMULATED, label testnet/DEMO-delay persisten, #9 simulation-verified) live Pages byte-identik (commit 6b046a5), kini tertaut halaman pertama README + paket dan dibedakan dari montase v3.
- QC GO / QA PASS (docs/qc-qa-priorart-attack-16des.md): hash tabel tx cocok docs/family-e2e-v3.md, frame video OCR bersih tanpa secret, secret scan nol, Pages/video/frontend HTTP 200 byte-identik, fresh clone family-vault 28/28.
- Judgement naik 78 → **79/100 Stellar** (Working 29/Innovation 18/Market 14/Code 18), skala Naufal 76,0, technical **37,6/40 LULUS**, jarak ke 85 = −9,0, peluang top-10 **42–54% (±48%)**. Panel eksternal 3 OK/1 NO (rata-rata 72,8; NO berpindah Kilo→Groq bersyarat pasar; Gemini 86 outlier) — gerbang 4/4 belum lolos, standar 85 belum tercapai tanpa pengguna nyata (docs/panel-judgement-priorart-attack-16des.md).

## Redesign UI + QC/QA/Judgement (16 Des 2026 malam)
- Redesign UI total (commit 027a373: dunia rumah keluarga, bahasa manusia, panel menunggu besar, kontras WCAG, target sentuh ≥48px) + E2E Freighter vault #4 di UI redesign dan video serangan 74,3 dtk menggantikan potongan UI lama di URL sama (commit b67fe86).
- QC GO sesudah perbaikan 1 High (toast persisten menutupi tombol Setujui di pending-live → auto-hilang 12 dtk + ketuk tutup, display-only; sha family.js berubah dari byte E2E), QA PASS (docs/qc-qa-ui-redesign.md): Pages family.html/css/js + video 200 byte-identik repo, vault 0 terbaca live (4 XLM, cap 2, accept 3/3), fresh clone family-vault 28/28 + escrow 35/35 + node --check, secret scan nol, diff kontrak kosong.
- Judgement naik 79 → **80/100 Stellar** (Working 29/Innovation 18/Market 14/Code 19), skala Naufal 76,8, technical **38,4/40 LULUS**, jarak ke 85 = −8,2, peluang top-10 **44–56% (±50%)**. Panel eksternal 2 OK/1 NO + Kilo/Nemotron mati malam ini (jawaban kosong lalu timeout, tidak dikarang; rata-rata 3 model hidup 74,3, NO Groq bersyarat pasar) — gerbang 4/4 tidak bisa dinilai penuh, standar 85 belum tercapai tanpa pengguna nyata (docs/panel-judgement-ui-redesign.md).
