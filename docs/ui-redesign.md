# Redesign UI Family SafeWord Vault — 16 Desember 2026

Keluhan yang memicu: UI jelek (gelap generik, tabel sempit, alamat panjang memecah
layout, hierarki lemah), tidak user friendly, dan pertanyaan Naufal: "gimana mau
dipakai orang". Aturan berdiri yang diterapkan: setiap produk dibuat dengan feel —
banyak orang akan melihat dan menilai; UI yang hanya berfungsi tapi jelek dan penuh
jargon adalah gagal karena orang tidak akan memakainya.

Hasil: redesign total `docs/family.html` + CSS baru `docs/family.css` (khusus halaman
ini; `index.html` dan `docs/style.css` tidak disentuh) + render ulang `docs/family.js`
dengan bahasa manusia. Logika kontrak, validasi, argumen invoke, cross-check layar
basi, dan semua id elemen serta `data-act`/`data-req`/`data-countdown` dipertahankan
persis (diverifikasi diff: yang berubah hanya teks, label, markup render, dan satu
helper tampilan `fmtAmountTrim`).

## Skill yang dipakai dan keputusan dari tiap skill

- **frontend-design** — arah dari dunia subjek, bukan template: rumah keluarga
  (pekarangan hijau, kertas hangat, lampu sore), serif display Georgia/Charter,
  tanpa label ALL-CAPS tracked, tanpa aksen satu kata, nomor hanya untuk urutan
  pertahanan yang memang berurutan, satu momen masuk halus, copy dari sudut pandang
  pengguna. Klise yang dihindari sadar: cream+terracotta (aksen di sini hijau
  pekarangan pekat sebagai permukaan dominan, bukan terracotta), near-black+acid
  (halaman lama persis itu), SaaS-card kit seragam.
- **impeccable + craft-floor** — mode Operate dengan momen Persuade di hero; redesign
  mengganti dunia visual, bukan memoles yang lama; tanpa kicker/eyebrow, tanpa
  gradient text, tanpa bar samping satu sisi, tanpa emoji sebagai ikon (diganti SVG
  inline satu stroke), kontras dan state diverifikasi dari render, selection dan
  focus ring bertema, verifikasi dengan screenshot pada ukuran kirim.
- **unslop** — arah lima baris: Product = brankas darurat keluarga yang tidak bisa
  dikuras suara palsu, guardian termasuk lansia. Character = hangat, tenang, tegas
  saat bahaya. World = rumah keluarga, pekarangan hijau, kayu, lampu sore.
  Moments = panel hijau lingkaran penjaga di hero dan panel permintaan menunggu.
  Signature = lingkaran 3 penjaga terhubung, terisi hijau saat setuju/menerima
  peran, kosong saat belum — muncul di hero dan di status permintaan. Sembilan
  pass: spacing 4px, satu ramp netral hangat + satu aksen hijau (amber/merah hanya
  semantik), ikon SVG satu set, copy tanpa tanda seru dan tanpa hype, sentence
  case, angka tabular, radius bersarang, tanpa glow/pulse/gradient, motion hemat.
- **accessibility-wcag** — target sentuh terukur minimum 48px (probe DOM),
  focus-visible 3px, aria-live untuk toast dan detail, label form eksplisit dengan
  hint terhubung visual, kontras teks ≥4.5:1 terhitung (tabel di bawah), UI ≥3:1,
  prefers-reduced-motion, reflow 320px tanpa scroll horizontal (probe: scrollWidth
  320 = innerWidth 320), skip link, informasi tidak hanya dari warna (lingkaran
  persetujuan berlabel teks "Sudah setuju/Belum setuju").
- **apple-design** — feedback tekan `:active scale(.97)` 100ms (respons di
  pointer-down), satu easing keluar eksponensial untuk momen masuk, tracking
  negatif hanya di display besar, leading rapat di judul dan longgar di body,
  reduced-motion jadi tanpa animasi, hierarki dari ukuran+berat+warna, label
  langsung spesifik, grouping lewat kedekatan. Tanpa spring/gesture karena
  permukaan ini bukan gesture-driven; restraint adalah penerapannya di sini.

## Feel: siapa melihat, kesan 3 detik, momen percaya

- **Juri asing 60 detik** — kesan 3 detik yang dituju: "ini produk keluarga
  sungguhan, bukan template crypto". Layar pertama mencapainya lewat judul serif
  besar berbahasa manusia ("Suara anakmu bisa dipalsukan…"), panel hijau dengan
  lingkaran penjaga, dan status brankas contoh yang dibaca live tepat sesudah hero.
- **Ibu lansia di HP** — kesan: "saya paham ini apa dan tombol mana". Teks 17px,
  tombol setinggi 52–64px, satu aksi utama per keadaan, status kalimat besar,
  tombol batalkan merah besar berlabel "Batalkan — ini bukan keluarga saya".
- **Anak perantau yang memasang untuk orang tua** — kesan: "saya bisa
  mendampingi tanpa memegang kunci ibu". Panduan penjaga bahasa sederhana,
  peringatan seed phrase eksplisit, form setup berbahasa manusia, batas jujur
  tidak disembunyikan.
- **Momen percaya**: status manusia besar di atas detail ("Uang belum bergerak.
  Menunggu persetujuan 1 penjaga lagi."), lingkaran persetujuan bernama peran,
  hitung mundur + "cair paling cepat pukul …", veto yang tidak bisa dilewatkan,
  angka live vault 0 (isi 4 XLM, batas 2 XLM, terpakai 1 XLM) yang cocok dengan
  catatan publik, dan label mode contoh/testnet yang jujur di permukaan.

Vonis feel per persona dari screenshot sesudah: juri — lolos, halaman terbaca
sebagai produk keluarga dengan sudut pandang, bukan dashboard gelap generik;
ibu lansia — lolos, layar pertama mobile memuat judul, penjelasan, dan kedua
tombol utama tanpa scroll; anak perantau — lolos, panduan dan setup bisa dibacakan
apa adanya. Sisa yang belum ideal: disclosure panjang di detail masih dinding teks
(disengaja, kejujuran sebelum fund), dan halaman tetap panjang karena batas jujur
tidak dipotong.

## Uji pemahaman awam 10 detik (dari screenshot saja)

- Layar pertama desktop/mobile — Apa ini? Brankas darurat keluarga yang tidak bisa
  cair karena suara palsu. Status apa? Mode uji coba, bukan uang nyata; contoh bisa
  dilihat tanpa dompet. Tombol mana? "Lihat brankas contoh — tanpa dompet" (hijau,
  utama) atau "Hubungkan dompet Freighter".
- Detail brankas 0 — Apa ini? Keadaan brankas contoh nomor 0. Status apa?
  "Pencairan terakhir sudah cair. Tidak ada permintaan baru." Isi 4 XLM, batas
  2 XLM, tiga penjaga sudah menerima peran. Tombol mana? Tidak ada yang mendesak;
  isi mati dengan alasan terlihat (dompet belum terhubung).
- Permintaan menunggu (sebagai Penjaga 2) — Apa ini? Permintaan pencairan 25 XLM
  dari Penjaga 1. Status apa? "Uang belum bergerak. Menunggu persetujuan 1 penjaga
  lagi", cair paling cepat dalam 22 jam 59 menit. Tombol mana? Ragu → tombol merah
  besar "Batalkan — ini bukan keluarga saya"; yakin sesudah telepon nomor lama →
  "Setujui pencairan ini"; "Cairkan sekarang" mati dengan alasan tertulis di
  bawahnya. Lolos tanpa membaca jargon apa pun.

## Audit UX alur demi alur: sebelum → sesudah

Langkah tiap alur (klik/tekan di halaman ini, di luar tanda tangan Freighter):

| Alur | Sebelum | Sesudah |
|---|---|---|
| Lihat demo | 1 klik, tapi detail terkubur di bawah demo+panduan; status berupa tabel kv + alamat penuh | 0 klik (vault 0 termuat otomatis, detail tepat sesudah hero) atau 1 klik tombol utama; status kalimat besar |
| Hubungkan dompet | 1 klik; alamat penuh mendominasi baris status | 1 klik; alamat terpotong GABC…WXYZ |
| Terima peran | cari tombol di tengah dinding teks guardian/accept | status menyebut siapa yang ditunggu; tombol besar "Saya menerima peran penjaga brankas ini" |
| Isi brankas (fund) | tombol "Fund dari wallet saya", mati tanpa alasan terlihat selain hint jauh | "Isi dari dompet saya"; mati selalu disertai alasan tepat di bawahnya |
| Minta cair | label Recipient/Safeword, cap dalam format 2.0000000 | label penerima/jumlah/kata sandi keluarga + batas terbaca "2 XLM"; konfirmasi menyebut jumlah, penerima terpotong + lengkap, akibat |
| Setuju | "Setujui (approve)" di sel tabel sempit, alasan mati di title hover | tombol hijau besar di panel menunggu; konfirmasi bahasa manusia |
| Batalkan (veto) | "VETO — batalkan request ini" di sel tabel | tombol merah bata terbesar di panel: "Batalkan — ini bukan keluarga saya" + konfirmasi akibat |
| Cairkan (execute) | "Execute (cairkan ke recipient tercatat)", alasan mati hanya title hover | "Cairkan sekarang", alasan mati tertulis terlihat; konfirmasi menyebut tidak bisa ditarik kembali |

Temuan bingung sebelum: jargon guardian/execute/pending/request/recipient/cap/
delay/accept/owner di permukaan utama; alamat 56 karakter memecah layout dan
mendominasi; tabel request sempit dengan tombol kecil; status harus disimpulkan
sendiri dari badge Inggris; tombol disabled beralasan title hover saja; mobile
overflow horizontal 594px pada viewport 390px; emoji sebagai ikon; hierarki datar
semua kartu sama.

Perbaikan sesudah: jargon permukaan utama diganti (guardian→penjaga keluarga,
execute→cairkan, pending→menunggu, request→permintaan pencairan,
recipient→penerima, cap→batas darurat, delay→waktu tunggu, safeword→kata sandi
keluarga, owner→pemilik, fund→isi brankas); veto tetap dikenal tapi label utama
"Batalkan — ini bukan keluarga saya"; status kalimat manusia besar per keadaan
(menunggu persetujuan, menunggu waktu, siap cair, kedaluwarsa, dibatalkan, sudah
cair, menunggu terima peran, ganti penjaga berjalan); nama peran besar, alamat
kecil terpotong + tombol salin (clipboard + fallback) + link explorer terpisah;
detail teknis (hash, salt, SAC, TTL, timeline kejadian, alamat lengkap) masuk
`<details>` "Detail teknis untuk verifikasi"; form setup bahasa manusia; semua
aksi berbahaya (setuju, batalkan, cairkan, minta, isi, ganti penjaga, terima
peran, buat brankas) berkonfirmasi bahasa manusia menyebut jumlah, penerima
terpotong dan lengkap, serta akibatnya sebelum tanda tangan — handler `data-act`
tidak berubah, konfirmasi tetap di lapisan UI sebelum invoke; keadaan
kosong/error/sukses kalimat manusia + langkah berikutnya (toast hasil per aksi,
error kontrak diterjemahkan ulang, nomor brankas kosong tidak lagi diam-diam
membuka vault 0); menunggu apa dan berapa lama selalu tertulis (hitung mundur
hidup, jam cair paling cepat, siapa yang ditunggu); tombol disabled selalu
beralasan terlihat di dekatnya (probe DOM keadaan menunggu: 3 tombol mati,
semuanya beralasan tertulis).

## Palette dan kontras terhitung (WCAG, rumus luminansi relatif)

| Pasangan | Rasio | Syarat |
|---|---|---|
| Tinta #1E2B23 di kertas #F7F3EA | 13.31:1 | teks ≥4.5 lolos |
| Tinta di permukaan #FFFDF8 | 14.50:1 | lolos |
| Teks sekunder #44564B di kertas | 7.08:1 | lolos |
| Teks sekunder di permukaan | 7.71:1 | lolos |
| Hijau #1B4332 di kertas | 10.00:1 | lolos |
| Putih di hijau (tombol utama) | 11.08:1 | lolos |
| Kertas di hijau (panel hero) | 10.00:1 | lolos |
| Tint #DCE8D8 di hijau (teks panel) | 8.75:1 | lolos |
| Tinta di tint hijau | 11.63:1 | lolos |
| Amber teks #92400E di kertas | 6.40:1 | lolos |
| Amber teks di tint amber #FBF0DC | 6.28:1 | lolos |
| Merah bata #B42318 di kertas | 5.94:1 | lolos |
| Putih di merah bata (tombol batalkan) | 6.57:1 | lolos |
| Merah di tint merah #FBEAE8 | 5.65:1 | lolos |
| Teks tombol mati #4C5D50 di #E7E2D4 | 5.43:1 | lolos (alasan mati tetap teks sekunder 7.08:1) |
| Border input #5F7263 di kertas | 4.66:1 | UI ≥3 lolos |
| Focus outline amber #B45309 di kertas | 4.53:1 | UI ≥3 lolos |

Catatan: amber usulan awal #B45309 sebagai teks di tint amber hanya 4.45:1, jadi
teks amber memakai #92400E; #B45309 hanya untuk border/ikon/focus (≥3:1).

## Bukti screenshot dan cara mengambilnya

Alat: Chromium headless_shell dari cache Playwright mesin ini
(`~/.cache/ms-playwright/chromium_headless_shell-1187/.../headless_shell`, tanpa
unduhan baru) dikendalikan driver CDP Node kecil (WebSocket bawaan Node 24), halaman
disajikan `python3 -m http.server` lokal dari `docs/`. Egress sandbox hanya lewat
proxy ber-auth yang tidak bisa dipakai headless Chrome, jadi panggilan RPC/Horizon
diarahkan ke relay lokal kecil yang meneruskan ke RPC testnet asli — data yang
terbaca tetap live dari `soroban-testnet.stellar.org` (vault 0: isi 4 XLM, batas
2 XLM, terpakai 24 jam 1 XLM, accept 3/3, request #0 Executed; allowlist
terverifikasi, 3 brankas terdaftar; konsol bersih tanpa error fatal di semua
probe sesudah).

- `docs/ui-redesign/before-desktop-1280.png`, `before-mobile-390.png` — file lama,
  diambil sebelum edit apa pun (mobile lama overflow 594px).
- `docs/ui-redesign/after-desktop-1280.png`, `after-mobile-390.png` — hero sesudah.
- `docs/ui-redesign/after-detail-desktop-1280.png`,
  `after-detail-mobile-390.png` — detail vault 0 live sesudah.
- `docs/ui-redesign/after-pending-desktop-1280.png`,
  `after-pending-mobile-390.png` — keadaan permintaan menunggu sebagai Penjaga 2.
  Jujur: tidak ada vault live yang sedang Pending saat pengerjaan, jadi data
  brankas contoh (25 XLM, batas 50 XLM, waktu tunggu 1 hari, 1 dari 2 persetujuan)
  disuntikkan di lapisan RPC (`get_vault`/`get_request` retval XDR prahitung,
  dompet Freighter dimock sebagai Penjaga 2) dan dirender jalur `family.js` asli;
  panggilan lain tetap live. Ini bukti layout/keadaan, bukan bukti transaksi.
- `docs/ui-redesign/after-fullpage-desktop.png` — halaman penuh sesudah.

Probe lain: halaman 200 dari server lokal; `node --check docs/family.js` lolos;
helper murni diuji dari Node (fmtAmountTrim, parseAmount7, requestActions
label/enabled/reason, translateError, validateGuardians) lolos — tidak ada harness
test frontend lain di repo; salin alamat bekerja (toast "Alamat lengkap
tersalin."); detail teknis terbuka berisi hash + TTL; target sentuh minimum
terukur 48px; reflow 320px tanpa scroll horizontal; index.html tidak berubah
(git diff kosong untuk index/style.css).

## Batas jujur redesign ini

- Ini perubahan tampilan dan bahasa saja. Kontrak, validasi, dan jalur transaksi
  tidak berubah; E2E Freighter di atas UI baru belum dijalankan ulang — risiko
  regresi ada di markup render (handler terpasang ulang terverifikasi probe, id
  dan data-act utuh), dan video demo lama masih menampilkan UI lama sampai
  direkam ulang.
- Screenshot menunggu memakai data suntikan berlabel di atas; keadaan menunggu
  live sungguhan belum difoto.
- Belum ada pengguna lansia nyata yang menguji; uji 10 detik adalah penilaian
  dari screenshot oleh builder, bukan uji pengguna.
- Font display memakai stack sistem Georgia/Charter (tanpa self-host) demi
  zero-build; di perangkat tanpa Georgia/Charter jatuh ke serif sistem.
- Klaim produk tidak berubah: testnet, mode contoh berlabel, safeword bukan bukti
  identitas, batas jujur tetap lengkap di halaman.
