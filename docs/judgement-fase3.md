# Judgement Fase 3 — TitipTuntas (sesudah frontend live)

Lead Judgement + Panel Eksternal → PM. 15 Des 2026 malam WIB.
Sumber: `docs/judgement-fase2.md` (proyeksi 70/100 Stellar, user 66,4,
technical 32,8, peluang 18–32%), `docs/frontend-fase3.md`,
`docs/qc-frontend-fase3.md` (QC GO, QA PASS jalur baca, High H-1
diperbaiki), `STATUS.md`, `README.md`, commit `a95d4a7`, frontend live
https://xkreyss-arch.github.io/titiptuntas/.
Metode dan pemetaan dua skala sama persis fase 2: Stellar Working 30 /
Innovation 25 / Market 25 / Code 20; skala user technical =
(Working+Code)×0,8 /40, Innovation & Market user = ×1,2 /30.
Standar Naufal: total ≥85/100, technical ≥30/40.

## Vonis ringkas

**Frontend mendarat dan demo juri terbukti live — tetapi skor hari ini
65/100 Stellar, di bawah proyeksi fase 2 (70), karena satu asumsi
proyeksi itu belum terbukti: tanda tangan Freighter di browser nyata.**

- **Terbukti:** Pages live, demo tanpa wallet membaca escrow 0/1
  `Completed` live dari RPC testnet (kuitansi state persisten, timeline
  8+7 event, hash, akuntansi, link explorer), allowlist terverifikasi
  persis, QC frontend GO sesudah perbaikan High H-1 (badge hash syarat
  kini wajib cocok field-per-field dengan state on-chain), QA PASS
  jalur baca/Pages/fresh-clone. Kontrak testnet
  `CD3N653PHBSCWWR7Y74IN6XYSUOJEL4QQHCVXRDB3OR4FEUXWAPWHRQV`, 35 test
  hijau, smoke 3 akun — tidak berubah dari fase 2.
- **Belum terbukti:** Freighter write end-to-end di browser nyata
  (create/accept/fund/submit/approve/dispute dari UI), render visual,
  USDC end-to-end, arbiter multisig, fallback 14 hari live (hanya unit
  test), bukti pasar (tetap nol), rules resmi browser-live, CI, video.
- **Skor hari ini: 65/100 Stellar (rentang 60–70)**, delta **−5 dari
  angka tertulis proyeksi fase 2 (70)**. Catatan jujur aritmetika:
  komponen fase 2 (24+13+15+17) sebenarnya menjumlah **69**, bukan 70 —
  delta terhadap jumlah komponen = **−4**. Skala user hari ini: total
  **62,8/100, technical 30,4/40 (LULUS, tipis)**; total gagal 85
  selisih 22,2.
- **Bila uji Freighter lulus + video:** proyeksi **69–70/100 Stellar**,
  user ±66,8, technical 34,4/40 — kembali ke plafon fase 2, tidak
  menembusnya. Plafon tetap Innovation + bukti Market, bukan engineering.
- **Peluang top-10: hari ini apa adanya 14–26% (titik ±20%)**;
  sesudah Freighter teruji + video **20–34% (titik ±27%)**; syarat
  peningkat penuh termasuk bukti pengguna **32–45%** (tidak berubah).
- **Panel eksternal 4/4 hidup: 0 OK / 4 NO**, skor hari ini 48–56
  (rata-rata 51). Keempatnya menunjuk satu top fix yang sama: buktikan
  Freighter write di browser nyata dan rekam. §4 mencatat framing-nya
  agar delta panel tidak dibaca sebagai kemunduran produk.

## 1. Terbukti vs belum (pemisahan tegas)

Terbukti berbukti (frontend-fase3 + qc-frontend-fase3, commit `a95d4a7`):

1. Demo juri tanpa wallet live: escrow 0 (approve 1 XLM + claim_timeout
   2 XLM) dan escrow 1 (dispute → resolve 70/30) dibaca live dari RPC,
   keduanya `Completed`, kuitansi dari state persisten + timeline event
   terpaginasi, terms/proof hash, akuntansi, link explorer. Vendor SDK
   lokal: demo baca tetap jalan walau CDN/wallet gagal.
2. UI 3 peran persis state machine (termasuk out-of-order, alasan
   disabled), link `?escrow=ID#terms=…` dengan verifikasi SHA-256 syarat
   kanonis **dan** kecocokan field-per-field terhadap on-chain sebelum
   accept aktif (perbaikan H-1), allowlist + contract ID diverifikasi
   sebelum create/accept/fund, TTL keeper, disclosure pra-accept,
   error 1–22 berbahasa Indonesia, banner testnet, tanpa klaim
   USDC/multisig/mainnet.
3. QC GO (1 High + 7 Medium + Low diperbaiki sebelum lapor), QA PASS
   jalur baca/Pages/fresh-clone, harness logika node hijau, secret
   scan bersih.

Belum terbukti — jangan diklaim sebelum bukti ada:

- **Freighter write belum pernah jalan di browser nyata.** Jalur
  simulate → `assembleTransaction` → `signTransaction` → submit → poll
  hanya terverifikasi statis + simulasi. Ini satu-satunya jalur yang
  membuat produk bisa *dipakai*, bukan hanya *dilihat*.
- USDC allowlisted + preflight trustline, belum smoke end-to-end;
  arbiter multisig 2-of-3 belum didemokan; fallback 14 hari hanya
  unit test.
- Bukti pasar tetap **nol**: tidak ada wawancara/pilot/waitlist.
- Rules resmi DoraHacks belum terverifikasi browser-live; belum ada
  CI publik, video demo, audit/fuzz.

## 2. Skor hari ini vs proyeksi fase 2 (dua skala)

| Kriteria | Fase 2 proyeksi | **Hari ini** | Rentang | Penalaran delta |
|---|---|---|---|---|
| Working | 24/30 | **21/30** | 19–24 | Demo baca live + Pages menaikkan jauh di atas fase 2 hari-itu (17), tetapi proyeksi 24 mengasumsikan frontend kompeten *termasuk write path*. Write belum terbukti = "can't confirm, not done" untuk create/fund dari browser: −3. Panel bahkan memberi 12–18 (rata-rata 15,3) — mereka menghukum write tak-teruji sebagai rusak; 21 mengakui demo baca live + kontrak terbukti via smoke, tanpa mengklaim write. |
| Innovation | 13/25 | **13/25** | 11–15 | Tidak bergerak. Panel 11/12/14/14 (rata-rata 12,8) mengonfirmasi plafon prior-art Trustless Work persis seperti fase 1–2. Frontend rapi bukan inovasi kategori. |
| Market | 15/25 | **14/25** | 10–17 | −1 kalibrasi, bukan bukti baru (bukti tetap nol): panel fase 3 memberi 6–10 (rata-rata 8), fase 2 memberi 8–14. Dua panel berurutan menghukum nol-bukti lebih keras dari 15; 14 masih murah hati dan diakui begitu. |
| Code | 17/20 | **17/20** | 15–18 | 35 test + QC adversarial + harness frontend + perbaikan H-1/M-1..M-7 + README jujur menahan 17; tanpa CI/audit/fuzz tidak naik. Panel 12–16 (rata-rata 14,5) lebih keras, sebagian karena framing hari-ini. |
| **Total Stellar** | **70 tertulis (komponen 69)** | **65/100** | **60–70** | Delta −5 dari angka tertulis, −4 dari jumlah komponen. |
| Skala user | 66,4 (tech 32,8) | **62,8 (tech 30,4/40 LULUS tipis)** | — | Technical (21+17)×0,8 = 30,4; Innovation user 15,6; Market user 16,8. Total selisih −22,2 dari 85. |

Membaca delta dengan benar: ini **bukan kemunduran** — fase 2 hari-itu
62, hari ini 65, dan ekor bawah menyusut lagi (frontend tidak rapuh di
jalur baca, QC menemukan dan menutup lubang penipuan syarat H-1).
Yang terjadi: proyeksi 70 belum *tercapai* karena syarat terakhirnya
(write terbukti) belum dikerjakan. Jalur kembali ke 69–70 jelas dan
murah (§5.1–5.2); menembus plafon itu butuh bukti pasar/pembeda, yang
tidak bisa dibuat dari kode.

## 3. Peluang top-10 diperbarui

Metode sama (base rate 10 slot / 50–90 lawan efektif = 11–20%, titik 15%):

- **Naik dari fase 2:** frontend benar-benar live 13 hari sebelum
  target submit 28 Des; demo tanpa wallet adalah jalur juri terkuat
  yang bisa dimiliki entri escrow (nol friksi untuk melihat bukti);
  QC/QA frontend tertutup.
- **Menahan:** bila juri mencoba Freighter dan write gagal di tangan
  mereka, Working runtuh di tempat — risiko ini nyata selama belum
  diuji, dan panel 0/4 NO adalah sinyal juri skeptis menempatkan
  bentuk-hari-ini di kerumunan peringkat ±15–30. Plafon
  Innovation/Market tidak bergerak.
- **Hasil: apa adanya hari ini 14–26% (titik ±20%)** — di bawah
  proyeksi fase 2 (18–32%) semata karena write belum terbukti, di atas
  tanpa-frontend (<8%) karena demo baca live. **Sesudah Freighter
  E2E teruji + video: 20–34% (titik ±27%)**, sedikit di atas fase 2
  karena kualitas demo melebihi asumsi "frontend kompeten" dan waktu
  polish tersisa panjang. Syarat penuh termasuk bukti pengguna:
  32–45%. Di atas 45% tetap tidak jujur tanpa bukti pengguna nyata.

## 4. Panel model eksternal fase 3 (dijalankan 15 Des malam WIB)

Prompt netral yang sama ke empat model lewat helper custom-connectors
yang sudah ada (tanpa data pribadi/secret/kontak/alamat): kritik produk
utuh, **skor apa adanya hari ini** (frontend live, signing belum
teruji, nol bukti pengguna), vonis OK/NO untuk "layak submit dalam
bentuk kurang-lebih ini sebagai penantang top-10". Bukan Bansos/Yeta.
Numes sempat HTTP 429 kapasitas provider (3 attempt helper gagal),
sukses pada retry manual berikutnya. Keempatnya hidup.

**Framing berubah dari fase 2 dan wajib dicatat:** fase 2 panel menilai
*dengan asumsi frontend selesai kompeten* dan vonisnya "lanjut
frontend"; fase 3 panel menilai *hari ini apa adanya* dan vonisnya
"submit bentuk ini". Skor panel turun 60,5 → 51 dan vonis 1 OK/3 NO →
0 OK/4 NO **sebagian besar karena kredit hipotetis dicabut**, bukan
karena produk mundur. Yang tetap valid dari panel: arah dan top fix-nya.

| Model (jalur) | Hidup | Working | Innov. | Market | Code | Total | Vonis |
|---|---|---|---|---|---|---|---|
| GPT-oss-120b (Groq) | ya | 18 | 12 | 8 | 12 | **50** | **NO** |
| Qwen3.8 Max free (xKiro) | ya | 12 | 14 | 8 | 16 | **50** | **NO** |
| Nemotron 3 Ultra free (Kilo) | ya | 16 | 11 | 6 | 15 | **48** | **NO** |
| DeepSeek V4.1 Flash free (Numes) | ya (retry 429) | 17 | 14 | 10 | 15 | **56** | **NO** |
| **Rata-rata panel** | 4/4 | 15,3 | 12,8 | 8,0 | 14,5 | **51,0** | **0 OK / 4 NO** |

Konsensus panel (4/4 sepakat): kekuatan = kontrak tanpa admin + test
adversarial + akuntansi terminal, demo baca tanpa wallet yang tahan
CDN, kejujuran README soal prior-art. Kelemahan = write path belum
terbukti di browser (disebut "brochure/read-only demo" oleh Qwen dan
Kilo), nol validasi pasar untuk niche spesifik, twist link+terms_hash
dinilai fitur bukan moat di atas Trustless Work. **Top fix keempatnya
identik: jalankan dan rekam Freighter end-to-end di browser nyata**
(create → accept terverifikasi hash → fund → approve/release, plus
auto-release/dispute). Catatan Judgement: panel menilai dari teks,
menghukum yang belum terbukti sebagai rusak, dan tidak melihat demo
live — skor mereka lantai skeptis, bukan ramalan juri. Tetapi ketika
4/4 model, QC, dan Judgement menunjuk lubang yang sama, lubang itu
nyata: **yang kurang sekarang bukan fitur, melainkan satu bukti
browser dan bukti pasar.**

## 5. Syarat peningkat menuju submit 28 Des (urut dampak)

1. **Uji Freighter di browser nyata, end-to-end, direkam buktinya**
   (Working +3 s.d. +4, gerbang segalanya): create → link → accept
   (hash+field cocok) → fund → submit → approve; satu claim_timeout
   mode demo 60 dtk; satu dispute→resolve. Perbaiki yang patah,
   ulangi sampai bersih. Sekalian pastikan perbaikan QC H-1/M-1..M-7
   ter-commit, ter-push, dan byte Pages live sama dengan workspace.
   Tanpa ini peluang tertahan ±20% dan panel 0/4 NO berdiri.
2. **Video demo pendek (2–3 menit)** (Working juri yang tidak mau
   install ekstensi): demo tanpa wallet escrow 0/1 + rekaman Freighter
   flow §5.1, tautkan di README dan submission. Murah, menutup celah
   "juri tidak mencoba sendiri".
3. **Verifikasi rules resmi browser-live** sebelum submit (geografi,
   KYC/W-8BEN, multi-entry, tab Ideas, format submission) — risiko
   administratif lama yang belum tertutup sejak fase 1; kegagalan di
   sini membatalkan semua skor.
4. **CI publik + threat model singkat** (Code +1): `cargo test` +
   harness node frontend di GitHub Actions, badge di README; satu
   halaman ancaman (arbiter jahat, klien ghosting, TTL, trustline)
   dan mitigasi kontraknya.
5. **Buktikan atau turunkan klaim** USDC end-to-end (smoke trustline
   dua pihak di testnet) dan arbiter multisig 2-of-3; bila tidak
   sempat, pertahankan disclosure "belum smoke" yang sekarang —
   tombol yang gagal di tangan juri lebih mahal daripada klaim kecil.
6. **Bukti pengguna sekecil apa pun — hanya bila diizinkan PM/Naufal**
   (Market +3 s.d. +5, dampak skor terbesar yang tersisa): pilot
   testnet orang di luar tim / kutipan wawancara dengan izin.
   Judgement tidak menghubungi pihak luar; jalur ini keputusan
   PM/Naufal, bukan inisiatif divisi.

## 6. Vonis langkah berikutnya

**GO lanjut ke §5.1 sekarang — uji Freighter adalah satu-satunya
gerbang antara 65 dan 69–70, dan antara peluang ±20% dan ±27%.**
Jangan tambah fitur sebelum bukti browser itu ada; jangan submit
dalam bentuk hari ini (panel 0/4 NO benar untuk bentuk ini, dan
target submit 28 Des memberi waktu menutupnya). Ekspektasi tertulis
untuk PM: **hari ini 65/100 Stellar, user 62,8 (technical lulus tipis
30,4/40, total jauh dari 85), peluang top-10 ±20% apa adanya, ±27%
sesudah Freighter+video**. Ini tetap entri berpeluang slot 6–10 bila
eksekusi rapi, bukan kandidat podium, dan bukan entri standar 85
kecuali bukti pasar mendarat. Judgement menilai ulang sesudah bukti
Freighter E2E + video ada, dengan metode dan skala yang sama.

*Dokumen ini tidak di-commit oleh Judgement (menghindari konflik git
paralel); PM yang meng-commit.*
