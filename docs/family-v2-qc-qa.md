# Family SafeWord Vault v2 — QC adversarial + QA independen (Lead QC+QA → PM)

Tanggal: 16 Des 2026. Objek: kontrak v2 testnet
`CAARZDP6Q5XUUM56ZU72LZTAGATW3B3TAWDA67DHWT63QLKJRYCJVDCH`, source
`contracts/family-vault/src/lib.rs` (1.177 baris) + `test.rs`, klaim
`docs/family-vault-v2.md`. Metode: baca kode sendiri (klaim builder tidak
dipercaya), probe simulasi RPC live `--send=no` (**0 tx terkirim**),
verifikasi tx RPC `getTransaction` + Horizon read-only, fetch WASM
ter-deploy + sha256, secret scan teks. Tanpa belanja/mainnet/kirim luar;
JejakPanen tidak disentuh; tidak ada secret dicetak.

## Vonis

**GO terbatas:** v2 terbukti sebagai deploy testnet yang menutup C1,
C3–C8 dan jalur bahagia C2 (rotasi/recovery + re-accept), dengan state,
19 tx, dan WASM hash persis dokumen; fallback v1 utuh.

**NO-GO untuk mengganti klaim submission/frontend ke v2 dan untuk
menaikkan skor Judgement skenario "CI + C1–C4"**, sampai empat hal
tutup: (1) temuan Medium M1 (griefing liveness rotasi) diperbaiki di
redeploy berikutnya **atau** diterima tertulis jujur di README/UI;
(2) frontend dipindah ke v2 + E2E Freighter jalur berubah (frontend
live masih v1 — terkonfirmasi grep read-only: hanya kontrak v1 + dua
SAC yang dirujuk `family.js`/`family.html`); (3) CI hijau terbukti
publik atau badge dicabut (push workflow masih tertahan token);
(4) QA fresh clone + build + test diulang di sesi yang lolos
pemeriksaan risiko eksekusi (sesi ini terblokir, lihat Batas).
Sesuai syarat Judgement sendiri: revisi yang tidak terbukti ulang
E2E/QC/QA penuh tidak dihitung naik skor. Tidak ada temuan Critical
atau High; dana tidak bisa dicuri lewat temuan di bawah — yang
terancam adalah *liveness* rilis darurat, bukan kepemilikan dana.

Angka probe sesi ini: **40 probe simulasi adversarial** (semua hasil
sesuai ekspektasi kode), 6 pembacaan state on-chain, **19 tx**
diverifikasi RPC, 3 tx + 1 akun diverifikasi Horizon, 1 fetch WASM +
hash, audit nama/jumlah 25 unit test dari teks, secret scan 0 hit,
±18 cek adversarial baca-kode. Total 69 cek live read-only.

## 1. Verifikasi on-chain independen — PASS

RPC testnet sehat (ledger 6271325 saat mulai). State terbaca via
simulasi `--send=no`, sumber akun publik smoke:

- v2 `vault_count()` = **1**; `get_token_allowlist()` persis
  `[CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC,
  CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA]`.
- v2 vault 0: balance `40000000` stroop (4 XLM), cap `20000000`,
  `delay_secs 60`, **`demo_mode: true`** (berlabel di state),
  guardians sesudah rotasi, `accepted_guardians` 3/3,
  `active_request: null`, `rotation: []`,
  `executed_releases: [{amount: 10000000}]` (bukti C1 tercatat),
  salt publik `6676322d64656d6f2d73616c742d3136` ("fv2-demo-salt-16").
- Request 0: `Executed`, 1 XLM, 2 approval, `expires_at =
  execute_after + 604800` persis (C5). Request 1: `Vetoed` oleh
  guardian hasil rotasi (C2+C5). Cooldown tercatat untuk kedua
  requester (C5).
- **Fallback v1 utuh:** `vault_count()` v1
  `CB4YFKQIW4LNKT6TBB2LSXQDNJWCZGTBAVGZR2G7OAPJ5DYAEPRZ7S4H` = **2**.
- **19/19 tx dokumen SUCCESS** via RPC `getTransaction`, urutan ledger
  konsisten: upload WASM 6271218, deploy **6271220**, create demo,
  accept ×3, fund, propose/approve ×2/execute rotasi (**6271267**),
  accept guardian baru, request/approve/execute rilis (**6271296**),
  request kedua, veto, `extend_vault_ttl`,
  `extend_request_ttl_entry`. Tiga di antaranya (deploy, execute
  rotasi, execute rilis) dikonfirmasi ulang Horizon:
  `successful: true`, ledger sama. Akun recipient/guardian baru ada
  di Horizon dengan saldo native.
- **WASM ter-deploy** di-fetch dari chain: 30.588 byte, sha256
  `1519ebc38210358ba059ec2f0bb498b140a55e0f896f8682de23d2c228bce983`
  — persis hash di dokumen v2. (Reproduksi hash dari source publik
  belum bisa diulang sesi ini: build terblokir pemeriksaan risiko,
  lihat Batas. Yang terbukti: WASM di chain = hash yang diklaim.)

## 2. Probe simulasi adversarial C1–C8 — 40/40 sesuai ekspektasi

Semua `--send=no` melawan kontrak v2 live; negatif = simulasi ditolak
error persis, positif = simulasi diterima (id berikutnya 1 / `null`),
0 tx terkirim.

| Area | Probe | Hasil |
|---|---|---|
| C4 delay floor | non-demo delay 0 / 3599 | `#15` InvalidDelay ×2 ✓ |
| C4 | non-demo delay 3600 (sim) | diterima ✓ floor tepat |
| C4 demo | demo delay 61 | `#15` ✓ |
| C4 demo | demo delay 60 (sim) | diterima, mode berlabel ✓ |
| C7 salt | salt 16 byte nol | `#26` InvalidSafewordSalt ✓ |
| C7 | request safeword salah (guardian sah) | `#8` ✓ hash tersalt ditegakkan |
| C6 alamat | guardian = alamat kontrak v2 | `#22` InvalidAddress ✓ |
| C6 | recipient = alamat kontrak | `#22` (sebelum cek safeword) ✓ |
| C6 | guardian baru rotasi = alamat kontrak | `#22` ✓ |
| C3 accept | accept ulang guardian yang sudah accept | `#18` AlreadyAccepted ✓ |
| C3 | accept oleh owner (bukan guardian) | `#3` Unauthorized ✓ |
| C2 rotasi | approve/execute rotasi tanpa proposal | `#24` NoRotationPending ×2 ✓ |
| C2 | cancel rotasi oleh guardian (bukan owner) | `#3` ✓ |
| C2 | cancel oleh owner tanpa proposal | `#24` ✓ |
| C2 | propose dengan old bukan guardian | `#3` ✓ |
| C5 expiry | expire request terminal (Executed) | `#9` InvalidStatus ✓ |
| C5 | expire request tidak ada | `#2` ✓ |
| C8 TTL | `extend_vault_ttl(0)` + `extend_request_ttl_entry(0,0)` (sim) | diterima ✓ keeper terbatas |
| C8 | extend request 99 / vault 99 | `#2` / `#1` ✓ |
| Urutan cek | request over-cap 3 XLM + safeword salah | `#8` — safeword sebelum cap; `#6`/`#16` tidak bisa dibuktikan ulang tanpa plaintext safeword demo (bukti C1 live sesi ini = `executed_releases` on-chain + tx smoke builder yang terverifikasi SUCCESS; salami `#16` klaim builder tidak diulang independen) |
| Umum | request oleh owner non-guardian | `#3` ✓ |
| Umum | approve request Vetoed / approve non-guardian | `#9` / `#3` ✓ |
| Umum | veto request Executed | `#9` ✓ |
| Umum | execute Vetoed / double execute | `#9` / `#9` ✓ |
| Umum | create guardian duplikat / token di luar allowlist / cap 0 | `#4` / `#13` / `#5` ✓ |
| Umum | fund 0 / fund vault 99 / get vault 99 / get request 99 | `#5` / `#1` / `#1` / `#2` ✓ |
| Batas (temuan L1/L2) | create delay 3.153.600.000 dtk (~100 tahun) non-demo (sim) | **diterima** — tidak ada batas atas delay |
| Batas | create cap 10^30 stroop (sim) | diterima — sudah dinyatakan dokumen |
| Batas (L2) | create owner = salah satu guardian (sim) | **diterima** — tidak dilarang kontrak |

Cakupan yang hanya terbukti dari baca-kode + nama test (tidak bisa
di-simulasi berantai tanpa mengirim tx, dan tidak diklaim lebih):
cap kumulatif salami ujung-ke-ujung (C1), cooldown/expiry
ujung-ke-ujung (C5), rotasi bahagia ujung-ke-ujung (C2) — ketiganya
didukung tx smoke builder yang terverifikasi SUCCESS + state akhir
persis + unit test bernama `c1_…salami`, `c5_…cooldown`,
`c5_…expiry_auto_expire`, `c2_…happy_recovery_and_reaccept`,
`c2_…negatives_cancel_and_expiry` di `test.rs`.

## 3. Temuan per severity

### Critical: 0. High: 0.

### M1 — Medium — Griefing liveness rotasi: proposal belum disetujui / sudah kedaluwarsa tetap memblokir rilis darurat; hanya owner yang bisa membatalkan

`request_release` menolak dengan `RotationPending` bila
`vault.rotation` tidak kosong — **tanpa memeriksa `expires_at`
proposal**. Asimetri dengan request basi yang di-auto-expire di
fungsi yang sama. Akibat yang terbukti dari baca-kode:

- Satu guardian (atau owner) yang mengajukan rotasi apa pun —
  tanpa satu pun approval — memblokir semua `request_release`
  sampai proposal kedaluwarsa (7 hari) **dan sesudahnya tetap
  memblokir**, karena proposal kedaluwarsa tidak dibersihkan oleh
  `request_release`/`execute_rotation` (`#27`) dan hanya bisa
  dibersihkan owner via `cancel_rotation`, atau diganti proposal
  baru yang kemudian harus benar-benar dieksekusi (rotasi guardian
  sungguhan + delay + accept guardian baru) untuk membuka blokir.
- Skenario persis yang ingin diselamatkan C2 — owner
  lumpuh/terkompromi, satu guardian griefing — berubah jadi:
  rilis darurat tertahan minimum 7 hari + delay vault + accept,
  dan owner jahat bisa mengulang pola ajukan-blokir /
  batalkan-proposal-guardian tanpa batas, sehingga rilis darurat
  tertahan **tanpa batas waktu** oleh owner sendirian. Klaim
  dokumen v2 "owner jahat bisa memblokir rotasi (cancel) tapi
  tidak bisa mencairkan atau merotasi sendiri" **meremehkan**
  kuasa ini: owner juga bisa memblokir *rilis* lewat spam proposal.
- Test `c2_rotation_negatives_cancel_and_expiry` tidak menangkapnya:
  sesudah expiry ia langsung mengajukan proposal pengganti, tidak
  pernah mencoba `request_release` dengan proposal kedaluwarsa
  masih tersimpan.
- Dana tidak bisa dicuri lewat M1; yang kalah adalah ketersediaan
  rilis darurat — fungsi inti produk. Karena itu Medium, bukan Low.
- Perbaikan yang disarankan (redeploy v3 + smoke + QC/QA ulang):
  `request_release` memperlakukan proposal kedaluwarsa sebagai
  tidak ada (auto-clear, pola sama dengan auto-expire request),
  dan/atau `expire_rotation` permissionless, dan/atau guardian
  boleh cancel proposal yang belum dapat approval/kedaluwarsa.
  Alternatif tanpa redeploy: terima tertulis jujur di README/UI
  (blokir ≥7 hari oleh satu proposal; owner jahat = rilis bisa
  tertahan tanpa batas) — tapi itu melemahkan klaim C2 sebagai
  "jalan keluar veto-griefing" dan harus tercermin di skor.

### L1 — Low — Delay tanpa batas atas

Delay ~100 tahun diterima kontrak (probe sim). Salah ketik /
pemanggil langsung bisa mengunci dana praktis permanen (request dan
rotasi sama-sama menunggu delay itu; `execute_after` overflow baru
menolak di ujung u64). Frontend membatasi pilihan, tapi floor C4
dijual sebagai penegakan di kontrak — batas atas (mis. ≤30 hari)
adalah pasangan alaminya. Cap raksasa sudah dinyatakan dokumen;
delay raksasa belum.

### L2 — Low — Owner boleh menjadi guardian

Create dengan owner termasuk 3 guardian diterima (probe sim).
Klaim "owner tidak bisa mencairkan sendiri" tetap benar, tapi
owner + 1 guardian cukup untuk cair, dan owner-guardian memegang
veto + cancel rotasi sekaligus. Keputusan desain yang sah untuk
keluarga, asal dinyatakan — saat ini tidak dinyatakan di dokumen v2.

### L3 — Low — Penolakan alamat muxed `M...` belum terbukti

C6 terbukti live untuk alamat kontrak `C...` di tiga jalur
(guardian/recipient/guardian-baru). Klaim muxed ditolak hanya
didukung baca-kode (cek byte pertama strkey `G`) — tidak ada unit
test muxed dan tidak ada probe live muxed sesi ini. Jangan klaim
"M... terbukti ditolak" sebelum ada test/probe-nya.

### L4 — Low (teoretis) — `period_spent` menjumlah tanpa checked_add

Total executed dalam jendela dijumlah `total += amount` sebelum
`checked_add` di pemanggil. Secara praktis terikat saldo vault dan
pasokan SAC XLM/USDC, jadi overflow tidak terjangkau di testnet/
mainnet realistis; tapi secara kode panic-trap lebih buruk daripada
error `Overflow` yang sudah ada. Perbaiki sekalian bila v3 dibuat.

### L5 — Low (kemasan) — README/STATUS belum menyebut v2; frontend masih v1

Grep read-only: `CAARZDP6…` muncul 0 kali di README.md dan
STATUS.md; `family.js`/`family.html` hanya merujuk kontrak v1.
Belum ada klaim tidak jujur (v2 belum diklaim di kemasan), tapi
submission tidak boleh menunjuk v2 sebelum frontend + E2E +
kemasan menyusul, dan tidak boleh menunjuk v1 sambil mengklaim
perbaikan C1–C8.

### Catatan baca-kode yang lolos (bukan temuan)

- C1: jendela `(now-86400, now]` benar termasuk batas prune tepat
  24 jam; recheck di `execute` redundan karena satu-request-aktif
  (tidak ada execute lain di antaranya) tapi tidak berbahaya.
- C2/C5 eksklusivitas: guardian set tidak bisa berubah di tengah
  request Pending belum kedaluwarsa; approval basi dari guardian
  terotasi tidak bisa dieksekusi (request-nya pasti sudah
  kedaluwarsa). Proposal rotasi saat request Pending *kedaluwarsa*
  diizinkan dan aman (approve/execute request itu sudah `#21`).
- C3: invarian `accepted_guardians.len() == 3` ⇒ ketiga guardian
  *saat ini* sudah accept, termasuk sesudah rotasi (accept lama
  dibuang di `execute_rotation`). Fund selama rotasi pending
  diizinkan (accept masih 3/3) — wajar, dana masuk bukan keluar.
- C5: batas `now == expires_at` konsisten (approve/execute masih
  boleh, `expire_request` belum); veto sesudah expiry tetap bisa
  (kill switch) dan membersihkan slot aktif.
- C7: salt non-nol ditegakkan; salt boleh dipakai ulang antar-vault
  dan hash safeword kosong diterima — pilihan pembuat vault,
  frontend yang menegakkan frasa; batas brute-force dinyatakan
  jujur di kode dan dokumen, komentar salah v1 sudah hilang.
- C8: keeper terbatas benar tidak mengiterasi riwayat; entry yang
  sudah terarsip tidak bisa dihidupkan fungsi ini (`load` gagal
  dulu) — keeper harus bertindak sebelum arsip, restore footprint
  belum terbukti live (sudah dinyatakan dokumen).
- Recipient G tanpa trustline USDC: execute akan gagal di transfer
  dan request tetap Pending (bisa veto/kedaluwarsa), dana tidak
  terperangkap permanen.

## 4. QA — sebagian PASS, sebagian terblokir (jujur)

- **Audit test dari teks:** `test.rs` memuat tepat **25 `#[test]`**,
  nama-namanya persis daftar dokumen (15 v1 disesuaikan + 10 v2:
  c4, c7, c3, c6, c1, c5×2, c2×2, c8). Klaim "25/25" konsisten
  dengan isi file, tapi **tidak diulang independen sesi ini**.
- **Secret scan:** pola secret Stellar `S`+55 base32 di
  `contracts/family-vault`, `docs/family-vault-v2.md`, README,
  STATUS = **0 hit**; pola PEM private key / token GitHub / AWS key
  di `contracts`, `docs`, README, STATUS, INTERFACE = **0 hit**.
- **Terblokir pemeriksaan risiko eksekusi:** output perintah pertama
  sesi ini (listing + git status/log repo) memicu pemeriksaan risiko
  eksekusi sistem. Sesuai instruksi tugas, bagian frontend/git
  **dihentikan dan dilaporkan sebagai batas**: tidak ada fresh
  clone (lokal/publik), tidak ada `cargo test`, tidak ada
  `stellar contract build` reproduksi WASM dari source, tidak ada
  proses git/push, tidak ada perubahan frontend. Yang dilakukan
  hanya baca teks polos, grep teks, dan verifikasi jaringan
  read-only (RPC/Horizon/fetch WASM). QA fresh-clone + build +
  test v2 **wajib diulang** di sesi yang bersih sebelum klaim
  reproduksibilitas source v2 dipakai; bukti QA v1 lama
  (`family-qa.md`) tidak menutup source v2.
- Frontend live v1 dan push CI tertahan token workflow dicatat
  sebagai batas di atas (L5); divisi frontend berhenti pada
  pemeriksaan risiko baru — tidak diproses dari sesi ini.

## 5. Yang belum terbukti (jangan diklaim)

Frontend/Freighter di atas v2; vault non-demo delay jam/hari
end-to-end; USDC di dalam vault v2; salami `#16` dan cooldown/
expiry/rotasi ujung-ke-ujung secara independen (didukung tx+state
builder, bukan probe berantai sesi ini); penolakan muxed `M...`;
reproduksi WASM v2 dari source publik; CI hijau; pengguna nyata;
mainnet. Skor Judgement tidak naik dari dokumen ini.

## 6. Rekomendasi urut ke PM

1. Putuskan M1 hari ini: v3 kecil (auto-expire rotasi di
   `request_release` + `expire_rotation` permissionless + batas
   atas delay L1 + checked `period_spent` L4 + test muxed L3 +
   test request-sesudah-rotasi-kedaluwarsa) dengan redeploy +
   smoke + QC/QA ulang, **atau** terima M1 tertulis di README/UI
   dan turunkan klaim C2. V3 lebih murah daripada klaim yang
   dibantah juri dari kode.
2. Frontend ke kontrak final (v2/v3) + E2E Freighter jalur berubah
   (accept, rotasi, cap kumulatif, demo berlabel) — gerbang
   Judgement untuk Working/Code naik.
3. CI: token workflow scope atau cabut badge; jangan klaim hijau
   sebelum run publik terlihat.
4. Ulang QA fresh clone + `cargo test` 25/25 + build reproduksi
   hash di sesi bersih; lampirkan hasilnya sebelum freeze.
5. Perbarui README/STATUS menunjuk kontrak final + batas jujur
   termasuk M1/L2, sesudah 1–4, bukan sebelumnya.
