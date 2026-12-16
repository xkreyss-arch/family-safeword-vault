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
  1: 'Vault tidak ditemukan.',
  2: 'Request tidak ditemukan di vault ini.',
  3: 'Tidak berwenang: wallet ini bukan guardian vault tersebut.',
  4: 'Guardian tidak valid: harus tepat 3 alamat berbeda.',
  5: 'Nominal/cap tidak valid (harus > 0).',
  6: 'Melebihi cap darurat vault — request ditolak kontrak, dana tidak bergerak.',
  7: 'Saldo tercatat vault tidak cukup untuk jumlah itu.',
  8: 'Safeword salah — request ditolak. (Safeword benar pun tidak mencairkan apa pun sendirian.)',
  9: 'Status request tidak valid untuk aksi ini (mungkin sudah diveto/dieksekusi — muat ulang).',
  10: 'Delay wajib belum lewat — dana belum boleh cair, approve cepat tidak memotong delay.',
  11: 'Persetujuan belum cukup: butuh minimal 2 dari 3 guardian.',
  12: 'Guardian ini sudah menyetujui request tersebut (requester terhitung persetujuan pertama).',
  13: 'Token tidak ada di allowlist kontrak (hanya XLM/USDC testnet).',
  14: 'Overflow / nilai melebihi batas kontrak.',
  15: 'Delay tidak sah: vault keluarga wajib minimal 1 jam di kontrak; 60 detik hanya mode DEMO berlabel.',
  16: 'Melebihi cap kumulatif 24 jam: total cair 24 jam terakhir + request ini melewati cap vault — ditolak kontrak (anti-salami).',
  17: 'Guardian belum menerima peran 3/3 — fund/request ditolak sampai ketiga guardian accept dari wallet masing-masing.',
  18: 'Guardian ini sudah menerima peran.',
  19: 'Masih ada satu request Pending aktif (maks 1 per vault) — selesaikan/veto/kedaluwarsakan dulu.',
  20: 'Cooldown: guardian ini baru saja membuat request; tunggu 1 jam (60 detik di vault DEMO) atau guardian lain yang meminta.',
  21: 'Request sudah kedaluwarsa (7 hari sesudah delay lewat) — approve/execute ditolak; veto/expire masih bisa.',
  22: 'Alamat tidak sah: guardian/recipient wajib akun polos G…; alamat kontrak C… dan muxed M… ditolak kontrak.',
  23: 'Ada proposal rotasi guardian yang masih hidup — request pencairan ditolak sampai rotasi dieksekusi, dibatalkan owner, atau kedaluwarsa (maks 7 hari; sesudah kedaluwarsa tidak lagi memblokir).',
  24: 'Tidak ada proposal rotasi guardian yang tersimpan.',
  25: 'Rotasi belum siap: butuh persetujuan 2 guardian selain yang diganti + delay vault lewat.',
  26: 'Salt safeword tidak sah (wajib 16 byte acak bukan nol).',
  27: 'Proposal rotasi sudah kedaluwarsa (7 hari) — tidak bisa dieksekusi/disetujui lagi, tetapi tidak memblokir request: request berikutnya meng-auto-clear-nya, atau siapa pun bisa membersihkannya via expire_rotation.',
  28: 'Proposal rotasi belum kedaluwarsa — rotasi yang masih hidup tidak bisa di-expire; hanya owner yang bisa membatalkannya.',
};
function translateError(raw) {
  const s = String((raw && raw.message) || raw || '');
  const m = s.match(/Error\(Contract,\s*#(\d+)\)/) || s.match(/contract error[^0-9]*(\d+)/i);
  if (m && ERRORS_ID[+m[1]]) return `Kontrak menolak (#${m[1]}): ${ERRORS_ID[+m[1]]}`;
  if (/trustline|not authorized|no trust/i.test(s))
    return 'Transfer token gagal karena trustline: buat trustline USDC testnet untuk akun terkait, lalu ulangi aksi yang sama. Dana tidak hilang (transaksi batal atomik).';
  if (/insufficient|underfunded|balance/i.test(s))
    return 'Saldo token tidak cukup untuk aksi ini (atau untuk fee/rent). Isi saldo testnet lalu ulangi; state tidak berubah.';
  if (/rejected|denied|cancel/i.test(s)) return 'Tanda tangan dibatalkan di wallet. State tidak berubah.';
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
function delayLabel(secs) {
  const s = Number(secs);
  if (s === 60) return '60 detik DEMO';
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
    throw new Error('Guardian harus tepat 3 alamat.');
  guardians.forEach((g, i) => {
    if (!isValidAccount(g))
      throw new Error(`Alamat guardian ${i + 1} tidak valid (harus akun G… dengan checksum benar).`);
    if (g === CONTRACT_ID || g === XLM_SAC || g === USDC_SAC)
      throw new Error(`Guardian ${i + 1} tidak boleh alamat kontrak/token.`);
  });
  if (new Set(guardians).size !== 3)
    throw new Error('Tiga guardian harus tiga alamat berbeda — duplikat ditolak. Tiga orang, tiga perangkat.');
}
function validateRecipient(recipient) {
  if (!isValidAccount(recipient))
    throw new Error('Alamat recipient tidak valid (harus akun G… dengan checksum benar).');
  if (recipient === CONTRACT_ID || recipient === XLM_SAC || recipient === USDC_SAC)
    throw new Error('Recipient tidak boleh alamat kontrak/token — dana akan terkunci/terbakar.');
}
function validateDelay(secs) {
  const s = Number(secs);
  if (s === DEMO_DELAY_SECS) return 'demo';
  if (!SAFE_DELAYS.includes(s))
    throw new Error('Delay harus pilihan aman (1 jam – 7 hari, floor kontrak); 60 detik hanya mode DEMO berlabel.');
  return 'safe';
}
/* C4: demo_mode eksplisit — 60 detik HANYA dengan demo_mode=true; non-demo
   wajib >=3600. Kontrak menegakkan hal yang sama untuk pemanggil langsung. */
function validateDelayMode(secs, demoMode) {
  const s = Number(secs);
  if (demoMode) {
    if (s !== DEMO_DELAY_SECS)
      throw new Error('Mode DEMO wajib delay tepat 60 detik dan berlabel DEMO di kontrak.');
    return 'demo';
  }
  if (!SAFE_DELAYS.includes(s) || s < 3600)
    throw new Error('Vault keluarga (non-demo) wajib delay minimal 1 jam — floor ditegakkan kontrak, bukan hanya UI.');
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
      acts.push({ fn: 'veto', label: 'VETO — batalkan request ini', enabled: true });
    acts.push({ fn: 'expire_request', label: 'Tandai kedaluwarsa (expire, siapa pun boleh)',
      enabled: !!wallet, reason: wallet ? '' : 'Hubungkan wallet apa pun untuk membayar fee' });
    acts.push({ fn: 'execute', label: 'Execute (cairkan ke recipient tercatat)', enabled: false,
      reason: 'Request kedaluwarsa — tidak bisa dicairkan; buat request baru.' });
    return acts;
  }
  if (isGuardian && !already)
    acts.push({ fn: 'approve', label: 'Setujui (approve)', enabled: true });
  else if (isGuardian && already)
    acts.push({ fn: 'approve', label: 'Sudah Anda setujui', enabled: false, reason: 'Requester terhitung persetujuan pertama; satu guardian satu suara.' });
  if (isGuardian)
    acts.push({ fn: 'veto', label: 'VETO — batalkan request ini', enabled: true });
  acts.push({
    fn: 'execute', label: 'Execute (cairkan ke recipient tercatat)',
    enabled: !!wallet && delayDone && enough,
    reason: !wallet ? 'Hubungkan wallet apa pun untuk membayar fee'
      : !enough ? `Baru ${req.approvals.length}/2 persetujuan guardian`
      : !delayDone ? `Delay wajib belum lewat (cair paling cepat ${new Date(Number(req.execute_after) * 1000).toLocaleString('id-ID')})`
      : '',
  });
  return acts;
}
const DISCLOSURE_HTML = `<div class="disclosure"><strong>Sebelum setup/fund, pahami:</strong>
 safeword is a shared secret, not proof of identity — yang menahan uang adalah 2-of-3 guardian +
 delay wajib (floor 1 jam di kontrak; 60 detik hanya vault DEMO berlabel) + veto + cap per request
 DAN cap kumulatif 24 jam. Fund/request terkunci sampai ketiga guardian menerima peran (accept 3/3)
 dari wallet masing-masing. Satu guardian hilang/griefing bisa dirotasi (2 guardian lain setuju +
 delay + accept guardian baru), tetapi dua kunci hilang = dana terkunci permanen, tidak ada admin.
 Proposal rotasi yang masih hidup memblokir request pencairan sampai dieksekusi, dibatalkan owner,
 atau kedaluwarsa — maksimum 7 hari per proposal. Proposal kedaluwarsa tidak memblokir: request
 berikutnya meng-auto-clear-nya, atau siapa pun bisa membersihkannya (expire_rotation). Safeword
 di-hash dengan salt acak saat setup, tetapi safeword yang diketik saat request terlihat publik di
 transaksi selamanya. USDC allowlisted tetapi belum dibuktikan di vault v3 ini.</div>`;
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { CONTRACT_ID, V2_CONTRACT_ID, V1_CONTRACT_ID, XLM_SAC, USDC_SAC, ERRORS_ID, translateError,
    parseAmount7, fmtAmount, delayLabel, validateGuardians, validateRecipient, validateDelay,
    validateDelayMode, acceptStatus, periodSpent, remainingPeriodCap, rotationStatus,
    cooldownLeft, requestMatchesChain, requestActions };
}

/* ---------- browser app ---------- */
if (typeof document !== 'undefined') {
const S = window.StellarSdk;
const $ = id => document.getElementById(id);
const toast = msg => { $('toast').textContent = msg || ''; };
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
    el.textContent = allowlistOk
      ? `✓ Kontrak ${CONTRACT_ID.slice(0, 8)}… terverifikasi: allowlist persis XLM+USDC testnet (konstanta beku). Vault terdaftar: ${await readCall('vault_count', [])}.`
      : `✗ Allowlist kontrak TIDAK cocok dengan konstanta testnet — create/fund ditolak. (${xlm}, ${usdc})`;
  } catch (e) {
    allowlistOk = false; el.className = 'status-line bad';
    el.textContent = '✗ Gagal membaca kontrak dari RPC testnet: ' + translateError(e);
  }
  return allowlistOk;
}
async function requireAllowlist() {
  if (!await verifyAllowlist()) throw new Error('Allowlist/contract ID tidak terverifikasi — aksi ditolak.');
}

/* trustline USDC via Horizon — hanya jalur USDC (belum terbukti di vault) */
async function preflightUsdc(role, a) {
  const r = await fetch(`${HORIZON_URL}/accounts/${a}`);
  if (r.status === 404) throw new Error(`${role} (${a.slice(0, 8)}…) belum ada di testnet / belum trustline USDC. Aksi diblokir sebelum tanda tangan.`);
  if (!r.ok) throw new Error('Horizon HTTP ' + r.status);
  const acct = await r.json();
  const bal = acct.balances.find(b => b.asset_code === 'USDC' && b.asset_issuer === USDC_ISSUER);
  if (!bal || bal.is_authorized === false || !(parseFloat(bal.limit) > 0))
    throw new Error(`${role} belum punya trustline USDC testnet yang terotorisasi. Buat trustline USDC (issuer ${USDC_ISSUER.slice(0, 8)}…) di wallet, lalu ulangi. Aksi diblokir sebelum tanda tangan.`);
}

/* wallet Freighter */
async function connectWallet() {
  const info = $('wallet-info');
  if (!window.freighterApi) { info.textContent = 'Modul Freighter gagal dimuat — demo baca-saja tetap jalan; pasang ekstensi Freighter untuk aksi wallet.'; return; }
  try {
    const conn = await window.freighterApi.isConnected();
    if (!(conn && (conn.isConnected ?? conn))) {
      info.innerHTML = 'Ekstensi Freighter tidak terdeteksi. Pasang dari <a href="https://www.freighter.app" target="_blank" rel="noopener">freighter.app</a>, buat akun, pilih jaringan Testnet. Demo tanpa wallet tetap bisa dipakai.';
      return;
    }
    const access = await window.freighterApi.requestAccess();
    if (access && access.error) throw new Error(access.error.message || access.error);
    wallet = (access && access.address) || (await window.freighterApi.getAddress()).address;
    const net = await window.freighterApi.getNetworkDetails().catch(() => window.freighterApi.getNetwork());
    const pass = net && (net.networkPassphrase || net.network);
    if (!pass || (!/Test SDF Network/i.test(pass) && !/^TESTNET$/i.test(pass))) {
      info.textContent = `⚠️ Jaringan wallet tidak terverifikasi testnet (${pass || 'tidak diketahui'}). Ganti Freighter ke Testnet — aksi ditolak sampai jaringan benar. Alamat: ${wallet}`;
      wallet = null; return;
    }
    info.textContent = `Terhubung (testnet): ${wallet}`;
    if (current) renderDetail();
  } catch (e) { info.textContent = 'Gagal menghubungkan wallet: ' + translateError(e); }
}

/* write path: simulate -> assemble (auth entries incl. sub-invoke SAC) -> Freighter sign -> submit -> poll */
async function invoke(fn, args) {
  if (!wallet) throw new Error('Hubungkan Freighter (testnet) dulu.');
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
  if (send.status === 'ERROR') throw new Error('Submit ditolak: ' + JSON.stringify(send.errorResult || send));
  toast(`Tx terkirim ${send.hash} — menunggu konfirmasi…`);
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 2000));
    const got = await srv.getTransaction(send.hash);
    if (got.status === 'SUCCESS') {
      let retval = null;
      try { retval = S.scValToNative(got.returnValue); } catch (_) {}
      return { hash: send.hash, retval };
    }
    if (got.status === 'FAILED') throw new Error('Tx gagal di ledger: ' + send.hash + ' (state dibaca ulang dari rantai)');
  }
  throw new Error('Tx belum terkonfirmasi dalam 60 detik: ' + send.hash + ' — cek explorer, jangan kirim ulang membabi buta.');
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
const acctLink = a => `<a href="${EXPLORER}/account/${escHtml(a)}" target="_blank" rel="noopener"><code>${escHtml(a)}</code></a>`;
const shortAcct = a => escHtml(String(a).slice(0, 8)) + '…';

async function loadVault(id) {
  if (!Number.isSafeInteger(Number(id)) || Number(id) < 0) throw new Error('ID vault tidak valid.');
  id = Number(id);
  const gen = ++loadGen;
  /* jangan clear countdownFired di sini: loadVault yang dipicu countdown akan
     menghapus tanda fired-nya sendiri -> reload loop tanpa henti pada request
     Pending yang delay-nya sudah lewat (temuan E2E kill-gate 16 Des 2026). */
  $('detail-section').hidden = false;
  $('detail-title').textContent = `Vault #${id} — state publik (testnet)`;
  $('detail-body').textContent = 'Memuat state persisten dari RPC testnet…';
  const vault = normVault(await readCall('get_vault', [u64Sc(id)]));
  if (!Array.isArray(vault.guardians) || vault.guardians.length !== 3)
    throw new Error('Guardian on-chain bukan tepat 3 — data tidak dipercaya.');
  if (!(Number(vault.request_count) >= 0 && Number(vault.request_count) <= 1000))
    throw new Error('Jumlah request on-chain di luar kewajaran — data tidak dipercaya.');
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
  if (!wallet) return 'pengunjung (tanpa wallet)';
  const gi = vault.guardians.indexOf(wallet);
  if (gi >= 0) return `guardian ${gi + 1} dari 3`;
  if (wallet === vault.owner) return 'owner (bukan guardian — owner tidak otomatis bisa meminta/menyetujui)';
  return 'pihak ketiga (hanya execute/expire/TTL permissionless)';
}
function countdownText(req, now) {
  const left = Number(req.execute_after) - now;
  if (left <= 0) return 'delay lewat';
  const d = Math.floor(left / 86400), h = Math.floor(left % 86400 / 3600),
        m = Math.floor(left % 3600 / 60), s = left % 60;
  return 'cair paling cepat dalam ' + (d ? `${d} hari ` : '') + (h || d ? `${h} jam ` : '') +
    (m || h || d ? `${m} menit ` : '') + `${s} detik`;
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
  let h = '';
  if (vault.token === USDC_SAC) h += `<p class="warn">Token USDC testnet: allowlisted, belum dibuktikan end-to-end di vault ini; trustline pihak terkait wajib (di-preflight sebelum fund/execute).</p>`;
  if (vault.demo_mode) h += `<p class="warn">⏱️ Vault ini <span class="badge warn">MODE DEMO</span> (demo_mode=true tersimpan di kontrak, delay 60 detik) — demonstrasi saja, bukan pengaturan keluarga sungguhan (non-demo wajib minimal 1 jam, ditegakkan kontrak).</p>`;
  h += `<dl class="kv">
    <dt>Peran wallet Anda</dt><dd><strong>${escHtml(roleOf(vault))}</strong></dd>
    <dt>Owner</dt><dd>${acctLink(vault.owner)}</dd>
    ${vault.guardians.map((g, i) => `<dt>Guardian ${i + 1}${wallet === g ? ' (Anda)' : ''}</dt><dd>${acctLink(g)}<br><span class="badge ${acc.perGuardian[i] ? 'ok' : 'warn'}">${acc.perGuardian[i] ? '✓ sudah menerima peran' : 'belum menerima peran'}</span></dd>`).join('')}
    <dt>Accept peran guardian</dt><dd><strong>${acc.count}/3</strong>${acc.complete ? ' — lengkap, fund &amp; request terbuka' : ' — fund &amp; request TERKUNCI sampai 3/3'}</dd>
    <dt>Token</dt><dd>${escHtml(sym)} · SAC <code>${escHtml(vault.token)}</code></dd>
    <dt>Saldo tercatat vault</dt><dd><strong>${fmtAmount(vault.balance, sym)}</strong></dd>
    <dt>Cap darurat</dt><dd>${fmtAmount(vault.emergency_cap, sym)} per request <strong>dan</strong> per 24 jam (kumulatif anti-salami)<br>
      <span class="hint">Sudah cair 24 jam terakhir: ${fmtAmount(spent24, sym)} · sisa kuota 24 jam: <strong>${fmtAmount(remaining24, sym)}</strong></span></dd>
    <dt>Delay wajib</dt><dd>${vault.demo_mode ? '<span class="badge warn">60 detik DEMO</span>' : escHtml(delayLabel(vault.delay_secs))} — approve cepat tidak memotongnya${vault.demo_mode ? '' : ' (floor 1 jam ditegakkan kontrak)'}</dd>
    <dt>Dibuat</dt><dd>${fmtTime(vault.created_at)}</dd>
    <dt>Hash safeword on-chain</dt><dd><code>${escHtml(vault.safeword_hash)}</code><br><span class="hint">sha256(salt || safeword); salt publik <code>${escHtml(vault.safeword_salt || '—')}</code>. Salt hanya anti-rainbow-table. Safeword bukan bukti identitas.</span></dd>
    <dt>Explorer kontrak</dt><dd><a href="${EXPLORER}/contract/${CONTRACT_ID}" target="_blank" rel="noopener">${CONTRACT_ID}</a> (ID verifikasi, bukan tujuan transfer manual)</dd>
  </dl>`;
  h += DISCLOSURE_HTML;
  // C3 accept peran — bahasa sederhana untuk guardian yang dibantu keluarga
  h += `<h3>Langkah guardian: terima peran (${acc.count}/3)</h3>`;
  if (acc.complete) h += `<p class="hint">✓ Ketiga guardian sudah menerima peran dari wallet masing-masing. Vault boleh didanai dan diminta pencairan.</p>`;
  else {
    h += `<p>Sebelum uang boleh masuk, <strong>setiap guardian harus menekan tombol terima peran
      dari HP/dompetnya sendiri</strong>. Ini bukti guardian benar-benar memegang kuncinya.
      Keluarga boleh mendampingi dan membacakan langkahnya, tetapi <strong>tidak boleh meminta
      kata sandi/seed phrase dan tidak menekan tombol menggantikan guardian</strong>.</p>
      <ol class="steps">
      ${vault.guardians.map((g, i) => `<li>Guardian ${i + 1}: ${acc.perGuardian[i] ? '✓ selesai' : 'menunggu — buka link vault ini, hubungkan Freighter testnet, lalu tekan tombol di bawah'}</li>`).join('')}
      </ol>`;
    if (isGuardian && !acc.accepted.includes(wallet))
      h += `<div class="actions"><button data-act="accept_guardian">Saya menerima peran guardian vault ini</button></div>
        <p class="hint">Sesudah menekan, Freighter meminta tanda tangan. Periksa jaringannya <strong>Testnet</strong>, lalu setujui. Tidak ada uang yang bergerak pada langkah ini.</p>`;
    else if (isGuardian) h += `<p class="hint">Anda sudah menerima peran. Tunggu guardian lain menyelesaikan langkah yang sama.</p>`;
    else h += `<p class="hint">${wallet ? 'Wallet Anda bukan guardian vault ini.' : 'Hubungkan Freighter sebagai guardian yang belum menerima peran untuk melihat tombolnya.'}</p>`;
  }
  // C2 rotasi guardian / recovery
  h += `<h3>Rotasi guardian (ganti guardian yang hilang / bermasalah)</h3>`;
  if (rot.proposal) {
    const pr = rot.proposal;
    h += `<p class="${rot.expired ? 'warn' : ''}">${rot.expired ? 'Proposal rotasi ini <strong>kedaluwarsa — tidak memblokir rilis, akan auto-clear saat request / bisa dibersihkan siapa pun</strong> (tombol expire di bawah, permissionless). Jalur tercepat: langsung buat request pencairan; kontrak membersihkan proposal basi ini atomik dalam tx yang sama.' : 'Proposal rotasi sedang berjalan (masih hidup) — request pencairan ditolak selama rotasi ini hidup, maksimum sampai kedaluwarsanya (7 hari sejak diusulkan).'}</p>
    <dl class="kv">
      <dt>Guardian diganti</dt><dd>${acctLink(pr.old_guardian)}</dd>
      <dt>Guardian baru</dt><dd>${acctLink(pr.new_guardian)}</dd>
      <dt>Persetujuan</dt><dd>${pr.approvals.length}/2 guardian selain yang diganti${pr.approvals.length ? ' (' + pr.approvals.map(a => shortAcct(a)).join(', ') + ')' : ''}</dd>
      <dt>Bisa dieksekusi</dt><dd>${fmtTime(pr.execute_after)} (sesudah delay vault + 2 persetujuan)</dd>
      <dt>Proposal kedaluwarsa</dt><dd>${fmtTime(pr.expires_at)}</dd>
    </dl>
    <div class="actions">
      ${isGuardian && wallet !== pr.old_guardian && !pr.approvals.includes(wallet) && !rot.expired
        ? '<button data-act="approve_rotation">Setujui rotasi ini</button>' : ''}
      ${wallet === vault.owner ? '<button class="secondary" data-act="cancel_rotation">Batalkan rotasi (owner)</button>' : ''}
      ${rot.expired ? `<button data-act="expire_rotation" ${wallet ? '' : 'disabled'}>Bersihkan proposal kedaluwarsa (expire, siapa pun boleh${wallet ? '' : ' — hubungkan wallet untuk fee'})</button>`
        : `<button data-act="execute_rotation" ${wallet && rot.ready ? '' : 'disabled'}>Eksekusi rotasi (siapa pun boleh)</button>`}
    </div>
    <p class="hint">Guardian yang diganti tidak bisa menyetujui/memblokir rotasinya sendiri. Owner hanya bisa membatalkan, tidak bisa merotasi sendirian. Guardian baru wajib menerima peran lagi sebelum fund/request lanjut.</p>`;
  } else if (wallet && (wallet === vault.owner || isGuardian)) {
    h += `<p class="hint">Satu guardian hilang atau terus memveto? Owner/guardian bisa mengusulkan pengganti.
      Rotasi hanya berlaku sesudah <strong>kedua guardian lain menyetujui</strong> + delay vault lewat;
      owner bisa membatalkan selama menunggu. Selama proposal rotasi masih hidup, request pencairan ditolak (maksimum 7 hari; proposal kedaluwarsa tidak lagi memblokir).</p>
    <label>Guardian yang diganti
      <select id="rot-old">${vault.guardians.map((g, i) => `<option value="${escHtml(g)}">Guardian ${i + 1} — ${escHtml(g.slice(0, 8))}…</option>`).join('')}</select></label>
    <label>Alamat guardian baru (G…, orang + perangkat berbeda) <input id="rot-new" spellcheck="false" placeholder="G..."></label>
    <div class="actions"><button data-act="propose_rotation" ${activeBlocking ? 'disabled' : ''}>Usulkan rotasi guardian</button></div>
    ${activeBlocking ? '<p class="hint">Ada request Pending aktif — rotasi tidak bisa diusulkan sampai request itu selesai/diveto/kedaluwarsa.</p>' : ''}`;
  } else {
    h += `<p class="hint">Tidak ada rotasi pending. Bila satu guardian hilang/bermasalah, owner atau guardian dapat mengusulkan pengganti dari sini sesudah menghubungkan wallet; kedua guardian lain wajib menyetujui dan delay vault tetap berlaku.</p>`;
  }
  // TTL keeper
  if (ttlError) h += `<p class="warn">⚠️ Status TTL/event gagal dibaca (${escHtml(ttlError)}) — jangan anggap data vault aman dari arsip; muat ulang.</p>`;
  if (ttl && ttl.missing) h += `<p class="warn">⚠️ ${escHtml(ttl.missing)} entri data vault tidak ditemukan di RPC (mungkin terarsip) — TTL tidak bisa diklaim sehat.</p>`;
  else if (ttl) {
    const days = (ttl.remaining * 5 / 86400).toFixed(1);
    const canExtend = ttl.remaining < TTL_THRESHOLD_LEDGERS;
    h += `<p class="hint">TTL data vault: sisa ~${ttl.remaining.toLocaleString('id-ID')} ledger (~${days} hari) sampai ledger ${ttl.minLiveUntil.toLocaleString('id-ID')}.
      Vault keluarga yang diam &gt;~60 hari butuh keeper berkala; pembayar rent = pemanggil extend (permissionless, tidak mengubah dana/status).
      ${canExtend ? '<strong class="warn">Di bawah ambang 518.400 ledger — perpanjang sekarang.</strong>'
        : 'Kontrak hanya memperpanjang bila sisa &lt;518.400 ledger (~30 hari), jadi tombol aktif saat itu.'}
      <button class="secondary" data-act="extend_vault_ttl" ${wallet && canExtend ? '' : 'disabled'}>Perpanjang TTL (permissionless${wallet ? '' : ', butuh wallet untuk fee/rent'})</button></p>`;
  }
  // fund + request forms
  h += `<h3>Fund vault</h3>
    <div class="row"><label>Nominal (${escHtml(sym)}, maks 7 desimal) <input id="fund-amount" inputmode="decimal" placeholder="mis. 10"></label>
    <button data-act="fund" ${wallet && acc.complete ? '' : 'disabled'}>Fund dari wallet saya</button></div>
    <p class="hint">${acc.complete ? 'Siapa pun boleh fund; dana masuk tercatat sebagai saldo vault dan hanya bisa keluar lewat request 2-of-3 + delay + tanpa veto, di bawah cap per request dan cap kumulatif 24 jam. Tidak ada withdraw/admin.'
      : `Fund terkunci kontrak sampai accept guardian 3/3 (sekarang ${acc.count}/3) — jangan kirim token manual ke alamat kontrak.`}</p>`;
  h += `<h3>Minta pencairan (guardian)</h3>`;
  if (!wallet) h += `<p class="hint">Hubungkan Freighter sebagai salah satu guardian untuk meminta pencairan. Demo baca tetap jalan tanpa wallet.</p>`;
  else if (!isGuardian) h += `<p class="hint">Wallet Anda bukan guardian vault ini — hanya guardian yang bisa meminta, menyetujui, atau memveto. Execute sesudah delay + 2 persetujuan boleh siapa pun.</p>`;
  else if (!acc.complete) h += `<p class="warn">Request terkunci sampai accept guardian 3/3 (sekarang ${acc.count}/3).</p>`;
  else if (rot.blocking) h += `<p class="warn">Request ditolak selama proposal rotasi guardian masih hidup (sampai ${fmtTime(rot.proposal.expires_at)}; sesudah itu proposal kedaluwarsa tidak lagi memblokir).</p>`;
  else if (activeBlocking) h += `<p class="warn">Sudah ada request #${vault.active_request} yang Pending (maks 1 request aktif per vault) — tunggu cair/diveto/kedaluwarsa.</p>`;
  else h += `<div>
    ${rot.expired ? '<p class="hint">Ada proposal rotasi kedaluwarsa tersimpan — tidak memblokir rilis; request ini akan meng-auto-clear-nya atomik di kontrak.</p>' : ''}
    <label>Recipient (G…) — terikat permanen di request ini <input id="req-recipient" spellcheck="false" placeholder="G..."></label>
    <label>Nominal (${escHtml(sym)}, maks cap ${fmtAmount(vault.emergency_cap, sym)} dan sisa kuota 24 jam ${fmtAmount(remaining24, sym)}, maks 7 desimal) <input id="req-amount" inputmode="decimal" placeholder="mis. 1"></label>
    <label>Safeword keluarga <input id="req-safeword" type="password" autocomplete="off"></label>
    <p class="warn">⚠️ Safeword benar hanya membuka request — uang tetap menunggu delay, butuh guardian kedua,
    dan bisa diveto guardian mana pun. Safeword yang diketik ikut terkirim dalam transaksi dan terlihat publik;
    jangan pakai safeword yang sama dengan kata sandi lain. Suara/video peminta bisa dipalsukan — verifikasi
    lewat nomor lama sebelum guardian lain approve.</p>
    ${myCooldown ? `<p class="warn">Cooldown Anda masih ${myCooldown} detik (guardian lain bisa meminta lebih dulu).</p>` : ''}
    <div class="actions"><button data-act="request_release" ${myCooldown ? 'disabled' : ''}>Kirim request pencairan</button></div></div>`;
  // requests
  h += `<h3>Request pencairan (${requests.length})</h3>`;
  if (!requests.length) h += `<p class="hint">Belum ada request.</p>`;
  else {
    h += `<table><tr><th>#</th><th>Peminta → Recipient</th><th>Nominal</th><th>Status</th><th>Persetujuan</th><th>Delay / cair paling cepat</th><th>Aksi</th></tr>`;
    requests.forEach((r, i) => {
      const badge = r.status === 'Executed' ? 'ok' : (r.status === 'Vetoed' || r.status === 'Expired') ? 'bad' : 'warn';
      const btns = requestActions(vault, r, wallet, now).map(a =>
        `<button data-act="${escHtml(a.fn)}" data-req="${i}" ${a.enabled ? '' : 'disabled'} title="${escHtml(a.reason || '')}">${escHtml(a.label)}</button>${a.reason ? `<div class="hint">${escHtml(a.reason)}</div>` : ''}`).join('');
      h += `<tr><td>${i}</td>
        <td>${acctLink(r.requester)}<br>→ ${acctLink(r.recipient)}<br><span class="hint">diminta ${fmtTime(r.created_at)}</span></td>
        <td>${fmtAmount(r.amount, sym)}</td>
        <td><span class="badge ${badge}">${escHtml(r.status)}</span>${r.vetoed_by ? `<br><span class="hint">diveto ${shortAcct(r.vetoed_by)}</span>` : ''}</td>
        <td>${r.approvals.length}/3 guardian (${r.approvals.length >= APPROVALS_REQUIRED ? 'ambang 2 tercapai' : 'butuh ' + (APPROVALS_REQUIRED - r.approvals.length) + ' lagi'})<br>${r.approvals.map(a => shortAcct(a)).join(', ')}</td>
        <td>${fmtTime(r.execute_after)}${r.status === 'Pending' ? `<br><span data-countdown="${i}">${escHtml(countdownText(r, now))}</span><br><span class="hint">kedaluwarsa ${fmtTime(r.expires_at)}</span>` : ''}</td>
        <td>${btns || '<span class="hint">—</span>'}</td></tr>`;
    });
    h += `</table>`;
  }
  // timeline event pelengkap
  h += `<h3>Timeline / event (pelengkap; bukti utama = state di atas)</h3>`;
  if (events === null) h += `<p class="hint">Memuat event RPC…</p>`;
  else if (!events.length) h += `<p class="hint">Event tidak ditemukan dalam retensi RPC (~7 hari) — state persisten di atas tetap utuh.</p>`;
  else h += `<ul class="timeline">${events.map(e => `<li><strong>${escHtml(e.name)}</strong>${e.reqId !== undefined && e.reqId !== null ? ' request #' + escHtml(e.reqId) : ''} · ledger ${escHtml(e.ledger)} · <a href="${EXPLORER}/tx/${escHtml(e.tx)}" target="_blank" rel="noopener">tx ${escHtml(String(e.tx).slice(0, 12))}…</a></li>`).join('')}</ul>`;
  if (eventsNote) h += `<p class="hint">⚠️ ${escHtml(eventsNote)}; bukti utama tetap state persisten di atas.</p>`;
  h += `<div class="actions"><button class="secondary" data-act="reload">↻ Baca ulang dari rantai</button></div>`;
  $('detail-body').innerHTML = h;
  $('detail-body').querySelectorAll('[data-act]').forEach(b =>
    b.addEventListener('click', () => doAction(b.dataset.act, b.dataset.req).catch(async e => {
      toast(translateError(e));
      if (current && b.dataset.act !== 'reload') loadVault(current.id).catch(() => {});
    })));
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
  if (busy) throw new Error('Transaksi sebelumnya masih berjalan — tunggu konfirmasi.');
  busy = true;
  document.querySelectorAll('#detail-body [data-act]').forEach(b => { b.disabled = true; });
  try { return await doActionInner(fn, reqIdx); }
  finally { busy = false; if (current) renderDetail(); }
}
async function doActionInner(fn, reqIdx) {
  const { id, vault, requests } = current;
  const sym = tokenSymbol(vault.token);
  if (fn === 'reload') { await loadVault(id); toast('State dibaca ulang dari rantai.'); return; }
  toast('Menyiapkan transaksi…');
  let args;
  if (fn === 'accept_guardian') {
    if (!vault.guardians.includes(wallet)) throw new Error('Wallet ini bukan guardian vault tersebut.');
    if ((vault.accepted_guardians || []).includes(wallet)) throw new Error('Anda sudah menerima peran guardian.');
    if (!confirm('Terima peran guardian vault ini?\n\nAnda menyatakan memegang kunci wallet ini sendiri. Tidak ada uang yang bergerak. Fund/request baru terbuka sesudah ketiga guardian menerima peran.')) return;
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
      throw new Error('State rotasi di rantai BERBEDA dari yang ditampilkan (layar basi) — aksi dibatalkan, tampilan dimuat ulang.');
    }
    if (fn === 'propose_rotation') {
      const oldG = $('rot-old').value, newG = $('rot-new').value.trim();
      if (!fresh.guardians.includes(oldG)) throw new Error('Guardian yang diganti tidak ada di vault ini.');
      validateRecipient(newG); // akun polos G… saja (C6), bukan kontrak/token
      if (fresh.guardians.includes(newG)) throw new Error('Guardian baru sudah menjadi guardian vault ini.');
      let missing = false;
      try { missing = (await fetch(`${HORIZON_URL}/accounts/${newG}`)).status === 404; } catch (_) {}
      if (!confirm(`Usulkan mengganti guardian:\n${oldG}\ndengan:\n${newG}\n\nRotasi hanya berlaku sesudah kedua guardian lain menyetujui + delay ${delayLabel(fresh.delay_secs)} lewat. Owner bisa membatalkan selama menunggu. Selama proposal rotasi masih hidup, request pencairan ditolak (maksimum 7 hari).${missing ? '\n\n⚠️ Akun guardian baru belum ditemukan di testnet — periksa alamat huruf demi huruf.' : ''}`)) return;
      args = [u64Sc(id), addrSc(wallet), addrSc(oldG), addrSc(newG)];
    } else if (fn === 'approve_rotation') {
      if (!confirm(`Setujui rotasi guardian:\n${freshRot.old_guardian}\n→ ${freshRot.new_guardian}\n\nPersetujuan: ${freshRot.approvals.length} → ${freshRot.approvals.length + 1} dari 2 guardian selain yang diganti. Rotasi berlaku sesudah delay ${fmtTime(freshRot.execute_after)}; owner masih bisa membatalkan.`)) return;
      args = [u64Sc(id), addrSc(wallet)];
    } else if (fn === 'cancel_rotation') {
      if (!confirm('Batalkan proposal rotasi ini (owner)? Request pencairan akan terbuka lagi.')) return;
      args = [u64Sc(id), addrSc(wallet)];
    } else if (fn === 'expire_rotation') {
      if (!freshRot) throw new Error('Tidak ada proposal rotasi tersimpan — kontrak menolak #24.');
      if (Math.floor(Date.now() / 1000) <= Number(freshRot.expires_at))
        throw new Error('Proposal rotasi belum kedaluwarsa — kontrak menolak #28; rotasi hidup hanya bisa dibatalkan owner.');
      if (!confirm('Bersihkan proposal rotasi yang sudah kedaluwarsa?\n\nSiapa pun boleh (permissionless), dana tidak bergerak, guardian tidak berubah. Catatan: membersihkan lebih dulu membuka jendela bagi proposal baru sebelum request guardian masuk — jalur tercepat sesudah expiry adalah langsung request pencairan (auto-clear atomik).')) return;
      args = [u64Sc(id)];
    } else {
      if (!confirm(`Eksekusi rotasi guardian sekarang?\n${freshRot.old_guardian}\n→ ${freshRot.new_guardian}\n\nGuardian baru wajib menerima peran lagi sebelum fund/request lanjut.`)) return;
      args = [u64Sc(id)];
    }
  } else if (fn === 'fund') {
    if (!acceptStatus(vault).complete)
      throw new Error(`Fund terkunci sampai accept guardian 3/3 (sekarang ${acceptStatus(vault).count}/3).`);
    await requireAllowlist();
    const amount = parseAmount7($('fund-amount').value);
    if (vault.token === USDC_SAC) await preflightUsdc('Wallet Anda', wallet);
    if (!confirm(`Fund ${fmtAmount(amount, sym)} dari wallet Anda ke vault #${id}? Dana hanya bisa keluar lewat request 2-of-3 + delay + tanpa veto di bawah cap. Tidak ada withdraw.`)) return;
    args = [u64Sc(id), addrSc(wallet), i128Sc(amount)];
  } else if (fn === 'request_release') {
    if (vault.token !== XLM_SAC && vault.token !== USDC_SAC)
      throw new Error('Token vault tidak dikenal (bukan XLM/USDC allowlist) — request ditolak.');
    const recipient = $('req-recipient').value.trim();
    validateRecipient(recipient);
    const amount = parseAmount7($('req-amount').value);
    if (!acceptStatus(vault).complete)
      throw new Error(`Request terkunci sampai accept guardian 3/3 (sekarang ${acceptStatus(vault).count}/3).`);
    const nowSec = Math.floor(Date.now() / 1000);
    if (rotationStatus(vault, nowSec).blocking)
      throw new Error('Ada proposal rotasi guardian yang masih hidup — request ditolak kontrak (#23) sampai rotasi dieksekusi, dibatalkan owner, atau kedaluwarsa (maks 7 hari).');
    if (amount > vault.emergency_cap)
      throw new Error(`Nominal melebihi cap darurat ${fmtAmount(vault.emergency_cap, sym)} — ditolak di UI; kontrak juga menegakkan cap yang sama.`);
    if (amount > remainingPeriodCap(vault, nowSec))
      throw new Error(`Nominal melebihi sisa cap kumulatif 24 jam ${fmtAmount(remainingPeriodCap(vault, nowSec), sym)} (sudah cair ${fmtAmount(periodSpent(vault, nowSec), sym)} dalam 24 jam terakhir) — kontrak menolak anti-salami (#16).`);
    const cd = cooldownLeft(vault, wallet, nowSec);
    if (cd > 0) throw new Error(`Cooldown Anda masih ${cd} detik — guardian lain bisa meminta lebih dulu.`);
    if (amount > vault.balance)
      throw new Error(`Nominal melebihi saldo tercatat vault ${fmtAmount(vault.balance, sym)}.`);
    const safeword = $('req-safeword').value;
    if (!safeword) throw new Error('Safeword wajib diisi.');
    /* QC: recipient checksum-valid tapi salah ketik tidak bisa dibatalkan
       sesudah execute; akun belum ada di testnet = peringatan lunak. */
    let recipientMissing = false;
    try {
      const r = await fetch(`${HORIZON_URL}/accounts/${recipient}`);
      recipientMissing = r.status === 404;
    } catch (_) { /* lunak: abaikan */ }
    if (!confirm(`Request ${fmtAmount(amount, sym)} ke ${recipient}?\n\nSafeword benar hanya membuka request: dana tetap menunggu delay ${delayLabel(vault.delay_secs)}, butuh persetujuan guardian kedua, dan guardian mana pun bisa memveto. Safeword yang diketik terlihat publik di transaksi.${rotationStatus(vault, nowSec).expired ? '\n\nProposal rotasi kedaluwarsa tersimpan akan di-auto-clear atomik oleh request ini (tidak memblokir rilis).' : ''}${recipientMissing ? '\n\n⚠️ Akun recipient belum ditemukan di testnet — periksa alamatnya huruf demi huruf; bila salah ketik, dana bisa cair ke alamat yang tidak dikuasai siapa pun.' : ''}`)) return;
    args = [u64Sc(id), addrSc(wallet), addrSc(recipient), i128Sc(amount),
      bytesSc(new TextEncoder().encode(safeword))];
  } else if (fn === 'extend_vault_ttl') {
    if (!confirm('Perpanjang TTL data vault? Fee + rent dibayar wallet Anda (permissionless, tidak mengubah dana/status).')) return;
    args = [u64Sc(id)];
  } else if (['approve', 'veto', 'execute', 'expire_request'].includes(fn)) {
    const i = Number(reqIdx), shown = requests[i];
    if (!shown) throw new Error('Request tidak ditemukan di layar — muat ulang.');
    /* Cross-check QC: baca ulang request dari rantai dan cocokkan SEMUA field
       dengan yang ditampilkan sebelum tombol benar-benar mengirim apa pun. */
    const fresh = normReq(await readCall('get_request', [u64Sc(id), u64Sc(i)]));
    if (!requestMatchesChain(shown, fresh)) {
      await loadVault(id);
      throw new Error('State request di rantai BERBEDA dari yang ditampilkan (layar basi) — aksi dibatalkan, tampilan dimuat ulang. Periksa lagi sebelum bertindak.');
    }
    if (fn === 'approve' && !confirm(
      `Setujui pencairan ${fmtAmount(fresh.amount, sym)} ke recipient tercatat:\n${fresh.recipient}\n\nDiminta oleh ${fresh.requester}. Persetujuan Anda: ${fresh.approvals.length} → ${fresh.approvals.length + 1} dari 3 (ambang 2). Dana tetap menunggu delay sampai ${fmtTime(fresh.execute_after)} dan guardian lain masih bisa memveto.\n\nSuara/video bisa dipalsukan — sudah verifikasi peminta lewat nomor lama?`)) return;
    if (fn === 'veto' && !confirm(
      `VETO request #${i}: batalkan pencairan ${fmtAmount(fresh.amount, sym)} ke ${fresh.recipient} secara permanen?\n\nVeto membatalkan request ini saja, bukan membekukan vault — request sah baru selalu bisa dibuat.`)) return;
    if (fn === 'execute') {
      if (vault.token === USDC_SAC) await preflightUsdc('Recipient', fresh.recipient);
      if (!confirm(`Execute request #${i}: cairkan ${fmtAmount(fresh.amount, sym)} ke recipient tercatat ${fresh.recipient}? Delay sudah lewat dan persetujuan ${fresh.approvals.length}/3.`)) return;
      args = [u64Sc(id), u64Sc(i)];
    } else if (fn === 'expire_request') {
      if (!confirm(`Tandai request #${i} kedaluwarsa? Dana tidak bergerak; slot request aktif terbuka lagi.`)) return;
      args = [u64Sc(id), u64Sc(i)];
    } else args = [u64Sc(id), u64Sc(i), addrSc(wallet)];
  } else throw new Error('Aksi tidak dikenal: ' + fn);
  const { hash, retval } = await invoke(fn, args);
  toast(`✓ ${fn} terkonfirmasi${retval !== null && retval !== undefined ? ' (hasil: ' + retval + ')' : ''}. Tx ${hash} — ${EXPLORER}/tx/${hash}`);
  await loadVault(id);
}

/* ---------- create form ---------- */
async function createVault(ev) {
  ev.preventDefault(); toast('');
  if (busy) throw new Error('Transaksi sebelumnya masih berjalan — tunggu konfirmasi.');
  busy = true;
  $('btn-create').disabled = true;
  try { return await createVaultInner(); }
  finally { busy = false; $('btn-create').disabled = false; }
}
async function createVaultInner() {
  if (!wallet) throw new Error('Hubungkan Freighter (testnet) sebagai owner dulu.');
  await requireAllowlist(); // allowlist vs konstanta beku SEBELUM create
  const guardians = [$('f-g1').value.trim(), $('f-g2').value.trim(), $('f-g3').value.trim()];
  validateGuardians(guardians);
  const symbol = $('f-token').value, token = symbol === 'XLM' ? XLM_SAC : USDC_SAC;
  const cap = parseAmount7($('f-cap').value);
  const delaySecs = Number($('f-delay').value);
  const demoMode = delaySecs === DEMO_DELAY_SECS;
  const delayKind = validateDelayMode(delaySecs, demoMode);
  const safeword = $('f-safeword').value;
  if (safeword.length < 8) throw new Error('Safeword minimal 8 karakter — pakai frasa panjang yang tidak bisa ditebak dari medsos.');
  if (safeword !== $('f-safeword2').value) throw new Error('Safeword dan ulangannya tidak sama.');
  if (delayKind === 'demo' && !confirm('Delay 60 detik adalah MODE DEMO berlabel di kontrak (demo_mode=true, tidak bisa diubah) — vault keluarga sungguhan wajib minimal 1 jam. Lanjut membuat vault DEMO?')) return;
  if (guardians.includes(wallet) && !confirm('Wallet owner Anda juga salah satu guardian. Itu boleh dan dinyatakan apa adanya: owner + 1 guardian lain cukup untuk mencairkan, dan owner-guardian memegang veto + pembatalan rotasi sekaligus. Dua guardian lain tetap wajib orang + perangkat berbeda. Lanjut?')) return;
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
  if (!confirm(`Buat vault dengan pengaturan ini?\n\nOwner: ${wallet}\nGuardian 1: ${guardians[0]}\nGuardian 2: ${guardians[1]}\nGuardian 3: ${guardians[2]}\nToken: ${symbol}\nCap darurat: ${fmtAmount(cap, symbol)} per request DAN per 24 jam\nDelay wajib: ${delayLabel(delaySecs)}${delayKind === 'demo' ? ' (MODE DEMO berlabel di kontrak)' : ''}\n\nCap, delay, dan mode demo TIDAK bisa diubah sesudah vault dibuat. Guardian bisa dirotasi hanya lewat persetujuan 2 guardian lain + delay. Fund/request terkunci sampai ketiga guardian menerima peran (accept 3/3). Periksa tiap alamat guardian huruf demi huruf.${missing.length ? `\n\n⚠️ Guardian ${missing.join(', ')} belum ditemukan di testnet (akun belum didanai atau alamat salah ketik) — ia tetap wajib accept dari walletnya sebelum fund terbuka.` : ''}`)) return;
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
  $('create-result').innerHTML = `<p>✓ Vault #${escHtml(id)} dibuat (cap ${fmtAmount(cap, symbol)}, delay ${escHtml(delayLabel(delaySecs))}${delayKind === 'demo' ? ' — DEMO' : ''}).
    Tx <a href="${EXPLORER}/tx/${escHtml(hash)}" target="_blank" rel="noopener">${escHtml(hash.slice(0, 12))}…</a></p>
    <p>Bagikan link ini ke ketiga guardian. Langkah berikut berurutan: <strong>(1)</strong> tiap guardian
    membuka link, menghubungkan Freighter testnet, dan menekan “Saya menerima peran guardian” dari
    perangkatnya sendiri (keluarga boleh mendampingi, tidak boleh meminta seed/kata sandi);
    <strong>(2)</strong> sesudah accept 3/3, fund vault dari detail di bawah;
    <strong>(3)</strong> uji satu request latihan + veto sebelum dana besar masuk.</p>
    <input readonly id="created-link" value="${escHtml(link)}">
    <div class="actions"><button type="button" id="btn-copy-link">Salin link</button>
    <button type="button" class="secondary" id="btn-open-created">Buka vault #${escHtml(id)}</button></div>`;
  $('created-link').onclick = e => e.target.select();
  $('btn-copy-link').onclick = () => navigator.clipboard.writeText(link)
    .then(() => toast('Link tersalin.')).catch(() => toast('Gagal menyalin otomatis — salin manual dari kolom link.'));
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
  const id = Number($('open-id').value);
  if (!Number.isInteger(id) || id < 0) return toast('ID vault tidak valid.');
  loadVault(id).catch(e => toast(translateError(e)));
});
$('create-form').addEventListener('submit', ev => createVault(ev).catch(e => toast(translateError(e))));
verifyAllowlist();
const params = new URLSearchParams(location.search);
loadVault(params.get('vault') !== null ? Number(params.get('vault')) : 0)
  .catch(e => toast('Vault gagal dimuat: ' + translateError(e)));
}
