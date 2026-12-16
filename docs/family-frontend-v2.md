# Family SafeWord Vault — frontend v2 + kesiapan E2E (Divisi Frontend → PM)

Tanggal: 16 Des 2026. Persetujuan Naufal 16 Des 09:59 WIB (lanjut frontend
v2/E2E termasuk git/tooling). Kontrak target:
`CAARZDP6Q5XUUM56ZU72LZTAGATW3B3TAWDA67DHWT63QLKJRYCJVDCH` (v2 testnet).
Tanpa belanja/mainnet/kirim luar/kontak/secret; JejakPanen tidak disentuh.

## Yang dikerjakan

- **Config live v2**: `docs/family.js` menunjuk kontrak v2 (v1 hanya
  konstanta bukti kill-gate, tidak dipakai UI). Allowlist XLM/USDC tetap
  diverifikasi dari rantai sebelum create/fund.
- **Accept peran 3/3 (C3)**: checklist per guardian di detail vault,
  tombol "Saya menerima peran guardian" untuk guardian yang belum
  accept, fund/request terkunci di UI (dan kontrak) sampai 3/3,
  termasuk re-accept guardian hasil rotasi.
- **Rotasi (C2)**: panel rotasi — usulkan (owner/guardian), setujui
  (2 guardian selain yang diganti), batalkan (owner), eksekusi
  permissionless sesudah delay; cross-check state rotasi segar dari
  rantai sebelum tiap aksi; request ditolak selama rotasi pending.
- **Cap kumulatif (C1)**: cap ditampilkan per request DAN per 24 jam,
  sudah-cair 24 jam + sisa kuota dihitung dari `executed_releases`
  (jendela `(now-86400, now]` persis kontrak), guard UI anti-salami
  sebelum tanda tangan, error `#16` diterjemahkan.
- **Delay floor/demo label (C4)**: create mengirim `demo_mode` eksplisit;
  60 detik hanya mode DEMO berlabel di kontrak dan UI, non-demo wajib
  ≥1 jam (floor kontrak, error `#15`). Vault DEMO berlabel di detail.
- **Salt safeword (C7)**: salt acak 16 byte dari browser,
  hash `sha256(salt || safeword)`; salt publik ditampilkan; disclosure
  jujur plaintext saat request + brute-force safeword lemah.
- **C5/C6/C8 di UI**: satu request aktif, cooldown per guardian,
  kedaluwarsa request + tombol expire, veto sesudah expiry, recipient/
  guardian baru wajib akun polos G…, error 15–27 diterjemahkan bahasa
  Indonesia, TTL keeper tetap.
- **Onboarding guardian dibantu keluarga**: seksi panduan bahasa
  sederhana di `family.html` (tiga tombol: terima peran/setuju/veto;
  pendamping tidak boleh meminta seed/kata sandi; ragu = veto; telepon
  nomor lama) + langkah accept bernomor di detail vault.
- **Demo tanpa wallet**: vault 0 v2 dibaca live — label MODE DEMO,
  accept 3/3, rotasi + re-accept, request #0 Executed (kuota 24 jam
  terpakai), request #1 Vetoed guardian hasil rotasi. Teks demo
  menyatakan E2E Freighter v2 belum dijalankan (bukti dua jalur yang
  ada = kill-gate v1 + video).
- **Batas M1 dinyatakan di UI + README**: proposal rotasi pending
  termasuk kedaluwarsa memblokir request sampai owner membatalkan /
  rotasi selesai; owner jahat bisa menahan pencairan tanpa batas
  (tidak bisa mencairkan/merotasi sendiri). Juga: owner-boleh-guardian
  (L2), dua kunci hilang terkunci, USDC v2 belum terbukti.

## Probe (read-only, 0 tx terkirim)

- `node --check` family.js/app.js/harness: OK. Helper murni diuji node
  (delay floor/demo, accept status, periodSpent batas tepat 24 jam,
  cooldown, aksi request kedaluwarsa, terjemahan error): OK.
- `scripts/family-v2-e2e/probe-readonly.cjs` melawan RPC testnet: PASS —
  allowlist persis konstanta, vault_count 1, vault 0 DEMO/accept 3/3/
  rotasi field/record kumulatif 1 XLM/req0 Executed/req1 Vetoed, dan
  simulasi negatif dengan encoding argumen persis UI: create non-demo
  delay 0 & 3599 → `#15`, demo 61 → `#15`, salt nol → `#26`, guardian
  alamat kontrak → `#22`, accept ulang → `#18`, approve rotasi tanpa
  proposal → `#24`; create non-demo 3600 simulasi diterima.
- `scripts/family-v2-e2e/render-probe.cjs`: `family.js` asli dijalankan
  dengan DOM stub melawan RPC live — detail vault 0 me-render label
  DEMO, accept 3/3, cap kumulatif + sisa kuota, panel rotasi,
  Executed + Vetoed: PASS. (Chromium headless langsung terhalang proxy
  egress mesin; pola forwarder sesi E2E final yang menanganinya.)
- Replika lokal probe frontend CI + secret scan pola seed Stellar pada
  file yang diubah: bersih (lihat laporan sesi).

## Badge/CI + push

- Badge CI README mengembalikan **404** (workflow belum pernah ter-push).
  Push dicoba dua jalur sah: kredensial aktif akun lain ditolak 403;
  akun repo `xkreyss-arch` ditolak GitHub persis karena token tanpa
  `workflow` scope untuk `.github/workflows/ci.yml` (commit `a8256e9`
  di stack lokal). History tidak di-rewrite, jadi **belum ada yang
  ter-push**; stack lokal bertambah commit frontend ini.
- Badge **dicabut** dari README dan diganti status CI jujur (workflow ada
  di repo, belum jalan publik, pasang badge lagi sesudah run hijau
  pertama). `ci.yml` diperbarui ke pin kontrak v2 + cek fungsi v2 agar
  run pertama nanti hijau; CI hijau **tidak diklaim**.
- Konsekuensi jujur: Pages publik masih frontend v1 sampai stack
  ter-push (butuh token `workflow` scope dari Naufal/PM).

## E2E Freighter: kesiapan + interface diasumsikan

Harness di `scripts/family-v2-e2e/` (README skenario 14 langkah,
selektor UI, template `results.json`, dua probe). Media/skema hasil
kill-gate v1 (`media-e2e-family/`) dipakai ulang polanya; driver
Playwright pengklik popup tidak pernah ada di repo dan ditulis sesi
final mengikuti `docs/freighter-e2e.md`. **E2E final menunggu kontrak
final**: bila M1 jadi v3, delta interface yang sudah terlihat di
working tree divisi kontrak saat laporan ini ditulis adalah
`expire_rotation(vault_id)` + error `RotationNotExpired=28` + proposal
kedaluwarsa di-auto-clear saat `request_release` — frontend saat itu
wajib: ganti config ID, tombol expire rotasi, request hanya terblokir
rotasi yang masih hidup, hapus disclosure M1, probe ulang, baru E2E.
Interface v2 persis yang diasumsikan UI tercatat di
`scripts/family-v2-e2e/README.md`.

## Belum terbukti (jangan diklaim)

E2E Freighter di atas v2/final, frontend v2 live di Pages, CI hijau
publik, pencairan delay produksi jam/hari end-to-end, USDC di vault v2,
pengguna nyata, mainnet.
