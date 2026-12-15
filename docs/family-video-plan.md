# Family SafeWord Vault — Rencana Video Demo Dua Jalur (<90 Detik)

Divisi QC+Kemasan → PM. 16 Des 2026. Rencana saja; perekaman menunggu
kill-gate K1–K6 (`docs/family-threat-qc.md`) terbukti testnet via Freighter.
Prinsip: **teater tanpa tx hash = nol** (panel putaran 2). Setiap klaim di
layar ditempel tx hash testnet nyata yang bisa diklik/diketik juri;
delay demo berlabel DEMO di layar, sama disiplinnya dengan escrow #3.
Subtitle Inggris wajib (juri luar), narasi boleh Inggris sederhana atau
tanpa suara + teks besar. Target 80–88 detik, satu file, tanpa potongan
yang menyembunyikan langkah tanda tangan.

## Persiapan rekaman (sebelum take)

- Vault testnet terisi (mis. 100 XLM testnet atau 50 USDC testnet — pilih
  token yang jalurnya terbukti di vault, jangan pinjam klaim escrow #6).
  Cap darurat demo: 10; delay demo: 30 detik, label "DEMO DELAY 30s —
  production: 24h" tampil setiap layar request/approve.
- Tiga guardian di tiga profil browser/perangkat berbeda (bukan satu
  browser ganti akun diam-diam — juri harus melihat 2-of-3 itu nyata).
  Nama layar fiktif: "Mom (guardian)", "Dad (guardian)", "Sister
  (guardian)"; tanpa nama/kontak pribadi asli.
- Suara deepfake: pakai suara sintetis generik + label layar
  "AI voice clone (simulated call)" — jangan kloning suara orang asli,
  jangan tampilkan nomor telepon.
- Siapkan halaman explorer terbuka untuk tx veto + tx cair; hash penuh
  ditampilkan ≥3 detik dan juga ditulis di deskripsi submission.
- Rekam 1080p, zoom UI 125–150%, kursor besar; popup Freighter tidak
  boleh terpotong frame.

## Storyboard detik per detik

### Jalur A — serangan diblokir (0:00–0:45)

| Detik | Layar | Subtitle Inggris (persis semangatnya) |
|---|---|---|
| 0–5 | Judul di atas UI vault: saldo keluarga terkunci, 3 guardian | "A voice clone can sound exactly like your child. Family money must not move on a voice." |
| 5–12 | Simulasi telepon masuk: "Mom, it's me, I had an accident, send money now" (label AI voice clone) | "The call is fake. The panic is real." |
| 12–20 | Mom membuat request darurat 10 ke alamat penyerang; safeword yang dimasukkan **benar** (penyerang tahu) | "Even with the correct safeword — a shared secret, not identity proof — nothing is released." |
| 20–28 | Layar request: status PENDING, countdown delay demo 30 dtk, 0/2 approvals, tombol VETO besar di layar Dad/Sister | "Every release waits. Two of three guardians must approve. Any one can veto." |
| 28–36 | Sister menelepon nomor lama (teks layar), lalu klik VETO → popup Freighter → tanda tangan | "One guardian checks the old number — and vetoes." |
| 36–45 | Status REQUEST VETOED; saldo vault utuh; tx hash veto tampil penuh + explorer | "Attack blocked. Balance untouched. Veto tx: `<hash>` — verify it on Stellar testnet." |

### Jalur B — pencairan sah (0:45–1:25)

| Detik | Layar | Subtitle Inggris |
|---|---|---|
| 45–53 | Request sah baru: biaya rumah sakit 10 ke tujuan keluarga dikenal, safeword benar | "A real emergency: same vault, same rules." |
| 53–63 | Mom approve (popup Freighter) → 1/2; Dad approve (perangkat lain) → 2/2 | "Two of three guardians approve — on separate devices." |
| 63–72 | Countdown delay demo berjalan (boleh dipercepat 4× dengan label "DEMO delay, sped up"); tidak ada veto | "The delay still runs. Speed never skips safety." |
| 72–80 | Status RELEASED; saldo tujuan bertambah persis 10; saldo vault berkurang persis | "Funds released — exactly the requested amount." |
| 80–88 | Tx hash cair penuh + explorer; kartu penutup: 2-of-3 / delay / veto / cap; "Stellar testnet" | "No single person, and no voice clone, can move family money alone. Release tx: `<hash>`." |

Total ±88 detik. Bila take kepanjangan, potong Jalur A 0–12 (judul+telepon)
lebih dulu; jangan potong popup tanda tangan, countdown, atau tx hash.

## Aturan kejujuran video (QC)

1. Tx hash veto dan cair adalah tx sesi rekaman itu atau sesi kill-gate
   yang sama persis state-nya; dilarang hash dari escrow TitipTuntas
   (#2–#6) ditempel ke cerita vault.
2. Label DEMO pada delay dan cap demo tidak boleh hilang di crop/subtitle.
3. Safeword benar di Jalur A disengaja: video membuktikan safeword bocor
   pun serangan gagal — itu inti pitch, jangan diganti safeword salah
   (terlalu mudah, juri panel sudah menolak versi itu).
4. Tidak ada klaim: anti-deepfake mutlak, mainnet, pengguna nyata,
   "bank-grade", angka kerugian tanpa sumber (BBB/FTC hanya bila dikutip
   persis "reported losses" — lebih aman tanpa angka di video 90 detik).
5. Satu take cadangan tanpa suara (teks saja) untuk juri yang menonton
   mute; subtitle dibakar (burned-in), bukan file terpisah.
6. Verifikasi sebelum submit: file ter-commit, URL Pages HTTP 200,
   hash di subtitle cocok explorer, durasi <90 detik terukur dari file.

## Gerbang

Video hanya direkam sesudah K1–K6 hijau. Bila kill-gate gagal dan kembali
ke TitipTuntas kemasan, rencana ini dibuang dan video TitipTuntas
(approve/claim/dispute/USDC, tx #2–#6) yang dibuat — jangan rekam video
vault dari mockup.
