# Kabar untuk penjaga — notifikasi webhook + Telegram (desain jujur)

Divisi Notifikasi Guardian, 20 Des 2026. Satu variabel bersih: penjaga
mendapat kabar saat ada permintaan pencairan, tanpa mengubah kontrak,
tanpa server berbayar, tanpa mengklaim push bawaan.

## Masalahnya, bahasa manusia

Pertahanan brankas ini bertumpu pada penjaga yang sadar tepat waktu:
satu penjaga membatalkan saja cukup menggagalkan serangan. Tetapi
penjaga yang tidak membuka halaman brankas tidak tahu ada permintaan
menunggu. Waktu tunggu (minimal 1 jam, pilihan keluarga 24 jam)
memberi jendela — notifikasi membuat jendela itu benar-benar dipakai.

## Arsitektur yang dipilih

```
catatan publik testnet (Soroban RPC)
        │  baca berkala, tanpa kunci, tanpa dompet
        ▼
scripts/guardian-notify.mjs   ← jalan di komputer/server kecil milik keluarga
        │  hanya saat keadaan berubah
        ├──► webhook generik (POST JSON ke alamat pilihan keluarga)
        └──► bot Telegram keluarga sendiri (Bot API sendMessage)
```

- **Frontend tetap statis** (GitHub Pages). Halaman tidak bisa
  mengirim kabar saat tidak dibuka siapa pun, dan tidak boleh
  memegang token bot: apa pun yang masuk halaman publik bisa dibaca
  semua orang. Karena itu pengirim kabar adalah program kecil
  terpisah yang dijalankan keluarga sendiri.
- **Watcher zero-dependency Node** (`scripts/guardian-notify.mjs`,
  hanya `fetch` bawaan Node ≥18). Ia membaca keadaan brankas dari
  RPC publik testnet dengan pola yang sama seperti frontend
  (kunci data `Vault(id)` dan `Request(id, i)`), membandingkan
  dengan potret terakhir di file state lokal, dan mengirim pesan
  hanya saat ada perubahan: permintaan baru menunggu, persetujuan
  bertambah, permintaan dibatalkan penjaga, permintaan dicairkan,
  atau waktu tunggu selesai dan permintaan siap dicairkan.
- **Konfigurasi lewat environment variable** atau file lokal
  `guardian-notify.local.json` (masuk `.gitignore`). Token bot
  Telegram dan alamat webhook **tidak pernah** masuk repo, halaman,
  atau chat. Program tidak mencetak token; alamat webhook hanya
  dicetak nama host-nya.
- **Pesan bahasa manusia**: jumlah, siapa meminta (Penjaga 1/2/3),
  berapa persetujuan terkumpul, sisa waktu tunggu, dan satu aksi
  utama — buka link brankas, telepon peminta lewat nomor lama yang
  dikenal, lalu setujui atau batalkan di halaman dengan Freighter.
  Pesan itu sendiri tidak bisa menyetujui apa pun; tombol setuju/
  batalkan tetap hanya di halaman + tanda tangan dompet penjaga.

## Batas klaim — dibaca sebelum percaya

- **Ini bukan push bawaan.** Tidak ada server kami yang mengawasi
  brankas Anda. Kabar hanya terkirim selama watcher jalan di mesin
  keluarga (komputer yang menyala, server kecil, atau layanan
  terjadwal milik keluarga). Watcher mati = kabar berhenti. Uang
  tetap dilindungi waktu tunggu + pembatalan + batas darurat,
  tetapi penjaga kembali harus membuka halaman sendiri.
- **Keterlambatan = selang polling** (bawaan 30 detik, bisa diatur,
  minimum 10 detik). Ini bukan aliran real-time.
- **Pengiriman "paling tidak sekali"**: bila pengiriman gagal,
  potret state tidak dimajukan dan perubahan dicoba lagi pada
  polling berikutnya; dalam kasus langka pesan yang sama bisa
  terkirim dua kali. Lebih baik dobel daripada hilang.
- **Telegram butuh bot milik keluarga sendiri** (dibuat lewat
  BotFather, token disimpan keluarga). Kami tidak menyediakan bot
  bersama dan tidak menerima token siapa pun. Tanpa token, jalur
  Telegram tidak jalan — webhook dan mode `--dry-run` tetap jalan.
- **Webhook generik, bukan integrasi WhatsApp.** Alamat webhook
  bisa menunjuk layanan otomatisasi pilihan keluarga; kami tidak
  mengklaim WhatsApp/SMS/email bawaan.
- **Privasi**: isi pesan (jumlah, waktu, nomor brankas) pergi ke
  layanan yang dipilih keluarga (Telegram/webhook mereka). Keadaan
  brankas memang sudah publik di testnet, tetapi keluarga tetap
  yang memutuskan ke mana kabar dikirim. Alamat webhook wajib
  HTTPS, kecuali `localhost` untuk uji lokal.
- **Testnet saja** pada tahap ini, sama seperti seluruh produk.
  RPC dan kontrak bawaan adalah kontrak v3 testnet; mengganti RPC/
  kontrak lewat konfigurasi adalah tanggung jawab pengatur dan
  belum dibuktikan di mainnet (mainnet tidak diklaim).

## Cara menyalakan (ringkas; versi penjaga ada di halaman)

```sh
# 1) lihat dulu tanpa mengirim apa pun (brankas contoh nomor 0)
node scripts/guardian-notify.mjs --once --dry-run

# 2) kirim ke webhook keluarga + bot Telegram keluarga, terus-menerus
GUARDIAN_VAULT_ID=0 \
GUARDIAN_WEBHOOK_URL='https://…' \
GUARDIAN_TELEGRAM_BOT_TOKEN='…' \
GUARDIAN_TELEGRAM_CHAT_ID='…' \
node scripts/guardian-notify.mjs
```

Variabel lain: `GUARDIAN_FRONTEND_URL` (link di pesan),
`GUARDIAN_POLL_SECS`, `GUARDIAN_STATE_FILE`, `GUARDIAN_RPC_URL`,
`GUARDIAN_CONTRACT_ID`, atau file `--config guardian-notify.local.json`.
`--test-message` mengirim satu pesan uji berlabel jelas untuk
memastikan jalur pengiriman hidup sebelum mengandalkannya.

Token bot adalah kunci: siapa pun yang memegangnya bisa mengirim
pesan atas nama bot keluarga. Jangan tempel token di repo, halaman,
tangkapan layar, atau chat. Bila bocor, cabut lewat BotFather
(`/revoke`) dan buat token baru.

## Bukti yang ada dan yang belum

Terbukti lokal 20 Des 2026 (perintah + hasil persis ada di laporan
divisi ke PM; ringkasnya): baca keadaan brankas contoh 0 langsung
dari RPC testnet, deteksi perubahan terhadap potret sebelumnya,
payload webhook diterima server HTTP lokal milik sendiri, dan
format payload Telegram dibuktikan ke server mock lokal dengan
token dummy. **Belum terbukti**: pesan Telegram terkirim ke chat
nyata (butuh bot + token milik Naufal/keluarga — sengaja tidak
dilakukan tanpa itu), watcher jalan berhari-hari tanpa putus, dan
push bawaan apa pun. Jangan kutip bagian "belum" sebagai sudah.
