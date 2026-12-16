# Family SafeWord Vault — harness E2E Freighter v3 (siap, belum dijalankan)

Status 16 Des 2026: frontend di repo sudah menunjuk kontrak v3
`CD6NFUI6NXKPTKR5XCIKQRS3RLK57JQZHF4RUPEX6VQ6MT6HJG5CM7ZD` (M1 ditutup:
proposal rotasi kedaluwarsa tidak memblokir rilis, `expire_rotation`
permissionless — `docs/family-vault-v3.md`, frontend
`docs/family-frontend-v3.md`) dan probe read-only + render di folder ini
PASS melawan testnet. **E2E Freighter di atas v3 belum dijalankan** dan
tidak diklaim di sini. Dokumen ini adalah rencana + interface yang
diasumsikan agar sesi final tinggal eksekusi.

Yang sudah ada dan dipakai ulang:

- Pola browser nyata kill-gate v1: `docs/family-e2e.md` (ekstensi
  Freighter resmi unpacked, Chromium Playwright headful/Xvfb, profil
  terisolasi di luar repo, akun uji Friendbot, secret mode 600 di luar
  repo — tidak pernah masuk repo/chat/screenshot persiapan wallet).
- Media + skema hasil v1: `media-e2e-family/` (screenshot bernomor
  `00-…` s.d. `29-…`, `results.json` berisi hash tx publik + sim error).
  Folder media tidak di-commit.
- Probe read-only: `probe-readonly.cjs` (simulasi RPC + encoding argumen UI)
  dan `render-probe.cjs` (menjalankan `family.js` asli dengan DOM stub
  melawan RPC live, memastikan detail vault demo me-render label DEMO,
  accept 3/3, cap kumulatif, panel rotasi kosong, ID v3) di folder ini (simulasi RPC,
  0 tx, tanpa secret). Jalankan sebelum dan sesudah E2E; untuk kontrak
  final lain: `CONTRACT_ID=<C…> node scripts/family-v2-e2e/probe-readonly.cjs`
  (tambah `SKIP_VAULT0=1` bila vault 0 bukan snapshot demo v3).
- Template hasil: `results-template.json` di folder ini.

Yang belum ada: driver Playwright yang mengklik popup Freighter tidak
pernah disimpan di repo (sesi v1 menjalankannya dari luar repo). Sesi
final menulis driver mengikuti pola `docs/freighter-e2e.md` +
`docs/family-e2e.md`, memakai selektor di bawah. Jangan mengklaim
harness ini sebagai bukti E2E — bukti adalah tx publik + media sesi final.

## Interface yang diasumsikan (kontrak final wajib cocok, atau UI diubah dulu)

Fungsi tulis yang dipanggil UI (`docs/family.js`), urutan argumen persis:

- `create_vault(owner, guardians[3], token, safeword_hash:BytesN<32>,
  safeword_salt:BytesN<16>, emergency_cap:i128, delay_secs:u64, demo_mode:bool)`
  — hash = `sha256(salt || safeword)`, salt acak 16 byte dari browser.
- `accept_guardian(vault_id, guardian)` — fund/request terkunci sampai 3/3.
- `fund(vault_id, from, amount)`, `request_release(vault_id, requester,
  recipient, amount, safeword:Bytes)`, `approve/veto(vault_id, request_id, guardian)`,
  `execute(vault_id, request_id)`, `expire_request(vault_id, request_id)`.
- `propose_rotation(vault_id, proposer, old_guardian, new_guardian)`,
  `approve_rotation(vault_id, guardian)`, `cancel_rotation(vault_id, caller)`,
  `execute_rotation(vault_id)`, `expire_rotation(vault_id)` (permissionless,
  hanya proposal kedaluwarsa; proposal hidup → `#28`, tanpa proposal → `#24`;
  proposal kedaluwarsa juga di-auto-clear atomik oleh `request_release`).
- `extend_vault_ttl(vault_id)`; baca: `get_vault`, `get_request`,
  `vault_count`, `get_token_allowlist`.
- Field `Vault` yang dirender: `owner, guardians, token, safeword_hash,
  safeword_salt, emergency_cap, delay_secs, demo_mode, balance,
  request_count, created_at, accepted_guardians, active_request,
  executed_releases[{executed_at,amount}], cooldowns, rotation[0..1]`.
  `ReleaseRequest`: `requester, recipient, amount, execute_after,
  expires_at, status (Pending/Executed/Vetoed/Expired), approvals, vetoed_by`.
- Error yang diterjemahkan UI: 1–28 (15 delay floor/demo, 16 cap 24 jam,
  17 accept belum 3/3, 18 sudah accept, 19 request aktif, 20 cooldown,
  21 request kedaluwarsa, 22 alamat bukan akun polos, 23 rotasi hidup
  memblokir, 24 tidak ada proposal rotasi, 25 rotasi belum siap, 26 salt,
  27 proposal rotasi kedaluwarsa, 28 proposal rotasi belum kedaluwarsa).

Bila kontrak final mengubah field/error di atas, frontend + probe ini
wajib diperbarui dan di-probe ulang **sebelum** E2E final — E2E tidak
boleh menemukan mismatch interface.

## Selektor UI untuk driver

- Hubungkan: `#btn-connect`, status `#wallet-info`, allowlist `#allowlist-status`.
- Demo tanpa wallet: `#btn-demo`; buka vault: `#open-id` + `#btn-open`
  (atau `?vault=ID`).
- Create: `#f-g1 #f-g2 #f-g3 #f-token #f-cap #f-delay #f-safeword
  #f-safeword2 #btn-create`, hasil `#create-result`.
- Detail vault (tombol `data-act`): `accept_guardian`, `fund`
  (`#fund-amount`), `request_release` (`#req-recipient #req-amount
  #req-safeword`), `approve`/`veto`/`execute`/`expire_request`
  (+ `data-req=<id>`), `propose_rotation` (`#rot-old #rot-new`),
  `approve_rotation`, `cancel_rotation`, `execute_rotation`, `expire_rotation`
  (hanya tampil saat proposal kedaluwarsa),
  `extend_vault_ttl`, `reload`. Toast hasil/error: `#toast`.
- Konfirmasi `confirm()` browser muncul sebelum tiap tx tulis — driver
  wajib menerima dialog secara eksplisit per langkah (screenshot teksnya
  untuk langkah kunci), bukan auto-accept membabi buta.

## Skenario final (satu vault DEMO cap 2 XLM delay 60 detik + satu vault non-demo)

Akun: owner, guardian 1–3, guardian baru (rotasi), recipient — semua
Friendbot testnet, secret di luar repo. Safeword uji dinyatakan bocor
seperti kill-gate v1. Semua tx tulis lewat UI + popup Freighter nyata;
penolakan dibuktikan toast UI + simulasi RPC error yang sama (0 tx).

1. **Demo tanpa wallet**: buka halaman utama (`docs/index.html`) tanpa connect — vault 0
   termuat, label MODE DEMO + accept 3/3 + sisa kuota 24 jam terlihat.
2. **Create DEMO** (owner): cap 2, delay 60 DEMO, 3 guardian. Screenshot
   konfirmasi berlabel DEMO. Catat vault id + tx.
3. **Fund sebelum accept ditolak**: tombol fund nonaktif (accept 0/3);
   simulasi `fund` → `#17`.
4. **Accept 3/3**: G1 accept (1/3, fund tetap terkunci), G2 (2/3),
   G3 (3/3, fund terbuka). Screenshot tiap tahap; accept ulang G1 → `#18` (sim).
5. **Fund 5 XLM** (owner).
6. **Negatif request**: safeword salah → toast `#8`, tanpa popup/tx;
   nominal 3 XLM > cap → blokir UI + sim `#6`; recipient alamat kontrak
   → blokir UI + sim `#22`.
7. **Serangan diveto**: G1 request 1 XLM safeword benar/bocor → Pending
   1/3, execute nonaktif; G3 veto → Vetoed; sim execute sesudah veto `#9`.
8. **Cair sah**: G2 request 1 XLM (menghindari cooldown G1), G1 approve
   (2/3), execute sebelum delay nonaktif + sim `#10`, tunggu 60 detik,
   execute (owner) → recipient +1 XLM persis, vault 5→4, sisa kuota
   24 jam tampil 1 XLM.
9. **Cap kumulatif anti-salami**: G3 request 1,5 XLM → blokir UI
   (sisa kuota 1) + sim `#16`; request tepat 1 XLM diterima UI lalu
   diveto G1 sebagai pembersihan (batas persis, dana tidak bergerak).
10. **Rotasi**: owner propose G3 → guardian baru. Selama pending:
    request ditolak UI + sim `#23`; approve rotasi oleh G3 (yang diganti)
    sim `#3`; G1 + G2 approve rotasi (2/2); execute rotasi sebelum delay
    sim `#25`; tunggu delay; execute rotasi (owner, permissionless).
11. **Re-accept guardian baru**: accept tampil 2/3, fund/request
    terkunci (sim fund `#17`); guardian baru accept → 3/3.
12. **Guardian baru berfungsi**: guardian baru request 0,5 XLM
    (di bawah sisa kuota 1), G1 approve, tunggu delay, execute →
    recipient +0,5, vault 4→3,5, total cair 24 jam 1,5 dari cap 2.
13. **Vault non-demo floor**: create kedua delay 1 jam (non-demo) —
    berhasil; sim create delay 3599 non-demo → `#15`, demo delay 61 →
    `#15`. Accept 3/3 + fund kecil; request boleh dibuat lalu diveto.
    Pencairan delay 1 jam end-to-end **tidak** diklaim dari sesi ini
    kecuali benar-benar ditunggu.
14. **Verifikasi independen**: RPC `getTransaction` semua tx SUCCESS;
    `get_vault`/`get_request` akhir persis rencana; saldo Horizon
    recipient berubah persis; probe read-only PASS; secret scan repo
    bersih; media bernomor + `results.json` lengkap di folder media
    sesi final (tidak di-commit tanpa keputusan PM).

Cooldown `#20`, expiry request `#21`, dan proposal rotasi kedaluwarsa
(`expire_rotation` sukses / auto-clear di request) tidak bisa ditunggu
dalam sesi (1 jam/7 hari) — buktikan via simulasi + unit test, nyatakan
sebagai batas, jangan diklaim E2E.

## Kesiapan per 16 Des 2026

- Frontend v3 di repo: config v3, accept 3/3, rotasi + expire rotasi
  kedaluwarsa, cap kumulatif, delay floor/demo label, onboarding guardian
  bahasa sederhana, demo vault 0 v3 tanpa wallet. Syntax check + probe
  helper murni + probe read-only/render live PASS (lihat
  `docs/family-frontend-v3.md`).
- Belum: push/Pages (token tanpa workflow scope menahan stack),
  E2E Freighter di atas v3, CI hijau publik.
