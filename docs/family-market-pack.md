# Family SafeWord Vault — Paket Bukti Pasar Keluarga (Persiapan Saja)

Divisi QC+Kemasan → PM. 16 Des 2026. **Status: HANYA PERSIAPAN.
Nol pesan dikirim, nol pihak luar dihubungi.** Pengiriman wawancara/
waitlist hanya atas persetujuan Naufal **per target** (nama + kanal +
varian pesan), sama gerbangnya dengan paket pilot TitipTuntas.
Tujuan: 5–10 wawancara keluarga/perantau yang bisa dikutip (izin tertulis)
+ waitlist sukarela, untuk mengangkat Market dari cap tanpa-bukti
(keresahan-global: 14 → ±16, total ±74 → ±76) — bukan untuk mengklaim
pengguna. Wawancara ≠ pengguna; waitlist ≠ traksi; tulis begitu di pitch.

## Siapa yang dicari (kriteria target, bukan daftar nama)

Prioritas, 5–10 orang total, campuran bukan satu lingkaran pertemanan:

1. Perantau/migran yang rutin mengirim uang ke orang tua di kampung
   (pengirim = calon pembuat vault).
2. Orang tua/keluarga penerima remitansi yang pernah menerima telepon/
   pesan darurat mencurigakan (calon guardian) — wawancara didampingi
   keluarga bila lansia.
3. Keluarga dengan anggota bekerja di luar negeri/kapal/luar kota yang
   sudah punya kebiasaan kode/safeword keluarga (validasi perilaku ada).
4. Komunitas diaspora/perantau, grup keluarga besar, komunitas keuangan
   keluarga — hanya lewat admin/kenalan yang menyetujui, tanpa spam grup.

Bukan target: investor, juri, sesama peserta hackathon, akun anonim
tanpa konteks keluarga. Insentif: tidak ada bayaran (menghindari jawaban
dibeli); ucapan terima kasih + ringkasan hasil bila mereka mau.

## Draf pesan ajakan (belum dikirim; persetujuan per target dulu)

Varian A — kenalan langsung (Bahasa Indonesia):

> Halo [nama], saya sedang membangun prototipe testnet untuk melindungi
> dana darurat keluarga dari penipuan telepon suara palsu (deepfake).
> Boleh saya wawancara 15 menit soal bagaimana keluarga [nama] menangani
> permintaan uang darurat jarak jauh? Bukan jualan, tidak ada produk yang
> dijual, dan jawaban hanya dikutip dengan izin [nama] (boleh anonim).
> Kalau tidak berkenan, tidak apa-apa sama sekali.

Varian B — lewat admin komunitas:

> Halo admin, izin bertanya: bolehkah saya mengajak 2–3 anggota komunitas
> [nama komunitas] wawancara 15 menit soal keamanan kiriman uang ke
> keluarga? Ini riset prototipe hackathon (testnet, bukan produk
> komersial, tidak ada penawaran investasi/produk keuangan). Saya tidak
> akan posting/spam tanpa izin admin.

Varian C — waitlist (hanya sesudah wawancara, tidak berdiri sendiri):

> Kalau prototipenya jadi dan bisa dicoba gratis di testnet, mau saya
> kabari? Cukup alamat email/Telegram yang [nama] pilih; hanya dipakai
> untuk satu kabar itu, bisa berhenti kapan saja.

Aturan kirim: maksimum 1 pesan + 1 follow-up sesudah ≥3 hari, lalu
berhenti. Penolakan/diam = selesai, tidak dikejar. Tidak ada pesan ke
lansia tanpa sepengetahuan keluarganya.

## Panduan wawancara 15 menit (pertanyaan persis)

Pembuka (1 mnt): siapa saya, prototipe testnet hackathon, bukan produk
keuangan, tidak meminta data pribadi/keuangan, boleh berhenti kapan saja,
izin rekam/catatan + izin kutip ditanyakan terpisah di akhir.

1. "Pernah menerima telepon/pesan darurat minta uang yang ternyata
   palsu atau mencurigakan? Ceritanya bagaimana?" (dengar, jangan pimpin)
2. "Kalau anak/keluarga menelepon darurat minta uang sekarang, apa yang
   [nama] lakukan sebelum mengirim? Berapa lama biasanya?"
3. "Keluarga [nama] punya kode/safeword atau cara verifikasi khusus?
   Siapa saja yang tahu?" (jangan minta safewordnya — tegaskan itu)
4. "Siapa tiga orang yang paling [nama] percaya untuk menyetujui
   pencairan dana darurat keluarga? Kenapa mereka?"
5. Tunjukkan demo/konsep 60 detik (delay + 2-of-3 + veto + cap):
   "Bagian mana yang membuat tenang? Bagian mana yang merepotkan?"
6. "Kalau darurat asli dan uang harus menunggu [delay], berapa lama
   yang masih bisa diterima? Jumlah berapa yang boleh cair cepat?"
7. "Apa yang membuat [nama] menolak memakai cara seperti ini?"
   (pertanyaan penolakan wajib — jawaban negatif adalah bukti juga)
8. "Orang tua/keluarga [nama] sanggup memasang aplikasi wallet dan
   menjaga kata sandi pemulihan sendiri? Bagian tersulitnya apa?"
9. Penutup: izin kutip (nama/anonim/tidak), tawaran waitlist varian C,
   terima kasih.

Jangan ditanyakan: nomor rekening, saldo persis, safeword asli, seed
phrase, data identitas. Jangan menjanjikan produk/mainnet/keamanan mutlak.

## Pencatatan + cara mengutip jujur

- Satu baris per wawancara di tabel internal (di luar repo publik):
  tanggal, kategori target (perantau/penerima/keluarga safeword),
  pernah kena modus ya/tidak, delay yang diterima, keberatan utama,
  izin kutip (nama/anonim/tidak), waitlist ya/tidak. Kontak pribadi
  tidak masuk repo.
- Yang boleh masuk pitch/README sesudah nyata: "Interviewed N families/
  remitters (Dec 2026); X had received a suspicious emergency request;
  median acceptable delay …; main objection: …" + 1–2 kutipan seizin.
  Angka persis dari catatan, bukan pembulatan menguntungkan.
- Yang dilarang: menyebut responden "pengguna", waitlist sebagai
  "demand terbukti", mengekstrapolasi 5–10 wawancara jadi ukuran pasar,
  mengutip tanpa izin, menyembunyikan keberatan utama (onboarding
  guardian hampir pasti keberatan #1 — tampilkan, itu kejujuran yang
  membedakan; lihat `docs/family-threat-qc.md` #7).
- Hasil negatif (mis. mayoritas menolak delay) dilaporkan apa adanya ke
  PM dan mengubah pitch, bukan disembunyikan: itu fungsi kill-gate pasar.

## Gerbang keputusan PM/Naufal

1. Setujui/ubah kriteria target + varian pesan di atas.
2. Persetujuan per target sebelum pesan pertama (daftar nama dari PM/
   Naufal, bukan dicari sendiri oleh divisi).
3. Jendela realistis: kirim 17–20 Des → wawancara 18–24 Des → kutipan
   siap 25 Des; lewat 23 Des tanpa wawancara terjadwal, slot bukti pasar
   tidak tayang di submission 28 Des (pola gerbang pilot judgement-fase5).
4. Spare revisi tetap 18, 23–24, 27 Des; wawancara tidak menggeser
   kill-gate teknis 19 Des 03:47 WIB.
