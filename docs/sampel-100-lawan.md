# Sampel 100+ Lawan — Stellar Hacks: Full Orbit (15 Des 2026)

Perintah Naufal 15 Des 2026 21:37 WIB: "lihat pola orang yang sudah submit juga ambil sampelnya 100 org".
Metode: 3 divisi paralel (GitHub Search API publik, DoraHacks/agregator/X publik, ekosistem/pembanding) tanpa login, tanpa menghubungi siapa pun, rate limit dihormati (tidak kena 429).
Data mentah per entri (nama, link bukti, kategori, mekanisme, net, contract ID, frontend, video, kualitas repo, klaim pasar, pembeda, kelemahan): `sampel-raw-github.md` (60), `sampel-raw-web.md` (28), `sampel-raw-pembanding.md` (48). Indeks dedup: `sampel-100-lawan.csv`.

## Jumlah sampel (QC dedup)

- Raw terkumpul 136 entri, duplikat antar-sumber 21 (Trustless Work, KirimLink, Policy Pay, Arisan Orbit, Stellance, SkillX, Boundless, Cogladius, Olio, Cards402, CleverCon, RenderGate, TollPay, x402 MCP Template, Lodestar, Veil, Stellar 8004, Eunomia, ZeroWage, Zebra) → **115 unik**, melewati target 100.
- **A terverifikasi/eksplisit entry Full Orbit: 44** (43 repo GitHub eksplisit + KirimLink).
- **B terlihat membangun untuk hackathon ini: 13** (repo baru Des 2026 konteks orbit/hackathon, Arisan Orbit, Stellar Policy Pay).
- **C pembanding sejenis: 58** (pemenang edisi lama, escrow/freelancer ekosistem, SCF).
- Cakupan persis: DoraHacks builds/ideas/rules tidak terbaca (HTTP 405, tidak terindeks); agregator hanya snapshot 18 peserta/1 proyek. Jadi A/B adalah lantai terverifikasi publik hari ke-2 submission, bukan daftar resmi. Edisi lama berakhir ~260–288 (Agents) dan 387 (Real-World ZK) submission, jadi lapangan final hampir pasti jauh lebih besar dari 57 A+B terlihat sekarang.

## Pola utama

1. **Klaster terbesar: AI-agent payment/policy/x402.** Cap/allowlist/expiry/revoke berulang hampir identik (Bridle, OrbitGuard, SpendGuard, Solwhale, CapProof, Steward, AgentTab, Policy Pay). Innovation juri akan jenuh di sini; pembeda langka = payment channel per token (Leash), verifikasi adversarial (CapProof), reasoning receipt (Steward).
2. **Escrow milestone freelancer/task = klaster kedua, pesaing langsung TitipTuntas, sudah ramai di A/B**: Devinricho (streaming release, live), Sungkono12 (freelancer+agen, live), Riianastronge (generik), Abogobo (narasi ghosting persis), TaskVault, OrbitQuest, Kocredaka (2-of-3), SoroVault (arbiter+yield-split), Pacta (B, terkuat mekanisme: evidence hash + silence-approval + jury dispute stake-backed + claim-link + 88 test diklaim, tapi tanpa live/video). **Anti-ghosting/silence-approval bukan pembeda unik** (Pacta, Denyrich, BountyEscrow). Escrow milestone sendiri komoditas: Trustless Work >1.200 mainnet escrow/>$250k (klaim Sep 2026), Stellance mekanisme hampir identik termasuk dispute split bps tapi deploy pending, SkillX/StellarWork/OFFER-HUB/GrantFox/Cogladius mainnet atau live.
3. **Indonesia lokal ramai, bukan pembeda tunggal**: KirimLink + BuktiBayar (invoice freelancer ID), Putaran + Arisan Stellar + Arisan Orbit (ROSCA ×3), PastiTHR (THR hukum spesifik), BengkelPay (vertikal bengkel, live), preseden Olio (juara Payments APAC, freelancer ID). Yang vertikal-spesifik terlihat lebih tajam daripada tema lokal generik.
4. **Ancaman langsung terurut**: (a) Pacta bila submit + live/video — mekanisme di atas TitipTuntas; (b) Sungkono12/Devinricho — escrow freelancer live sekarang; (c) KirimLink/BuktiBayar — menang kesederhanaan Market, kalah escrow; (d) Stellar Policy Pay — profil teknis top-10, tapi pre-existing dan pasar agen; (e) Cobro (B, payment link+escrow WhatsApp LatAm, live).
5. **Tren teknis naik daun**: Protocol 30 CAP-84 alamat W… per invoice/customer tanpa memo (Waypoint, Inlet, Doorbell, Vire, BellVault) dan post-quantum CAP-87/ZK (BellVault, Veil-30, EgeKey hardware, Gloam). Inovatif di mata juri, pasar hampir selalu kosong.
6. **Standar bukti proyek kuat vs median sampel**: mayoritas A/B mencantumkan contract ID testnet (43/60 GitHub), tapi frontend live hanya 23/60 dan video 4/60; semua bintang GitHub 0; klaim pasar umumnya "jutaan" tanpa sumber atau kosong; CI badge jarang. Pemenang edisi lama = live/mainnet, tx siklus penuh, video demo ringkas, kejujuran status/mock, produk sempit-tuntas, builder serial (Ash Francis 3× menang). Teladan bukti: Soroban Forge (WASM hash+commit+receipt+rerun), Policy Pay (tx rinci). Anti-teladan: contract ID placeholder (Estamora), README mengaku skeleton.
7. **Market yang menang = angka spesifik/last-mile** (Tickie €2,09M/410rb tiket, DomiPago $1,5M WhatsApp, DomiPago/Cobro kanal WhatsApp), bukan segmen tanpa pengguna (Stellar Talent, Growwr proposal).

## Posisi TitipTuntas terhadap sampel

Di atas median A/B pada Working/Code: kontrak live + 35 test + frontend Freighter live + E2E terbukti + QC/QA. Di bawah Pacta pada mekanisme dispute, di bawah KirimLink pada kesederhanaan demo, sejajar/ramai pada narasi anti-ghosting dan Indonesia. Video belum ada = masuk kelompok mayoritas lemah persis di titik yang membedakan pemenang lama.

## 5 celah terbesar yang bisa diambil sebelum submit 28 Des

1. **Video 90–150 detik rekaman nyata** (ghosting → auto-release, dispute split) — hanya 4/60 lawan GitHub punya video; risiko termurah diperbaiki, dampak Working+Market.
2. **Bukti dispute-split + claim_timeout E2E di browser dipajang halaman pertama README** (contract ID + tx tiap state) — membedakan dari escrow generik dan KirimLink; mengejar Pacta tanpa meniru jury-nya.
3. **Satu bukti pasar Indonesia yang bisa dicek** (pilot freelancer/klien nyata, atau minimal testimoni/angka spesifik bersumber) — hampir semua lawan kosong di sini; dampak Market terbesar. Pengiriman outreach tetap butuh persetujuan Naufal per target.
4. **CI publik + badge + one-command run terverifikasi fresh clone** — jarang di sampel; dampak Code+Working murah.
5. **Pitch anti-ghosting spesifik freelancer Indonesia** (bahasa, alur WhatsApp/link, perbandingan biaya) tanpa klaim "escrow pertama/unik" — menghindari tabrakan Trustless Work/Pacta/KirimLink; dampak Innovation+Market.

## Rekomendasi terurut dampak skor (Working 30 / Innovation 25 / Market 25 / Code 20)

| # | Aksi | Dimensi | Biaya waktu | Risiko |
|---|---|---|---|---|
| 1 | Video demo nyata + link README/submission | Working, Market | 2–4 jam | Rendah |
| 2 | E2E browser claim_timeout + dispute-resolve, tx dipajang README | Working, Innovation | 3–6 jam | Rendah-sedang |
| 3 | Pilot/bukti pasar ID (persiapan dulu, kirim atas persetujuan) | Market | 1–3 hari kalender | Sedang (respons tak pasti) |
| 4 | CI + badge + threat model commit | Code, Working | 1–2 jam | Rendah |
| 5 | Pitch pembeda vs payment-link & escrow generik | Innovation, Market | 1 jam | Rendah |
| 6 | USDC smoke / arbiter multisig terbukti | Innovation, Working | 3–6 jam | Sedang |
| 7 | CAP-84 per-escrow address (tren Protocol 30) | Innovation | 1–2 hari | Tinggi (scope, bug kustodi) — hanya bila spare |

## Dampak nilai jujur (Judgement)

Sampel mengonfirmasi plafon lama, bukan menaikkannya sendiri: nilai sekarang 67/100 Stellar, peluang top-10 17–29%. Celah 1+2+4+5 mendarat → proyeksi ~71, peluang 22–36%. Celah 3 (bukti pasar nyata) adalah satu-satunya yang bisa mendorong Market cukup jauh mendekati standar 85; tanpa itu 85 tetap tidak tercapai walau kemasan sempurna, karena Innovation escrow sudah komoditas di sampel ini. Technical 32,8/40 tetap lulus ambang 30++.
