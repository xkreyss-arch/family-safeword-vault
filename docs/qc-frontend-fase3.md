# QC+QA Frontend Fase 3 — TitipTuntas

Tanggal: 15 Des 2026 malam WIB. Objek: frontend live
https://xkreyss-arch.github.io/titiptuntas/ commit `a95d4a7`
(`docs/index.html`/`app.js`/`style.css`/`vendor/`), kontrak testnet
`CD3N653PHBSCWWR7Y74IN6XYSUOJEL4QQHCVXRDB3OR4FEUXWAPWHRQV`.
Acuan: `docs/frontend-fase3.md`, `docs/qc-fase2.md` §5, INTERFACE §8.
Kontrak/INTERFACE tidak diubah. Testnet saja, tanpa belanja.

## Vonis

- **QC: GO** (sesudah perbaikan di bawah; tidak ada Critical/High terbuka).
  Satu High ditemukan dan diperbaiki langsung sebelum lapor.
- **QA: PASS** untuk jalur baca/demo/Pages/fresh-clone.
- **Batas uji (jujur): tanda tangan Freighter end-to-end TIDAK teruji** —
  tidak ada browser/ekstensi di mesin ini. Jalur write hanya terverifikasi
  statis + simulasi baca dengan SDK vendor yang sama. Jangan klaim
  "Freighter terbukti" sebelum uji browser nyata (syarat QC fase 2 §5.5
  masih menyisakan ini).

## Temuan & status perbaikan

### High — diperbaiki

- **H-1. Badge "hash syarat cocok" bisa menipu freelancer.**
  Sebelum: `termsOk = sha256(canonicalTerms(terms)) === esc.terms_hash`
  saja. Klien jahat yang membuat escrow manual (bukan lewat UI) bisa
  menyimpan hash syarat "100 XLM, review 72 jam, arbiter X" di escrow
  on-chain yang sebenarnya 1 stroop, review 60 detik, arbiter lain —
  halaman menampilkan judul/deskripsi syarat + badge ✓ dan tombol accept
  aktif, karena field syarat tidak pernah dibandingkan dengan state
  on-chain. Reproduksi node harness: `termsOk=true` pada mismatch
  nominal/arbiter/review.
  Sesudah: `termsMatchChain()` (`docs/app.js:119`) wajib cocok persis —
  klien/freelancer/arbiter, token+simbol, jumlah milestone, nominal,
  deadline, review window per milestone — selain hash. Badge membedakan
  "hash cocok tapi isi BEDA dari on-chain — accept dinonaktifkan".
  Harness pasca-fix 18/18 PASS (legit lolos; mismatch nominal/arbiter/
  review/token/deadline/jumlah milestone/garbage semua ditolak).

### Medium — diperbaiki (murah & aman)

- **M-1. Timebounds tx 60 detik** untuk jalur tanda tangan: meninjau di
  Freighter >60 dtk = tx kedaluwarsa. Jalur `invoke` sekarang 300 detik
  (`app.js:186,267`), baca tetap 60.
- **M-2. Race muat & klik ganda:** membuka escrow lain saat TTL/event
  escrow lama masih jalan bisa menimpa tampilan (TTL/event escrow salah);
  tombol aksi bisa diklik dua kali selama tx berjalan; sesudah tx gagal
  state basi tetap tampil. Diperbaiki: generation guard `loadGen`,
  guard `busy` di aksi+create, baca ulang state sesudah error aksi.
- **M-3. Timeline event terpotong diam-diam:** pindaian berhenti di chunk
  10.000 ledger pertama yang memuat event escrow dan `limit:100` tanpa
  paginasi — event lama hilang tanpa catatan. Sekarang pindai seluruh
  retensi + paginasi cursor (cap 60 halaman) dan tampilkan catatan
  "timeline mungkin tidak lengkap" bila cap/range retensi tercapai.
  Terverifikasi live: escrow 0 = 8 event, escrow 1 = 7 event, urutan
  Created→…→Completed, 13 halaman RPC.
- **M-4. TTL keeper menyesatkan:** entri ledger yang hilang ter-`filter`
  sehingga sisa TTL terlihat sehat; tombol extend aktif walau sisa
  >518.400 ledger padahal `extend_ttl(threshold, …)` kontrak no-op di
  atas ambang (fee terbuang, user merasa sudah memperpanjang); error
  TTL/event ditelan `.catch(()=>{})`. Sekarang: entri hilang = peringatan
  eksplisit, tombol extend hanya aktif bila sisa <518.400 + konfirmasi
  pembayar rent, error TTL ditampilkan.
- **M-5. Preflight USDC:** saldo `0.0000000` membuat `parseAmount7`
  melempar "Nominal harus > 0" (pesan salah, walau fail-closed);
  trustline limit 0 / `is_authorized=false` lolos preflight; cancel
  escrow Funded ber-USDC tanpa preflight. Ketiganya diperbaiki.
- **M-6. Persentase resolve via `parseFloat`:** `"70abc"`→70%,
  `"7o"`→7%, `"1e2"`→100% (dialog konfirmasi nominal mengurangi risiko,
  tapi tetap jebakan). Sekarang regex ketat 0–100 maks 2 desimal,
  bps dihitung integer.
- **M-7. Validasi longgar:** alamat pihak hanya regex bentuk (checksum
  StrKey tidak dicek — `GAAA…` lolos); jaringan Freighter tak dikenal/
  kosong lolos connect; tombol accept/fund aktif walau deadline
  milestone pertama lewat (kontrak menolak `InvalidDeadline`).
  Diperbaiki: `StrKey.isValidEd25519PublicKey` bila SDK termuat,
  jaringan wajib terverifikasi testnet, accept/fund nonaktif + alasan
  sesudah deadline pertama.

### Low — diperbaiki

Escape HTML field dari rantai/RPC di timeline & detail (event
ms/tx/ledger, status/token/terms_hash/proof); validasi ID escrow dari
URL (NaN/negatif/pecahan); cap `milestone_count` 1–20 dari RPC; hapus
`onclick` inline link hasil create; kegagalan clipboard ditangani;
judul proyek kosong (spasi) ditolak; sha256 bundle vendor dicatat di
`docs/vendor/README.md`.

### Low — dicatat, tidak diubah (alasan)

- Tanpa CSP meta: menambahkannya tanpa uji browser berisiko mematahkan
  alur Freighter untuk juri; nilai dulu di uji browser nyata.
- Batas tombol memakai jam klien; skew bisa mengaktifkan/menonaktifkan
  sesaat di perbatasan — kontrak yang menegakkan, error diterjemahkan.
- Proof hash tempelan 64-hex bisa dipakai ulang antar-milestone (hash
  dari teks terikat escrow+milestone; tempelan adalah pilihan freelancer).
- Fallback ID escrow hasil create (`escrow_count-1` bila retval kosong)
  bisa menunjuk escrow orang lain saat race — fail-closed karena cek
  hash+field H-1, hanya membingungkan.
- Fragment `terms` sangat besar = beban render di browser pembuka
  sendiri (self-DoS); link dari `file://` tidak valid (Pages adalah
  jalur resmi). Pemetaan error heuristik (`not authorized`→trustline,
  `cancel`→batal wallet) bisa salah label pada error tak dikenal;
  kode kontrak 1–22 dipetakan lebih dulu dan persis.

### Diperiksa bersih (tanpa temuan)

- **XSS:** judul/deskripsi syarat, judul milestone, alasan tombol, nama
  event di-escape (`escHtml`); sisanya `textContent`. Payload
  `<img onerror>` di judul syarat terikat hash dan tampil sebagai teks.
- **Allowlist:** `get_token_allowlist()` dibandingkan persis konstanta
  INTERFACE §2 dan diverifikasi ulang sebelum create/accept/fund;
  contract ID hardcoded, tidak ada parameter URL yang menggantinya.
- **Hash nol / pihak sama / pihak = kontrak-token:** ditolak di UI
  (`hexToBytes`, `validateParties`); accept dengan terms_hash nol
  on-chain ikut terblokir.
- **Matriks tombol peran/status:** batas submit/refund/dispute/claim/
  resolve/fallback cocok persis kontrak (termasuk kesetaraan di detik
  perbatasan; harness 19/19), approve terlambat tersedia, fallback
  permissionless sesudah deadline putusan, cancel hilang bila ada
  Submitted/Disputed, aksi sah tidak hilang untuk peran yang benar.
- **Nominal:** BigInt 7 desimal, >7 desimal ditolak, pemisah ribuan
  `1.000.000` ditolak (bukan salah baca), overflow JS tidak ada.
- **Klaim:** banner testnet mencolok; USDC "allowlisted, belum smoke,
  butuh trustline" di form+detail+aturan; tidak ada klaim multisig/
  mainnet; demo 60 detik berlabel; alamat kontrak dilabeli "bukan tujuan
  transfer manual" + peringatan jangan kirim manual.
- **Secret:** scan pola secret key `S…` di `app.js`/`index.html`/README
  = 0. `READ_SOURCE` adalah alamat publik akun smoke untuk simulasi baca.

## QA reproduksi (live, 15 Des 2026 malam WIB)

- **Pages HTTP 200** untuk `/`, `app.js`, `style.css`, kedua bundle
  vendor; `app.js` live byte-identik workspace sebelum fix
  (sha256 `fb536980…`), judul halaman benar.
- **RPC read-path** dengan SDK vendor yang sama persis dengan halaman:
  allowlist persis XLM+USDC; derivasi SAC USDC dari issuer
  `GBBD47IF…` cocok `CBIELTK6…`; `escrow_count=2`; escrow 0 Completed
  total 3 XLM (ms0 Released 1 XLM review 3600, ms1 Released 2 XLM
  review 60 demo); escrow 1 Completed (Resolved 2,1/0,9 XLM);
  TTL entries 4/4 ditemukan, sisa ±1.036.318 ledger (~60 hari) —
  kunci ledger yang dibangun UI benar.
- **Fresh clone** repo publik: HEAD `a95d4a7`, file frontend +
  `.nojekyll` ada, `app.js` identik, README memuat link Pages (2×),
  secret scan 0.
- **Node harness logika murni:** pra-fix 19/19 (termasuk reproduksi
  H-1/M-5/M-6/M-7), pasca-fix 18/18 + regresi 19/19; `node --check`
  bersih.
- **Tidak teruji:** Freighter sign/submit end-to-end dan render visual
  browser (tidak ada browser di mesin ini) — dinyatakan sebagai batas,
  bukan PASS.

## Syarat QC fase 2 §5 — status

1–4, 6–10 terpenuhi di kode dan kini diperkuat H-1/M-3/M-4/M-5.
5 (auth entries hasil simulasi termasuk sub-invoke SAC) terpenuhi di
kode `assembleTransaction`; uji Freighter browser nyata masih sisa
dan wajib sebelum klaim write-path terbukti.

Probe ulang sesudah fix: commit `4eca8c7` ter-push, Pages menyajikan
`app.js` baru byte-identik (sha256 `b6e1b421…`, HTTP 200).
