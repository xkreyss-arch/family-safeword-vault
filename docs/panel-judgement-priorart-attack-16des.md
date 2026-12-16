# Panel + Judgement — prior-art + video serangan (16 Des 2026 malam)

Keadaan baru yang dinilai lawan sore ini (Judgement 78/100 Stellar,
technical 36,8/40, panel 3 OK/1 NO rata-rata 72,0): tabel prior-art
bersumber di halaman pertama README + paket (Lifeboat/Family
Haven/Perch+Nido/Volta, tanpa klaim pertama/unik), tabel tx kunci di
halaman pertama, video serangan 80,6 dtk rekaman layar nyata Freighter
(bukan montase; jeda dipotong dinyatakan, kartu panggilan SIMULATED,
label testnet/DEMO-delay persisten, #9 dinyatakan simulation-verified)
tertaut di README + paket, klaim basi sore sudah ditutup. Nol pengguna
dan nol outreach tidak berubah. Prompt panel netral identik, tanpa data
pribadi/dompet/kontak; perintah eksplisit tidak menginflasi Market.

## Panel eksternal — 4 model hidup

| Model (jalur) | Working | Innov. | Market | Code | Total | Vonis | Top-10 |
|---|---|---|---|---|---|---|---|
| GPT-oss-120b (Groq) | 24 | 20 | 5 | 13 | **62** | **NO** | 12% |
| Nemotron-3-Ultra-550B (Kilo free) | 27 | 19 | 9 | 18 | **73** | **OK** | 18% |
| Qwen3.8-Max (xKiro free) | 28 | 21 | 4 | 17 | **70** | **OK** | 35% |
| Gemini 3.5 Flash Lite (Gemini API) | 30 | 24 | 12 | 20 | **86** | **OK** | 75% |
| **Rata-rata malam ini** | **27,3** | **21,0** | **7,5** | **17,0** | **72,8** | **3 OK / 1 NO** | 35% (median 26,5%) |
| Panel sore (pembanding) | 29,0 | 18,8 | 6,0 | 18,3 | 72,0 | 3 OK / 1 NO | 43,8% |

Catatan kejujuran panel: balasan Groq pertama terpotong saat penangkapan
output (skor tidak terbaca), jadi Groq diulang sekali dengan prompt
persis sama dan hasil ulangan yang dipakai di tabel. Tidak ada jalur
yang mati malam ini; keempat rute hidup.

- **NO berpindah model.** Sore NO-nya Kilo (69); malam ini Kilo naik ke
  73 OK ("technically complete and honest… novel deepfake-call threat
  model"), sementara Groq jatuh ke 62 NO. Penurunan Groq digerakkan Code
  13 — alasannya "unsafe safeword storage", yang sebagian salah baca:
  kontrak menyimpan hash bersalt; yang publik adalah plaintext di tx
  request, sudah dinyatakan sebagai batas jujur dan diasumsikan bocor.
  Sisa NO Groq tetap pasar: "without users or mainnet readiness the
  project cannot compete for top-10". Judgement tidak melunakkan NO ini.
- **Gemini 86 adalah outlier longgar** (Innovation 24 dan Code 20 sesudah
  prompt menyebut prior-art audited/mainnet; Market 12 untuk nol
  pengguna) — tidak dipakai apa adanya, sama seperti sore.
- Konsensus 4/4 tidak berubah: celah terbesar nol pengguna/nol outreach;
  fix tertinggi keluarga nyata/pilot. Tidak ada model yang menunjuk
  prior-art table atau video serangan sebagai masalah — keduanya dibaca
  sebagai kejujuran/transparansi (Qwen: "honest prior-art framing, and
  attack-demo transparency are excellent").

## Judgement — nilai ulang malam

| Kriteria | Sore | **Malam ini** |
|---|---|---|
| Working /30 | 28 | **29** |
| Innovation /25 | 18 | **18** |
| Market /25 | 14 | **14** |
| Code /20 | 18 | **18** |
| **Total Stellar** | 78 | **79** (77–80) |
| Skala Naufal /100 | 75,2 | **76,0** |
| Technical /40 | 36,8 LULUS | **37,6 LULUS** (ambang 30) |
| Jarak ke 85 | −9,8 | **−9,0** |
| Peluang top-10 | 40–52% (±46) | **42–54% (±48)** |

- **Working 29 (+1).** Satu dari empat penahan sore gugur: video bukan
  lagi montase — rekaman layar nyata menunjukkan popup Freighter, veto,
  status Vetoed, delay berjalan, dan cair sah dalam satu alur yang bisa
  ditonton juri tanpa wallet; tabel tx halaman pertama memendekkan jalur
  verifikasi. Ditahan dari 30 oleh USDC belum terbukti di vault, expire
  rotasi live belum terbukti, dan delay produksi terbukti via CLI bukan
  popup Freighter.
- **Innovation 18 (tetap).** Tabel prior-art adalah kejujuran yang
  mengurangi risiko "juri menemukan Lifeboat sendiri", tetapi Lifeboat
  di event yang sama juga mengonfirmasi wilayah ini diperebutkan;
  keduanya saling meniadakan. Panel Innovation 21,0 dinilai longgar
  (Gemini 24 menarik rata-rata).
- **Market 14, Code 18 (tetap).** Nol manusia berubah menjadi nol
  manusia; tidak ada kode baru yang dinilai, CI publik masih tertahan
  scope token.
- **Standar 85 tetap tidak tercapai** (−9,0 skala Naufal) dan technical
  lulus nyaman 37,6/40. Seluruh jarak tetap digerakkan Market; tanpa
  pengguna/wawancara nyata tidak ada kombinasi jujur yang menutupnya
  dalam jendela ini. Ini penantang kuat slot 4–10, bukan kandidat
  podium.
- **Peluang top-10 42–54% (±48%).** Naik tipis dari ±46 karena jalur
  juri halaman pertama kini lengkap (prior-art jujur + tx + rekaman
  serangan); ditahan traksi nol, Lifeboat sebagai pesaing langsung
  se-event, lapangan final belum terlihat, dan rules resmi belum
  terbaca browser-live. Rata-rata top-10 panel 35% lebih pesimistis dari
  Judgement, digerakkan Groq 12% dan Kilo 18%.

Sisa yang tidak bisa diperbaiki tim sendiri tidak berubah: validasi
pasar (persetujuan + kirim per target), CI publik hijau (scope token),
rules resmi browser-live. Gerbang panel 4/4 tidak lolos malam ini
(3 OK/1 NO, NO bersyarat pasar) — PM yang memutuskan syarat submit.
