# Intel Update 15 Des 2026 Malam — TitipTuntas

Divisi Bukti Pasar + Intel → PM. Sweep web publik 15 Des 2026
±21.40 WIB, tanpa login, tanpa menghubungi pihak luar, tanpa
follow/mention. Baseline: `docs/intel-update-15des.md` (sore
ini, ~20.22 WIB). Dokumen ini hanya delta + pertajaman pitch;
tidak mengedit README, tidak di-commit oleh divisi ini.

## 0. Ringkasan delta (sejak intel sore)

1. **Tidak ada lawan baru terkonfirmasi.** Sweep malam tidak
   menemukan entri Full Orbit escrow/freelancer/payment-link
   baru yang terindeks publik selain yang sudah diketahui sore
   ini: KirimLink (payment link freelancer Indonesia), Arisan
   Orbit (arisan/ROSCA), Stellar Policy Pay (agent wallet/
   policy), + StrataFlow belum terkonfirmasi sebagai entri.
   "Tidak ditemukan" = tidak terlihat publik per 15 Des malam,
   bukan bukti tidak ada; builds DoraHacks tetap tidak terlihat
   tanpa browser live, dan kebanyakan entri hackathon muncul
   di hari-hari terakhir.
2. **KirimLink tidak berubah terindeks**: demo + repo sama
   seperti sore ini (crawl search ±1 hari), bukti testnet
   12 Des 2026, angka koridor Wise/Western Union dicek
   12 Des. Belum terlihat pengembangan dalam jendela submission
   (14–29 Des) yang terindeks — sama seperti Arisan Orbit
   (repo dibuat 13 Des 2026, kontrak deploy 12 Des 2026
   menurut README-nya). Keduanya mempertaruhkan aturan "only
   work done during the hackathon" bila tidak menambah kerja
   dalam jendela; TitipTuntas jangan ikut-ikutan — jaga commit
   history dalam jendela dan delta eksplisit di submission.
3. **Kategori payment link/QR untuk freelancer makin terbukti
   jenuh di ekosistem Stellar**, bukan hanya di edisi ini
   (detail §2). Ini memperkuat vonis sore: jangan bersaing di
   narasi "dibayar cepat/murah dari luar negeri".
4. **Trustless Work bergerak lagi di permukaan konten**:
   tutorial 14 Des 2026 "What to Build with Trustless Work:
   30 Ideas for the Stablecoin Economy" di situsnya, sesudah
   milestone SCF ke-3 / tranche $32.000 (10 Des) + V2 CCTP.
   Incumbent escrow sedang aktif mengundang builder memakai
   infrastrukturnya — juri yang kenal ekosistem akan bertanya
   "kenapa tidak pakai Trustless Work?"; pitch harus menjawab
   sebelum ditanya (§4).
5. **Angka peserta tidak berubah**: tidak ada angka resmi baru;
   agregator masih snapshot lama (HackathonRadar 18
   participants / estimasi 1 proyek pada crawl sore). Estimasi
   lawan efektif 50–90 tetap dipakai. Promosi resmi berjalan
   (post @BuildOnStellar 12 Des, newsletter DoraHacks 14 Des).

## 1. Query sweep malam

`KirimLink Stellar payment link Indonesian freelancers github`;
`github "Stellar Hacks: Full Orbit entry" December 2026`;
`"Full Orbit" Stellar escrow OR freelancer OR arisan December
15 2026 github`; `"Stellar Hacks: Full Orbit" submissions
December 15 2026`; `Trustless Work Stellar escrow December
2026 milestone`; `Stellar Indonesia community bootcamp
freelancer Olio payment`; plus query target komunitas untuk
paket pilot (terpisah di `docs/paket-pilot.md` §4).

## 2. Payment link / QR freelancer: peta kejenuhan

Semua di bawah ini **bukan** dinyatakan entri Full Orbit
kecuali KirimLink; nilainya adalah konteks juri + bukti
kategori jenuh:

- **KirimLink** (entri Full Orbit terkonfirmasi, repo
  12 Des 2026): link invoice + QR SEP-0007 + Freighter/demo
  payer + receipt Horizon. Overlap pengguna 100% dengan kita,
  overlap mekanisme rendah. Kekuatan: demo zero-setup ±10
  detik, angka koridor bersumber bertanggal. Kelemahan:
  tanpa Soroban contract, bukti testnet sebelum jendela.
- **Olio** (juara track Payments & Consumer, APAC Stellar
  Hackathon 2026; builder Indonesia, lahir di bootcamp
  Stellar Indonesia/Rise In Bandung): payment link/QR USDC
  privat untuk freelancer/kreator/agensi, passkey, bukti
  selektif. Artinya "payment link freelancer Indonesia di
  Stellar" sudah pernah menang hackathon Stellar tahun ini —
  kategori ini bukan wilayah kosong, dan juri APAC/Indonesia
  mungkin mengenalnya.
- **Payli** (SCF, dashboard publik Nov 2026): payment link
  via Telegram untuk merchant/kreator/freelancer, XLM/USDC,
  dan rencana escrow opsional **lewat Trustless Work** —
  contoh pola "payment link + escrow incumbent sebagai
  add-on". Pembeda kita harus menjelaskan kenapa escrow-nya
  adalah produk inti dengan aturan anti-ghosting, bukan
  add-on checkout.
- **Cosmos Pay / Kite / stellar-pay / PayLink (Devpost,
  Nov 2026)**: payment link SEP-7/QR generik, sebagian
  dengan escrowed jobs testnet preview (stellar-pay).
  Semuanya memperkuat: link + QR + receipt bukan inovasi;
  yang bisa jadi inovasi adalah **aturan pelepasan dana saat
  salah satu pihak diam**, ditegakkan kontrak.

Kesimpulan kategori: sumbu "link untuk dibayar" kalah ramai
dan kalah sederhana demo-nya. Sumbu kita: **siapa memegang
uang selama kerja berlangsung, dan apa yang terjadi saat
salah satu pihak hilang.** Itu kalimat yang harus muncul di
10 detik pertama demo/video/README.

## 3. Escrow Stellar lain + peserta terbaru

- **Trustless Work** (incumbent, bukan entri): milestone
  SCF ke-3 $32.000 (10 Des 2026), V2 batch/multi-party/
  approval fleksibel + CCTP, SCF Integration Track, tutorial
  "30 Ideas" 14 Des 2026, V2 live beta testnet. Jangan
  bersaing generik "escrow milestone di Stellar"; jawab
  pertanyaan "kenapa tidak pakai mereka" dengan: peer-to-peer
  link tanpa platform/integrasi, accept-on-chain sebelum
  fund, auto-release + refund + fallback 14 hari sebagai
  aturan kontrak yang tidak bisa diubah admin, fokus
  freelancer Indonesia di luar platform. Tetap akui mereka
  di honest positioning (sudah ada di usulan pitch).
- **StrataFlow**: masih tanpa penyebutan Full Orbit/repo/
  contract ID pada cek sore; sweep malam tidak menemukan
  konfirmasi baru. Tetap "pantau, jangan hitung". Frasa
  generik "trustless milestone escrow" sudah dipakai publik.
- **Arisan Orbit**: repo dibuat 2026-12-13, deploy testnet
  12 Des 2026, siklus penuh terbukti on-chain menurut
  README-nya. Kategori arisan diambil; cerita Indonesia
  dipakai ≥3 entri (Arisan, KirimLink, kita).
- **Stellar Policy Pay**: tidak ada update material terindeks
  malam ini; tetap kandidat top-5 / bar dokumentasi.
- **Peserta/builds**: tidak ada daftar resmi yang bisa diakses
  tanpa login; agregator (MoonHub/HackathonRadar/LumenLoop/
  DevGrantsDaily/Hack123) konsisten soal jadwal 14–29 Des
  20.00 UTC dan pool $10.000 top-10, tidak memberi hitungan
  build yang bisa dipercaya. Verifikasi browser-live
  pra-submit (intel sore §3.3) tidak berkurang. Pantau ulang
  ±22 & ±27 Des, terutama: pengembangan dalam-jendela
  KirimLink/Arisan, StrataFlow jadi entri atau tidak, entri
  escrow/freelancer baru, angka participants/build bertanggal
  di halaman resmi.

## 4. Pertajaman pembeda anti-ghosting (usulan diff pitch)

Prinsip: tanpa menyerang nama lawan mana pun (kategori saja:
"payment links", "platform escrow"), tanpa klaim pertama/
mainnet/USDC/pengguna. Usulan ini **melengkapi**, bukan
mengganti, teks intel sore §4.2–4.3 + `docs/readme-pitch-usulan.md`
yang belum ter-commit. Urutan dampak menurut Judgement fase 4:
commit pitch + threat model adalah salah satu dari tiga item
termurah pengangkat skor (67 → 71 bersama video + CI).

### 4.1 Satu kalimat anti-ghosting untuk 10 detik pertama

Usulan sisip tepat sesudah kalimat pembuka usulan sore:

> Payment links move money after the work; platforms hold
> money behind their own rules and fees. TitipTuntas holds
> milestone funds in a contract neither side controls, with a
> deadline on silence in both directions: a client who goes
> quiet after delivery auto-releases, a freelancer who misses
> the deadline refunds, and an arbiter who never shows up
> triggers the pre-agreed split.

Alasan: menjawab tiga pembanding sekaligus (payment link,
platform escrow, escrow incumbent) dalam satu napas, dan
menjadikan "silence has a deadline" frasa yang diingat juri.
Tidak menyebut nama lawan; Trustless Work tetap diakui di
paragraf honest positioning yang sudah ada.

### 4.2 Tabel pembeda kecil (opsional, bila PM suka format tabel)

|  | Payment link | Platform escrow | TitipTuntas |
|---|---|---|---|
| Kapan uang bergerak | Sesudah kerja, sekali bayar | Ditahan platform | Dikunci kontrak sebelum kerja, lepas per milestone |
| Klien hilang sesudah delivery | Freelancer tidak dibayar | Tergantung kebijakan platform | Auto-release sesudah jendela review |
| Freelancer hilang sesudah DP | Uang sudah terkirim | Tergantung kebijakan platform | Refund sesudah deadline |
| Siapa bisa mengubah aturan | — | Platform | Tidak ada admin; allowlist imutabel |
| Syarat disepakati | Di luar link | Di dalam platform | Accept on-chain (`terms_hash`) sebelum fund |

Catatan: tabel ini jujur hanya bila baris platform ditulis
"netral" seperti di atas — jangan klaim semua platform buruk;
freelancer di dalam platform memang sudah punya escrow, dan
pengguna kita adalah yang **di luar** platform. Kalimat
penutup tabel yang disarankan: "Inside a platform you already
have escrow. TitipTuntas is for the work that happens outside
one — direct clients, repeat clients, and deals that start in
chat." Itu juga jawaban atas pertanyaan pasar "kenapa tidak
pakai Sribu/Fastwork/Projects saja".

### 4.3 Slot bukti pilot (siapkan sekarang, isi hanya bila nyata)

Siapkan satu sub-bagian pendek di README/submission yang
**hanya** diisi bila pilot `docs/paket-pilot.md` menghasilkan
pasangan nyata sebelum 27 Des:

> Pilot (testnet, Dec 2026): [n] freelancer–client pair(s)
> outside the team completed an escrow on the live frontend
> ([escrow #x](explorer-link), [path: approve/claim_timeout]).
> What they said, with permission: "[quote]". What we changed
> or disclosed because of it: [one line].

Aturan: tanpa pasangan nyata, sub-bagian ini **tidak tayang**
— jangan tulis "pilot sedang berjalan" sebagai bukti pasar.
Satu pasangan + satu temuan yang ditindaklanjuti lebih kuat
daripada tiga testimoni generik. Kutipan hanya dengan izin
eksplisit peserta (lihat paket pilot §2/§5).

### 4.4 Yang jangan dilakukan

- Jangan salin angka koridor/biaya lawan; bila butuh angka,
  sumber primer + tanggal sendiri.
- Jangan tambah fitur QR/payment-link untuk mengejar
  KirimLink/Olio — itu masuk kategori jenuh mereka dan
  mengaburkan pembeda; link escrow + accept adalah bentuk
  link kita.
- Jangan klaim "pertama", mainnet, USDC end-to-end, multisig,
  off-ramp, atau jumlah pengguna yang belum ada.
- Jangan sebut nama KirimLink/Arisan/StrataFlow di README
  atau video; kategori saja. Trustless Work boleh disebut
  sebagai pengakuan prior-art (sudah ada), bukan serangan.

## 5. Implikasi untuk paket pilot

Intel ini langsung menentukan strategi bukti pasar: karena
narasi "freelancer Indonesia dibayar klien asing" sudah
diambil payment link, ajakan pilot di `docs/paket-pilot.md`
memimpin dengan **ghosting** ("pernah selesai kerja lalu
klien hilang?"), bukan biaya transfer. Target prioritas
adalah komunitas/kreator freelancer (tempat cerita ghosting
hidup), bukan platform escrow yang sudah punya produk
tandingan. Estimasi peluang + dampak Market ada di paket
pilot §6: ≥1 pasangan nyata ±40–55% bila dikirim besok ke
6–8 target komunitas/kreator; Market +2 s.d. +3 untuk satu
pasangan terdokumentasi, +3 s.d. +5 untuk 2–3 pasangan
(baseline Judgement fase 4: Market 13/25, proyeksi 14/25
sesudah pitch ter-commit).

## 6. Sumber sweep malam (akses 15 Des 2026)

- KirimLink demo https://fmaulana9.github.io/kirimlink/ +
  repo github.com/Fmaulana9/kirimlink (crawl ±1 hari)
- Arisan Orbit https://github.com/Pras454/arisan-orbit
  (repo dibuat 2026-12-13; deploy 12 Des 2026 per README)
- Trustless Work: trustlesswork.com/escrow-times (tutorial
  14 Des 2026; milestone 10 Des 2026) +
  lumenloop.com/news/beyond-stellar-our-third-scf-milestone-road-multichain
- Olio: risein.com/blog/builder-spotlight-from-hackathon-curiosity-to-building-olio-on-stellar
  + lumenloop.com/media/builder-spotlight-10
- Payli: lumenloop.com/funding/recHXxheDSyag3LRB
- Payment link generik: payments.cosmospay.lat/stellar,
  usekite.tech, npm.io/package/stellar-pay,
  devpost.com/software/paylink-e0h2y1 (Nov 2026)
- Jadwal/pool agregator: moonhub.tools, hackathonradar.com,
  lumenloop.com/events/stellar-hacks-full-orbit,
  devgrantsdaily.com/items/2026-12-11-stellar-hacks-full-orbit/,
  hack123.henryht.sh/en/h/stellar-hacks-full-orbit-2026
- Baseline internal: docs/intel-update-15des.md,
  docs/judgement-fase4.md, docs/readme-pitch-usulan.md,
  STATUS.md, README.md
