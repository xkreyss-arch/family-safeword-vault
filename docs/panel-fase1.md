# Panel Model Eksternal — Fase 1 (Konsep TitipTuntas)

Lead Panel Model Eksternal → PM. 15 Des 2026, ±14.15–14.21 WIB.
Objek dinilai: konsep TitipTuntas (escrow milestone freelancer, Soroban testnet)
dari `docs/dokumen-gebrakan.md` + `INTERFACE.md`, melawan intel
`docs/intel-aturan-lawan.md` (Arisan Orbit, Stellar Policy Pay, kategori jenuh,
estimasi 250–450 submission / 50–90 lawan efektif, top-10 ≈ persentil 97).
Rubrik: Working 30 / Innovation 25 / Market 25 / Code 20.

Metode: satu prompt kritik yang sama persis ke 4 model (netral, tanpa data
pribadi user, tanpa kode entri), diminta vonis OK/NO (OK = layak dibangun untuk
target top-10), skor proyeksi **bila rencana tereksekusi penuh dan terbukti
testnet**, 3 kelemahan vs lawan, 1 perbaikan terbesar, 1 risiko fatal.
Bansos/Yeta tidak dipakai. `prompt_tokens` keempatnya konsisten dengan panjang
prompt yang sama (913–992), tidak ada lonjakan token tersembunyi.

## Status model hari ini: 4/4 HIDUP

| # | Jalur | Model | Status | Vonis | Skor proyeksi (W/I/M/C) | Total |
|---|---|---|---|---|---|---|
| 1 | Groq | `openai/gpt-oss-120b` | Hidup (2,5 dtk) | **NO** | 12/14/13/10 | **49** |
| 2 | xKiro (free, prompt netral) | `qwen/qwen3.8-max:free` | Hidup (17 dtk) | **OK** | 24/14/16/17 | **71** |
| 3 | Kilo (free, anonim) | `nvidia/nemotron-3-ultra-550b-a55b:free` | Hidup (44 dtk; percobaan pertama kosong karena reasoning menghabiskan max_tokens, retry max_tokens lebih besar berhasil) | **OK** | 28/18/16/18 | **80** |
| 4 | Numes (free) | `deepseek/deepseek-v4.1-flash:free` | Hidup (141 dtk; percobaan pertama kosong karena reasoning menghabiskan max_tokens, retry berhasil) | **NO** | 25/13/16/16 | **70** |

Hasil panel: **2 OK, 2 NO — tidak bulat.** Rata-rata total 67,5; median 70,5.
Rata-rata per kriteria: Working 22,3/30, Innovation 14,8/25, Market 14,5/25,
Code 15,3/20.

Catatan metodologi skor Groq: Groq mengabaikan instruksi "proyeksi bila
tereksekusi penuh" dan menilai konsep sebagai belum dibangun (Working 12
karena "tidak ada kontrak yang dapat dikloning"). Perbaikan terbesarnya sendiri
mengatakan Working naik ke ≥24 bila MVP terdeploy dan terverifikasi — setara
total ≥61 dengan skor lain tetap. Tanpa Groq, rata-rata Working tiga model lain
25,7/30 dan total rata-rata 73,7. Groq juga mengarang klaim lawan ("pesaing
menawarkan escrow arbitrase lebih matang", "kompetitor mengincar pasar
freelance yang sama") yang tidak ada di prompt/intel — bagian itu didiskon.
Vonis NO-nya tetap dicatat apa adanya.

## Kritik per model (ringkas, setia aslinya)

### 1. Groq GPT-oss-120b — NO, 49
- Kelemahan: (1) masih konseptual, Working rendah vs Arisan Orbit yang sudah
  deploy on-chain; (2) inovasi terbatas escrow standar, split bps tidak cukup
  menonjol; (3) pasar freelancer luar platform belum terbukti ada permintaan.
- Perbaikan terbesar: kontrak MVP yang bisa dijalankan/diverifikasi juri dalam
  48 jam — deploy testnet, CI penghasil artefak, demo end-to-end satu perintah;
  Working 12 → ≥24.
- Risiko fatal: tanpa bukti on-chain yang bisa dijalankan, gugur di verifikasi
  juri sebelum inovasi/pasar dinilai.

### 2. xKiro Qwen3.8 Max free — OK, 71
- Kelemahan: (1) escrow milestone pola paling generik di Web3; Arisan Orbit
  punya keunikan budaya ROSCA terbukti on-chain, TitipTuntas hanya memindahkan
  logika Upwork ke Soroban tanpa twist teknologi baru; (2) arbiter disepakati
  awal = multisig terselubung, kolusi arbiter+klien merugikan freelancer,
  merusak narasi trustless; (3) pasar sulit dibuktikan dalam 13 hari, tanpa
  traksi/pengguna yang mau pindah dari WhatsApp+transfer bank ke Stellar.
- Perbaikan terbesar: jadikan kontrak SDK/modul dasar yang bisa dipanggil
  kontrak lain (cross-contract call `create_escrow` oleh DeFi/agent) —
  composability mengangkatnya dari "aplikasi escrow generik" ke "infrastruktur
  pembayaran", kategori yang dihargai juri.
- Risiko fatal: cakupan test + frontend 3 peran murni RPC + demo live dalam
  13 hari rawan bug state machine yang menggugurkan Working saat clone-run.

### 3. Kilo Nemotron-3 Ultra free — OK, 80
- Kelemahan: (1) Arisan Orbit sudah punya siklus on-chain terbukti + komunitas
  ROSCA nyata, TitipTuntas nol pengguna/nol transaksi; (2) Policy Pay modular
  enterprise-grade (x402/CCTP/passkey, CI matang), kontrak tunggal TitipTuntas
  terlihat "feature-thin" sisi infrastruktur; (3) arbiter terpusat = single
  point of trust + risiko regulasi, lawan menghindarinya dengan logika
  on-chain murni/policy engine.
- Perbaikan terbesar: "Arbiter DAO" MVP — multisig 2-of-3 dari pool arbiter
  terverifikasi on-chain, menghilangkan kepercayaan pada satu entitas dan
  membedakan dari escrow Web2 tradisional.
- Risiko fatal: 13 hari tidak cukup untuk UX 3 peran + test komprehensif +
  demo live tanpa bug kritis yang membuat juri gagal clone/run.
- Catatan Lead: skor Working 28/30 paling optimistis di panel; perlakukan 80
  sebagai langit-langit, bukan titik tengah.

### 4. Numes DeepSeek V4.1 Flash free — NO, 70
- Kelemahan: (1) inovasi tipis, timeout-claim + split bps hanya twist
  operasional; Arisan lebih lokal/spesifik dan terbukti, Policy Pay kombinasi
  agent policy/x402/CCTP lebih baru; (2) bukti eksekusi kalah matang, masih
  nol baris, klaim tanpa backend/RPC-events/timeout live rentan gagal
  clone-run; (3) market belum tervalidasi, arbiter tetap titik kepercayaan
  yang sulit dipaksa; celah demo wallet Arisan saja belum cukup.
- Perbaikan terbesar: pilot testnet nyata sempit — satu klien + satu
  freelancer nyata (arbiter komunitas/koperasi), tx hash + video + testimoni;
  satu-satunya langkah yang menaikkan Market dan Working sekaligus.
- Risiko fatal: gagal clone-run atau tanpa pengguna nyata dalam 13 hari =
  hanya escrow generik tanpa bukti pasar.
- Catatan Lead: NO meski total 70 — ambang top-10 persentil 97 membuat 70
  belum cukup menurut model ini. Ini vonis NO paling berbobot di panel karena
  skornya mengikuti instruksi proyeksi.

## Konsensus panel (yang disepakati ≥3 model)

1. **Inovasi adalah titik terlemah** (13–18/25, 4/4 model): escrow milestone
   generik secara global; timeout + split bps dibaca sebagai twist
   operasional, bukan kebaruan Stellar. Lawan terlihat menang di kekhasan
   (Arisan) dan kebaruan kombinasi track (Policy Pay).
2. **Market belum terbukti** (13–16/25; tiga model persis 16): nol pengguna
   nyata, belum ada alasan terbukti freelancer/klien pindah dari
   WhatsApp+transfer bank.
3. **Arbiter = titik kepercayaan** (Qwen, Nemotron, DeepSeek): menyerang
   narasi trustless; harus dijawab di desain/pitch, bukan disembunyikan.
4. **Risiko eksekusi clone-run dalam 13 hari** (4/4): Working adalah kriteria
   terbesar sekaligus tie-break; bug state machine / frontend RPC yang gagal
   di tangan juri menghapus semua keunggulan lain.

Yang TIDAK dipersoalkan panel: state machine, invariant anti double-release,
akuntansi per milestone, dan rencana test di INTERFACE.md — Code dinilai
16–18/20 oleh tiga model yang mengikuti instruksi proyeksi.

## Sintesis Lead untuk PM

- **Panel fase 1 TIDAK lolos bulat: 2 OK / 2 NO.** Ini gerbang konsep, bukan
  gerbang submit; tapi dengan aturan panel yang berlaku (satu NO = belum
  layak), TitipTuntas belum boleh dianggap aman untuk top-10 apa adanya.
  Skor proyeksi realistis panel ≈ 70–74 bila tereksekusi penuh — di zona
  lawan efektif, belum jelas di zona top-10.
- Empat "perbaikan terbesar" berbeda arah; urutan nilai/biaya menurut Lead:
  1. **Bukti jalan sedini mungkin (Groq)** — sudah sejalan rencana, tapi
     majukan: deploy + smoke testnet end-to-end (termasuk claim timeout)
     sebagai milestone pertama, sebelum polish frontend. Ini membunuh risiko
     konsensus #4 dan menaikkan Working, kriteria tie-break.
  2. **Jawab arbiter tanpa ubah interface (Nemotron, versi murah)** — arbiter
     di kontrak adalah satu `Address`; usulan Lead: demo/pitch memakai akun
     arbiter multisig 2-of-3 (threshold Stellar) sehingga tidak ada satu
     orang yang bisa memutuskan sengketa sendirian, tanpa mengubah kontrak.
     Builder wajib verifikasi perilaku `require_auth` untuk akun multisig di
     testnet sebelum diklaim di README. Jangan bangun "Arbiter DAO" penuh —
     scope creep.
  3. **Bukti pengguna nyata (DeepSeek)** — nilai Market tertinggi, tapi
     pilot dengan orang luar menyentuh batasan menghubungi pihak luar;
     keputusan PM/user. Pengganti jujur bila tidak boleh: sesi uji terekam
     dengan pengguna non-tim yang memang sudah dikenal tim, dilabeli apa
     adanya — jangan fabrikasi testimoni.
  4. **Composability/SDK (Qwen)** — benar arahnya (pola pemenang edisi Agents
     adalah infrastruktur yang dipakai developer lain), tapi paling mahal dan
     paling berisiko menggerus Working. Versi murah: dokumentasi integrasi +
     contoh pemanggilan kontrak dari klien eksternal di README, bukan factory
     baru. Tunda sampai smoke testnet hijau.
- Rekomendasi Lead: **lanjut bangun TitipTuntas dengan dua penajaman di atas
  (smoke testnet dini + arbiter multisig 2-of-3)**, bukan pivot — tidak ada
  model yang menyebut konsepnya salah kategori, dan alternatif B (arisan)
  sudah diambil lawan terbukti on-chain. Panel ulang fase 2 setelah ada bukti
  testnet nyata; vonis NO DeepSeek/Groq hanya bisa dijawab dengan bukti,
  bukan argumen.
