# Dokumen Gebrakan — Stellar Hacks: Full Orbit

Lead Divisi Konsep & Interface → PM. 15 Des 2026.
Pool $10.000 XLM top 10, deadline 29 Des 20.00 UTC, target submit 28 Des.
Tanpa belanja, testnet saja. PM memutuskan final; dokumen ini rekomendasi berbukti penalaran.

**Revisi 15 Des 2026 (Lead Revisi Interface, sesudah QC/Judgement/Panel
fase 1):** Arah A (TitipTuntas) adalah konsep yang dibangun. Dokumen ini
diperbarui menyerap intel lawan dan temuan Judgement: kategori arisan sudah
diambil lawan sehingga **Arah B dan roadmap arisan dicabut**, prior-art
escrow Stellar (Trustless Work) diakui jujur di §"Prior-art", twist link
escrow + accept on-chain ditambahkan ke mekanisme, petunjuk resmi "connect
two tracks from the mixtape" dijawab apa adanya, dan demo disamakan dengan
interface revisi (review window demo 60 detik, satu angka). Bagian Arah B/C
di bawah dipertahankan hanya sebagai catatan keputusan yang ditolak, bukan
bahan pitch.

## Peta kategori jenuh (diperbarui dari intel lawan, 15 Des 2026)

Hackathon Stellar berulang kali dipenuhi lima klaster: (1) payments/remittance
("kirim uang lintas negara lebih murah"), (2) DeFi (lending, DEX, yield, AMM),
(3) AI-agent payments (agen membayar API/jasa), (4) game/NFT, (5) devtool/wallet/SDK.
Klaster ini jenuh bukan karena idenya buruk, tetapi karena juri sudah melihat
puluhan variannya: pembeda antar-entri menyusut jadi UI dan klaim, bukan mekanisme.
Strategi top-10 kita: **jangan masuk klaster itu secara generik**. Masuk lewat
masalah kepercayaan (trust/workflow) yang konkret, mekanismenya bisa didemokan
tuntas dalam 60 detik di testnet, dan Soroban-nya adalah inti — bukan tempelan
"juga ada smart contract-nya". Intel lawan kemudian membuktikan dua hal yang
mengubah peta awal dokumen ini: (1) kategori arisan/ROSCA **sudah diambil**
Arisan Orbit dengan kontrak testnet + siklus on-chain terbukti, jadi Arah B
tertutup; (2) escrow milestone **bukan kategori kosong di Stellar** — ia
berdekatan klaster payments dan prior-art-nya matang (Trustless Work, lihat
§"Prior-art"). Jadi klaim yang jujur bukan "jauh dari payments" atau "escrow
baru di Stellar", melainkan pembeda spesifik: link escrow via chat dengan
accept syarat on-chain, auto-release + fallback dispute yang ditegakkan
kontrak itu sendiri, dan kuitansi kerja publik — untuk freelancer di luar
platform. Tiga arah di bawah dinilai ulang dengan peta yang sudah dikoreksi
itu.

---

## Arah A — Escrow milestone freelancer (WAJIB, konsep awal)

**Nama kerja:** TitipTuntas (opsi nama lengkap di bawah).

### Masalah nyata
Freelancer Indonesia yang kerja untuk klien lokal/luar platform (via WhatsApp,
Telegram, X, komunitas) tidak punya perlindungan: klien takut bayar di muka lalu
freelancer hilang; freelancer takut kerja dulu lalu klien menghilang / "ghosting"
setelah file dikirim. Platform besar (Upwork/Fiverr) menyelesaikan ini dengan escrow,
tetapi memotong fee besar, mewajibkan akun/identitas, dan tidak melayani transaksi
di luar platformnya. Di Indonesia transaksi jasa informal ini masif dan sepenuhnya
berbasis kepercayaan personal. Global pun sama: escrow milestone adalah infrastruktur
yang hilang untuk kerja remote tanpa perantara.

### Mekanisme Soroban spesifik (pembeda dari filler)
Bukan "escrow" generik satu kali bayar, dan bukan pula klaim escrow pertama
di Stellar (lihat §"Prior-art"). Empat mekanisme yang saling mengunci, sesuai
`INTERFACE.md` revisi:

1. **Link escrow via chat + accept syarat on-chain (twist workflow).** Klien
   membuat escrow dan mendapat link yang dibagikan lewat WhatsApp/Telegram —
   tempat transaksi freelancer luar platform benar-benar terjadi. Freelancer
   membuka link, meninjau syarat lengkap (pihak, arbiter, token, nominal per
   milestone, deadline, review window, aturan fallback), lalu
   `accept_escrow` dengan wallet-nya; accept terikat `terms_hash` (SHA-256
   syarat) yang tersimpan on-chain. Klien **tidak bisa** mendanai sebelum
   freelancer accept, jadi "arbiter/token/nominal disepakati kedua pihak"
   ditegakkan kontrak, bukan sekadar klaim pitch. Token dibatasi allowlist
   SAC XLM native + USDC testnet — kontrak token palsu ditolak saat create.
2. **Milestone escrow terdanai di muka, cair bertahap.** Sesudah accept,
   klien mengunci total dana di kontrak Soroban; tiap milestone punya
   nominal + deadline sendiri (maks 180 hari). Dana hanya bergerak per
   milestone, bukan all-or-nothing — risiko kedua pihak terpotong kecil-kecil.
3. **Auto-release timeout (anti-ghosting dua arah), ditegakkan kontrak
   sendiri.** Freelancer menandai milestone selesai (`submit_milestone`,
   dengan hash bukti kerja). Klien punya jendela review (default UI 72 jam;
   minimum kontrak 60 detik khusus mode demo). Jika klien diam melewati
   jendela, freelancer bisa `claim_timeout` dan dana cair otomatis — klien
   tidak bisa menahan bayaran dengan diam, dan tidak ada platform yang perlu
   memicu pencairan. Sebaliknya jika freelancer melewati deadline tanpa
   submit, klien bisa `refund_expired` untuk milestone yang belum
   dikerjakan.
4. **Dispute split oleh arbiter yang disepakati kedua pihak + fallback bila
   arbiter diam + kuitansi kerja on-chain.** Jika klien menolak hasil dalam
   jendela review, status masuk `Disputed`; arbiter (alamat yang diterima
   freelancer saat accept, bisa akun multisig 2-of-3 komunitas/teman bersama)
   memutuskan pembagian persen (mis. 70/30), bukan menang-kalah total —
   dalam deadline putusan 14 hari. Bila arbiter hilang/menolak/diam melewati
   deadline itu, siapa pun bisa memicu fallback split 50/50 yang sudah
   disepakati di muka: dana tidak pernah terkunci selamanya. Setiap
   milestone yang cair meninggalkan event + catatan persisten (termasuk
   `terms_hash` dan hash bukti) = kuitansi kerja yang bisa diverifikasi
   siapa pun, tanpa token/NFT dan tanpa klaim reputasi berlebihan.

Soroban dipakai sebagaimana mestinya: `require_auth` dua pihak + arbiter
dengan pencocokan alamat eksplisit per fungsi, token SAC allowlist untuk
pergerakan dana, storage persisten per escrow/milestone dengan TTL yang
bisa diperpanjang siapa pun, event untuk indeksasi frontend, ledger
timestamp untuk deadline. Tanpa admin, tanpa kunci istimewa, tidak butuh
oracle, tidak butuh backend tepercaya — seluruh janji produk ditegakkan
kontrak.

### Prior-art: pengakuan jujur dan beda TitipTuntas

Escrow milestone di Stellar **sudah ada dan matang**; mengklaim sebaliknya
akan merusak kredibilitas di mata juri ekosistem (temuan Judgement fase 1):

- **Trustless Work** adalah Escrow-as-a-Service di Stellar (Soroban) yang
  sudah berjalan: escrow stablecoin non-custodial dengan milestone,
  approval, partial release, dan dispute — pola yang sama dengan
  TitipTuntas (https://www.trustlesswork.com/how-it-works dan
  https://docs.trustlesswork.com/trustless-work/~gitbook/pdf?limit=200,
  diakses 15 Des 2026). Skalanya dilaporkan >1.200 escrow mainnet dan
  >$250.000 volume rilis per Sep 2026 (angka pihak ketiga, belum
  diverifikasi independen:
  https://stablecoininsider.org/best-stablecoin-escrow-services/ dan
  https://www.spark.money/tools/stablecoin-escrow-service-comparison).
- Bahkan time-based release dengan review window (72 jam, rilis bila jendela
  lewat tanpa dispute) dan resolusi dispute berupa split sudah
  didokumentasikan produk di atas Trustless Work
  (https://www.offer-hub.tech/docs/guide/escrow-flows, diakses 15 Des 2026).
- Ada pula escrow Soroban lain yang aktif (mis. soroban-forge,
  docforum-escrow).

Jadi jawaban jujur atas pertanyaan Innovation *"new for Stellar, or a real
twist on a known idea?"* adalah: **bukan baru; twist-nya workflow dan
penegakan**. Beda TitipTuntas yang bisa diklaim apa adanya, dalam satu
kalimat pitch: *"Trustless Work adalah infrastruktur escrow-as-a-service
untuk platform; TitipTuntas adalah link escrow P2P langsung untuk dua orang
di chat — tanpa platform, tanpa API, tanpa fee platform, tanpa dispute
resolver milik platform: freelancer meninjau dan menerima syarat (termasuk
arbiter pilihan bersama dan fallback 50/50) on-chain sebelum dana bergerak,
auto-release dan fallback ditegakkan kontrak itu sendiri, dan hasilnya
kuitansi kerja publik per milestone untuk freelancer Indonesia di luar
platform."* Pitch wajib menyebut Trustless Work dengan cara ini; tidak ada
klaim "pertama", "satu-satunya", atau "jauh dari payments".

### Petunjuk "connect two tracks from the mixtape" — jawaban jujur

Penyelenggara menyarankan menghubungkan dua track mixtape. Yang **benar-benar
dibangun dan bisa didemokan** di v1 adalah dua koneksi berikut; di luar itu
tidak diklaim:

1. **Soroban escrow + stablecoin SAC.** Kontrak escrow (track smart
   contract) hanya menerima SAC XLM native dan SAC USDC testnet ber-issuer
   jelas (track stablecoin): nilai kerja bisa dikunci dalam USDC, bukan
   hanya XLM volatil. Demo utama memakai XLM (tanpa friksi trustline);
   jalur USDC hanya diklaim terbukti bila smoke testnet USDC + trustline
   kedua pihak benar-benar dijalankan.
2. **Delegated/shared auth lewat arbiter multisig 2-of-3.** Arbiter di
   kontrak adalah satu `Address`; v1 memakai akun Stellar multisig
   threshold 2-of-3 sebagai arbiter, sehingga tidak ada satu orang yang bisa
   memutuskan sengketa sendirian dan tidak ada dispute resolver platform.
   Ini tidak mengubah kontrak, tetapi perilaku `require_auth` untuk akun
   multisig **wajib dibuktikan di testnet** (resolve dengan dua tanda
   tangan) sebelum diklaim di README/pitch.

Yang **tidak** dibangun v1 dan tidak boleh diklaim: smart account/passkey
(delegated auth penuh untuk pihak non-crypto, mis. Smart Account Kit).
Itu kandidat track kedua yang lebih kuat secara narasi, tetapi integrasinya
belum teruji di toolchain kita; ia hanya boleh dikejar sebagai uji
kelayakan maksimal 1 hari **sesudah** smoke testnet escrow hijau, dan
dibunuh bila tidak jalan — bukan dijanjikan di pitch sebelum terbukti.
Dengan kata lain: dua track yang kami hubungkan adalah escrow Soroban +
stablecoin SAC, dengan shared-auth multisig sebagai penguat; passkey adalah
roadmap, bukan fitur.

### Demo 60 detik untuk juri
Konsisten dengan interface revisi: review window demo **60 detik** (minimum
kontrak, dilabeli mode demo; default produksi 72 jam). Karena jendela 60
detik tidak muat ditunggu utuh di dalam video 60 detik, segmen timeout dan
dispute memakai escrow yang **disiapkan sebelum perekaman** dan dinyatakan
terang-terangan di narasi — timestamp submit/dispute-nya terverifikasi
on-chain, tidak ada manipulasi waktu.
- 0–12 dtk: Klien buat link escrow "Landing page — 2 milestone, 100 XLM",
  kirim link (tampilan chat). Freelancer membuka link, meninjau syarat +
  arbiter + token, klik Accept (`accept_escrow`, terikat `terms_hash`);
  klien fund → dana terkunci, saldo kontrak tampil di explorer testnet.
- 12–28 dtk: Freelancer (wallet kedua) submit milestone 1 dengan hash bukti;
  klien approve → 40 XLM cair, event + kuitansi tampil.
- 28–45 dtk: Escrow kedua yang disiapkan sebelum demo: milestone sudah
  di-submit dan jendela review demo 60 detik sudah lewat tanpa approve
  (klien "menghilang") → freelancer klik Claim timeout → dana cair otomatis.
  Ini momen "aha": anti-ghosting terbukti live, timestamp-nya bisa dicek.
- 45–60 dtk: Escrow ketiga yang sudah `Disputed`: arbiter multisig 2-of-3
  menandatangani split 70/30 (dua tanda tangan) → kedua sisi cair; tutup
  dengan halaman kuitansi publik (`terms_hash`, hash bukti, akuntansi per
  milestone, link explorer). Fallback 50/50 bila arbiter diam 14 hari
  disebut satu kalimat sebagai aturan kontrak yang dibuktikan unit test —
  tidak diklaim sebagai demo live.
Semua transaksi nyata di testnet, tanpa mock; yang disiapkan sebelum demo
dinyatakan sebagai disiapkan.

### Risiko teknis
- **Rendah–sedang.** Pola escrow Soroban matang; risiko utama adalah bug state
  machine (double-release, refund dana tak terdanai, refund sesudah cancel)
  — lubang persis itu ditemukan QC fase 1 di draft interface dan ditutup di
  revisi (syarat `Funded` semua mutator, cancel menandai `Refunded` +
  akuntansi, test negatif per lubang). Mitigasi: invariant + test negatif
  wajib hijau sebelum deploy (lihat INTERFACE.md §7), status enum ketat,
  tanpa admin.
- TTL storage persisten: angka ledger dikunci di interface (threshold
  518.400 / extend_to 1.036.800 ledger), semua entri escrow di-extend pada
  setiap mutasi, plus fungsi permissionless `extend_escrow_ttl` untuk escrow
  idle — data tidak terarsip di tengah proyek.
- Arbiter adalah titik kepercayaan yang disengaja dan transparan (dipilih
  klien, diterima freelancer on-chain sebelum fund, idealnya multisig
  2-of-3, dan dibatasi deadline putusan + fallback 50/50), bukan bug; harus
  dijelaskan jujur di pitch, bukan disembunyikan. Kolusi arbiter+klien tetap
  mungkin bila freelancer menerima arbiter yang buruk — accept on-chain
  membuat pilihan itu sadar dan tercatat, bukan menghilangkannya.
- Token USDC menuntut trustline kedua pihak; UI preflight memblokir sebelum
  accept/fund. Demo XLM native tidak terkena.
- UX dua wallet + Freighter di testnet harus mulus; mitigasi: akun demo
  terdanai friendbot, UI satu halaman per peran, link escrow yang bisa
  dibuka tanpa backend.

### Kenapa bisa top 10 (dengan plafon yang diakui)
Bukan DeFi, bukan agent/game/devtool, dan bukan payments generik soal
kecepatan/fee kirim uang — tetapi jujur: ia **berdekatan klaster payments**
dan prior-art escrow-nya matang, jadi Innovation terplafon dan tidak boleh
dijual sebagai kebaruan. Yang bisa memenangkan slot top-10 adalah kombinasi
Working product yang tuntas terbukti live (link → accept → fund → approve →
timeout → dispute split multisig → kuitansi, semua tx testnet nyata),
twist workflow yang mencocokkan perilaku pasar sasaran (transaksi jasa via
chat, tanpa platform), dan kejujuran positioning terhadap Trustless Work.
Kelengkapan (kontrak + frontend + test + demo) realistis selesai jauh
sebelum 28 Des, menyisakan waktu polish — dan di hackathon, entri yang
*tuntas dan terbukti jalan* mengalahkan entri ambisius yang setengah jadi.
Tanpa bukti pengguna nyata, Market fit tetap titik lemah yang diakui, bukan
ditutupi cerita.

---

## Arah B — Arisan digital anti-bandar kabur (ROSCA on-chain) — DICABUT

> **Status revisi 15 Des 2026: DICABUT dari pilihan dan dari roadmap pitch.**
> Intel lawan + spot-check QC membuktikan kategori arisan/ROSCA sudah diambil
> Arisan Orbit (repo publik, kontrak testnet ter-deploy, siklus
> init→contribute→payout terbukti on-chain). Menjual arisan sebagai roadmap
> TitipTuntas ("mesin yang sama melayani arisan") tidak lagi jujur dan tidak
> boleh muncul di pitch/README. Bagian di bawah dipertahankan hanya sebagai
> catatan kenapa arah ini pernah dipertimbangkan dan kenapa ditolak.

### Masalah nyata
Arisan adalah institusi keuangan informal raksasa di Indonesia (dan ROSCA di
seluruh dunia): kelompok menyetor berkala, satu anggota menerima pot bergiliran.
Risiko klasiknya: bandar/ketua kabur membawa pot, anggota yang sudah dapat giliran
awal berhenti menyetor. Tidak ada penegakan selain tekanan sosial.

### Mekanisme Soroban spesifik
Kontrak memegang pot (bukan bandar): jadwal giliran dikunci saat pembentukan
(acak terverifikasi dari seed yang di-commit semua anggota, atau urutan disepakati),
setoran per ronde diverifikasi kontrak, pot cair otomatis ke penerima giliran hanya
jika kuorum setoran terpenuhi; anggota yang menunggak setelah menerima giliran
kehilangan deposit jaminan yang dikunci di awal (slashing ke pot). Mekanisme
jaminan + giliran terkunci ini pembeda nyata dari "arisan pakai spreadsheet".

### Demo 60 detik
Buat kelompok 4 wallet, ronde 1 semua setor → pot cair ke anggota A; ronde 2 satu
anggota sengaja tidak setor → kontrak menahan pencairan dan memotong jaminannya;
tunjukkan ledger giliran publik.

### Risiko teknis
**Sedang–tinggi.** Logika ronde/kuorum/jaminan lebih rumit (banyak aktor, banyak
keadaan parsial), demo 4 wallet lebih rapuh, dan ada risiko persepsi: arisan bisa
dibaca juri internasional sebagai judi/lotere, bukan keuangan inklusif — butuh
framing edukasi yang memakan waktu pitch. Keamanan dana kelompok juga menuntut
audit logika yang lebih berat dari escrow dua pihak.

### Kenapa ditolak (revisi)
Penilaian awal "paling jauh dari kategori jenuh" terbukti salah oleh intel:
kategori ini sudah ditempati lawan dengan bukti on-chain, jadi orisinalitas
yang dibayangkan tidak ada. Ditambah risiko teknis sedang–tinggi dan demo
4 wallet yang rapuh, Arah B dicabut — bukan ditunda sebagai roadmap.

---

## Arah C — Deposit sewa kos/kontrakan dengan klaim potongan transparan (tidak dipilih; roadmap permukaan kedua yang sah)

### Masalah nyata
Penyewa kos/kontrakan di Indonesia menyetor deposit (uang jaminan) ke pemilik;
saat keluar, potongan deposit sering sepihak dan tidak transparan ("cat ulang,
kerusakan") tanpa bukti, penyewa lemah posisi tawarnya. Pemilik pun takut penyewa
kabur meninggalkan tunggakan/kerusakan.

### Mekanisme Soroban spesifik
Deposit dikunci di kontrak selama masa sewa. Saat keluar: pemilik mengajukan
klaim potongan per item dengan hash bukti (foto/kwitansi), penyewa bisa menyetujui
atau menyanggah per item dalam jendela waktu; item tak disanggah cair ke pemilik,
sisa deposit kembali otomatis ke penyewa setelah deadline; item disanggah masuk
arbiter. Pembeda: klaim per-item berbukti + refund otomatis sisa — bukan escrow
sekali cair.

### Demo 60 detik
Penyewa kunci deposit 50 XLM → pemilik klaim potongan 10 XLM (bukti hash) →
penyewa setujui 6, sanggah 4 → arbiter putuskan → sisa kembali otomatis; tampilkan
rincian publiknya.

### Risiko teknis
**Sedang.** Mekanisme mirip Arah A (mesin yang sama, permukaan berbeda) sehingga
risiko kontrak rendah, tetapi nilai demo lebih lemah: siklus sewa nyata berbulan-
bulan, juri harus membayangkan konteks; pasar kos sangat lokal dan sulit
digeneralisasi ke "global" dalam pitch 60 detik. Adopsi nyata juga terhalang
kebiasaan tunai/transfer dan pemilik kos yang tidak melek wallet.

### Kenapa bisa top 10
Masalah konkret, tidak jenuh, mekanisme transparansi klaimnya jelas. Namun
dibanding A, pasar dan urgensinya lebih sempit dan demo-nya kurang dramatis
(tidak ada momen anti-ghosting yang universal).

---

## Perbandingan ringkas

| Kriteria | A. Escrow milestone (dipilih) | B. Arisan ROSCA (DICABUT) | C. Deposit sewa |
|---|---|---|---|
| Jarak dari kategori jenuh | Berdekatan payments; prior-art matang (Trustless Work), pembeda di workflow link+accept | Sudah diambil Arisan Orbit terbukti on-chain | Relatif jauh, tapi sempit |
| Kejelasan masalah bagi juri global | Tinggi (freelance universal) | Sedang (perlu edukasi ROSCA) | Sedang–rendah (konteks kos lokal) |
| Momen demo 60 dtk | Kuat (link accept + auto-release anti-ghosting) | Kuat tapi 4 wallet rapuh | Sedang |
| Risiko teknis 13 hari | Rendah–sedang | Sedang–tinggi | Sedang |
| Peluang tuntas + polish sebelum 28 Des | Tertinggi | Terendah | Tinggi |
| Varians hasil | Rendah (lantai tinggi, plafon Innovation diakui) | Tidak relevan — kategori tertutup | Sedang |

## Rekomendasi: Arah A — Escrow milestone freelancer

Alasan berbukti penalaran:

1. **Lantai hasil tertinggi.** Top-10 dari pool $10.000 membutuhkan entri yang
   tuntas, terbukti jalan di testnet, dan mudah dinilai. A adalah satu-satunya
   arah yang ketiga syarat itu terpenuhi dengan margin waktu besar; sisa waktu
   bisa dipakai untuk polish demo, test, dan pitch — faktor yang biasanya
   membedakan peringkat 8 vs 18.
2. **Twist-nya nyata walau kategorinya tidak baru.** Link escrow via chat +
   accept syarat on-chain terikat `terms_hash`, auto-release dan fallback
   dispute yang ditegakkan kontrak sendiri, arbiter multisig 2-of-3 pilihan
   bersama, dan kuitansi publik adalah jawaban langsung atas dua ketakutan
   pasar (ghosting klien, freelancer kabur) — dengan prior-art Trustless
   Work diakui jujur, bukan disembunyikan. Juri melihat mekanisme bekerja,
   bukan slide.
3. **Universal tapi berakar Indonesia.** Masalahnya diceritakan dari freelancer
   Indonesia di luar platform, tetapi juri global langsung paham tanpa edukasi
   budaya — keunggulan atas C (perlu menjelaskan kos); B sudah tertutup lawan.
4. **Risiko terkendali.** State machine dua pihak + arbiter bisa diuji
   exhaustif (invariant + test negatif per lubang QC di INTERFACE.md revisi).
5. **Roadmap yang jujur:** deposit sewa (C) sebagai permukaan kedua mesin
   yang sama, USDC sebagai nilai nyata, dan smart account/passkey sebagai
   uji kelayakan sesudah smoke hijau. **Arisan dicabut dari roadmap** karena
   kategorinya sudah diambil lawan terbukti on-chain.

Interface kontrak Arah A direvisi di `~/workspace/stellar-hacks/INTERFACE.md`
menutup Critical/High QC fase 1 dan menunggu pengesahan PM sebelum builder
mulai. Perubahan interface sesudah freeze wajib lewat PM (satu variabel
bersih per ronde, jangan ubah diam-diam).

## Nama proyek — 3 opsi (tanpa branding resmi Stellar yang menyesatkan)

Tidak memakai kata "Stellar"/"Soroban" sebagai nama produk dan tidak menyiratkan
afiliasi resmi; penyebutan "built on Stellar testnet" hanya sebagai keterangan teknis.

1. **TitipTuntas** — "titip" (dana dititipkan aman) + "tuntas" (kerja selesai,
   dana cair). Indonesia, mudah diingat, menjelaskan produk dalam satu kata majemuk.
2. **JanjiKerja** — janji kerja yang ditegakkan kontrak; menekankan kepercayaan,
   cocok untuk narasi anti-ghosting.
3. **TuntasDana** — dana tuntas per milestone; lebih finansial, sedikit lebih generik.

Rekomendasi nama: **TitipTuntas**.
