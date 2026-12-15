# INTERFACE.md — Kontrak Escrow Milestone (TitipTuntas), Revisi Fase 1

Status: **REVISI untuk pengesahan PM** (15 Des 2026, Lead Revisi Interface).
Revisi ini menutup defect QC fase 1 **C-1, H-1, H-2, H-3, H-4, M-1, M-2, M-3,
M-4** (`docs/qc-fase1.md` §2–§3) dan, karena menyentuh permukaan yang sama,
M-7 (terms hash), M-8 (trustline), L-1 (satu angka jendela demo), L-2 (cap
total), L-3 (perilaku baca ID tak-ada). Builder tidak mengubah interface ini
tanpa persetujuan PM. Target: Soroban **testnet**, satu kontrak multi-escrow
(bukan factory per proyek — lebih sederhana, lebih murah, lebih mudah diaudit).

Konvensi: jumlah `i128` (satuan terkecil token, stroop untuk XLM), waktu
`u64` detik Unix dari `env.ledger().timestamp()`, alamat `Address`, hash
`BytesN<32>`. Semua fungsi mutasi memancarkan event dan memperpanjang TTL
sesuai §5.8. Semua fungsi publik mengembalikan `Result<_, Error>` kecuali
`escrow_count` dan `get_token_allowlist` (§3, §6) — tidak ada `panic!` tanpa
kode untuk jalur yang bisa dicapai pengguna.

Keputusan yang dikunci revisi ini (jangan dibuka lagi di builder):

1. **Tanpa Admin di v1** (M-4): tidak ada fungsi init/admin/pause/withdraw/
   set-apa-pun yang bisa dipanggil sesudah deploy. Satu-satunya penetapan
   saat deploy adalah allowlist token lewat constructor (§2), imutabel
   sesudahnya dan bisa dibaca publik untuk diverifikasi frontend.
2. **Freelancer menerima syarat sebelum dana bergerak** (H-2): alur wajib
   `create_escrow` → `accept_escrow` (freelancer) → `fund_escrow` (klien).
   Inilah twist link escrow: klien membuat link, freelancer membuka link,
   meninjau pihak/arbiter/token/nominal/deadline/syarat, lalu accept on-chain.
3. **Token allowlist saja** (H-2): hanya SAC XLM native testnet dan SAC USDC
   testnet (§2). Token lain ditolak saat create.
4. **Sengketa tidak bisa mengunci dana selamanya** (H-1): arbiter punya
   deadline putusan 14 hari; sesudah itu siapa pun bisa memicu fallback
   split 50/50 yang sudah disepakati di muka (§3 `claim_dispute_fallback`).
5. **Setiap mutator milestone mensyaratkan escrow `Funded`** (C-1) dan
   pencocokan alamat pihak dinyatakan eksplisit per fungsi (H-3).

## 1. State machine

### Status escrow (`EscrowStatus`)

`Created` (link dibuat klien, belum diterima freelancer, belum didanai)
→ `Accepted` (freelancer accept syarat on-chain, belum didanai)
→ `Funded` (dana terkunci, milestone berjalan)
→ `Completed` (semua milestone terminal lewat jalur cair/refund/resolve,
saldo kontrak untuk escrow ini 0)
atau `Cancelled` (dibatalkan klien: sebelum didanai tanpa transfer, atau
saat `Funded` untuk milestone `Pending` yang tersisa — §3 `cancel_escrow`).

Tidak ada transisi mundur. `Completed` dan `Cancelled` terminal: tidak ada
mutator escrow/milestone yang sah atas escrow berstatus itu (kecuali
`extend_escrow_ttl` permissionless, §3).

### Status milestone (`MilestoneStatus`)

`Pending` → `Submitted` (freelancer submit + hash bukti, jendela review mulai)
→ `Released` (approve klien / auto-release timeout)
| `Disputed` (klien menolak dalam jendela review) → `Resolved` (putusan
arbiter, atau fallback 50/50 sesudah deadline putusan)
| `Refunded` (deadline lewat tanpa submit / pembatalan escrow terdanai)
| `Cancelled` (escrow dibatalkan **sebelum** didanai; tidak ada dana yang
pernah bergerak untuk milestone ini, akuntansi tetap 0/0).

Status terminal: `Released`, `Resolved`, `Refunded`, `Cancelled`.
**Tidak ada transisi keluar dari status terminal** — fondasi anti
double-release. `Cancelled` hanya bisa dicapai dari escrow `Created`/
`Accepted`; milestone escrow `Funded` tidak pernah berstatus `Cancelled`
(jalur keluarnya `Refunded` dengan akuntansi penuh, C-1).

## 2. Storage, constructor, allowlist token

### Constructor (sekali, saat deploy; bukan fungsi yang bisa dipanggil ulang)

`__constructor(xlm_token: Address, usdc_token: Address)`

- Menyimpan kedua alamat sebagai allowlist token imutabel di instance
  storage. **Tidak ada setter, tidak ada admin** (M-4): sesudah deploy,
  allowlist tidak bisa diubah siapa pun, termasuk deployer.
- Alasan constructor, bukan konstanta hard-code: unit test mendaftarkan SAC
  mock yang alamatnya berbeda dari testnet; deploy testnet wajib mengisi
  alamat persis di bawah. Frontend wajib membaca `get_token_allowlist()` dan
  **menolak memakai kontrak** bila isinya tidak sama persis dengan konstanta
  testnet ini (perlindungan terhadap deploy yang salah isi).
- Alamat SAC testnet yang wajib diisi saat deploy (builder: verifikasi ulang
  sebelum deploy dengan derivasi deterministik, mis.
  `stellar contract id asset --asset native --network testnet` dan
  `stellar contract id asset --asset USDC:GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5 --network testnet`;
  bila hasil derivasi tidak sama, **berhenti dan lapor PM**, jangan ganti
  diam-diam):
  - XLM native testnet SAC:
    `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`
  - USDC testnet SAC:
    `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`
    (aset klasik `USDC:GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`)
- Alamat mainnet berbeda; v1 testnet saja. Deploy mainnet kelak = deploy
  baru dengan allowlist mainnet, bukan perubahan kontrak berjalan.

Instance storage: `NextEscrowId: u64`, `AllowlistXlm: Address`,
`AllowlistUsdc: Address`. **Tidak ada `Admin`** (M-4).

Persistent storage (kunci `DataKey`):

- `Escrow(u64) -> Escrow { client: Address, freelancer: Address,
  arbiter: Address, token: Address, total: i128, status: EscrowStatus,
  milestone_count: u32, created_at: u64, accepted_at: u64,
  terms_hash: BytesN<32> }`
  (`accepted_at = 0` selama belum accept; tidak ada field `funded: bool`
  terpisah — `status` satu-satunya sumber kebenaran.)
- `Milestone(u64, u32) -> Milestone { amount: i128, deadline: u64,
  review_window: u64, status: MilestoneStatus, submitted_at: u64,
  disputed_at: u64, proof_hash: Option<BytesN<32>>,
  released_to_freelancer: i128, refunded_to_client: i128 }`
  (`submitted_at`/`disputed_at = 0` selama belum terjadi.)

`terms_hash` (M-7): SHA-256 atas representasi kanonis syarat kesepakatan
yang dibuat frontend (judul, deskripsi, judul+nominal+deadline+review
window tiap milestone, ketiga pihak, token, aturan fallback 50/50).
Frontend wajib menampilkan isi syarat yang sama persis dengan yang di-hash
di halaman link sebelum freelancer accept; kontrak menyimpan hash-nya dan
`accept_escrow` mengikat freelancer pada hash itu (§3). Isi syarat sendiri
tetap off-chain — yang on-chain adalah komitmen hash-nya, jujur di pitch.

Akuntansi per milestone (M-2): `released_to_freelancer +
refunded_to_client <= amount` selalu, dan **sama persis `amount`** di status
terminal `Released`/`Resolved`/`Refunded` (0/0 hanya untuk `Cancelled`
pra-dana). Siapa mengisi berapa dinyatakan eksplisit di tiap jalur terminal
§3 dan diringkas di tabel §5.3. Kebocoran terdeteksi test, bukan sekadar
mengandalkan status.

### Konstanta batas (dikunci, M-3/L-1/L-2)

| Konstanta | Nilai | Alasan |
|---|---|---|
| Milestone per escrow | 1–20 | seperti semula |
| `deadline` tiap milestone | `now < deadline <= now + 15_552_000` (180 hari) | dana klien tidak terkunci bertahun-tahun (M-3) |
| Urutan deadline | non-menurun antar-milestone (`deadline[i] >= deadline[i-1]`) | milestone berurutan, cegah kebingungan produk (M-3) |
| `review_window` | 60 – 2_592_000 detik (60 dtk – 30 hari) | 60 dtk = minimum demo, **satu angka** di interface, demo, dan pitch (L-1); default UI produksi 72 jam, nilai 60 dtk dilabeli mode demo |
| Deadline putusan dispute | `disputed_at + 1_209_600` (14 hari), tetap, bukan per-escrow | H-1; diketahui kedua pihak sebelum accept |
| Fallback dispute | split 5_000 bps (50/50), sisa pembulatan ke klien | netral: tidak ada pihak yang untung dari diamnya arbiter (H-1) |
| `total` escrow | `0 < total <= i128::MAX / 10_000`, checked add | `amount * bps` tidak pernah overflow di resolve/fallback (L-2) |

## 3. Fungsi publik

Pencocokan alamat (H-3) berlaku di **setiap** fungsi di bawah dan ditulis
eksplisit per fungsi: parameter pemanggil wajib `require_auth()` **dan**
wajib sama dengan alamat tersimpan yang disebut. Auth saja tidak cukup —
orang asing yang terautentikasi tetap ditolak `Unauthorized`. Dua
pengecualian permissionless dinyatakan terang-terangan:
`claim_dispute_fallback` dan `extend_escrow_ttl` (tujuan dana/efeknya tetap
dan tidak bisa diarahkan pemanggil).

Syarat `Funded` (C-1): `submit_milestone`, `approve_milestone`,
`claim_timeout`, `dispute_milestone`, `resolve_dispute`,
`claim_dispute_fallback`, dan `refund_expired` **semuanya** mensyaratkan
`escrow.status == Funded` secara eksplisit, di samping syarat status
milestone masing-masing. Kode errornya dikunci seragam: escrow
`Created`/`Accepted` ditolak `NotFunded`, escrow `Completed`/`Cancelled`
ditolak `InvalidStatus`.

### `create_escrow(client, freelancer, arbiter, token, terms_hash, milestones: Vec<MilestoneInput>) -> Result<u64, Error>`

`MilestoneInput { amount: i128, deadline: u64, review_window: u64 }`.

- `client.require_auth()` (pemanggil adalah klien yang dinyatakan; belum ada
  escrow tersimpan untuk dicocokkan).
- Validasi: `freelancer != client`; `arbiter != client` dan
  `arbiter != freelancer`; `token` harus salah satu dari allowlist
  constructor, selain itu `TokenNotAllowed` (H-2 — kontrak token palsu
  ditolak di pintu); 1 ≤ jumlah milestone ≤ 20; tiap `amount > 0`;
  `deadline` dan `review_window` dalam batas §2; deadline non-menurun;
  `total` checked add dan ≤ cap §2.
- Status `Created`, `accepted_at = 0`, simpan `terms_hash`. Event
  `EscrowCreated { escrow_id, client, freelancer, arbiter, token, total,
  milestone_count, terms_hash }`.
- Belum memindahkan dana dan **belum mengikat freelancer**. Hasil fungsi ini
  adalah link escrow yang dibagikan klien (mis. via chat): link memuat
  `escrow_id` + isi syarat off-chain; freelancer membuka link, UI membaca
  state on-chain (`get_escrow`/`get_milestone`), menampilkan pihak/arbiter/
  token/nominal/deadline/fallback, dan memverifikasi hash syarat cocok
  dengan `terms_hash` on-chain sebelum menawarkan tombol accept.
- Spam escrow atas nama orang lain (L-4) tidak mengikat siapa pun: tanpa
  accept tidak ada dana bergerak; UI menyembunyikan escrow yang belum
  diterima dari daftar proyek freelancer.

### `accept_escrow(escrow_id, freelancer, terms_hash) -> Result<(), Error>` (baru, H-2)

- `freelancer.require_auth()` **dan** `freelancer == escrow.freelancer`.
- Syarat: escrow `Created`; parameter `terms_hash == escrow.terms_hash`
  (selain itu `TermsHashMismatch` — freelancer mengikat diri pada syarat
  persis yang ia tinjau, bukan syarat yang diganti di tengah jalan);
  `now < deadline` milestone pertama (accept atas escrow yang deadline
  pertamanya sudah lewat ditolak `InvalidDeadline`).
- Efek: status → `Accepted`, `accepted_at = now`. Event
  `EscrowAccepted { escrow_id, freelancer, terms_hash }`.
- Dengan accept ini klaim pitch "arbiter/token/nominal disepakati kedua
  pihak" menjadi benar secara on-chain: freelancer menyetujui arbiter
  (termasuk bila arbiter adalah akun multisig 2-of-3, §8), token allowlist,
  nominal, deadline, review window, dan fallback 50/50 sebelum klien boleh
  mendanai. Accept kedua / accept sesudah cancel / accept oleh klien,
  arbiter, atau orang asing: error.

### `fund_escrow(escrow_id, client) -> Result<(), Error>`

- `client.require_auth()` **dan** `client == escrow.client`.
- Syarat: status **`Accepted`** (fund sebelum accept ditolak `NotAccepted`;
  fund kedua ditolak `AlreadyFunded`; fund atas `Completed`/`Cancelled`
  ditolak `InvalidStatus`); `now < deadline` milestone pertama (selain itu
  `InvalidDeadline` — jangan kunci dana untuk milestone yang sudah mustahil
  dikerjakan tepat waktu).
- Efek: status → `Funded` **sebelum** transfer eksternal
  (checks-effects-interactions), lalu transfer SAC `total` dari klien ke
  alamat kontrak. Event `EscrowFunded { escrow_id, client, total }`.
- Trustline (M-8): untuk token USDC, klien wajib sudah punya trustline USDC
  dan saldo cukup; freelancer wajib punya trustline USDC sebelum pencairan
  pertama (dan klien untuk refund/split). Kontrak tidak bisa memeriksa
  trustline klasik; transfer SAC tanpa trustline penerima gagal dan seluruh
  transaksi batal tanpa perubahan state (atomik) — dana tidak hilang, jalur
  yang sama bisa diulang sesudah trustline dibuat. UI wajib preflight
  trustline kedua pihak sebelum accept/fund dan memblokir dengan instruksi
  jelas (§8). Demo XLM native tidak terkena.

### `submit_milestone(escrow_id, milestone_idx, freelancer, proof_hash) -> Result<(), Error>`

- `freelancer.require_auth()` **dan** `freelancer == escrow.freelancer`.
- Syarat: escrow `Funded` (C-1), milestone `Pending`, `now <= deadline`
  (submit telat ditolak `DeadlinePassed`; jalur klien adalah
  `refund_expired`).
- Efek: simpan `proof_hash`, `submitted_at = now`, status → `Submitted`.
  Event `MilestoneSubmitted { escrow_id, milestone_idx, freelancer,
  proof_hash, submitted_at }` (kuitansi bukti kerja; hash terikat pada
  milestone yang syaratnya terikat `terms_hash`).

### `approve_milestone(escrow_id, milestone_idx, client) -> Result<(), Error>`

- `client.require_auth()` **dan** `client == escrow.client`.
- Syarat: escrow `Funded` (C-1), milestone `Submitted`.
- Efek (urutan wajib): status → `Released`, akuntansi
  `released_to_freelancer = amount`, `refunded_to_client = 0` (M-2), simpan
  state, **baru** transfer `amount` ke freelancer. Event
  `MilestoneReleased { escrow_id, milestone_idx, amount, via: Approve }`.
  Lalu `maybe_complete` (M-1, §5.2).

### `claim_timeout(escrow_id, milestone_idx, freelancer) -> Result<(), Error>`

- `freelancer.require_auth()` **dan** `freelancer == escrow.freelancer`
  (H-3: orang asing tidak bisa memicu pencairan, walau tujuan dana tetap).
- Syarat: escrow `Funded` (C-1), milestone `Submitted`,
  `now > submitted_at + review_window` (checked add; terlalu dini ditolak
  `ReviewWindowActive`). Batas simetris dengan dispute: pada
  `now == submitted_at + review_window` klien masih boleh dispute,
  freelancer belum boleh claim; sesudah itu sebaliknya. Tidak ada detik
  celah/tumpang-tindih.
- Efek sama persis approve (status `Released`, akuntansi
  `released_to_freelancer = amount`, transfer ke freelancer,
  `maybe_complete`), event `MilestoneReleased { via: Timeout }`.
  Inilah mekanisme anti-ghosting inti produk.

### `dispute_milestone(escrow_id, milestone_idx, client) -> Result<(), Error>`

- `client.require_auth()` **dan** `client == escrow.client` (H-3: orang
  asing/freelancer/arbiter tidak bisa membuka sengketa dan mengunci dana).
- Syarat: escrow `Funded` (C-1), milestone `Submitted`,
  `now <= submitted_at + review_window` (terlambat ditolak
  `ReviewWindowExpired`; sesudah jendela, hak freelancer via timeout tidak
  bisa diganggu).
- Efek: status → `Disputed`, `disputed_at = now`, dana tetap terkunci.
  Deadline putusan arbiter = `disputed_at + 1_209_600` (14 hari).
  Event `MilestoneDisputed { escrow_id, milestone_idx, client,
  disputed_at, dispute_deadline }`.

### `resolve_dispute(escrow_id, milestone_idx, arbiter, freelancer_bps: u32) -> Result<(), Error>`

- `arbiter.require_auth()` **dan** `arbiter == escrow.arbiter`. Arbiter
  boleh berupa akun multisig (mis. threshold 2-of-3): `require_auth`
  menuntut otorisasi alamat itu terpenuhi sesuai aturan akunnya; builder
  wajib membuktikan perilaku ini di testnet sebelum diklaim di README/pitch
  (§8).
- Syarat: escrow `Funded` (C-1), milestone `Disputed`,
  `now <= disputed_at + 1_209_600` (sesudah deadline putusan arbiter
  **kehilangan** hak memutus, ditolak `DisputeWindowExpired` — jalur yang
  tersisa hanya fallback), `freelancer_bps <= 10_000` (selain itu
  `InvalidBps`).
- Hitung `to_freelancer = amount * freelancer_bps / 10_000` (checked,
  pembulatan ke bawah; overflow mustahil karena cap total §2),
  `to_client = amount - to_freelancer` (sisa pembulatan ke klien, total
  selalu persis `amount`).
- Efek: status → `Resolved`, akuntansi `released_to_freelancer =
  to_freelancer`, `refunded_to_client = to_client` (M-2), simpan state,
  baru transfer kedua sisi (lewati transfer 0). Event
  `DisputeResolved { escrow_id, milestone_idx, freelancer_bps,
  to_freelancer, to_client, via: Arbiter }`. Lalu `maybe_complete`.

### `claim_dispute_fallback(escrow_id, milestone_idx) -> Result<(), Error>` (baru, H-1)

- **Permissionless**: tanpa parameter pemanggil, tanpa `require_auth`.
  Siapa pun (klien, freelancer, keeper) boleh memicu; tujuan dana tetap
  `escrow.freelancer`/`escrow.client` dengan split tetap, pemanggil tidak
  bisa mengarahkan dana ke dirinya.
- Syarat: escrow `Funded` (C-1), milestone `Disputed`,
  `now > disputed_at + 1_209_600` (terlalu dini ditolak
  `DisputeWindowActive`). Batas simetris dengan `resolve_dispute`: pada
  detik deadline arbiter masih boleh memutus, fallback belum boleh jalan;
  sesudah itu sebaliknya.
- Efek: split fallback 5_000 bps: `to_freelancer = amount * 5_000 / 10_000`,
  `to_client = amount - to_freelancer`; status → `Resolved`, akuntansi
  diisi seperti resolve (M-2), transfer kedua sisi (lewati 0). Event
  `DisputeResolved { escrow_id, milestone_idx, freelancer_bps: 5_000,
  to_freelancer, to_client, via: Fallback }`. Lalu `maybe_complete`.
- Ini menutup satu-satunya status non-terminal tanpa jalan keluar sepihak:
  arbiter hilang/menolak/berkolusi dengan diam tidak lagi mengunci dana.
  Aturan 50/50 diketahui kedua pihak sebelum accept (bagian dari syarat
  yang di-hash `terms_hash`), jadi fallback adalah kesepakatan di muka,
  bukan kejutan. Penggantian arbiter tidak dibangun di v1 — fallback
  membuatnya tidak perlu untuk keamanan dana.

### `refund_expired(escrow_id, milestone_idx, client) -> Result<(), Error>`

- `client.require_auth()` **dan** `client == escrow.client` (H-3).
- Syarat: escrow **`Funded`** — escrow `Created`/`Accepted` ditolak
  `NotFunded`, `Completed`/`Cancelled` ditolak `InvalidStatus` (C-1: tidak
  ada refund atas dana yang tidak pernah disetor); milestone `Pending`;
  `now > deadline` (terlalu dini ditolak `DeadlineNotReached`; batas
  simetris dengan submit `now <= deadline`).
- Efek: status → `Refunded`, akuntansi `refunded_to_client = amount`,
  `released_to_freelancer = 0` (M-2), simpan state, baru transfer `amount`
  kembali ke klien. Event `MilestoneRefunded { escrow_id, milestone_idx,
  amount, via: Expired }`. Lalu `maybe_complete`.
- Milestone `Submitted`/`Disputed` TIDAK bisa di-refund jalur ini
  (melindungi freelancer yang sudah kerja; klien harus dispute dalam
  jendela review, lalu resolve/fallback).

### `cancel_escrow(escrow_id, client) -> Result<(), Error>`

- `client.require_auth()` **dan** `client == escrow.client` (H-3: orang
  asing/freelancer/arbiter tidak bisa membunuh proyek).
- Dua jalur, tidak ada jalur lain:
  1. **Pra-dana** (`Created` atau `Accepted`): tanpa transfer. Semua
     milestone → `Cancelled` (akuntansi tetap 0/0), escrow → `Cancelled`.
  2. **Terdanai** (`Funded`): hanya bila **tidak ada** milestone
     `Submitted`/`Disputed` (begitu ada pekerjaan yang disubmit atau
     sengketa berjalan, pembatalan sepihak dilarang — selesaikan per
     milestone/dispute). Milestone terminal yang sudah ada
     (`Released`/`Resolved`/`Refunded`) tidak disentuh. Setiap milestone
     `Pending` yang tersisa → `Refunded` dengan
     `refunded_to_client = amount` (C-1/M-2), lalu **satu** transfer ke
     klien sebesar jumlah `amount` milestone `Pending` tersebut (lewati
     transfer bila jumlahnya 0). Escrow → `Cancelled`. Jalur ini juga
     menutup M-3: sesudah refund sebagian, klien tidak harus menunggu semua
     deadline untuk menarik sisa milestone `Pending`.
- Urutan wajib: tandai semua status + akuntansi dan simpan state **sebelum**
  transfer. Event `EscrowCancelled { escrow_id, client, refunded_total }`
  (`refunded_total = 0` pada jalur pra-dana).
- Karena milestone yang di-cancel dari escrow terdanai berstatus
  `Refunded` (terminal), `refund_expired` sesudah cancel selalu error —
  refund ganda dari saldo gabungan kontrak mustahil (C-1). Cancel atas
  `Completed`/`Cancelled` ditolak `InvalidStatus`; cancel kedua error.

### `extend_escrow_ttl(escrow_id) -> Result<(), Error>` (baru, H-4)

- **Permissionless**: tanpa `require_auth` pihak mana pun. Siapa pun
  (keeper, UI, pihak escrow) boleh membayar rent untuk memperpanjang umur
  data escrow; fungsi ini tidak mengubah state logis, saldo, atau status.
- Syarat: escrow ada (selain itu `EscrowNotFound`). Efek: `extend_ttl`
  instance storage + entri escrow + **semua** entri milestone escrow itu,
  dengan angka ledger §5.8. Tanpa event (bukan peristiwa bisnis).

### Fungsi baca (tanpa auth, L-3)

- `get_escrow(escrow_id) -> Result<Escrow, Error>` — ID tidak ada:
  `Err(EscrowNotFound)`, bukan panic, bukan `Option`.
- `get_milestone(escrow_id, milestone_idx) -> Result<Milestone, Error>` —
  escrow tidak ada: `Err(EscrowNotFound)`; `milestone_idx >=
  milestone_count`: `Err(MilestoneNotFound)`.
- `escrow_count() -> u64` — jumlah escrow yang pernah dibuat (ID berikutnya).
- `get_token_allowlist() -> (Address, Address)` — `(xlm_token, usdc_token)`
  dari constructor; frontend memverifikasinya terhadap konstanta §2.
- Fungsi baca tidak bisa meng-extend TTL; itulah alasan
  `extend_escrow_ttl` permissionless ada. Frontend membaca state lewat RPC
  simulasi + event (`getEvents`), bukan backend. Retensi event RPC
  terbatas: kuitansi publik harus bisa direkonstruksi dari state persisten
  (`get_escrow` + `get_milestone`: `terms_hash`, `proof_hash`, akuntansi,
  timestamp, status), event hanya pelengkap riwayat (M-7).

## 4. Event

Topik: `("escrow", <nama>)` dengan `escrow_id` (+ `milestone_idx` bila
relevan) sebagai topik terindeks agar frontend bisa filter per proyek;
data event membawa jumlah dan pihak terkait persis seperti dinyatakan per
fungsi §3. Daftar lengkap: `EscrowCreated, EscrowAccepted, EscrowFunded,
MilestoneSubmitted, MilestoneReleased, MilestoneDisputed, DisputeResolved,
MilestoneRefunded, EscrowCancelled, EscrowCompleted`. Rangkaian event +
state persisten sebuah escrow adalah kuitansi publiknya.

## 5. Invariant keamanan (wajib ditegakkan + diuji)

1. **Otorisasi eksplisit per fungsi (H-3):** setiap mutasi `require_auth`
   pihak yang tepat DAN mencocokkan alamat tersimpan, dinyatakan per fungsi
   di §3. Arbiter hanya bisa `resolve_dispute` dalam deadline putusan,
   tidak bisa menyentuh dana di luar sengketa. Hanya dua fungsi
   permissionless (`claim_dispute_fallback`, `extend_escrow_ttl`), keduanya
   tidak bisa mengarahkan dana ke pemanggil.
2. **Penyelesaian escrow di semua jalur terminal (M-1):** helper internal
   `maybe_complete(escrow_id)` dipanggil sesudah `approve_milestone`,
   `claim_timeout`, `resolve_dispute`, `claim_dispute_fallback`, dan
   `refund_expired`: bila escrow `Funded` dan semua milestone terminal,
   status → `Completed` + event `EscrowCompleted { escrow_id, total }`.
   `cancel_escrow` menetapkan `Cancelled` langsung (bukan lewat helper).
   Tidak ada escrow yang tertinggal `Funded` dengan semua milestone
   terminal.
3. **Akuntansi per jalur terminal (M-2):**

   | Jalur | Status akhir | `released_to_freelancer` | `refunded_to_client` |
   |---|---|---|---|
   | approve / claim_timeout | `Released` | `amount` | 0 |
   | resolve_dispute (bps) | `Resolved` | `amount*bps/10_000` | `amount − released` |
   | claim_dispute_fallback | `Resolved` | `amount*5_000/10_000` | `amount − released` |
   | refund_expired | `Refunded` | 0 | `amount` |
   | cancel escrow `Funded` (per milestone `Pending`) | `Refunded` | 0 | `amount` |
   | cancel pra-dana | `Cancelled` | 0 | 0 |

   Akuntansi dan status disimpan **sebelum** transfer token di semua jalur.
4. **Anti double-release & anti refund-tak-terdanai (C-1):** semua mutator
   milestone mensyaratkan escrow `Funded`; transisi hanya dari status
   non-terminal yang sah; status terminal tidak punya transisi keluar;
   status+akuntansi diubah sebelum transfer. Approve/timeout/resolve/
   fallback/refund kedua atas milestone sama selalu error; refund atas
   escrow `Created`/`Accepted` error; refund sesudah cancel error; cancel
   sesudah refund sebagian hanya menyentuh milestone `Pending` tersisa.
5. **Konservasi dana:** untuk tiap escrow yang pernah `Funded`,
   `Σ(released + refunded) + Σ(amount milestone non-terminal) == total`;
   saldo token kontrak ≥ Σ kewajiban non-terminal semua escrow. Tidak ada
   fungsi penarikan bebas dan tidak ada admin (M-4) — dana hanya keluar
   lewat jalur §3 ke pihak tersimpan.
6. **Persetujuan dua pihak & token tepercaya (H-2):** dana tidak bisa
   bergerak sebelum freelancer accept syarat (`terms_hash` cocok) dan token
   lolos allowlist SAC XLM/USDC testnet. Kontrak token palsu yang
   `transfer`-nya tidak memindahkan apa-apa ditolak saat create, bukan
   sekadar diperingatkan UI.
7. **Waktu simetris & sengketa berbatas (H-1):** submit `now <= deadline`
   vs refund `now > deadline`; dispute `now <= submitted_at + review_window`
   vs claim_timeout `now > …`; resolve `now <= disputed_at + 1_209_600` vs
   fallback `now > …`. Tidak ada detik di mana kedua jalur sama-sama bisa
   atau sama-sama tidak bisa bergerak, dan tidak ada status non-terminal
   tanpa jalan keluar berbatas waktu. Deadline/review window dibatasi §2
   (M-3/L-1). Ledger timestamp dipakai apa adanya (toleransi manipulasi
   validator kecil dibanding jendela jam/hari; review window 60 dtk hanya
   mode demo, bukan produksi).
8. **TTL dalam ledger, semua entri, bisa di-keeper (H-4):** satuan
   `extend_ttl(threshold, extend_to)` adalah **ledger** (~5 detik/ledger),
   bukan hari. Angka dikunci: `threshold = 518_400` ledger (~30 hari),
   `extend_to = 1_036_800` ledger (~60 hari). Setiap fungsi mutasi
   (termasuk create/accept/fund/cancel) meng-extend instance storage +
   entri escrow + **semua** entri milestone escrow itu — bukan hanya entri
   yang disentuh — agar milestone idle dan escrow yang menunggu
   deadline/dispute tidak terarsip di tengah proyek. `extend_escrow_ttl`
   permissionless (§3) memungkinkan siapa pun memperpanjang escrow idle
   tanpa auth pihak. (Catatan: skeleton counter memakai
   `extend_ttl(50, 100)` ≈ 500 detik dan akan cepat terarsip; jangan
   andalkan `get_count` skeleton sebagai bukti hidup saat demo/submit.)
9. **Reentrancy ala Soroban:** Soroban tidak punya reentrancy gaya EVM
   (panggilan kontrak bersarang ke kontrak yang sedang berjalan dibatasi
   host), tetapi pola aman tetap wajib: checks-effects-interactions —
   semua perubahan state dan akuntansi selesai sebelum `token.transfer`,
   dan tidak ada state yang dibaca lagi sesudah transfer untuk keputusan.
10. **Aritmetika:** `i128` checked add/mul di penjumlahan total dan split
    bps; cap total §2 membuat overflow split mustahil (L-2);
    `submitted_at + review_window` dan `disputed_at + 1_209_600` checked
    (overflow = `Overflow`, bukan wrap); `amount > 0`; bps ≤ 10_000.
11. **Imutabilitas kesepakatan:** pihak, arbiter, token, nominal, deadline,
    review window, `terms_hash`, dan aturan fallback tidak bisa diubah
    sesudah `create_escrow`; accept mengikat freelancer pada persis nilai
    itu. Perubahan kesepakatan = escrow/link baru (sederhana, bisa diaudit,
    sesuai janji produk). Allowlist token imutabel sejak constructor.

## 6. Error cases (enum `Error`, kode stabil)

Kode 1–16 dipertahankan dari draft sebelumnya; 17–22 baru di revisi ini.
Frontend memetakan kode ini ke pesan Indonesia yang jelas.

`EscrowNotFound=1, MilestoneNotFound=2, Unauthorized=3, InvalidStatus=4,
InvalidAmount=5, InvalidDeadline=6, InvalidParties=7, TooManyMilestones=8,
ReviewWindowActive=9` (claim_timeout terlalu dini),
`ReviewWindowExpired=10` (dispute terlambat),
`DeadlineNotReached=11` (refund_expired terlalu dini),
`DeadlinePassed=12` (submit terlambat), `InvalidBps=13, AlreadyFunded=14,
NotFunded=15` (mutator milestone atas escrow belum terdanai, C-1),
`Overflow=16, TokenNotAllowed=17` (token di luar allowlist, H-2),
`NotAccepted=18` (fund sebelum accept, H-2),
`TermsHashMismatch=19` (accept dengan hash syarat berbeda, H-2/M-7),
`DisputeWindowActive=20` (fallback sebelum deadline putusan, H-1),
`DisputeWindowExpired=21` (resolve sesudah deadline putusan, H-1),
`InvalidReviewWindow=22` (review window di luar 60 dtk–30 hari, M-3/L-1).

## 7. Rencana test

### Unit test (Soroban testutils, wajib hijau sebelum deploy)

Happy path & mekanisme inti:

- Alur penuh: create → accept → fund → submit → approve; saldo
  freelancer/klien/kontrak dan akuntansi persis; status `Completed`.
- Timeout: submit, majukan ledger timestamp melewati review window,
  claim_timeout cair; claim sebelum waktunya / tepat di batas
  `submitted_at + review_window` error `ReviewWindowActive`; dispute tepat
  di batas yang sama masih sah, sesudahnya error `ReviewWindowExpired`.
- Dispute: dispute dalam jendela → resolve 70/30, 0/100, 100/0; pembulatan
  bps ganjil total tetap `amount`, akuntansi kedua sisi persis.
- Refund: milestone `Pending` melewati deadline → refund_expired; refund
  milestone `Submitted` error; submit terlambat error `DeadlinePassed`;
  refund tepat di `deadline` error `DeadlineNotReached`.
- Multi-milestone & multi-escrow: penyelesaian sebagian tidak menutup
  escrow; escrow A tidak bisa menyentuh dana escrow B; invariant konservasi
  §5.5 dicek di akhir tiap skenario.
- Auth tree: `mock_all_auths` untuk logika + minimal satu test `mock_auths`
  eksplisit per peran membuktikan `require_auth` pihak yang benar.

Test negatif per lubang QC (wajib, bukan pelengkap — QA menjadikannya
gerbang):

- **C-1:** refund_expired atas escrow `Created` dan atas `Accepted`
  (deadline lewat) → `NotFunded`, saldo semua pihak tidak berubah, termasuk
  saat kontrak memegang dana escrow lain yang terdanai (skenario drain:
  escrow korban terdanai + escrow penyerang tak terdanai → refund penyerang
  error dan saldo korban utuh). Funded → cancel → refund_expired tiap
  milestone → error. Refund sebagian → cancel → hanya sisa `Pending` yang
  kembali, total kembali ke klien persis `total − yang sudah terminal`;
  refund sesudah cancel itu error. Submit/approve/claim/dispute/resolve/
  fallback atas escrow `Created`/`Accepted`/`Cancelled`/`Completed` →
  error. Double-release: approve lalu approve/timeout/refund/resolve/
  fallback semuanya error; resolve dua kali error; cancel sesudah submit
  error; cancel kedua error.
- **H-1:** dispute → arbiter diam, majukan waktu ≤ deadline putusan →
  fallback error `DisputeWindowActive`, resolve masih sah; majukan waktu
  melewati `disputed_at + 1_209_600` → resolve error
  `DisputeWindowExpired`, fallback oleh orang asing cair persis 50/50
  (termasuk amount ganjil: sisa pembulatan ke klien), akuntansi persis,
  fallback kedua error.
- **H-2:** fund sebelum accept → `NotAccepted`; accept oleh klien/arbiter/
  orang asing → `Unauthorized`; accept dengan `terms_hash` berbeda →
  `TermsHashMismatch`; accept kedua dan accept sesudah cancel → error;
  create dengan token di luar allowlist (termasuk SAC mock kedua yang tidak
  didaftarkan di constructor) → `TokenNotAllowed`; create dengan kedua
  token allowlist → sah. Arbiter = klien atau = freelancer → error.
- **H-3:** orang asing (alamat terautentikasi yang bukan pihak) mencoba
  claim_timeout, dispute_milestone, refund_expired, cancel_escrow — dan
  juga accept, fund, submit, approve, resolve — semuanya `Unauthorized`
  dan state/saldo tidak berubah. Freelancer approve miliknya sendiri,
  klien submit, bukan-arbiter resolve: error.
- **H-4:** konstanta TTL persis 518_400/1_036_800 ledger (assert nilai,
  bukan hari); `extend_escrow_ttl` oleh orang asing tanpa auth pihak
  berhasil dan tidak mengubah state/saldo; `extend_escrow_ttl` ID tak-ada
  → `EscrowNotFound`. (Perpanjangan semua entri pada mutasi diverifikasi
  lewat review kode + smoke testnet, karena testutils tidak memodelkan
  arsip persis seperti jaringan.)
- **M-1:** escrow mencapai `Completed` lewat masing-masing jalur terminal
  secara terpisah: approve saja, claim_timeout saja, resolve saja,
  fallback saja, refund_expired saja, dan campuran; tidak ada yang
  tertinggal `Funded`.
- **M-2:** akuntansi `released_to_freelancer`/`refunded_to_client` persis
  tabel §5.3 di setiap jalur, termasuk cancel terdanai dan cancel pra-dana
  (0/0, status milestone `Cancelled`).
- **M-3/L-1/L-2:** deadline lampau, deadline > now+180 hari, deadline
  menurun antar-milestone, review_window 59 dtk dan > 30 hari, amount
  0/negatif, >20 milestone, total overflow dan total > cap
  `i128::MAX/10_000` → error masing-masing; nilai tepat di batas
  (deadline = now+180 hari, review_window = 60 dan = 30 hari) → sah.
- **M-4:** tidak ada fungsi admin/pause/withdraw/setter di interface
  ter-deploy (cek daftar fungsi hasil build); orang asing tidak punya
  jalur apa pun mengubah allowlist atau menarik dana.
- **L-3:** `get_escrow`/`get_milestone` ID/indeks tak-ada → error berkode
  §6, bukan panic.

### Testnet smoke (sesudah unit hijau, sebelum demo/pitch)

1. Verifikasi derivasi alamat SAC §2, deploy kontrak ke testnet dengan
   constructor berisi kedua alamat itu, catat contract ID + WASM hash +
   hasil `get_token_allowlist()` di STATUS/docs.
2. Akun testnet (friendbot): klien, freelancer, arbiter; bila klaim arbiter
   multisig 2-of-3 dipakai, arbiter adalah akun threshold 2-of-3 dan
   `resolve_dispute` dibuktikan dengan dua tanda tangan — sebelum bukti ini
   ada, pitch/README tidak mengklaimnya.
3. Jalankan skrip smoke alur lengkap: create link → freelancer accept
   (terms_hash cocok) → fund → submit → approve; milestone kedua submit →
   tunggu review window demo 60 dtk → claim_timeout; proyek kedua dispute →
   resolve split. Simpan tx hash tiap langkah sebagai bukti. Jalur fallback
   14 hari tidak bisa didemokan live — dibuktikan unit test + dinyatakan
   jujur sebagai aturan kontrak, bukan demo.
4. Bila jalur USDC diklaim: buktikan trustline kedua pihak + satu escrow
   USDC testnet kecil end-to-end; bila tidak dibuktikan, pitch menyebut
   USDC sebagai allowlist yang tersedia, demo tetap XLM.
5. Verifikasi saldo + event via RPC/explorer; frontend membaca state yang
   sama. Ulangi smoke dari fresh clone mengikuti README (gerbang
   reproduksibilitas).

## 8. Kebutuhan frontend

- Wallet Freighter (testnet), deteksi jaringan salah dengan pesan jelas.
  Frontend memverifikasi `get_token_allowlist()` terhadap konstanta §2
  sebelum menawarkan create/accept/fund.
- **Halaman link escrow** (twist utama): klien membuat proyek dan mendapat
  link yang bisa dibagikan via chat (WhatsApp/Telegram); freelancer membuka
  link, melihat syarat lengkap (pihak, arbiter, token + alamat SAC, nominal
  per milestone, deadline, review window, aturan fallback 50/50), UI
  memverifikasi `terms_hash` isi syarat cocok dengan on-chain, lalu
  freelancer accept dengan wallet-nya. Klien baru bisa fund sesudah status
  `Accepted`. Escrow `Created` yang belum diterima dilabeli jelas
  "menunggu freelancer menerima syarat".
- Tiga peran dalam satu UI (klien/freelancer/arbiter dipilih dari wallet
  terhubung vs pihak escrow), tanpa backend dan tanpa database: state dari
  RPC (`simulateTransaction` untuk baca, `getEvents` untuk riwayat).
  Arbiter multisig 2-of-3: UI menampilkan alamat arbiter apa adanya;
  penandatanganan threshold mengikuti wallet/akun arbiter (dibuktikan di
  smoke §7 sebelum diklaim mulus).
- Halaman: buat proyek (form milestone dinamis, total otomatis, pilihan
  arbiter, pilihan token hanya XLM/USDC allowlist, default review window
  72 jam dengan mode demo 60 dtk berlabel jelas), detail proyek (status per
  milestone, countdown deadline, jendela review, dan deadline putusan
  dispute; tombol aksi sesuai peran+status persis state machine §1–§3,
  termasuk tombol fallback yang muncul untuk siapa pun sesudah deadline
  putusan), halaman kuitansi publik per escrow (state persisten +
  rangkaian event + `terms_hash`/`proof_hash` + link explorer testnet).
- Preflight trustline USDC (M-8): sebelum accept/fund dengan token USDC,
  UI memeriksa trustline klien dan freelancer (Horizon) dan memblokir
  dengan instruksi membuat trustline bila belum ada; kegagalan transfer
  karena trustline ditampilkan sebagai "buat trustline lalu ulangi", bukan
  error generik.
- Hash bukti dan hash syarat: frontend menghitung SHA-256 di browser, hanya
  hash yang naik on-chain (file/isi syarat tetap di luar rantai — jujur di
  pitch).
- Akun demo: panduan friendbot + review window demo 60 dtk berlabel mode
  demo. Nominal ditampilkan dengan desimal token yang benar (XLM/USDC
  testnet 7 desimal).
- Error kontrak (kode §6) diterjemahkan ke pesan Indonesia; kegagalan tanda
  tangan wallet tidak mengubah tampilan state (state selalu dibaca ulang
  dari rantai).

## 9. Di luar cakupan v1 (roadmap jujur, bukan dibangun sekarang)

Mainnet, token selain allowlist SAC XLM/USDC, penggantian arbiter,
arbiter terdesentralisasi/staking, notifikasi off-chain, reputasi/skor,
smart account/passkey untuk pihak non-crypto (track mixtape yang **belum**
dibangun — lihat dokumen gebrakan; yang dibangun v1 adalah arbiter
multisig 2-of-3 sebagai bentuk delegated/shared auth yang realistis),
deposit sewa (Arah C) di atas mesin yang sama. **Arisan (Arah B) dicabut
dari roadmap** — kategori itu sudah diambil lawan dengan bukti on-chain
(Arisan Orbit); menyebutnya sebagai roadmap tidak lagi jujur. Menyebut
sisanya sebagai roadmap lebih kuat daripada membangunnya setengah jadi
sebelum 28 Des.
