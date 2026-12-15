# Judgement Fase 2 — TitipTuntas (sesudah core contract live testnet)

Lead Judgement + Panel Eksternal → PM. 15 Des 2026 malam WIB.
Persetujuan Naufal: "Boleh, lanjutkan fase 2 Stellar di workspace itu".
Sumber: `STATUS.md`, `INTERFACE.md`, `docs/fase2-core.md`,
`docs/intel-aturan-lawan.md`, `docs/dokumen-gebrakan.md`,
`docs/judgement-fase1.md` (proyeksi 71/100), repo commit `e1ec216`.
Standar Naufal: **total ≥85/100, technical ≥30/40**. Rubrik Stellar:
**Working 30 / Innovation 25 / Market 25 / Code 20**. Pemetaan dua skala
sama persis judgement fase 1 §1 (Technical user = (Working+Code)×0,8 /40;
Innovation & Market user = ×1,2 /30) agar delta jujur, bukan angka sulap.

## Vonis ringkas

**GO frontend, bersyarat — tapi plafon skor tidak berubah oleh fase 2.**

- Fase 2 membuktikan persis yang dijanjikan: kontrak live testnet
  `CD3N653PHBSCWWR7Y74IN6XYSUOJEL4QQHCVXRDB3OR4FEUXWAPWHRQV`, 17/17 unit
  test hijau, smoke 3 akun approve + claim_timeout + dispute-resolve 70/30,
  kedua escrow Completed, saldo kontrak 0. Risiko terbesar fase 1
  (state machine bocor / tidak bisa deploy) **mati**.
- **Skor hari ini (tanpa frontend): ±62/100 Stellar**; skala user total
  ±60,8, technical 27,2/40 (**gagal** ambang 30 hari ini — wajar, produk
  belum bisa dipakai juri tanpa CLI).
- **Proyeksi frontend kompeten selesai: ±70/100 Stellar (rentang 64–76)**,
  delta **−1 dari proyeksi fase 1 (71)**. Ini bukan kemunduran bukti:
  Working/Code naik kepastiannya, tetapi kalibrasi panel eksternal (§4)
  menunjukkan Market/Innovation proyeksi fase 1 terlalu murah hati.
  Yang benar-benar berubah: **varians menyusut tajam** — ekor bawah
  (kontrak gagal) terpotong; sisa risiko terkonsentrasi di frontend.
- Skala user proyeksi: **total ±66,4/100, technical 32,8/40**.
  Technical **LULUS** (≥30), total **gagal 85 selisih ±18,6**.
  Fase 2 tidak mendekatkan kita ke 85; kekurangan tetap Innovation +
  bukti Market, bukan engineering.
- **Peluang top-10 diperbarui: 18–32% (titik ±25%)** bila frontend
  kompeten selesai (naik dari 15–30%, titik 22% fase 1). Tanpa frontend:
  **<8%**. Dengan syarat peningkat penuh (§5): **32–45%**.
- Panel eksternal 4 model hidup semua: **1 OK / 3 NO**, skor proyeksi
  panel 56–64 (rata-rata 60,5) — lebih keras dari Judgement. NO mereka
  soal plafon Innovation/Market dan nol bukti pengguna, bukan soal
  kelayakan membangun. Dicatat apa adanya di §4, tidak ditutupi.

## 1. Apa yang fase 2 benar-benar buktikan (dan yang belum)

Terbukti berbukti tx/test (`docs/fase2-core.md`, commit `e1ec216`):

1. Kontrak persis INTERFACE beku: create→accept(terms_hash)→fund,
   submit/approve/claim_timeout/dispute/resolve bps/refund_expired/
   cancel dua jalur/extend TTL, 10 event, error 1–22, **tanpa admin**
   (17 fungsi terekspos, tidak ada pause/withdraw/setter).
2. 17/17 test hijau termasuk negatif QC C-1 (drain refund tak-terdanai,
   double-release), H-1 fallback 50/50, H-2 accept gate + allowlist,
   H-3 orang asing di semua mutator, M-2 akuntansi semua jalur.
3. Smoke live: escrow 0 approve 1 XLM + timeout 2 XLM; escrow 1 dispute
   → resolve 2,1/0,9 XLM; allowlist on-chain persis konstanta INTERFACE;
   README jujur (frontend belum ada, Trustless Work diakui, USDC belum
   smoke) + commit history dalam jendela hackathon.

Belum terbukti — jangan diklaim sebelum bukti ada:

- **Frontend nol.** Twist utama produk (link escrow via chat) belum bisa
  disentuh siapa pun; hari ini yang ada kontrak + CLI.
- Fallback 14 hari hanya unit test (tidak bisa didemokan live — jujur).
- USDC allowlisted, belum smoke end-to-end (trustline belum dibuktikan).
- Arbiter multisig 2-of-3 belum dibuktikan.
- Nol bukti pengguna: tidak ada wawancara, pilot, atau waitlist.
- Rules resmi DoraHacks masih belum terverifikasi browser-live
  (risiko administratif fase 1 belum tertutup).

## 2. Skor hari ini vs proyeksi (dua skala)

### 2.1 Hari ini, 15 Des malam (kontrak live, frontend belum ada)

| Kriteria | Stellar | Alasan |
|---|---|---|
| Working | **17/30** | Semua jalur inti terbukti on-chain, tapi juri harus memakai CLI/script; produk untuk freelancer belum ada. "Can't confirm = not done" berlaku untuk link flow. |
| Innovation | **13/25** | Twist (accept terikat terms_hash, auto-release + fallback ditegakkan kontrak) kini nyata di kode, bukan kertas; plafon prior-art Trustless Work tidak bergerak. |
| Market | **15/25** | Masalah jelas dan universal; bukti pengguna tetap nol. |
| Code | **17/20** | Test negatif per lubang QC, tanpa admin terbukti dari daftar fungsi, README honest-status. Kurang: CI publik, audit/fuzz, `cargo fmt`. |
| **Total** | **62/100** | Skala user: technical (17+17)×0,8 = **27,2/40 (gagal)**; total 27,2+15,6+18,0 = **60,8/100**. |

### 2.2 Proyeksi frontend kompeten (link page, 3 peran, kuitansi publik, live link, video pendek)

| Kriteria | Stellar titik | Rentang | Delta vs fase 1 | Penalaran |
|---|---|---|---|---|
| Working | **24/30** | 21–27 | 25 → 24 | Inti sudah terbukti live (kepastian naik), tetapi panel menilai Working 20–24 bahkan dengan asumsi frontend selesai: friksi Freighter dua wallet + testnet tetap dipotong juri. Titik diturunkan ke kalibrasi panel, bukan dinaikkan oleh rasa lega. |
| Innovation | **13/25** | 11–15 | tetap | Panel 12/12/12/14 — konsisten dengan plafon fase 1. Twist workflow nyata, kategori tidak baru. |
| Market | **15/25** | 11–18 | 17 → 15 | Panel 8–14: nol bukti pengguna dihukum lebih keras dari perkiraan fase 1. Tanpa bukti baru, 15 sudah murah hati. |
| Code | **17/20** | 15–18 | 16 → 17 | Bukti test + smoke + tanpa admin terverifikasi; naik 1. CI/audit belum ada menahan di 17. |
| **Total** | **70/100** | **64–76** | **71 → 70 (−1)** | Skala user: technical (24+17)×0,8 = **32,8/40 LULUS**; total 32,8+15,6+18,0 = **66,4/100**, selisih **−18,6 dari 85** (fase 1: 68,8, selisih −16,2). |

Membaca delta dengan benar: skor titik turun 1 karena kalibrasi, tetapi
**distribusi hasil membaik** — skenario fase 1 "bug state machine /
deploy gagal → total 58–64" kini hampir mustahil; skenario turun yang
tersisa tinggal frontend rapuh/clone-run gagal. Untuk peluang top-10,
pemotongan ekor bawah itu lebih berharga daripada +1 titik rata-rata.

## 3. Peluang top-10 diperbarui

Metode sama dengan fase 1 §5 (base rate 10 slot / 50–90 lawan efektif
= 11–20%, titik 15%):

- **Naik:** probabilitas tuntas melonjak (kontrak selesai hari ke-1
  jendela, ±13 hari tersisa untuk frontend+polish); Working — bobot
  terbesar + tie-break — kini berbukti tx, bukan janji; demo
  anti-ghosting sudah terbukti mekanismenya di testnet.
- **Turun/tetap:** plafon Innovation prior-art; nol bukti Market;
  ≥10 lawan multi-track/repeat-winner diasumsikan tetap ada; panel
  eksternal memberi 56–64, sinyal bahwa juri skeptis menempatkan kita
  di kerumunan peringkat ±15–30, bukan aman di 10 besar.
- **Hasil: 18–32%, titik ±25%** dengan frontend kompeten (fase 1:
  15–30%, titik 22%). Tanpa frontend <8% — kontrak CLI-only tidak
  memenangkan rubrik Working melawan entri ber-UI. Syarat peningkat
  penuh §5 → 32–45%. Di atas 45% tidak jujur tanpa bukti pengguna nyata.

## 4. Panel model eksternal fase 2 (dijalankan 15 Des malam WIB)

Prompt netral yang sama ke empat model (tanpa data pribadi/secret/kontak/
alamat): kritik kontrak+konsep, skor dengan asumsi frontend selesai
kompeten tanpa bukti pengguna baru, vonis OK/NO lanjut frontend.
Keempat helper hidup; Numes sempat HTTP 429 (kapasitas provider) lalu
sukses pada retry helper.

| Model (jalur) | Hidup | Working | Innov. | Market | Code | Total | Vonis |
|---|---|---|---|---|---|---|---|
| GPT-oss-120b (Groq) | ya | 20 | 14 | 12 | 15 | **61** | **NO** |
| Qwen3.8 Max free (xKiro) | ya | 22 | 12 | 14 | 16 | **64** | **OK** |
| Nemotron 3 Ultra free (Kilo) | ya | 24 | 12 | 8 | 17 | **61** | **NO** |
| DeepSeek V4.1 Flash free (Numes) | ya (retry 429) | 20 | 12 | 11 | 13 | **56** | **NO** |
| **Rata-rata panel** | 4/4 | 21,5 | 12,5 | 11,3 | 15,3 | **60,5** | **1 OK / 3 NO** |

Konsensus panel (4/4 sepakat): kekuatan = mekanika anti-lock nyata
(auto-release + fallback + refund), test negatif + smoke terbukti,
tanpa admin. Kelemahan = prior-art Trustless Work membunuh klaim
inovasi (link+terms_hash dinilai twist tipis/UX, bukan moat), nol
validasi pasar, jalur USDC/multisig belum terbukti. Perbaikan
terdampak terbesar menurut panel: bukti pengguna/pilot nyata
(Kilo, DeepSeek), UX tanpa seed phrase/account abstraction (Qwen),
bonded arbiter (Groq). Catatan Judgement: panel menilai dari teks
tanpa melihat demo dan menghukum frontend hipotetis; skor mereka
adalah lantai skeptis, bukan ramalan juri — tetapi arahnya sama
dengan analisis internal dan tidak boleh diabaikan: **yang kurang
bukan kode, melainkan bukti pasar dan pembeda**.

## 5. Syarat peningkat (urut dampak) & gerbang frontend

1. **Frontend yang benar-benar bisa dicoba juri** (Working): link page
   + accept + 3 peran + kuitansi publik, live link, mode demo 60 dtk
   berlabel, satu command clone-run teruji fresh clone, video pendek.
   Ini syarat GO, bukan pelengkap — tanpanya peluang <8%.
2. **Buktikan atau jangan klaim** USDC end-to-end (trustline dua pihak)
   dan arbiter multisig 2-of-3; tombol yang gagal di tangan juri
   meruntuhkan Working (peringatan panel Qwen, benar).
3. **Bukti pengguna sekecil apa pun yang diizinkan aturan kerja**
   (Market +3 s.d. +5): pilot testnet orang di luar tim / kutipan
   wawancara dengan izin. Judgement tidak menghubungi pihak luar;
   jalur bukti ini keputusan PM/Naufal.
4. **CI publik + threat model singkat** (Code +1): murah, menaikkan
   kepercayaan developer-juri.
5. **Verifikasi rules resmi browser-live** sebelum submit (geografi,
   KYC/W-8BEN, multi-entry, tab Ideas) — risiko administratif lama.

## 6. Vonis

**GO frontend, bersyarat §5.1–5.2 dan §5.5.** Alasan: kontrak terbukti
adalah aset yang hanya bernilai bila bisa didemokan; frontend adalah
satu-satunya langkah yang mengangkat peluang dari <8% ke ±25%, dan
juga prasyarat bukti pengguna apa pun. Panel 1 OK/3 NO tidak membatalkan
GO karena NO mereka menyerang plafon skor (Innovation/Market), yang
tidak diperbaiki dengan berhenti — tetapi PM harus menerima ekspektasi
tertulisnya: **proyeksi 70/100 Stellar, user 66,4/100 (technical lulus
32,8/40, total jauh dari 85), peluang top-10 ±25%**. Ini entri
berpeluang slot 6–10 bila eksekusi rapi, bukan kandidat podium, dan
bukan entri standar 85 kecuali bukti pasar + pembeda baru mendarat.

*Judgement menilai ulang sesudah frontend pertama terbukti jalan
(fresh-clone run + smoke lewat UI), dengan metode dan skala yang sama.*
