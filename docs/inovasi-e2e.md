# Inovasi E2E — TitipTuntas (claim_timeout, dispute-resolve, USDC, multisig)

Tanggal: 15 Des 2026, 21:39–22:10 WIB (ledger testnet 6264407–6264738).
Perintah Naufal 15 Des 21:36 WIB "gas". Divisi Inovasi → PM.
Frontend live: https://xkreyss-arch.github.io/titiptuntas/
Kontrak testnet: `CD3N653PHBSCWWR7Y74IN6XYSUOJEL4QQHCVXRDB3OR4FEUXWAPWHRQV`
Explorer per tx: `https://stellar.expert/explorer/testnet/tx/<hash>`

**Vonis: keempat jalur TERBUKTI di testnet**, dengan label jalur persis di
tiap bagian. Dokumen ini tidak di-commit oleh Inovasi (divisi Kemasan pegang
git). Secret uji mode 600 di luar repo (`~/.config/titiptuntas-e2e/`,
`~/.config/titiptuntas-inovasi/`), tidak dicetak.

Akun browser (sama dengan `docs/freighter-e2e.md`, Friendbot): klien
`GC7KOWH532QK3OI4LJ4FUCYWHN4J7UKP5VDF5U2K65BJZRGYP5O4ZAZ3`, freelancer
`GDO7F2KPW5CY7ZPOLMBDYDS4GSQMOEJIVWH6PSKTBPJQBDH6N4ELUBSX`, arbiter
`GA2G5MFZ5SIBMBGD5MOINVQR5MFQRLXUUP4A7AFB42T2D7BF4AEG3SZ5`. Ekstensi resmi
stellar/freighter 5.54.0 unpacked di Chromium Playwright + Xvfb, profil
salinan profil E2E sebelumnya; otomasi mengklik Connect/Confirm popup yang
sama seperti pengguna, tanpa injeksi provider/mock. Saldo awal sesi:
klien 9998.6897397, freelancer 10000.9872132, arbiter 10000.0000000 XLM.

## 1. Browser E2E claim_timeout — TERBUKTI (escrow #3)

1 milestone **1 XLM**, review **60 detik MODE DEMO berlabel**. Alur penuh
lewat UI live + popup Freighter: create (klien) → accept (freelancer) →
fund (klien) → submit (freelancer) → tunggu jendela review lewat (submit
ledger-time 1797345878, claim 1797346018 = +140 dtk > 60 dtk; klien diam,
tidak approve/dispute) → **claim_timeout oleh freelancer lewat UI + popup**.

| Langkah | Tx hash | Ledger |
|---|---|---|
| create_escrow | `267bfe07907b6acfb4aad4d391bd937608ec5d85a9f29a9d23a213d304ee029e` | 6264407 |
| accept_escrow | `c0c9b1f671f3be6bc1ad7d3fd7460361d4f1785285614d839cba7963b2e7a566` | 6264421 |
| fund_escrow | `a728aaca7d99783169096357ede0e8732c6b6884fdfe42f58075a02df6c43e77` | 6264433 |
| submit_milestone | `619591fc9cf7ed6053a8872eee7e402086a78a2ba15babf493ef26a2aa127aee` | 6264445 |
| **claim_timeout** | `f1cc66f07f5838b8fe0218dcbbff30c196109206932da88d303557683b2e0993` | 6264473 |

Verifikasi independen RPC/Horizon: kelima tx `SUCCESS`; `get_escrow(3)` =
`Completed`, total `10000000` stroop, token XLM SAC; `get_milestone(3,0)` =
`Released`, review_window `60`, released `10000000`, refunded `0`.
Screenshot `media-e2e/40-…` s.d. `47-timeout-completed.png` (form, popup
tiap langkah, Submitted, claim view, Completed).

## 2. Browser E2E dispute → resolve split — TERBUKTI (escrow #4)

1 milestone **2 XLM**, review 24 jam. Create → accept → fund → submit →
**dispute oleh klien dalam jendela review** → **arbiter resolve 60%**
(prompt persen UI diisi `60`, konfirmasi split 1.2/0.8 XLM) lewat UI + popup
dengan akun arbiter aktif.

| Langkah | Tx hash | Ledger |
|---|---|---|
| create_escrow | `2118f510e35ced31c8bcedebf0b07233e236a26219815e04b1c4e9fa0fa3284c` | 6264487 |
| accept_escrow | `fdead59a1d3ea77259ccd12a54584035f38ee13e7137cf60154b88a6f0f6fd40` | 6264500 |
| fund_escrow | `fe65227783c76c50d7a7274986fecc4198e050b8e6ce9caae14fac954c3d1862` | 6264513 |
| submit_milestone | `b324ab82bf154288c6f19cabdb3cb67d3f9477ded826cbed704605f2b1cc927f` | 6264525 |
| dispute_milestone | `b5851ebc6c23b9d81b6440f12591cf69e2d255da961762f0f2543b93b6b2b647` | 6264537 |
| **resolve_dispute 6000 bps** | `f79b87be06fcfa06bb419014056a85e5a2f0152977ab50c85f3f66a829e394de` | 6264549 |

Verifikasi independen: keenam tx `SUCCESS`; `get_escrow(4)` = `Completed`;
`get_milestone(4,0)` = `Resolved`, released `12000000` (1.2 XLM freelancer),
refunded `8000000` (0.8 XLM klien), disputed_at terisi. Saldo Horizon sesudah
§1+§2: klien 9995.8672470, freelancer 10003.1591382, arbiter 9999.9974276 XLM
(arbiter kini benar-benar menandatangani resolve). Screenshot
`media-e2e/50-…` s.d. `57-dispute-completed.png`.

## 3. USDC testnet end-to-end — TERBUKTI (escrow #6, browser; setup CLI/SDK)

Issuer allowlist INTERFACE §2: aset klasik
`USDC:GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`, SAC
`CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`.
Faucet resmi Circle (faucet.circle.com, dirujuk docs Stellar/Circle) adalah
web-only dengan captcha dan tidak bisa di-script; jalur sah yang dipakai:
trustline kedua pihak + memperoleh 5 USDC testnet dari likuiditas DEX/LP
testnet via path payment memakai XLM Friendbot (tanpa dana nyata), lalu
escrow-nya sendiri dijalankan **lewat browser UI + popup Freighter** persis
jalur XLM. Setup diberi label CLI/SDK, bukan browser.

Setup (SDK, akun browser yang sama):

| Langkah | Tx hash | Ledger |
|---|---|---|
| trustline USDC klien (changeTrust) | `56d05e1dc0024adc386dfd73f3699133277990ab09934b56bcbb081add3f4b5b` | 6264610 |
| trustline USDC freelancer (changeTrust) | `6f555da9013fc620c7114e8f2461751f11e5e8518a7a625714502e2743866663` | 6264611 |
| path payment: terima 5.0000000 USDC, bayar 2.1316748 XLM testnet (LP trade) | `9954a22088453f20086ece3e3c1baa261e8e77c745bcf58c92fb9b40632bdf75` | 6264612 |

Escrow browser: 1 milestone **2 USDC**, review 24 jam, token dipilih USDC di
form (preflight trustline+saldo UI lolos), create → accept → fund → submit →
approve, semua popup Freighter.

| Langkah | Tx hash | Ledger |
|---|---|---|
| create_escrow (USDC) | `64de329c8273d72b4ab45de39f7d168a797ffc816015adb90d800365423d18a7` | 6264632 |
| accept_escrow | `ad538fe87e8e0931caa47a6970cd09372928520932380d43d7313750549119ee` | 6264645 |
| fund_escrow (2 USDC ke kontrak) | `0ff404be8db47c973ffa838b0832b6aea62e5b12bd930de9ff2cfe7fab5fd30c` | 6264658 |
| submit_milestone | `22b0cdd938f5d835bfb94c4ea341018ca6183744aebf7c97a8b2828fcb5240c7` | 6264670 |
| approve_milestone (2 USDC cair) | `ccff97c4e0d6d81cdb4bf60c6d96d3df1861836778312514fa5be23d7a8a639e` | 6264738 |

Verifikasi independen: semua tx `SUCCESS`; `get_escrow(6)` = `Completed`,
token = USDC SAC di atas, total `20000000`; milestone `Released`, released
`20000000`, refunded `0`. Saldo akhir: klien 3.0000000 USDC + 9993.3877953
XLM, freelancer 2.0000000 USDC + 10003.1461948 XLM. Screenshot
`media-e2e/60-…` s.d. `65-usdc-completed.png`.
Catatan jujur: percobaan approve pertama popup Freighter lama di spinner
(Confirm belum aktif) sehingga otomasi gagal mengklik; retry approve yang
sama dengan handler popup sabar berhasil — bukan kegagalan kontrak/frontend.
**Disclosure frontend "USDC belum smoke" kini basi** — copy UI/README perlu
diperbarui divisi Kemasan/PM agar tidak lagi mengklaim belum terbukti.

## 4. Arbiter multisig 2-of-3 — TERBUKTI (escrow #5, CLI/SDK, bukan browser)

Akun baru Friendbot (secret mode 600 luar repo): klien
`GCAGF7LRK6RY6BWUC6JZ3HY3Q3TJKFOTQKS352LSQTYZOF3SWQE6OGZA`, freelancer
`GC46GM26B3KQYBO5UQIIPEKWANKVMFN4TRUASGJBPIM27VXNXYBXY2WY`, **arbiter
`GCD7U5KOWEATZY756ZSP6JH5ARFTMF6XPE4OHRSGTUZSSDHLSEIXZ45T`** (master),
signer2 `GDWZYAG45PBK4FODNDPGKKOIWZI3BOVFKCVVFLSWKG2VCIHIFAM7JFOX`,
signer3 `GAUUOD6C3HURZKLZT6HYMDAKLXO6BO3IP75B7VYDPJI3MFQ45ISVDUZV`.

Arbiter dijadikan 2-of-3 sungguhan: master weight 1, signer2 weight 1,
signer3 weight 1, threshold low/med/high = **2/2/2** (Horizon sesudah:
persis itu, 3 signer weight 1).

| Langkah | Tx hash | Ledger |
|---|---|---|
| setOptions: +signer2, threshold 2/2/2 | `175f776ad1334a12b5dbd533d30e0daf9546dd23b461f21881e982a79920681e` | 6264601 |
| setOptions: +signer3 (ditandatangani master+signer2, high threshold) | `20293a1d6f22ca90b8fec49d4427ad6e449e486c5b84ce17fddba067d14cf192` | 6264602 |
| create_escrow 1 XLM, arbiter = akun multisig | `608f66c7544acdec5818efd8430bbb40fc48938954e0d29571cdfffe9b897165` | 6264603 |
| accept_escrow | `04335f09778fea59daefc8f53126a7b4aa06c6b0039acf5bcc978c478befe9e3` | 6264604 |
| fund_escrow | `5a8a39ea3efdc520b95fb548cec6b6e48246d1442b617373fdb64cb3fa90f14d` | 6264605 |
| submit_milestone | `158ab9c7e8f7ea683141fe574dc2f9bfd34f66a6ed6e2f71fb965a8f58b64586` | 6264606 |
| dispute_milestone | `a70f3fc34143c08c00a30ee17448d7b871d49198e3a10ad033c11a1c8e516fd8` | 6264607 |
| **resolve_dispute 7000 bps, 2 tanda tangan non-master** | `d88b9f522f3a11cb11790c8adf1e5524cf0e6b81aac61fa4a6f661510257fd15` | 6264608 |

Bukti threshold ditegakkan, bukan sekadar konfigurasi: envelope resolve yang
sama pertama dikirim hanya dengan **1 tanda tangan (signer2)** → ditolak
`txBadAuth` (hash sama, tanda tangan tidak mengubah hash tx). Lalu
ditambah tanda tangan **signer3** (jadi signer2+signer3, **master tidak
menandatangani**) → `SUCCESS`. Horizon tx resolve: source = akun arbiter
multisig, tepat **2 signatures**. `get_escrow(5)` = `Completed`, milestone
`Resolved` released `7000000` / refunded `3000000` (0.7/0.3 XLM). Saldo:
klien 9998.9878300, freelancer 10000.6870795, arbiter 9999.9973908 XLM.
Label jujur: jalur ini CLI/SDK (Stellar SDK vendor frontend), **bukan**
popup Freighter; klaim browser untuk multisig belum ada.

## Verifikasi independen menyeluruh

Sesi verifikasi terpisah membaca ulang RPC publik + Horizon: **32 tx di atas
semua `SUCCESS`** dengan ledger persis tabel; `escrow_count` = 7 (escrow
0–6); `get_token_allowlist()` persis konstanta INTERFACE §2; state
`get_escrow`/`get_milestone` escrow 3/4/5/6 semua `Completed` dengan
akuntansi persis bagian masing-masing. Hasil mentah:
`media-e2e/inovasi-results.json`, `inovasi-usdc-results.json`,
`inovasi-usdc-setup-results.json`, `inovasi-multisig-results.json`,
`inovasi-verify-results.json`; screenshot 40–65 di `media-e2e/`; video
mentah per halaman/popup di `media-e2e/inovasi-video-raw/` (bukan video
komposit; penutupan konteks browser sesi pertama menggantung sesudah hasil
tersimpan, jadi andalkan screenshot + tx hash sebagai bukti utama).

## Batas klaim persis sesudah dokumen ini

BOLEH diklaim:

> Freighter browser write path proven on testnet for approve (escrow #2),
> claim_timeout after the 60s demo review window (escrow #3), dispute →
> arbiter resolve 60/40 (escrow #4), and a full USDC escrow (escrow #6,
> 2 USDC released; trustlines + testnet USDC acquisition via DEX/LP path
> payment, Circle faucet not used). Arbiter multisig 2-of-3 proven on
> testnet via SDK (escrow #5: 1-signer resolve rejected txBadAuth,
> 2 non-master signers resolved 70/30).

JANGAN diklaim: multisig lewat popup Freighter/browser; USDC dari faucet
Circle; fallback 14 hari live (tetap unit test); cancel/refund_expired/
extend TTL/multi-milestone di browser; mainnet; pengguna nyata. Copy
disclosure USDC/multisig di frontend+README wajib diselaraskan PM/Kemasan
sebelum submit agar tidak bertentangan dengan bukti ini.
