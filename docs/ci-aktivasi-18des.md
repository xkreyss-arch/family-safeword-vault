# CI — aktivasi (audit 18 Des 2026)

Keadaan jujur per 18 Des 2026: **CI publik belum ter-publish dan belum
pernah jalan. Tidak ada run hijau, tidak ada badge.** Workflow siap di
`ci/ci.yml.pending`; GitHub tidak menjalankannya dari sana. Satu-satunya
workflow aktif di repo saat audit adalah `pages-build-deployment`
(GitHub Pages), bukan CI proyek ini.

## Bukti audit 18 Des 2026

- `gh auth status` (scopes saja, token tidak dicetak): akun aktif
  `xkreyss-arch` scopes `'gist', 'read:org', 'repo'`; akun kedua
  `NaufalFairuzZaini` scopes sama. **Scope `workflow` tidak ada di
  keduanya** — inilah satu-satunya penghalang aktivasi.
- `gh workflow list --repo xkreyss-arch/family-safeword-vault` hanya
  menampilkan `pages-build-deployment  active`. Run terakhir yang
  terlihat semuanya "pages build and deployment" (terbaru 16 Des 2026
  12:53 UTC, success) — itu deploy Pages, bukan CI.
- Fresh clone `--depth 1` repo publik (commit `2f2a4df`): file
  `ci/ci.yml.pending`, `docs/index.html`, `docs/family.html`,
  `docs/escrow.html`, `docs/demo-family-attack.mp4` ada;
  `.github/workflows/ci.yml` terkonfirmasi **tidak ada**;
  `node --check docs/family.js` dan `docs/app.js` lolos di clone.

### Audit workflow pending vs struktur pasca-rename

Struktur sekarang: `docs/index.html` = hero Family Vault,
`docs/family.html` = redirect ke root, `docs/escrow.html` = fondasi
escrow, video utama `docs/demo-family-attack.mp4`. File pending
diperbaiki 18 Des karena basi di tiga titik:

1. Daftar file wajib belum memuat `docs/family.html`,
   `docs/family.css`, `docs/style.css`, dan video utama
   `docs/demo-family-attack.mp4` — kini dimuat.
2. Probe belum memeriksa redirect `family.html` (canonical +
   `location.replace('./'…)`) dan target kontrak escrow di
   `docs/app.js` — kini ada langkah "Post-rename routing".
3. Secret scan hanya mengecualikan path pending
   `ci/ci.yml.pending`; sesudah `git mv` pengecualian itu basi —
   kini mengecualikan kedua path (pending dan
   `.github/workflows/ci.yml`).

Yang sudah benar dan tidak diubah: `cargo test` family-vault (28
test), escrow (35 test), counter-skeleton; `node --check`
family.js/app.js; probe kontrak v3
`CD6NFUI6NXKPTKR5XCIKQRS3RLK57JQZHF4RUPEX6VQ6MT6HJG5CM7ZD` di
family.js dan "Brankas Keluarga" di index.html; probe RPC read-only
sengaja tidak masuk CI (flaky jaringan testnet).

### Hasil perintah inti workflow, dijalankan lokal 18 Des 2026

- YAML valid: jobs `contracts`, `frontend-static`, `secret-scan`.
- `node --check docs/family.js` OK; `node --check docs/app.js` OK.
- Semua file wajib ada dan non-kosong (index.html, family.html
  715 B, family.js, family.css, escrow.html, app.js, style.css,
  demo-family-attack.mp4 6.529.681 B, demo-family.mp4,
  demo-family-v3.mp4); `docs/.nojekyll` ada (0 B, memang begitu).
- Semua grep probe lolos: kontrak v3, hero index, index→family.js,
  index→family.css, canonical + redirect family.html, kontrak
  escrow di app.js, escrow.html→app.js.
- Secret scan pola workflow (Stellar `S`+55 base32, header PEM
  private key, token `gh[pousr]_…`) atas file ter-track: **0 file
  cocok, exit 0**. Pola umum tambahan (AWS `AKIA…`, Slack `xox…`,
  `sk-…`) juga 0 file.
- `cargo test` (cargo/rustc 1.100.1): family-vault **28 passed;
  0 failed**; escrow **17 + 18 = 35 passed; 0 failed**;
  counter-skeleton 0 test, ok. Semua exit 0.

Ini bukti lokal saja. **Bukan** CI hijau publik dan tidak boleh
dikutip sebagai itu.

### QA URL live 18 Des 2026 (`curl -I`)

Semua HTTP 200: frontend
https://xkreyss-arch.github.io/family-safeword-vault/ (22.088 B),
`family.html` (715 B), `escrow.html` (7.118 B),
`demo-family-attack.mp4` (6.529.681 B, video/mp4),
`demo-family-v3.mp4` (1.559.835 B), `demo-family.mp4`
(1.118.050 B), repo https://github.com/xkreyss-arch/family-safeword-vault,
dan halaman Actions-nya. SHA-256 live `index.html`, `family.html`,
`escrow.html` sama persis dengan commit HEAD `2f2a4df`
(byte-identik). Catatan: salinan lokal `docs/index.html` saat audit
sudah berubah belum ter-commit oleh pekerjaan divisi lain (tautan
waitlist); yang live tetap versi ter-commit di atas.

## Audit ulang 20 Des 2026 (pasca waitlist + watcher notifikasi)

Workflow pending diperbarui, tetap **belum ter-publish, belum pernah
jalan publik, badge tetap dicabut** — yang di bawah bukti lokal saja:

1. `docs/waitlist.html` masuk daftar file wajib + langkah probe baru
   "Waitlist collects nothing server-side": label jujur wajib ada
   ("tidak mengumpulkan data ke server", "belum punya pengguna
   nyata") dan `fetch(`/`XMLHttpRequest`/`sendBeacon`/`<form action=`
   membuat CI merah — waitlist tidak boleh diam-diam berubah jadi
   pengumpul data.
2. Langkah opsional "Notification watcher syntax check": `node --check`
   untuk `scripts/*notif*`/`*watcher*` (.js/.mjs/.cjs) bila ada, skip
   bersih bila tidak ada — tidak bisa mematahkan CI. Saat audit ulang
   ini script watcher divisi lain sudah mendarat
   (`scripts/guardian-notify.mjs`) dan tertangkap pola itu:
   `node --check` lolos. Batas klaimnya tetap: notifikasi = fitur
   watcher yang harus sedang jalan, bukan push bawaan kontrak.
3. Perintah inti dijalankan lokal 20 Des 2026, semua hijau: YAML valid
   (jobs `contracts`, `frontend-static`, `secret-scan`);
   `node --check` family.js/app.js/JS waitlist/guardian-notify.mjs OK;
   file wajib ada + non-kosong termasuk waitlist.html; probe kontrak
   v3/routing/waitlist lolos; secret scan 0 cocok;
   `cargo test` family-vault **28 passed**, escrow **17+18=35 passed**,
   counter-skeleton ok.

Satu-satunya penghalang aktivasi tidak berubah: scope `workflow`
belum ada. Langkah Naufal di bawah tetap persis satu perintah itu.

## Satu langkah Naufal (persis ini saja)

Jalankan perintah ini di mesin/terminal yang login GitHub-nya dipakai
agen (akun aktif `xkreyss-arch`), lalu setujui di browser bila
diminta:

```bash
gh auth refresh -h github.com -s workflow
```

Itu saja. Jangan tempel token apa pun ke chat/file; perintah di atas
memperbarui kredensial yang sudah ada dengan scope `workflow`
tambahan. Sesudah selesai, kabari PM/tim "scope workflow sudah" —
sisanya pekerjaan tim di bawah, bukan Naufal.

## Langkah tim sesudah scope ada

1. Verifikasi tanpa mencetak token: `gh auth status` — scopes akun
   aktif harus kini memuat `'workflow'`. Bila belum, berhenti dan
   laporkan; jangan coba push workflow.
2. Commit dulu audit pending + dokumen ini bila belum ter-commit
   (hanya dua path ini, jangan menyapu perubahan divisi lain):
   `git add ci/ci.yml.pending docs/ci-aktivasi-18des.md` lalu commit
   dan push.
3. Aktifkan workflow:

   ```bash
   mkdir -p .github/workflows
   git mv ci/ci.yml.pending .github/workflows/ci.yml
   git commit -m "CI: publish workflow"
   git push
   ```

4. Cek run pertama apa adanya:
   `gh run list --repo xkreyss-arch/family-safeword-vault --workflow ci.yml --limit 3`
   lalu `gh run watch <run-id> --repo xkreyss-arch/family-safeword-vault`
   sampai selesai. Laporkan hijau/merah persis hasil run, bukan
   prediksi lokal.
5. **Bila merah:** jangan pasang badge, jangan ubah klaim CI di
   README/paket. Ambil log gagalnya (`gh run view <run-id> --log-failed`),
   perbaiki penyebabnya, push, tunggu run berikutnya.
6. **Badge hanya sesudah run pertama hijau.** Sesudah hijau terbukti
   di Actions, baru pasang badge di README:

   ```markdown
   [![CI](https://github.com/xkreyss-arch/family-safeword-vault/actions/workflows/ci.yml/badge.svg)](https://github.com/xkreyss-arch/family-safeword-vault/actions/workflows/ci.yml)
   ```

   lalu perbarui klaim CI di README + `docs/paket-submit.md` §8 +
   STATUS.md (dari "belum ter-publish" menjadi run hijau pertama
   dengan tanggal + run ID), dan verifikasi URL badge HTTP 200.
   Sebelum momen itu, klaim yang benar tetap: **CI disiapkan, belum
   ter-publish, belum ada run hijau publik, badge dicabut.**
