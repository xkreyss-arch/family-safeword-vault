# QC Diff Fase 1 — Revisi Interface TitipTuntas vs Checklist §3

QC independen → PM, 15 Des 2026. Bahan: `docs/qc-fase1.md` §3,
`INTERFACE.md` revisi, `docs/dokumen-gebrakan.md` revisi, `docs/rundown.md`,
`STATUS.md`. Pengesahan PM yang diuji: fallback dispute 50/50, allowlist
constructor imutabel + verifikasi frontend, arbiter multisig 2-of-3 diklaim
hanya sesudah bukti testnet, demo timeout dari escrow disiapkan dinyatakan
jujur.

## Vonis

**GO build fase 2.** Checklist §3 item 1–7 tertutup di interface revisi,
item 8 tertutup untuk STATUS + terjadwal pra-submit, item 9 ditutup QC
sekarang dengan `.gitignore` root. Tidak ada defect Critical/High/Medium
tersisa yang menahan builder. Sisa temuan hanya Low/administratif di bawah;
semuanya bisa ditangani paralel tanpa membuka interface.

Catatan batas vonis: ini GO atas **spesifikasi**, bukan atas implementasi.
Gerbang berikutnya tetap test negatif §7 interface hijau + smoke testnet
sebelum klaim apa pun di README/pitch/demo.

## Checklist §3 — bukti per item

1. **C-1 LULUS.** Semua mutator milestone mensyaratkan
   `escrow.status == Funded`, dengan kode error dikunci (`NotFunded` untuk
   Created/Accepted, `InvalidStatus` untuk Completed/Cancelled)
   (`INTERFACE.md:150-155`), dan diulang per fungsi: submit :223, approve
   :234, claim_timeout :245, dispute :260, resolve :276, fallback :297,
   refund_expired :317-318. Cancel escrow terdanai menandai milestone
   Pending tersisa `Refunded` + `refunded_to_client = amount` sebelum satu
   transfer (`INTERFACE.md:337-351`), sehingga refund sesudah cancel selalu
   error (:352-354). Test wajibnya persis skenario drain QC: refund atas
   Created/Accepted saat kontrak memegang dana escrow korban, refund
   sesudah cancel, cancel sesudah refund sebagian (`INTERFACE.md:519-529`).
2. **H-1 LULUS.** Deadline putusan 14 hari tetap (`disputed_at + 1_209_600`,
   QC hitung ulang 14×86.400 = 1.209.600 ✓) dan fallback 5.000 bps 50/50
   sisa pembulatan ke klien (`INTERFACE.md:136-137`); arbiter kehilangan hak
   memutus sesudah deadline (:276-279), fallback permissionless dengan
   tujuan dana tetap sesudahnya (:291-306), batas simetris tanpa celah
   (:298-301). Aturan diketahui sebelum accept karena bagian dari syarat
   ter-hash (:307-310). Test arbiter diam → fallback orang asing persis
   50/50 termasuk amount ganjil (:530-535).
3. **H-2 LULUS.** Alur wajib create → `accept_escrow` freelancer →
   `fund_escrow` (`INTERFACE.md:24-26`); accept mencocokkan alamat +
   `terms_hash` (:185-188), fund sebelum accept ditolak `NotAccepted`
   (:203-205). Token hanya allowlist SAC XLM/USDC testnet, token palsu
   ditolak saat create `TokenNotAllowed` (:28-29, :165-166). Allowlist
   ditetapkan sekali lewat constructor, imutabel, tanpa setter/admin
   (:70-76), frontend wajib membaca `get_token_allowlist()` dan menolak
   kontrak bila tidak sama persis konstanta testnet (:78-82, :596) — sesuai
   pengesahan PM. Pitch kini benar secara on-chain: "disepakati kedua
   pihak" ditegakkan accept (:194-198; `docs/dokumen-gebrakan.md:65-70`).
4. **H-3 LULUS.** Pencocokan alamat eksplisit per fungsi, bukan hanya
   invariant umum: accept :185, fund :202, submit :222, approve :233,
   claim_timeout :243, dispute :258, resolve :271, refund :316, cancel
   :332. Dua pengecualian permissionless dinyatakan terang (fallback,
   extend TTL) dan tidak bisa mengarahkan dana (:146-148). Test orang asing
   untuk claim/dispute/refund/cancel + semua mutator lain
   (`INTERFACE.md:543-546`).
5. **H-4 LULUS.** TTL dikunci dalam ledger: threshold 518.400 /
   extend_to 1.036.800 (QC hitung: ×~5 dtk ≈ 30/60 hari ✓)
   (`INTERFACE.md:447-449`); setiap mutasi meng-extend instance + entri
   escrow + **semua** entri milestone (:449-453); `extend_escrow_ttl`
   permissionless untuk escrow idle (:356-364). Peringatan skeleton
   `extend_ttl(50,100)` ikut dicatat (:454-456).
6. **M-1/M-2 LULUS.** `maybe_complete` dipanggil di approve, claim_timeout,
   resolve, fallback, refund_expired (`INTERFACE.md:400-406`); akuntansi
   per jalur terminal ditabelkan dan disimpan sebelum transfer
   (:408-419), dinyatakan juga per fungsi (approve :236-238, resolve
   :285-287, fallback :302-304, refund :322-323, cancel :341-345).
   Test Completed per jalur + akuntansi persis tabel (:552-559).
7. **M-3/M-4 LULUS.** Deadline dibatasi `now < deadline <= now+15_552_000`
   (180 hari; QC hitung 180×86.400 = 15.552.000 ✓), non-menurun,
   review_window 60–2.592.000 dtk satu angka demo (`INTERFACE.md:133-135`);
   cancel sisa Pending sesudah refund sebagian menutup kunci dana M-3
   (:346-348). Tanpa Admin v1 dikunci: tidak ada init/admin/pause/withdraw/
   setter, satu-satunya penetapan deploy adalah constructor allowlist
   (:20-23, :96), test M-4 mengecek daftar fungsi hasil build (:566-568).
8. **M-5 LULUS (pra-submit, bukan penghalang build).** STATUS kini melabeli
   deadline "(agregator, verifikasi browser-live pra-submit)"
   (`STATUS.md:3`) dan mencatat rules resmi belum ter-fetch 405 wajib
   verifikasi browser-live (`STATUS.md:10`); rundown menjadwalkannya
   25–26 Des (`docs/rundown.md:12`). Konsep PM TitipTuntas tercatat
   (`STATUS.md:5-6`, menutup L-6 sebagian).
9. **M-9 LULUS (ditutup QC).** `.gitignore` root belum ada (hanya
   `contracts/counter-skeleton/.gitignore` berisi `target/`); QC membuat
   `~/workspace/stellar-hacks/.gitignore` berisi `target/`+`**/target/`,
   `.env`/`.env.*` (kecuali example/sample), `*.pem`/`*.key`/`*.p12`/
   `*.pfx`/`*.keystore`/`*.seed`, pola `*secret*`/`*mnemonic*`/
   `*seed-phrase*`, identitas Stellar CLI (`.stellar/`, `identity.toml`,
   `identities/`), `node_modules/`/`dist/`/`.next/`/`coverage/`. Repo
   GitHub tidak dibuat QC; rundown menaruhnya 16 Des sesudah gerbang ini
   (`docs/rundown.md:6`), STATUS mensyaratkan QC GO + QA PASS dulu
   (`STATUS.md:21`).

Bonus yang ikut tertutup dan QC verifikasi: M-6 (arisan dicabut dari
roadmap + prior-art Trustless Work diakui, `docs/dokumen-gebrakan.md:10-15,
107-137,236-240`; jawaban mixtape jujur :141-167), M-7 terms_hash
(`INTERFACE.md:104,113-120`), M-8 trustline + preflight UI (:211-218,
:620-623), L-1 satu angka 60 dtk (:135; gebrakan :170), L-2 cap total
(:138), L-3 perilaku baca ID tak-ada berkode (:368-374), L-4 spam escrow
tak mengikat (:179-181).

## Pengesahan PM — kepatuhan dokumen

- **Fallback 50/50:** tertulis sebagai keputusan terkunci
  (`INTERFACE.md:31-32,137,302`) dan di pitch sebagai kesepakatan di muka
  (`docs/dokumen-gebrakan.md:90-92,133`); demo hanya menyebutnya satu
  kalimat sebagai aturan terbukti unit test, tidak diklaim live
  (gebrakan :189-191; `INTERFACE.md:584-585`) ✓.
- **Allowlist constructor imutabel + verifikasi frontend:** :70-82, :596,
  smoke wajib mencatat hasil `get_token_allowlist()` (:574-575) ✓.
- **Arbiter multisig 2-of-3 hanya sesudah bukti testnet:** interface
  mewajibkan pembuktian sebelum klaim README/pitch (`INTERFACE.md:272-275,
  577-579,609-611`), gebrakan sama (:151-156). Skrip demo 45–60 dtk yang
  menampilkan multisig (gebrakan :186-188) sah **hanya bila** smoke dua
  tanda tangan sudah hijau sebelum perekaman — gerbang fase 2, bukan
  pelanggaran sekarang.
- **Demo timeout dari escrow disiapkan, jujur:** dinyatakan terang
  escrow kedua/ketiga disiapkan sebelum perekaman, timestamp terverifikasi
  on-chain, tanpa manipulasi waktu (`docs/dokumen-gebrakan.md:172-174,
  182-185,192-193`) ✓.

## Defect tersisa (Low saja, tidak menahan build)

- **L-a. Wording deadline belum seragam.** `docs/rundown.md:3` masih
  "Deadline resmi (agregator, …)" dan header gebrakan menyebut deadline
  tanpa label agregator (`docs/dokumen-gebrakan.md:4`). STATUS sudah benar;
  samakan wording saat PM memperbarui status pasca-GO agar tidak ada klaim
  "resmi" sebelum verifikasi browser-live.
- **L-b. Header interface/STATUS masih pra-pengesahan.**
  `INTERFACE.md:3` "REVISI untuk pengesahan PM" dan `STATUS.md:11` "revisi
  berjalan", log berhenti di peluncuran fase 1 (`STATUS.md:24`). Dengan
  pengesahan PM + vonis GO ini, PM perlu mencatat freeze interface dan
  hasil QC diff di STATUS agar builder tidak bekerja dari status basi
  (sisa L-6). Bukan ambiguitas teknis: keputusan terkunci di
  `INTERFACE.md:18-34`.
- **L-c. Error mutator untuk ID/indeks tak-ada tidak dinyatakan eksplisit.**
  Fungsi baca dikunci (`INTERFACE.md:368-372`) dan enum punya
  `EscrowNotFound`/`MilestoneNotFound` (§6), tetapi perilaku mutator atas
  escrow/milestone tak-ada hanya tersirat. Builder: kembalikan kode itu
  (bukan panic) + satu test negatif; tidak perlu revisi interface.
- **L-d. Constructor tidak memvalidasi `xlm_token != usdc_token`.**
  Deploy salah isi tertangkap verifikasi frontend terhadap konstanta
  testnet (`INTERFACE.md:79-82`) dan smoke `get_token_allowlist()`
  (:574-575), jadi bukan lubang dana; assert murah di constructor/test
  deploy cukup.

## Gerbang fase 2 yang QC tetapkan dari vonis ini

1. Builder membangun persis interface revisi; perubahan interface lewat PM.
2. Test negatif C-1/H-1/H-2/H-3 (`INTERFACE.md:517-546`) hijau adalah
   gerbang QA, bukan pelengkap; skenario drain C-1 wajib ada apa adanya.
3. Klaim multisig 2-of-3 dan jalur USDC hanya sesudah bukti smoke testnet
   masing-masing (`INTERFACE.md:576-588`); sebelum itu pitch menyebutnya
   rencana/allowlist tersedia.
4. `.gitignore` root ikut commit pertama repo publik; secret tetap di luar
   workspace.
5. Verifikasi rules resmi browser-live tetap gerbang pra-submit
   (25–26 Des), termasuk label deadline L-a dibereskan sebelum submit.
