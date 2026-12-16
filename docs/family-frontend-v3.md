# Family SafeWord Vault — frontend delta v3 (Divisi Frontend → PM)

Tanggal: 16 Des 2026. Persetujuan Naufal 16 Des 09:59 WIB (repo/git/
tooling/frontend v2/E2E/badge/QA). Kontrak target:
`CD6NFUI6NXKPTKR5XCIKQRS3RLK57JQZHF4RUPEX6VQ6MT6HJG5CM7ZD` (v3 testnet,
`docs/family-vault-v3.md`). Tanpa push (stack lokal), tanpa rewrite
history, JejakPanen tidak disentuh, tanpa secret/kontak/belanja/mainnet/
kirim luar. `STATUS.md` tidak diubah (milik PM).

## Yang dikerjakan

- **Config v3**: `docs/family.js` `CONTRACT_ID` = v3; v2
  `CAARZDP6Q5XUUM56ZU72LZTAGATW3B3TAWDA67DHWT63QLKJRYCJVDCH` dan v1
  `CB4YFKQIW4LNKT6TBB2LSXQDNJWCZGTBAVGZR2G7OAPJ5DYAEPRZ7S4H` hanya
  konstanta bukti, tidak dipakai UI. Allowlist XLM/USDC tetap diverifikasi
  dari rantai sebelum create/fund.
- **Demo tanpa wallet = vault 0 v3**, diverifikasi live sebelum teks
  ditulis: `demo_mode=true`, delay 60 detik, cap 2 XLM, accept 3/3,
  `rotation: []`, saldo 4 XLM, request #0 `Executed` 1 XLM dengan
  2 persetujuan, `vault_count` 1. Teks demo menyatakan E2E Freighter v3
  belum dijalankan; bukti dua jalur yang ada = kill-gate v1 + video, dan
  jalur rotasi v3 yang disebut adalah smoke CLI kontrak, bukan Freighter.
- **Rotasi kedaluwarsa tidak memblokir (M1)**: `rotationStatus` kini
  membedakan proposal tersimpan (`pending`) dari yang hidup
  (`live`/`blocking`, `now <= expires_at`); tepat di `expires_at` proposal
  masih hidup. Guard UI request hanya memblokir rotasi hidup; proposal
  kedaluwarsa ditampilkan "kedaluwarsa — tidak memblokir rilis, akan
  auto-clear saat request / bisa dibersihkan siapa pun", form request
  tetap terbuka dengan catatan auto-clear atomik, dan tombol
  `expire_rotation` (permissionless, butuh wallet untuk fee) hanya tampil
  saat proposal kedaluwarsa, dengan cross-check state segar + konfirmasi
  yang menyebut jendela balapan proposal baru. Error `#28`
  (`RotationNotExpired`) diterjemahkan; `#27` diperbarui (kedaluwarsa =
  tidak bisa dieksekusi/disetujui, tidak memblokir, auto-clear/expire);
  `#23`/`#24` disesuaikan.
- **Disclosure M1 lama dihapus** dari `family.js`/`family.html`/`README.md`,
  diganti batas jujur v3 persis `docs/family-vault-v3.md`: proposal hidup
  tanpa persetujuan tetap memblokir rilis maksimum 7 hari per proposal;
  proposal baru tepat sesudah expiry sebelum request guardian masuk bisa
  memperpanjang blokir 7 hari lagi (auto-clear atomik membuat jendela
  balapan sekecil satu tx guardian tepat sesudah expiry, tidak
  menghapusnya matematis); owner tetap bisa membatalkan rotasi sah
  (penyeimbang anti-kolusi disengaja); jalur sukses expire/auto-expire
  live belum terbukti karena expiry 7 hari — unit test saja.
- **README**: hero contract ID v3, v2/v1 sebagai bukti superseded/kill-gate,
  status v3 dinyatakan persis, batas rotasi diperbarui. Status CI jujur
  tetap: workflow ada di repo, belum jalan publik (push terhalang token
  tanpa `workflow` scope), badge yang 404 sudah dicabut dan **tidak**
  dipasang lagi. Pin kontrak di probe frontend CI (`.github/workflows/
  ci.yml`) diperbarui ke v3 + `expire_rotation` agar run publik pertama
  nanti tidak gagal karena pin basi; CI hijau tidak diklaim.
- **Harness E2E** (`scripts/family-v2-e2e/README.md`): interface diperbarui
  ke v3 (`expire_rotation(vault_id)`, error 1–28, selektor
  `expire_rotation` hanya saat kedaluwarsa); skenario final tetap menunggu
  sesi Freighter v3.

## Probe (read-only, 0 tx terkirim)

- `node --check` `docs/family.js`, `docs/app.js`,
  `scripts/family-v2-e2e/probe-readonly.cjs`,
  `scripts/family-v2-e2e/render-probe.cjs`: OK.
- `node scripts/family-v2-e2e/probe-readonly.cjs` melawan RPC testnet:
  **PROBE PASS** — HTML v3 tanpa teks M1 lama; `rotationStatus` hidup dan
  tepat-di-expiry memblokir, kedaluwarsa tidak; error 27/28 diterjemahkan;
  config = v3 dengan konstanta bukti v2/v1; allowlist persis XLM+USDC;
  `vault_count = 1`; vault 0 v3 DEMO/accept 3/3/rotasi kosong/saldo
  4 XLM/rekaman kumulatif 1 XLM/req0 Executed 2 persetujuan; simulasi
  negatif encoding UI: create non-demo delay 0 & 3599 → `#15`, demo 61 →
  `#15`, salt nol → `#26`, guardian alamat kontrak → `#22`, accept ulang →
  `#18`, approve rotasi tanpa proposal → `#24`, `expire_rotation` tanpa
  proposal → `#24`, `expire_rotation` vault 99 → `#1`; create non-demo
  3600 simulasi diterima.
- `node scripts/family-v2-e2e/render-probe.cjs`: **RENDER PROBE PASS** —
  `family.js` asli dengan DOM stub melawan RPC live me-render allowlist
  terverifikasi kontrak `CD6NFUI6…`, label DEMO, accept 3/3, cap kumulatif
  + sisa kuota 24 jam, panel rotasi kosong, request Executed, ID kontrak
  v3, tanpa disclosure M1 lama. (Poll probe diperbaiki menunggu allowlist
  + detail sekaligus; sebelumnya balapan render bisa menggagalkan assert.)
- Secret scan pola seed Stellar pada file yang diubah: bersih (lihat
  laporan sesi/commit).

## Belum terbukti (jangan diklaim)

E2E Freighter di atas v3, frontend v3 live di Pages (stack belum ter-push;
halaman publik mungkin masih v1), CI hijau publik, jalur sukses
`expire_rotation`/auto-expire live (expiry 7 hari, unit test saja),
pencairan delay produksi jam/hari end-to-end, USDC di vault v3 (allowlist
saja), pengguna nyata, mainnet.
