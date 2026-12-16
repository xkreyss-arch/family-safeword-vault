# Rename repo + hero jadi halaman utama (16 Des 2026 malam)

Persetujuan Naufal 19:40 WIB. Masalah: produk submit Family SafeWord
Vault, repo/URL masih `titiptuntas`, hero terkubur di `family.html`.

## Yang dilakukan

- Commit `66253c9` (sebelum rename): `docs/index.html` = hero Family
  Vault, `docs/family.html` = redirect ke root (deep link `?vault=`
  diteruskan), `docs/escrow.html` = fondasi TitipTuntas dijelaskan
  jujur, semua link publik README/paket submit ke
  `family-safeword-vault`, probe read-only diselaraskan copy redesign.
- Rename GitHub `xkreyss-arch/titiptuntas` →
  `xkreyss-arch/family-safeword-vault`. URL repo lama terverifikasi
  **301** ke repo baru sebelum penampung dibuat.
- GitHub Docs: URL Pages project-site **tidak** ikut redirect rename.
  Terbukti: sesudah rename Pages baru built dan live, Pages lama 404.
  Karena itu dibuat repo penampung `xkreyss-arch/titiptuntas` berisi
  redirect Pages (index/family/escrow + 404) yang meneruskan path,
  query, dan hash ke alamat baru. Konsekuensi jujur: URL repo lama
  kini membuka repo penampung berisi penjelasan pindah + link produk,
  bukan lagi 301 otomatis GitHub. Alamat Pages lama tetap hidup.
- Homepage + deskripsi repo baru diset ke produk Family Vault.

## URL final submit

- Repo: https://github.com/xkreyss-arch/family-safeword-vault
- Frontend hero: https://xkreyss-arch.github.io/family-safeword-vault/
- Fondasi escrow: https://xkreyss-arch.github.io/family-safeword-vault/escrow.html
- Video serangan: https://xkreyss-arch.github.io/family-safeword-vault/demo-family-attack.mp4

## QC/QA

- Probe URL baru: root/family.html/escrow.html/3 video semua HTTP 200.
  Pages byte-identik repo: index, family, escrow, family.js,
  family.css, demo-family-attack.mp4, dan root.
- Alamat lama: Pages `/titiptuntas/`, `/family.html`, `/escrow.html`
  HTTP 200 berisi redirect ke alamat baru; path video lama menjawab
  404 dengan badan redirect yang sama (browser meneruskan; embed
  langsung file lama tidak dijamin — semua link resmi sudah baru).
- Fresh clone repo baru HEAD `66253c9`: family-vault **28/28**,
  escrow **35/35** (17+18) hijau. Catatan: clone pertama di /tmp gagal
  `No space left on device` (tmpfs 512 MB penuh), diulang di workspace
  dan lulus; bukan kegagalan kode.
- Probe read-only testnet PASS (vault 0 demo tanpa wallet terbaca,
  simulasi penolakan #15/#26/#22/#18/#24/#1, 0 tx terkirim). Dua
  asersi probe yang basi terhadap copy redesign diperbaiki.
- Grep sisa `titiptuntas` (huruf kecil): README, paket submit,
  index, escrow, family = **0**. `TitipTuntas` tersisa hanya sebagai
  nama fondasi escrow yang sah. Dokumen bukti bertanggal lama tetap
  menyebut alamat lama apa adanya (historis; alamat itu kini redirect).
- Secret scan file publik utama: nol. **QC GO, QA PASS.**

## Panel + Judgement

Panel 4/4 hidup, **4 OK / 0 NO**, rata-rata 68,3 (Groq 60, Kilo 70,
Qwen 70, Gemini 73), prompt netral, Market dikunci nol pengguna.
Konsensus: Market dihukum 5–10/25 (nol pengguna/waitlist/testimoni),
Innovation diakui 20–21/25, feel/UX dari ringkasan teks masih dibaca
teknis untuk awam oleh 4/4 model. Panel hanya membaca ringkasan,
bukan UI live — dicatat apa adanya.

Judgement **80/100 Stellar tetap** (W29/I19/M13/C19; Innovation +1
dari bukti panel/sampel, Market −1 karena M14 terbukti longgar),
skala Naufal 76,8, technical **38,4/40 lulus** syarat 30++, jarak ke
standar 85 = −8,2 skala Naufal, peluang top-10 **35–48%**. Rename
adalah perlindungan downside (juri menemukan hero dan nama yang
benar pada kesan pertama), bukan penambah plafon; standar 85 tetap
butuh pengguna nyata + feel/UX ramah awam yang terbukti.
