# Diskusi Panel Model Eksternal — Ide Stellar Hacks

16 Des 2026. Perintah Naufal: "diskusikan dulu dengan model lain untuk ide ide barunya". Prompt netral, tanpa data pribadi/dompet/kontak. Bansos/Yeta tidak dipakai.

## Model yang hidup dan mati (probe live 16 Des 2026)

Hidup, 4 jalur berbeda:
- GPT-oss-120b via Groq (`openai/gpt-oss-120b`)
- Nemotron-3-Ultra-550B via Kilo free (`nvidia/nemotron-3-ultra-550b-a55b:free`)
- Qwen3.8-Max via xKiro free (`qwen/qwen3.8-max:free`)
- Gemini 3.5 Flash Lite via Gemini API (`gemini-3.5-flash-lite`)

Mati saat probe:
- DeepSeek V4.1 Flash via Numes free: HTTP 429 provider capacity exhausted.
- GLM-5.3 via OpenRouter free: HTTP 429 free-models-per-day, kuota harian habis.
- GLM-5.3 Flash via NVIDIA NIM: timeout 60 detik tanpa jawaban.

## Putaran 1: peringkat tiap model

Semua 4/4 menempatkan Family SafeWord Vault nomor 1 dan menyebutnya mindblowing. Skor mentah model menggelembung jauh di atas kalibrasi internal 74.

| Model | #1 | #2 | #3 | Trap | Gabung? | Capai 85 tanpa pengguna? |
|---|---|---|---|---|---|---|
| GPT-oss-120b Groq | SafeWord 87 | Rental Deposit 81 | Data Provenance 78 | Rental Deposit | Ya | Hanya SafeWord |
| Nemotron Ultra Kilo | SafeWord 97 | Data Provenance 93 | Remittance Vault 92 | AI Agent Liability | Ya | Ya, SafeWord/Data |
| Qwen3.8-Max xKiro | SafeWord 87 | Data Provenance 85 | AI Agent Liability 81 | Data Provenance | Tidak, fork+rebrand total | Ya bila video sempurna |
| Gemini Flash Lite | SafeWord 89 | Data Provenance 86 | Rental Deposit 86 | Privacy Invoice CAP-84 | Ya | Ya bila demo pristine |

Ide liar tambahan: carbon-credit bridge (Groq), blind oracle escrow RWA (Kilo), proof-of-life dead-drop (Qwen), deportation/return bond escrow (Gemini). Tidak satu pun mengalahkan daftar 12 secara bukti.

Catatan QC: skor putaran 1 tidak bisa dipakai apa adanya. Market 21-23 tanpa pengguna nyata bertentangan dengan kalibrasi internal cap 12-16 dan pola pemenang lama. Ini optimisme model, bukan bukti juri.

## Putaran 2: konsensus ditantang bukti

Tantangan: safeword bukan bukti identitas, onboarding keluarga ke Freighter berat, sampel 115 lawan dan 50-90 lawan efektif, 12 hari, demo simulasi adalah teater tanpa tx hash.

Hasilnya konsensus runtuh sebagian:
- Groq: revisi keras ke sekitar 59 (format persennya kacau, arahnya turun tajam), rekomendasi pivot ke escrow ringan terbukti.
- Qwen xKiro: revisi ke 74 persis kalibrasi internal, kembali ke TitipTuntas kecuali kill-gate 72 jam lolos.
- Gemini: revisi ke 76, lanjut hanya bila safeword dibuang sebagai teater keamanan, rebrand Family Social Recovery Vault, kakek-nenek tidak menyentuh private key.
- Kilo Nemotron: revisi ke 68, bunuh SafeWord mandiri, gabungkan delay/veto ke TitipTuntas sebagai mode Protected Remittance.

Argumen juri terkuat yang disepakati: orang yang paling butuh perlindungan, kakek-nenek, paling tidak mampu menjalankan pertahanan kriptografisnya, dan shared secret adalah persis yang dikalahkan social engineering.

Kill-gate yang disepakati 4/4: dalam 72 jam harus ada tx hash testnet nyata untuk setup 2-of-3 via Freighter, permintaan cair terdelay, veto guardian berhasil, cap darurat ditegakkan. Gagal satu saja berarti kembali ke TitipTuntas kemasan 71.

## Sintesis PM

Konsensus sejati bukan skor 87-97. Konsensus sejati ada dua lapis:
1. Narasi deepfake keluarga adalah yang paling mindblowing dan paling cepat dipahami juri luar. 4/4 sepakat putaran 1, tidak ada yang mencabut itu di putaran 2.
2. Angka dan keamanan safeword tidak bertahan ditantang. Skor jujur sesudah tantangan: 68-76, berpusat di kalibrasi internal 74. Standar 85 tidak tercapai tanpa bukti pengguna nyata. Technical tetap lulus 30++ karena mesin escrow terbukti.

Peringkat akhir PM:
1. Family SafeWord Vault sebagai hero use-case di mesin TitipTuntas, dengan safeword diturunkan jadi lapisan tambahan, pertahanan utama delay+veto+2-of-3. Proyeksi 74, peluang top-10 27-43%.
2. TitipTuntas kemasan penuh. 71, peluang 22-36%. Ini fallback kill-gate.
3. Data Provenance License. Narasi kuat, lubang hash tidak membuktikan hak, jangan jadi taruhan utama.
4. Rental Deposit Neutral. Aman, tidak mindblowing, opsi asuransi.

Rekomendasi satu arah: **gabung dengan kill-gate 72 jam.** Bangun Family SafeWord Vault di mesin TitipTuntas, buktikan empat tx hash di atas via Freighter. Lolos, lanjut hero use-case baru sampai submit 28 Des. Gagal satu saja, kembali TitipTuntas kemasan tanpa debat. Bukti pasar awal tetap satu-satunya jalan mendekati 85, pengiriman outreach hanya atas persetujuan Naufal per target.

## QC dan Judgement

QC: prompt hanya berisi deskripsi ide publik dan angka internal proyek, tanpa nama pribadi, kontak, alamat dompet, atau secret. Ringkasan di atas sesuai jawaban model yang tersimpan; skor kacau Groq putaran 2 ditandai sebagai kacau, tidak dirapikan jadi klaim. Model mati dicatat, tidak diklaim menjawab.

Judgement: rekomendasi gabung+kill-gate lolos technical 30++ di semua skenario. Total 85 tidak lolos tanpa bukti pengguna nyata, plafon jujur sekitar 74-76. Vonis ini pendalaman berbukti dua putaran, bukan asal vonis.
