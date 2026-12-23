'use strict';
/* Family SafeWord Vault frontend — zero-build static, Stellar TESTNET only.
   Defense order: 2-of-3 guardians -> mandatory delay -> any-guardian veto ->
   emergency cap -> safeword last (shared secret, NOT proof of identity).
   Read path (demo vault 0) needs only vendored Stellar SDK + public RPC.
   Wallet path additionally needs Freighter; reads keep working without it. */
const CONTRACT_ID = 'CD6NFUI6NXKPTKR5XCIKQRS3RLK57JQZHF4RUPEX6VQ6MT6HJG5CM7ZD'; // v3 (C1-C8 + M1: expire_rotation)
const V2_CONTRACT_ID = 'CAARZDP6Q5XUUM56ZU72LZTAGATW3B3TAWDA67DHWT63QLKJRYCJVDCH'; // v2 proof only, not used by this UI
const V1_CONTRACT_ID = 'CB4YFKQIW4LNKT6TBB2LSXQDNJWCZGTBAVGZR2G7OAPJ5DYAEPRZ7S4H'; // kill-gate proof only, not used by this UI
const XLM_SAC = 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC';
const USDC_SAC = 'CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA';
const USDC_ISSUER = 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5';
const RPC_URL = 'https://soroban-testnet.stellar.org';
const HORIZON_URL = 'https://horizon-testnet.stellar.org';
const EXPLORER = 'https://stellar.expert/explorer/testnet';
const TTL_THRESHOLD_LEDGERS = 518400; // ~30 hari; kontrak extend ke 1036800 (~60 hari)
const APPROVALS_REQUIRED = 2;
const SAFE_DELAYS = [3600, 21600, 86400, 259200, 604800]; // jam/hari; floor kontrak v3 = 3600
const DEMO_DELAY_SECS = 60; // hanya sah bila demo_mode=true tersimpan di kontrak (C4)
const PERIOD_SECS = 86400; // jendela cap kumulatif rolling 24 jam (C1)

const ERRORS_ID = {
  1: 'Brankas tidak ditemukan.',
  2: 'Permintaan tidak ditemukan di brankas ini.',
  3: 'Tidak berwenang: dompet ini bukan penjaga brankas tersebut.',
  4: 'Penjaga tidak valid: harus tepat 3 alamat berbeda.',
  5: 'Jumlah atau batas darurat tidak valid (harus lebih dari 0).',
  6: 'Melebihi batas darurat brankas — permintaan ditolak, uang tidak bergerak.',
  7: 'Isi brankas tidak cukup untuk jumlah itu.',
  8: 'Kata sandi keluarga salah — permintaan ditolak. (Kata sandi benar pun tidak mencairkan apa pun sendirian.)',
  9: 'Keadaan permintaan tidak cocok untuk tombol ini (mungkin sudah dibatalkan atau dicairkan — muat ulang).',
  10: 'Waktu tunggu belum selesai — uang belum boleh cair, persetujuan cepat tidak memotong waktu tunggu.',
  11: 'Persetujuan belum cukup: butuh minimal 2 dari 3 penjaga.',
  12: 'Penjaga ini sudah menyetujui permintaan tersebut (peminta terhitung persetujuan pertama).',
  13: 'Jenis uang tidak diterima kontrak (hanya XLM/USDC testnet).',
  14: 'Nilai melebihi batas kontrak.',
  15: 'Waktu tunggu tidak sah: brankas keluarga wajib minimal 1 jam di kontrak; 60 detik hanya mode contoh (demo) berlabel.',
  16: 'Melebihi batas total 24 jam: yang sudah cair 24 jam terakhir ditambah permintaan ini melewati batas brankas — ditolak kontrak.',
  17: 'Penjaga belum menerima peran 3 dari 3 — isi dan permintaan ditolak sampai ketiga penjaga menerima peran dari dompet masing-masing.',
  18: 'Penjaga ini sudah menerima peran.',
  19: 'Masih ada satu permintaan yang menunggu (paling banyak 1 per brankas) — selesaikan, batalkan, atau tunggu kedaluwarsa dulu.',
  20: 'Jeda: penjaga ini baru saja membuat permintaan; tunggu 1 jam (60 detik di brankas contoh) atau penjaga lain yang meminta.',
  21: 'Permintaan sudah kedaluwarsa (7 hari sesudah waktu tunggu lewat) — setuju dan cairkan ditolak; batalkan dan tandai kedaluwarsa masih bisa.',
  22: 'Alamat tidak sah: penjaga dan penerima wajib dompet biasa diawali G; alamat kontrak dan muxed ditolak kontrak.',
  23: 'Ada usulan ganti penjaga yang masih hidup — permintaan pencairan ditolak sampai usulan dijalankan, dibatalkan pemilik, atau kedaluwarsa (paling lama 7 hari; sesudah kedaluwarsa tidak lagi menahan).',
  24: 'Tidak ada usulan ganti penjaga yang tersimpan.',
  25: 'Ganti penjaga belum siap: butuh persetujuan 2 penjaga selain yang diganti dan waktu tunggu brankas lewat.',
  26: 'Salt kata sandi tidak sah (wajib 16 byte acak bukan nol).',
  27: 'Usulan ganti penjaga sudah kedaluwarsa (7 hari) — tidak bisa dijalankan atau disetujui lagi, tetapi tidak menahan permintaan: permintaan berikutnya membersihkannya otomatis, atau siapa pun bisa membersihkannya.',
  28: 'Usulan ganti penjaga belum kedaluwarsa — usulan yang masih hidup tidak bisa ditandai kedaluwarsa; hanya pemilik yang bisa membatalkannya.',
};
function translateError(raw) {
  const s = String((raw && raw.message) || raw || '');
  const m = s.match(/Error\(Contract,\s*#(\d+)\)/) || s.match(/contract error[^0-9]*(\d+)/i);
  if (m && ERRORS_ID[+m[1]]) return `Kontrak menolak (#${m[1]}): ${ERRORS_ID[+m[1]]}`;
  if (/trustline|not authorized|no trust/i.test(s))
    return 'Pengiriman USDC gagal karena trustline belum ada: buat trustline USDC testnet untuk akun terkait, lalu ulangi tombol yang sama. Uang tidak hilang (transaksi batal seluruhnya).';
  if (/insufficient|underfunded|balance/i.test(s))
    return 'Saldo tidak cukup untuk tombol ini (atau untuk biaya jaringan). Isi saldo testnet lalu ulangi; keadaan tidak berubah.';
  if (/rejected|denied|cancel/i.test(s)) return 'Tanda tangan dibatalkan di dompet. Keadaan tidak berubah.';
  return s.slice(0, 400);
}

/* ---------- pure helpers (also unit-tested from node) ---------- */
function parseAmount7(str) { // "1.5" -> 15000000n, 7 desimal, tolak >7 desimal/negatif/nol
  const s = String(str).trim().replace(',', '.');
  if (!/^\d+(\.\d{1,7})?$/.test(s)) throw new Error('Nominal harus angka positif maks 7 desimal.');
  const [a, b = ''] = s.split('.');
  const v = BigInt(a) * 10000000n + BigInt((b + '0000000').slice(0, 7));
  if (v <= 0n) throw new Error('Nominal harus > 0.');
  /* QC: SDK nativeToScVal i128 WRAP diam-diam di atas i128 max (terbukti probe:
     2^127 -> -2^127) — tanpa batas ini dialog konfirmasi bisa menampilkan
     nominal berbeda dari yang benar-benar ditandatangani. */
  if (v > 170141183460469231731687303715884105727n)
    throw new Error('Nominal melebihi batas i128 kontrak — ditolak agar yang dikonfirmasi = yang ditandatangani.');
  return v;
}
function fmtAmount(v, symbol) { // stroop BigInt -> "2.1000000 XLM"
  const n = BigInt(v); const neg = n < 0n; const a = neg ? -n : n;
  const whole = a / 10000000n, frac = String(a % 10000000n).padStart(7, '0');
  return `${neg ? '-' : ''}${whole}.${frac}${symbol ? ' ' + symbol : ''}`;
}
function fmtAmountTrim(v, symbol) { // seperti fmtAmount, nol di belakang dibuang: "4 XLM"
  const full = fmtAmount(v, '');
  const trimmed = full.includes('.') ? full.replace(/0+$/, '').replace(/\.$/, '') : full;
  return trimmed + (symbol ? ' ' + symbol : '');
}
function delayLabel(secs) {
  const s = Number(secs);
  if (s === 60) return '60 detik mode contoh (demo)';
  if (s % 86400 === 0) return `${s / 86400} hari`;
  if (s % 3600 === 0) return `${s / 3600} jam`;
  if (s % 60 === 0) return `${s / 60} menit`;
  return `${s} detik`;
}
function isValidAccount(a) {
  if (!/^G[A-Z2-7]{55}$/.test(a || '')) return false;
  const strKey = (typeof globalThis !== 'undefined' && globalThis.StellarSdk && globalThis.StellarSdk.StrKey) || null;
  return !strKey || strKey.isValidEd25519PublicKey(a); // checksum StrKey bila SDK tersedia
}
function validateGuardians(guardians) {
  if (!Array.isArray(guardians) || guardians.length !== 3)
    throw new Error('Penjaga harus tepat 3 alamat.');
  guardians.forEach((g, i) => {
    if (!isValidAccount(g))
      throw new Error(`Alamat penjaga ${i + 1} tidak valid (harus dompet diawali G dengan checksum benar).`);
    if (g === CONTRACT_ID || g === XLM_SAC || g === USDC_SAC)
      throw new Error(`Penjaga ${i + 1} tidak boleh alamat kontrak atau token.`);
  });
  if (new Set(guardians).size !== 3)
    throw new Error('Tiga penjaga harus tiga alamat berbeda — alamat sama ditolak. Tiga orang, tiga perangkat.');
}
function validateRecipient(recipient) {
  if (!isValidAccount(recipient))
    throw new Error('Alamat penerima tidak valid (harus dompet diawali G dengan checksum benar).');
  if (recipient === CONTRACT_ID || recipient === XLM_SAC || recipient === USDC_SAC)
    throw new Error('Penerima tidak boleh alamat kontrak atau token — uang akan terkunci atau terbakar.');
}
function validateDelay(secs) {
  const s = Number(secs);
  if (s === DEMO_DELAY_SECS) return 'demo';
  if (!SAFE_DELAYS.includes(s))
    throw new Error('Waktu tunggu harus pilihan aman (1 jam sampai 7 hari, minimum kontrak); 60 detik hanya mode contoh (demo) berlabel.');
  return 'safe';
}
/* C4: demo_mode eksplisit — 60 detik HANYA dengan demo_mode=true; non-demo
   wajib >=3600. Kontrak menegakkan hal yang sama untuk pemanggil langsung. */
function validateDelayMode(secs, demoMode) {
  const s = Number(secs);
  if (demoMode) {
    if (s !== DEMO_DELAY_SECS)
      throw new Error('Mode contoh (demo) wajib waktu tunggu tepat 60 detik dan berlabel demo di kontrak.');
    return 'demo';
  }
  if (!SAFE_DELAYS.includes(s) || s < 3600)
    throw new Error('Brankas keluarga (bukan contoh) wajib waktu tunggu minimal 1 jam — minimum itu ditegakkan kontrak, bukan hanya halaman ini.');
  return 'safe';
}
/* C3: status accept peran 3/3 dari state on-chain. */
function acceptStatus(vault) {
  const accepted = (vault && vault.accepted_guardians) || [];
  const perGuardian = ((vault && vault.guardians) || []).map(g => accepted.includes(g));
  return { accepted, perGuardian, count: perGuardian.filter(Boolean).length,
    total: 3, complete: perGuardian.length === 3 && perGuardian.every(Boolean) };
}
/* C1: total executed dalam (now-86400, now] — persis jendela kontrak. */
function periodSpent(vault, now) {
  let total = 0n;
  for (const r of ((vault && vault.executed_releases) || [])) {
    const at = Number(r.executed_at);
    if (at > now - PERIOD_SECS && at <= now) total += BigInt(r.amount);
  }
  return total;
}
function remainingPeriodCap(vault, now) {
  const left = BigInt(vault.emergency_cap) - periodSpent(vault, now);
  return left > 0n ? left : 0n;
}
/* C2+M1 (v3): hanya proposal rotasi HIDUP (now <= expires_at) yang memblokir
   request_release. Proposal kedaluwarsa tidak memblokir: request berikutnya
   meng-auto-clear-nya atomik di kontrak, atau siapa pun membersihkannya via
   expire_rotation (permissionless). pending = proposal tersimpan (hidup/basi). */
function rotationStatus(vault, now) {
  const proposal = vault && Array.isArray(vault.rotation) && vault.rotation.length
    ? vault.rotation[0] : null;
  if (!proposal) return { proposal: null, pending: false, live: false, blocking: false,
    expired: false, ready: false };
  const expired = now > Number(proposal.expires_at);
  const ready = !expired && now >= Number(proposal.execute_after) &&
    (proposal.approvals || []).length >= APPROVALS_REQUIRED;
  return { proposal, pending: true, live: !expired, blocking: !expired, expired, ready,
    approvals: (proposal.approvals || []).length };
}
/* C5: cooldown tersisa (detik) untuk seorang guardian, 0 bila bebas. */
function cooldownLeft(vault, guardian, now) {
  const span = vault && vault.demo_mode ? 60 : 3600;
  for (const e of ((vault && vault.cooldowns) || []))
    if (e.guardian === guardian)
      return Math.max(0, Number(e.last_request_at) + span - now);
  return 0;
}
/* QC cross-check: field request yang ditampilkan WAJIB sama persis dengan state
   on-chain segar sebelum approve/veto/execute dikirim. Beda = layar basi/palsu. */
function requestMatchesChain(shown, fresh) {
  try {
    return !!shown && !!fresh &&
      shown.requester === fresh.requester &&
      shown.recipient === fresh.recipient &&
      BigInt(shown.amount) === BigInt(fresh.amount) &&
      BigInt(shown.execute_after) === BigInt(fresh.execute_after) &&
      BigInt(shown.expires_at || 0) === BigInt(fresh.expires_at || 0) &&
      shown.status === fresh.status &&
      Array.isArray(shown.approvals) && Array.isArray(fresh.approvals) &&
      shown.approvals.length === fresh.approvals.length &&
      shown.approvals.every((a, i) => a === fresh.approvals[i]) &&
      (shown.vetoed_by || null) === (fresh.vetoed_by || null);
  } catch (_) { return false; }
}
/* action matrix: tombol persis state machine per peran+status+waktu */
function requestActions(vault, req, wallet, now) {
  const acts = [];
  if (!req || req.status !== 'Pending') return acts;
  const isGuardian = !!wallet && vault.guardians.includes(wallet);
  const already = !!wallet && req.approvals.includes(wallet);
  const delayDone = now >= Number(req.execute_after);
  const enough = req.approvals.length >= APPROVALS_REQUIRED;
  const expired = Number(req.expires_at || 0) > 0 && now > Number(req.expires_at);
  if (expired) {
    // C5: approve/execute mati sesudah expiry; veto (kill switch) + expire tetap bisa.
    if (isGuardian)
      acts.push({ fn: 'veto', label: 'Batalkan — ini bukan keluarga saya', enabled: true });
    acts.push({ fn: 'expire_request', label: 'Tandai kedaluwarsa (siapa pun boleh)',
      enabled: !!wallet, reason: wallet ? '' : 'Hubungkan dompet apa pun untuk membayar biaya kecil jaringan' });
    acts.push({ fn: 'execute', label: 'Cairkan sekarang', enabled: false,
      reason: 'Permintaan ini kedaluwarsa, tidak bisa dicairkan. Buat permintaan baru bila masih perlu.' });
    return acts;
  }
  if (isGuardian && !already)
    acts.push({ fn: 'approve', label: 'Setujui pencairan ini', enabled: true });
  else if (isGuardian && already)
    acts.push({ fn: 'approve', label: 'Anda sudah setuju', enabled: false, reason: 'Peminta terhitung persetujuan pertama; satu penjaga satu suara.' });
  if (isGuardian)
    acts.push({ fn: 'veto', label: 'Batalkan — ini bukan keluarga saya', enabled: true });
  acts.push({
    fn: 'execute', label: 'Cairkan sekarang',
    enabled: !!wallet && delayDone && enough,
    reason: !wallet ? 'Hubungkan dompet apa pun untuk membayar biaya kecil jaringan'
      : !enough ? `Baru ${req.approvals.length} dari 2 persetujuan penjaga. Menunggu ${APPROVALS_REQUIRED - req.approvals.length} penjaga lagi setuju.`
      : !delayDone ? `Waktu tunggu belum selesai. Cair paling cepat ${new Date(Number(req.execute_after) * 1000).toLocaleString('id-ID')}.`
      : '',
  });
  return acts;
}
const DISCLOSURE_HTML = `<div class="disclosure"><strong>Sebelum membuat atau mengisi brankas, pahami ini:</strong>
 kata sandi keluarga adalah rahasia bersama, bukan bukti identitas
 (<span lang="en">safeword is a shared secret, not proof of identity</span>) — yang menahan uang adalah
 2 dari 3 penjaga setuju, waktu tunggu wajib (minimal 1 jam di kontrak; 60 detik hanya brankas contoh
 berlabel demo), pembatalan oleh penjaga mana pun, dan batas darurat sekali cair sekaligus total per
 24 jam. Isi dan permintaan terkunci sampai ketiga penjaga menerima peran dari dompet masing-masing.
 Satu penjaga hilang atau terus mengganggu bisa diganti (2 penjaga lain setuju, waktu tunggu lewat,
 penjaga baru menerima peran), tetapi dua kunci hilang berarti uang terkunci selamanya, tidak ada admin.
 Usulan ganti penjaga yang masih hidup menahan permintaan pencairan sampai dijalankan, dibatalkan
 pemilik, atau kedaluwarsa — paling lama 7 hari per usulan. Usulan kedaluwarsa tidak menahan:
 permintaan berikutnya membersihkannya otomatis, atau siapa pun bisa membersihkannya. Kata sandi
 di-hash dengan salt acak saat pembuatan, tetapi kata sandi yang diketik saat meminta terlihat publik
 di transaksi selamanya. USDC terbukti di brankas ini via CLI termasuk delay produksi 1 jam penuh (brankas 6, 23 Des 2026); USDC via Freighter belum dibuktikan.</div>`;
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { CONTRACT_ID, V2_CONTRACT_ID, V1_CONTRACT_ID, XLM_SAC, USDC_SAC, ERRORS_ID, translateError,
    parseAmount7, fmtAmount, fmtAmountTrim, delayLabel, validateGuardians, validateRecipient, validateDelay,
    validateDelayMode, acceptStatus, periodSpent, remainingPeriodCap, rotationStatus,
    cooldownLeft, requestMatchesChain, requestActions };
}

/* ---------- browser app ---------- */
if (typeof document !== 'undefined') {
const S = window.StellarSdk;
const $ = id => document.getElementById(id);
let toastTimer = null;
const toast = msg => {
  const el = $('toast');
  el.textContent = msg || '';
  el.title = msg ? 'Ketuk untuk menutup pesan ini' : '';
  clearTimeout(toastTimer);
  if (msg) toastTimer = setTimeout(() => { el.textContent = ''; el.title = ''; }, 12000);
};
$('toast').addEventListener('click', () => toast(''));
let wallet = null, allowlistOk = false, current = null, loadGen = 0, busy = false;
const countdownFired = new Set();

function server() { return new S.rpc.Server(RPC_URL); }
const addrSc = a => new S.Address(a).toScVal();
const u64Sc = v => S.nativeToScVal(BigInt(v), { type: 'u64' });
const i128Sc = v => S.nativeToScVal(BigInt(v), { type: 'i128' });
const bytesSc = bytes => S.xdr.ScVal.scvBytes(bytes);
const READ_SOURCE = 'GAY7XDF66EBNJZRZ3QTGPMQ5NPJ6JN54NIF5S2L6Q75DNL6BBDYSFWVP'; // akun publik smoke vault 0, hanya sumber simulasi baca

async function sha256Bytes(text) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
}
/* C7: hash tersimpan = sha256(salt 16 byte acak || safeword). Salt publik
   on-chain; hanya anti-rainbow-table, bukan penyelamat safeword lemah. */
function randomSalt() {
  const salt = new Uint8Array(16);
  do { crypto.getRandomValues(salt); } while (salt.every(b => b === 0));
  return salt;
}
async function sha256Salted(salt, text) {
  const word = new TextEncoder().encode(text);
  const buf = new Uint8Array(salt.length + word.length);
  buf.set(salt); buf.set(word, salt.length);
  return new Uint8Array(await crypto.subtle.digest('SHA-256', buf));
}
function bytesToHex(v) {
  if (!v) return null;
  const arr = v instanceof Uint8Array ? v : Uint8Array.from(v.data || v);
  return [...arr].map(b => b.toString(16).padStart(2, '0')).join('');
}
async function simulate(fn, args, source, timeoutSec) {
  const srv = server(), contract = new S.Contract(CONTRACT_ID);
  const acct = await srv.getAccount(source || wallet || READ_SOURCE)
    .catch(() => new S.Account(source || wallet || READ_SOURCE, '0'));
  const tx = new S.TransactionBuilder(acct, { fee: '100', networkPassphrase: S.Networks.TESTNET })
    .addOperation(contract.call(fn, ...args)).setTimeout(timeoutSec || 60).build();
  const sim = await srv.simulateTransaction(tx);
  if (S.rpc.Api.isSimulationError(sim)) throw new Error(sim.error);
  return { sim, tx, retval: sim.result ? S.scValToNative(sim.result.retval) : null };
}
const readCall = async (fn, args) => (await simulate(fn, args)).retval;

async function verifyAllowlist() {
  const el = $('allowlist-status');
  try {
    const [xlm, usdc] = await readCall('get_token_allowlist', []);
    allowlistOk = xlm === XLM_SAC && usdc === USDC_SAC;
    el.className = 'status-line ' + (allowlistOk ? 'ok' : 'bad');
    el.innerHTML = allowlistOk
      ? ICON_CHECK + `<span>Terhubung ke catatan publik uji coba dan kontrak terverifikasi. Uang yang diterima: XLM dan USDC testnet. Brankas terdaftar: ${await readCall('vault_count', [])}.</span>`
      : ICON_ALERT + `<span>Kontrak tidak cocok dengan catatan testnet yang diharapkan — membuat dan mengisi brankas ditolak demi keamanan.</span>`;
  } catch (e) {
    allowlistOk = false; el.className = 'status-line bad';
    el.innerHTML = ICON_ALERT + '<span>Gagal membaca catatan publik uji coba: ' + escHtml(translateError(e)) + ' Periksa koneksi internet, lalu muat ulang halaman.</span>';
  }
  return allowlistOk;
}
async function requireAllowlist() {
  if (!await verifyAllowlist()) throw new Error('Kontrak belum terverifikasi — tombol ditolak demi keamanan.');
}

/* trustline USDC via Horizon — jalur USDC (terbukti di vault via CLI, delay DEMO) */
async function preflightUsdc(role, a) {
  const r = await fetch(`${HORIZON_URL}/accounts/${a}`);
  if (r.status === 404) throw new Error(`${role} (${shortAddr(a)}) belum ada di testnet atau belum punya trustline USDC. Diblokir sebelum tanda tangan.`);
  if (!r.ok) throw new Error('Horizon HTTP ' + r.status);
  const acct = await r.json();
  const bal = acct.balances.find(b => b.asset_code === 'USDC' && b.asset_issuer === USDC_ISSUER);
  if (!bal || bal.is_authorized === false || !(parseFloat(bal.limit) > 0))
    throw new Error(`${role} belum punya trustline USDC testnet yang terotorisasi. Buat trustline USDC (penerbit ${shortAddr(USDC_ISSUER)}) di dompet, lalu ulangi. Diblokir sebelum tanda tangan.`);
}

/* wallet Freighter */
async function connectWallet() {
  const info = $('wallet-info');
  if (!window.freighterApi) { info.textContent = 'Modul Freighter gagal dimuat. Brankas contoh tetap bisa dilihat; pasang ekstensi Freighter untuk memakai dompet.'; return; }
  try {
    const conn = await window.freighterApi.isConnected();
    if (!(conn && (conn.isConnected ?? conn))) {
      info.innerHTML = 'Ekstensi Freighter tidak terdeteksi. Pasang dari <a href="https://www.freighter.app" target="_blank" rel="noopener">freighter.app</a>, buat akun, pilih jaringan Testnet. Brankas contoh tanpa dompet tetap bisa dilihat.';
      return;
    }
    const access = await window.freighterApi.requestAccess();
    if (access && access.error) throw new Error(access.error.message || access.error);
    wallet = (access && access.address) || (await window.freighterApi.getAddress()).address;
    const net = await window.freighterApi.getNetworkDetails().catch(() => window.freighterApi.getNetwork());
    const pass = net && (net.networkPassphrase || net.network);
    if (!pass || (!/Test SDF Network/i.test(pass) && !/^TESTNET$/i.test(pass))) {
      info.textContent = `Jaringan dompet belum terverifikasi testnet (${pass || 'tidak diketahui'}). Ganti Freighter ke Testnet — tombol dompet ditolak sampai jaringan benar. Alamat Anda: ${shortAddr(wallet)}`;
      wallet = null; return;
    }
    info.textContent = `Dompet terhubung di jaringan uji coba (testnet): ${shortAddr(wallet)}`;
    if (current) renderDetail();
  } catch (e) { info.textContent = 'Gagal menghubungkan dompet: ' + translateError(e); }
}

/* write path: simulate -> assemble (auth entries incl. sub-invoke SAC) -> Freighter sign -> submit -> poll */
async function invoke(fn, args) {
  if (!wallet) throw new Error('Hubungkan dompet Freighter (testnet) dulu.');
  if (!window.freighterApi) throw new Error('Modul Freighter tidak tersedia.');
  const srv = server();
  const { sim, tx } = await simulate(fn, args, wallet, 300); // timebounds 300 dtk: waktu meninjau di Freighter
  const prepared = S.rpc.assembleTransaction(tx, sim).build();
  const signed = await window.freighterApi.signTransaction(prepared.toXDR(), {
    networkPassphrase: S.Networks.TESTNET, address: wallet,
  });
  if (signed && signed.error) throw new Error(signed.error.message || signed.error);
  const signedXdr = (signed && (signed.signedTxXdr || signed.signedTransaction)) || signed;
  const send = await srv.sendTransaction(S.TransactionBuilder.fromXDR(signedXdr, S.Networks.TESTNET));
  if (send.status === 'ERROR') throw new Error('Pengiriman ditolak jaringan: ' + JSON.stringify(send.errorResult || send));
  toast('Terkirim. Menunggu konfirmasi catatan publik…');
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 2000));
    const got = await srv.getTransaction(send.hash);
    if (got.status === 'SUCCESS') {
      let retval = null;
      try { retval = S.scValToNative(got.returnValue); } catch (_) {}
      return { hash: send.hash, retval };
    }
    if (got.status === 'FAILED') throw new Error('Transaksi gagal tercatat: ' + send.hash + ' (keadaan dibaca ulang dari catatan publik)');
  }
  throw new Error('Transaksi belum terkonfirmasi dalam 60 detik: ' + send.hash + ' — periksa di explorer, jangan kirim ulang membabi buta.');
}

function normVault(v) {
  return { ...v, emergency_cap: BigInt(v.emergency_cap), balance: BigInt(v.balance),
    safeword_hash: bytesToHex(v.safeword_hash),
    safeword_salt: bytesToHex(v.safeword_salt),
    demo_mode: !!v.demo_mode,
    accepted_guardians: v.accepted_guardians || [],
    active_request: (v.active_request === null || v.active_request === undefined)
      ? null : Number(v.active_request),
    executed_releases: (v.executed_releases || []).map(r =>
      ({ executed_at: Number(r.executed_at), amount: BigInt(r.amount) })),
    cooldowns: (v.cooldowns || []).map(e =>
      ({ guardian: e.guardian, last_request_at: Number(e.last_request_at) })),
    rotation: (v.rotation || []).map(r => ({ ...r,
      approvals: r.approvals || [], created_at: Number(r.created_at),
      execute_after: Number(r.execute_after), expires_at: Number(r.expires_at) })) };
}
function normReq(r) {
  return { ...r, status: Array.isArray(r.status) ? r.status[0] : r.status,
    amount: BigInt(r.amount), vetoed_by: r.vetoed_by || null,
    expires_at: Number(r.expires_at || 0) };
}
const tokenSymbol = t => t === XLM_SAC ? 'XLM' : t === USDC_SAC ? 'USDC' : 'TOKEN?';
const fmtTime = ts => Number(ts) ? new Date(Number(ts) * 1000).toLocaleString('id-ID') : '—';
const escHtml = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shortAddr = a => { const t = String(a || ''); return t.length > 10 ? t.slice(0, 4) + '…' + t.slice(-4) : t; };
const shortAcct = a => escHtml(shortAddr(a));
const ICON_CHECK = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
const ICON_ALERT = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>';
const ICON_COPY = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
const ICON_EXT = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/></svg>';
const ICON_PERSON = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1.4-3.6 4.1-5.4 7.5-5.4s6.1 1.8 7.5 5.4"/></svg>';
const ICON_CLOCK = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
const ICON_REFRESH = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/></svg>';
/* alamat kecil terpotong + tombol salin + link explorer terpisah */
const addrLine = (a, label) => `<span class="addr-line"><code title="${escHtml(a)}">${shortAcct(a)}</code>` +
  `<button type="button" class="copy-btn" data-copy="${escHtml(a)}" aria-label="Salin alamat lengkap ${escHtml(label || '')}">${ICON_COPY} Salin</button>` +
  `<a href="${EXPLORER}/account/${escHtml(a)}" target="_blank" rel="noopener">Explorer ${ICON_EXT}</a></span>`;

async function loadVault(id) {
  if (!Number.isSafeInteger(Number(id)) || Number(id) < 0) throw new Error('Nomor brankas tidak valid.');
  id = Number(id);
  const gen = ++loadGen;
  /* jangan clear countdownFired di sini: loadVault yang dipicu countdown akan
     menghapus tanda fired-nya sendiri -> reload loop tanpa henti pada request
     Pending yang delay-nya sudah lewat (temuan E2E kill-gate 16 Des 2026). */
  $('detail-section').hidden = false;
  $('detail-title').textContent = id === 0 ? 'Brankas contoh nomor 0' : `Brankas nomor ${id}`;
  $('detail-body').textContent = 'Membaca keadaan brankas dari catatan publik uji coba…';
  const vault = normVault(await readCall('get_vault', [u64Sc(id)]));
  if (!Array.isArray(vault.guardians) || vault.guardians.length !== 3)
    throw new Error('Penjaga di catatan publik bukan tepat 3 — data tidak dipercaya.');
  if (!(Number(vault.request_count) >= 0 && Number(vault.request_count) <= 1000))
    throw new Error('Jumlah permintaan di catatan publik di luar kewajaran — data tidak dipercaya.');
  const requests = [];
  for (let i = 0; i < Number(vault.request_count); i++)
    requests.push(normReq(await readCall('get_request', [u64Sc(id), u64Sc(i)])));
  if (gen !== loadGen) return; // muatan lebih baru sudah menang
  current = { id, vault, requests, ttl: null, ttlError: null, events: null, eventsNote: null };
  renderDetail();
  loadTtlAndEvents(gen).catch(e => {
    if (gen === loadGen && current) { current.ttlError = translateError(e); current.events = current.events || []; renderDetail(); }
  });
}

async function loadTtlAndEvents(gen) {
  const { id } = current, srv = server();
  // TTL: instance + entri vault + semua request
  const cAddr = S.Address.fromString(CONTRACT_ID).toScAddress();
  const key = (parts) => new S.xdr.LedgerKey.contractData(new S.xdr.LedgerKeyContractData({
    contract: cAddr, durability: S.xdr.ContractDataDurability.persistent(),
    key: S.xdr.ScVal.scvVec(parts) }));
  const keys = [new S.xdr.LedgerKey.contractData(new S.xdr.LedgerKeyContractData({
      contract: cAddr, durability: S.xdr.ContractDataDurability.persistent(),
      key: S.xdr.ScVal.scvLedgerKeyContractInstance() })),
    key([S.xdr.ScVal.scvSymbol('Vault'), u64Sc(id)])];
  current.requests.forEach((_, i) => keys.push(key([S.xdr.ScVal.scvSymbol('Request'), u64Sc(id), u64Sc(i)])));
  const entries = await srv.getLedgerEntries(...keys);
  const live = entries.entries.map(e => e.liveUntilLedgerSeq).filter(Boolean);
  if (gen !== loadGen) return;
  current.ttl = live.length === keys.length
    ? { latest: entries.latestLedger, minLiveUntil: Math.min(...live),
        remaining: Math.min(...live) - entries.latestLedger }
    : { missing: keys.length - live.length }; // entri hilang/terarsip: jangan klaim sehat
  // Events pelengkap: topics ("vault", <nama>, vault_id[, request_id]);
  // pindai SELURUH retensi per 10.000 ledger + paginasi cursor.
  const health = await srv.getHealth();
  const found = []; let pages = 0, note = null;
  outer:
  for (let end = health.latestLedger; end > health.oldestLedger; end -= 10000) {
    const start = Math.max(health.oldestLedger, end - 9999);
    let cursor = null;
    while (true) {
      if (++pages > 60) { note = 'pindaian event dibatasi 60 halaman RPC — timeline mungkin tidak lengkap'; break outer; }
      const req = { filters: [{ type: 'contract', contractIds: [CONTRACT_ID] }], limit: 100 };
      if (cursor) req.cursor = cursor; else { req.startLedger = start; req.endLedger = end + 1; }
      let r;
      try { r = await srv.getEvents(req); }
      catch (e) { note = 'sebagian range event di luar retensi RPC — timeline mungkin tidak lengkap'; break outer; }
      for (const ev of r.events) {
        const topics = ev.topic.map(t => { try { return S.scValToNative(t); } catch (_) { return '?'; } });
        if (topics[0] === 'vault' && Number(topics[2]) === id)
          found.push({ name: topics[1], reqId: topics[3], tx: ev.txHash, ledger: ev.ledger });
      }
      if (r.events.length < 100 || !r.cursor) break;
      cursor = r.cursor;
    }
  }
  if (gen !== loadGen) return;
  current.events = found.sort((a, b) => a.ledger - b.ledger);
  current.eventsNote = note;
  renderDetail();
}

function roleOf(vault) {
  if (!wallet) return 'pengunjung tanpa dompet — Anda hanya melihat';
  const gi = vault.guardians.indexOf(wallet);
  if (gi >= 0) return `Penjaga ${gi + 1} dari 3`;
  if (wallet === vault.owner) return 'pemilik brankas (bukan penjaga — pemilik tidak otomatis bisa meminta atau menyetujui)';
  return 'pihak lain (hanya bisa mencairkan sesudah waktu tunggu dan 2 persetujuan, menandai kedaluwarsa, dan memperpanjang data)';
}
const guardianName = (vault, a) => {
  const i = vault.guardians.indexOf(a);
  return i >= 0 ? `Penjaga ${i + 1}` : 'bukan penjaga';
};
function countdownText(req, now) {
  const left = Number(req.execute_after) - now;
  if (left <= 0) return 'Waktu tunggu selesai';
  const d = Math.floor(left / 86400), h = Math.floor(left % 86400 / 3600),
        m = Math.floor(left % 3600 / 60), s = left % 60;
  return 'Uang cair paling cepat dalam ' + (d ? `${d} hari ` : '') + (h || d ? `${h} jam ` : '') +
    (m || h || d ? `${m} menit ` : '') + `${s} detik`;
}
function statusSentence(vault, requests, acc, rot, now) {
  const activeReq = vault.active_request !== null ? requests[vault.active_request] : null;
  if (activeReq && activeReq.status === 'Pending') {
    const need = APPROVALS_REQUIRED - activeReq.approvals.length;
    const expired = activeReq.expires_at > 0 && now > activeReq.expires_at;
    if (expired) return {
      head: 'Permintaan ini kedaluwarsa. Uang aman di brankas.',
      sub: 'Waktu untuk mencairkannya sudah lewat. Penjaga masih bisa membatalkannya, atau siapa pun menandainya kedaluwarsa supaya permintaan baru bisa dibuat.' };
    if (need > 0) return {
      head: `Uang belum bergerak. Menunggu persetujuan ${need} penjaga lagi.`,
      sub: 'Telepon peminta lewat nomor lama yang sudah dikenal sebelum setuju. Suara dan video bisa dipalsukan. Ragu berarti batalkan — uang tetap aman.' };
    if (now < Number(activeReq.execute_after)) return {
      head: 'Sudah disetujui 2 penjaga. Uang masih menunggu.',
      sub: `Uang cair paling cepat ${fmtTime(activeReq.execute_after)}, dan hanya bila tidak ada penjaga yang membatalkan sebelum itu.` };
    return {
      head: 'Waktu tunggu selesai. Uang siap dicairkan.',
      sub: 'Dua penjaga sudah setuju dan tidak ada yang membatalkan. Siapa pun bisa menekan tombol cairkan; uang hanya bisa pergi ke penerima yang tercatat di permintaan ini.' };
  }
  if (!acc.complete) {
    const waiting = vault.guardians.map((g, i) => acc.perGuardian[i] ? null : `Penjaga ${i + 1}`)
      .filter(Boolean).join(', ');
    return {
      head: `Uang belum boleh masuk. Menunggu ${3 - acc.count} penjaga lagi menerima peran.`,
      sub: `Yang belum menerima peran: ${waiting}. Setiap penjaga menekan tombol terima peran dari HP dan dompetnya sendiri. Keluarga boleh mendampingi, tidak boleh meminta kata sandi atau seed phrase.` };
  }
  if (rot.blocking) return {
    head: 'Ada usulan ganti penjaga yang sedang berjalan.',
    sub: `Permintaan pencairan ditahan sampai usulan itu dijalankan, dibatalkan pemilik, atau kedaluwarsa ${fmtTime(rot.proposal.expires_at)} (paling lama 7 hari). Isi brankas tetap aman.` };
  const last = requests[requests.length - 1];
  if (last && last.status === 'Vetoed') return {
    head: 'Permintaan terakhir dibatalkan. Uang aman di brankas.',
    sub: 'Tidak ada permintaan pencairan yang menunggu. Penjaga bisa membuat permintaan baru bila memang perlu.' };
  if (last && last.status === 'Executed') return {
    head: 'Pencairan terakhir sudah cair. Tidak ada permintaan baru.',
    sub: 'Uang yang tersisa aman di brankas dan hanya bergerak lewat permintaan baru: 2 dari 3 penjaga setuju, waktu tunggu selesai, tidak ada yang membatalkan.' };
  return {
    head: 'Uang aman di brankas. Tidak ada permintaan pencairan.',
    sub: 'Uang hanya bergerak bila 2 dari 3 penjaga setuju, waktu tunggu selesai, tidak ada yang membatalkan, dan jumlahnya di bawah batas darurat.' };
}
function approvalCircles(vault, req) {
  return `<div class="approval-circles" role="img" aria-label="Persetujuan ${req.approvals.length} dari 3 penjaga; perlu 2">` +
    vault.guardians.map((g, i) => {
      const done = req.approvals.includes(g);
      return `<div class="approval${done ? ' done' : ''}">
        <div class="circle">${done
          ? '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>'
          : ICON_PERSON}</div>
        <div class="approval-name">Penjaga ${i + 1}${wallet === g ? ' (Anda)' : ''}</div>
        <div class="approval-state">${done ? 'Sudah setuju' : 'Belum setuju'}</div>
      </div>`;
    }).join('') + '</div>';
}
function requestButtons(vault, r, i, now) {
  return requestActions(vault, r, wallet, now).map(a => {
    const cls = a.fn === 'veto' ? 'danger btn-big'
      : a.fn === 'approve' ? 'btn-big' : 'secondary btn-big';
    const btn = `<button type="button" class="${cls}" data-act="${escHtml(a.fn)}" data-req="${i}" ${a.enabled ? '' : 'disabled'}>${escHtml(a.label)}</button>`;
    const reason = a.reason
      ? `<p class="disabled-reason">${ICON_ALERT}<span>${escHtml(a.reason)}</span></p>` : '';
    return a.fn === 'execute' || a.fn === 'expire_request'
      ? `<div>${btn}${reason}</div>` : btn;
  });
}
function renderDetail() {
  if (!current) return;
  const { id, vault, requests, ttl, ttlError, events, eventsNote } = current;
  const sym = tokenSymbol(vault.token), now = Math.floor(Date.now() / 1000);
  const isGuardian = !!wallet && vault.guardians.includes(wallet);
  const acc = acceptStatus(vault), rot = rotationStatus(vault, now);
  const spent24 = periodSpent(vault, now), remaining24 = remainingPeriodCap(vault, now);
  const activeReq = vault.active_request !== null ? requests[vault.active_request] : null;
  const activeBlocking = !!activeReq && activeReq.status === 'Pending' && now <= activeReq.expires_at;
  const myCooldown = wallet ? cooldownLeft(vault, wallet, now) : 0;
  const st = statusSentence(vault, requests, acc, rot, now);
  let h = '';
  if (vault.demo_mode) h += `<div class="demo-note"><strong>Brankas contoh (mode demo).</strong>
    Waktu tunggunya hanya 60 detik dan berlabel demo di kontrak — ini demonstrasi, bukan pengaturan
    keluarga sungguhan. Brankas keluarga wajib menunggu minimal 1 jam, ditegakkan kontrak.</div>`;
  if (vault.token === USDC_SAC) h += `<div class="demo-note"><strong>Uang jenis USDC uji coba.</strong>
    Diterima kontrak, tetapi belum dibuktikan ujung ke ujung di brankas ini; pihak terkait wajib
    punya trustline (diperiksa sebelum isi dan cairkan).</div>`;
  h += `<p class="status-headline">${escHtml(st.head)}</p>
    <p class="status-sub">${escHtml(st.sub)}</p>
    <p class="role-line">Anda masuk sebagai: <strong>${escHtml(roleOf(vault))}</strong>.</p>`;

  /* panel permintaan menunggu: nominal raksasa, hitung mundur, lingkaran, veto besar */
  if (activeReq && activeReq.status === 'Pending') {
    const i = vault.active_request;
    const delayDone = now >= Number(activeReq.execute_after);
    const btns = requestButtons(vault, activeReq, i, now);
    const vetoBtn = btns.find(b => b.includes('data-act="veto"')) || '';
    const approveBtn = btns.find(b => b.includes('data-act="approve"')) || '';
    const restBtns = btns.filter(b => b !== vetoBtn && b !== approveBtn);
    h += `<div class="pending" aria-label="Permintaan pencairan yang menunggu">
      <p class="pending-kicker">${ICON_CLOCK} Permintaan pencairan nomor ${i} sedang menunggu</p>
      <p class="pending-amount num">${fmtAmountTrim(activeReq.amount, sym)}</p>
      <p class="pending-who">Diminta oleh <strong>${escHtml(guardianName(vault, activeReq.requester))}</strong>
        ${wallet === activeReq.requester ? '(Anda)' : ''} pada ${fmtTime(activeReq.created_at)},
        untuk penerima di bawah ini. Penerima terkunci di permintaan ini dan tidak bisa diganti.</p>
      ${addrLine(activeReq.recipient, 'penerima')}
      ${approvalCircles(vault, activeReq)}
      <p class="countdown${delayDone ? ' countdown-done' : ''}" data-countdown="${i}">${escHtml(countdownText(activeReq, now))}</p>
      <p class="hint">Cair paling cepat pukul ${fmtTime(activeReq.execute_after)}.
        Permintaan kedaluwarsa ${fmtTime(activeReq.expires_at)}; pembatalan tetap bisa sesudah itu.
        Persetujuan cepat tidak memotong waktu tunggu.</p>
      <div class="pending-actions">
        ${vetoBtn}
        ${approveBtn}
        ${restBtns.join('')}
      </div>
      ${isGuardian ? '<p class="hint">Sebelum setuju, telepon peminta lewat nomor lama yang sudah dikenal. Membatalkan permintaan yang ternyata sah tidak berbahaya — keluarga tinggal membuat permintaan baru.</p>'
        : wallet ? '<p class="hint">Dompet Anda bukan penjaga brankas ini, jadi tombol setuju dan batalkan tidak muncul. Mencairkan sesudah waktu tunggu dan 2 persetujuan boleh siapa pun.</p>'
        : '<p class="hint">Hubungkan dompet Freighter sebagai penjaga untuk melihat tombol setuju dan batalkan. Melihat keadaan ini tidak perlu dompet.</p>'}
    </div>`;
  }

  /* isi brankas + batas, angka besar */
  h += `<div class="facts">
    <div class="fact"><div class="fact-label">Isi brankas sekarang</div>
      <div class="balance-value num">${fmtAmountTrim(vault.balance, sym)}</div>
      <div class="fact-note">Hanya bisa keluar lewat permintaan yang disetujui 2 dari 3 penjaga.</div></div>
    <div class="fact"><div class="fact-label">Batas darurat</div>
      <div class="fact-value num">${fmtAmountTrim(vault.emergency_cap, sym)}</div>
      <div class="fact-note">Sekali cair dan total per 24 jam. Sudah cair 24 jam terakhir:
        ${fmtAmountTrim(spent24, sym)}; sisa kuota hari ini <strong>${fmtAmountTrim(remaining24, sym)}</strong>.</div></div>
    <div class="fact"><div class="fact-label">Waktu tunggu setiap pencairan</div>
      <div class="fact-value">${vault.demo_mode ? '60 detik <span class="badge warn">mode contoh</span>' : escHtml(delayLabel(vault.delay_secs))}</div>
      <div class="fact-note">${vault.demo_mode ? 'Hanya untuk contoh berlabel demo. Brankas keluarga minimal 1 jam.'
        : 'Tidak bisa dipotong oleh persetujuan cepat. Minimum 1 jam ditegakkan kontrak.'}</div></div>
  </div>`;

  /* tiga penjaga: nama peran besar, alamat kecil */
  h += `<h3>Tiga penjaga keluarga</h3>
    <p class="hint">Uang bergerak bila 2 dari 3 penjaga ini setuju. ${acc.complete
      ? 'Ketiganya sudah menerima peran dari dompet masing-masing.'
      : `Baru ${acc.count} dari 3 yang menerima peran; isi dan permintaan terkunci sampai lengkap.`}</p>
    <div class="people">
    ${vault.guardians.map((g, i) => `<div class="person${acc.perGuardian[i] ? '' : ' waiting'}">
      <div class="avatar">${ICON_PERSON}</div>
      <div>
        <div class="person-name">Penjaga ${i + 1}${wallet === g ? ' — Anda' : ''}</div>
        <div class="person-state ${acc.perGuardian[i] ? 'done' : 'todo'}">${acc.perGuardian[i]
          ? 'Sudah menerima peran' : 'Belum menerima peran'}</div>
        ${addrLine(g, `Penjaga ${i + 1}`)}
      </div>
    </div>`).join('')}
    </div>
    <div class="owner-line"><strong>Pemilik brankas</strong>
      <span class="hint">membuat brankas; tidak bisa mencairkan sendirian</span>
      ${addrLine(vault.owner, 'pemilik brankas')}</div>`;

  /* terima peran */
  if (!acc.complete) {
    h += `<h3>Langkah penjaga: terima peran (${acc.count} dari 3 selesai)</h3>
      <p>Sebelum uang boleh masuk, <strong>setiap penjaga menekan tombol terima peran dari HP dan
      dompetnya sendiri</strong>. Ini bukti penjaga benar-benar memegang kuncinya. Keluarga boleh
      mendampingi dan membacakan langkahnya, tetapi <strong>tidak boleh meminta kata sandi atau
      seed phrase, dan tidak menekan tombol menggantikan penjaga</strong>.</p>
      <ol class="steps">
      ${vault.guardians.map((g, i) => `<li>Penjaga ${i + 1}: ${acc.perGuardian[i] ? 'selesai.' : 'menunggu — buka link brankas ini, hubungkan dompet Freighter testnet, lalu tekan tombol di bawah.'}</li>`).join('')}
      </ol>`;
    if (isGuardian && !acc.accepted.includes(wallet))
      h += `<div class="actions"><button type="button" class="btn-big grow" data-act="accept_guardian">Saya menerima peran penjaga brankas ini</button></div>
        <p class="hint">Sesudah menekan, Freighter meminta tanda tangan. Periksa jaringannya <strong>Testnet</strong>, lalu setujui. Tidak ada uang yang bergerak pada langkah ini.</p>`;
    else if (isGuardian) h += `<p class="hint">Anda sudah menerima peran. Sekarang menunggu penjaga lain menyelesaikan langkah yang sama.</p>`;
    else h += `<p class="disabled-reason">${ICON_ALERT}<span>${wallet
      ? 'Dompet Anda bukan penjaga brankas ini, jadi tombol terima peran tidak muncul.'
      : 'Hubungkan dompet Freighter sebagai penjaga yang belum menerima peran untuk melihat tombolnya.'}</span></p>`;
  }

  h += DISCLOSURE_HTML;

  /* isi brankas */
  h += `<h3>Isi brankas</h3>
    <div class="row"><label>Jumlah (${escHtml(sym)})
      <input id="fund-amount" inputmode="decimal" placeholder="misalnya 10"></label>
    <button type="button" data-act="fund" ${wallet && acc.complete ? '' : 'disabled'}>Isi dari dompet saya</button></div>
    ${!acc.complete ? `<p class="disabled-reason">${ICON_ALERT}<span>Tombol isi mati karena penjaga baru ${acc.count} dari 3 yang menerima peran. Jangan kirim uang manual ke alamat kontrak.</span></p>`
      : !wallet ? `<p class="disabled-reason">${ICON_ALERT}<span>Tombol isi mati karena dompet belum terhubung. Hubungkan dompet Freighter dulu.</span></p>`
      : '<p class="hint">Siapa pun boleh mengisi. Uang tercatat sebagai isi brankas dan hanya bisa keluar lewat permintaan 2 dari 3 penjaga, waktu tunggu, tanpa pembatalan, di bawah batas darurat. Tidak ada tombol tarik untuk pemilik atau admin.</p>'}`;

  /* minta pencairan */
  h += `<h3>Minta pencairan (khusus penjaga)</h3>`;
  if (!wallet) h += `<p class="disabled-reason">${ICON_ALERT}<span>Hubungkan dompet Freighter sebagai salah satu penjaga untuk meminta pencairan. Melihat brankas contoh tetap bisa tanpa dompet.</span></p>`;
  else if (!isGuardian) h += `<p class="disabled-reason">${ICON_ALERT}<span>Dompet Anda bukan penjaga brankas ini. Hanya penjaga yang bisa meminta, menyetujui, atau membatalkan. Mencairkan sesudah waktu tunggu dan 2 persetujuan boleh siapa pun.</span></p>`;
  else if (!acc.complete) h += `<p class="disabled-reason">${ICON_ALERT}<span>Permintaan terkunci sampai ketiga penjaga menerima peran (sekarang ${acc.count} dari 3).</span></p>`;
  else if (rot.blocking) h += `<p class="disabled-reason">${ICON_ALERT}<span>Permintaan ditolak selama usulan ganti penjaga masih hidup (sampai ${fmtTime(rot.proposal.expires_at)}; sesudah itu usulan kedaluwarsa tidak lagi menahan).</span></p>`;
  else if (activeBlocking) h += `<p class="disabled-reason">${ICON_ALERT}<span>Sudah ada permintaan nomor ${vault.active_request} yang menunggu di atas (paling banyak 1 permintaan aktif). Tunggu cair, dibatalkan, atau kedaluwarsa.</span></p>`;
  else h += `<div>
    ${rot.expired ? '<p class="hint">Ada usulan ganti penjaga kedaluwarsa tersimpan — tidak menahan pencairan; permintaan ini akan membersihkannya otomatis di kontrak.</p>' : ''}
    <label>Alamat penerima (diawali G)
      <span class="label-hint">Penerima terkunci permanen di permintaan ini. Periksa huruf demi huruf.</span>
      <input id="req-recipient" spellcheck="false" autocomplete="off" placeholder="G…"></label>
    <label>Jumlah (${escHtml(sym)})
      <span class="label-hint">Paling besar batas darurat ${fmtAmountTrim(vault.emergency_cap, sym)} dan sisa kuota 24 jam ${fmtAmountTrim(remaining24, sym)}.</span>
      <input id="req-amount" inputmode="decimal" placeholder="misalnya 1"></label>
    <label>Kata sandi keluarga
      <span class="label-hint">Kata sandi benar hanya membuka permintaan. Uang tetap menunggu, butuh penjaga kedua, dan bisa dibatalkan penjaga mana pun.</span>
      <input id="req-safeword" type="password" autocomplete="off"></label>
    <p class="warn-plain"><strong>Kata sandi yang diketik ikut terkirim dalam transaksi dan terlihat
    publik selamanya.</strong> Jangan pakai kata sandi yang sama dengan kata sandi lain.
    Suara dan video peminta bisa dipalsukan — penjaga lain wajib verifikasi lewat nomor lama sebelum setuju.</p>
    ${myCooldown ? `<p class="disabled-reason">${ICON_ALERT}<span>Anda baru saja meminta; jeda Anda masih ${myCooldown} detik. Penjaga lain bisa meminta lebih dulu.</span></p>` : ''}
    <div class="actions"><button type="button" class="btn-big grow" data-act="request_release" ${myCooldown ? 'disabled' : ''}>Kirim permintaan pencairan</button></div></div>`;

  /* ganti penjaga */
  h += `<h3>Ganti penjaga yang hilang atau bermasalah</h3>`;
  if (rot.proposal) {
    const pr = rot.proposal;
    h += `<p>${rot.expired
      ? 'Usulan ganti penjaga ini <strong>kedaluwarsa — tidak menahan pencairan</strong> dan akan dibersihkan otomatis saat permintaan berikutnya, atau bisa dibersihkan siapa pun dengan tombol di bawah. Jalur tercepat: langsung buat permintaan pencairan; kontrak membersihkan usulan basi ini dalam transaksi yang sama.'
      : 'Usulan ganti penjaga sedang berjalan. Permintaan pencairan ditolak selama usulan ini hidup, paling lama sampai kedaluwarsanya (7 hari sejak diusulkan).'}</p>
    <div class="people" style="grid-template-columns:repeat(auto-fit,minmax(230px,1fr))">
      <div class="person"><div class="avatar">${ICON_PERSON}</div><div>
        <div class="person-name">${escHtml(guardianName(vault, pr.old_guardian))} diganti</div>
        ${addrLine(pr.old_guardian, 'penjaga yang diganti')}</div></div>
      <div class="person"><div class="avatar">${ICON_PERSON}</div><div>
        <div class="person-name">Penjaga baru</div>
        <div class="person-state todo">Wajib menerima peran sesudah penggantian</div>
        ${addrLine(pr.new_guardian, 'penjaga baru')}</div></div>
    </div>
    <p>Persetujuan: <strong>${pr.approvals.length} dari 2</strong> penjaga selain yang diganti.
      Bisa dijalankan ${fmtTime(pr.execute_after)} (sesudah waktu tunggu brankas dan 2 persetujuan).
      Usulan kedaluwarsa ${fmtTime(pr.expires_at)}.</p>
    <div class="actions">
      ${isGuardian && wallet !== pr.old_guardian && !pr.approvals.includes(wallet) && !rot.expired
        ? '<button type="button" data-act="approve_rotation">Setujui ganti penjaga ini</button>' : ''}
      ${wallet === vault.owner ? '<button type="button" class="secondary" data-act="cancel_rotation">Batalkan usulan (pemilik)</button>' : ''}
      ${rot.expired ? `<button type="button" data-act="expire_rotation" ${wallet ? '' : 'disabled'}>Bersihkan usulan kedaluwarsa (siapa pun boleh)</button>`
        : `<button type="button" data-act="execute_rotation" ${wallet && rot.ready ? '' : 'disabled'}>Jalankan ganti penjaga (siapa pun boleh)</button>`}
    </div>
    ${rot.expired && !wallet ? `<p class="disabled-reason">${ICON_ALERT}<span>Tombol bersihkan mati karena dompet belum terhubung; hubungkan dompet apa pun untuk membayar biaya kecil jaringan.</span></p>` : ''}
    ${!rot.expired && !(wallet && rot.ready) ? `<p class="disabled-reason">${ICON_ALERT}<span>Tombol jalankan mati karena ${!wallet ? 'dompet belum terhubung' : pr.approvals.length < APPROVALS_REQUIRED ? `baru ${pr.approvals.length} dari 2 persetujuan penjaga lain` : `waktu tunggu belum selesai, bisa dijalankan ${fmtTime(pr.execute_after)}`}.</span></p>` : ''}
    <p class="hint">Penjaga yang diganti tidak bisa menyetujui atau menahan penggantian dirinya. Pemilik hanya bisa membatalkan, tidak bisa mengganti sendirian. Penjaga baru wajib menerima peran lagi sebelum isi dan permintaan lanjut.</p>`;
  } else if (wallet && (wallet === vault.owner || isGuardian)) {
    h += `<p>Satu penjaga hilang atau terus membatalkan? Pemilik atau penjaga bisa mengusulkan pengganti.
      Penggantian hanya berlaku sesudah <strong>kedua penjaga lain menyetujui</strong> dan waktu tunggu
      brankas lewat; pemilik bisa membatalkan selama menunggu. Selama usulan masih hidup, permintaan
      pencairan ditolak (paling lama 7 hari; usulan kedaluwarsa tidak lagi menahan).</p>
    <label>Penjaga yang diganti
      <select id="rot-old">${vault.guardians.map((g, i) => `<option value="${escHtml(g)}">Penjaga ${i + 1} — ${shortAcct(g)}</option>`).join('')}</select></label>
    <label>Alamat penjaga baru (diawali G, orang dan perangkat berbeda)
      <input id="rot-new" spellcheck="false" autocomplete="off" placeholder="G…"></label>
    <div class="actions"><button type="button" data-act="propose_rotation" ${activeBlocking ? 'disabled' : ''}>Usulkan ganti penjaga</button></div>
    ${activeBlocking ? `<p class="disabled-reason">${ICON_ALERT}<span>Tombol usulkan mati karena ada permintaan pencairan yang menunggu. Ganti penjaga tidak bisa diusulkan sampai permintaan itu selesai, dibatalkan, atau kedaluwarsa.</span></p>` : ''}`;
  } else {
    h += `<p class="hint">Tidak ada usulan ganti penjaga. Bila satu penjaga hilang atau bermasalah,
      pemilik atau penjaga dapat mengusulkan pengganti dari sini sesudah menghubungkan dompet;
      kedua penjaga lain wajib menyetujui dan waktu tunggu brankas tetap berlaku.</p>`;
  }

  /* riwayat permintaan: kartu, bukan tabel */
  const history = requests.map((r, i) => ({ r, i }))
    .filter(({ r }) => r.status !== 'Pending');
  h += `<h3>Riwayat permintaan pencairan</h3>`;
  if (!requests.length) h += `<p class="hint">Belum ada permintaan pencairan. Bila penjaga membuat permintaan, ia muncul besar di atas halaman ini.</p>`;
  else if (!history.length) h += `<p class="hint">Permintaan yang menunggu ada di panel besar di atas. Belum ada riwayat selesai.</p>`;
  else {
    const statusId = { Executed: 'Sudah cair', Vetoed: 'Dibatalkan penjaga', Expired: 'Kedaluwarsa' };
    h += `<div class="req-list">` + history.slice().reverse().map(({ r, i }) => {
      const badge = r.status === 'Executed' ? 'ok' : 'bad';
      return `<div class="req-card">
        <div class="req-top"><span class="req-amount num">${fmtAmountTrim(r.amount, sym)}</span>
          <span class="badge ${badge}">${escHtml(statusId[r.status] || r.status)}</span>
          <span class="hint">permintaan nomor ${i}</span></div>
        <p class="req-meta">Diminta ${escHtml(guardianName(vault, r.requester))} pada ${fmtTime(r.created_at)}.
          Disetujui ${r.approvals.length} dari 3 penjaga${r.approvals.length ? ' (' + r.approvals.map(a => escHtml(guardianName(vault, a))).join(', ') + ')' : ''}.
          ${r.vetoed_by ? `Dibatalkan oleh ${escHtml(guardianName(vault, r.vetoed_by))} — uang tetap aman di brankas.` : ''}
          Penerima tercatat:</p>
        ${addrLine(r.recipient, 'penerima')}
      </div>`;
    }).join('') + '</div>';
  }

  /* lapisan kedua: detail teknis untuk verifikasi */
  const ttlLine = ttlError
    ? `<dt>Umur data brankas</dt><dd>Gagal dibaca (${escHtml(ttlError)}) — jangan anggap data aman dari arsip; muat ulang.</dd>`
    : ttl && ttl.missing
    ? `<dt>Umur data brankas</dt><dd>${escHtml(ttl.missing)} entri data tidak ditemukan di RPC (mungkin terarsip) — umur data tidak bisa diklaim sehat.</dd>`
    : ttl
    ? `<dt>Umur data brankas (TTL)</dt><dd>Sisa sekitar ${ttl.remaining.toLocaleString('id-ID')} ledger
        (sekitar ${(ttl.remaining * 5 / 86400).toFixed(1)} hari) sampai ledger ${ttl.minLiveUntil.toLocaleString('id-ID')}.
        Brankas yang diam lebih dari sekitar 60 hari butuh perpanjangan berkala; yang membayar biaya
        adalah yang menekan tombol (siapa pun boleh, tidak mengubah uang atau keadaan).
        ${ttl.remaining < TTL_THRESHOLD_LEDGERS
          ? '<strong>Di bawah ambang 518.400 ledger — perpanjang sekarang.</strong>'
          : 'Kontrak hanya memperpanjang bila sisa di bawah 518.400 ledger (sekitar 30 hari), jadi tombol aktif saat itu.'}
        <div class="actions"><button type="button" class="secondary" data-act="extend_vault_ttl" ${wallet && ttl.remaining < TTL_THRESHOLD_LEDGERS ? '' : 'disabled'}>Perpanjang umur data (siapa pun boleh)</button></div>
        ${wallet && ttl.remaining < TTL_THRESHOLD_LEDGERS ? '' : `<p class="disabled-reason">${ICON_ALERT}<span>Tombol perpanjang mati karena ${!wallet ? 'dompet belum terhubung untuk membayar biaya' : 'umur data masih di atas ambang perpanjangan'}.</span></p>`}
      </dd>`
    : `<dt>Umur data brankas</dt><dd>Memuat…</dd>`;
  h += `<details class="tech">
    <summary>Detail teknis untuk verifikasi</summary>
    <p class="hint">Lapisan kedua untuk yang ingin memeriksa sendiri. Bukti utama adalah keadaan
    brankas di atas, dibaca langsung dari catatan publik testnet.</p>
    <dl class="kv">
      <dt>Nomor brankas</dt><dd>${id} · dibuat ${fmtTime(vault.created_at)}</dd>
      <dt>Jenis uang</dt><dd>${escHtml(sym)} · alamat token (SAC) <code>${escHtml(vault.token)}</code></dd>
      <dt>Alamat pemilik lengkap</dt><dd><code>${escHtml(vault.owner)}</code></dd>
      ${vault.guardians.map((g, i) => `<dt>Alamat Penjaga ${i + 1} lengkap</dt><dd><code>${escHtml(g)}</code></dd>`).join('')}
      <dt>Hash kata sandi keluarga</dt><dd><code>${escHtml(vault.safeword_hash)}</code><br>
        <span class="hint">sha256(salt || kata sandi); salt publik <code>${escHtml(vault.safeword_salt || '—')}</code>.
        Salt hanya melawan tabel tebakan siap pakai. Kata sandi bukan bukti identitas.</span></dd>
      <dt>Kontrak</dt><dd><a href="${EXPLORER}/contract/${CONTRACT_ID}" target="_blank" rel="noopener"><code>${CONTRACT_ID}</code></a>
        <span class="hint">(nomor verifikasi, bukan tujuan transfer manual)</span></dd>
      ${ttlLine}
    </dl>
    <h3>Riwayat kejadian (bukti transaksi)</h3>
    ${events === null ? '<p class="hint">Memuat kejadian dari catatan publik…</p>'
      : !events.length ? '<p class="hint">Kejadian tidak ditemukan dalam masa simpan RPC (sekitar 7 hari) — keadaan brankas di atas tetap utuh.</p>'
      : `<ul class="timeline">${events.map(e => `<li><strong>${escHtml(e.name)}</strong>${e.reqId !== undefined && e.reqId !== null ? ' permintaan nomor ' + escHtml(e.reqId) : ''} · ledger ${escHtml(e.ledger)} · <a href="${EXPLORER}/tx/${escHtml(e.tx)}" target="_blank" rel="noopener">bukti transaksi ${escHtml(String(e.tx).slice(0, 12))}…</a></li>`).join('')}</ul>`}
    ${eventsNote ? `<p class="hint">${escHtml(eventsNote)}; bukti utama tetap keadaan brankas di atas.</p>` : ''}
  </details>
  <div class="actions"><button type="button" class="secondary" data-act="reload">${ICON_REFRESH} Baca ulang dari catatan publik</button></div>`;
  $('detail-body').innerHTML = h;
  $('detail-body').querySelectorAll('[data-act]').forEach(b =>
    b.addEventListener('click', () => doAction(b.dataset.act, b.dataset.req).catch(async e => {
      toast(translateError(e));
      if (current && b.dataset.act !== 'reload') loadVault(current.id).catch(() => {});
    })));
  $('detail-body').querySelectorAll('[data-copy]').forEach(b =>
    b.addEventListener('click', async () => {
      const text = b.dataset.copy;
      try { await navigator.clipboard.writeText(text); toast('Alamat lengkap tersalin.'); }
      catch (_) {
        const ta = document.createElement('textarea');
        ta.value = text; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); toast('Alamat lengkap tersalin.'); }
        catch (e2) { toast('Gagal menyalin otomatis. Alamat lengkap ada di Detail teknis untuk verifikasi.'); }
        ta.remove();
      }
    }));
}
/* countdown 1 detik; saat delay sebuah request Pending baru lewat, render ulang
   sekali agar tombol execute aktif dari state segar */
setInterval(() => {
  if (!current) return;
  const now = Math.floor(Date.now() / 1000);
  document.querySelectorAll('[data-countdown]').forEach(el => {
    const i = Number(el.dataset.countdown), r = current.requests[i];
    if (!r || r.status !== 'Pending') return;
    el.textContent = countdownText(r, now);
    const firedKey = current.id + ':' + i + ':' + r.execute_after;
    if (now >= Number(r.execute_after) && !countdownFired.has(firedKey)) {
      countdownFired.add(firedKey);
      loadVault(current.id).catch(e => toast(translateError(e)));
    }
  });
}, 1000);

async function doAction(fn, reqIdx) {
  if (busy) throw new Error('Tombol sebelumnya masih berjalan — tunggu konfirmasi dulu.');
  busy = true;
  document.querySelectorAll('#detail-body [data-act]').forEach(b => { b.disabled = true; });
  try { return await doActionInner(fn, reqIdx); }
  finally { busy = false; if (current) renderDetail(); }
}
async function doActionInner(fn, reqIdx) {
  const { id, vault, requests } = current;
  const sym = tokenSymbol(vault.token);
  if (fn === 'reload') { await loadVault(id); toast('Keadaan brankas dibaca ulang dari catatan publik.'); return; }
  toast('Menyiapkan… periksa layar Freighter sebelum tanda tangan.');
  let args;
  if (fn === 'accept_guardian') {
    if (!vault.guardians.includes(wallet)) throw new Error('Dompet ini bukan penjaga brankas tersebut.');
    if ((vault.accepted_guardians || []).includes(wallet)) throw new Error('Anda sudah menerima peran penjaga.');
    if (!confirm('Terima peran penjaga brankas ini?\n\nAnda menyatakan memegang kunci dompet ini sendiri. Tidak ada uang yang bergerak. Isi dan permintaan baru terbuka sesudah ketiga penjaga menerima peran.')) return;
    args = [u64Sc(id), addrSc(wallet)];
  } else if (['propose_rotation', 'approve_rotation', 'cancel_rotation', 'execute_rotation', 'expire_rotation'].includes(fn)) {
    /* Cross-check rotasi segar dari rantai sebelum mengirim apa pun. */
    const fresh = normVault(await readCall('get_vault', [u64Sc(id)]));
    const shownRot = (vault.rotation || [])[0] || null;
    const freshRot = (fresh.rotation || [])[0] || null;
    const rotKey = r => r ? [r.old_guardian, r.new_guardian, r.approvals.join(','),
      r.execute_after, r.expires_at].join('|') : '';
    if (fn !== 'propose_rotation' && rotKey(shownRot) !== rotKey(freshRot)) {
      await loadVault(id);
      throw new Error('Keadaan ganti penjaga di catatan publik BERBEDA dari yang ditampilkan (layar basi) — tombol dibatalkan, tampilan dimuat ulang. Periksa lagi sebelum bertindak.');
    }
    if (fn === 'propose_rotation') {
      const oldG = $('rot-old').value, newG = $('rot-new').value.trim();
      if (!fresh.guardians.includes(oldG)) throw new Error('Penjaga yang diganti tidak ada di brankas ini.');
      validateRecipient(newG); // akun polos G… saja (C6), bukan kontrak/token
      if (fresh.guardians.includes(newG)) throw new Error('Penjaga baru sudah menjadi penjaga brankas ini.');
      let missing = false;
      try { missing = (await fetch(`${HORIZON_URL}/accounts/${newG}`)).status === 404; } catch (_) {}
      if (!confirm(`Usulkan mengganti ${guardianName(fresh, oldG)} (${shortAddr(oldG)})\ndengan penjaga baru ${shortAddr(newG)}?\n\nAlamat lengkap penjaga baru:\n${newG}\n\nPenggantian hanya berlaku sesudah kedua penjaga lain menyetujui dan waktu tunggu ${delayLabel(fresh.delay_secs)} lewat. Pemilik bisa membatalkan selama menunggu. Selama usulan masih hidup, permintaan pencairan ditolak (paling lama 7 hari).${missing ? '\n\nPerhatian: akun penjaga baru belum ditemukan di testnet — periksa alamat huruf demi huruf.' : ''}`)) return;
      args = [u64Sc(id), addrSc(wallet), addrSc(oldG), addrSc(newG)];
    } else if (fn === 'approve_rotation') {
      if (!confirm(`Setujui ganti penjaga?\n\n${guardianName(fresh, freshRot.old_guardian)} (${shortAddr(freshRot.old_guardian)}) diganti penjaga baru ${shortAddr(freshRot.new_guardian)}.\n\nPersetujuan menjadi ${freshRot.approvals.length + 1} dari 2 penjaga selain yang diganti. Penggantian berlaku sesudah ${fmtTime(freshRot.execute_after)}; pemilik masih bisa membatalkan sebelum itu.`)) return;
      args = [u64Sc(id), addrSc(wallet)];
    } else if (fn === 'cancel_rotation') {
      if (!confirm('Batalkan usulan ganti penjaga ini?\n\nPenjaga tidak berubah, dan permintaan pencairan terbuka lagi.')) return;
      args = [u64Sc(id), addrSc(wallet)];
    } else if (fn === 'expire_rotation') {
      if (!freshRot) throw new Error('Tidak ada usulan ganti penjaga tersimpan — kontrak menolak (kode #24).');
      if (Math.floor(Date.now() / 1000) <= Number(freshRot.expires_at))
        throw new Error('Usulan ganti penjaga belum kedaluwarsa — kontrak menolak (kode #28); usulan hidup hanya bisa dibatalkan pemilik.');
      if (!confirm('Bersihkan usulan ganti penjaga yang sudah kedaluwarsa?\n\nSiapa pun boleh. Uang tidak bergerak, penjaga tidak berubah. Catatan: membersihkan lebih dulu membuka jendela bagi usulan baru sebelum permintaan penjaga masuk — jalur tercepat sesudah kedaluwarsa adalah langsung meminta pencairan (usulan basi dibersihkan otomatis).')) return;
      args = [u64Sc(id)];
    } else {
      if (!confirm(`Jalankan ganti penjaga sekarang?\n\n${guardianName(fresh, freshRot.old_guardian)} (${shortAddr(freshRot.old_guardian)}) diganti penjaga baru ${shortAddr(freshRot.new_guardian)}.\n\nPenjaga baru wajib menerima peran lagi sebelum isi dan permintaan lanjut.`)) return;
      args = [u64Sc(id)];
    }
  } else if (fn === 'fund') {
    if (!acceptStatus(vault).complete)
      throw new Error(`Isi terkunci sampai ketiga penjaga menerima peran (sekarang ${acceptStatus(vault).count} dari 3).`);
    await requireAllowlist();
    const amount = parseAmount7($('fund-amount').value);
    if (vault.token === USDC_SAC) await preflightUsdc('Dompet Anda', wallet);
    if (!confirm(`Isi brankas nomor ${id} sebesar ${fmtAmountTrim(amount, sym)} dari dompet Anda?\n\nUang hanya bisa keluar lewat permintaan yang disetujui 2 dari 3 penjaga, sesudah waktu tunggu, tanpa pembatalan, di bawah batas darurat. Tidak ada tombol tarik kembali.`)) return;
    args = [u64Sc(id), addrSc(wallet), i128Sc(amount)];
  } else if (fn === 'request_release') {
    if (vault.token !== XLM_SAC && vault.token !== USDC_SAC)
      throw new Error('Jenis uang brankas tidak dikenal (bukan XLM/USDC yang diterima) — permintaan ditolak.');
    const recipient = $('req-recipient').value.trim();
    validateRecipient(recipient);
    const amount = parseAmount7($('req-amount').value);
    if (!acceptStatus(vault).complete)
      throw new Error(`Permintaan terkunci sampai ketiga penjaga menerima peran (sekarang ${acceptStatus(vault).count} dari 3).`);
    const nowSec = Math.floor(Date.now() / 1000);
    if (rotationStatus(vault, nowSec).blocking)
      throw new Error('Ada usulan ganti penjaga yang masih hidup — permintaan ditolak kontrak (kode #23) sampai usulan dijalankan, dibatalkan pemilik, atau kedaluwarsa (paling lama 7 hari).');
    if (amount > vault.emergency_cap)
      throw new Error(`Jumlah melebihi batas darurat ${fmtAmountTrim(vault.emergency_cap, sym)} — ditolak di halaman ini; kontrak juga menegakkan batas yang sama.`);
    if (amount > remainingPeriodCap(vault, nowSec))
      throw new Error(`Jumlah melebihi sisa batas total 24 jam ${fmtAmountTrim(remainingPeriodCap(vault, nowSec), sym)} (sudah cair ${fmtAmountTrim(periodSpent(vault, nowSec), sym)} dalam 24 jam terakhir) — kontrak menolak (kode #16).`);
    const cd = cooldownLeft(vault, wallet, nowSec);
    if (cd > 0) throw new Error(`Jeda Anda masih ${cd} detik — penjaga lain bisa meminta lebih dulu.`);
    if (amount > vault.balance)
      throw new Error(`Jumlah melebihi isi brankas ${fmtAmountTrim(vault.balance, sym)}.`);
    const safeword = $('req-safeword').value;
    if (!safeword) throw new Error('Kata sandi keluarga wajib diisi.');
    /* QC: recipient checksum-valid tapi salah ketik tidak bisa dibatalkan
       sesudah execute; akun belum ada di testnet = peringatan lunak. */
    let recipientMissing = false;
    try {
      const r = await fetch(`${HORIZON_URL}/accounts/${recipient}`);
      recipientMissing = r.status === 404;
    } catch (_) { /* lunak: abaikan */ }
    if (!confirm(`Minta pencairan ${fmtAmountTrim(amount, sym)} ke penerima ${shortAddr(recipient)}?\n\nAlamat lengkap penerima:\n${recipient}\n\nKata sandi benar hanya membuka permintaan: uang tetap menunggu ${delayLabel(vault.delay_secs)}, butuh persetujuan penjaga kedua, dan penjaga mana pun bisa membatalkan. Kata sandi yang diketik terlihat publik di transaksi.${rotationStatus(vault, nowSec).expired ? '\n\nUsulan ganti penjaga kedaluwarsa yang tersimpan akan dibersihkan otomatis oleh permintaan ini (tidak menahan pencairan).' : ''}${recipientMissing ? '\n\nPerhatian: akun penerima belum ditemukan di testnet — periksa alamatnya huruf demi huruf; bila salah ketik, uang bisa cair ke alamat yang tidak dikuasai siapa pun.' : ''}`)) return;
    args = [u64Sc(id), addrSc(wallet), addrSc(recipient), i128Sc(amount),
      bytesSc(new TextEncoder().encode(safeword))];
  } else if (fn === 'extend_vault_ttl') {
    if (!confirm('Perpanjang umur data brankas?\n\nBiaya dibayar dompet Anda. Siapa pun boleh melakukan ini; uang dan keadaan brankas tidak berubah.')) return;
    args = [u64Sc(id)];
  } else if (['approve', 'veto', 'execute', 'expire_request'].includes(fn)) {
    const i = Number(reqIdx), shown = requests[i];
    if (!shown) throw new Error('Permintaan tidak ditemukan di layar — muat ulang.');
    /* Cross-check QC: baca ulang request dari rantai dan cocokkan SEMUA field
       dengan yang ditampilkan sebelum tombol benar-benar mengirim apa pun. */
    const fresh = normReq(await readCall('get_request', [u64Sc(id), u64Sc(i)]));
    if (!requestMatchesChain(shown, fresh)) {
      await loadVault(id);
      throw new Error('Keadaan permintaan di catatan publik BERBEDA dari yang ditampilkan (layar basi) — tombol dibatalkan, tampilan dimuat ulang. Periksa lagi sebelum bertindak.');
    }
    if (fn === 'approve' && !confirm(
      `Setujui pencairan ${fmtAmountTrim(fresh.amount, sym)} ke penerima ${shortAddr(fresh.recipient)}?\n\nAlamat lengkap penerima:\n${fresh.recipient}\n\nDiminta oleh ${guardianName(vault, fresh.requester)} (${shortAddr(fresh.requester)}). Persetujuan menjadi ${fresh.approvals.length + 1} dari 3 penjaga (perlu 2). Uang tetap menunggu sampai ${fmtTime(fresh.execute_after)} dan penjaga lain masih bisa membatalkan.\n\nSuara dan video bisa dipalsukan — sudah telepon peminta lewat nomor lama yang dikenal?`)) return;
    if (fn === 'veto' && !confirm(
      `Batalkan pencairan ${fmtAmountTrim(fresh.amount, sym)} ke penerima ${shortAddr(fresh.recipient)}?\n\nPermintaan nomor ${i} ini batal selamanya dan uang tetap aman di brankas. Ini hanya membatalkan permintaan ini, bukan membekukan brankas — permintaan sah baru selalu bisa dibuat keluarga.`)) return;
    if (fn === 'execute') {
      if (vault.token === USDC_SAC) await preflightUsdc('Penerima', fresh.recipient);
      if (!confirm(`Cairkan ${fmtAmountTrim(fresh.amount, sym)} sekarang ke penerima ${shortAddr(fresh.recipient)}?\n\nAlamat lengkap penerima:\n${fresh.recipient}\n\nWaktu tunggu sudah selesai dan ${fresh.approvals.length} dari 3 penjaga setuju. Sesudah cair, uang tidak bisa ditarik kembali.`)) return;
      args = [u64Sc(id), u64Sc(i)];
    } else if (fn === 'expire_request') {
      if (!confirm(`Tandai permintaan nomor ${i} kedaluwarsa?\n\nUang tidak bergerak dan tetap aman di brankas; tempat permintaan aktif terbuka lagi untuk permintaan baru.`)) return;
      args = [u64Sc(id), u64Sc(i)];
    } else args = [u64Sc(id), u64Sc(i), addrSc(wallet)];
  } else throw new Error('Tombol tidak dikenal: ' + fn);
  const { hash, retval } = await invoke(fn, args);
  const doneLabel = { accept_guardian: 'Peran penjaga diterima', fund: 'Brankas terisi',
    request_release: 'Permintaan pencairan terkirim — uang masih menunggu persetujuan penjaga kedua dan waktu tunggu',
    approve: 'Persetujuan tercatat — uang tetap menunggu waktu tunggu dan bisa dibatalkan penjaga lain',
    veto: 'Permintaan dibatalkan. Uang aman di brankas',
    execute: 'Uang sudah cair ke penerima tercatat',
    expire_request: 'Permintaan ditandai kedaluwarsa. Uang aman di brankas',
    propose_rotation: 'Usulan ganti penjaga terkirim — menunggu persetujuan 2 penjaga lain dan waktu tunggu',
    approve_rotation: 'Persetujuan ganti penjaga tercatat',
    cancel_rotation: 'Usulan ganti penjaga dibatalkan',
    execute_rotation: 'Penjaga sudah diganti — penjaga baru wajib menerima peran',
    expire_rotation: 'Usulan kedaluwarsa dibersihkan',
    extend_vault_ttl: 'Umur data brankas diperpanjang' }[fn] || 'Selesai';
  toast(`${doneLabel}. Bukti transaksi: ${EXPLORER}/tx/${hash}`);
  await loadVault(id);
}

/* ---------- create form ---------- */
async function createVault(ev) {
  ev.preventDefault(); toast('');
  if (busy) throw new Error('Tombol sebelumnya masih berjalan — tunggu konfirmasi dulu.');
  busy = true;
  $('btn-create').disabled = true;
  try { return await createVaultInner(); }
  finally { busy = false; $('btn-create').disabled = false; }
}
async function createVaultInner() {
  if (!wallet) throw new Error('Hubungkan dompet Freighter (testnet) sebagai pemilik dulu.');
  await requireAllowlist(); // allowlist vs konstanta beku SEBELUM create
  const guardians = [$('f-g1').value.trim(), $('f-g2').value.trim(), $('f-g3').value.trim()];
  validateGuardians(guardians);
  const symbol = $('f-token').value, token = symbol === 'XLM' ? XLM_SAC : USDC_SAC;
  const cap = parseAmount7($('f-cap').value);
  const delaySecs = Number($('f-delay').value);
  const demoMode = delaySecs === DEMO_DELAY_SECS;
  const delayKind = validateDelayMode(delaySecs, demoMode);
  const safeword = $('f-safeword').value;
  if (safeword.length < 8) throw new Error('Kata sandi keluarga minimal 8 karakter — pakai frasa panjang yang tidak bisa ditebak dari media sosial.');
  if (safeword !== $('f-safeword2').value) throw new Error('Kata sandi keluarga dan ulangannya tidak sama.');
  if (delayKind === 'demo' && !confirm('Waktu tunggu 60 detik adalah mode contoh (demo) berlabel di kontrak dan tidak bisa diubah — brankas keluarga sungguhan wajib minimal 1 jam. Lanjut membuat brankas contoh?')) return;
  if (guardians.includes(wallet) && !confirm('Dompet pemilik Anda juga salah satu penjaga. Itu boleh dan dinyatakan apa adanya: pemilik ditambah 1 penjaga lain cukup untuk mencairkan, dan pemilik-penjaga memegang pembatalan permintaan dan pembatalan usulan ganti penjaga sekaligus. Dua penjaga lain tetap wajib orang dan perangkat berbeda. Lanjut?')) return;
  /* QC: guardian checksum-valid tapi salah ketik = orang lain/tidak ada yang
     memegang kuncinya; accept 3/3 + rotasi adalah jaring pengamannya.
     Cek keberadaan akun di Horizon secara lunak: 404 pasti = peringatan di
     ringkasan; kegagalan jaringan tidak memblokir. */
  const missing = [];
  for (const [i, g] of guardians.entries()) {
    try {
      const r = await fetch(`${HORIZON_URL}/accounts/${g}`);
      if (r.status === 404) missing.push(i + 1);
    } catch (_) { /* lunak: abaikan */ }
  }
  /* QC: ringkasan final wajib — guardian/cap/delay/token imutabel sesudah ini. */
  if (!confirm(`Buat brankas dengan pengaturan ini?\n\nPemilik: ${shortAddr(wallet)}\nPenjaga 1: ${guardians[0]}\nPenjaga 2: ${guardians[1]}\nPenjaga 3: ${guardians[2]}\nJenis uang: ${symbol}\nBatas darurat: ${fmtAmountTrim(cap, symbol)} sekali cair DAN total per 24 jam\nWaktu tunggu: ${delayLabel(delaySecs)}${delayKind === 'demo' ? ' (mode contoh berlabel di kontrak)' : ''}\n\nBatas darurat, waktu tunggu, dan mode contoh TIDAK bisa diubah sesudah brankas dibuat. Penjaga bisa diganti hanya lewat persetujuan 2 penjaga lain dan waktu tunggu. Isi dan permintaan terkunci sampai ketiga penjaga menerima peran. Periksa tiap alamat penjaga huruf demi huruf.${missing.length ? `\n\nPerhatian: Penjaga ${missing.join(', ')} belum ditemukan di testnet (akun belum didanai atau alamat salah ketik) — ia tetap wajib menerima peran dari dompetnya sebelum isi terbuka.` : ''}`)) return;
  /* Hash tersalt di browser; HANYA hash + salt publik yang dikirim saat setup. */
  const salt = randomSalt();
  const safewordHash = await sha256Salted(salt, safeword);
  const { hash, retval } = await invoke('create_vault',
    [addrSc(wallet), S.xdr.ScVal.scvVec(guardians.map(addrSc)), addrSc(token),
     bytesSc(safewordHash), bytesSc(salt), i128Sc(cap), u64Sc(delaySecs),
     S.nativeToScVal(demoMode, { type: 'bool' })]);
  /* QC: jangan tinggalkan safeword plaintext di DOM sesudah setup berhasil. */
  $('f-safeword').value = ''; $('f-safeword2').value = '';
  const id = retval !== null && retval !== undefined ? Number(retval)
    : Number(await readCall('vault_count', [])) - 1;
  const link = `${location.origin}${location.pathname}?vault=${id}`;
  $('create-result').innerHTML = `<p><strong>Brankas nomor ${escHtml(id)} sudah dibuat</strong>
    (batas darurat ${fmtAmountTrim(cap, symbol)}, waktu tunggu ${escHtml(delayLabel(delaySecs))}${delayKind === 'demo' ? ' — mode contoh' : ''}).
    <a href="${EXPLORER}/tx/${escHtml(hash)}" target="_blank" rel="noopener">Bukti transaksi ${escHtml(hash.slice(0, 12))}…</a></p>
    <p>Bagikan link ini ke ketiga penjaga. Langkah berikut berurutan: <strong>(1)</strong> tiap penjaga
    membuka link, menghubungkan dompet Freighter testnet, dan menekan “Saya menerima peran penjaga” dari
    perangkatnya sendiri (keluarga boleh mendampingi, tidak boleh meminta seed phrase atau kata sandi);
    <strong>(2)</strong> sesudah ketiga penjaga menerima peran, isi brankas dari keadaan brankas di atas;
    <strong>(3)</strong> uji satu permintaan latihan lalu batalkan, sebelum uang besar masuk.</p>
    <input readonly id="created-link" value="${escHtml(link)}">
    <div class="actions"><button type="button" id="btn-copy-link">Salin link brankas</button>
    <button type="button" class="secondary" id="btn-open-created">Buka brankas nomor ${escHtml(id)}</button></div>`;
  $('created-link').onclick = e => e.target.select();
  $('btn-copy-link').onclick = () => navigator.clipboard.writeText(link)
    .then(() => toast('Link brankas tersalin.')).catch(() => toast('Gagal menyalin otomatis — salin manual dari kolom link.'));
  $('btn-open-created').onclick = () => loadVault(id).catch(e => toast(translateError(e)));
  await loadVault(id);
}

/* ---------- init ---------- */
$('contract-id').textContent = CONTRACT_ID;
$('contract-explorer').href = `${EXPLORER}/contract/${CONTRACT_ID}`;
$('disclosure-create').innerHTML = DISCLOSURE_HTML;
$('btn-connect').addEventListener('click', connectWallet);
$('btn-demo').addEventListener('click', () => loadVault(0).catch(e => toast(translateError(e))));
$('btn-open').addEventListener('click', () => {
  if ($('open-id').value.trim() === '') return toast('Isi nomor brankas dulu, misalnya 0 untuk brankas contoh.');
  const id = Number($('open-id').value);
  if (!Number.isInteger(id) || id < 0) return toast('Nomor brankas tidak valid. Isi angka 0 atau lebih.');
  loadVault(id).catch(e => toast(translateError(e)));
});
$('create-form').addEventListener('submit', ev => createVault(ev).catch(e => toast(translateError(e))));
/* kabar penjaga: salin perintah watcher (tanpa token sungguhan — placeholder) */
const btnCopyNotify = $('btn-copy-notify');
if (btnCopyNotify) btnCopyNotify.addEventListener('click', () =>
  navigator.clipboard.writeText($('notify-cmd').textContent.trim())
    .then(() => toast('Perintah tersalin. Ganti nomor brankas dan token dengan milik keluarga; jangan bagikan token ke siapa pun.'))
    .catch(() => toast('Gagal menyalin otomatis — salin manual dari kotak perintah di atas.')));
verifyAllowlist();
const params = new URLSearchParams(location.search);
loadVault(params.get('vault') !== null ? Number(params.get('vault')) : 0)
  .catch(e => toast('Brankas gagal dimuat: ' + translateError(e) + ' Periksa koneksi internet, lalu muat ulang halaman.'));
}
