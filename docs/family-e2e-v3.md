# Family SafeWord Vault v3 — E2E Freighter (browser nyata, testnet)

Divisi E2E Freighter → PM. 16 Des 2026, ~12:00–12:35 WIB (tx rantai
05:07–05:35 UTC). Persetujuan Naufal 16 Des 09:59 WIB (repo/git/tooling/
frontend v2/E2E/badge/QA).
Kontrak testnet v3: `CD6NFUI6NXKPTKR5XCIKQRS3RLK57JQZHF4RUPEX6VQ6MT6HJG5CM7ZD`
Frontend yang diuji: `docs/family.html` + `docs/family.js` commit `4167d77`
disajikan **lokal** (`http://127.0.0.1:8901/family.html`, http server atas
folder `docs/` repo; sha256 `family.js` yang disajikan identik file repo
`1c51e7b33b70f102a9d3f03852c6a9ad0ef80bd0fed44f4876a04de0b67bac15`).
**Pages publik belum live dengan v3** (stack belum ter-push; halaman publik
mungkin masih build lama) — E2E ini membuktikan UI repo yang sama persis,
bukan halaman Pages.

**Vonis: skenario 1–10 LULUS** di vault **#1 v3** (cap 2 XLM, delay 60 detik
MODE DEMO berlabel, fund 5 XLM), termasuk accept 3/3, cap kumulatif 24 jam,
dan rotasi guardian end-to-end dengan guardian baru berfungsi. Semua tx tulis
lewat UI lokal + popup Freighter/Varial 5.54.0 sungguhan (ekstensi resmi
unpacked, sha256 zip `5c3d16c3…f6d84` persis rilis GitHub `stellar/freighter`
— pola `docs/freighter-e2e.md`: Chromium Playwright headful/Xvfb, profil
terisolasi di luar repo, proxy CONNECT lokal + CA egress di NSS DB terisolasi,
bypass loopback untuk server lokal). Dialog `confirm()` browser diterima
eksplisit per langkah dengan pola teks yang diharapkan (tercatat di
`results.json` media); tidak ada auto-accept membabi buta, tidak ada
SDK/CLI/mock untuk tx tulis. Simulasi RPC hanya untuk kode error kontrak pada
aksi yang memang harus ditolak (0 tx terkirim untuk penolakan itu).

Safeword uji adalah frasa demo yang **dinyatakan bocor**:
`demo-bocor-v3-keluarga-biru-77` — plaintext-nya terlihat publik di tx
`request_release`, sesuai disclosure UI. Bukan kata sandi nyata.
`vault_count` sebelum create = 1 (dicatat sebelum create); sesudah = 2.

## 1. Akun uji (baru, Friendbot, masing-masing tepat 10.000 XLM testnet)

Secret mode 600 di luar repo (`~/.config/family-e2e-v3/`), tidak dicetak,
tidak direkam saat persiapan wallet, tidak masuk repo. Owner + 3 guardian +
guardian baru diimpor ke ekstensi (Test Net); recipient tidak menandatangani.

| Peran | Alamat publik | Tx Friendbot |
|---|---|---|
| Owner | `GCCKMBMVFO4TNOV2YDLKVBXNN423FGFLKVA4MFRRN5FELFMATAO6NV4O` | `90238b98013f9e499027e4e66ad5b415fbe4e91df4209a912e4ea48614de3105` |
| Guardian 1 | `GCJ7FWPQBHHPUFYQVSD22F4QKLQF7PRWSJDQPIZ6UQIIXAD6GDFLV7FU` | `261148b807e37b1c3a4c495ac884319eef95ec9b59431dfbe4b26933f520fe5a` |
| Guardian 2 | `GDOH4LR76TBVOGISENG5D4KGG2PBPB5F2675VB4ZAHEKMAVZWPGU67TT` | `a46acba1b59d00879f8d0bf6b62cc6c9d2b662641de378b9cd80354adffeb21b` |
| Guardian 3 | `GCGIRMCC5CELRBXHHH6URCS34WYN5RYOV3DWRGV62L7PHJY6LISXNECG` | `4c12086d8d7a223246a22d377a2d23005e262b274e7e329c20b6ab75b84adadc` |
| Guardian baru | `GC5VKV3SGJY6MHACE3XZ7REFT5TK7WFDXKK6POHFEKRI6FZPOVRUZ3BX` | `78d6953fb26d386a216a23d42c134dc9ff0869d467dc1c2ed1a93c31e7f960bc` |
| Recipient | `GAI22FYN5AR7QKXFCNUEVU5V52LHF3FNUFA3XF53VEKY32VCNDBMYEOG` | `99f2f65939104e51499b618d44ffcd20ec264b96fbfc03431d24cb81ebc9eb5f` |

## 2. Tx E2E (semua UI lokal + popup Freighter, SUCCESS)

| Langkah | Akun aktif | Tx hash | Ledger |
|---|---|---|---|
| `create_vault` vault #1 (cap 2, delay 60 DEMO, safeword di-hash tersalt di browser) | Owner | `d47f6c1123803f9f4eceb3e6b9c5f444db4d5802bd983df05d4ae22e757d1a60` | 6274797 |
| `accept_guardian` (1/3) | Guardian 1 | `d6415c64a0854865e079b48f59d962f1d9b228c3fc5714f37ae96bb35853309c` | 6274807 |
| `accept_guardian` (2/3) | Guardian 2 | `0a2842ba9253a036dd8b4b1c4ee80ec291d7399b96c7e02c5874782c101ac2bf` | 6274817 |
| `accept_guardian` (3/3, fund terbuka) | Guardian 3 | `c39a43b7859b96077536e4a4541fd717418f05cc3956747404e9f63c3550b444` | 6274828 |
| `fund` 5 XLM | Owner | `d244699b84c432fe9d1a3e2b318ad766d0ef8fca66695f8f44c4d1b6768bfbbf` | 6274841 |
| Serangan `request_release` #0: 1 XLM, safeword **benar/bocor** | Guardian 1 | `8c4c6adc456c0ad0234d7008d1a182a34a318886e3654c1dae263843afecc2ba` | 6274856 |
| `veto` request #0 → Vetoed | Guardian 3 | `35d23c02653b7252631baaac1248d672ef2bd99b444d2fba22c7e885228a8118` | 6274869 |
| Sah `request_release` #1: 1 XLM | Guardian 2 | `c3be3f521279da304ebdbde0022f242fc161a801457da19067a3ba427f37a6bd` | 6274883 |
| `approve` request #1 (2/3) | Guardian 1 | `4bc85da081523fceaa879f5098a58b79cbec894b42c15525ace7c13bc936b269` | 6274897 |
| `execute` request #1 sesudah delay → recipient +1 XLM persis, vault 5→4 | Owner | `b879e23357c7531f38c861c35a5c1b7960c2b004d7215faa731741e9ea56f5bc` | 6274911 |
| `propose_rotation` guardian 3 → guardian baru | Owner | `487eff9f94008cacbe2f7c0d5991316df0e26e44ddc825bcbcf2a844a1afaae1` | 6274935 |
| `approve_rotation` (1/2) | Guardian 1 | `c8d09cb95ec6bf1fe404baf596dc3316261ea48803f9525772dd64a2da8b0cde` | 6274948 |
| `approve_rotation` (2/2) | Guardian 2 | `4d2e4397584335ebc146e7440b74e9e8f6f185251b6c1e1dea08ddcb3e845002` | 6274962 |
| `execute_rotation` sesudah delay → accept tampil 2/3 | Owner | `16809cdf1d097759e395d401136fe2f0b6f2ec13814a8f05b0803b253c663e5c` | 6274975 |
| `accept_guardian` guardian baru (3/3 lagi) | Guardian baru | `9be9089a983d278f4779ddfd7cbd81e792a5b3c1a2dc19df9205717d49639037` | 6275030 |
| `request_release` #2: 0,5 XLM oleh guardian baru | Guardian baru | `51041769acf0ea438231209ab6dd2a5480c8ebd1f496ac22300c79dd54e5543b` | 6275036 |
| `approve` request #2 (2/3) | Guardian 1 | `29d6fea2f311f3c87d776ef1ac9002f717ed73122ee4e03fb6f7d29a500944e5` | 6275051 |
| `execute` request #2 sesudah delay → recipient +0,5, vault 4→3,5 | Owner | `49f6fd9904725b437a44d719d6ab0b9be72456ba9484a512260d14fc5ce61cb1` | 6275066 |
| Bukti delay `request_release` #3: 0,5 XLM (lihat deviasi §4) | Guardian 1 | `71e4ddce8a759f6f3a38febe7cf70b7ebba423ad3d0383b21a3d6881ea8d4fb0` | 6275115 |
| `veto` request #3 (pembersihan, dana tidak bergerak) | Guardian 2 | `93910b7084c3a8bd803071358f48f3cbf722ff4ef1de7f2144cad185fca9f2f8` | 6275127 |

Explorer contoh: https://stellar.expert/explorer/testnet/tx/49f6fd9904725b437a44d719d6ab0b9be72456ba9484a512260d14fc5ce61cb1

## 3. Bukti per skenario + penolakan (UI + simulasi kontrak, 0 tx untuk penolakan)

1. **Demo tanpa wallet**: halaman lokal dibuka tanpa connect — vault 0 v3
   termuat (MODE DEMO, accept 3/3, sisa kuota 24 jam 1 XLM, ID kontrak v3,
   wallet-info "belum terhubung").
2. **Create DEMO**: dialog konfirmasi MODE DEMO + ringkasan guardian/cap/
   delay diterima eksplisit; vault #1 dibuat.
3. **Fund sebelum accept terkunci**: accept 0/3, tombol fund nonaktif, teks
   "TERKUNCI sampai 3/3"; simulasi `fund` → `Error(Contract, #17)`.
   Accept G1→1/3, G2→2/3, G3→3/3, fund terbuka.
4. **Fund 5 XLM** → saldo tercatat 5.0000000 XLM.
5. **Negatif**: safeword salah → toast UI "Kontrak menolak (#8): Safeword
   salah…" tanpa popup/tx (simulasi di jalur invoke menolak sebelum tanda
   tangan); request 3 XLM > cap dengan safeword benar → toast UI "Nominal
   melebihi cap darurat 2.0000000 XLM…" tanpa tx; simulasi yang sama → `#6`.
6. **Serangan diveto**: G1 request 1 XLM safeword bocor benar → Pending,
   execute nonaktif ("Baru 1/2 persetujuan guardian"); G3 veto → Vetoed;
   simulasi `execute` sesudah veto → `#9`.
7. **Cair sah**: G2 request 1 XLM → G1 approve 2/3 → tunggu delay →
   execute owner → recipient 10000.0000000 → **10001.0000000 (+1 persis)**,
   vault 4 XLM, sisa kuota 24 jam tampil 1 XLM. (Bukti execute-sebelum-delay
   nonaktif: lihat deviasi §4 — dibuktikan pada request #3.)
8. **Cap kumulatif anti-salami**: G3 request 1,5 XLM → toast UI "Nominal
   melebihi sisa cap kumulatif 24 jam 1.0000000 XLM (sudah cair 1.0000000
   XLM…) — kontrak menolak anti-salami (#16)", tanpa tx; simulasi → `#16`.
9. **Rotasi**: owner propose G3→guardian baru (proposal hidup tampil 0/2),
   G1+G2 approve rotasi (2/2), tunggu delay, execute rotasi → guardian baru
   tampil, accept 2/3; guardian baru re-accept → 3/3; guardian baru request
   0,5 → G1 approve → tunggu delay → execute → recipient
   10001.0000000 → **10001.5000000 (+0,5 persis)**, vault 3,5 XLM,
   cair 24 jam 1,5 dari cap 2.
10. **Verifikasi independen** §5.

## 4. Deviasi + bug/kejadian sesi (jujur)

- **Bukti delay pada request sah #1 terlewat jendela 60 detik**: pergantian
  akun + connect memakan >60 detik, sehingga saat approve selesai delay
  sudah lewat (tombol execute aktif, simulasi execute diterima — bukan
  kegagalan produk). Karena itu dibuat request bukti-delay #3 khusus
  (0,5 XLM = tepat sisa kuota): segera sesudah request, tombol execute
  nonaktif dan simulasi `execute` → `Error(Contract, #10)` (kontrak
  memeriksa delay sebelum approvals), lalu diveto G2 sebagai pembersihan
  agar saldo akhir tetap persis rencana. Request #3 adalah request latihan
  tambahan, tercatat apa adanya. Screenshot langkah approve #1 dinamai
  `21-approved-2of3-delay-already-elapsed.png` agar tidak mengklaim
  sebaliknya.
- **Popup Freighter sekali render kosong** (re-accept guardian baru,
  percobaan pertama): popup sign terbuka tanpa tombol/teks, otomasi gagal
  sebelum Confirm diklik. State on-chain dicek dulu (accepted masih 2/3,
  request_count 2 — tx **tidak** terkirim), baru resume dengan polling
  render popup; re-accept berhasil. Tidak ada tx ganda: request_count akhir
  4 persis tabel. Ini kejadian ekstensi/otomasi, bukan bug UI vault.
- **Tidak ada bug UI vault ditemukan** di skenario ini; `family.js` tidak
  diubah. Minor lama tetap: favicon 404 di server lokal; form request
  terhapus bila state dimuat ulang sesudah toast error (otomasi mengisi
  ulang).
- Delay yang dibuktikan 60 detik MODE DEMO berlabel; delay produksi
  jam/hari, USDC di vault v3, expire/auto-expire rotasi live (7 hari),
  cooldown 1 jam non-demo, dan pengguna nyata tetap belum dibuktikan.
  Langkah "connect jaringan salah (Public) ditolak UI" tidak dijalankan
  (wallet langsung Test Net).

## 5. Verifikasi independen (di luar UI)

- RPC `getTransaction` kedua puluh tx §2: semua **SUCCESS**, ledger persis
  tabel. Timeline event UI cocok satu-satu (VaultCreated 6274797 …
  ReleaseExecuted #2 6275066).
- `vault_count` = 2. `get_vault(1)`: balance `35000000` stroop (**3,5 XLM**
  = fund 5 − cair 1 − cair 0,5), emergency_cap `20000000` (2 XLM),
  delay_secs 60 DEMO, request_count 4, active_request null, rotation [],
  guardians [G1, G2, guardian baru] persis §1, accepted 3/3 persis,
  executed_releases [1 XLM, 0,5 XLM], token XLM SAC
  `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`,
  safeword_hash `f9ad618ef0b70487375959f74eb04fec71ef8214d742642174608375f765ca2a`,
  salt publik `d9a7dbb18fe3fefde5c9909b199d0f92`.
- `get_request(1,0)` Vetoed oleh guardian 3, 1 approval;
  `get_request(1,1)` **Executed** 1 XLM, approvals [guardian 2, guardian 1];
  `get_request(1,2)` **Executed** 0,5 XLM, approvals [guardian baru,
  guardian 1]; `get_request(1,3)` Vetoed oleh guardian 2, 1 approval.
  Recipient semua request persis §1.
- Saldo Horizon akhir: recipient **10001.5000000 XLM** (awal tepat
  10000.0000000 → **+1,5 persis**, tidak menandatangani tx apa pun);
  owner 9994.5593222 (fund 5 + fee), guardian 1 9999.5384440,
  guardian 2 9999.7369433, guardian 3 9999.9705897,
  guardian baru 9999.7660913 (selisih = fee tx masing-masing).
- Probe read-only sesudah E2E: **PROBE PASS** (`vault_count = 2`, vault 0
  tetap DEMO/accept 3/3/saldo 4, sim negatif #15/#26/#22/#18/#24/#1).

## 6. Media (tidak di-commit)

Di `media-e2e-family-v3/` (workspace): screenshot `00-…` s.d. `41-…` tiap
langkah kunci (demo tanpa wallet, sheet akun Test Net, form create, popup
sign tiap tx, fund terkunci, accept 1/3→3/3, toast #8, over-cap UI, serangan
Pending execute nonaktif, vetoed, approve 2/3, execute-ready, executed
vault 4, cap kumulatif diblokir, rotasi pending/approve/execute, accept
2/3→3/3, guardian baru request/approve/execute, final vault 3,5, bukti
delay #3 + veto pembersihan), `results.json` (hash/status publik + dialog
yang diterima), `verify.json`, dan `video-raw/` rekaman Playwright per
halaman/popup apa adanya (tidak ada satu video komposit tunggal; persiapan
wallet berisi secret tidak direkam). Media tidak di-commit; PM yang
memutuskan pemakaiannya.

## Batas klaim

Terbukti: frontend v3 repo (disajikan lokal, file identik) + Freighter nyata
menjalankan create/accept 3/3/fund/negatif #8+cap/serangan-veto/cair sah
terdelay/cap kumulatif #16/rotasi+re-accept+guardian-baru-cair di kontrak
v3 testnet, saldo recipient persis. Belum terbukti/tidak diklaim: frontend
v3 live di Pages, CI hijau publik, delay produksi end-to-end, USDC vault,
expire rotasi live, pengguna nyata, mainnet.
