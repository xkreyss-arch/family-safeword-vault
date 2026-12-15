# Family SafeWord Vault — QC Adversarial Independen (frontend + probe)

Divisi QC adversarial → PM. 16 Des 2026. Persetujuan Naufal 16 Des 04:16 WIB.
Objek: `docs/family.js` + `docs/family.html` @ `0548a9c`, kontrak
`CB4YFKQIW4LNKT6TBB2LSXQDNJWCZGTBAVGZR2G7OAPJ5DYAEPRZ7S4H` (testnet).
Metode: baca kode sendiri (klaim builder tidak dipercaya), harness unit +
simulasi RPC live **tanpa mengirim tx**, `cargo test --lib` kontrak diulang
sendiri. Kontrak tidak diubah; temuan kontrak dicatat untuk revisi pasca
kill-gate.

## Vonis

**GO untuk E2E Freighter** (divisi berikutnya), sesudah fix frontend di bawah
masuk. Tidak ada temuan Critical. Satu temuan Medium nyata ditemukan probe
(i128 wrap) dan sudah diperbaiki + retest. Batas klaim QC lolos sesudah fix
kecil klaim. Yang belum terbukti live dinyatakan eksplisit di §4 — E2E wajib
membuktikan #6 dengan safeword benar dan jalur Pending penuh.

## 1. Probe mandiri — hasil angka

Harness node (helper `family.js` + SDK vendored yang sama dengan halaman,
RPC `soroban-testnet.stellar.org`, simulasi saja, 0 tx terkirim):

- **Sebelum fix: 94 PASS / 1 FAIL** — fail = temuan F1.
- **Sesudah fix: 96 PASS / 0 FAIL.**
- `cargo test --lib` kontrak diulang: **15/15 PASS** (doctest gagal karena
  `/tmp` VM penuh 100% — lingkungan, bukan kode; `--lib` bersih).

Cakupan unit adversarial: parse amount (8 desimal, nol, negatif, eksponen,
hex, `.5`, pemisah ribuan `1.000.000`, injeksi, NaN/Infinity, >i128);
guardian duplikat/2/4/checksum rusak/alamat kontrak/token/lowercase/payload
XSS; recipient kontrak/token/checksum; delay 0/59/61/3601/negatif ditolak,
60=demo, 86400=safe; cross-check request 9 mutasi field (requester,
recipient, amount, execute_after, status, vetoed_by, approvals
tambah/tukar urutan, null, garbage) semua ditolak, identik lolos; matriks
aksi 9 kombinasi peran/status/waktu (termasuk execute tepat di
`execute_after` aktif, 1 approval sesudah delay tetap mati, 2 approval
sebelum delay tetap mati, vetoed/executed tanpa aksi, requester tidak bisa
approve dua kali tapi tetap bisa veto); terjemahan error #1–#14.

Simulasi RPC live (state terverifikasi ulang: `vault_count=1`, vault 0 saldo
40.000.000 stroop, cap 20.000.000, delay 60 DEMO, request #0 Executed
2 approvals, #1 Vetoed oleh guardian 3):

| Probe | Hasil |
|---|---|
| Allowlist live vs konstanta beku XLM/USDC SAC | persis ✓ |
| Safeword salah (dalam cap) | `Error(Contract, #8)` ✓ |
| Over-cap 3 XLM + safeword salah | `#8` — urutan cek guardian→safeword→cap terbukti; #6 tidak bisa dibuktikan live di sini (§4) |
| Request non-guardian (owner) | `#3` ✓ |
| Amount nol + safeword salah | `#8` (safeword dicek sebelum amount) |
| Execute sesudah veto | `#9` ✓ |
| Double execute | `#9` ✓ |
| Approve request Vetoed / veto request Executed | `#9` / `#9` ✓ |
| Approve non-guardian | `#3` ✓ |
| Execute request tidak ada / vault tidak ada | `#2` / `#1` ✓ |
| Create guardian duplikat / 2 / 4 guardian | `#4` ×3 ✓ |
| Create token di luar allowlist (alamat kontrak) | `#13` ✓ |
| Create cap nol / negatif | `#5` / `#5` ✓ |
| Create valid (simulasi) | diterima, id berikutnya 1 ✓ |
| Create `delay_secs=0` (simulasi) | **diterima kontrak** — temuan C4 |
| Create cap 10^30 stroop (simulasi) | diterima kontrak — cap efektif tak terbatas, pilihan pembuat |
| Fund nol / fund vault tidak ada | `#5` / `#1` ✓ |

## 2. Temuan frontend + status fix

### F1 — Medium — FIXED. Parser nominal tanpa batas atas + SDK i128 wrap diam-diam
`parseAmount7` menerima nominal berapa pun; `nativeToScVal(..., i128)` SDK
vendored **tidak melempar** di atas i128 max — terbukti probe: `2^127`
ter-encode menjadi `-2^127`, `10^39-1` menjadi negatif lain. Akibatnya
dialog konfirmasi fund/cap bisa menampilkan nominal berbeda dari yang
benar-benar ditandatangani (wrap ke negatif → ditolak kontrak #5 membingungkan;
wrap ke positif kecil → dana bergerak lebih kecil dari yang dikonfirmasi).
Tidak ada pihak yang untung, tapi "yang dikonfirmasi = yang ditandatangani"
adalah invarian inti halaman ini. **Fix:** `parseAmount7` menolak
`> i128 max` stroop. Retest hijau termasuk batas persis i128 max.

### F2 — Medium — FIXED. Create vault tanpa ringkasan final; guardian salah ketik tak terdeteksi
Guardian/cap/delay/token imutabel (tidak ada rotasi), tetapi create langsung
ke tanda tangan Freighter tanpa dialog ringkasan — satu-satunya aksi
ireversibel tanpa confirm ringkasan (fund/request/approve/veto/execute
punya). Alamat guardian checksum-valid tapi salah ketik lolos semua validasi
dan tidak bisa diperbaiki. **Fix:** dialog ringkasan final (owner, 3 guardian
penuh, token, cap, delay, peringatan imutabel) + cek keberadaan akun
guardian di Horizon secara lunak (404 pasti = peringatan "belum terbukti
memegang kunci" di ringkasan; kegagalan jaringan tidak memblokir). Pola sama
untuk recipient saat request: akun belum ada di testnet = peringatan ekstra
di dialog konfirmasi.

### F3 — Medium (klaim) — FIXED. Batas "accept peran belum ada" tidak tertulis di UI
Klaim builder bahwa tiga keputusan QC yang belum ada dinyatakan sebagai batas
tertulis tidak akurat untuk accept peran: `grep -i accept family.html
family.js` = 0 hasil sebelum fix. **Fix:** bullet batas di `family.html` +
kalimat di disclosure `family.js` (vault bisa didanai sebelum ketiga
guardian membuktikan kunci; uji request+veto latihan dulu).

### F4 — Low — FIXED. Safeword create tertinggal di DOM sesudah setup berhasil
Input `f-safeword`/`f-safeword2` tidak dibersihkan. **Fix:** dikosongkan
sesudah `create_vault` terkonfirmasi. (Safeword request sudah bersih karena
render ulang menghancurkan form.)

### F5 — Low (klaim) — FIXED. Tagline + saldo statis
"tidak bisa dikuras oleh suara kloningan" tanpa kualifikasi → ditambah
"sendirian" (deepfake yang meyakinkan 2 guardian tetap menang, sudah
dinyatakan di batas). Klaim statis "saldo tercatat 4 XLM" di HTML demo
dihapus — fund permissionless bisa mengubahnya dan halaman membaca live.

### F6 — Low — FIXED sebagian. Token vault tidak dikenal
Allowlist diverifikasi segar sebelum create dan fund (benar), tetapi request
tidak memeriksa token vault. **Fix:** request ditolak bila token vault bukan
XLM/USDC SAC. Veto sengaja **tidak** dibebani cek tambahan — veto harus
cepat; kontrak adalah penegak akhir.

### Lolos review tanpa temuan
- **XSS/escape:** 4 pemakaian `innerHTML` — statis, disclosure statis,
  render detail (semua data chain lewat `escHtml` termasuk atribut
  href/title; prefix explorer tetap), hasil create (id/hash/link di-escape).
  Toast/title/status via `textContent`.
- **Cross-check request vs on-chain:** approve/veto/execute membaca ulang
  `get_request` dan mencocokkan 7 field sebelum kirim; beda = batal + muat
  ulang. Fund/request memakai field ketikan pengguna + dialog konfirmasi;
  field vault yang dipakai (cap/delay/token) imutabel, saldo basi tetap
  ditegakkan kontrak. Jendela cek→tanda tangan (timebounds 300 dtk) aman:
  perubahan state di antaranya membuat tx gagal di kontrak atau tidak
  mengubah recipient/amount yang terikat request.
- **Allowlist vs konstanta beku:** contract ID + SAC hardcoded, diverifikasi
  live saat muat halaman dan segar sebelum create/fund.
- **Validasi:** guardian tepat 3 unik checksum StrKey; recipient G… checksum;
  amount maks 7 desimal >0 (sekarang + batas i128); delay hanya pilihan aman
  1 jam–7 hari atau 60 DEMO berkonfirmasi; safeword setup min 8 + konfirmasi
  ganda, di-hash di browser.
- **Double-click:** guard `busy` sinkron + tombol dinonaktifkan di
  `doAction` dan create.
- **Timebounds:** tulis 300 dtk, baca 60 dtk. **Simulasi selalu sebelum
  submit** (simulate → assemble auth → Freighter sign → submit → poll).
- **Kalimat wajib QC** verbatim di halaman; urutan pertahanan
  2-of-3 → delay → veto → cap → safeword terakhir ditampilkan persis;
  dialog approve menampilkan recipient penuh + peringatan verifikasi nomor
  lama; tombol veto setara approve.
- **Jaringan wallet:** bukan testnet terverifikasi = wallet ditolak, aksi
  mati, demo baca jalan. Ganti jaringan/akun sesudah connect tertahan
  parameter `networkPassphrase`+`address` saat sign dan auth kontrak.
- Catatan Low tanpa fix: tombol execute memakai jam lokal (skew → simulasi
  menolak #10 dengan terjemahan manusia, kontrak otoritatif); `1.000`
  terbaca 1,000 bukan seribu (arah aman: lebih kecil); safeword min 8
  karakter saja — frasa panjang disarankan teks, hash tanpa salt (C7).

## 3. Batas klaim — lolos

- UI: kalimat wajib verbatim ✓, urutan pertahanan ✓, batas tertulis lengkap
  sesudah F3/F5: bukan anti-deepfake mutlak (2 guardian tertipu = cair),
  kolusi 2-of-3, rotasi/cap kumulatif/accept belum ada, safeword plaintext
  terlihat di tx `request_release` + hash bisa ditebak offline, privasi
  publik, TTL/keeper, USDC allowlisted belum dibuktikan di vault ini,
  testnet bisa di-reset, delay demo berlabel DEMO di mana pun muncul.
- README: belum menyebut Family Vault sama sekali (grep 0) — tidak
  melanggar batas; kemasan README urusan divisi lain, wajib ikut batas ini
  bila ditambah. Link footer `index.html` netral.
- Tidak ada klaim safeword=identitas, USDC vault terbukti, pengguna nyata,
  atau mainnet di UI/README.

## 4. Tidak bisa dibuktikan di QC ini (dan alasannya)

- **Over-cap #6 dengan safeword benar (live):** plaintext safeword vault 0
  tidak diketahui QC (hanya hash on-chain) dan urutan cek kontrak
  safeword→cap, jadi simulasi over-cap berhenti di #8. Bukti #6 saat ini:
  unit test kontrak `over_cap_and_over_balance_and_zero_rejected` (diulang
  hijau) + klaim smoke divisi core. **E2E wajib membuktikan #6 live**
  dengan safeword uji yang diketahui (rencana frontend langkah 3).
- **Execute sebelum delay #10 dan 1 approval #11 (live):** vault 0 tidak
  punya request Pending (keduanya terminal) dan QC dilarang mengirim tx.
  Bukti saat ini: unit test `execute_before_delay_rejected` +
  `execute_with_one_approval_rejected` hijau + matriks tombol UI teruji.
  E2E langkah 4/7 membuktikan live. Catatan urutan kontrak: execute
  memeriksa delay sebelum approvals (#10 mendahului #11).
- **K1 accept peran:** kontrak v1 tidak punya accept — K1 hanya terpenuhi
  sebagian (setup + tiap guardian membuktikan kunci lewat aksi). Sudah
  dinyatakan di UI (F3).
- **Jalur tulis Freighter, USDC di vault, delay jam/hari end-to-end:**
  belum dibuktikan siapa pun; jangan diklaim. E2E = Freighter XLM delay
  demo berlabel.

## 5. Temuan kontrak — catat revisi pasca kill-gate, jangan ubah sekarang

- **C1 Cap kumulatif per periode belum ada** (salami di bawah cap per
  request). Dinyatakan di UI.
- **C2 Rotasi guardian/recovery belum ada** — veto griefing menahan dana sah
  tanpa jalan keluar; 2 kunci hilang = terkunci permanen. Dinyatakan di UI.
- **C3 Accept peran guardian belum ada** — funding sebelum 3 guardian
  membuktikan kunci. Dinyatakan di UI sesudah F3.
- **C4 `delay_secs=0` dan cap raksasa diterima kontrak** (terbukti simulasi).
  UI menegakkan pilihan aman, pemanggil kontrak langsung melewatinya —
  vault hasil panggilan langsung bisa tanpa delay sama sekali. Revisi:
  minimum delay di kontrak (mis. ≥3600 kecuali mode demo eksplisit).
- **C5 Tanpa cooldown/kedaluwarsa/satu-request-aktif** — spam request oleh
  guardian: kelelahan veto, UI menolak vault >1000 request, dan
  `extend_vault_ttl` mengiterasi semua request (biaya keeper membengkak).
- **C6 Guardian/recipient boleh alamat kontrak via panggilan langsung** —
  recipient = alamat kontrak sendiri berarti execute mendebit saldo tercatat
  dan mentransfer ke kontrak: dana terperangkap tanpa withdraw. UI membatasi
  G… saja. Revisi: tolak recipient/guardian = kontrak/token.
- **C7 Safeword plaintext di tx request + hash sha256 tanpa salt** — sesudah
  request pertama safeword publik selamanya; sebelum itu hash bisa
  di-brute-force offline. UI menyatakannya eksplisit. Komentar `lib.rs`
  create_vault "The safeword itself never touches the chain" **salah** untuk
  `request_release` — perbaiki komentar/dokumen di revisi. Desain ulang
  (komitmen per request / bukti tanpa plaintext) di luar scope v1; pertahanan
  yang berdiri tetap 2-of-3+delay+veto+cap.
- **C8 TTL/keeper tanpa pendanaan** — vault idle >~60 hari bisa terarsip;
  archive/restore belum terbukti live. Dinyatakan di UI.
- Keputusan spec terkonfirmasi: **veto berlaku sampai execute** (termasuk
  sesudah delay lewat, selama Pending) — konsisten kontrak, UI, dan probe
  P3. Approve cepat tidak memotong delay.

## 6. Commit QC ini

Fix frontend (`family.js`/`family.html`, F1–F6) commit terpisah dari dokumen
ini; secret scan diff bersih (hanya kata "secret" pada kalimat disclosure).
File divisi lain yang untracked tidak disentuh.
