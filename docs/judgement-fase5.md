# Judgement Fase 5 — TitipTuntas (inovasi 4/4 terbukti, kemasan tertahan)

Divisi QC+QA+Judgement+Panel → PM. 15 Des 2026 malam WIB.
Sumber: `STATUS.md`, `docs/judgement-fase4.md` (67/100 Stellar,
user 64,0, technical 32,8, peluang ±23%; sesudah video+CI+commit
71, ±29%), `docs/inovasi-e2e.md`, `docs/paket-pilot.md`,
`docs/intel-update-15des-malam.md`, `docs/threat-model.md`,
`docs/readme-pitch-usulan.md`. Verifikasi independen sesi ini:
Horizon testnet read-only, frontend live, repo publik GitHub API.
Metode/skala sama fase 2–4: Stellar Working 30 / Innovation 25 /
Market 25 / Code 20; skala user technical = (Working+Code)×0,8
/40, Innovation & Market user = ×1,2 /30. Standar Naufal: total
≥85/100, technical ≥30/40.
Larangan dipatuhi: tidak menghubungi pihak luar, tidak belanja,
tidak mainnet, JejakPanen tidak disentuh, tidak commit/push.

## Vonis ringkas

**Substansi selesai, kemasan belum: keempat jalur inovasi
TERBUKTI testnet dan terverifikasi independen sesi ini, tetapi
juri hari ini masih melihat repo fase 3 yang disclosure-nya kini
salah (USDC/multisig "belum terbukti"). Skor hari ini 68/100
Stellar; sesudah kemasan mendarat 72; pilot 1 pasangan 74–75;
2–3 pasangan 75–77. Standar 85 tidak terjangkau di skenario
mana pun (jarak terbaik −8 s.d. −10); technical lulus di semua
skenario. Panel 4/4 hidup, 0 OK / 4 NO, rata-rata 57,8 — top
fix konsensus 4/4: mendaratkan kemasan, bukan fitur/pilot dulu.**

- **QC: GO klaim terbatas inovasi** (§1). **QA: PASS substansi,
  FAIL kemasan apa adanya** (§2) — gagal QA wajib revisi sebelum
  lapor bentuk submit; revisinya adalah kemasan itu sendiri,
  tertahan pemeriksaan risiko eksekusi baru, keputusan PM.
- **Peluang top-10:** hari ini apa adanya **18–30% (titik ±24%)**;
  sesudah kemasan **24–38% (±31%)**; +1 pasangan pilot
  **30–44% (±37%)**; 2–3 pasangan **34–50% (±42%)**.
- **Gerbang keputusan pilot:** kirim besok 16 Des ke 6–8 target
  komunitas/kreator (persetujuan per target PM/Naufal) memberi
  P(≥1 pasangan) 40–55%; nilai harapan peluang top-10 naik
  ±31% → ±34%. Tidak dikirim = Market berhenti di 14/25.

## 1. QC — verifikasi independen klaim inovasi (Horizon read-only)

Empat tx kunci dibaca ulang dari Horizon testnet publik sesi ini
(bukan dari dokumen inovasi):

| Klaim | Tx | Hasil Horizon | Cocok dokumen |
|---|---|---|---|
| claim_timeout escrow #3 | `f1cc66f0…e0993` | successful, ledger 6264473, source freelancer `GDO7F2KP…`, 1 sig | persis |
| resolve 60% escrow #4 | `f79b87be…94de` | successful, ledger 6264549, source arbiter `GA2G5MFZ…`, 1 sig | persis |
| USDC approve escrow #6 | `ccff97c4…639e` | successful, ledger 6264738, source klien `GC7KOWH5…`, 1 sig | persis |
| multisig resolve 70% escrow #5 | `d88b9f52…fd15` | successful, ledger 6264608, source arbiter multisig `GCD7U5KO…`, **2 signatures** | persis |

Pendukung: akun arbiter multisig di Horizon = threshold
low/med/high **2/2/2**, 3 signer weight 1 (master + signer2 +
signer3 persis dokumen); saldo akhir freelancer **2,0000000
USDC** + 10003,1461948 XLM dan klien **3,0000000 USDC** +
9993,3877953 XLM — persis angka dokumen inovasi. Jadi akuntansi
USDC 5 → escrow 2 → cair 2, sisa klien 3, konsisten on-chain.

**Batas klaim jujur (wajib persis ini di README/submission):**

- BOLEH: browser Freighter terbukti untuk approve (#2),
  claim_timeout sesudah jendela demo 60 detik berlabel (#3),
  dispute→resolve 60/40 (#4), USDC penuh 2 USDC cair (#6,
  trustline + perolehan via path payment DEX/LP testnet, bukan
  faucet Circle); arbiter multisig 2-of-3 terbukti **via SDK**
  (#5, 2 signer non-master, 70/30).
- JANGAN: multisig lewat popup Freighter/browser; USDC dari
  faucet Circle; claim_timeout jendela produksi 72 jam (yang
  terbukti mode demo 60 detik — mekanismenya sama, label demo
  wajib); fallback 14 hari live (unit test saja);
  cancel/refund_expired/extend TTL/multi-milestone di browser;
  mainnet; pengguna nyata.
- Catatan QC: penolakan 1-signer `txBadAuth` **tidak bisa**
  diverifikasi ulang dari Horizon (tx gagal tidak tercatat di
  sana); klaim itu bertumpu pada catatan sesi inovasi. Yang
  terverifikasi publik: konfigurasi 2/2/2 + resolve sukses
  dengan tepat 2 tanda tangan dari akun multisig. Tulis begitu.
- **Temuan QC baru — teks kemasan ikut basi:** `threat-model.md`
  dan `readme-pitch-usulan.md` masih menyatakan USDC belum
  terbukti, multisig belum terbukti, browser hanya jalur
  approve. Kalau di-commit apa adanya, kemasan mendarat dengan
  kontradiksi terhadap `inovasi-e2e.md`. Keduanya wajib
  diperbarui ke batas klaim di atas **sebelum** commit. Hal sama
  di `paket-pilot.md` §2 ("claim/dispute belum terbukti di
  browser", "USDC jangan dipakai pilot") — pilot tetap XLM
  saja itu sah, tapi kalimatnya wajib diperbarui sebelum kirim;
  claim_timeout yang kini browser-terbukti justru memperkuat
  ajakan pilot jalur anti-ghosting.

## 2. QA — frontend live + repo publik apa adanya

- Frontend https://xkreyss-arch.github.io/titiptuntas/ :
  **HTTP 200**, judul "TitipTuntas — Escrow Milestone Freelancer
  (Stellar TESTNET)", demo juri tanpa wallet hidup — tetapi
  tombol demo hanya escrow **0/1** (CLI smoke fase 2), dan
  disclosure basi masih tayang: opsi USDC "BELUM smoke
  end-to-end" (`index.html`) + peringatan sama di `app.js`.
  Escrow #2–#6 yang terbukti tidak bisa diklik juri dari UI.
- Repo publik github.com/xkreyss-arch/titiptuntas: publik,
  HEAD `8e2bca7` "Phase 3 judgement…" (push 15 Des 13:21 UTC).
  Tidak ada `.github/workflows` (CI belum), tidak ada
  `docs/demo.mp4` (video belum), dan 15+ dokumen fase 4–5
  (inovasi, threat model, pitch, paket pilot, judgement)
  masih untracked lokal. README publik masih kalimat pembuka
  generik + "USDC not yet smoked… no multisig claim".
- **QA verdict: PASS substansi** (kontrak, tx, frontend baca
  hidup), **FAIL kemasan sebagai yang dilihat juri** — bentuk
  hari ini tidak layak submit; yang kurang bukan bukti,
  melainkan penerbitan bukti. Rules resmi DoraHacks juga masih
  belum terverifikasi browser-live (intel: HTTP 405) — risiko
  administratif tetap terbuka, wajib ditutup jauh sebelum 28 Des.

## 3. Judgement — skor empat skenario

| Kriteria | Fase 4 hari ini | **Hari ini (juri lihat)** | **Sesudah kemasan** | **+1 pasangan pilot** | **+2–3 pasangan** |
|---|---|---|---|---|---|
| Working /30 | 24 | **25** | **26** | 26 | 26 |
| Innovation /25 | 13 | **13** | **14** | 14 | 14 |
| Market /25 | 13 | **13** | **14** | **16–17** | **17–19** |
| Code /20 | 17 | **17** | **18** | 18 | 18 |
| **Total Stellar** | 67 | **68** (64–72) | **72** (69–75) | **74–75** | **75–77** |
| User total /100 | 64,0 | **64,8** | **68,8** | **71,2–72,4** | **72,4–74,8** |
| User technical /40 | 32,8 | **33,6 LULUS** | **35,2 LULUS** | 35,2 | 35,2 |
| Jarak ke 85 | −21,0 | **−20,2** | **−16,2** | **−12,6 s.d. −13,8** | **−10,2 s.d. −12,6** |
| Peluang top-10 | 17–29% (±23) | **18–30% (±24)** | **24–38% (±31)** | **30–44% (±37)** | **34–50% (±42)** |

Penalaran delta:

- **Hari ini 68 (+1 dari fase 4):** Working 24→25 — empat jalur
  browser + multisig SDK adalah substansi nyata dan tx-nya
  publik di explorer, tetapi kena potong karena repo/frontend
  tidak menunjukkannya dan disclosure-nya menyangkalnya
  ("can't confirm = not done" tetap berlaku; tanpa potongan
  itu Working 26). Innovation/Market/Code tidak bergerak:
  pitch/threat/CI belum terbit, bukti pasar tetap nol, pilot
  belum dikirim = 0 kredit.
- **Sesudah kemasan 72:** kemasan = video 2–3 menit + CI hijau
  + commit pitch anti-ghosting + threat model **yang sudah
  diperbarui** (§1) + disclosure USDC/multisig diperbaiki +
  tombol demo escrow #2–#6. Working 26 (semua jalur utama
  browser-terbukti dan bisa dikonfirmasi juri via video;
  tidak 27 karena fallback/cancel/refund/TTL/multi-milestone
  belum browser dan multisig SDK saja), Innovation 14,
  Market 14, Code 18. Ini +1 di atas proyeksi fase 4 (71)
  persis karena item fase 4 §5.5 (jalur browser kedua) kini
  selesai plus USDC.
- **Pilot:** dampak Market persis estimasi paket pilot
  (+2..+3 satu pasangan terdokumentasi; +3..+5 dua-tiga
  pasangan, apalagi satu claim_timeout oleh orang luar).
  Rekonsiliasi angka: paket pilot menyebut skenario terbaik
  74–76 dari basis fase 4 = 71; basis kini 72 sesudah inovasi,
  jadi terbaik **75–77** — tetap bukan 85. Reply/minat tanpa
  escrow selesai hanya +0..+1 Market, jangan diklaim pengguna.
- **Jarak persis ke standar 85:** bahkan skenario terbaik
  (77 Stellar / 74,8 user) kurang **−8 Stellar / −10,2 user**.
  Dekomposisi: dari kemasan 72 butuh +13; plafon realistis
  Market 19 (+5, butuh traksi nyata), Innovation ±16 (+2,
  plafon prior-art Trustless Work + kategori payment link
  jenuh), Working 27 (+1), Code 19 (+1) = 81. Mencapai 85
  butuh Market ±22 + Innovation ±18 — traksi dan kebaruan
  kategori yang tidak ada dan tidak bisa dibuat dalam 13 hari.
  **Technical lulus nyaman di semua skenario (33,6–35,2 ≥ 30);
  yang gagal adalah total, digerakkan Market + Innovation.**
  Ini entri penantang slot 6–10, bukan kandidat podium, dan
  bukan entri standar 85 — vonis sama sejak fase 1, kini dengan
  bukti substansi terkuatnya.

Peluang top-10 (base rate sama: 10 slot / 50–90 lawan efektif):
naik karena risiko "jalur inti tidak terbukti" tertutup total
dan tujuh escrow Completed bisa diklik; menahan karena kemasan
belum mendarat, KirimLink demo-nya lebih mudah diverifikasi
10 detik, panel 0/4 NO untuk bentuk hari ini, dan rules belum
browser-live. Di atas 50% tidak jujur bahkan dengan 2–3
pasangan pilot testnet.

## 4. Panel eksternal fase 5 (4 model hidup)

Prompt netral sama ke empat model via helper custom-connectors
(tanpa data pribadi/secret/kontak; bukan Bansos/Yeta): kritik
produk utuh, **skor seperti juri melihat hari ini** (inovasi
4/4 terbukti tetapi repo/frontend basi, video/CI/commit belum,
nol bukti pasar, pilot siap belum dikirim, prior-art + rival
payment link), vonis OK/NO submit apa adanya sebagai penantang
top-10. Framing ini sengaja lebih keras dari fase 4 (yang
memberi fakta terbukti tanpa menekankan kebasian repo), jadi
delta rata-rata fase 4→5 **tidak** boleh dibaca bersih.
Kilo percobaan pertama kosong (reasoning menghabiskan token),
sukses retry max-tokens 8000 — pola sama fase 4.

| Model (jalur) | Hidup | Working | Innov. | Market | Code | Total | Vonis |
|---|---|---|---|---|---|---|---|
| GPT-oss-120b (Groq) | ya | 18 | 22 | 12 | 14 | **66** | **NO** |
| Qwen3.8 Max free (xKiro) | ya | 14 | 18 | 6 | 12 | **50** | **NO** |
| DeepSeek V4.1 Flash free (Numes) | ya | 19 | 16 | 5 | 14 | **54** | **NO** |
| Nemotron 3.5 Super VL free (Kilo) | ya (retry) | 18 | 17 | 10 | 16 | **61** | **NO** |
| **Rata-rata panel** | **4/4** | **17,3** | **18,3** | **8,3** | **14,0** | **57,8** | **0 OK / 4 NO** |

Konsensus panel (4/4) top fix identik: **mendaratkan kemasan**
— commit README/frontend diperbarui (tombol demo escrow #2–#6,
link tx hash) + video pendek; Kilo menambah CI. Tidak satu pun
menunjuk fitur baru atau pilot sebagai fix pertama. Panel
menilai dari teks dan menghukum belum-terbit sebagai belum ada
(Working panel 17,3 vs Judgement 25; Market 8,3 vs 13) — skor
mereka lantai skeptis, tetapi arahnya persis QC/QA/Judgement:
**bukti sudah ada, penerbitannya yang belum.**

## 5. Rundown harian 16–28 Des (submit 28 Des)

Spare revisi eksplisit: **18 Des, 23–24 Des, 27 Des**.
Deadline resmi (agregator, wajib verifikasi browser-live):
29 Des 20.00 UTC = 30 Des 03.00 WIB; target submit internal
28 Des memberi margin ±1 hari.

| Tanggal | Kerja | Gerbang/keluaran |
|---|---|---|
| **16 Des** | **Keputusan gerbang pilot** (PM/Naufal, per target) + keputusan kemasan tertahan. Perbarui teks basi: disclosure frontend/README, threat model, pitch, paket pilot §2 ke batas klaim §1; tambah tombol demo escrow #2–#6 | Pilot disetujui/tidak per target; teks kemasan siap commit |
| 17 Des | Kemasan mendarat: commit pitch+threat+inovasi, video 2–3 menit, CI hijau+badge. **Kirim pilot gelombang 1** (6–8 target komunitas/kreator #1–8) bila disetujui | Repo juri = substansi; P(≥1 pasangan) 40–55% mulai berjalan |
| **18 Des** | **SPARE REVISI 1:** QC+QA ulang kemasan terbit (fresh clone, Pages, link tx, video 200); perbaiki temuan | QC GO/QA PASS kemasan atau revisi di hari spare ini |
| 19–20 Des | Dampingi pilot (panduan 5 menit), verifikasi rules resmi browser-live, sweep intel lawan | Rules terkonfirmasi tertulis; pilot berjalan/tercatat |
| 21 Des | Satu follow-up pilot maksimum (≥3 hari sesudah kirim 17 Des), lalu berhenti mengejar | Aturan paket pilot §5 dipatuhi |
| 22 Des | Sweep intel ±22 Des (KirimLink/Arisan in-window, StrataFlow, entri escrow baru); draf submission | Tidak ada kejutan kategori |
| **23–24 Des** | **SPARE REVISI 2:** revisi dari umpan balik pilot/QC; dokumentasikan pasangan pilot (izin kutip) bila ada | Slot bukti pilot terisi hanya bila nyata |
| 25–26 Des | Bekukan kandidat submit; Judgement nilai ulang bentuk final; panel ulang bila kemasan+pilot berubah material | Skor final tertulis sebelum submit |
| **27 Des** | **SPARE REVISI 3 + pilot berhenti malam ini.** Isi slot bukti pilot atau tidak tayang sama sekali; cek akhir link/video/CI/rules | Bentuk submit final, tanpa klaim belum terbukti |
| **28 Des** | **SUBMIT** (margin ±27 jam ke deadline agregator) | Submission ID + bukti tersimpan |

**Gerbang keputusan pilot (eksplisit):**

- Kirim hanya dengan persetujuan per target (nama + kanal +
  varian pesan); daftar 15 target bukan izin. Maksimum 1 pesan
  + 1 follow-up; berhenti 27 Des malam.
- Dikirim 16–17 Des ke 6–8 target komunitas/kreator:
  P(≥1 pasangan) **40–55%**, P(≥2) 18–30%, dampak Market
  +2..+5, peluang top-10 harapan ±31% → ±34%.
- Ditunda lewat 20 Des: jendela menyempit (libur akhir tahun),
  P(≥1) turun material (estimasi Judgement ±25–40%); lewat
  23 Des pilot tidak lagi realistis untuk submission ini —
  putuskan tidak kirim dan kunci Market 14.
- Hanya ke platform (#11–15): P(≥1) <10%, jangan jadikan
  strategi bukti pasar.
- 0 pasangan pada 27 Des: slot pilot tidak tayang, tidak ada
  klaim "pilot berjalan"; submit bentuk kemasan 72/100.

## 6. Vonis langkah berikutnya

**GO dua keputusan PM besok 16 Des: (1) lepaskan kemasan**
(perbarui teks basi dulu, lalu commit+video+CI — 68 → 72,
peluang ±24% → ±31%) **dan (2) putuskan gerbang pilot per
target** (satu-satunya pengangkat Market tersisa). Jangan
submit bentuk hari ini (panel 0/4 NO benar untuk bentuk ini;
QA FAIL kemasan). Jangan tambah fitur — substansi 4/4 sudah
melebihi yang bisa diterbitkan kemasan saat ini. Ekspektasi
tertulis: **hari ini 68/100 Stellar, user 64,8 (technical
lulus 33,6/40, total −20,2 dari 85), peluang top-10 ±24% apa
adanya, ±31% sesudah kemasan, ±37% dengan 1 pasangan pilot,
±42% dengan 2–3 pasangan; standar 85 tidak terjangkau.**
Judgement menilai ulang sesudah kemasan mendarat, metode dan
skala sama.

*Dokumen ini tidak di-commit oleh divisi ini; PM yang
meng-commit bersama kemasan.*
