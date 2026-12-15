# Judgement Fase 1 — Stellar Hacks: Full Orbit (TitipTuntas)

Judgement independen → PM. 15 Des 2026.
Sumber internal: `docs/intel-aturan-lawan.md`, `docs/dokumen-gebrakan.md`,
`INTERFACE.md`, `docs/toolchain-deploy.md`, `STATUS.md`, isi workspace per 15 Des.
Standar user: **total ≥85/100, technical ≥30/40**.
Kriteria juri Stellar: **Working product 30, Innovation 25, Market fit 25,
Code quality 20** (intel §1.5).

## Vonis ringkas

**GO lanjut build, dengan syarat — tapi proyeksi apa-adanya BELUM memenuhi
standar user dan belum aman top-10.**

- Fase 1 sebagai fase de-risking: **siap lanjut, kesiapan proses ±72/100.**
  Intel, interface, dan toolchain adalah fondasi yang benar-benar terbukti,
  bukan klaim. Kelemahan fase 1 ada di konsep: peta kejenuhan dokumen gebrakan
  melewatkan prior-art terpenting untuk konsep terpilih (lihat §3).
- Jika disubmit hari ini: **±31/100 Stellar** — bukan entri, baru fondasi.
  Ini normal untuk hari ke-1, tapi jangan ada yang mengira skeleton counter
  testnet adalah "working product".
- Proyeksi bila dibangun persis sesuai `INTERFACE.md` + frontend + test +
  smoke testnet + README satu command, dieksekusi rapi:
  **±71/100 Stellar (rentang masuk akal 66–77)**;
  pada skala user **±68,8/100, technical ±32,8/40**.
  Artinya: **technical LULUS ambang 30, total GAGAL ambang 85 dengan selisih
  ±16 poin.** Kekurangan bukan di engineering — kekurangan di Innovation dan
  bukti Market fit.
- **Peluang top-10 apa-adanya: 15–30% (titik ±22%).** Dengan syarat peningkat
  di §6 dieksekusi penuh: **35–50%**. Jika clone-run/frontend gagal di tangan
  juri: **<10%**, berapa pun bagus kontraknya.
- Untuk menyentuh 85 skala user dibutuhkan kira-kira **86/100 Stellar**
  (lihat pemetaan §1) — itu level kandidat top-5, bukan sekadar entri rapi.
  PM harus memutuskan sadar: mengejar 85 berarti menambah twist + bukti pasar,
  bukan hanya menyelesaikan spec.

## 1. Pemetaan dua skala (eksplisit, agar tidak ada angka sulap)

Skala user tidak merinci sub-bobot selain technical /40, jadi pemetaan berikut
dipakai konsisten di seluruh dokumen ini:

| Komponen | Stellar | Skala user | Faktor |
|---|---|---|---|
| Working product | /30 | bagian dari Technical | ×0,8 → /24 |
| Code quality | /20 | bagian dari Technical | ×0,8 → /16 |
| **Technical (user)** | Working+Code /50 | **/40** | ×0,8 |
| Innovation | /25 | /30 | ×1,2 |
| Market fit | /25 | /30 | ×1,2 |
| **Total** | **/100** | **/100** | tidak identik |

Konsekuensi yang harus disadari PM: skala user memberi bobot lebih besar ke
Innovation+Market (60/100) daripada juri Stellar (50/100). Proyek yang kuat
teknis tapi biasa saja secara konsep **terlihat lebih buruk di skala user
daripada di mata juri**. Ambang technical 30/40 setara Working+Code ≥37,5/50
di skala Stellar — ambang itu realistis untuk tim ini. Ambang total 85 adalah
yang berat.

## 2. Kesiapan fase 1 (bukti per divisi)

### Yang terbukti kuat

1. **Intel aturan & lawan — kuat.** Rubrik, pool, deadline konservatif
   (29 Des 20.00 UTC), syarat submission, dan estimasi lawan efektif 50–90
   (titik ±65) semuanya bermetode eksplisit dan membedakan tingkat bukti
   ([RESMI-REPRO] vs [AGREGATOR] vs [TIDAK DITEMUKAN]). Temuan "Arisan Orbit
   sudah diambil lawan dengan bukti on-chain" secara retrospektif memvalidasi
   keputusan tidak memilih Arah B. Profil lawan terkuat (Stellar Policy Pay:
   multi-track mixtape, code quality tinggi) memberi bar yang konkret.
2. **Interface kontrak — kuat di atas kertas.** State machine terminal yang
   ketat, akuntansi per milestone (`released+refunded ≤ amount`), invariant
   konservasi dana, checks-effects-interactions, error enum berkode stabil,
   rencana unit test yang menyerang double-release/otorisasi/timeout secara
   spesifik. Ini spec yang bisa dibangun dan diuji tanpa menebak.
3. **Toolchain — terbukti end-to-end, bukan teori.** Stellar CLI 30.0.1,
   soroban-sdk 30.0.0, akun testnet terdanai Friendbot, kontrak skeleton
   ter-deploy (contract ID + tx hash + verifikasi Horizon/RPC tercatat di
   `docs/toolchain-deploy.md`), invoke live berhasil. Risiko "tidak bisa
   deploy sama sekali" sudah mati di hari ke-1. Tanpa belanja, sesuai batasan.

### Yang belum terbukti / celah fase 1

1. **Belum ada produk.** Workspace per 15 Des hanya berisi dokumen, interface,
   dan counter-skeleton (`hello/increment/get_count`). Belum ada kontrak
   escrow, frontend, test, README, repo publik, atau live link. Seluruh nilai
   Working product masih janji.
2. **Prior-art konsep terlewat** (detail §3) — celah judgement terbesar fase 1.
3. **Rules resmi belum terverifikasi langsung** (DoraHacks 405): geografi/
   daftar negara, KYC Didit + W-8BEN, multi-entry, klausul AI, dan isi tab
   Ideas masih [AGREGATOR]/[TIDAK DITEMUKAN]. Intel sudah menandai ini jujur;
   tetap merupakan risiko submit yang belum tertutup.
4. **Frontend/Freighter belum disentuh sama sekali.** Padahal demo dua wallet
   adalah momen penentu Working product, dan juri SDF terbukti benar-benar
   clone-run (intel §2.3, kasus Veil).
5. **Belum ada commit history.** Aturan "only work done during the hackathon
   is scored" membuat riwayat commit 14–29 Des adalah bukti, bukan formalitas.
   Workspace saat ini belum berupa repo dengan commit. Ini harus dimulai
   sekarang, bukan dirapikan belakangan.
6. **Toolchain rapuh di dua titik:** RPC hanya jalan lewat forwarder lokal
   karena proxy egress (proses bisa mati saat VM restart), dan RAM mesin
   ketat saat build. Untuk juri di mesin normal ini bukan masalah; untuk
   ritme build kita, ini risiko operasional nyata.
7. **Celah kecil interface** (bukan penolak, tapi catat sebelum freeze final):
   tidak ada langkah freelancer menerima/menyetujui syarat escrow (klien
   menunjuk freelancer sepihak); judul/deskripsi milestone tidak on-chain
   (hanya hash bukti saat submit); sengketa hanya bisa dibuka klien —
   freelancer yang ditolak tidak punya jalur dispute sendiri selain menunggu
   arbiter yang ditunjuk jalur klien; insentif/ketersediaan arbiter tidak
   dibahas; keputusan admin/pause masih menggantung ("bila PM setujui").

Skor kesiapan proses fase 1 ±72/100 mencerminkan: fondasi teknis dan intel
di atas rata-rata hackathon hari ke-1, dikurangi prior-art yang terlewat,
frontend yang belum teruji, dan rules yang belum terverifikasi.

## 3. Temuan penentu: prior-art escrow di Stellar sudah matang

Dokumen gebrakan memetakan lima klaster jenuh dan menempatkan escrow
milestone freelancer "jauh dari kategori jenuh". Itu benar terhadap klaster
payments/DeFi/agent/game/devtool generik, tetapi **salah terhadap kategori
escrow itu sendiri di Stellar**:

- **Trustless Work** adalah Escrow-as-a-Service di Stellar (Soroban) yang
  sudah berjalan: escrow stablecoin non-custodial dengan milestone,
  approval, partial release, dan dispute — persis pola TitipTuntas.
  Sumber: https://docs.trustlesswork.com/trustless-work/~gitbook/pdf?limit=200
  dan https://www.trustlesswork.com/how-it-works (diakses 15 Des 2026).
- Skalanya bukan proyek hackathon: dilaporkan **>1.200 escrow mainnet dan
  >$250.000 volume rilis per Sep 2026** (angka pihak ketiga, belum
  diverifikasi independen oleh Judgement):
  https://stablecoininsider.org/best-stablecoin-escrow-services/ dan
  https://www.spark.money/tools/stablecoin-escrow-service-comparison
  (diakses 15 Des 2026).
- Bahkan mekanisme andalan kita bukan hal baru di ekosistemnya: produk di
  atas Trustless Work sudah mendokumentasikan time-based release dengan
  review window 72 jam yang rilis bila jendela lewat tanpa dispute, serta
  resolusi dispute berupa split:
  https://www.offer-hub.tech/docs/guide/escrow-flows (diakses 15 Des 2026).
- Di luar itu ada escrow Soroban lain yang aktif (mis. soroban-forge dengan
  escrow+dispute ter-deploy testnet Des 2026, docforum-escrow):
  https://github.com/Meet-hybrid/soroban-forge ·
  https://github.com/DocForum/docforum-escrow (diakses 15 Des 2026).

Implikasi langsung ke rubrik: pertanyaan Innovation adalah *"Is this new for
Stellar, or a real twist on a known idea?"* Jawaban jujur untuk spec saat ini:
**bukan baru untuk Stellar; twist-nya tipis.** Twist yang masih bisa diklaim
dengan jujur: (a) P2P langsung tanpa platform/API/fee platform dan tanpa
dispute resolver milik platform — arbiter dipilih kedua pihak di muka;
(b) auto-release ditegakkan kontrak itu sendiri, bukan dipicu platform;
(c) fokus pengguna spesifik: freelancer Indonesia di luar platform yang
bertransaksi via chat; (d) kuitansi kerja publik per milestone. Itu
positioning yang sah, tetapi juri yang mengenal ekosistem Stellar akan
menilainya sebagai varian, bukan penemuan. **Plafon Innovation apa-adanya
±15/25, titik 13/25.** Mengklaim "escrow pertama/baru di Stellar" di pitch
akan merusak kredibilitas seluruh entri — jangan pernah.

Catatan keadilan: temuan ini tidak membatalkan Arah A. Arah B (arisan) sudah
diambil lawan, Arah C lebih sempit. Arah A tetap lantai hasil tertinggi;
yang berubah adalah ekspektasi skor dan kebutuhan twist tambahan (§6).

## 4. Skor hari ini vs proyeksi (dua skala)

### 4.1 Jika dinilai hari ini (15 Des, fase 1 selesai)

| Kriteria | Stellar | Alasan berbukti |
|---|---|---|
| Working product | 3/30 | Hanya counter skeleton di testnet; produk escrow belum ada. "Judges can't confirm = not done." |
| Innovation | 10/25 | Konsep di kertas; prior-art matang (§3). |
| Market fit | 13/25 | Masalah nyata dan jelas, nol bukti pengguna. |
| Code quality | 5/20 | Spec interface bagus; kode produk, test, README belum ada. |
| **Total Stellar** | **31/100** (rentang 28–38) | |
| **Skala user** | **total 34,0/100; technical (3+5)×0,8 = 6,4/40** | Gagal kedua ambang — wajar hari ke-1. (34,0 = 6,4 + innovation 12,0 + market 15,6.) |

### 4.2 Proyeksi dibangun persis sesuai spec, dieksekusi rapi

Asumsi proyeksi (semua harus benar; satu gagal, skor turun ke §4.3):
kontrak escrow sesuai `INTERFACE.md`, unit test invariant hijau, deploy
testnet + smoke dua wallet dengan tx hash tercatat, frontend Freighter tiga
peran berfungsi, README satu command + honest-status + contract ID, video
pendek, repo publik dengan commit history dalam jendela.

| Kriteria | Stellar (titik) | Rentang | Penalaran |
|---|---|---|---|
| Working product | **25/30** | 23–27 | Semua jalur (approve, timeout, dispute split, refund) terbukti live di testnet = inti rubrik terpenuhi. Potongan: testnet saja (diizinkan, potongan kecil), demo dua wallet + Freighter tetap friksi, review window demo artifisial 30–60 dtk, clone-run Rust berat, belum mainnet/pengguna nyata. Tie-break Working product menguntungkan kita bila eksekusi mulus. |
| Innovation | **13/25** | 11–15 | §3: milestone escrow + dispute + time-release sudah ada di Stellar mainnet. Twist P2P-tanpa-platform + anti-ghosting on-chain + kuitansi memberi nilai varian yang rapi, bukan kebaruan. Tidak mengikuti petunjuk resmi "connect two tracks from the mixtape" (intel §1.3) — lawan multi-track seperti Policy Pay mengambil poin arah ini. |
| Market fit | **17/25** | 15–19 | Masalah universal, cerita freelancer Indonesia di luar platform konkret dan dipahami juri global <10 dtk. Potongan besar: nol wawancara/pilot/waitlist; adopsi menuntut kedua pihak punya wallet + stablecoin/trustline; arbiter adalah kepercayaan yang harus dicari pengguna; XLM volatil bila demo dibaca sebagai produk (USDC lebih masuk akal tapi menambah friksi trustline); pesaing sebenarnya adalah transfer + kepercayaan personal dan platform besar. "Would they actually use it?" belum terjawab berbukti. |
| Code quality | **16/20** | 14–18 | Satu kontrak multi-escrow, invariant + test menyerang jalur bahaya, error berkode, tanpa admin/withdraw bebas — profil yang dipercaya developer lain. Potongan: belum ada audit, CI, property/fuzz test, dan kualitas frontend belum diketahui; bar lawan (Policy Pay: e2e + coverage + CI) lebih tinggi. |
| **Total Stellar** | **71/100** | **66–77** | |
| **Skala user** | **total 68,8/100; technical (25+16)×0,8 = 32,8/40** | total ±63–75 | **Technical lulus (≥30), total gagal (85) selisih ±16.** Rincian user: technical 32,8 + innovation 15,6/30 + market 20,4/30. |

### 4.3 Skenario turun (yang paling mungkin menggerus)

- Frontend dua wallet rapuh / clone-run gagal di mesin juri:
  Working 25 → 15–19, total Stellar jatuh ke ±58–64, peluang top-10 <10%.
  Ini skenario tunggal paling merusak dan paling bisa dicegah.
- Bug state machine lolos ke demo (double-release/refund salah jalur):
  Working dan Code jatuh bersamaan; entri selesai.
- Pitch mengklaim kebaruan escrow: Innovation tidak naik, kredibilitas
  Market/Code ikut turun di mata juri ekosistem.

## 5. Peluang top-10 melawan lapangan efektif 50–90

Metode, bukan firasat:

1. **Base rate:** 10 slot / 50–90 lawan efektif = **11–20%** (titik 10/65 ≈ 15%)
   untuk entri efektif acak. Terhadap seluruh submission estimasi ±350,
   top-10 adalah persentil ±97 (intel §2.5).
2. **Faktor naik:** probabilitas tuntas tinggi (risiko teknis rendah–sedang,
   toolchain sudah terbukti, 13 hari tersisa, spec beku); demo anti-ghosting
   adalah momen yang mudah diingat juri; kategori tidak bertabrakan langsung
   dengan klaster terjenuh (agent/ZK/payment-link/arisan); Working product —
   bobot terbesar + tie-break — adalah kekuatan relatif kita.
3. **Faktor turun:** Innovation terplafon prior-art (§3); tidak ada koneksi
   dua-track mixtape yang disarankan penyelenggara; nol bukti pasar;
   diasumsikan ≥10 lawan selevel Policy Pay (proyek lama di-upgrade +
   repeat winner) yang secara struktural di atas kita di Innovation/Code.
4. **Hasil:** pengali bersih ±1,5× base rate → **15–30%, titik ±22%**
   apa-adanya. Skor proyeksi 71 menempatkan kita di kerumunan peringkat
   ±11–25: cukup dekat sehingga eksekusi dan twist menentukan, cukup jauh
   sehingga "rapi saja" tidak cukup.
5. Dengan syarat §6 penuh (skor menuju 80–86 Stellar): **35–50%**.
   Di atas 50% tidak jujur dijanjikan terhadap lapangan ini tanpa bukti
   pengguna nyata atau twist yang belum terpikirkan di dokumen ini.

## 6. Syarat menaikkan nilai (urut dampak per usaha)

Target hitungan: dari 71 Stellar / 68,8 user menuju ≥85 user butuh kira-kira
**Working 27, Innovation 20, Market 21, Code 18 = 86 Stellar**
(user: technical 36,0 + innovation 24,0 + market 25,2 = 85,2). Itu +15 poin
Stellar. Berikut cara mendapatkannya, dengan delta jujur:

1. **Working +2 (25→27) — hilangkan friksi juri.** Live link demo yang
   langsung jalan + mode demo terpandu (akun testnet terdanai, peran
   klien/freelancer/arbiter bisa dicoba tanpa setup Freighter manual yang
   panjang), satu command clone-run yang benar-benar diuji dari fresh clone
   di mesin/direktori bersih, tx hash + contract ID di README, video 60 dtk
   persis alur demo dokumen gebrakan. Syarat mutlak, bukan opsional:
   ini juga asuransi terhadap skenario §4.3.
2. **Innovation +5 s.d. +7 (13→18–20) — tambah satu twist nyata, pilih satu,
   jangan semua.** Kandidat terkuat menurut Judgement, urut:
   a. **Smart-account/passkey untuk pihak non-crypto** (track mixtape:
      delegated auth): klien awam menyetujui escrow tanpa seed phrase —
      menjawab friksi adopsi sekaligus mengikuti petunjuk dua-track resmi.
      Risiko: integrasi belum teruji di toolchain kita; uji kelayakan
      maksimal 1 hari, bunuh bila tidak jalan.
   b. **Link escrow yang bisa dibagikan via chat** (WhatsApp/Telegram):
      klien membuat link, freelancer membuka dan menerima syarat on-chain —
      menutup celah "freelancer belum menyetujui syarat" di interface dan
      mencocokkan perilaku pasar sasaran yang sebenarnya. Lebih murah dari
      (a), twist-nya di workflow, bukan kripto.
   c. **Kuitansi kerja portabel yang bisa diverifikasi pihak ketiga**
      (halaman publik per freelancer dari event, tanpa skor reputasi
      berlebihan) — sudah separuh ada di spec; jadikan fitur yang didemokan,
      bukan catatan kaki.
   Apa pun pilihannya: pitch wajib menyebut Trustless Work secara jujur dan
   menyatakan beda kita dalam satu kalimat. Kejujuran itu sendiri bernilai
   di rubrik ini ("honest work-in-progress" dihargai penyelenggara).
3. **Market +4 (17→21) — bukti, bukan cerita.** Minimal: 5–10 kutipan/
   wawancara singkat freelancer/klien nyata (dengan izin), 2–3 escrow pilot
   testnet yang dijalankan orang di luar tim, perbandingan biaya konkret vs
   fee platform besar, dan framing stablecoin (USDC) untuk nilai nyata —
   bukan XLM volatil. Tanpa ini Market terplafon ±19 berapa pun bagusnya
   pitch. (Tetap dalam batasan: tanpa belanja, tanpa outreach yang dilarang
   user — PM yang menentukan jalur bukti yang diizinkan.)
4. **Code +2 (16→18) — naikkan bar kepercayaan.** CI hijau publik, property
   test invariant konservasi, dokumen threat model singkat (termasuk peran
   arbiter dan batas demo window), lisensi jelas, bagian README "what was
   built during Full Orbit (14–29 Des)" + commit history rapi sejak sekarang.
5. **Tutup risiko administratif (0 poin, tapi bisa menggugurkan):**
   verifikasi rules resmi via browser live (geografi, KYC/W-8BEN, multi-entry,
   tab Ideas), siapkan identitas untuk KYC payout sejak awal, kunci submit
   internal 28 Des.

Jika hanya sebagian sanggup: prioritaskan 1 → 2b → 4 → 3. Kombinasi itu
mengantar ke ±78–81 Stellar (user ±76–79): masih di bawah 85, tetapi peluang
top-10 naik ke kisaran 30–45%. PM harus tahu beda "mengejar top-10" dan
"memenuhi standar 85 user" — yang kedua menuntut hampir semua syarat di atas
berhasil sekaligus.

## 7. Risiko terbesar (urut)

1. **Plafon Innovation karena prior-art mainnet** (§3). Risiko ini sudah
   terjadi, bukan hipotetis; hanya bisa dikelola dengan twist + kejujuran
   positioning, tidak bisa dihilangkan.
2. **Working product gagal dibuktikan di tangan juri** — clone-run berat,
   Freighter dua wallet, RPC, friendbot. Bobot 30 + tie-break + aturan
   "can't confirm = not done" membuat ini risiko nilai terbesar yang masih
   bisa dicegah.
3. **Market fit tanpa bukti** bertemu friksi adopsi nyata (wallet, trustline,
   mencari arbiter, volatilitas). Juri bisa menyukai demo dan tetap memberi
   Market 14.
4. **Lapangan efektif 50–90 dengan ≥10 lawan multi-track/repeat winner.**
   Kita bersaing untuk slot 6–10 ($400), bukan podium, kecuali twist §6.2
   mendarat. Ekspektasi hadiah harus dibaca dari situ.
5. **Rules belum terverifikasi + KYC payout.** Kecil kemungkinannya
   menggugurkan, fatal bila terjadi (geografi/KYC/tenggat 14 hari).
6. **Bug kontrak kustodi** (double-release, TTL, auth). Spec sudah
   memitigasinya dengan baik; belum ada satu baris kode pun yang
   membuktikannya. Test invariant adalah gerbang, bukan pelengkap.
7. **Arbiter sebagai titik kepercayaan** yang tidak dijelaskan: bila pitch
   menyembunyikannya, juri menemukannya; bila dijelaskan sebagai pilihan
   sadar kedua pihak, ia menjadi fitur kejujuran.

## 8. Keputusan yang diminta dari PM

1. Setujui lanjut build Arah A dengan ekspektasi tertulis: proyeksi 71
   Stellar / 68,8 user, peluang top-10 ±22% apa-adanya — atau perintahkan
   perubahan konsep sekarang selagi masih hari ke-1 (Judgement tidak
   merekomendasikan ganti konsep; B sudah diambil lawan, C lebih lemah).
2. Pilih satu twist §6.2 (rekomendasi Judgement: 2b link escrow via chat,
   lalu 2a hanya bila uji kelayakan 1 hari lulus) — satu variabel bersih,
   jangan kejar semuanya.
3. Tetapkan gerbang: tidak ada klaim "working" sebelum smoke testnet dua
   wallet + fresh-clone run lulus; tidak ada submit sebelum rules resmi
   terverifikasi dan skor internal hasil QC/QA/Judgement ulang ≥ target
   yang PM tetapkan dari dokumen ini.
4. Mulai repo + commit history hari ini juga.

*Judgement akan menilai ulang dengan angka yang sama metodenya setelah
kontrak + frontend pertama terbukti jalan di testnet. Skor proyeksi di
dokumen ini bukan janji; ia adalah harga jujur dari spec saat ini.*
