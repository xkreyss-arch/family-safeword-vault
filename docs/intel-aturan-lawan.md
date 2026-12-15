# Intel Aturan & Lawan — Stellar Hacks: Full Orbit

**Divisi:** Intel Aturan & Lawan · **Untuk:** PM · **Tanggal akses semua sumber: 15 Desember 2026 (WIB)**
**Batasan kerja:** tanpa belanja, tanpa menghubungi pihak luar, tanpa kontak pribadi user di output.

---

## 0. Metode & status verifikasi (baca dulu)

- Halaman resmi: detail `https://dorahacks.io/hackathon/stellar-hacks-full-orbit/detail`, rules `https://dorahacks.io/hackathon/stellar-hacks-full-orbit/rules`, ideas `https://dorahacks.io/hackathon/stellar-hacks-full-orbit/ideas`. Ketiga URL ini muncul verbatim di teks resmi yang direproduksi mirror (lihat §1) dan di Eventbrite.
- **Fetch teks langsung ke DoraHacks gagal HTTP 405 pada 15 Des 2026** (tiga percobaan: detail/rules/ideas). Karena itu dokumen ini membedakan tiga tingkat bukti:
  - **[RESMI-REPRO]** = teks halaman detail resmi yang direproduksi kata-per-kata oleh ≥2 mirror independen (MoonHub, Rise In, HackathonRadar) dengan isi identik. Ini bukti terkuat yang tersedia tanpa browser live.
  - **[AGREGATOR]** = ringkasan terstruktur DevGrantsDaily/LumenLoop/HackathonRadar yang tampaknya mem-parse halaman rules resmi (memuat detail yang tidak ada di halaman detail, mis. Didit/W-8BEN). Konsisten antar-sumber, tapi **belum terverifikasi dari rules resmi langsung**.
  - **[TIDAK DITEMUKAN]** = tidak ada di sumber yang bisa diakses; jangan diasumsikan.
- Tidak ditemukan pengumuman Full Orbit di stellar.org/SDF lewat pencarian 15 Des 2026; penyelenggara disebut "Stellar Development Foundation / Build on Stellar (hosted on DoraHacks)" oleh agregator. **PM wajib verifikasi rules resmi via browser live sebelum submit** (khususnya §2.6 yang masih [AGREGATOR]/[TIDAK DITEMUKAN]).

---

## 1. Aturan resmi

### 1.1 Jadwal persis

| Milestone | Waktu | WIB | Bukti |
|---|---|---|---|
| Pre-registration dibuka | 10 Des 2026, 16.00 UTC | 10 Des 23.00 WIB | [AGREGATOR] LumenLoop |
| Submissions dibuka | 14 Des 2026, 16.00 UTC | 14 Des 23.00 WIB | [RESMI-REPRO] "Submissions Open: December 14, 2026"; jam dari mirror metadata 2026-12-14T16:00:00+00:00 |
| **Deadline submission** | **29 Des 2026, 20.00 UTC** | **30 Des 2026, 03.00 WIB** | [RESMI-REPRO] "Submission Deadline: December 29, 2026"; jam 20:00 UTC konsisten di MoonHub/LumenLoop/HackathonRadar |
| Pengumuman pemenang / judging selesai | — | — | [TIDAK DITEMUKAN] |

- Target internal submit 28 Des 2026 memberi margin ≥1 hari dari deadline resmi — aman.
- Catatan konflik agregator: Rise In menulis rentang berakhir 29 Des 20:59:59 UTC, Web3Voyager 22:00 UTC, Eventbrite 11–30 Des (zona CST). **Pakai yang paling konservatif & konsisten: 29 Des 20.00 UTC.** Jangan pernah mengandalkan jam agregator yang lebih longgar.
- Sumber: https://moonhub.tools/hackathons/stellar-hacks-full-orbit-3e3e1efdf3fc · https://lumenloop.com/events/stellar-hacks-full-orbit · https://www.risein.com/programs/stellar-hacks-full-orbit (akses 15 Des 2026)

### 1.2 Pool & pembagian hadiah [RESMI-REPRO]

Total **$10.000, dibayar dalam XLM**, untuk **top 10**:

| Peringkat | Hadiah |
|---|---|
| 1 | $3.000 |
| 2 | $2.000 |
| 3 | $1.250 |
| 4 | $1.000 |
| 5 | $750 |
| 6–10 | $400 masing-masing |

Jumlah = 3.000+2.000+1.250+1.000+750+5×400 = $10.000 ✓.
Detail tambahan [AGREGATOR, DevGrantsDaily]: XLM pada kurs pasar hari pembayaran; satu hadiah per proyek; bila proyek eligible <10, hadiah sisa tidak diberikan; peserta mempertahankan kepemilikan proyek dan memilih lisensinya sendiri.
Sumber: https://moonhub.tools/hackathons/stellar-hacks-full-orbit-3e3e1efdf3fc · https://devgrantsdaily.com/items/2026-12-11-stellar-hacks-full-orbit/ (akses 15 Des 2026)

### 1.3 Tema [RESMI-REPRO]

- "The 2026 Year in Review Hackathon", edisi terakhir Stellar Hacks 2026, **wide open: no required theme, no required tech**.
- Yang disarankan: bangun apa pun di Stellar (payments app, DeFi tool, agent, game, developer tooling) atau **menghubungkan dua track dari "The '26 Mixtape"** — ini satu-satunya petunjuk arah eksplisit dari penyelenggara.
- Mixtape 2026 (konteks inovasi yang dihargai): 6 protocol upgrade (X-Ray, Yardstick, Zipper, Adapter, Protocol 29, Bell — ZK-friendly crypto, delegated auth smart account, ledger lebih cepat, verifikasi signature post-quantum); RWA >$5B (SAFO, SWEEP, JQQQ); stablecoin baru (USDT0, USDe, MGUSD, YLDS + USDC/EURC/PYUSD); cross-chain live (Axelar, Circle CCTP, LayerZero); agent payments x402 & MPP mainnet + Stellar CLI untuk AI agent; privacy (Confidential Tokens teraudit, Stellar Private Payments preview, verifier Noir & RISC Zero); oracle baru (RedStone, Pyth, Chainlink + Reflector); DeFi baru (Curve, Sushi, AXIS, Zenex, Templar, Blend v2.1); tooling (Smart Account Kit, OpenZeppelin Contracts v0.8, Stellar Registry, Scaffold Stellar, Stellar Skills, Raven MCP); Freighter→Varial, MetaMask menjadikan Stellar network default.
- Tab Ideas resmi ada (mild→wild) tapi isinya tidak bisa di-fetch (405) — PM cek via browser live; konsep kita jangan menabrak ide yang disarankan resmi secara generik.
Sumber: https://moonhub.tools/hackathons/stellar-hacks-full-orbit-3e3e1efdf3fc (akses 15 Des 2026)

### 1.4 Syarat submission [RESMI-REPRO]

Persis tiga syarat, "requirements light":

1. **Open-source repo publik** (GitHub/GitLab/Bitbucket) dengan full source code + README jelas: apa fungsinya, untuk siapa, cara menjalankan. Bila ada yang belum selesai/mocked, **nyatakan terus terang** — "honest work-in-progress" lebih dihargai daripada "polished mystery".
2. **Sesuatu yang berjalan di Stellar** — **testnet atau mainnet, bebas pilih**. Sertakan **contract ID atau beberapa transaction hash** agar juri bisa verifikasi.
3. **Instruksi run yang jelas** — juri akan clone & run: setup steps, environment variables (tanpa secret), dan **satu command** untuk memulai demo, di bagian "How to run" README atau file AGENTS.md. Live link juga diterima. **Video demo opsional** (tidak ada format/durasi yang diwajibkan).

Implikasi operasional:
- Testnet cukup — **tidak perlu belanja/mainnet** (selaras batasan user).
- Video opsional ≠ tidak berguna: buat video pendek tetap, tapi jangan korbankan working product demi video.
- AGENTS.md disebut eksplisit sebagai tempat instruksi run — sinyal juri/penyelenggara ramah workflow AI agent.
Sumber: https://moonhub.tools/hackathons/stellar-hacks-full-orbit-3e3e1efdf3fc · https://www.hackathonradar.com/database/hackathon/stellar-hacks-full-orbit-2026 (akses 15 Des 2026)

### 1.5 Kriteria juri persis + bobot [RESMI-REPRO]

Skor /100, empat pertanyaan. "What actually runs counts for more than what's claimed, and **only work done during the hackathon is scored**."

| Kriteria | Bobot | Pertanyaan persis |
|---|---|---|
| Working product | **30** | Does it build, run and do what your README says? |
| Innovation | **25** | Is this new for Stellar, or a real twist on a known idea? |
| Market fit | **25** | Who is it for, and would they actually use it? |
| Code quality | **20** | Would another developer trust it and build on it? |

Aturan penjurian lain [RESMI-REPRO]:
- "Anything the judges can't confirm counts as not done" — klaim tanpa bukti = 0 untuk bagian itu. Kejujuran status wajib.
- Seri (tie) dimenangkan skor Working product lebih tinggi.
- "Any attempt to game the judging disqualifies the project."
- Hanya kerja selama hackathon yang dinilai → proyek lama boleh jadi basis hanya bila bagian barunya jelas & dominan; dokumentasikan "changes made during hackathon" + commit history dalam jendela 14–29 Des. (Lihat contoh lawan Stellar Policy Pay §3.2 yang melakukan persis ini.)
Sumber: https://moonhub.tools/hackathons/stellar-hacks-full-orbit-3e3e1efdf3fc (akses 15 Des 2026)

### 1.6 Eligibilitas, KYC, payout, larangan — status bukti campuran

| Topik | Isi | Status |
|---|---|---|
| Umur | Individu & tim berusia **18+ dan legal age** di tempat tinggalnya | [AGREGATOR] DevGrantsDaily |
| Geografi | **Worldwide**; tidak ada pengecualian Indonesia yang ditemukan | [AGREGATOR] — Indonesia tidak disebut terlarang di sumber mana pun; tapi daftar negara sanksi persis [TIDAK DITEMUKAN], verifikasi di rules resmi |
| KYC pemenang | Payee tiap proyek pemenang lulus **ID + selfie check via Didit** dan mengirim **W-9 atau W-8BEN dalam 14 hari** | [AGREGATOR] DevGrantsDaily. Untuk peserta Indonesia non-US: jalur W-8BEN. Siapkan dokumen identitas sejak awal; jangan tunggu menang. |
| Payout | XLM kurs pasar hari pembayaran; satu hadiah per proyek | [AGREGATOR] |
| Kepemilikan | Peserta mempertahankan proyek, pilih lisensi sendiri | [AGREGATOR] |
| AI | **Tidak ditemukan larangan AI.** Sebaliknya: AGENTS.md diakui resmi, Stellar CLI "commands built for AI agents", Stellar Skills & Raven MCP dipromosikan di mixtape | [RESMI-REPRO] untuk sinyal ramah-AI; klausul AI persis di rules [TIDAK DITEMUKAN] |
| Proyek lama | Hanya kerja selama hackathon yang dinilai (lihat §1.5) | [RESMI-REPRO] |
| Multi-entry | Satu hadiah per proyek; apakah satu orang/tim boleh submit >1 proyek: [TIDAK DITEMUKAN] | Jangan multi-entry sebelum verifikasi rules |
| Ukuran tim | [TIDAK DITEMUKAN] (individu & tim sama-sama disebut eligible) | — |
| Branding/trademark | [TIDAK DITEMUKAN] | Hindari logo/nama Stellar/SDF seolah endorsement; pakai "Built for Stellar Hacks: Full Orbit" saja |
| Biaya masuk | Gratis (Eventbrite ticket $0; Web3Voyager "participation is free") | [AGREGATOR] |
| Proses judging (siapa juri, timeline, demo day) | [TIDAK DITEMUKAN] selain rubrik §1.5 | — |
| Support resmi | Telegram group + Stellar Dev Discord; peringatan scam DM (tim tidak pernah DM minta keys/seed/payment) | [RESMI-REPRO] — kita tidak menghubungi pihak luar sesuai batasan user |

Sumber: https://devgrantsdaily.com/items/2026-12-11-stellar-hacks-full-orbit/ · https://moonhub.tools/hackathons/stellar-hacks-full-orbit-3e3e1efdf3fc (akses 15 Des 2026)

---

## 2. Audit lawan

### 2.1 Sinyal peserta edisi ini (per 15 Des, hari ke-1 submission)

- HackathonRadar mencatat **18 participants, estimasi 1 proyek** — snapshot sangat awal (crawl ~1 hari lalu, sebelum/saat submission dibuka), **bukan angka final**. Jangan pakai sebagai estimasi lawan. https://www.hackathonradar.com/database/hackathon/stellar-hacks-full-orbit-2026
- Builds publik di DoraHacks tidak bisa diakses via fetch teks (405) — audit lawan edisi ini dilakukan via GitHub/web publik.
- Dua proyek publik yang sudah terlihat & eksplisit "for Full Orbit" (detail §2.2). Keduanya sudah punya bukti testnet **sebelum** jendela submission dibuka — standar kecepatan lawan tinggi, dan keduanya mempertaruhkan penilaian "only work done during the hackathon".

### 2.2 Lawan terlihat edisi ini

**A. Arisan Orbit** — https://github.com/Pras454/arisan-orbit (akses 15 Des 2026)
- Rotating savings circle (arisan) trustless: Soroban contract custody kontribusi, pot rilis hanya bila semua berkontribusi; force-release pot pendek setelah deadline + catat shortfall; urutan payout eksplisit divalidasi kontrak.
- Status: repo dibuat 13 Des 2026, 20 commit; kontrak **sudah deploy testnet 12 Des** dengan siklus penuh terbukti on-chain (init→contribute×2→payout 20 XLM), contract ID + semua tx hash dipublikasikan; web demo simulasi lokal + logic tests zero-dependency; README jujur soal yang belum ter-wire (demo belum connect wallet ke kontrak).
- Penilaian intel: market fit Indonesia sangat kuat & spesifik, working product terbukti, README teladan (honest status table + testnet evidence). Kelemahan: inovasi moderat (ROSCA on-chain bukan baru), demo belum terhubung kontrak, deploy sebelum jendela resmi bisa mengurangi skor "work during hackathon" bila tidak ada pengembangan lanjutan 14–29 Des.
- **Pelajaran: kategori "arisan/ROSCA Indonesia" sudah diambil lawan dengan bukti on-chain. Jangan masuk kategori yang sama.**

**B. Stellar Policy Pay** — https://github.com/Stellar-Policy-Pay/frontend (+ backend/contracts) (akses 15 Des 2026)
- Vault USDC per AI agent dengan spending policy di kontrak (allowlist penerima, cap per-payment/weekly/lifetime, expiry, mandate tertulis), review GenLayer, receipt Stellar, x402 merchant authorization, MCP/REST API untuk agent.
- Status: basis proyek dari 28 Nov 2026 (pre-hackathon, transfer testnet USDC terbukti 28 Nov); untuk Full Orbit menambah passkey registration, fee-sponsored vault actions, Telegram pairing, CCTP funding/withdrawal views; README memisahkan eksplisit "Changes made for Stellar Hacks: Full Orbit" vs baseline; ada Playwright e2e, vitest coverage, CI, MIT.
- Penilaian intel: ini profil **kandidat top-5**: menghubungkan banyak track mixtape (agent payments x402 + CCTP cross-chain + passkey/smart account + fee sponsorship), code quality tinggi, dokumentasi verifikasi rapi. Kelemahan: kompleksitas tinggi (clone-run butuh 3 repo + MongoDB + GenLayer), sebagian fitur Full Orbit baru bukti lokal.
- **Pelajaran: lawan terkuat adalah proyek lama yang di-upgrade dalam jendela + multi-track. Standar code quality & dokumentasi verifikasi mereka adalah bar yang harus dilewati.**

### 2.3 Standar pemenang edisi sebelumnya

**Stellar Hacks: Agents (30 Mar–13 Apr 2026, x402/MPP)** — pool $7.500–$10.000 (sumber berbeda), 5 pemenang.
- Skala: **591 hackers, 288 submissions** — disebut SDF hackathon terbesar dalam sejarah Stellar saat itu (laporan Q1 2026 SDF via LumenLoop). https://lumenloop.com/knowledge/sdf-first-agentic-payments-hackathon-drew-591-hackers-288-AaIu3CkRehKNzHlOIgHBGw
- Lima pemenang: **Cards402** (SDK+CLI+MCP server: terbitkan virtual Visa card untuk agent setelah bayar USDC/XLM), **CleverCon** (marketplace & orchestrator: pecah tugas, hire specialist agent, bayar via x402/MPP, testnet), **RenderGate**, **x402 MCP Stellar Template**, **TollPay**. https://github.com/trionlabs/awesome-stellar-ai/blob/HEAD/README.md
- Pola pemenang: infrastruktur agent yang **bisa dipakai developer lain** (SDK/CLI/MCP/template), bukan demo sekali pakai; pembayaran agent nyata end-to-end.
- Catatan: Ash Francis menang 3× Stellar Hacks (Splicers, Chickens, Cards402) — ada repeat-winner berpengalaman di field. https://lumenloop.com/media?format=space&cursor=WyIyMDI2LTEyLTEzVDAwOjEyOjQ3LjY0NVoiLCIyMDI2LTA1LTI2VDAwOjAwOjAwKzAwOjAwIiwiMDFhMWRhNGItOTJhMy03NzNlLTk4NzktNWRlZGRlYTkwM2RlIiwiNmYwNjg2NDgxMDE4MjU0ZSJd

**Stellar Hacks: Real-World ZK (Jun 2026)** — pool $10.000, 5 pemenang ($5.000/$2.000/$1.250/$1.000/$750).
- Skala: **747 builders, 387 submissions** (angka SDF di Meridian 2026 via LumenLoop). https://lumenloop.com/media/climbing-leaderboard-inside-stellar-developer-surge
- Contoh proyek kuat: **Veil** (compliant private payroll; reviewer SDF menjalankan quickstart end-to-end, generate proof baru, menjalankan contract tests, memuji auditor view-key, merekomendasikan SCF — dan Veil lolos SCF). https://lumenloop.com/funding/recjDGRxLRIPs1loz
- Pola jenuh ZK terlihat jelas: payroll privat berulang (Zebra, ZeroWage, Veil), privacy pool patuh-regulasi (Shroud), invoice settlement rahasia (Obscura), proof-of-reserves (Crisp), sealed-bid (Sotto) — satu builder bahkan mengirim lima produk ZK on-chain dalam satu edisi. https://zebra.edycu.dev/pitch.html · https://github.com/zerowage-protocol/ZeroWage/blob/HEAD/README.md
- **Pelajaran terpenting: juri SDF benar-benar clone, run quickstart, generate proof, dan menjalankan test.** Working product 30 poin itu literal.

**Stellar Hacks: ZK Gaming (9–23 Feb 2026)** — pool $10.000, wajib testnet + front-end + video demo. Contoh standar: zkBattleship (331 commit/17 hari, UltraHonk verifier custom, PvP WebSocket, live testnet). https://dev.to/olivmath/logbook-zk-battleship-part-1-2fi5

**Stellar Hacks: KALE × Reflector (2025)** — pemenang 1: xbid.ai (multi-LLM agent + data pipeline Reflector oracle, lalu rilis MCP server). https://blog.xbid.ai/posts/xbid-ai-first-place-stellar-hackathon/

**Konteks Indonesia (APAC Stellar Hackathon, Rise In × SDF, Jul 2026)** — bukan Stellar Hacks, tapi menunjukkan kedalaman field Indonesia: leg Indonesia **>400 peserta, 86 proyek**, penjurian seminggu dengan verifikasi klaim di kode. Pemenang Indonesia: **Olio** (private USDC payment link/QR untuk freelancer, juara 1 Payments) dan **Celengan** (smart payment splitter, juara 1 DeFi, $8.000). https://lumenloop.com/knowledge/stellar-indonesia-took-week-judge-86-hackathon-submissions-AaJHM-mofuy5-x75KudX6w · https://uniska-bjm.ac.id/?p=16265
- Implikasi: builder Indonesia kuat & banyak; konsep "payment link/QR privat" dan "payment splitter" sudah dimenangkan orang Indonesia tahun ini — jenuh untuk ditiru. Catatan ekosistem: ZK privacy wallet kini disebut chapter Indonesia sendiri sudah terlalu banyak. https://lumenloop.com/knowledge/stellar-indonesia-chapter-said-instaward-fill-current-AaJFElCdeBadiih202xfqQ

### 2.4 Kategori jenuh (hindari kecuali twist nyata)

1. **Agent wallet / spending policy / x402-MPP marketplace** — 288 submission di edisi Agents, 5 pemenang infrastruktur, dan Policy Pay sudah masuk Full Orbit dengan versi matang. Masuk hanya dengan sudut yang belum ada.
2. **ZK privacy payroll / privacy pool / privacy wallet** — 387 submission edisi ZK, payroll privat ≥3 proyek, privacy wallet dinyatakan jenuh oleh chapter Indonesia.
3. **Payment link/QR stablecoin & payment splitter** — sudah dimenangkan Olio & Celengan (APAC) tahun ini.
4. **Arisan/ROSCA** — sudah diambil Arisan Orbit di edisi ini dengan bukti on-chain.
5. **DeFi yield vault generik / DEX clone** — ekosistem sudah punya Blend v2.1, Curve, Sushi, AXIS, Zenex, Templar; inovasi sulit diklaim.
6. **Game ZK generik (battleship/poker)** — edisi ZK Gaming sudah memanen pola ini.

### 2.5 Estimasi lawan efektif untuk top 10 (metode eksplisit, bukan angka resmi)

Tidak ada angka resmi peserta/submission Full Orbit per 15 Des selain snapshot awal 18 participants (tidak representatif). Estimasi dibangun dari edisi pembanding:

**Langkah 1 — estimasi submission final.**
- Pembanding: Agents (tema sempit x402/MPP, ~14 hari, top-5) = 288 submission; Real-World ZK (tema sempit ZK, ~15 hari, top-5) = 387 submission.
- Faktor Full Orbit: tema terbuka (memperluas funnel, +), top-10 bukan top-5 (insentif ekor lebih besar, +), jendela submission 15,2 hari (setara), pool sama $10k (netral), periode 14–29 Des musim liburan akhir tahun (menekan, −), edisi penutup tahun dengan promosi mixtape (netral/+).
- Estimasi submission final: **250–450, titik tengah ±350**. Ini estimasi intel, bukan data resmi.

**Langkah 2 — fraksi "efektif" (mampu bersaing top-10).**
- Definisi efektif: working product terverifikasi on-chain + README/run instructions lolos clone-run juri + konsep tidak generik. Dari pola edisi ZK (satu builder = 5 produk; banyak submission tidak selesai) dan syarat "judges can't confirm = not done", diasumsikan **15–25%** submission memenuhi definisi ini.
- Lawan efektif: 350 × 15–25% ≈ **50–90 proyek**, titik tengah **±65 proyek** yang benar-benar bersaing untuk 10 slot. Rentang penuh sensitivitas: 250×15%=38 sampai 450×25%=113.

**Langkah 3 — implikasi ambang.**
- Top-10 dari ±350 submission = **persentil ~97** (10/350). Dari ±65 lawan efektif, harus mengalahkan ~85% lawan serius.
- Karena tie-break = Working product dan bobot terbesar 30, ambang praktisnya: **clone-run mulus satu command + bukti tx testnet + kejujuran status** adalah syarat masuk; pembeda top-10 vs #11–30 adalah Innovation+Market fit (50 poin gabungan) — konsep spesifik-pengguna yang belum jenuh.
- Dua lawan terlihat (§2.2) sudah berada di level efektif sejak hari ke-1; asumsikan ≥10 lawan selevel Policy Pay akan muncul dari repeat-winner & proyek lama yang di-upgrade.

---

## 3. Celah konsep (untuk Divisi Konsep & PM)

Berdasarkan rubrik + kejenuhan + petunjuk resmi "connect two tracks from the mixtape":

1. **Dua-track yang belum jenuh:** oracle baru (RedStone/Pyth/Chainlink) × RWA/stablecoin untuk kasus non-DeFi; cross-chain (CCTP/Axelar/LayerZero) × kepatuhan/provenance; smart-account delegated auth × pengguna non-crypto (keluarga/UMKM/koperasi) tanpa seed phrase; Confidential Tokens × auditabilitas publik (bukan payroll lagi).
2. **Non-finansial nyata:** attestation/provenance (ijazah, sertifikat, rantai pasok, donasi terverifikasi), public goods, data publik terverifikasi — market fit jelas, kompetisi lebih sepi daripada payments/DeFi/agent.
3. **Developer tooling verifikasi:** alat yang membantu juri/builder memverifikasi klaim (replay tx, cek contract ID, audit README-vs-kode) — selaras budaya penjurian SDF yang memeriksa kode, dan pola pemenang SDK/CLI/MCP.
4. **Indonesia-spesifik tapi bukan arisan/payment-link/splitter:** mis. koperasi simpan-pinjam dengan delegated auth, wakaf/zakat terverifikasi, arsip dokumen desa/kampus — pengguna nyata, cerita market-fit kuat, belum diambil lawan terlihat.
5. **Wajib di semua arah:** satu command run, contract ID + tx hash testnet di README, tabel honest-status, bagian "what was built during Full Orbit (14–29 Des)", video pendek opsional, lisensi jelas.

---

## 4. Risiko & verifikasi lanjutan untuk PM

1. **Rules resmi belum terverifikasi langsung** (DoraHacks 405 via fetch teks). Sebelum submit, PM/browser live wajib cek: daftar negara terlarang, batas umur persis, multi-entry, ukuran tim, klausul AI, branding, deadline jam persis, dan isi tab Ideas/Resources.
2. **KYC payout:** siapkan identitas + W-8BEN (jalur non-US) sejak awal; tenggat 14 hari setelah menang [AGREGATOR].
3. **"Only work during hackathon":** mulai commit dalam jendela, dokumentasikan delta; jangan submit proyek lama apa adanya.
4. **Deadline konservatif:** kunci internal 28 Des; resmi 29 Des 20.00 UTC = 30 Des 03.00 WIB.
5. Pantau builds publik DoraHacks + GitHub lagi ±22 & ±27 Des untuk lawan baru (intel lanjutan), karena audit 15 Des hanya menangkap hari ke-1.

---

## 5. Daftar sumber (semua diakses 15 Des 2026)

Resmi (tidak ter-fetch, 405): https://dorahacks.io/hackathon/stellar-hacks-full-orbit/detail · https://dorahacks.io/hackathon/stellar-hacks-full-orbit/rules · https://dorahacks.io/hackathon/stellar-hacks-full-orbit/ideas

Reproduksi teks resmi / agregator:
- https://moonhub.tools/hackathons/stellar-hacks-full-orbit-3e3e1efdf3fc
- https://www.risein.com/programs/stellar-hacks-full-orbit
- https://www.hackathonradar.com/database/hackathon/stellar-hacks-full-orbit-2026
- https://devgrantsdaily.com/items/2026-12-11-stellar-hacks-full-orbit/
- https://lumenloop.com/events/stellar-hacks-full-orbit
- https://lumenloop.com/news/stellar-weekly-roundup-week-dec-11-2026
- https://www.eventbrite.com/e/stellar-hacks-full-orbit-tickets-2006368943520?aff=ebdssbdestsearch
- https://web3voyager.com/event/stellar-hacks-full-orbit

Lawan & edisi sebelumnya:
- https://github.com/Pras454/arisan-orbit
- https://github.com/Stellar-Policy-Pay/frontend
- https://github.com/trionlabs/awesome-stellar-ai/blob/HEAD/README.md
- https://lumenloop.com/knowledge/sdf-first-agentic-payments-hackathon-drew-591-hackers-288-AaIu3CkRehKNzHlOIgHBGw
- https://lumenloop.com/media/climbing-leaderboard-inside-stellar-developer-surge
- https://lumenloop.com/funding/recjDGRxLRIPs1loz
- https://zebra.edycu.dev/pitch.html
- https://github.com/zerowage-protocol/ZeroWage/blob/HEAD/README.md
- https://dev.to/olivmath/logbook-zk-battleship-part-1-2fi5
- https://blog.xbid.ai/posts/xbid-ai-first-place-stellar-hackathon/
- https://lumenloop.com/knowledge/stellar-indonesia-took-week-judge-86-hackathon-submissions-AaJHM-mofuy5-x75KudX6w
- https://uniska-bjm.ac.id/?p=16265
