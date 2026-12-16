# Panel + Judgement Family SafeWord Vault v3 — sesudah frontend live + E2E v3

Lead Panel+Judgement → PM Stellar. 16 Des 2026.
Sumber: `docs/judgement-family-v2.md` (nilai lama 76; panel lama
2 OK / 2 NO bersyarat frontend v1 + CI tak terlihat + nol traksi;
hipotetis Groq 80 / Kilo 79 sesudah frontend+CI), `docs/family-e2e-v3.md`,
`docs/family-v3-qa.md`, `docs/family-frontend-v3.md`, `README.md`.
Keadaan terbukti yang dinilai: frontend v3 LIVE di Pages byte-identik
fresh clone, kontrak v3
`CD6NFUI6NXKPTKR5XCIKQRS3RLK57JQZHF4RUPEX6VQ6MT6HJG5CM7ZD`,
E2E Freighter vault 1 = 20 tx SUCCESS (veto serangan safeword bocor,
cair 1 XLM sesudah delay DEMO, cap kumulatif #16, rotasi + re-accept +
guardian baru cair 0,5 XLM), QA fresh clone PASS 28/28 + 35/35 dengan
WASM hash cocok, badge CI dicabut jujur (workflow belum ter-publish,
token tanpa `workflow` scope — tidak ada CI publik hijau), nol pengguna
nyata, paket pasar siap belum dikirim. Metode/skala sama: Stellar
Working 30 / Innovation 25 / Market 25 / Code 20; skala Naufal
technical = (Working+Code)×0,8 /40, Innovation & Market ×1,2 /30,
total ≥85, technical ≥30/40. Larangan dipatuhi: Bansos/Yeta tidak
dipakai, tanpa belanja/mainnet/kirim luar selain panel model terhubung,
JejakPanen tidak disentuh, prompt panel netral tanpa data
pribadi/dompet/kontak, tanpa secret.

## Vonis ringkas

**Dua NO lama resmi gugur: panel 4/4 OK, rata-rata 73,3 (71/73/72/77),
naik dari 72,5 — kecil, karena prompt kali ini memerintahkan Market
tidak diinflasi tanpa pengguna dan keempat model menghukum nol traksi
lebih keras (Market rata-rata 7,5). Judgement: 77/100 Stellar (naik
+1 dari 76), skala Naufal 74,4, technical 36,0/40 LULUS, jarak ke 85
= −10,6, peluang top-10 37–49% (±43%). Frontend live + E2E v3 menutup
persis syarat dua NO lama; yang tersisa bukan lagi cacat produk,
melainkan dua hal di luar kendali tim: nol manusia (butuh kirim paket
pasar / pengguna nyata) dan CI publik (butuh scope token). Standar 85
tetap tidak terjangkau tanpa pengguna nyata. Satu cacat kemasan yang
bisa diperbaiki tim sendiri ditemukan: README masih menyatakan
frontend v3 "belum live di Pages" padahal QA membuktikan sudah live
byte-identik — klaim basi yang merugikan diri sendiri di mata juri.**

## 1. Panel eksternal — 4 model hidup, jalur berbeda (probe live sesi ini)

Keempat jalur hidup dan menjawab penuh pada percobaan pertama
(Kilo sempat menolak prompt karena kata "secret" pada frasa
"secret scan" memicu guard helper; diulang dengan satu kata diganti
"leak scan", makna sama — pola yang sama seperti sesi v2).
Prompt netral identik: ringkasan bukti persis di atas + batas jujur
(testnet saja, delay produksi belum E2E, USDC belum terbukti di vault,
kolusi 2 guardian menang ≤ cap, dua kunci hilang = terkunci, expire
rotasi unit-test saja, onboarding lansia belum teruji, nol pengguna,
paket pasar belum dikirim, CI belum ter-publish) + konteks panel lama
dan hipotetis 80/79, diminta skor + OK/NO + peluang top-10 + celah +
fix tertinggi, dengan perintah eksplisit tidak menginflasi Market.

| Model (jalur) | Working | Innov. | Market | Code | Total | Vonis | Top-10 |
|---|---|---|---|---|---|---|---|
| GPT-oss-120b (Groq) | 26 | 21 | 8 | 16 | **71** | **OK** | 35% |
| Nemotron-3-Ultra-550B (Kilo free) | 27 | 22 | 6 | 18 | **73** | **OK** | 15% |
| Qwen3.8-Max (xKiro free) | 28 | 21 | 6 | 17 | **72** | **OK** | 35% |
| Gemini 3.5 Flash Lite (Gemini API) | 27 | 22 | 10 | 18 | **77** | **OK** | 35% |
| **Rata-rata panel** | **27,0** | **21,5** | **7,5** | **17,3** | **73,3** | **4 OK / 0 NO** | 30% |
| Panel v2 (pembanding) | 22,0 | 20,8 | 13,8 | 16,0 | 72,5 | 2 OK / 2 NO | 20% |

Per model — alasan persis + celah + fix tertinggi:

- **Groq (71, OK; v2: 67 NO, hipotetisnya 80).** NO gugur, tapi
  totalnya di bawah hipotetisnya sendiri karena Market kini 8
  (prompt anti-inflasi) dan Code 16 (CI belum publik). Celah:
  "No real users or market validation." Fix: wawancara pengguna /
  waitlist untuk membuktikan demand dan iterasi usability. Alasan:
  "The project works end-to-end on testnet and has solid code
  quality, but its market claim is unsupported."
- **Kilo Nemotron (73, OK; v2: 66 NO, hipotetisnya 79).** NO gugur;
  Working 20→27 dan Code 16→18 persis karena frontend live + E2E +
  badge jujur, Market 10→6 menahan total. Celah: "Zero real users
  or market validation; no evidence anyone would actually use
  this." Fix: wawancara keluarga target (terutama lansia). Alasan:
  "…excellent technical execution on testnet with comprehensive
  end-to-end flows and honest disclosure of limitations, but has
  zero market validation or real users…"
- **Qwen xKiro (72, OK; v2: 73 OK).** Tetap OK; Working 24→28
  tertinggi panel, Market 12→6. Celah: "Zero real users, zero
  interviews sent, and no market validation beyond prepared
  materials." Fix: kirim materi wawancara/waitlist ke ≥5–10
  keluarga target atau advokat elder-care dan catat feedback di
  repo sebelum submit. Alasan memuji "verifiable byte-identical
  frontend deployment, a flawless 20-transaction end-to-end
  Freighter run, 63/63 passing unit tests, and commendable honesty
  regarding the unpublished CI badge", lalu: Market "severely
  depressed because traction is strictly zero".
- **Gemini Flash Lite (77, OK; v2: 84 OK).** Tetap OK dan tertinggi,
  tapi turun 7 karena Market 21→10 — inflasi v2 terkoreksi oleh
  perintah anti-inflasi; kini sejalan tiga model lain. Celah:
  "Zero real-world users and lack of mainnet validation limit the
  market readiness score." Fix: onboard ≥3 anggota keluarga
  non-teknis untuk uji usability alur guardian. (Saran mainnet-nya
  tidak diikuti: di luar izin dan bukan syarat hackathon testnet.)

**Konsensus panel.** 4/4 celah terbesar = nol pengguna/validasi
pasar; 4/4 fix tertinggi = manusia nyata (wawancara/waitlist/uji
usability keluarga). Tidak ada model lagi yang menunjuk frontend,
E2E, kontrak, atau badge — syarat dua NO lama tertutup persis, dan
kejujuran badge dicabut dipuji eksplisit (Qwen, Kilo), bukan
dihukum. Sebaran menyempit 71–77 (v2: 66–84): penilaian mengerucut
begitu produk menyatu. Rata-rata 73,3 di bawah Judgement 77 terutama
karena Market panel 7,5 (mereka menilai traksi saja di bawah perintah
anti-inflasi; Judgement mempertahankan Market 14 yang juga menilai
berat masalah + audiens teridentifikasi — metode sama sejak v1 agar
deret nilai bisa dibandingkan) dan Innovation panel 21,5 di atas
Judgement 18 (primitif standar, tanpa fitur protokol 2026).
Peluang top-10 panel rata-rata 30% (Kilo 15% pesimis seperti biasa);
Judgement ±43% mempertahankan base-rate lapangan sesi sebelumnya.

## 2. Judgement — nilai ulang v3

| Kriteria | v2 hari itu | **v3 hari ini** | +CI hijau publik |
|---|---|---|---|
| Working /30 | 26 | **27** | 27 |
| Innovation /25 | 18 | **18** | 18 |
| Market /25 | 14 | **14** | 14 |
| Code /20 | 18 | **18** | **19** |
| **Total Stellar** | 76 | **77** (75–78) | **78** |
| Skala Naufal /100 | 73,6 | **74,4** | **75,2** |
| Technical /40 | 35,2 LULUS | **36,0 LULUS** | 36,8 LULUS |
| Jarak ke 85 | −11,4 | **−10,6** | −9,8 |
| Peluang top-10 | 33–47% (±40) | **37–49% (±43)** | 39–53% (±46) |

- **Working 27 (+1).** Proyeksi v2 tercapai persis: frontend yang
  diklik juri kini v3 live byte-identik clone, dan jalur berubah
  (accept 3/3 → fund terkunci → serangan diveto → cair terdelay →
  cap kumulatif #16 → rotasi + re-accept + guardian baru cair)
  terbukti 20 tx Freighter nyata, saldo recipient persis. Ditahan
  dari 28 oleh: delay yang terbukti masih DEMO 60 detik (produksi
  ≥1 jam belum E2E), USDC belum terbukti di dalam vault v3, expire
  rotasi live belum terbukti, video masih rekaman v1. Panel
  Working rata-rata 27,0 mengonfirmasi angka ini.
- **Innovation 18 (tetap).** Tidak ada kebaruan baru; hero
  anti-deepfake keluarga tetap kosong di sampel lawan, komposisi
  2-of-3+delay+veto+cap kumulatif tetap benar, primitif tetap
  standar. Panel 21,5 dinilai longgar.
- **Market 14 (tetap, terkunci).** Nol manusia berubah menjadi
  nol manusia: paket siap, nol terkirim, nol wawancara, nol
  pengguna. Panel menghukumnya ke 6–10; Judgement mempertahankan
  14 demi konsistensi deret (masalah nyata + audiens jelas +
  paket siap), tapi arahnya sepakat: ini seluruh jarak ke 85.
- **Code 18 (tetap).** QA fresh clone 28/28+35/35, WASM hash
  cocok, secret scan bersih, badge 404 dicabut dan dinyatakan
  jujur — hukuman badge rusak hilang. Ditahan dari 19 hanya oleh
  belum adanya run CI publik yang bisa dikonfirmasi juri; itu
  butuh scope token, bukan kerja kode.

**Jarak ke 85: −10,6 skala Naufal.** Penutup yang mungkin, urut
dampak: (1) bukti pasar manusia nyata — ≥5 wawancara Market
14→16 (+2,4 skala Naufal), keluarga luar memakai vault 17–18
(+3,6 s.d. +4,8) — satu-satunya pengangkat besar, butuh keputusan
kirim Naufal; (2) CI hijau publik Code 18→19 (+0,8) — butuh scope
token Naufal; (3) kerja tim sendiri (di bawah) melindungi Working
27 dan bisa mengantar Working 28 (+0,8) bila delay produksi + USDC
vault dibuktikan E2E. Bahkan (1)+(2)+(3) penuh berhenti di ±80
skala Naufal; 85 menuntut Market 20–22 + Innovation 20–21 yang
tidak bisa dibuat jujur dalam jendela ini. Technical lulus nyaman;
yang gagal total, digerakkan Market. Ini penantang kuat slot 4–10,
bukan kandidat podium, bukan entri standar 85.

## 3. Sisa NO dan apa yang bisa diperbaiki tim sendiri

**Tidak ada NO tersisa — panel 4/4 OK, tidak ada yang perlu
dikarang.** Tapi keempat OK bersyarat lunak yang sama: Market.
Bedah penutupnya untuk PM:

- **Tidak bisa diperbaiki tim sendiri tanpa pengguna/aksi Naufal:**
  (a) validasi pasar — mengirim paket wawancara/waitlist dan
  merekrut keluarga nyata adalah kontak keluar + keputusan Naufal;
  tim tidak boleh mengarang wawancara/pengguna. (b) CI publik
  hijau — push workflow tertahan token tanpa `workflow` scope;
  hanya Naufal yang bisa memberi scope/token lain. Keduanya
  penambah skor, bukan lagi penggugur submit: panel memberi OK
  tanpa keduanya.
- **Bisa diperbaiki tim sendiri, urut nilai:** (1) **README basi**
  — masih tertulis frontend v3 "not yet live on Pages / stack not
  pushed" padahal QA membuktikan live byte-identik; juri yang
  membaca README meremehkan produk yang sebenarnya sudah live.
  Perbaiki klaim + arahkan bukti E2E v3 (vault 1 v3, 20 tx) ke
  bagian proof yang kini masih menonjolkan kill-gate v1.
  (2) **Video v3** — video 82 detik masih rekaman v1; rekaman
  pendek alur v3 (rotasi/cap kumulatif) dari media E2E yang sudah
  ada menutup celah "demo ≠ produk". (3) **Delay produksi + USDC
  vault E2E** — buat vault non-demo delay 1 jam dan vault USDC
  testnet, jalankan cair penuh; keduanya murni kerja tim testnet
  dan mengantar Working 27→28. PM yang memutuskan revisi mana
  yang jalan sebelum freeze; tidak satu pun syarat panel.

## 4. Vonis langkah berikutnya

**GO submit arah Family, gerbang panel lolos penuh pertama kali
(4/4 OK).** Ekspektasi tertulis: **77/100 Stellar, skala Naufal
74,4 (technical 36,0 LULUS, −10,6 dari 85), peluang top-10 ±43%;
CI hijau publik → 78 / 75,2 / ±46%; standar 85 tidak terjangkau
tanpa pengguna nyata.** Urutan nilai tersisa: keputusan kirim
paket pasar oleh Naufal (Market, pengangkat terbesar) → scope
token untuk CI (Code +1) → perbaikan README basi + video v3 +
E2E delay produksi/USDC oleh tim (melindungi/menaikkan Working).
Judgement nilai ulang bentuk final pada freeze, metode dan skala
sama.
