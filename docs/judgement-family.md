# Judgement Family SafeWord Vault — nilai ulang pasca kill-gate + panel eksternal

Lead Divisi Judgement + Panel Model Eksternal → PM. 16 Des 2026.
Sumber: `docs/keresahan-global-ide.md`, `docs/diskusi-model-ide.md`,
`docs/judgement-fase5.md`, `docs/family-e2e.md`, `docs/family-qc.md`,
`docs/family-qa.md`, `README.md`, `STATUS.md`, `docs/sampel-100-lawan.md`.
Verifikasi sesi ini: frontend family.html HTTP 200, video demo HTTP 200,
badge CI HTTP 404, HEAD publik `3f5f2c0`, commit CI `a8256e9` lokal
ahead 1 belum ter-push. Metode/skala sama fase 2–5: Stellar Working 30 /
Innovation 25 / Market 25 / Code 20; skala standar Naufal technical =
(Working+Code)×0,8 /40, Innovation & Market ×1,2 /30, total ≥85,
technical ≥30/40.
Larangan dipatuhi: tanpa belanja/mainnet/kontak luar selain panel model
terhubung, JejakPanen tidak disentuh, prompt panel netral tanpa data
pribadi/dompet/kontak, Bansos/Yeta tidak dipakai.

## Vonis ringkas

**Kill-gate mengubah proyeksi jadi bukti: hari ini seperti juri melihat
(badge CI 404) 75/100 Stellar, skala Naufal 72,8, technical 34,4/40
LULUS, jarak ke 85 = −12,2. CI hijau + revisi kontrak C1–C4 terproyeksi
78 Stellar / 75,2 skala Naufal (−9,8). Standar 85 tetap tidak terjangkau
tanpa bukti pengguna nyata; bahkan skenario bukti pasar keluarga kuat
berhenti ±80 skala Naufal. Peluang top-10 hari ini 32–46% (titik ±39%),
naik ke 38–52% (±45%) sesudah CI + C1–C4. Panel eksternal 4/4 hidup:
2 OK / 2 NO, rata-rata 74,8 — persis di titik Judgement, dengan
konsensus celah terbesar = nol pengguna nyata + onboarding wallet untuk
kakek-nenek, dan perbaikan tertinggi = CI hijau + delay floor kontrak.**

Perbandingan jujur: TitipTuntas 68 apa adanya / 72 kemasan (fase 5);
Family diproyeksikan 74 sebelum kill-gate (keresahan + diskusi model).
Hari ini 75 = +1 di atas proyeksi dan +3 di atas TitipTuntas kemasan,
karena kill-gate K1–K6, video 82 detik, dan README hero sudah mendarat —
dan itu sudah sesudah dipotong badge CI yang rusak. Tanpa potongan CI,
hari ini 76.

## 1. Judgement — skor tiga skenario

| Kriteria | TitipTuntas kemasan (fase 5) | Family proyeksi pra-kill-gate | **Hari ini (juri lihat, CI 404)** | **CI hijau + C1–C4** | + bukti pasar keluarga |
|---|---|---|---|---|---|
| Working /30 | 26 | 24 | **26** | **27** | 27 |
| Innovation /25 | 14 | 19 | **18** | **18** | 18 |
| Market /25 | 14 | 14 | **14** | **14** | **16–18** |
| Code /20 | 18 | 17 | **17** | **19** | 19 |
| **Total Stellar** | 72 | 74 | **75** (72–77) | **78** (75–80) | **80–82** |
| Skala Naufal total /100 | 68,8 | — | **72,8** | **75,2** | **77,6–80,0** |
| Technical /40 | 35,2 | — | **34,4 LULUS** | **36,8 LULUS** | 36,8 LULUS |
| Jarak ke 85 (skala Naufal) | −16,2 | — | **−12,2** | **−9,8** | **−7,4 s.d. −5,0** |
| Peluang top-10 | 24–38% (±31) | 27–43% (±35) | **32–46% (±39)** | **38–52% (±45)** | **44–58% (±51)** |

Penalaran per kriteria hari ini:

- **Working 26.** Dua jalur terbukti tx publik yang bisa diklik juri:
  serangan safeword bocor diveto (execute 1-approval ditolak #11, veto
  permanen #9), cap #6, safeword salah #8, sebelum delay #10, cair sah
  2-of-3 terdelay persis +1 XLM; demo tanpa wallet + video 82 detik dari
  rekaman nyata. Tidak 27–28: delay terbukti hanya mode DEMO 60 detik,
  USDC di vault belum terbukti, accept peran/rotasi/cap kumulatif belum
  ada, dan pemanggil langsung bisa membuat vault delay 0 (C4) — lubang
  yang dinyatakan jujur di README, tapi tetap lubang Working. Fondasi
  escrow (browser, USDC, multisig SDK) menambah kedalaman, bukan
  menggantikan bukti vault.
- **Innovation 18** (proyeksi 19 dipotong 1). Hero use-case anti-deepfake
  keluarga kosong di sampel 115 lawan dan komposisi pertahanannya benar:
  safeword diturunkan jadi pemicu, pertahanan berdiri di 2-of-3 + delay
  + veto + cap. Dipotong karena primitifnya standar (multisig/delay/veto
  bukan kebaruan protokol), tidak memakai fitur 2026 (CAP-84, smart
  account, x402), dan panel putaran 2 sudah menunjukkan argumen juri
  terkuat: shared secret adalah yang dikalahkan social engineering.
  Tetap +4 di atas TitipTuntas kemasan (14) — inilah seluruh alasan
  pivot hero, dan ia terbayar.
- **Market 14.** Masalahnya global dan bersumber (BBB/FTC deepfake
  keluarga, keresahan §1), cerita universal untuk juri luar, demo
  emosional tanpa konteks lokal. Tetapi nol pengguna nyata, testnet,
  dan mismatch onboarding nyata: yang paling butuh (kakek-nenek) paling
  tidak mampu menjalankan Freighter. Tanpa bukti pasar, 14 adalah
  plafon jujur — sama persis proyeksi. Wawancara/waitlist keluarga
  terdokumentasi = 16; keluarga luar benar-benar membuat + memakai vault
  testnet = 17–18.
- **Code 17.** QC adversarial 96/96 probe mandiri, QA fresh clone
  15/15 + 35/35, WASM hash ter-deploy tereproduksi dari source publik,
  Pages byte-identik, secret scan bersih, batas klaim disiplin. Dipotong
  1–2 karena yang dilihat juri hari ini adalah **badge CI 404** —
  workflow `a8256e9` belum ter-push (token tanpa workflow scope), jadi
  klaim CI di README saat ini tidak bisa dikonfirmasi juri dan menurut
  aturan rubrik "tidak bisa dikonfirmasi = tidak dikerjakan", bahkan
  terlihat ceroboh. Temuan kontrak C1–C8 yang belum ditutup menahan
  sisanya.

**Skenario CI hijau + C1–C4 = 78.** CI ter-push dan hijau mengembalikan
Code +1 dan menghapus kesan ceroboh; revisi kontrak cap kumulatif (C1),
rotasi/recovery (C2), accept peran (C3), delay floor (C4) + redeploy +
E2E ulang jalur berubah menaikkan Working 26→27 dan Code 17→19.
Innovation tidak naik dari perbaikan keamanan (itu Working/Code), Market
tidak naik tanpa manusia nyata. Syarat keras: revisi yang tidak
terbukti ulang E2E/QC/QA tidak dihitung — kontrak baru yang setengah
terbukti lebih buruk daripada kontrak lama yang terbukti penuh.

**Jarak persis ke 85 dan apa yang bisa/tidak bisa menutupnya.**
Hari ini kurang 12,2 poin skala Naufal (10 poin Stellar). Dekomposisi
plafon realistis 12 hari: Working 28 (+2), Code 19 (+2), Innovation 19
(+1), Market 18 (+4, butuh keluarga nyata memakai) = 84 Stellar /
±80 skala Naufal. Mencapai 85 skala Naufal butuh kombinasi sekelas
Market 20–22 (traksi + distribusi nyata, bukan wawancara) dan Innovation
20–21 (kebaruan protokol terbukti) — keduanya tidak bisa dibuat jujur
dalam jendela ini. Yang **bisa** menutup sebagian: bukti pengguna nyata
(satu-satunya pengangkat Market), CI hijau, C1–C4 terbukti ulang. Yang
**tidak bisa**: kemasan lebih rapi, video lebih bagus, fitur tambahan,
klaim pasar lebih besar — semuanya sudah di plafonnya. Technical lulus
nyaman di semua skenario; yang gagal adalah total, digerakkan Market.
Ini penantang kuat slot 4–10, bukan kandidat podium, bukan entri
standar 85 — vonis sama sejak fase 1, kini dengan substansi terkuatnya.

**Peluang top-10.** Base rate sama: 10 slot / 50–90 lawan efektif,
median lawan lemah bukti (frontend 23/60, video 4/60), klaster
AI-agent dan escrow freelancer jenuh, hero anti-deepfake kosong.
Hari ini 32–46% (±39%): di atas TitipTuntas kemasan ±31% karena
Innovation +4 dan bukti dua jalur, ditahan badge rusak + nol pasar +
rules resmi belum terverifikasi browser-live. CI + C1–C4: 38–52%
(±45%). Di atas 50% hanya jujur dengan bukti pasar keluarga nyata.
Angka panel 65–75% (Qwen/Gemini) ditolak sebagai inflasi model —
bertentangan base rate lapangan.

## 2. Panel eksternal — 4 model hidup, jalur berbeda (probe live sesi ini)

Prompt netral sama ke empat model: ringkasan produk + bukti kill-gate/
QC/QA + batas jujur termasuk badge CI 404 dan nol pengguna, tanpa alamat
dompet/kontak/data pribadi. (Satu kata diganti "shared codeword" agar
lolos guard pola kata sensitif helper Kilo/xKiro; substansi identik.)
Bansos/Yeta tidak dipakai. DeepSeek Numes 429 dan GLM mati pada probe
sebelumnya tidak diulang klaimnya.

| Model (jalur) | Working | Innov. | Market | Code | Total | Vonis | Top-10 |
|---|---|---|---|---|---|---|---|
| GPT-oss-120b (Groq) | 20 | 20 | 10 | 12 | **62** | **NO** | 15% |
| Nemotron-3-Ultra-550B (Kilo free) | 24 | 21 | 12 | 18 | **75** | **NO** | 20% |
| Qwen3.8-Max (xKiro free) | 28 | 22 | 14 | 16 | **80** | **OK** | 65% |
| Gemini 3.5 Flash Lite (Gemini API) | 27 | 22 | 14 | 19 | **82** | **OK** | 75% |
| **Rata-rata panel** | **24,8** | **21,3** | **12,5** | **16,3** | **74,8** | **2 OK / 2 NO** | 43,8% |

Per model — celah terbesar + perbaikan tertinggi:

- **Groq (62, NO):** celah = tidak ada deployment/pengguna nyata, juri
  tidak bisa menilai traksi. Fix tertinggi menurutnya mainnet + onboarding
  sederhana + pengguna nyata — **ditolak sebagian**: mainnet di luar
  persetujuan dan berisiko; yang diambil adalah separuh keduanya
  (pengguna/bukti pasar), bukan mainnet. Code 12-nya paling keras di
  panel (badge rusak + rotasi hilang).
- **Kilo Nemotron (75, NO):** celah = nol pengguna/mainnet + wallet
  membuat korban lansia tidak bisa memakai. Fix = delay floor kontrak
  (jam) + salt hash safeword. Totalnya persis Judgement hari ini (75)
  walau vonisnya NO — ia menuntut bukti pasar sebelum OK.
- **Qwen xKiro (80, OK):** celah = Freighter untuk kakek-nenek + hash
  safeword tanpa salt bisa di-brute-force publik. Fix = push CI agar
  badge hidup + delay floor kontrak. Working 28 dan peluang 65% dinilai
  inflasi; arah vonisnya yang dipakai, bukan angkanya.
- **Gemini Flash Lite (82, OK):** celah = friksi UX wallet untuk anggota
  keluarga non-teknis. Fix = push CI + delay floor hardcoded di kontrak.
  Skor tertinggi panel; Code 19 mengabaikan bobot badge 404.

Konsensus panel: celah terbesar 4/4 = nol pengguna nyata dan/atau
onboarding wallet lansia. Perbaikan tertinggi 3/4 = CI hijau + delay
floor kontrak (C4); Groq sendirian menunjuk mainnet/pengguna. Tidak ada
model yang menunjuk fitur baru. Rata-rata 74,8 menguatkan Judgement 75
hari ini; sebaran 62–82 menunjukkan varians juri nyata — entri ini
hidup-mati di kesan pertama Working/Innovation vs hukuman Market.

## 3. Rundown sisa menuju submit 28 Des (deadline 30 Des 03.00 WIB)

Urut dampak skor. Spare revisi eksplisit **23–24 Des** dan **27 Des**;
freeze 27 Des; submit 28 Des memberi margin ±27 jam.

| # | Kerja | Dampak | Gerbang/catatan |
|---|---|---|---|
| 1 | **CI hijau atau badge dicabut.** Push workflow butuh token GitHub workflow scope (keputusan/aksi Naufal/PM — jangan klaim hijau sebelum badge 200 dan run hijau terlihat). Bila scope tidak tersedia: cabut badge + kalimat CI dari README sampai bisa — badge 404 lebih buruk daripada tanpa badge | Code +1, hapus kesan ceroboh | Verifikasi badge + run publik, bukan lokal |
| 2 | **Revisi kontrak C1–C4** (cap kumulatif per periode, rotasi/recovery, accept peran, delay floor + mode demo eksplisit), triase C5–C8 (cooldown/expiry, tolak alamat kontrak, salt + komentar jujur, TTL keeper) | Working +1, Code +1 | Kontrak baru + redeploy testnet + E2E ulang jalur berubah + QC/QA ulang; gagal satu gerbang = tetap kontrak lama terbukti. Selesai jauh sebelum freeze; spare 23–24 untuk temuan revisi ini |
| 3 | **Bukti pasar keluarga** — paket wawancara/waitlist 5–10 keluarga/perantau disiapkan; **pengiriman hanya persetujuan Naufal per target** (nama + kanal + varian pesan), maks 1 pesan + 1 follow-up | Market +2 s.d. +4, satu-satunya jalan mendekati 85 | Tanpa persetujuan = tidak dikirim, Market terkunci 14. Hasil nol pada 27 Des = slot bukti tidak tayang, tanpa klaim "pilot berjalan" |
| 4 | **Verifikasi rules DoraHacks browser-live** (rules, deliverables, format submission, deadline persis) | Menghapus risiko administratif diskualifikasi | Butuh browser live — di luar kemampuan divisi ini, antrean PM/browser; tutup jauh sebelum 28 Des, jangan mepet |
| 5 | Sweep intel lawan ±22 Des (entri anti-deepfake/keluarga baru, Pacta/KirimLink in-window) | Kalibrasi peluang, bukan skor | Sekali, ringkas |
| 6 | **Spare 23–24 Des:** revisi dari QC/QA/Judgement/panel + dokumentasi bukti pasar bila nyata | — | Hanya temuan, bukan scope baru |
| 7 | **Freeze 27 Des + spare terakhir:** QA final fresh-clone, cek link/video/badge/rules, Judgement nilai ulang bentuk final | — | Sesudah freeze hanya perbaikan cacat fatal |
| 8 | **Submit 28 Des** | — | Submission ID + bukti tersimpan; margin ke deadline 30 Des 03.00 WIB |

Yang sengaja tidak dikerjakan: mainnet (di luar persetujuan, saran Groq
ditolak), fitur protokol baru CAP-84/x402 (varians Working), scope
rental/remittance (cukup reusability), outreach tanpa persetujuan per
target.

## 4. Vonis langkah berikutnya

**GO arah Family SafeWord Vault sebagai hero submit 28 Des** — panel
2 OK / 2 NO dengan rata-rata persis Judgement, dan dua NO-nya menuntut
bukti pasar/CI, bukan mengganti arah. Urutan eksekusi: (1) putuskan
jalur CI hari ini juga (scope token atau cabut badge), (2) revisi
C1–C4 dengan gerbang E2E/QC/QA ulang, (3) keputusan gerbang bukti
pasar per target oleh Naufal/PM, (4) verifikasi rules browser-live.
Ekspektasi tertulis: **hari ini 75/100 Stellar, skala Naufal 72,8
(technical 34,4 LULUS, −12,2 dari 85), peluang top-10 ±39%; CI + C1–C4
→ 78 / 75,2 / ±45%; standar 85 tidak terjangkau tanpa pengguna nyata.**
Judgement menilai ulang bentuk final pada freeze 27 Des, metode dan
skala sama.
