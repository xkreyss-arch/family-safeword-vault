# QC Fase 2 — Adversarial Review Kontrak Escrow TitipTuntas

Tanggal: 15 Des 2026 malam WIB. Lead QC adversarial, independen dari builder.
Acuan beku: `INTERFACE.md`; bukti builder: `docs/fase2-core.md`.
Kontrak produksi **tidak diubah** oleh QC. Probe tambahan ditulis sebagai
integration test terpisah: `contracts/escrow/tests/qc_probe.rs` (18 test).

## Vonis

**GO frontend** (testnet, jalur XLM), dengan syarat wajib §5 di bawah.

Tidak ditemukan defect Critical/High, dan tidak ada defect Medium pada
logika kontrak terhadap interface beku. Satu temuan Medium bersifat
operasional (TTL keeper, §3 M-QC1) dan menjadi syarat frontend, bukan
alasan mengubah kontrak. **NO-GO klaim** (bukan NO-GO bangun UI) untuk:
USDC end-to-end, arbiter multisig 2-of-3, dan mainnet — ketiganya belum
dibuktikan live (konsisten dengan kejujuran `docs/fase2-core.md`).

## 1. Bukti yang dijalankan QC sendiri

- `cargo test` di `contracts/escrow/`: **35 passed, 0 failed, 0 warning**
  = 17 unit test builder + 18 probe QC baru. (`cargo clippy` tidak
  terpasang di toolchain mesin ini; tidak diinstal demi QC ini.)
- Daftar fungsi terekspos diverifikasi dari WASM lokal
  (`stellar contract info interface --wasm .../titiptuntas_escrow.wasm`):
  tepat **17** = `__constructor` + 16 publik (`create_escrow`,
  `accept_escrow`, `fund_escrow`, `submit_milestone`, `approve_milestone`,
  `claim_timeout`, `dispute_milestone`, `resolve_dispute`,
  `claim_dispute_fallback`, `refund_expired`, `cancel_escrow`,
  `extend_escrow_ttl`, `get_escrow`, `get_milestone`, `escrow_count`,
  `get_token_allowlist`). **Tidak ada admin/pause/withdraw/setter/upgrade
  tersembunyi** (M-4 terbukti ulang, bukan hanya dari source).
- SHA-256 WASM lokal
  `22223bb515c4face3fc32542c34cb4314a58c5d0623597ac6e6561e93c89f682`
  sama persis dengan WASM hash deploy testnet yang dicatat builder
  (contract ID `CD3N653PHBSCWWR7Y74IN6XYSUOJEL4QQHCVXRDB3OR4FEUXWAPWHRQV`).
  QC tidak meng-query ulang kontrak live; kesamaan hash mengikat source
  yang diaudit ke artefak ter-deploy yang dicatat.
- Grep source: `require_auth` tepat 10 mutator beraktor; 2 permissionless
  (`claim_dispute_fallback`, `extend_escrow_ttl`) tanpa parameter tujuan;
  semua `token.transfer` bertujuan alamat tersimpan
  (`escrow.client`/`escrow.freelancer`) atau kontrak sendiri saat fund;
  tidak ada `panic!`/`unwrap` jalur pengguna (hanya 2 `expect` allowlist
  constructor yang tak terjangkau pasca-deploy).
- `git status`: hanya file baru QC (`contracts/escrow/tests/`, dokumen
  ini); `src/lib.rs` dan `src/test.rs` tidak tersentuh.

## 2. Serangan yang dicoba dan hasilnya

| Vektor | Cara QC menyerang | Hasil |
|---|---|---|
| Drain escrow korban | Escrow korban terdanai; escrow penyerang `Created`/`Accepted` refund/submit/approve/claim/dispute/resolve/fallback; varian lintas token XLM↔USDC + cancel pra-dana penyerang | Semua `NotFunded`; cancel pra-dana `refunded_total=0`; saldo korban utuh per token; korban tetap cair normal (`probe_cross_token_drain_and_isolation`, builder C-1) |
| Double-release/refund | Approve→semua mutator; resolve→resolve/fallback; cancel→refund tiap milestone; refund sebagian→cancel; claim sesudah approve terlambat | Semua error berkode, saldo tidak bergerak kedua kali (builder C-1, `probe_out_of_order_and_very_late_approve`) |
| Salah aktor / tanpa auth | Orang asing, peran tertukar di semua mutator (builder H-3); QC: cabut semua mock auth (`mock_auths(&[])`) lalu approve/claim/cancel vs fallback/extend | Beraktor gagal tanpa auth, state utuh; fallback+extend benar-benar permissionless dan tidak membayar pemanggil (`probe_no_auth_permissionless_vs_guarded`) |
| Auth tree wallet | Fund dengan auth klien tanpa sub-invoke transfer SAC; fund dengan sub-invoke; approve hanya auth klien | Tanpa sub-invoke fund gagal atomik (`Accepted` utuh); dengan sub-invoke sah; approve tidak butuh auth freelancer (`probe_explicit_auth_fund_subinvoke_and_approve`) |
| Batas waktu simetris | Detik persis: submit vs refund di `deadline`; dispute vs claim di `submitted_at+review_window`; resolve vs fallback di `disputed_at+14 hari`; accept/fund di `deadline-1` vs `deadline`; timeline gabungan maksimum 180+30+14 hari | Tidak ada detik celah/tumpang-tindih di ketiga pasangan; accept/fund tepat deadline ditolak `InvalidDeadline`, escrow `Accepted` tetap bisa cancel tanpa transfer (`probe_accept_fund_deadline_exact_boundary`, `probe_max_timeline_boundaries`) |
| Overflow / bps | Total tepat cap `i128::MAX/10_000` (1 milestone dan terbagi 20), cap+1 terbagi; bps `u32::MAX`; nominal 1–3 stroop, bps 1/3.333/9.999/10.000; fallback nominal 1 | Cap tepat sah, cap+1 `Overflow`; bps raksasa `InvalidBps`; split selalu berjumlah persis `amount`, sisi 0 tidak menghalangi `Completed` (`probe_total_exactly_cap_and_insufficient_fund_atomic_retry`, `probe_tiny_amounts_and_extreme_bps`) |
| Transfer gagal di tengah | Fund saldo kurang; release ke penerima saldo ≈`i128::MAX`; split dispute satu sisi overflow (analog trustline USDC) | Semua atomik: status/akuntansi/saldo pihak lain utuh, jalur sama bisa diulang sesudah penyebab diperbaiki (`probe_insufficient…`, `probe_recipient_balance_overflow_atomic`, `probe_split_atomic_when_one_side_fails`) |
| Cancel/refund parsial | Cancel terhalang milestone `Submitted` belakangan (cek atomisitas milestone `Pending` sebelumnya); refund expired saat milestone lain `Submitted`/`Disputed`; cancel sesudah release/refund sebagian | Cancel terlarang tanpa refund parsial diam-diam; refund parsial sah dan tidak mengunci milestone lain; sisa kembali persis (`probe_cancel_blocked_by_later_submitted_is_atomic`, `probe_dispute_does_not_lock_other_milestones`) |
| Urutan milestone | Submit/approve milestone 2 sebelum 1; approve jauh sesudah deadline+review window | Diizinkan interface (tidak ada urutan paksa); konservasi persis; frontend tidak boleh mengasumsikan sekuensial (`probe_out_of_order_and_very_late_approve`) |
| Fallback | Arbiter diam melewati 14 hari, dipicu tanpa auth; nominal ganjil; fallback kedua | 50/50 persis, sisa pembulatan ke klien, kedua error (builder H-1 + probe no-auth/tiny) |
| Allowlist | Token SAC ketiga di luar allowlist, alamat bukan kontrak sebagai token, kedua token allowlist, constructor slot kembar | Luar allowlist `TokenNotAllowed`; slot kembar diterima constructor (temuan Info §3) |
| TTL | Konstanta 518.400/1.036.800; extend permissionless; extend escrow `Completed`/`Cancelled`; extend ID tak-ada | Nilai persis; extend tidak mengubah state/saldo/event; ID tak-ada `EscrowNotFound` (`probe_extend_ttl_terminal_escrows`) |
| Event & akuntansi | Hitung event kontrak per invocation: approve terakhir, cancel terdanai, extend, fallback terakhir | Approve=2 (`MilestoneReleased`+`EscrowCompleted`), cancel=1 (`EscrowCancelled` saja, **tanpa** `MilestoneRefunded`/`EscrowCompleted`), extend=0, fallback=2 (`DisputeResolved`+`EscrowCompleted`) (`probe_event_counts_per_invocation`); akuntansi semua jalur persis tabel INTERFACE §5.3 (builder M-2 + probe) |
| ID/indeks sampah | Semua mutator dengan escrow 999; indeks 1/`u32::MAX`/7 pada escrow sah | Error berkode `EscrowNotFound`/`MilestoneNotFound`, bukan panic, saldo utuh (`probe_invalid_ids_all_mutators`) |
| Admin tersembunyi | Daftar fungsi WASM + grep source (di atas) | Tidak ada. Allowlist imutabel pasca-constructor; tidak ada jalur menarik dana selain §3 interface |

Liveness per status (tidak ada kunci permanen sepihak selain kehilangan
kunci): `Created`/`Accepted` → cancel klien, tanpa dana. `Funded`+`Pending`
→ submit freelancer / refund klien sesudah deadline / cancel klien.
`Submitted` → approve klien (tanpa batas waktu), claim freelancer sesudah
review window, dispute klien dalam review window. `Disputed` → resolve
arbiter ≤14 hari, sesudahnya fallback permissionless. Kehilangan kunci
klien saat `Pending`, atau kedua pihak hilang saat `Submitted`, tetap
mengunci dana — inheren desain tanpa admin, wajib jujur di pitch.

## 3. Temuan (severity + bukti reproduksi)

Tidak ada Critical/High. Tidak ada temuan yang mewajibkan revisi kontrak
sebelum frontend; bila PM ingin menutup L-QC2 di kontrak, itu perubahan
interface beku dan keputusan PM, bukan QC.

- **M-QC1 (Medium, operasional/frontend): TTL 60 hari vs timeline 224
  hari.** Deadline maks 180 hari + review 30 hari + dispute 14 hari,
  sedangkan `extend_to` = 1.036.800 ledger (~60 hari) dari mutasi
  terakhir. Escrow idle >~60 hari (mis. fund lalu freelancer menunggu
  deadline panjang) entrinya bisa terarsip bila tidak ada yang memanggil
  `extend_escrow_ttl`; dana tidak hilang, tapi pemulihan butuh restore
  footprint dan biaya rent. Ini konsekuensi angka beku INTERFACE §5.8,
  bukan bug logika. Syarat frontend §5.6 menutupnya.
- **L-QC1 (Low): donasi langsung terkunci.** Transfer token langsung ke
  alamat kontrak di luar `fund_escrow` menjadi surplus yang tidak bisa
  ditarik siapa pun (tidak ada withdraw by design). Bukti:
  `probe_direct_donation_surplus_stuck` (surplus 777 tertinggal sesudah
  escrow `Completed` persis kewajibannya). Frontend tidak boleh pernah
  menampilkan alamat kontrak sebagai alamat deposit.
- **L-QC2 (Low, validasi frontend): hash nol dan pihak-kontrak diterima
  saat create.** Kontrak menerima `terms_hash`/`proof_hash` nol dan
  freelancer/arbiter = alamat kontrak escrow atau alamat token. Di
  jaringan nyata accept/fund pihak-kontrak tidak bisa di-auth eksternal
  sehingga dana tidak bergerak; arbiter-kontrak/mati tertolong fallback
  50/50 (tapi berarti putusan merits mustahil). Bukti:
  `probe_zero_hash_and_contract_party_accepted_at_create`. UI wajib
  menolak/memperingatkan (§5.3) agar link tidak menyesatkan.
- **L-QC3 (Low, produk/disclosure): cancel sepihak dan kepercayaan
  arbiter.** Selama belum ada milestone `Submitted`/`Disputed`, klien
  bisa cancel escrow terdanai kapan pun (termasuk sesudah freelancer
  bekerja off-chain tapi belum submit) dan menarik semua `Pending`.
  Arbiter yang aktif bisa memutus 0–100% ke pihak mana pun; fallback
  hanya menolong arbiter yang diam. Keduanya sesuai interface beku dan
  harus tampil eksplisit di syarat yang di-hash + halaman accept (§5.7),
  bukan kejutan.
- **Info:** constructor menerima alamat sama di kedua slot allowlist
  (`probe_constructor_duplicate_allowlist_slot`) — tertutup verifikasi
  pasangan persis §5.1. Milestone boleh out-of-order dan approve boleh
  sangat terlambat (race approve vs claim_timeout: yang pertama menang,
  UI wajib refresh state). Kegagalan SAC (saldo/trustline/overflow)
  muncul sebagai invoke error, bukan kode `Error` 1–22 — UI harus
  membedakannya. `proof_hash` yang sama boleh dipakai ulang antar
  milestone/escrow — preimage bukti frontend sebaiknya mengikat
  `escrow_id`+indeks. Review window 60 detik sensitif drift timestamp
  ledger — label mode demo, default produksi 72 jam (INTERFACE §2).

## 4. Belum terbukti (jangan diklaim)

USDC end-to-end dengan trustline nyata; arbiter multisig 2-of-3;
fallback 14 hari live (unit test saja); perilaku arsip TTL di jaringan
nyata; penandatanganan auth-entry Freighter dari browser. Smoke builder
(XLM approve/timeout/dispute-resolve, saldo akhir kontrak 0) diterima
sebagai bukti fase 2; QC tidak mengulang deploy/smoke testnet.

## 5. Syarat wajib frontend (gerbang GO ini)

1. Verifikasi `get_token_allowlist()` sama persis pasangan konstanta
   INTERFACE §2 **dan** contract ID yang diharapkan sebelum
   create/accept/fund; tolak kontrak lain.
2. `terms_hash` dihitung dari representasi kanonis yang memuat network +
   contract ID + semua pihak/arbiter/token/nominal/deadline/review
   window/aturan fallback & cancel; halaman link memverifikasi hash
   cocok on-chain sebelum tombol accept aktif.
3. Tolak hash nol, pihak = alamat kontrak escrow/token, dan pihak yang
   sama antar-peran; tampilkan alamat arbiter apa adanya + peringatan
   bila arbiter bukan akun yang dikenal kedua pihak.
4. Preflight trustline+saldo USDC kedua pihak sebelum accept/fund dan
   sebelum pencairan; pesan kegagalan SAC spesifik ("buat trustline
   lalu ulangi"), bukan error generik. Jalur XLM tidak terkena.
5. Penandatanganan menyertakan auth entries hasil simulasi (fund
   termasuk sub-invoke transfer SAC — terbukti wajib di probe QC);
   uji Freighter testnet sejak awal, bukan di akhir.
6. TTL keeper: setiap membuka detail escrow, periksa umur entri
   (RPC `getLedgerEntries`) dan panggil `extend_escrow_ttl` bila
   mendekati ambang; beri label jelas escrow berdeadline >60 hari butuh
   kunjungan/keeper berkala (M-QC1). Pembayar rent = pemanggil, disclose.
7. Disclosure sebelum accept: aturan cancel sepihak pra-submit (L-QC3),
   kekuasaan arbiter 0–100%, fallback 50/50 sesudah 14 hari, sisa
   pembulatan ke klien, review window demo 60 detik berlabel demo.
8. Tombol aksi per milestone dari state on-chain persis state machine
   (termasuk out-of-order, fallback permissionless sesudah deadline
   putusan, approve terlambat); sesudah tiap tx baca ulang state —
   race antar-pihak membuat tombol basi error, itu normal.
9. Kuitansi publik direkonstruksi dari state persisten
   (`get_escrow`/`get_milestone`), event hanya pelengkap: cancel tidak
   memancarkan `MilestoneRefunded`/`EscrowCompleted`, extend tanpa event,
   retensi event RPC terbatas.
10. Tidak pernah menampilkan alamat kontrak sebagai tujuan transfer
    manual (L-QC1); nominal dengan 7 desimal XLM/USDC; kode error 1–22
    diterjemahkan ke Bahasa Indonesia.

## 6. File QC

- `contracts/escrow/tests/qc_probe.rs` — 18 probe adversarial (baru).
- `docs/qc-fase2.md` — dokumen ini.
- Kontrak produksi, interface beku, dan test builder tidak diubah.
  Belum di-commit; PM yang memutuskan commit sesudah membaca vonis.
