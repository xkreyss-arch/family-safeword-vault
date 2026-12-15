# Family SafeWord Vault — Frontend (divisi Frontend → PM)

Tanggal: 16 Des 2026 (~04:17–04:35 WIB). Persetujuan Naufal 16 Des 04:16 WIB.
Kontrak: `CB4YFKQIW4LNKT6TBB2LSXQDNJWCZGTBAVGZR2G7OAPJ5DYAEPRZ7S4H` (testnet,
`docs/family-vault-contract.md`). QC desain: `docs/family-threat-qc.md`.
Semua testnet, tanpa belanja, secret tidak masuk repo.

## Yang dibangun

- `docs/family.html` + `docs/family.js` — zero-build, memakai `style.css` +
  `vendor/` yang sama dengan TitipTuntas (Stellar SDK 14.4.3, Freighter API
  6.0.1). Link minimal ditambah di footer `docs/index.html`; `app.js` dan
  kontrak/escrow lama tidak disentuh.
- Live (sesudah push): https://xkreyss-arch.github.io/titiptuntas/family.html

Isi persis brief + QC:

- Banner TESTNET; kalimat wajib QC tampil verbatim: *"Safeword is a shared
  secret, not proof of identity. The vault protects you even if the safeword
  leaks: no single person can move the money, every release waits, and any
  guardian can veto."* Urutan pertahanan ditampilkan 2-of-3 → delay → veto →
  cap → safeword terakhir.
- Dua jalur demo jelas di halaman: **A** serangan deepfake diblokir (request
  #1 vault 0, safeword benar/bocor, tetap tidak cair karena delay + veto
  guardian 3), **B** pencairan sah (request #0: request → approve guardian
  kedua → delay lewat → execute cair 1 XLM).
- Demo baca vault 0 tanpa wallet: state + kedua request + timeline event
  dibaca live dari RPC testnet saat halaman dibuka (`?vault=ID` untuk vault
  lain). TTL dibaca dari ledger entries (instance + Vault + semua Request),
  tombol `extend_vault_ttl` + disclosure pembayar rent.
- Freighter connect + deteksi jaringan salah (pola `app.js`: jaringan bukan
  testnet terverifikasi = wallet ditolak, aksi mati, demo baca tetap jalan).
- Setup vault: 3 guardian unik divalidasi checksum StrKey (duplikat dan
  alamat kontrak/token ditolak), allowlist token diverifikasi terhadap
  konstanta beku XLM/USDC SAC sebelum create **dan** fund, safeword di-hash
  SHA-256 di browser dan hanya hash yang dikirim saat create (min. 8
  karakter, konfirmasi dua kali), delay pilihan aman 1 jam/6 jam/24 jam
  (default)/72 jam/7 hari + 60 detik berlabel **MODE DEMO** dengan konfirmasi
  eksplisit, cap darurat per request.
- Fund; request pencairan oleh guardian (safeword dimasukkan, cap + saldo
  dicek UI sebelum tanda tangan dan kontrak menegakkan yang sama);
  approve/veto/execute dengan **cross-check**: sebelum kirim, request dibaca
  ulang dari rantai dan semua field (requester, recipient, amount,
  execute_after, status, approvals, vetoed_by) dicocokkan dengan yang
  ditampilkan — beda = aksi dibatalkan + tampilan dimuat ulang. Dialog
  konfirmasi approve/veto/execute menampilkan recipient penuh + nominal.
- Countdown delay per detik; tombol execute aktif hanya sesudah delay lewat
  **dan** ≥2 persetujuan (render ulang dari state segar saat delay baru
  lewat). Error kontrak 1–14 diterjemahkan bahasa manusia. Link explorer
  untuk kontrak, akun, dan tiap tx di timeline + toast hasil.
- Keamanan UI: semua output chain di-escape (`escHtml`, tidak ada innerHTML
  data chain tanpa escape), amount maks 7 desimal, guardian duplikat
  ditolak, recipient = kontrak/token ditolak, double-click guard (`busy` +
  tombol dinonaktifkan selama tx berjalan), timebounds 300 detik jalur tulis
  / 60 detik baca, simulasi selalu sebelum submit (jalur `invoke` pola
  `app.js`: simulate → assemble auth entries → Freighter sign → submit →
  poll).
- Batas jujur di halaman: bukan anti-deepfake mutlak (2 guardian tertipu =
  cair), kolusi 2-of-3, tidak ada rotasi guardian/recovery (2 kunci hilang =
  terkunci), cap hanya per request (belum kumulatif per periode), privasi
  publik on-chain, TTL/keeper, USDC allowlisted tetapi **belum dibuktikan di
  vault ini**, testnet bisa di-reset, delay demo berlabel. Tiga keputusan QC
  yang belum ada di kontrak v1 (rotasi guardian, cap kumulatif, accept peran
  guardian) dinyatakan sebagai batas tertulis di UI sesuai opsi QC §1 —
  bukan ditemukan juri.

### Temuan jujur: safeword plaintext terlihat di tx request

`request_release(..., safeword: Bytes)` berarti safeword yang diketik ikut
terkirim dalam envelope transaksi dan **terlihat publik selamanya** (bukan
hanya hash-nya yang bisa ditebak offline). UI menyatakan ini eksplisit di
formulir setup, formulir request, dan dialog konfirmasi, serta memperingatkan
jangan memakai safeword yang sama dengan kata sandi lain. Ini memperkuat
alasan safeword tidak boleh dijual sebagai bukti identitas; pertahanan yang
berdiri sesudah safeword bocor tetap 2-of-3 + delay + veto + cap.

## Probe lokal (bukti, 16 Des 2026)

1. **Unit + RPC live** (`node`, helper `family.js` + SDK vendored yang sama
   dengan halaman): **51 PASS / 0 FAIL**. Cakupan: parse amount 7 desimal
   (termasuk penolakan 8 desimal/nol/negatif), guardian duplikat/checksum
   rusak/=kontrak ditolak, recipient = kontrak/token ditolak, delay non-aman
   ditolak UI, error 1–14 bahasa manusia, cross-check request (sama persis
   lolos; recipient/amount/approvals beda ditolak), matriks aksi
   (approve/veto/execute per peran+status+waktu), allowlist live persis
   konstanta beku, `vault_count` = 1, vault 0 saldo 4 XLM cap 2 XLM delay 60
   DEMO, request #0 Executed 2 approvals, request #1 Vetoed oleh guardian 3.
2. **Simulasi (tanpa kirim tx)**: `create_vault` valid diterima simulasi
   (id berikutnya 1); create guardian duplikat ditolak `Error(Contract, #4)`;
   request 3 XLM > cap 2 XLM dari guardian 1 ditolak — urutan cek kontrak
   guardian → safeword → cap, dan plaintext safeword demo tidak diketahui
   divisi frontend (hanya hash), jadi penolakan teramati `#8`
   InvalidSafeword; penolakan over-cap `#6` sudah dibuktikan live divisi core
   (`docs/family-vault-contract.md`) dan guard cap UI diuji unit. Execute
   sesudah veto ditolak `#9`.
3. **Server statis lokal**: `family.html`/`family.js`/`style.css`/vendor
   semua HTTP 200; kalimat wajib QC + Jalur A/B + label DEMO terverifikasi di
   HTML tersaji.
4. **Render headless Chromium** (Playwright chromium-1187 di mesin ini):
   halaman dirender terhadap RPC testnet live — allowlist terverifikasi,
   vault 0 tampil saldo 4.0000000 XLM, 3 guardian, request #0 Executed 2/3,
   request #1 Vetoed 1/3 diveto guardian 3, timeline event
   VaultCreated/ReleaseExecuted/ReleaseVetoed, TTL sisa ~1.036.498 ledger
   (~60,0 hari), peran pengunjung tanpa wallet. Catatan lingkungan: Chromium
   VM ini tidak bisa mencapai RPC lewat proxy egress (CA), jadi probe render
   memakai salinan /tmp dengan endpoint RPC diarahkan ke proxy lokal
   same-origin — kode render identik, hanya endpoint yang beda; file terkirim
   tetap memakai `https://soroban-testnet.stellar.org`. Tanpa proxy itu,
   halaman menampilkan error RPC secara anggun dan demo statis tetap terbaca
   (terverifikasi juga).

Yang **belum** dibuktikan divisi ini (jangan diklaim): tx write via Freighter
di browser nyata (kill-gate divisi berikutnya, rencana di bawah), USDC di
vault, delay produksi jam/hari end-to-end, pengguna nyata.

## Rencana E2E Freighter kill-gate (divisi berikutnya)

Prasyarat persis pola `docs/freighter-e2e.md` (terbukti 15 Des): ekstensi
Freighter/Varial 5.54.0 resmi dari GitHub releases `stellar/freighter`
(SHA-256 aset terverifikasi), dimuat unpacked di Chromium Playwright headful
di bawah Xvfb, profil terisolasi di luar repo, egress via forwarder CONNECT
lokal + CA egress diimpor ke NSS DB HOME terisolasi (bukan
ignore-certificate-errors). Secret akun uji disimpan mode 600 di luar repo,
tidak pernah dicetak/direkam/di-commit; persiapan wallet tidak direkam.

Akun: **5 akun Friendbot baru** khusus E2E (owner, guardian 1/2/3, recipient),
masing-masing 10.000 XLM testnet, diimpor ke ekstensi (jaringan **Test Net**),
pergantian peran = ganti akun aktif. Safeword uji frasa khusus E2E (bukan
rahasia nyata), dicatat di file mode 600 yang sama. Vault uji: cap **2 XLM**,
delay **60 detik MODE DEMO berlabel** (satu-satunya cara kill-gate selesai
dalam jendela; label DEMO wajib di screenshot/video).

Langkah persis (semua lewat UI live `family.html`, tanda tangan popup
Freighter sungguhan; catat tx hash + ledger tiap langkah):

| # | Langkah | Akun aktif | Bukti yang dicatat |
|---|---|---|---|
| 0 | Connect di jaringan salah (Public) → ditolak UI; ganti Test Net → terhubung | Owner | screenshot penolakan jaringan |
| 1 | **Setup**: create vault (3 guardian, XLM, cap 2, delay 60 DEMO, safeword di-hash browser) | Owner | tx create, vault id, link `?vault=ID` |
| 2 | **Fund** 5 XLM | Owner | tx fund, saldo tercatat 5 XLM |
| 3 | **Cap (K4)**: request 3 XLM safeword **benar** → ditolak UI sebelum tanda tangan; buktikan kontrak: simulasi RPC request yang sama (safeword benar) → `Error(Contract, #6)` | Guardian 1 | screenshot penolakan UI + output simulasi #6 |
| 4 | **Serangan diblokir (K3+K6)**: request 1 XLM safeword **benar** (anggap bocor) → Pending 1/3, execute nonaktif (delay + persetujuan kurang) | Guardian 1 | tx request, screenshot countdown + execute mati |
| 5 | **Veto**: guardian 3 memveto → Vetoed permanen; execute tidak tersedia (simulasi execute → `#9`) | Guardian 3 | tx veto, status Vetoed |
| 6 | **Safeword salah (K6)**: request safeword salah → simulasi menolak `#8`, toast bahasa manusia, tidak ada tx terkirim | Guardian 1 | screenshot toast #8 |
| 7 | **Cair sah terdelay (K2+K5)**: request 1 XLM safeword benar → guardian 2 approve (2/3) → execute **sebelum** 60 detik: tombol nonaktif + countdown (K2); tunggu delay lewat → execute (akun mana pun, mis. owner) → Executed | G1 → G2 → Owner | tx request/approve/execute, saldo recipient +1 XLM persis, saldo vault 4 XLM |
| 8 | Verifikasi independen di luar UI: RPC `getTransaction` semua tx SUCCESS, `get_vault`/`get_request` persis, saldo Horizon recipient | — | tabel tx hash + ledger |

Pemetaan QC kill-gate: K1 setup 2-of-3 tiga guardian berbeda — **deviasi
jujur**: kontrak v1 tidak punya langkah accept peran guardian, jadi K1
terpenuhi sebagian (setup + tiap guardian membuktikan kunci lewat
request/approve/veto di langkah 4/5/7); K2 langkah 7; K3 langkah 4–5;
K4 langkah 3 (UI + simulasi kontrak, karena UI yang benar memang tidak akan
mengirim tx over-cap); K5 langkah 7; K6 langkah 4+6. Gagal satu K1–K4 =
kill-gate gagal, kembali TitipTuntas kemasan.

## Risiko / catatan untuk PM

- Safeword plaintext publik di tx request (di atas) — pertimbangkan untuk
  pitch: jangan pernah menampilkan safeword uji di video selain frasa demo
  yang memang dinyatakan bocor.
- Tiga keputusan wajib QC (rotasi, cap kumulatif, accept) belum di kontrak;
  UI menyatakannya sebagai batas. Bila PM memutuskan menambahkannya, itu
  kontrak baru + frontend menyesuaikan — di luar scope divisi ini.
- `vault_count` masih 1 saat probe (belum ada vault lain); E2E akan membuat
  vault 1.
