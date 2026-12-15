# QC Fase 1 — Stellar Hacks: Full Orbit (TitipTuntas)

QC independen → PM, 15 Des 2026. Bahan diperiksa: `STATUS.md`,
`docs/intel-aturan-lawan.md`, `docs/dokumen-gebrakan.md`, `INTERFACE.md`,
`docs/toolchain-deploy.md`, `contracts/counter-skeleton/`, `scripts/rpc_fwd.py`.
Keputusan PM sementara yang diuji: konsep A escrow milestone freelancer, nama
TitipTuntas. QC tidak mengubah file divisi lain.

## Vonis

**NO-GO untuk builder mulai dari `INTERFACE.md` versi sekarang; GO untuk
konsep A/TitipTuntas setelah revisi interface di bawah disahkan PM.**

Alasan: ada satu lubang spesifikasi Critical yang, bila builder mengikuti
bagian fungsi apa adanya, memungkinkan refund dana yang tidak pernah didanai /
refund ganda dari saldo gabungan kontrak (menguras escrow lain). Lubang itu
murah diperbaiki di kertas sekarang, mahal bila ditemukan sesudah deploy.
Tidak ditemukan secret bocor, bukti testnet toolchain terverifikasi live, dan
konsep A tidak menabrak kategori jenuh yang sudah diambil lawan (arisan).
Sesudah defect Critical + High ditutup dalam revisi interface dan test-nya
ditulis, tidak ada alasan QC menahan build.

---

## 1. Yang terverifikasi benar (bukti)

### 1.1 Aturan & label bukti — disiplin label bagus, belum resmi langsung
- Intel memisahkan [RESMI-REPRO] / [AGREGATOR] / [TIDAK DITEMUKAN] dan
  mengakui fetch DoraHacks gagal HTTP 405 tiga kali
  (`docs/intel-aturan-lawan.md:11-15`). Klaim inti (pool $10.000 top-10,
  tiga syarat submission, rubrik 30/25/25/20, testnet cukup, contract ID/tx
  hash sebagai bukti) konsisten antar-mirror dan dilabeli [RESMI-REPRO]
  (`docs/intel-aturan-lawan.md:34-90`). Aritmetika pool dan rubrik QC hitung
  ulang: 3.000+2.000+1.250+1.000+750+5×400 = 10.000 ✓; 30+25+25+20 = 100 ✓.
- Hal yang hanya [AGREGATOR] (KYC Didit + W-8BEN 14 hari, umur 18+, payout
  XLM kurs hari bayar) dan [TIDAK DITEMUKAN] (negara terlarang persis,
  multi-entry, ukuran tim, klausul AI persis, branding) dilabeli apa adanya,
  tidak disajikan sebagai fakta resmi (`docs/intel-aturan-lawan.md:93-109`).
  Ini benar dan wajib dipertahankan: tidak ada klaim "AI dilarang/diizinkan"
  yang melebihi bukti.
- Deadline yang dipakai konservatif: 29 Des 2026 20.00 UTC = 30 Des 03.00 WIB,
  target internal 28 Des memberi margin ≥1 hari
  (`docs/intel-aturan-lawan.md:27-31`). Jam 20:00 UTC sendiri berasal dari
  metadata mirror/agregator, bukan teks resmi — pilihan konservatifnya tepat,
  labelnya yang harus dijaga (lihat M-5).
- Estimasi lawan efektif (±350 submission, ±65 efektif) metodenya eksplisit
  dan dilabeli estimasi, bukan data resmi
  (`docs/intel-aturan-lawan.md:165-183`). Asumsi fraksi efektif 15–25% tidak
  bersumber, tapi dinyatakan sebagai asumsi — dapat diterima untuk planning,
  jangan dikutip ke luar sebagai fakta.

### 1.2 Lawan & kategori jenuh — arisan memang sudah diambil; konsep A lolos
- Spot-check QC 15 Des 2026 ke repo lawan mengonfirmasi intel: Arisan Orbit
  publik, dibuat 13 Des 2026, 20 commit, kontrak testnet ter-deploy 12 Des
  dengan siklus init→contribute×2→payout 20 XLM dan contract ID + tx hash
  dipublikasikan (github.com/Pras454/arisan-orbit, README "Testnet
  evidence"). Klaim intel `docs/intel-aturan-lawan.md:123-127` akurat.
  Kategori arisan/ROSCA tertutup untuk kita — keputusan PM memilih A, bukan
  B, konsisten dengan bukti ini.
- Konsep A (escrow milestone + auto-release timeout + dispute split) tidak
  masuk daftar jenuh intel: agent wallet/x402, ZK payroll/privacy, payment
  link/splitter, arisan, DeFi generik, game ZK
  (`docs/intel-aturan-lawan.md:155-162`). Pembeda mekanismenya nyata dan
  bisa didemokan live (`docs/dokumen-gebrakan.md:40-58,63-74`).
- Nama TitipTuntas tidak memakai branding Stellar/Soroban dan tidak
  menyiratkan afiliasi resmi (`docs/dokumen-gebrakan.md:205-218`) ✓.

### 1.3 Toolchain & bukti testnet — terverifikasi live oleh QC
QC memeriksa ulang ke Horizon testnet publik 15 Des 2026; semua cocok persis
dengan `docs/toolchain-deploy.md:9-18`:

| Item | Klaim dokumen | Hasil cek live QC |
|---|---|---|
| Tx upload WASM `0d3f8f25…` | ledger 6259037, fee 3.774.459 stroop | successful, ledger 6259037, fee 3774459 ✓ |
| Tx deploy `a7ebbc90…` | ledger 6259039, fee 38.761 | successful, ledger 6259039, fee 38761 ✓ |
| Tx invoke `1814597b…` | ledger 6259042, fee 12.031 | successful, ledger 6259042, fee 12031 ✓ |
| Tx Friendbot `ea6e4f11…` | pendanaan awal | successful, ledger 6258831 ✓ |
| Saldo deployer `GBTY6KH5…` | 9.999,6174749 XLM | 9999.6174749 XLM ✓ |

- Contract ID `CAFHIDINVCE7MGIVHR2DE33XWMQYD6GEB7J544DHXCI7ZGXUA6YTQPVB` dan
  alamat deployer: format StrKey 56 karakter valid, checksum CRC16 QC hitung
  ulang cocok, version byte benar (contract vs akun). Masuk akal dan konsisten
  dengan tx deploy di atas.
- Skeleton aman untuk smoke test: tanpa kustodi, tanpa admin, tanpa panggilan
  eksternal (`contracts/counter-skeleton/src/lib.rs:1-35`); `overflow-checks
  = true`, soroban-sdk dipin `30.0.0` (`contracts/counter-skeleton/Cargo.toml`).
- WASM hash di dokumen formatnya valid (64 hex) tetapi QC tidak bisa
  memverifikasi isinya tanpa rebuild (`target/` sudah dihapus) — klaim ini
  statusnya "belum terverifikasi QC", bukan salah.

### 1.4 Secret — bersih
Grep pola atas seluruh `~/workspace/stellar-hacks/` (semua file): seed Stellar
`S` + 55 karakter base32, PEM private key, label mnemonic/seed phrase/secret
key/private key dengan nilai, assignment api_key/token/password, pola
AKIA/GitHub token/Bearer. **Hasil: nol temuan.** Satu-satunya string hex-64
adalah checksum di `Cargo.lock` (219) dan tx/WASM hash publik di
`docs/toolchain-deploy.md` (5) — bukan secret. Tidak ada file `.env`, `.key`,
`.pem`, atau `.toml` selain `Cargo.toml`. Identitas CLI berada di luar
workspace mode 600 sesuai `docs/toolchain-deploy.md:20-23` (QC tidak membuka
isinya). `scripts/rpc_fwd.py` bind hanya `127.0.0.1`, meneruskan body JSON-RPC
via curl tanpa shell, tidak mencatat secret.

### 1.5 Invariant interface yang sudah benar
- Batas waktu simetris tanpa celah/tumpang-tindih: submit `now <= deadline`
  vs refund `now > deadline` (`INTERFACE.md:66-68,98`); dispute
  `now <= submitted_at + review_window` vs claim timeout `now > …`
  (`INTERFACE.md:78-85`). Tidak ada detik di mana kedua pihak sama-sama bisa
  atau sama-sama tidak bisa bergerak.
- Status terminal tanpa transisi keluar + status diubah sebelum transfer
  (`INTERFACE.md:27-28,72-74,131-133`) — fondasi anti double-release untuk
  approve/timeout/resolve benar.
- Split bps: sisa pembulatan ke klien, total selalu persis `amount`, transfer
  0 dilewati (`INTERFACE.md:91-94`) ✓. Konservasi dana dan akuntansi per
  milestone dinyatakan sebagai invariant yang diuji (`INTERFACE.md:42-44,
  134-137`) ✓. Imutabilitas kesepakatan (`INTERFACE.md:158-160`) ✓.
- Rencana test sudah mencakup double-release, otorisasi pihak ketiga, split
  0/100/100/0, pembulatan ganjil, multi-escrow (`INTERFACE.md:174-193`) —
  tinggal ditambah kasus defect di bawah.

---

## 2. Defect

### Critical

**C-1. `refund_expired` tidak mensyaratkan escrow `Funded` → refund dana tak
pernah didanai / refund ganda menguras escrow lain.**
`INTERFACE.md:97-102` hanya mensyaratkan milestone `Pending` dan
`now > deadline`. Dua jalur drain: (a) escrow `Created` belum didanai,
deadline lewat, klien `refund_expired` menerima `amount` yang tidak pernah ia
setor — diambil dari saldo gabungan kontrak milik escrow lain; (b)
`cancel_escrow` atas escrow `Funded` mengembalikan `total` penuh
(`INTERFACE.md:105-108`) tetapi tidak mengubah status milestone (tetap
`Pending`), sehingga sesudah deadline tiap milestone bisa di-`refund_expired`
lagi = refund kedua. Invariant konservasi (`INTERFACE.md:134-137`) dilanggar
oleh spesifikasinya sendiri. Perbaikan wajib: setiap mutator milestone
mensyaratkan `escrow.status == Funded`; `cancel_escrow` menandai semua
milestone `Refunded` dengan `refunded_to_client = amount`; tambah test
refund-atas-Created, refund-setelah-cancel, dan cancel-setelah-refund-sebagian.

### High

**H-1. Sengketa bisa mengunci dana selamanya.** Milestone `Disputed` hanya
keluar lewat `resolve_dispute` arbiter (`INTERFACE.md:83-95`); tidak ada
batas waktu putusan, tidak ada fallback bila arbiter hilang/menolak/berkolusi
dengan diam. Ini satu-satunya status non-terminal tanpa jalan keluar
sepihak — bertentangan dengan janji anti-ghosting produk. Perbaikan: deadline
putusan (mis. 14 hari sejak dispute) + fallback yang disepakati di muka
(split 50/50, atau cair ke freelancer, atau kembali ke klien — keputusan PM,
tapi harus ada), atau penggantian arbiter dengan persetujuan kedua pihak.
Test: dispute → arbiter diam → fallback cair persis.

**H-2. Arbiter dan token dipilih sepihak klien; freelancer tidak pernah
menyetujui syarat on-chain.** `create_escrow` hanya `client.require_auth()`
(`INTERFACE.md:50-56`); validasi arbiter hanya "beda dari keduanya", jadi
klien bisa memasang alamat keduanya sendiri sebagai arbiter. Ini membatalkan
klaim gebrakan "arbiter yang disepakati di awal / kedua pihak setujui"
(`docs/dokumen-gebrakan.md:51-54,82-83`). Hal sama untuk token: alamat token
bebas per escrow (`INTERFACE.md:6-8`), kontrak token palsu yang
`transfer`-nya tidak memindahkan apa-apa membuat escrow tampak `Funded`
tanpa dana nyata; perlindungan yang ada hanya "UI wajib menampilkan"
(`INTERFACE.md:150-152`). Perbaikan: langkah `accept_escrow` dengan
`freelancer.require_auth()` sebelum `fund_escrow` boleh jalan (mengikat
freelancer pada arbiter/token/nominal/deadline), dan/atau allowlist token
SAC yang dikenal (XLM native, USDC testnet ber-issuer jelas) untuk v1.
Minimal: pitch tidak boleh mengklaim "disepakati kedua pihak" selama
interface sepihak.

**H-3. Pencocokan alamat pihak tidak dinyatakan per fungsi untuk
claim/dispute/refund/cancel.** Invariant umum menyatakannya
(`INTERFACE.md:128-130`), tetapi bagian fungsi `claim_timeout`
(`INTERFACE.md:77-81`), `dispute_milestone` (`INTERFACE.md:83-87`),
`refund_expired` (`INTERFACE.md:97-102`), dan `cancel_escrow`
(`INTERFACE.md:104-109`) hanya menulis `require_auth()` tanpa "harus
`escrow.<pihak>`" — berbeda dari fund/submit/approve/resolve yang eksplisit.
Builder yang mengikuti bagian fungsi bisa membiarkan pihak ketiga mana pun
yang terautentikasi memicu dispute (mengunci dana, memaksa arbiter) atau
cancel (membunuh proyek, refund ke klien). Perbaikan: tulis pencocokan
eksplisit di tiap fungsi; test negatif pihak ketiga untuk keempatnya
(rencana test `INTERFACE.md:185-186` sudah menjanjikan ini — pastikan
mencakup cancel/dispute oleh orang asing).

**H-4. TTL: satuan dan cakupan belum aman.** `INTERFACE.md:155-157` menulis
"ambang & perpanjangan mis. 30/60 hari ledger", padahal `extend_ttl(threshold,
extend_to)` Soroban bersatuan ledger (~5 detik/ledger; 30 hari ≈ 518.400
ledger) — builder bisa salah tafsir 5 orde. Selain itu hanya entri yang
"disentuh" yang di-extend: milestone lain dalam escrow yang sama dan escrow
yang idle lama (menunggu deadline/dispute) bisa terarsip di tengah proyek,
dan fungsi baca tidak bisa meng-extend. Perbaikan: tetapkan angka ledger
persis, extend semua entri milestone escrow itu pada setiap mutasi, dan
sediakan fungsi permissionless `extend_ttl(escrow_id)` yang bisa dipanggil
siapa pun (keeper) tanpa auth pihak. Catatan terkait: skeleton memakai
`extend_ttl(50, 100)` (`contracts/counter-skeleton/src/lib.rs:27`) ≈ 500
detik — instance-nya akan cepat terarsip; bukti tx tetap sah, tapi jangan
andalkan `get_count` skeleton sebagai bukti hidup saat demo/submit.

### Medium

**M-1. Penyelesaian escrow hanya dinyatakan di jalur approve.**
`INTERFACE.md:74-75` mengecek `Completed` sesudah approve; jalur
claim_timeout ("efek sama", `INTERFACE.md:80`), resolve, dan refund tidak
menyatakannya. Escrow yang semua milestone-nya terminal via refund/resolve
bisa tertinggal `Funded` selamanya — state tidak konsisten untuk frontend dan
kuitansi. Perbaikan: satu helper `maybe_complete` dipanggil di semua jalur
terminal + test per jalur.

**M-2. Akuntansi per milestone tidak dinyatakan siapa yang mengisi.**
`released_to_freelancer`/`refunded_to_client` didefinisikan
(`INTERFACE.md:40-44`) tetapi bagian fungsi approve/claim/refund/cancel tidak
menyatakan pengisiannya; invariant test akan gagal atau, lebih buruk,
builder mengisinya tidak konsisten. Tulis eksplisit di tiap jalur terminal.

**M-3. Deadline tanpa batas atas mengunci dana klien.** Validasi hanya
`deadline > now` (`INTERFACE.md:52-55`); deadline tahun 2100 berarti dana
terkunci sampai itu bila freelancer tidak submit (refund hanya sesudah
deadline). Tambah batas wajar (mis. ≤ 180 hari) dan, bila PM setuju,
`cancel_escrow` untuk milestone `Pending` yang tersisa sesudah refund
sebagian (sekarang cancel terblokir begitu satu milestone `Refunded`,
klien harus menunggu semua deadline). Urutan deadline antar-milestone juga
belum divalidasi monoton — kebingungan produk, bukan keamanan.

**M-4. `Admin` opsional belum diputuskan = risiko kunci istimewa.**
`INTERFACE.md:32-33` membiarkan admin pause "bila PM setujui" tanpa fungsi
init/constructor yang dinyatakan. Bila builder mengimplementasikannya naif
(set-admin oleh pemanggil pertama), siapa pun bisa merebut admin. Putuskan
sekarang: v1 tanpa admin (rekomendasi QC, selaras "tanpa kunci istimewa"),
atau constructor yang menetapkan admin saat deploy. Jangan biarkan ambigu di
interface beku.

**M-5. `STATUS.md` melebihkan status deadline.** `STATUS.md:3` menulis
"Deadline resmi (verifikasi ulang)", padahal rules resmi belum pernah
ter-fetch (405) dan jam deadline berasal dari agregator
(`docs/intel-aturan-lawan.md:11-15,27`). Ubah label menjadi "deadline
konservatif, belum terverifikasi dari rules resmi" sampai PM memverifikasi
via browser live — termasuk negara terlarang, multi-entry, klausul AI, tab
Ideas (`docs/intel-aturan-lawan.md:199`). Ini gerbang pra-submit, bukan
penghalang build. Terkait kecil: rujukan "§2.6" di
`docs/intel-aturan-lawan.md:15` seharusnya §1.6.

**M-6. Dokumen gebrakan belum menyerap intel lawan.** Peta jenuhnya masih
"asumsi kerja, wajib diverifikasi" (`docs/dokumen-gebrakan.md:7`) dan Arah B
arisan masih disajikan sebagai opsi + roadmap pitch ("mesin yang sama
melayani arisan", `docs/dokumen-gebrakan.md:98,198-199`) padahal kategori itu
sudah diambil Arisan Orbit dengan bukti on-chain. Keputusan PM (A) sudah
benar; yang perlu diperbaiki adalah bahan pitch: jangan jual roadmap arisan,
dan akui escrow itu berdekatan klaster payments — pembedanya timeout-split-
kuitansi, bukan "jauh dari payments". Juga belum ada jawaban atas petunjuk
resmi "connect two tracks from the mixtape"
(`docs/intel-aturan-lawan.md:54-55`): TitipTuntas satu track. Bukan defect
keamanan, tapi risiko skor Innovation (25) — PM/Judgement yang memutuskan
apakah menambah track kedua (mis. stablecoin SAC USDC yang sudah dirancang)
cukup sebagai jawaban, tanpa scope creep.

**M-7. Kuitansi belum mengikat isi kesepakatan.** Escrow tidak menyimpan hash
syarat/judul pekerjaan; `proof_hash` bebas tanpa ikatan ke deliverable yang
disepakati, dan tidak bisa diperbaiki sesudah submit (salah hash = dispute).
Klaim "kuitansi kerja yang tidak bisa dipalsukan"
(`docs/dokumen-gebrakan.md:55-58`) lebih kuat bila `create_escrow` menyimpan
`terms_hash: BytesN<32>` dan event membawanya. Pertimbangkan juga alasan
dispute ber-hash. Retensi event RPC terbatas — kuitansi publik jangan hanya
bergantung `getEvents` (`INTERFACE.md:114-115`); state persisten per
milestone harus cukup untuk merekonstruksi riwayat.

**M-8. Token non-native: trustline penerima bisa menggagalkan pencairan.**
Bila USDC testnet dipakai (`INTERFACE.md:6-8`), transfer SAC ke freelancer
tanpa trustline gagal; approve/claim/resolve ikut gagal dan dana tertahan
sampai trustline dibuat (bukan hilang, tapi demo bisa macet). UI wajib cek
trustline kedua pihak sebelum fund; sebutkan di README/honest-status. XLM
native demo tidak terkena.

**M-9. Belum ada `.gitignore` tingkat proyek.** Hanya
`contracts/counter-skeleton/.gitignore` (`target/`). Saat repo publik dibuat
(syarat submission), tidak ada penghalang commit `.env`/identitas yang
tersalin masuk. Tambah `.gitignore` root (`.env*`, `*.toml` identitas,
`target/`, `node_modules/`) sebelum repo dibuat.

### Low

**L-1.** Demo gebrakan memakai jendela review 30 detik
(`docs/dokumen-gebrakan.md:70`), interface menyarankan minimum 60 detik
(`INTERFACE.md:54`) dan menyebut 30–60 detik (`INTERFACE.md:145`). Samakan
satu angka agar skrip demo tidak ditolak validasi kontrak sendiri.

**L-2.** `amount * bps` checked (`INTERFACE.md:91-92,153-154`): untuk amount
raksasa (token palsu/desimal ekstrem) overflow membuat resolve selalu error
= dana sengketa terkunci. Untuk XLM nyata tidak tercapai (suplai total
stroop × 10.000 jauh di bawah i128::MAX). Perbaikan murah: cap `total` saat
create (mis. ≤ i128::MAX/10.000) atau aritmetika bagi-dulu. `submitted_at +
review_window` juga nyatakan checked/saturating demi kelengkapan.

**L-3.** Perilaku baca tidak dinyatakan: `get_escrow`/`get_milestone` untuk
ID tidak ada (panic vs `Option` vs error), tipe persis data event, dan apakah
fungsi mutasi mengembalikan `Result<_, Error>` — `INTERFACE.md:111-125,162-169`
belum membekukannya. Bekukan sebelum frontend dibangun di atasnya.

**L-4.** `create_escrow` tanpa persetujuan freelancer/arbiter memungkinkan
spam escrow atas nama orang lain (biaya rent ditanggung pembuat). Dengan
`accept_escrow` (H-2) dampaknya tinggal kosmetik di UI; filter tampilan
"belum diterima".

**L-5.** Reproduksi toolchain mengunduh tarball Stellar CLI tanpa verifikasi
checksum (`docs/toolchain-deploy.md` langkah 1). Tambahkan sha256 rilis resmi
ke langkah reproduksi sebelum README publik; judge yang clone-run berhak atas
rantai pasok yang bisa dicek. Forwarder RPC lokal me-retry POST 3×
(`scripts/rpc_fwd.py`) — aman untuk envelope bertanda tangan yang sama
(hash tx identik), tapi nyatakan di README bahwa mesin normal tidak
membutuhkannya (sudah dinyatakan di dokumen toolchain).

**L-6.** `STATUS.md` belum mencatat keputusan PM (konsep A, TitipTuntas) dan
log masih berhenti di peluncuran fase 1 (`STATUS.md:5-20`). Perbarui agar
divisi berikutnya tidak bekerja dari status basi.

---

## 3. Syarat GO build (checklist revisi untuk PM/builder)

1. [ ] C-1: `escrow.status == Funded` di semua mutator milestone; cancel
       menandai milestone `Refunded` + akuntansi; test refund-Created dan
       refund-setelah-cancel error.
2. [ ] H-1: deadline putusan dispute + fallback tertulis di interface.
3. [ ] H-2: `accept_escrow` freelancer sebelum fund; keputusan allowlist
       token v1; pitch disesuaikan dengan yang benar-benar ditegakkan.
4. [ ] H-3: pencocokan alamat eksplisit per fungsi + test orang asing untuk
       claim/dispute/refund/cancel.
5. [ ] H-4: angka TTL dalam ledger, extend semua entri escrow, fungsi
       permissionless extend.
6. [ ] M-1/M-2: `maybe_complete` semua jalur terminal; pengisian akuntansi
       dinyatakan per jalur.
7. [ ] M-3/M-4: batas atas deadline; keputusan admin v1 (rekomendasi: tanpa
       admin).
8. [ ] M-5: label deadline di STATUS diperbaiki; verifikasi rules resmi via
       browser live dijadwalkan sebelum submit (bukan penghalang build).
9. [ ] M-9: `.gitignore` root sebelum repo publik dibuat.

Sesudah 1–7 masuk revisi `INTERFACE.md` yang disahkan PM, QC fase 1 berubah
menjadi **GO** tanpa perlu audit ulang penuh — cukup QC memeriksa diff
interface terhadap checklist ini. QA sesudah build wajib menjalankan test
negatif C-1/H-3 dan skenario H-1 sebagai gerbang, bukan hanya happy path.
