# Family SafeWord Vault — QC Desain / Threat Model Jujur

Divisi QC+Kemasan → PM. 16 Des 2026. Keputusan Naufal 16 Des 03:47 WIB:
"Gas gabung Family SafeWord Vault, kill-gate 72 jam" (batas 19 Des 03:47 WIB).
Dokumen ini QC **desain** sebelum kontrak `contracts/family-vault/` jadi;
tidak menyentuh kontrak/`family.html`/`family.js` divisi lain. Sumber:
`docs/keresahan-global-ide.md`, `docs/diskusi-model-ide.md` (panel 4/4:
safeword bukan identitas; pertahanan utama delay+veto+2-of-3),
`docs/threat-model.md` (mesin escrow TitipTuntas), `docs/judgement-fase5.md` §1.

## Vonis QC desain

**GO bersyarat kill-gate.** Desain aman hanya bila urutan pertahanannya
persis: **(1) uang tidak bisa bergerak sepihak (2-of-3), (2) delay memberi
waktu sadar, (3) veto siapa pun membatalkan, (4) cap membatasi kerugian,
(5) safeword hanya lapisan tambahan terakhir.** Bila pitch/UI membalik
urutan ini — safeword sebagai bukti identitas — QC NO-GO klaim, karena
itulah persis yang dikalahkan social engineering (panel putaran 2, 4/4).
Kalimat wajib di UI/pitch: *"Safeword is a shared secret, not proof of
identity. The vault protects you even if the safeword leaks: no single
person can move the money, every release waits, and any guardian can veto."*

Asumsi desain yang QC nilai (bila implementasi menyimpang, nilai ulang):
vault per keluarga; 3 guardian (2-of-3 approve); request pencairan oleh
satu guardian/anggota; delay sebelum cair; veto 1 guardian membatalkan
request; cap per request/periode; safeword disimpan sebagai hash;
tanpa admin/upgrade (warisan mesin TitipTuntas); token allowlist imutabel;
testnet saja, belum ada pengguna nyata.

## Ancaman, mitigasi kontrak/UI, batas tersisa

| # | Ancaman | Mitigasi kontrak | Mitigasi UI/UX | Batas tersisa (jujur) |
|---|---|---|---|---|
| 1 | **Safeword bukan identitas** — siapa pun yang tahu/menebak safeword mengaku sebagai anak/orang tua | Safeword tidak pernah cukup sendiri: cair tetap butuh 2-of-3 tanda tangan guardian + delay lewat + tanpa veto. Hash safeword (salt per vault) di kontrak; percobaan salah dibatasi (lockout/cooldown per request) agar tidak bisa brute-force on-chain | Label eksplisit "lapisan tambahan, bukan bukti identitas"; jangan pernah tampilkan centang hijau "identitas terverifikasi" hanya dari safeword benar | Safeword entropi rendah (nama hewan/tanggal lahir) tetap bisa ditebak di luar rantai bila hash bocor publik — hash on-chain bisa di-brute-force offline tanpa batas. Mitigasi parsial: salt + safeword frasa panjang yang disarankan UI; batas keras: anggap safeword **akan** bocor, pertahanan 2-of-3/delay/veto harus tetap menahan tanpanya |
| 2 | **Deepfake yang tahu safeword** — penyerang menggali safeword dari medsos/keluarga lalu menelepon dengan suara kloningan + safeword benar | Sama seperti #1: safeword benar hanya membuka *request*, bukan mencairkan. Delay + notifikasi ke semua guardian + veto 1 orang membatalkan. Cap membatasi jumlah yang bahkan bisa diminta | Layar approve guardian wajib menampilkan: siapa meminta, jumlah, tujuan, sisa delay, tombol VETO sebesar tombol approve; peringatan "suara/video bisa dipalsukan — hubungi lewat nomor lama sebelum approve" | Bila 2 guardian sekaligus tertipu deepfake yang sama (mis. grup keluarga dimanipulasi serentak), kontrak mencairkan — kontrak tidak bisa menilai kebenaran cerita. Ini batas fundamental semua multisig sosial; delay+cap hanya memperkecil, tidak menghapus |
| 3 | **Guardian jahat / kolusi 2-of-3** — dua guardian bersekongkol (atau satu orang menguasai 2 key) menguras vault | 2-of-3 memang ambang cair; tidak ada admin yang bisa membatalkan. Yang bisa kontrak: delay tetap berlaku untuk semua pencairan (termasuk 2 approve cepat), veto guardian ketiga membatalkan selama delay, cap per periode membatasi laju pengurasan, semua request/approve/veto tercatat publik sebagai bukti | Onboarding memperingatkan: 3 guardian = 3 orang berbeda, 3 perangkat berbeda; UI menampilkan riwayat request agar guardian ketiga melihat pola | **Tidak teratasi secara kriptografis.** 2-of-3 yang kolusi + guardian ketiga lalai selama delay = dana cair sah menurut kontrak. Vault ini melindungi dari penipu luar dan kepanikan sepihak, bukan dari mayoritas keluarga yang jahat. Wajib dinyatakan di pitch, jangan diklaim sebaliknya |
| 4 | **Veto griefing / guardian menahan dana sah** — satu guardian memveto semua request (dendam, pemerasan, atau key-nya dikuasai penyerang yang memblokir) | Veto membatalkan *request itu*, bukan membekukan vault selamanya: request baru bisa dibuat. Perlu jalur keluar desain: rotasi guardian dengan 2-of-3 approve + delay panjang (mis. 7 hari) + veto pemilik selama delay, agar guardian pemblokir bisa diganti tanpa bisa diganti diam-diam | UI membedakan "veto request ini" vs "ganti guardian"; riwayat veto publik membuat griefing terlihat keluarga | Tanpa jalur rotasi, 1 guardian jahat = dana terkunci selamanya (liveness gagal) — ini temuan desain wajib ditutup sebelum kill-gate dinyatakan lolos. Dengan rotasi, risiko berbalik: 2 guardian jahat mengganti guardian ketiga yang jujur; delay rotasi panjang + notifikasi adalah satu-satunya penahan. Trade-off ini tidak bisa dihilangkan, hanya dipilih sadar |
| 5 | **Delay vs darurat asli** — kecelakaan/rumah sakit sungguhan butuh uang sekarang, delay 24–72 jam membahayakan | Dua jalur: jalur darurat cap kecil + delay pendek (mis. ≤ cap darurat, delay 1 jam, tetap 2-of-3 + veto), jalur besar delay panjang. Cap darurat adalah kerugian maksimum jalur cepat | UI menjelaskan dua jalur saat setup dengan contoh rupiah/dolar konkret; keluarga memilih angka sendiri, bukan default tersembunyi | Setiap jalur cepat adalah jalur yang akan dipakai penyerang. Cap kecil berarti darurat besar tetap menunggu — produk ini menukar kecepatan dengan keselamatan secara eksplisit. Jangan klaim "dana darurat cair instan dan aman"; klaim jujur: "jumlah kecil cepat, jumlah besar tidak bisa panik" |
| 6 | **Cap ditembus bertahap** — request kecil berulang di bawah cap menguras vault (salami) | Cap wajib dua lapis: per request **dan** kumulatif per periode bergulir (mis. 7/30 hari) di kontrak, bukan hanya UI. Request yang diveto/dibatalkan tidak mengembalikan kuota periode (cegah probing) — atau sebaliknya, putuskan dan dokumentasikan | UI menampilkan sisa kuota periode ke semua guardian | Cap periode yang terlalu longgar = tidak berguna; terlalu ketat = keluarga mengakalinya dengan vault kedua. Angka cap adalah keputusan keluarga; kontrak hanya menegakkan |
| 7 | **Onboarding guardian** — orang tua tidak mampu membuat/menjaga Freighter + seed phrase; setup dilakukan anak sehingga anak menguasai semua key (2-of-3 semu) | Kontrak menolak guardian duplikat (3 alamat berbeda wajib); setup tidak aktif sebelum ketiga guardian menandatangani penerimaan peran (accept) dari alamat masing-masing — warisan pola accept-terms TitipTuntas | Panduan setup per guardian di perangkatnya sendiri; peringatan keras "jangan buat wallet untuk guardian lain"; uji veto saat setup (guardian memveto request latihan) sebagai bukti key benar-benar di tangannya | Kontrak tidak bisa membuktikan 3 alamat = 3 manusia. Bila satu orang memegang 2–3 key, seluruh model runtuh menjadi single-key dengan langkah ekstra. Ini risiko onboarding terbesar (panel: yang paling butuh perlindungan paling tidak mampu menjalankan pertahanan kriptografis) dan hanya bisa dikurangi UX, tidak dihapus |
| 8 | **Kehilangan key guardian** — HP hilang, seed lupa; 1 key hilang masih 2-of-3 jalan, 2 key hilang dana terkunci | 2-of-3 menoleransi 1 key hilang; rotasi guardian (lihat #4) mengganti key hilang dengan 2 approve tersisa + delay. Tanpa admin = tidak ada reset paksa | Setup mewajibkan backup seed terverifikasi (tulis ulang kata) sebelum vault didanai; pengingat berkala "masih bisa akses wallet?" | 2 key hilang bersamaan = dana terkunci permanen, tanpa penyelamat — konsekuensi langsung tanpa-admin, wajib dinyatakan sebelum funding, bukan di footnote. Social recovery di luar 3 guardian adalah scope baru, jangan dijanjikan |
| 9 | **TTL/rent Soroban** — entri vault arsip bila rent lapse; vault keluarga bersifat idle bertahun-tahun (lebih parah dari escrow milestone) | Setiap mutasi memperpanjang TTL; `extend_ttl` permissionless (pola TitipTuntas); request/approve/veto ikut memperpanjang | UI menampilkan status TTL + tombol extend dengan disclosure pembayar; peringatan sebelum arsip | Sama seperti threat-model TitipTuntas #7: tidak ada keeper terdanai, tidak ada notifikasi; vault idle >~60 hari bisa arsip bila tak ada yang extend. Dana tidak hilang tapi tidak bisa cair sampai restore — buruk persis saat darurat. Archive/restore belum terbukti live. Untuk produk keluarga jangka panjang ini kelemahan struktural testnet v1, wajib jujur |
| 10 | **Request spam / kelelahan veto** — penyerang (atau anggota iseng) membuat request terus-menerus sampai guardian lelah dan berhenti memeriksa / asal approve | Hanya guardian yang bisa membuat request; cooldown antar-request; satu request aktif pada satu waktu per vault; request kedaluwarsa otomatis sesudah jendela approve | Notifikasi diringkas, bukan banjir; layar approve tidak pernah satu-klik dari notifikasi | Kelelahan persetujuan adalah serangan manusia, bukan kontrak. Batas request mengurangi, tidak menghapus |
| 11 | **Tujuan pencairan diganti** — request sah ke rekening/alamat keluarga, penyerang mengganti alamat tujuan di tengah | Alamat tujuan terikat di request sejak dibuat dan ikut di-hash; approve menandatangani persis request itu; ganti tujuan = request baru + delay ulang. Daftar tujuan tepercaya (allowlist alamat keluarga) opsional: tujuan di luar daftar = delay terpanjang | UI approve menampilkan alamat tujuan penuh + label keluarga bila dikenal; peringatan mencolok untuk tujuan baru | Guardian yang tidak membaca layar approve tetap bisa menyetujui tujuan penyerang. Kontrak menjamin yang ditandatangani = yang cair, bukan bahwa manusia membaca |
| 12 | **Privasi keluarga** — saldo, request, veto, pola darurat publik on-chain; penyerang memantau vault kaya | Tidak ada data pribadi on-chain: safeword hanya hash bersalt, tanpa nama/telepon/catatan alasan darurat di kontrak | UI melarang kolom alasan bebas yang terbit on-chain; label keluarga hanya lokal di perangkat | Jumlah + waktu + alamat guardian publik permanen. Keluarga kaya yang teridentifikasi = target. Confidential token di luar scope v1; jangan klaim privat |
| 13 | **Frontend/RPC/ekstensi kompromi** — halaman palsu menampilkan request berbeda dari yang ditandatangani | Kontrak adalah sumber kebenaran; approve terikat hash request on-chain | Cross-check semua field request vs state on-chain sebelum tombol approve aktif (pola H-1 TitipTuntas); contract ID hardcoded; jaringan wajib testnet terverifikasi | Sama seperti threat-model #10: Pages/DNS/ekstensi kompromi mengalahkan lapisan tampilan. Wallet kompromi = selesai |
| 14 | **Token palsu / allowlist** — vault didenominasi SAC look-alike tak bernilai | Allowlist imutabel constructor (XLM/USDC SAC testnet), pola TitipTuntas | UI verifikasi allowlist vs konstanta beku sebelum setup/funding | Imutabel = tidak bisa diperbaiki di kontrak yang sama. USDC terbukti di escrow #6 dan, sejak 23 Des 2026, di vault keluarga #5 via CLI pada delay DEMO 60 detik (docs/family-usdc-e2e.md); USDC via Freighter dan USDC delay produksi belum terbukti — jangan gabungkan klaim antar-jalur |

## Keputusan desain wajib sebelum kill-gate lolos (QC)

1. **Jalur rotasi guardian** (#4/#8) ada di kontrak atau ketiadaannya
   dinyatakan sebagai batas produk tertulis — bukan ditemukan juri.
2. **Cap kumulatif per periode** (#6) di kontrak, bukan hanya per request.
3. **Accept peran oleh 3 guardian** (#7) sebelum vault bisa didanai.
4. **Safeword tidak membuka apa pun sendirian** (#1/#2): salah safeword
   tidak membocorkan apakah request ada; benar safeword tidak mempercepat
   delay dan tidak mengurangi ambang 2-of-3.
5. **Delay berlaku juga untuk 2 approve instan** (#3) — approve cepat
   tidak memotong delay; yang memotong hanya jalur cap-darurat yang
   memang dirancang pendek.
6. Angka delay/cap demo (detik/menit) **berlabel DEMO** di UI dan video,
   sama disiplinnya dengan review 60 detik escrow #3.

## Probe adversarial wajib sesudah kontrak jadi (QC gate)

Unit test kontrak (semua wajib hijau sebelum klaim apa pun):

- P1. Cair dengan 1 approve saja → ditolak. Cair dengan 2 approve dari
  alamat sama → ditolak. Guardian duplikat saat setup → ditolak.
- P2. Cair sebelum delay lewat (boundary: 1 detik sebelum, tepat saat,
  1 detik sesudah) → hanya sesudah yang lolos.
- P3. Veto sesudah delay lewat tapi sebelum cair → hasil sesuai spec
  tertulis (putuskan: veto berlaku sampai cair, atau sampai delay habis;
  uji persis batasnya). Veto oleh non-guardian → ditolak.
- P4. Request di atas cap per-request → ditolak; rangkaian request kecil
  menembus cap kumulatif periode → ditolak pada request penembus;
  request diveto tidak mengembalikan kuota (atau sesuai spec).
- P5. Safeword salah berulang → lockout/cooldown; safeword benar tanpa
  approve → tidak ada perubahan state yang mencairkan; safeword benar
  tidak memotong delay.
- P6. Ganti alamat tujuan/jumlah sesudah 1 approve → approve lama tidak
  berlaku untuk request berubah (hash request terikat).
- P7. Request kedaluwarsa di-approve → ditolak; request baru saat request
  aktif ada → ditolak/antre sesuai spec; cooldown spam ditegakkan.
- P8. Rotasi guardian: tanpa 2 approve → ditolak; selama delay rotasi
  guardian lama masih bisa veto; sesudah rotasi guardian lama tidak bisa
  approve/veto lagi; rotasi tidak mencairkan dana.
- P9. Akuntansi: cair persis jumlah request, sisa vault persis, tidak ada
  double-release (cair kedua atas request sama → ditolak), token di luar
  allowlist → ditolak, funding sebelum 3 guardian accept → ditolak.
- P10. TTL: mutasi memperpanjang instance+vault+request; extend
  permissionless tidak mengubah state/saldo.

Probe testnet/Freighter (kill-gate 72 jam, tx hash wajib):

- K1. Setup 2-of-3 via Freighter: 3 guardian accept dari alamat berbeda.
- K2. Request cair terdelay: cair sebelum waktunya gagal/ditolak UI+kontrak.
- K3. Veto guardian berhasil membatalkan request (serangan diblokir).
- K4. Cap darurat ditegakkan: request di atas cap ditolak on-chain.
- K5. Jalur sah penuh: request → 2 approve → delay demo lewat → cair,
  saldo tujuan bertambah persis.
- K6. Safeword salah ditolak; safeword benar saja (tanpa approve) tidak
  mencairkan apa pun — dibuktikan, bukan diklaim.

Gagal satu saja dari K1–K4 = kill-gate gagal, kembali TitipTuntas kemasan
(kesepakatan panel 4/4 + keputusan Naufal). K5–K6 wajib untuk video dua
jalur; tanpa K5 video hanya menampilkan serangan diblokir dan itu tidak
cukup (juri harus melihat uang sah benar-benar bergerak).

## Batas klaim produk (wajib persis semangatnya di pitch/README)

BOLEH (sesudah K1–K6 terbukti): "No single person — and no voice clone —
can move family money alone: releases need 2 of 3 guardians, wait out a
delay, survive any guardian's veto, and stay under a cap. The safeword is
an extra layer, not identity proof." Testnet, demo delay berlabel.

JANGAN: "anti-deepfake" tanpa kualifikasi (deepfake yang meyakinkan
2 guardian tetap menang, #2); safeword = verifikasi identitas; dana
darurat instan; perlindungan dari guardian jahat mayoritas; pemulihan
2 key hilang; privasi; mainnet; pengguna nyata; angka pasar keluarga
sebelum wawancara nyata ada (`docs/family-market-pack.md`).
