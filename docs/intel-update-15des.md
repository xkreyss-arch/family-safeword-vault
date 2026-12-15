# Intel Update 15 Des 2026 — Stellar Hacks: Full Orbit (TitipTuntas)

**Divisi:** Intel TitipTuntas · **Untuk:** PM · **Baseline:** `docs/intel-aturan-lawan.md` (fase 1, akses 15 Des 2026)
**Waktu riset update ini:** 15 Desember 2026, ~20.22 WIB / 13.22 UTC (crawl halaman yang dibuka ulang bertanda 2026-12-15 13:22 UTC)
**Batasan:** riset web publik saja, tanpa login/daftar akun, tanpa menghubungi pihak luar, tanpa belanja. README tidak diedit; teks pitch di §4 hanya usulan untuk keputusan PM. Dokumen ini tidak di-commit.

---

## 0. Ringkasan eksekutif (delta dari baseline)

1. **Lawan langsung baru terpenting: KirimLink** — payment link/QR Stellar untuk freelancer Indonesia, eksplisit "Stellar Hacks: Full Orbit entry", repo publik dibuat 12 Des 2026, demo live + bukti tx testnet 12 Des 2026. Ini pesaing terdekat secara pengguna (freelancer Indonesia + klien asing) walau mekanismenya beda: invoice payment link sekali bayar, **bukan escrow milestone**. Implikasi: klaim market-fit "freelancer Indonesia" saja tidak lagi membedakan; pembeda harus anti-ghosting/escrow-nya (lihat §4).
2. **Tidak ditemukan entri escrow/freelancer Full Orbit lain yang terkonfirmasi publik** pada sweep 15 Des ini selain yang sudah di baseline (Arisan Orbit, Stellar Policy Pay) + KirimLink. Ada satu situs pitch escrow milestone generik (StrataFlow, crawl ~14 Des 2026) **tanpa** penyebutan Full Orbit/repo/tanggal — statusnya belum terkonfirmasi sebagai entri, jangan dihitung lawan, tapi bukti pitch escrow generik sudah ada di publik.
3. **Angka peserta terbaru yang bertanggal tidak berubah:** HackathonRadar masih **18 participants, estimasi 1 proyek** (crawl ulang 15 Des 2026 13:22 UTC; snapshot awal, bukan angka final). Tidak ada angka resmi peserta/build DoraHacks yang bisa diakses tanpa login. Estimasi lawan efektif baseline **50–90** tetap dipakai, tidak ada data baru untuk mengubahnya.
4. **Rules resmi DoraHacks masih tidak ter-fetch langsung:** detail/rules/ideas ketiganya HTTP **405** lagi pada 15 Des 2026. Yang terverifikasi tetap tingkat [RESMI-REPRO] (teks detail direproduksi identik ≥2 mirror) + [AGREGATOR] untuk KYC/eligibilitas. Daftar wajib browser-live pra-submit di §3.3 tidak berkurang.
5. **Rekomendasi pitch: posisi inti tidak perlu diganti, tapi kalimat pembeda perlu dipertajam** melawan KirimLink (payment link) + Trustless Work (escrow incumbent yang baru menguat: milestone SCF ke-3 / tranche $32.000 dan V2 CCTP, diberitakan 10 Des 2026). Teks persis usulan di §4.

---

## 1. Metode sweep 15 Des 2026

Query yang dijalankan (web publik, tanpa login):

- `Stellar Hacks Full Orbit DoraHacks submissions December 2026`
- `"Full Orbit" Stellar escrow freelancer hackathon`
- `github "Stellar Hacks" "Full Orbit" 2026`
- `DoraHacks stellar-hacks-full-orbit rules participants builds`
- `"Stellar Hacks: Full Orbit entry" github`
- `"Full Orbit" Stellar Soroban escrow milestone December 2026`
- `KirimLink Fmaulana9 github Stellar freelancer`
- `"stellar-hacks-full-orbit" buidl OR build OR submission`
- `Arisan Orbit Pras454 Stellar Full Orbit December 2026` (tidak menghasilkan update repo; hasil dominan noise)
- `"Stellar Hacks" "Full Orbit" X December 14 2026 build`
- `devgrantsdaily Stellar Hacks Full Orbit Didit W-8BEN eligibility`
- `"built for Stellar Hacks" December 2026 github Soroban`
- `"Full Orbit" Stellar Indonesia freelancer payment link escrow arisan`
- `site:github.com Stellar escrow freelancer Soroban December 2026 hackathon`
- `StrataFlow Stellar milestone escrow hackathon Full Orbit github`

Halaman dibuka/dibuka ulang 15 Des 2026 (~13:22 UTC): KirimLink demo + repo GitHub, StrataFlow, DevGrantsDaily item, HackathonRadar, MoonHub. Fetch teks ke tiga URL resmi DoraHacks dicoba sekali masing-masing dan gagal 405 (tidak diulang).

Keterbatasan yang harus dibaca PM: builds/BUIDL di dalam DoraHacks tidak terlihat tanpa browser live; repo yang belum terindeks mesin pencari tidak akan muncul. "Tidak ditemukan" = tidak terlihat publik per 15 Des, bukan bukti tidak ada.

---

## 2. Lawan per 15 Des 2026

### 2.1 BARU — KirimLink (pesaing langsung terdekat secara pengguna) ⚠️

- Demo: https://fmaulana9.github.io/kirimlink/ (crawl 15 Des 2026 13:22 UTC; search index mencatat crawl ~1 hari sebelumnya)
- Repo: https://github.com/Fmaulana9/kirimlink — publik, **dibuat 2026-12-12T13:43:29Z**, 2 commit, MIT, 0 star/fork saat dibuka 15 Des 2026.
- Deskripsi repo persis: "Stellar payment links for Indonesian freelancers: create a link, get paid in seconds, verified live on-chain. Stellar Hacks: Full Orbit entry." README: "an entry for Stellar Hacks: Full Orbit (DoraHacks), built solo. Everything runs on Stellar testnet."
- Produk: freelancer membuat link invoice (alamat, jumlah, aset XLM/USDC, memo; invoice ter-encode di URL, tanpa akun/backend) → klien bayar via QR SEP-0007 / Freighter / demo payer in-browser (Friendbot) → halaman polling Horizon (amount+asset+memo) dan menampilkan receipt tx hash/ledger/explorer. Ada perbandingan koridor Wise/Western Union dengan angka bertanggal (quote Des 2026, dicek 12 Des 2026) dan live fee dari Horizon `/fee_stats`.
- Bukti testnet bertanggal **12 Des 2026** di README: payment 25 XLM, createAccount 10 XLM, trustline USDC (tx hash + ledger dipublikasikan; tidak disalin di sini, lihat repo).
- Kejujuran status kuat: testnet only, USDC butuh trustline dan demo payer hanya XLM, invoice terlihat siapa pun yang punya link, deteksi payment bisa cocok dengan payment lama bermemo sama, off-ramp rupiah belum selesai.
- Penilaian intel:
  - **Overlap pengguna 100%** (freelancer Indonesia dibayar klien asing), **overlap mekanisme rendah** (payment link sekali bayar vs escrow milestone). KirimLink menyelesaikan "kirim uangnya mahal/lambat"; TitipTuntas menyelesaikan "uangnya ditahan siapa sebelum/sesudah kerja" (ghosting dua arah). Itu dua masalah berbeda dalam koridor yang sama — pitch harus menyatakan ini eksplisit, kalau tidak juri bisa membaca keduanya sebagai "payment untuk freelancer Indonesia" dan memilih yang demo-nya lebih sederhana.
  - Kategori payment link sudah ditandai jenuh di baseline (Olio juara APAC 2026) — KirimLink masuk kategori jenuh itu, tapi eksekusi market-fit-nya rapi (angka koridor bersumber + demo zero-setup ~10 detik). Jangan meremehkan: working product + market fit mereka mudah diverifikasi juri.
  - Kelemahan relatif: tanpa Soroban contract (Horizon + SEP-7 saja), 2 commit, bukti testnet 12 Des = **sebelum** submissions dibuka 14 Des 16.00 UTC — sama seperti Arisan Orbit, mempertaruhkan "only work done during the hackathon" bila tidak ada pengembangan lanjutan dalam jendela. TitipTuntas unggul di kedalaman kontrak (Soroban, terms_hash acceptance, timeout/dispute fallback) asal pitch menyatakannya dalam 2–3 kalimat pertama.
  - Catatan pola: sekarang **tiga** entri publik beraroma Indonesia terlihat (Arisan Orbit, KirimLink, TitipTuntas kita). Cerita Indonesia bukan pembeda tunggal lagi di edisi ini.

### 2.2 Baseline yang masih berdiri (tidak ada update material terindeks 15 Des)

- **Arisan Orbit** (https://github.com/Pras454/arisan-orbit) — status baseline fase 1 tetap rujukan; sweep 15 Des tidak menemukan update publik baru yang terindeks. Kategori arisan/ROSCA tetap diambil lawan.
- **Stellar Policy Pay** (frontend/backend/contracts) — search index 15 Des masih menampilkan crawl ~22 jam sebelumnya dengan isi sama seperti baseline: "Changes made for Stellar Hacks: Full Orbit" (passkey, fee-sponsored vault, Telegram pairing, CCTP views), bukti transfer testnet baseline 28 Nov 2026, fitur Full Orbit baru bukti lokal. Tetap profil kandidat top-5 dan bar code-quality/dokumentasi.

### 2.3 Belum terkonfirmasi sebagai entri — StrataFlow (pantau, jangan hitung)

- https://strataflow-web.vercel.app/ (search crawl ~1 hari sebelum 15 Des 2026; dibuka ulang 15 Des 13:22 UTC)
- Pitch: "Trustless Milestone Escrows on Stellar" untuk freelance/cross-border/grant; deposit-lock → deliver (IPFS proof) → approve-release; timeout refund + arbiter; klaim SEP-10, Soroban v21, Freighter, XLM/USDC SAC.
- **Tidak ada** penyebutan Full Orbit, repo, contract ID, tx hash, atau tanggal di halaman yang ter-fetch. Karena itu: bukan lawan terkonfirmasi. Nilai intelnya satu: frasa generik "trustless milestone escrow for freelance" sudah dipakai publik — pitch TitipTuntas yang hanya berbunyi begitu akan terdengar generik. Pembeda spesifik (accept-before-fund, auto-release anti-ghosting, 14-day dispute fallback, no-admin) wajib di depan.

### 2.4 Incumbent ekosistem yang menguat (bukan entri, tapi konteks juri)

- **Trustless Work**: LumenLoop Weekly Roundup week of Dec 11 2026 (crawl ~1 hari sebelum 15 Des) melaporkan milestone SCF ke-3 tercapai, tranche Build Award **$32.000** terbuka; V2 menambah batch transactions, multi-party roles, dan Circle CCTP (fund escrow Stellar dari chain lain / payout USDC ke chain lain). Artikel Trustless Work 10 Des 2026 "Beyond Stellar: Our Third SCF Milestone and the Road to Multichain Escrow" dan 27 Nov 2026 soal CCTP payout ke tujuh testnet juga terindeks.
- Implikasi: README kita sudah jujur menyebut Trustless Work — itu benar dan jangan dihapus. Tapi jangan bersaing di sumbu "escrow milestone di Stellar" secara generik melawan incumbent terdanai SCF; bersaing di sumbu peer-to-peer link + anti-ghosting contract-enforced + fokus freelancer Indonesia di luar platform + tanpa platform fee/admin.

### 2.5 Kategori yang menguat / sinyal lain

- **Indonesia-spesifik menguat:** Arisan Orbit + KirimLink (+ kita) dalam 2 hari pertama jendela submission. Asumsikan lebih banyak entri Indonesia menyusul (field APAC Indonesia >400 peserta/86 proyek pada Jul 2026, baseline §2.3).
- **Agent wallet/policy tetap ramai secara ekosistem** (Policy Pay di edisi ini; puls3 agent marketplace+escrow, stellar-pay escrowed jobs, dll. terindeks tapi **bukan** dinyatakan entri Full Orbit — tidak dihitung lawan). Kategori jenuh baseline tidak berubah.
- **Promosi resmi berjalan:** DoraHacks newsletter "December, 2026 II" terbit **2026-12-14T06:44:47Z** memuat Full Orbit (Dec 14–29, 2026); post X @sorobanofficial 12 Des 2026 soal Full Orbit tercatat 206 engagements (LunarCrush, updated 14 Des 2026 00:00 UTC). Tidak ditemukan post X/social publik dari peserta lain yang terindeks per 15 Des.
- Tidak ditemukan entri escrow/freelancer/payment Full Orbit terkonfirmasi lain di sweep ini. Kategori jenuh baseline (agent wallet/ZK/payment link/arisan/DeFi/game) **tetap berlaku**, dengan payment link kini terbukti ada entrinya di edisi ini (KirimLink).

### 2.6 Angka peserta/build terbaru (bertanggal)

| Angka | Nilai | Sumber & tanggal |
|---|---|---|
| Participants | **18** | HackathonRadar, crawl ulang 15 Des 2026 13:22 UTC (search index: crawl ~1 hari sebelumnya; angka sama dengan baseline) |
| Est. projects | **1** | HackathonRadar, sama seperti di atas — estimasi agregator, jelas bukan hitungan build DoraHacks |
| Build publik terkonfirmasi terlihat | **3 entri pihak lain** (Arisan Orbit, Stellar Policy Pay, KirimLink) + kita | Sweep publik 15 Des 2026; bukan total submission |
| Angka resmi DoraHacks (registrasi/BUIDL) | **Tidak terakses tanpa login/browser live** | Fetch detail/rules/ideas 405 pada 15 Des 2026 |

Kesimpulan: tidak ada data baru untuk merevisi estimasi baseline **submission final 250–450, lawan efektif 50–90**. Angka 18/1 adalah snapshot awal agregator dan tidak boleh dikutip sebagai ukuran field.

---

## 3. Verifikasi rules: status per butir

### 3.1 Percobaan akses resmi 15 Des 2026

Fetch teks langsung (tanpa login) ke tiga URL resmi — semuanya gagal **HTTP 405** pada 15 Des 2026, sama seperti baseline:

- https://dorahacks.io/hackathon/stellar-hacks-full-orbit/detail → 405
- https://dorahacks.io/hackathon/stellar-hacks-full-orbit/rules → 405
- https://dorahacks.io/hackathon/stellar-hacks-full-orbit/ideas → 405

Jadi **tidak ada butir yang naik kelas menjadi terverifikasi-dari-sumber-resmi-langsung** pada update ini. Tingkat bukti baseline dipertahankan: [RESMI-REPRO] = teks detail resmi direproduksi identik oleh mirror; [AGREGATOR] = ringkasan terstruktur agregator; [TIDAK DITEMUKAN] = tidak ada di sumber terakses.

Mirror/agregator dibuka ulang 15 Des 2026 13:22 UTC dan isinya konsisten dengan baseline: MoonHub (events metadata 2026-12-14T16:00:00+00:00 → 2026-12-29T20:00:00+00:00), HackathonRadar (events 2026-12-10T16:00:00Z → 2026-12-29T20:00:00Z), DevGrantsDaily item 2026-12-11. LumenLoop events (crawl ~3 jam sebelum sweep): pre-registration 10 Des 16:00 UTC, submissions 14 Des 16:00 UTC – 29 Des 20:00 UTC. Rise In (crawl ~4 jam sebelum sweep) masih menulis akhir 29 Des 20:59:59 UTC — konflik agregator lama, tetap pakai yang konservatif.

### 3.2 Status per butir

| Butir | Isi yang berlaku untuk perencanaan | Status bukti per 15 Des 2026 |
|---|---|---|
| Deadline submission | **29 Des 2026, 20.00 UTC** (= 30 Des 03.00 WIB); target internal 28 Des aman | [RESMI-REPRO] tanggal 29 Des di teks detail; jam 20:00 UTC konsisten MoonHub/HackathonRadar/LumenLoop. Jam persis di halaman resmi belum terverifikasi langsung |
| Submissions dibuka | 14 Des 2026, 16.00 UTC | [RESMI-REPRO] + metadata mirror + LumenLoop |
| Pool & pembagian | $10.000 XLM, top 10: 3.000/2.000/1.250/1.000/750/400×5 | [RESMI-REPRO], konsisten semua mirror yang dibuka ulang |
| Format submission | Repo open-source publik + README (apa/untuk siapa/cara run, jujur soal unfinished) + sesuatu berjalan di Stellar testnet/mainnet dengan contract ID/tx hash + run instructions satu command (README "How to run" atau AGENTS.md), live link diterima | [RESMI-REPRO] |
| Video demo | **Opsional**, tanpa format/durasi wajib yang ditemukan | [RESMI-REPRO] "A demo video is optional" |
| Kriteria juri | Working product 30, Innovation 25, Market fit 25, Code quality 20; hanya kerja selama hackathon dinilai; yang tidak bisa dikonfirmasi juri = tidak dikerjakan; tie → Working product lebih tinggi; gaming = diskualifikasi | [RESMI-REPRO] |
| Eligibilitas umur | Individu & tim 18+ dan legal age di tempat tinggal | [AGREGATOR] DevGrantsDaily (listing; item page yang dibuka ulang tidak memuat baris umur) |
| Eligibilitas Indonesia | Worldwide; Indonesia tidak disebut terlarang di sumber mana pun yang terakses | [AGREGATOR]; daftar negara sanksi/terlarang persis [TIDAK DITEMUKAN] — wajib cek rules resmi |
| KYC pemenang | Payee proyek pemenang: ID + selfie check via **Didit**, kirim **W-9 atau W-8BEN dalam 14 hari** (jalur Indonesia non-US: W-8BEN) | [AGREGATOR] DevGrantsDaily item page, dibuka ulang 15 Des 2026 — masih satu-satunya sumber; belum dari rules resmi |
| Payout | XLM kurs pasar hari pembayaran; satu hadiah per proyek; eligible <10 → hadiah sisa tidak diberikan | [AGREGATOR] DevGrantsDaily |
| Kepemilikan/lisensi | Peserta mempertahankan proyek, pilih lisensi sendiri | [AGREGATOR] DevGrantsDaily |
| Multi-entry (satu orang/tim >1 proyek) | — | [TIDAK DITEMUKAN]. Jangan multi-entry sebelum verifikasi rules |
| Ukuran tim | Individu & tim disebut eligible; batas anggota — | [TIDAK DITEMUKAN] untuk batasnya |
| Klausul AI | Tidak ditemukan larangan; sinyal ramah-AI di teks resmi (AGENTS.md diakui, Stellar CLI untuk AI agent, Stellar Skills/Raven MCP di mixtape) | Sinyal [RESMI-REPRO]; klausul AI persis di rules [TIDAK DITEMUKAN] |
| Branding/trademark | — | [TIDAK DITEMUKAN]; tetap hindari kesan endorsement SDF/Stellar |
| Biaya masuk | Gratis | [AGREGATOR] (Eventbrite $0; konsisten baseline) |
| Isi tab Ideas/Resources | Ada tab Ideas (mild→wild) dan Resources menurut teks detail | Isi persis [TIDAK DITEMUKAN] (405) |
| Field form submission DoraHacks (pertanyaan wajib, format link, dll.) | — | [TIDAK DITEMUKAN] tanpa browser live |
| Timeline judging/pengumuman pemenang, identitas juri | — | [TIDAK DITEMUKAN] |

### 3.3 Wajib browser-live pra-submit (tidak berkurang dari baseline)

PM/browser live wajib membuka halaman resmi DoraHacks (detail + rules + ideas + resources + form submission) sebelum submit 28 Des dan memverifikasi persis:

1. Jam deadline persis + timezone yang ditampilkan resmi (konfirmasi 29 Des 20.00 UTC).
2. Daftar negara terlarang/sanksi — pastikan Indonesia eligible.
3. Batas umur persis, ukuran tim, multi-entry.
4. KYC Didit + W-8BEN: siapa payee-nya, tenggat 14 hari dari apa, dokumen apa.
5. Klausul AI, branding/trademark, kepemilikan/lisensi.
6. Field wajib form submission (repo, demo link, video, contract ID/tx, pertanyaan tambahan) dan apakah video benar-benar opsional di form.
7. Isi tab Ideas — pastikan konsep kita tidak menabrak ide saran resmi secara generik, dan catat bila ada ide escrow/freelancer yang disarankan resmi (bisa jadi bahan pitch).
8. Jumlah build/participants yang tampil di halaman hackathon saat itu (angka bertanggal untuk intel berikutnya).

Sampai verifikasi itu dilakukan, semua butir [AGREGATOR]/[TIDAK DITEMUKAN] di atas tidak boleh dinyatakan sebagai aturan resmi.

---

## 4. Rekomendasi pitch README (usulan teks persis, PM yang memutuskan)

### 4.1 Vonis posisi

Posisi inti **tidak perlu diganti**: escrow milestone peer-to-peer untuk freelancer Indonesia di luar platform, Soroban testnet, anti-ghosting dua arah. Yang perlu disesuaikan adalah **urutan dan ketajaman pembeda**, karena per 15 Des:

- KirimLink mengambil narasi "freelancer Indonesia dibayar klien asing, cepat & murah" dengan demo yang sangat mudah diverifikasi. Bila README kita membuka dengan narasi koridor/biaya, kita terdengar seperti versi rumit dari KirimLink.
- StrataFlow + Trustless Work membuat frasa "trustless milestone escrow" generik.
- README saat ini sudah punya bahan pembeda yang benar (accept-on-chain sebelum fund, claim_timeout, refund_expired, arbiter split, 14-day 50/50 fallback, no admin/pause/withdraw/setters, honest positioning vs Trustless Work) — tapi pembeda itu tersebar di tengah; dua kalimat pertama masih generik ("Milestone escrow for Indonesian freelancers who work outside platforms").

Rekomendasi: pertajam kalimat pembuka + tambah satu paragraf pembeda eksplisit melawan payment link (tanpa menyebut nama KirimLink — jangan menyebut lawan hackathon by name di README; cukup kategori "payment links") dan pertahankan penyebutan Trustless Work yang sudah ada. Jangan klaim: pertama, mainnet, USDC end-to-end (belum smoked), multisig, off-ramp rupiah, atau angka pasar yang tidak kita verifikasi sendiri. Bila PM ingin angka koridor, ambil dari sumber primer dan beri tanggal — jangan menyalin angka KirimLink.

### 4.2 Usulan teks persis — kalimat pembuka (ganti baris deskripsi di bawah judul)

> TitipTuntas is anti-ghosting milestone escrow for Indonesian freelancers who work outside platforms: the client locks funds in a Soroban contract on Stellar testnet, the freelancer accepts the exact terms on-chain before any money moves, and the contract — not a platform, and not either party's goodwill — releases each milestone, auto-releases when a client goes silent past the review window, refunds when a freelancer misses a deadline, and splits disputes by a pre-agreed fallback if the arbiter never shows up.

### 4.3 Usulan teks persis — paragraf pembeda (sisipkan setelah "How it works", sebelum/ menggantikan sebagian "Honest positioning")

> A payment link solves getting money across the border; it does not solve who holds the money while the work is being done. Outside platforms, that gap is where Indonesian freelancers get ghosted after delivery and clients get ghosted after paying upfront. TitipTuntas closes that gap with a contract neither side controls: funding before on-chain term acceptance is rejected, silence has a deadline on both sides, and no admin key can pause, withdraw, or rewrite the token allowlist after deploy.
>
> Honest positioning: escrow milestone products already exist on Stellar (e.g. Trustless Work), and payment links for Indonesian freelancers already exist too. TitipTuntas does not claim to be first at either. The difference is the peer-to-peer link flow with on-chain term acceptance, contract-enforced auto-release and dispute fallback, no platform fee, and a focus on Indonesian freelancers outside platforms.

(Catatan untuk PM: paragraf kedua mempertahankan kalimat honest-positioning yang sudah ada di README, hanya menambah pengakuan payment link. Bila PM menilai menyebut kategori payment link terlalu defensif, kalimat pertama paragraf kedua bisa dipotong tanpa merusak sisanya.)

### 4.4 Yang tidak usah diubah

- Status honest + contract ID + explorer + WASM hash + allowlist + batas USDC: sudah sesuai format yang dihargai juri ("honest work-in-progress", bukti verifikasi di depan).
- "Try it in 60 seconds (judges, no wallet)": pertahankan; itu jawaban langsung atas demo zero-setup KirimLink. Pastikan escrow contoh 0/1 tetap hidup di testnet sampai penjurian selesai.
- Jangan tambah klaim mixtape dua-track yang tidak benar-benar dipakai kode; juri memeriksa klaim di kode (baseline §2.3).

---

## 5. Tindak lanjut yang disarankan untuk PM

1. Putuskan adopsi teks §4.2–4.3 (atau versi potongnya) — Intel tidak mengedit README.
2. Jadwalkan verifikasi browser-live rules resmi (§3.3) jauh sebelum 28 Des, bukan di hari submit; siapkan identitas + jalur W-8BEN sejak awal.
3. Pantau ulang lawan ±22 & ±27 Des (builds DoraHacks via browser live + GitHub/web): KirimLink/Arisan Orbit apakah menambah kerja dalam jendela, StrataFlow apakah muncul sebagai entri, entri escrow/freelancer baru, angka participants/build bertanggal.
4. Jaga bukti "work during hackathon": commit history dalam jendela 14–29 Des + bagian delta eksplisit di README/submission, meniru pola Stellar Policy Pay.

---

## 6. Daftar sumber update ini (akses 15 Des 2026 kecuali disebut lain)

Resmi (fetch gagal 405, 15 Des 2026):
- https://dorahacks.io/hackathon/stellar-hacks-full-orbit/detail
- https://dorahacks.io/hackathon/stellar-hacks-full-orbit/rules
- https://dorahacks.io/hackathon/stellar-hacks-full-orbit/ideas

Mirror/agregator (dibuka ulang 15 Des 2026 13:22 UTC):
- https://moonhub.tools/hackathons/stellar-hacks-full-orbit-3e3e1efdf3fc
- https://www.hackathonradar.com/database/hackathon/stellar-hacks-full-orbit-2026 (18 participants, est. 1 project)
- https://devgrantsdaily.com/items/2026-12-11-stellar-hacks-full-orbit/ (Didit/W-8BEN, payout, ownership)
- https://lumenloop.com/events (crawl ~3 jam sebelum sweep 15 Des; jadwal 10/14/29 Des)
- https://www.risein.com/programs/stellar-hacks-full-orbit (crawl ~4 jam sebelum sweep; akhir 20:59:59 UTC — konflik, tidak dipakai)
- https://hidorahacks.medium.com/dorahacks-hackathon-newsletter-december-2026-ii-67f850a782a9 (terbit 2026-12-14T06:44:47Z)

Lawan & konteks:
- https://fmaulana9.github.io/kirimlink/ (demo; crawl 15 Des 2026 13:22 UTC)
- https://github.com/Fmaulana9/kirimlink (repo dibuat 2026-12-12T13:43:29Z; bukti testnet 12 Des 2026)
- https://strataflow-web.vercel.app/ (crawl search ~14 Des 2026; dibuka 15 Des 2026; tanpa penyebutan Full Orbit)
- https://github.com/Stellar-Policy-Pay/frontend (crawl search ~22 jam sebelum 15 Des 2026; isi sama baseline)
- https://lumenloop.com/news/stellar-weekly-roundup-week-dec-11-2026 (Trustless Work milestone SCF ke-3/$32.000 + V2 CCTP; jadwal Full Orbit)
- Baseline: `docs/intel-aturan-lawan.md` (Arisan Orbit, Stellar Policy Pay, kategori jenuh, estimasi 50–90)
