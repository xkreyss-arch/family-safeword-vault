'use strict';
/* Family SafeWord Vault frontend — zero-build static, Stellar TESTNET only.
   Defense order: 2-of-3 guardians -> mandatory delay -> any-guardian veto ->
   emergency cap -> safeword last (shared secret, NOT proof of identity).
   Read path (demo vault 0) needs only vendored Stellar SDK + public RPC.
   Wallet path additionally needs Freighter; reads keep working without it. */
const CONTRACT_ID = 'CB4YFKQIW4LNKT6TBB2LSXQDNJWCZGTBAVGZR2G7OAPJ5DYAEPRZ7S4H';
const XLM_SAC = 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC';
const USDC_SAC = 'CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA';
const USDC_ISSUER = 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5';
const RPC_URL = 'https://soroban-testnet.stellar.org';
const HORIZON_URL = 'https://horizon-testnet.stellar.org';
const EXPLORER = 'https://stellar.expert/explorer/testnet';
const TTL_THRESHOLD_LEDGERS = 518400; // ~30 hari; kontrak extend ke 1036800 (~60 hari)
const APPROVALS_REQUIRED = 2;
const SAFE_DELAYS = [3600, 21600, 86400, 259200, 604800]; // jam/hari; 60 = DEMO saja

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
  if (s === 60) return 'demo';
  if (!SAFE_DELAYS.includes(s))
    throw new Error('Delay harus pilihan aman (1 jam – 7 hari); 60 detik hanya mode DEMO berlabel.');
  return 'safe';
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
 delay wajib + veto + cap. Dua kunci guardian hilang = dana terkunci permanen; tidak ada rotasi
 guardian/recovery/admin dan belum ada accept peran guardian di v1 (vault bisa didanai sebelum ketiga
 guardian membuktikan memegang kuncinya — uji request + veto latihan dulu); cap hanya per request
 (belum kumulatif per periode); safeword yang diketik saat request terlihat
 publik di transaksi. Delay 60 detik = mode DEMO. USDC allowlisted tetapi belum dibuktikan di vault ini.</div>`;
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { CONTRACT_ID, XLM_SAC, USDC_SAC, ERRORS_ID, translateError, parseAmount7,
    fmtAmount, delayLabel, validateGuardians, validateRecipient, validateDelay,
    requestMatchesChain, requestActions };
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
    safeword_hash: bytesToHex(v.safeword_hash) };
}
function normReq(r) {
  return { ...r, status: Array.isArray(r.status) ? r.status[0] : r.status,
    amount: BigInt(r.amount), vetoed_by: r.vetoed_by || null };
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
  return 'pihak ketiga (hanya execute/TTL permissionless)';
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
  let h = '';
  if (vault.token === USDC_SAC) h += `<p class="warn">Token USDC testnet: allowlisted, belum dibuktikan end-to-end di vault ini; trustline pihak terkait wajib (di-preflight sebelum fund/execute).</p>`;
  if (Number(vault.delay_secs) === 60) h += `<p class="warn">⏱️ Delay vault ini <span class="badge warn">60 detik DEMO</span> — mode demonstrasi, bukan pengaturan keluarga sungguhan (wajib jam/hari).</p>`;
  h += `<dl class="kv">
    <dt>Peran wallet Anda</dt><dd><strong>${escHtml(roleOf(vault))}</strong></dd>
    <dt>Owner</dt><dd>${acctLink(vault.owner)}</dd>
    ${vault.guardians.map((g, i) => `<dt>Guardian ${i + 1}${wallet === g ? ' (Anda)' : ''}</dt><dd>${acctLink(g)}</dd>`).join('')}
    <dt>Token</dt><dd>${escHtml(sym)} · SAC <code>${escHtml(vault.token)}</code></dd>
    <dt>Saldo tercatat vault</dt><dd><strong>${fmtAmount(vault.balance, sym)}</strong></dd>
    <dt>Cap darurat / request</dt><dd>${fmtAmount(vault.emergency_cap, sym)}</dd>
    <dt>Delay wajib</dt><dd>${Number(vault.delay_secs) === 60 ? '<span class="badge warn">60 detik DEMO</span>' : escHtml(delayLabel(vault.delay_secs))} — approve cepat tidak memotongnya</dd>
    <dt>Dibuat</dt><dd>${fmtTime(vault.created_at)}</dd>
    <dt>Hash safeword on-chain</dt><dd><code>${escHtml(vault.safeword_hash)}</code><br><span class="hint">Hanya hash yang disimpan saat setup. Safeword bukan bukti identitas.</span></dd>
    <dt>Explorer kontrak</dt><dd><a href="${EXPLORER}/contract/${CONTRACT_ID}" target="_blank" rel="noopener">${CONTRACT_ID}</a> (ID verifikasi, bukan tujuan transfer manual)</dd>
  </dl>`;
  h += DISCLOSURE_HTML;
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
    <button data-act="fund" ${wallet ? '' : 'disabled'}>Fund dari wallet saya</button></div>
    <p class="hint">Siapa pun boleh fund; dana masuk tercatat sebagai saldo vault dan hanya bisa keluar lewat request 2-of-3 + delay + tanpa veto, di bawah cap per request. Tidak ada withdraw/admin.</p>`;
  h += `<h3>Minta pencairan (guardian)</h3>`;
  if (!wallet) h += `<p class="hint">Hubungkan Freighter sebagai salah satu guardian untuk meminta pencairan. Demo baca tetap jalan tanpa wallet.</p>`;
  else if (!isGuardian) h += `<p class="hint">Wallet Anda bukan guardian vault ini — hanya guardian yang bisa meminta, menyetujui, atau memveto. Execute sesudah delay + 2 persetujuan boleh siapa pun.</p>`;
  else h += `<div>
    <label>Recipient (G…) — terikat permanen di request ini <input id="req-recipient" spellcheck="false" placeholder="G..."></label>
    <label>Nominal (${escHtml(sym)}, maks cap ${fmtAmount(vault.emergency_cap, sym)}, maks 7 desimal) <input id="req-amount" inputmode="decimal" placeholder="mis. 1"></label>
    <label>Safeword keluarga <input id="req-safeword" type="password" autocomplete="off"></label>
    <p class="warn">⚠️ Safeword benar hanya membuka request — uang tetap menunggu delay, butuh guardian kedua,
    dan bisa diveto guardian mana pun. Safeword yang diketik ikut terkirim dalam transaksi dan terlihat publik;
    jangan pakai safeword yang sama dengan kata sandi lain. Suara/video peminta bisa dipalsukan — verifikasi
    lewat nomor lama sebelum guardian lain approve.</p>
    <div class="actions"><button data-act="request_release">Kirim request pencairan</button></div></div>`;
  // requests
  h += `<h3>Request pencairan (${requests.length})</h3>`;
  if (!requests.length) h += `<p class="hint">Belum ada request.</p>`;
  else {
    h += `<table><tr><th>#</th><th>Peminta → Recipient</th><th>Nominal</th><th>Status</th><th>Persetujuan</th><th>Delay / cair paling cepat</th><th>Aksi</th></tr>`;
    requests.forEach((r, i) => {
      const badge = r.status === 'Executed' ? 'ok' : r.status === 'Vetoed' ? 'bad' : 'warn';
      const btns = requestActions(vault, r, wallet, now).map(a =>
        `<button data-act="${escHtml(a.fn)}" data-req="${i}" ${a.enabled ? '' : 'disabled'} title="${escHtml(a.reason || '')}">${escHtml(a.label)}</button>${a.reason ? `<div class="hint">${escHtml(a.reason)}</div>` : ''}`).join('');
      h += `<tr><td>${i}</td>
        <td>${acctLink(r.requester)}<br>→ ${acctLink(r.recipient)}<br><span class="hint">diminta ${fmtTime(r.created_at)}</span></td>
        <td>${fmtAmount(r.amount, sym)}</td>
        <td><span class="badge ${badge}">${escHtml(r.status)}</span>${r.vetoed_by ? `<br><span class="hint">diveto ${shortAcct(r.vetoed_by)}</span>` : ''}</td>
        <td>${r.approvals.length}/3 guardian (${r.approvals.length >= APPROVALS_REQUIRED ? 'ambang 2 tercapai' : 'butuh ' + (APPROVALS_REQUIRED - r.approvals.length) + ' lagi'})<br>${r.approvals.map(a => shortAcct(a)).join(', ')}</td>
        <td>${fmtTime(r.execute_after)}${r.status === 'Pending' ? `<br><span data-countdown="${i}">${escHtml(countdownText(r, now))}</span>` : ''}</td>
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
  if (fn === 'fund') {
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
    if (amount > vault.emergency_cap)
      throw new Error(`Nominal melebihi cap darurat ${fmtAmount(vault.emergency_cap, sym)} — ditolak di UI; kontrak juga menegakkan cap yang sama.`);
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
    if (!confirm(`Request ${fmtAmount(amount, sym)} ke ${recipient}?\n\nSafeword benar hanya membuka request: dana tetap menunggu delay ${delayLabel(vault.delay_secs)}, butuh persetujuan guardian kedua, dan guardian mana pun bisa memveto. Safeword yang diketik terlihat publik di transaksi.${recipientMissing ? '\n\n⚠️ Akun recipient belum ditemukan di testnet — periksa alamatnya huruf demi huruf; bila salah ketik, dana bisa cair ke alamat yang tidak dikuasai siapa pun.' : ''}`)) return;
    args = [u64Sc(id), addrSc(wallet), addrSc(recipient), i128Sc(amount),
      bytesSc(new TextEncoder().encode(safeword))];
  } else if (fn === 'extend_vault_ttl') {
    if (!confirm('Perpanjang TTL data vault? Fee + rent dibayar wallet Anda (permissionless, tidak mengubah dana/status).')) return;
    args = [u64Sc(id)];
  } else if (['approve', 'veto', 'execute'].includes(fn)) {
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
  const delayKind = validateDelay(delaySecs);
  const safeword = $('f-safeword').value;
  if (safeword.length < 8) throw new Error('Safeword minimal 8 karakter — pakai frasa panjang yang tidak bisa ditebak dari medsos.');
  if (safeword !== $('f-safeword2').value) throw new Error('Safeword dan ulangannya tidak sama.');
  if (delayKind === 'demo' && !confirm('Delay 60 detik adalah MODE DEMO saja — vault keluarga sungguhan wajib jam/hari. Lanjut membuat vault DEMO?')) return;
  if (guardians.includes(wallet) && !confirm('Wallet owner Anda juga salah satu guardian. Itu boleh, tetapi dua guardian lain wajib orang + perangkat berbeda. Lanjut?')) return;
  /* QC: guardian checksum-valid tapi salah ketik = orang lain/tidak ada yang
     memegang kuncinya, dan setup tidak bisa diubah (tidak ada rotasi).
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
  if (!confirm(`Buat vault PERMANEN dengan pengaturan ini?\n\nOwner: ${wallet}\nGuardian 1: ${guardians[0]}\nGuardian 2: ${guardians[1]}\nGuardian 3: ${guardians[2]}\nToken: ${symbol}\nCap darurat per request: ${fmtAmount(cap, symbol)}\nDelay wajib: ${delayLabel(delaySecs)}${delayKind === 'demo' ? ' (MODE DEMO)' : ''}\n\nGuardian, cap, dan delay TIDAK bisa diubah sesudah vault dibuat (tidak ada rotasi/admin di v1). Periksa tiap alamat guardian huruf demi huruf.${missing.length ? `\n\n⚠️ Guardian ${missing.join(', ')} belum ditemukan di testnet (akun belum didanai atau alamat salah ketik) — guardian itu belum terbukti memegang kuncinya.` : ''}`)) return;
  /* Hash di browser; HANYA hash yang dikirim saat setup. */
  const safewordHash = await sha256Bytes(safeword);
  const { hash, retval } = await invoke('create_vault',
    [addrSc(wallet), S.xdr.ScVal.scvVec(guardians.map(addrSc)), addrSc(token),
     bytesSc(safewordHash), i128Sc(cap), u64Sc(delaySecs)]);
  /* QC: jangan tinggalkan safeword plaintext di DOM sesudah setup berhasil. */
  $('f-safeword').value = ''; $('f-safeword2').value = '';
  const id = retval !== null && retval !== undefined ? Number(retval)
    : Number(await readCall('vault_count', [])) - 1;
  const link = `${location.origin}${location.pathname}?vault=${id}`;
  $('create-result').innerHTML = `<p>✓ Vault #${escHtml(id)} dibuat (cap ${fmtAmount(cap, symbol)}, delay ${escHtml(delayLabel(delaySecs))}${delayKind === 'demo' ? ' — DEMO' : ''}).
    Tx <a href="${EXPLORER}/tx/${escHtml(hash)}" target="_blank" rel="noopener">${escHtml(hash.slice(0, 12))}…</a></p>
    <p>Bagikan link ini ke ketiga guardian. Langkah berikut: fund vault dari detail di bawah, lalu uji satu
    request latihan + veto agar terbukti tiap guardian benar-benar memegang kuncinya sebelum dana besar masuk.</p>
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
