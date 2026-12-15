# Toolchain & Deploy — Stellar Hacks: Full Orbit (Testnet)

Tanggal: 15 Des 2026 (~13:53–14:15 WIB). Divisi: Toolchain & Deploy.
Semua testnet, tanpa belanja/top-up, tanpa pihak luar selain endpoint publik resmi.

## Hasil ringkas

| Item | Nilai |
|---|---|
| Akun deployer (publik) | `GBTY6KH5QZR2QZ3K6ZYCLFBCTG3NCVF6HGZWJFVUEFISAC4PT3VF7R4B` |
| Contract ID (testnet) | `CAFHIDINVCE7MGIVHR2DE33XWMQYD6GEB7J544DHXCI7ZGXUA6YTQPVB` |
| Wasm hash | `4aa6d792bb3c8ef7c1db91cadcfe8623de428b05e1196490b8483e0036f4725c` |
| Tx upload WASM | `0d3f8f25603fa850e6da67ea1728f0c5fee7f805633dc21d13a5f97bfa63d63d` (ledger 6259037) |
| Tx deploy | `a7ebbc90d1671033531558ba25d60d824b1557c0d1f9665abee17c10c7c27b0f` (ledger 6259039) |
| Tx invoke `increment` | `1814597b25f8984acb665cd762fcbe4c758178fb046e0f8151adb68801e1d6b4` (ledger 6259042) |
| Tx Friendbot | `ea6e4f119b217ee9bad076100ab3380d418e6675a45996abb95f3e9ab15cbe9e` |
| Explorer | https://stellar.expert/explorer/testnet/contract/CAFHIDINVCE7MGIVHR2DE33XWMQYD6GEB7J544DHXCI7ZGXUA6YTQPVB |
| Lab | https://lab.stellar.org/r/testnet/contract/CAFHIDINVCE7MGIVHR2DE33XWMQYD6GEB7J544DHXCI7ZGXUA6YTQPVB |

Secret/seed **tidak** ada di repo/workspace/dokumen ini. Identitas CLI `deployer`
tersimpan di `~/.config/stellar-hacks/identity/deployer.toml` (mode 600, dir 700),
di luar workspace. Jangan commit folder itu ke mana pun.

## Versi toolchain terpasang

```
stellar 30.0.1 (f2a7b74175c34585f3b30a1abf42a2d41cbcc390)
stellar-xdr 30.0.0
rustc 1.100.1 (20ddd0171 2026-11-25)
cargo 1.100.1 (3acc79c0c 2026-11-05)
soroban-sdk 30.0.0 (crates.io max_stable saat install)
target terpasang: wasm32v1-none, wasm32-unknown-unknown, x86_64-unknown-linux-gnu
protocol testnet saat deploy: 30 (getNetwork via RPC publik)
```

Lokasi: `~/.local/bin/stellar`, Rust di `~/.cargo` + `~/.rustup`.
Disk terpakai: stellar 149 MB, .rustup 760 MB, .cargo 149 MB (termasuk cache build).
`target/` kontrak (387 MB) sudah dihapus setelah deploy; build ulang dari source.

## Langkah reproduksi

```bash
export PATH="$HOME/.cargo/bin:$HOME/.local/bin:$PATH"

# 1) Stellar CLI resmi (rilis GitHub stellar/stellar-cli v30.0.1)
mkdir -p ~/.local/bin /tmp/stellar-install && cd /tmp/stellar-install
curl -sL -o stellar.tar.gz \
  https://github.com/stellar/stellar-cli/releases/download/v30.0.1/stellar-cli-30.0.1-x86_64-unknown-linux-gnu.tar.gz
tar xzf stellar.tar.gz && cp stellar ~/.local/bin/stellar && chmod +x ~/.local/bin/stellar
stellar --version

# 2) Rust resmi (rustup, profil minimal) + target Soroban
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y --profile minimal --default-toolchain stable
rustup target add wasm32v1-none wasm32-unknown-unknown
rustc --version && cargo --version

# 3) Akun testnet baru (seed di luar repo, mode 600)
mkdir -p ~/.config/stellar-hacks && chmod 700 ~/.config/stellar-hacks
umask 077
stellar --config-dir ~/.config/stellar-hacks keys generate deployer --network testnet
stellar --config-dir ~/.config/stellar-hacks keys address deployer   # alamat publik saja
# Danai via Friendbot testnet (flag --fund bawaan CLI gagal di mesin ini, lihat Risiko):
curl "https://friendbot.stellar.org/?addr=<ALAMAT_PUBLIK>"

# 4) Build kontrak skeleton
cd ~/workspace/stellar-hacks/contracts/counter-skeleton
stellar contract build
# -> target/wasm32v1-none/release/counter_skeleton.wasm (896 byte teroptimasi)

# 5) RPC: CLI tidak membaca proxy egress mesin ini -> forwarder lokal (lihat Risiko)
setsid python3 ~/workspace/stellar-hacks/scripts/rpc_fwd.py \
  https://soroban-rpc.testnet.stellar.gateway.fm 18080 >/tmp/rpc_fwd.log 2>&1 < /dev/null &

# 6) Deploy ke testnet
stellar --config-dir ~/.config/stellar-hacks contract deploy \
  --wasm target/wasm32v1-none/release/counter_skeleton.wasm \
  --source deployer \
  --rpc-url http://127.0.0.1:18080 \
  --network-passphrase 'Test SDF Network ; September 2015' \
  --alias counter-skeleton

# 7) Invoke / verifikasi
stellar --config-dir ~/.config/stellar-hacks contract invoke \
  --id <CONTRACT_ID> --source deployer \
  --rpc-url http://127.0.0.1:18080 \
  --network-passphrase 'Test SDF Network ; September 2015' -- hello
```

Di mesin tanpa proxy egress, langkah 5 tidak perlu: pakai langsung
`--network testnet` (RPC SDF `https://soroban-testnet.stellar.org`).

## Kontrak skeleton

`contracts/counter-skeleton/` — `hello() -> 42`, `increment() -> u32`,
`get_count() -> u32`. Sengaja minimal dan aman: tanpa kustodi token, tanpa
admin, tanpa panggilan eksternal. Ini smoke test toolchain; kontrak escrow
sebenarnya dibangun di atas pola ini setelah QC/QA. Fungsi terekspos hasil
build: `get_count`, `hello`, `increment` (3 fungsi, sesuai source).

## Bukti verifikasi live (15 Des 2026)

- Friendbot: `successful: true`, saldo awal 10.000 XLM testnet
  (Horizon `GET /accounts/<deployer>`).
- Deploy: CLI `✅ Deployed!` + contract ID di atas; RPC `getTransaction`
  untuk tx deploy = `status: SUCCESS`, ledger 6259039.
- Horizon: ketiga tx `successful=True` (upload ledger 6259037,
  deploy 6259039, increment 6259042).
- Invoke live: `hello` → `42` (read-only/simulasi), `increment` → `1`
  (tx tersubmit), `get_count` → `1` (state persisten terbaca kembali).
- Saldo akhir deployer: 9.999,6174749 XLM testnet.

## Biaya testnet (fee_charged Horizon, stroop → XLM)

| Tx | Fee |
|---|---|
| Upload WASM | 3.774.459 stroop = 0,3774459 XLM |
| Deploy (create contract) | 38.761 stroop = 0,0038761 XLM |
| Invoke `increment` | 12.031 stroop = 0,0012031 XLM |
| **Total** | **0,3825251 XLM testnet** (gratis dari Friendbot; bukan uang asli) |

Catatan: upload WASM mendominasi biaya karena rent/storage; deploy kontrak
berikutnya dengan WASM yang sama tidak perlu upload ulang.

## Risiko / catatan toolchain

1. **Proxy egress mesin**: `stellar` CLI (Rust) tidak memakai env
   `https_proxy`, sehingga koneksi langsung ke RPC mana pun gagal
   (`client error (Connect)`), dan POST langsung ke RPC SDF
   `soroban-testnet.stellar.org` timeout lewat proxy. Workaround yang dipakai:
   forwarder lokal `scripts/rpc_fwd.py` (127.0.0.1:18080) yang meneruskan
   JSON-RPC via `curl` (menghormati proxy) ke RPC publik testnet Gateway.fm
   `https://soroban-rpc.testnet.stellar.gateway.fm` (terdaftar di docs resmi
   Stellar sebagai RPC publik testnet; `getHealth` healthy, protocol 30).
   Forwarder hanya meneruskan body JSON-RPC; penandatanganan tetap lokal di CLI,
   secret tidak pernah meninggalkan mesin. Proses forwarder bisa mati saat VM
   restart — jalankan ulang perintah langkah 5. Di mesin normal tanpa proxy,
   pakai `--network testnet` langsung.
2. **`--fund` bawaan CLI gagal** (`Unable to fund account ... on Test SDF
   Network`) tanpa alasan detail — kemungkinan jalur jaringan yang sama.
   Friendbot via `curl` berhasil sekali jalan.
3. **Versi bergerak cepat**: CLI 30.0.1 / SDK 30.0.0 / protocol 30 selaras saat
   ini. Pin versi di `Cargo.toml` (`soroban-sdk = "30.0.0"`) + `Cargo.lock`
   disimpan; jangan upgrade di tengah sprint tanpa uji deploy ulang.
4. **RAM mesin ketat** saat install/build (sisa ~364 MB teramati): build
   memakai `CARGO_BUILD_JOBS=2`, selesai ~2 menit. Build kontrak yang lebih
   besar mungkin perlu jobs=1.
5. **Testnet bisa di-reset** oleh SDF sewaktu-waktu: contract ID dan saldo di
   atas bisa hilang; deploy ulang dari source + Friendbot adalah jalur pemulihan.
6. Akun deployer ini khusus testnet. Jangan pakai seed yang sama untuk
   mainnet; buat identitas terpisah bila nanti mainnet disetujui PM.
