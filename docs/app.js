'use strict';
/* TitipTuntas frontend — zero-build static, Stellar TESTNET only.
   Read path (demo/receipt) needs only the vendored Stellar SDK + public RPC.
   Wallet path additionally needs Freighter; if it is missing/fails, reads keep working. */
const CONTRACT_ID = 'CD3N653PHBSCWWR7Y74IN6XYSUOJEL4QQHCVXRDB3OR4FEUXWAPWHRQV';
const XLM_SAC = 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC';
const USDC_SAC = 'CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA';
const USDC_ISSUER = 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5';
const RPC_URL = 'https://soroban-testnet.stellar.org';
const HORIZON_URL = 'https://horizon-testnet.stellar.org';
const EXPLORER = 'https://stellar.expert/explorer/testnet';
const DISPUTE_WINDOW = 1209600; // 14 hari
const TTL_THRESHOLD_LEDGERS = 518400; // ~30 hari

const ERRORS_ID = {
  1: 'Escrow tidak ditemukan.', 2: 'Milestone tidak ditemukan.',
  3: 'Tidak berwenang: wallet ini bukan pihak yang berhak untuk aksi itu.',
  4: 'Status tidak valid untuk aksi ini (mungkin sudah berubah — muat ulang).',
  5: 'Nominal tidak valid (harus > 0).',
  6: 'Deadline tidak valid (harus di masa depan, maks 180 hari, tidak menurun antar-milestone).',
  7: 'Pihak tidak valid (klien/freelancer/arbiter harus tiga alamat berbeda).',
  8: 'Jumlah milestone harus 1–20.',
  9: 'Jendela review masih aktif: klien masih boleh dispute; claim_timeout belum bisa.',
  10: 'Jendela review sudah lewat: dispute terlambat, freelancer berhak claim_timeout.',
  11: 'Deadline belum lewat: refund_expired belum bisa.',
  12: 'Deadline sudah lewat: submit terlambat.',
  13: 'Persentase (bps) tidak valid: harus 0–10000.',
  14: 'Escrow sudah terdanai.', 15: 'Escrow belum terdanai.',
  16: 'Overflow / total melebihi batas kontrak.',
  17: 'Token tidak ada di allowlist kontrak (hanya XLM/USDC testnet).',
  18: 'Freelancer belum accept syarat: fund belum bisa.',
  19: 'Hash syarat tidak cocok dengan yang ditinjau freelancer.',
  20: 'Deadline putusan arbiter belum lewat: fallback belum bisa.',
  21: 'Deadline putusan arbiter sudah lewat: arbiter kehilangan hak memutus, gunakan fallback 50/50.',
  22: 'Review window tidak valid: harus 60 detik – 30 hari.',
};
function translateError(raw) {
  const s = String((raw && raw.message) || raw || '');
  const m = s.match(/Error\(Contract,\s*#(\d+)\)/) || s.match(/contract error[^0-9]*(\d+)/i);
  if (m && ERRORS_ID[+m[1]]) return `Kontrak menolak (#${m[1]}): ${ERRORS_ID[+m[1]]}`;
  if (/trustline|not authorized|no trust/i.test(s))
    return 'Transfer token gagal karena trustline: buat trustline USDC testnet untuk akun penerima, lalu ulangi aksi yang sama. Dana tidak hilang (transaksi batal atomik).';
  if (/insufficient|underfunded|balance/i.test(s))
    return 'Saldo token tidak cukup untuk aksi ini (atau untuk fee/rent). Isi saldo testnet lalu ulangi; state tidak berubah.';
  if (/rejected|denied|cancel/i.test(s)) return 'Tanda tangan dibatalkan di wallet. State tidak berubah.';
  return s.slice(0, 400);
}

/* ---------- pure helpers (also unit-tested from node) ---------- */
function parseAmount7(str) { // "1.5" -> 15000000n, 7 desimal, tolak >7 desimal/negatif
  const s = String(str).trim().replace(',', '.');
  if (!/^\d+(\.\d{1,7})?$/.test(s)) throw new Error('Nominal harus angka positif maks 7 desimal.');
  const [a, b = ''] = s.split('.');
  const v = BigInt(a) * 10000000n + BigInt((b + '0000000').slice(0, 7));
  if (v <= 0n) throw new Error('Nominal harus > 0.');
  return v;
}
function fmtAmount(v, symbol) { // stroop BigInt -> "2.1000000 XLM"
  const n = BigInt(v); const neg = n < 0n; const a = neg ? -n : n;
  const whole = a / 10000000n, frac = String(a % 10000000n).padStart(7, '0');
  return `${neg ? '-' : ''}${whole}.${frac}${symbol ? ' ' + symbol : ''}`;
}
function canonicalTerms(t) { // representasi kanonis yang di-hash; urutan kunci tetap
  return JSON.stringify({
    v: 1, app: 'TitipTuntas', network: 'testnet', contract: CONTRACT_ID,
    title: t.title, description: t.description || '',
    client: t.client, freelancer: t.freelancer, arbiter: t.arbiter,
    token: t.token, tokenSymbol: t.tokenSymbol,
    milestones: t.milestones.map(m => ({
      title: m.title || '', amount: String(m.amount),
      deadline: Number(m.deadline), review_window: Number(m.review_window),
    })),
    rules: {
      fallback_bps: 5000, dispute_decision_days: 14,
      fallback: 'arbiter diam >14 hari: split 50/50, sisa pembulatan ke klien, siapa pun boleh memicu',
      cancel: 'klien boleh cancel sepihak selama belum ada milestone Submitted/Disputed',
      arbiter_power: 'arbiter aktif memutus 0-100% ke freelancer, sisa ke klien',
    },
  });
}
function b64urlEncode(str) {
  const bytes = new TextEncoder().encode(str); let bin = '';
  bytes.forEach(b => bin += String.fromCharCode(b));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(s) {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
}
async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function hexToBytes(hex) {
  if (!/^[0-9a-fA-F]{64}$/.test(hex)) throw new Error('Hash harus 64 karakter hex (SHA-256).');
  if (/^0+$/.test(hex)) throw new Error('Hash nol ditolak.');
  return Uint8Array.from(hex.match(/../g), h => parseInt(h, 16));
}
function bytesToHex(v) {
  if (!v) return null;
  const arr = v instanceof Uint8Array ? v : Uint8Array.from(v.data || v);
  return [...arr].map(b => b.toString(16).padStart(2, '0')).join('');
}
function validateParties(client, freelancer, arbiter, tokenAddr) {
  const all = { klien: client, freelancer, arbiter };
  const strKey = (typeof globalThis !== 'undefined' && globalThis.StellarSdk && globalThis.StellarSdk.StrKey) || null;
  for (const [role, a] of Object.entries(all)) {
    if (!/^G[A-Z2-7]{55}$/.test(a || '') || (strKey && !strKey.isValidEd25519PublicKey(a)))
      throw new Error(`Alamat ${role} tidak valid (harus akun G… dengan checksum benar).`);
    if (a === CONTRACT_ID || a === tokenAddr || a === XLM_SAC || a === USDC_SAC)
      throw new Error(`Alamat ${role} tidak boleh alamat kontrak/token.`);
  }
  if (client === freelancer || client === arbiter || freelancer === arbiter)
    throw new Error('Klien, freelancer, dan arbiter harus tiga alamat berbeda.');
}
/* QC H-1: hash cocok saja TIDAK cukup — klien jahat bisa membuat escrow on-chain
   (pihak/token/nominal/deadline/review beda) sambil menyimpan hash syarat lain.
   Accept hanya sah bila isi syarat sama persis dengan state on-chain. */
function termsMatchChain(terms, esc, milestones) {
  try {
    if (!terms || !Array.isArray(terms.milestones)) return false;
    validateParties(terms.client, terms.freelancer, terms.arbiter, terms.token);
    const sym = esc.token === XLM_SAC ? 'XLM' : esc.token === USDC_SAC ? 'USDC' : null;
    if (!sym || terms.token !== esc.token || terms.tokenSymbol !== sym) return false;
    if (terms.client !== esc.client || terms.freelancer !== esc.freelancer || terms.arbiter !== esc.arbiter) return false;
    if (terms.milestones.length !== milestones.length) return false;
    return terms.milestones.every((m, i) =>
      BigInt(m.amount) === BigInt(milestones[i].amount) &&
      BigInt(m.deadline) === BigInt(milestones[i].deadline) &&
      BigInt(m.review_window) === BigInt(milestones[i].review_window));
  } catch (_) { return false; }
}
const DISCLOSURE_HTML = `<div class="disclosure"><strong>Sebelum accept/fund, pahami:</strong>
 klien bisa cancel sepihak selama belum ada milestone yang di-submit/dispute; arbiter aktif bisa memutus
 sengketa 0–100%; bila arbiter diam &gt;14 hari, fallback 50/50 (sisa pembulatan ke klien) bisa dipicu
 siapa pun; review window 60 detik = mode demo. Arbiter ditampilkan apa adanya — bila tidak dikenal
 kedua pihak, jangan accept.</div>`;

/* action matrix: tombol persis state machine per peran+status (termasuk out-of-order) */
function milestoneActions(esc, ms, idx, wallet, now) {
  const acts = [];
  if (esc.status !== 'Funded') return acts;
  const isClient = wallet && wallet === esc.client;
  const isFreelancer = wallet && wallet === esc.freelancer;
  const isArbiter = wallet && wallet === esc.arbiter;
  const reviewEnd = Number(ms.submitted_at) + Number(ms.review_window);
  const disputeEnd = Number(ms.disputed_at) + DISPUTE_WINDOW;
  if (ms.status === 'Pending') {
    if (isFreelancer) acts.push({ fn: 'submit_milestone', label: 'Submit bukti kerja', enabled: now <= Number(ms.deadline), reason: now > Number(ms.deadline) ? 'Deadline lewat' : '' });
    if (isClient) acts.push({ fn: 'refund_expired', label: 'Refund (deadline lewat)', enabled: now > Number(ms.deadline), reason: now <= Number(ms.deadline) ? 'Menunggu deadline' : '' });
  } else if (ms.status === 'Submitted') {
    if (isClient) {
      acts.push({ fn: 'approve_milestone', label: 'Approve & cairkan', enabled: true });
      acts.push({ fn: 'dispute_milestone', label: 'Dispute', enabled: now <= reviewEnd, reason: now > reviewEnd ? 'Jendela review lewat' : '' });
    }
    if (isFreelancer) acts.push({ fn: 'claim_timeout', label: 'Claim timeout (klien diam)', enabled: now > reviewEnd, reason: now <= reviewEnd ? `Bisa sesudah ${new Date(reviewEnd * 1000).toLocaleString('id-ID')}` : '' });
  } else if (ms.status === 'Disputed') {
    if (isArbiter) acts.push({ fn: 'resolve_dispute', label: 'Putuskan sengketa (bps)', enabled: now <= disputeEnd, reason: now > disputeEnd ? 'Deadline putusan lewat — fallback berlaku' : '' });
    acts.push({ fn: 'claim_dispute_fallback', label: 'Fallback 50/50 (siapa pun)', enabled: !!wallet && now > disputeEnd, reason: !wallet ? 'Hubungkan wallet apa pun untuk membayar fee' : (now <= disputeEnd ? `Bisa sesudah ${new Date(disputeEnd * 1000).toLocaleString('id-ID')}` : '') });
  }
  return acts;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { CONTRACT_ID, XLM_SAC, USDC_SAC, ERRORS_ID, translateError, parseAmount7, fmtAmount, canonicalTerms, b64urlEncode, b64urlDecode, hexToBytes, validateParties, milestoneActions, termsMatchChain };
}

/* ---------- browser app ---------- */
if (typeof document !== 'undefined') {
const S = window.StellarSdk;
const $ = id => document.getElementById(id);
const toast = msg => { $('toast').textContent = msg || ''; };
let wallet = null, allowlistOk = false, current = null, loadGen = 0, busy = false;

function server() { return new S.rpc.Server(RPC_URL); }
const addrSc = a => new S.Address(a).toScVal();
const u64Sc = v => S.nativeToScVal(BigInt(v), { type: 'u64' });
const u32Sc = v => S.nativeToScVal(Number(v), { type: 'u32' });
const bytesSc = hex => S.xdr.ScVal.scvBytes(hexToBytes(hex));
const READ_SOURCE = 'GAY7XDF66EBNJZRZ3QTGPMQ5NPJ6JN54NIF5S2L6Q75DNL6BBDYSFWVP'; // akun publik smoke, hanya sumber simulasi baca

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
      ? `✓ Kontrak ${CONTRACT_ID.slice(0, 8)}… terverifikasi: allowlist persis XLM+USDC testnet (INTERFACE §2). Escrow terdaftar: ${await readCall('escrow_count', [])}.`
      : `✗ Allowlist kontrak TIDAK cocok dengan konstanta testnet — create/accept/fund ditolak. (${xlm}, ${usdc})`;
  } catch (e) {
    allowlistOk = false; el.className = 'status-line bad';
    el.textContent = '✗ Gagal membaca kontrak dari RPC testnet: ' + translateError(e);
  }
  return allowlistOk;
}
async function requireAllowlist() {
  if (!await verifyAllowlist()) throw new Error('Allowlist/contract ID tidak terverifikasi — aksi ditolak.');
}

/* trustline+saldo USDC via Horizon (QC §5.4) */
async function horizonAccount(a) {
  const r = await fetch(`${HORIZON_URL}/accounts/${a}`);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('Horizon HTTP ' + r.status);
  return r.json();
}
async function preflightUsdc(parties, needBalanceFor, minStroops) {
  for (const [role, a] of parties) {
    const acct = await horizonAccount(a);
    const bal = acct && acct.balances.find(b => b.asset_code === 'USDC' && b.asset_issuer === USDC_ISSUER);
    if (!bal) throw new Error(`${role} (${a.slice(0, 8)}…) belum punya trustline USDC testnet. Buat trustline USDC (issuer ${USDC_ISSUER.slice(0, 8)}…) di wallet, lalu ulangi. Aksi diblokir sebelum tanda tangan.`);
    if (bal.is_authorized === false || !(parseFloat(bal.limit) > 0))
      throw new Error(`Trustline USDC ${role} belum terotorisasi / limit 0. Perbaiki trustline USDC testnet di wallet, lalu ulangi. Aksi diblokir sebelum tanda tangan.`);
    const balStroops = bal.balance === '0.0000000' ? 0n : parseAmount7(bal.balance);
    if (a === needBalanceFor && balStroops < BigInt(minStroops))
      throw new Error(`Saldo USDC ${role} ${bal.balance} kurang dari kebutuhan ${fmtAmount(minStroops, 'USDC')}.`);
  }
}
async function preflightToken(esc, opts = {}) {
  if (esc.token !== USDC_SAC) return; // XLM native tidak terkena trustline
  const parties = [['Klien', esc.client], ['Freelancer', esc.freelancer]];
  if (opts.includeClientRefund) parties.push(['Klien (refund)', esc.client]);
  await preflightUsdc(parties, opts.balanceFor || null, opts.minStroops || 0n);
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
  const { sim, tx } = await simulate(fn, args, wallet, 300); // beri waktu meninjau di Freighter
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

function normEsc(e) {
  return { ...e, status: Array.isArray(e.status) ? e.status[0] : e.status,
    total: BigInt(e.total), terms_hash: bytesToHex(e.terms_hash) };
}
function normMs(m) {
  return { ...m, status: Array.isArray(m.status) ? m.status[0] : m.status,
    amount: BigInt(m.amount), released_to_freelancer: BigInt(m.released_to_freelancer),
    refunded_to_client: BigInt(m.refunded_to_client),
    proof_hash: m.proof_hash ? bytesToHex(m.proof_hash) : null };
}
const tokenSymbol = t => t === XLM_SAC ? 'XLM' : t === USDC_SAC ? 'USDC' : 'TOKEN?';
const fmtTime = ts => Number(ts) ? new Date(Number(ts) * 1000).toLocaleString('id-ID') : '—';
const escHtml = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const acctLink = a => `<a href="${EXPLORER}/account/${a}" target="_blank" rel="noopener"><code>${a}</code></a>`;

async function loadEscrow(id, termsText) {
  if (!Number.isSafeInteger(Number(id)) || Number(id) < 0) throw new Error('ID escrow tidak valid.');
  id = Number(id);
  const gen = ++loadGen;
  $('detail-section').hidden = false;
  $('detail-title').textContent = `Escrow #${id} — kuitansi publik (testnet)`;
  $('detail-body').textContent = 'Memuat state persisten dari RPC testnet…';
  const esc = normEsc(await readCall('get_escrow', [u64Sc(id)]));
  if (!(Number(esc.milestone_count) >= 1 && Number(esc.milestone_count) <= 20))
    throw new Error('Jumlah milestone on-chain di luar 1–20 — data tidak dipercaya.');
  const milestones = [];
  for (let i = 0; i < Number(esc.milestone_count); i++)
    milestones.push(normMs(await readCall('get_milestone', [u64Sc(id), u32Sc(i)])));
  let terms = null, termsOk = false, termsHashOk = false, termsHashComputed = null;
  if (termsText) {
    try {
      terms = JSON.parse(termsText);
      termsHashComputed = await sha256Hex(canonicalTerms(terms));
      termsHashOk = termsHashComputed === esc.terms_hash;
      termsOk = termsHashOk && termsMatchChain(terms, esc, milestones);
    } catch (e) { terms = null; }
  }
  if (gen !== loadGen) return; // muatan lebih baru sudah menang
  current = { id, esc, milestones, terms, termsOk, termsHashOk, termsHashComputed, ttl: null, ttlError: null, events: null, eventsNote: null };
  renderDetail();
  loadTtlAndEvents(gen).catch(e => {
    if (gen === loadGen && current) { current.ttlError = translateError(e); current.events = current.events || []; renderDetail(); }
  });
}

async function loadTtlAndEvents(gen) {
  const { id, esc } = current, srv = server();
  // TTL: instance + entri escrow + semua milestone (QC §5.6)
  const cAddr = S.Address.fromString(CONTRACT_ID).toScAddress();
  const key = (parts) => new S.xdr.LedgerKey.contractData(new S.xdr.LedgerKeyContractData({
    contract: cAddr, durability: S.xdr.ContractDataDurability.persistent(),
    key: S.xdr.ScVal.scvVec(parts) }));
  const keys = [new S.xdr.LedgerKey.contractData(new S.xdr.LedgerKeyContractData({
      contract: cAddr, durability: S.xdr.ContractDataDurability.persistent(),
      key: S.xdr.ScVal.scvLedgerKeyContractInstance() })),
    key([S.xdr.ScVal.scvSymbol('Escrow'), u64Sc(id)])];
  current.milestones.forEach((_, i) => keys.push(key([S.xdr.ScVal.scvSymbol('Milestone'), u64Sc(id), u32Sc(i)])));
  const entries = await srv.getLedgerEntries(...keys);
  const live = entries.entries.map(e => e.liveUntilLedgerSeq).filter(Boolean);
  if (gen !== loadGen) return;
  current.ttl = live.length === keys.length
    ? { latest: entries.latestLedger, minLiveUntil: Math.min(...live),
        remaining: Math.min(...live) - entries.latestLedger }
    : { missing: keys.length - live.length }; // entri hilang/terarsip: jangan klaim sehat
  // Events pelengkap: pindai SELURUH retensi per 10.000 ledger + paginasi cursor
  // (berhenti di chunk pertama yang ketemu = timeline lama hilang diam-diam).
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
        if (Number(topics[2]) === id) found.push({ name: topics[1], ms: topics[3], tx: ev.txHash, ledger: ev.ledger });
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

function roleOf(esc) {
  if (!wallet) return 'pengunjung (tanpa wallet)';
  if (wallet === esc.client) return 'klien';
  if (wallet === esc.freelancer) return 'freelancer';
  if (wallet === esc.arbiter) return 'arbiter';
  return 'pihak ketiga (hanya fallback/TTL permissionless)';
}
function renderDetail() {
  if (!current) return;
  const { id, esc, milestones, terms, termsOk, termsHashOk, ttl, ttlError, events, eventsNote } = current;
  const sym = tokenSymbol(esc.token), now = Math.floor(Date.now() / 1000);
  const released = milestones.reduce((a, m) => a + m.released_to_freelancer, 0n);
  const refunded = milestones.reduce((a, m) => a + m.refunded_to_client, 0n);
  let h = '';
  if (esc.status === 'Created') h += `<p class="warn">⏳ Menunggu freelancer menerima syarat — dana belum bergerak dan klien belum bisa fund.</p>`;
  if (esc.token === USDC_SAC) h += `<p class="warn">Token USDC testnet: terbukti end-to-end di escrow #6 (2 USDC cair); trustline kedua pihak wajib (di-preflight sebelum accept/fund/pencairan).</p>`;
  h += `<dl class="kv">
    <dt>Status escrow</dt><dd><span class="badge ${esc.status === 'Completed' ? 'ok' : esc.status === 'Cancelled' ? 'bad' : 'warn'}">${escHtml(esc.status)}</span> · peran wallet Anda: <strong>${roleOf(esc)}</strong></dd>
    <dt>Klien</dt><dd>${acctLink(esc.client)}</dd>
    <dt>Freelancer</dt><dd>${acctLink(esc.freelancer)}</dd>
    <dt>Arbiter (apa adanya)</dt><dd>${acctLink(esc.arbiter)}<br><span class="warn">⚠️ Bila arbiter ini bukan akun yang dikenal kedua pihak, jangan accept/fund.</span></dd>
    <dt>Token</dt><dd>${sym} · SAC <code>${escHtml(esc.token)}</code></dd>
    <dt>Total</dt><dd>${fmtAmount(esc.total, sym)} · tercair ke freelancer ${fmtAmount(released, sym)} · kembali ke klien ${fmtAmount(refunded, sym)}</dd>
    <dt>Dibuat / diterima</dt><dd>${fmtTime(esc.created_at)} / ${fmtTime(esc.accepted_at)}</dd>
    <dt>Terms hash on-chain</dt><dd><code>${escHtml(esc.terms_hash)}</code></dd>
    <dt>Explorer kontrak</dt><dd><a href="${EXPLORER}/contract/${CONTRACT_ID}" target="_blank" rel="noopener">${CONTRACT_ID}</a> (ID verifikasi, bukan tujuan transfer manual)</dd>
  </dl>`;
  if (terms) {
    h += `<h3>Syarat dari link ${termsOk ? '<span class="badge ok">✓ hash cocok + isi syarat sama persis dengan state on-chain</span>'
      : termsHashOk ? '<span class="badge bad">✗ hash cocok TAPI isi syarat BEDA dari state on-chain (pihak/token/nominal/deadline/review) — accept dinonaktifkan, jangan lanjut</span>'
      : '<span class="badge bad">✗ hash TIDAK cocok — accept dinonaktifkan</span>'}</h3>
      <p><strong>${escHtml(terms.title)}</strong><br>${escHtml(terms.description)}</p>`;
  } else if (esc.status === 'Created') {
    h += `<p class="warn">Syarat lengkap tidak ada di link ini, jadi hash syarat tidak bisa diverifikasi — tombol accept dinonaktifkan. Minta link lengkap (<code>?escrow=${id}#terms=…</code>) dari klien.</p>`;
  }
  h += DISCLOSURE_HTML;
  // aksi tingkat escrow
  const acts = [];
  const firstDeadlinePassed = milestones.length && now >= Number(milestones[0].deadline);
  if (esc.status === 'Created' && wallet === esc.freelancer)
    acts.push(`<button data-act="accept_escrow" ${termsOk && !firstDeadlinePassed ? '' : 'disabled'}>Accept syarat on-chain</button>${firstDeadlinePassed ? '<div class="hint">Deadline milestone pertama sudah lewat — kontrak menolak accept.</div>' : ''}`);
  if (esc.status === 'Accepted' && wallet === esc.client)
    acts.push(`<button data-act="fund_escrow" ${firstDeadlinePassed ? 'disabled' : ''}>Fund ${fmtAmount(esc.total, sym)} ke escrow</button>${firstDeadlinePassed ? '<div class="hint">Deadline milestone pertama sudah lewat — kontrak menolak fund.</div>' : ''}`);
  const anySubmitted = milestones.some(m => m.status === 'Submitted' || m.status === 'Disputed');
  if ((esc.status === 'Created' || esc.status === 'Accepted' || (esc.status === 'Funded' && !anySubmitted)) && wallet === esc.client)
    acts.push(`<button class="secondary" data-act="cancel_escrow">Cancel escrow${esc.status === 'Funded' ? ' (Pending tersisa kembali)' : ' (pra-dana, tanpa transfer)'}</button>`);
  if (esc.status === 'Funded' && anySubmitted && wallet === esc.client)
    h += `<p class="hint">Cancel sepihak tidak tersedia: ada milestone Submitted/Disputed — selesaikan per milestone/dispute.</p>`;
  if (acts.length) h += `<div class="actions">${acts.join('')}</div>`;
  // TTL keeper
  if (ttlError) h += `<p class="warn">⚠️ Status TTL/event gagal dibaca (${escHtml(ttlError)}) — jangan anggap data escrow aman dari arsip; muat ulang.</p>`;
  if (ttl && ttl.missing) h += `<p class="warn">⚠️ ${ttl.missing} entri data escrow tidak ditemukan di RPC (mungkin terarsip) — TTL tidak bisa diklaim sehat.</p>`;
  else if (ttl) {
    const days = (ttl.remaining * 5 / 86400).toFixed(1);
    const canExtend = ttl.remaining < TTL_THRESHOLD_LEDGERS;
    h += `<p class="hint">TTL data escrow: sisa ~${ttl.remaining.toLocaleString('id-ID')} ledger (~${days} hari) sampai ledger ${ttl.minLiveUntil.toLocaleString('id-ID')}.
      Escrow berdeadline &gt;60 hari butuh kunjungan/keeper berkala; pembayar rent = pemanggil extend.
      ${canExtend ? '<strong class="warn">Di bawah ambang 518.400 ledger — perpanjang sekarang.</strong>'
        : 'Kontrak hanya memperpanjang bila sisa &lt;518.400 ledger (~30 hari), jadi tombol aktif saat itu.'}
      <button class="secondary" data-act="extend_escrow_ttl" ${wallet && canExtend ? '' : 'disabled'}>Perpanjang TTL (permissionless${wallet ? '' : ', butuh wallet untuk fee/rent'})</button></p>`;
  }
  // milestone + kuitansi akuntansi
  h += `<h3>Milestone &amp; akuntansi (state persisten)</h3><table><tr><th>#</th><th>Nominal</th><th>Deadline</th><th>Review</th><th>Status</th><th>Cair / kembali</th><th>Bukti &amp; waktu</th><th>Aksi</th></tr>`;
  milestones.forEach((m, i) => {
    const reviewEnd = Number(m.submitted_at) + Number(m.review_window);
    const disputeEnd = Number(m.disputed_at) + DISPUTE_WINDOW;
    let timing = '';
    if (m.status === 'Submitted') timing = `<br>review berakhir ${fmtTime(reviewEnd)}`;
    if (m.status === 'Disputed') timing = `<br>deadline putusan ${fmtTime(disputeEnd)}, sesudah itu fallback 50/50`;
    const btns = milestoneActions(esc, m, i, wallet, now).map(a =>
      `<button data-act="${a.fn}" data-ms="${i}" ${a.enabled ? '' : 'disabled'} title="${escHtml(a.reason || '')}">${a.label}</button>${a.reason ? `<div class="hint">${escHtml(a.reason)}</div>` : ''}`).join('');
    h += `<tr><td>${i}${terms && terms.milestones[i] ? '<br>' + escHtml(terms.milestones[i].title) : ''}</td>
      <td>${fmtAmount(m.amount, sym)}</td><td>${fmtTime(m.deadline)}</td>
      <td>${Number(m.review_window) === 60 ? '<span class="badge warn">60 dtk DEMO</span>' : (Number(m.review_window) / 3600) + ' jam'}</td>
      <td><span class="badge ${['Released', 'Resolved'].includes(m.status) ? 'ok' : ['Refunded', 'Cancelled'].includes(m.status) ? 'bad' : 'warn'}">${m.status}</span></td>
      <td>${fmtAmount(m.released_to_freelancer, sym)} / ${fmtAmount(m.refunded_to_client, sym)}</td>
      <td>${m.proof_hash ? 'proof <code>' + escHtml(m.proof_hash.slice(0, 16)) + '…</code>' : '—'}<br>submit ${fmtTime(m.submitted_at)}${m.disputed_at ? '<br>dispute ' + fmtTime(m.disputed_at) : ''}${timing}</td>
      <td>${btns || '<span class="hint">—</span>'}</td></tr>`;
  });
  h += `</table>`;
  // timeline dari state + event pelengkap
  h += `<h3>Timeline / event (pelengkap; kuitansi utama = state di atas)</h3>`;
  if (events === null) h += `<p class="hint">Memuat event RPC…</p>`;
  else if (!events.length) h += `<p class="hint">Event tidak ditemukan dalam retensi RPC (~7 hari) — kuitansi tetap utuh dari state persisten di atas.</p>`;
  else h += `<ul class="timeline">${events.map(e => `<li><strong>${escHtml(e.name)}</strong>${e.ms !== undefined && e.ms !== null ? ' milestone ' + escHtml(e.ms) : ''} · ledger ${escHtml(e.ledger)} · <a href="${EXPLORER}/tx/${escHtml(e.tx)}" target="_blank" rel="noopener">tx ${escHtml(String(e.tx).slice(0, 12))}…</a></li>`).join('')}</ul>`;
  if (eventsNote) h += `<p class="hint">⚠️ ${escHtml(eventsNote)}; kuitansi utama tetap state persisten di atas.</p>`;
  h += `<div class="actions"><button class="secondary" data-act="reload">↻ Baca ulang dari rantai</button></div>`;
  $('detail-body').innerHTML = h;
  $('detail-body').querySelectorAll('[data-act]').forEach(b =>
    b.addEventListener('click', () => doAction(b.dataset.act, b.dataset.ms).catch(async e => {
      toast(translateError(e));
      if (current && b.dataset.act !== 'reload')
        loadEscrow(current.id, current.terms ? canonicalTerms(current.terms) : null).catch(() => {});
    })));
}

async function doAction(fn, msIdx) {
  if (busy) throw new Error('Transaksi sebelumnya masih berjalan — tunggu konfirmasi.');
  busy = true;
  try { return await doActionInner(fn, msIdx); } finally { busy = false; }
}
async function doActionInner(fn, msIdx) {
  const { id, esc, milestones } = current;
  if (fn === 'reload') { await loadEscrow(id, current.terms ? canonicalTerms(current.terms) : null); toast('State dibaca ulang dari rantai.'); return; }
  toast('Menyiapkan transaksi…');
  let args;
  if (fn === 'accept_escrow') {
    await requireAllowlist();
    if (!current.termsOk) throw new Error('Hash syarat belum terverifikasi cocok — accept ditolak di UI.');
    await preflightToken(esc);
    args = [u64Sc(id), addrSc(wallet), bytesSc(esc.terms_hash)];
  } else if (fn === 'fund_escrow') {
    await requireAllowlist();
    await preflightToken(esc, { balanceFor: esc.client, minStroops: esc.total });
    if (!confirm(`Fund ${fmtAmount(esc.total, tokenSymbol(esc.token))} dari wallet Anda ke escrow #${id}? Dana terkunci di kontrak sampai milestone cair/refund/resolve.`)) return;
    args = [u64Sc(id), addrSc(wallet)];
  } else if (fn === 'cancel_escrow') {
    if (esc.status === 'Funded') await preflightToken(esc, { includeClientRefund: true });
    if (!confirm('Cancel escrow ini? ' + (esc.status === 'Funded'
      ? 'Milestone Pending tersisa kembali ke klien; yang sudah terminal tidak disentuh.'
      : 'Pra-dana: tidak ada transfer.'))) return;
    args = [u64Sc(id), addrSc(wallet)];
  } else if (fn === 'extend_escrow_ttl') {
    if (!confirm('Perpanjang TTL data escrow? Fee + rent dibayar wallet Anda (permissionless, tidak mengubah dana/status).')) return;
    args = [u64Sc(id)];
  } else if (fn === 'claim_dispute_fallback') {
    await preflightToken(esc, { includeClientRefund: true });
    args = [u64Sc(id), u32Sc(msIdx)];
  } else if (fn === 'submit_milestone') {
    const proof = prompt('Isi/link bukti kerja (hanya hash SHA-256 terikat escrow+milestone yang naik on-chain), atau tempel hash 64 hex:');
    if (!proof) return;
    const hex = /^[0-9a-fA-F]{64}$/.test(proof.trim()) ? proof.trim().toLowerCase()
      : await sha256Hex(`TitipTuntas proof|escrow=${id}|milestone=${msIdx}|${proof}`);
    args = [u64Sc(id), u32Sc(msIdx), addrSc(wallet), bytesSc(hex)];
  } else if (fn === 'resolve_dispute') {
    const pct = prompt('Persentase untuk freelancer (0–100, boleh desimal 2 angka):', '70');
    if (pct === null) return;
    const pm = String(pct).trim().match(/^(\d{1,3})(?:[.,](\d{1,2}))?$/);
    if (!pm) throw new Error('Persentase harus angka 0–100 (maks 2 desimal), tanpa teks lain.');
    const bps = Number(pm[1]) * 100 + Number((pm[2] || '0').padEnd(2, '0'));
    if (!(bps >= 0 && bps <= 10000)) throw new Error('Persentase harus 0–100.');
    await preflightToken(esc, { includeClientRefund: true });
    const m = milestones[msIdx];
    if (!confirm(`Putusan: freelancer ${fmtAmount(m.amount * BigInt(bps) / 10000n, tokenSymbol(esc.token))}, klien ${fmtAmount(m.amount - m.amount * BigInt(bps) / 10000n, tokenSymbol(esc.token))} (sisa pembulatan ke klien). Lanjut?`)) return;
    args = [u64Sc(id), u32Sc(msIdx), addrSc(wallet), u32Sc(bps)];
  } else { // approve / claim_timeout / dispute / refund_expired
    if (['approve_milestone', 'claim_timeout', 'refund_expired'].includes(fn))
      await preflightToken(esc, { includeClientRefund: fn === 'refund_expired' });
    args = [u64Sc(id), u32Sc(msIdx), addrSc(wallet)];
  }
  const { hash } = await invoke(fn, args);
  toast(`✓ ${fn} terkonfirmasi. Tx ${hash} — ${EXPLORER}/tx/${hash}`);
  await loadEscrow(id, current.terms ? canonicalTerms(current.terms) : null);
}

/* ---------- create form ---------- */
function msRow(i) {
  const d = new Date(Date.now() + 7 * 864e5); d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return `<div class="ms-row"><strong>Milestone ${i + 1}</strong>
    <div class="ms-grid">
      <label>Judul <input class="ms-title" maxlength="80" placeholder="mis. Desain awal"></label>
      <label>Nominal (7 desimal) <input class="ms-amount" inputmode="decimal" placeholder="1.5" required></label>
      <label>Deadline <input class="ms-deadline" type="datetime-local" value="${d.toISOString().slice(0, 16)}" required></label>
      <label>Jendela review <select class="ms-review">
        <option value="259200" selected>72 jam (default produksi)</option>
        <option value="86400">24 jam</option><option value="604800">7 hari</option>
        <option value="60">60 detik — MODE DEMO saja</option></select></label>
    </div>
    <button type="button" class="secondary ms-remove">Hapus milestone</button></div>`;
}
function refreshCreateTotal() {
  let total = 0n, ok = true;
  document.querySelectorAll('.ms-amount').forEach(inp => {
    try { total += parseAmount7(inp.value || '0'); } catch (_) { ok = false; }
  });
  $('create-total').textContent = 'Total: ' + (ok ? fmtAmount(total, $('f-token').value) : '—');
}
function addMilestoneRow() {
  const rows = $('milestone-rows');
  if (rows.children.length >= 20) { toast('Maksimal 20 milestone.'); return; }
  rows.insertAdjacentHTML('beforeend', msRow(rows.children.length));
  rows.querySelectorAll('.ms-remove').forEach(b => b.onclick = () => {
    if (rows.children.length <= 1) return toast('Minimal 1 milestone.');
    b.closest('.ms-row').remove(); refreshCreateTotal();
  });
  rows.querySelectorAll('.ms-amount').forEach(i => i.oninput = refreshCreateTotal);
  refreshCreateTotal();
}
async function createEscrow(ev) {
  ev.preventDefault(); toast('');
  if (busy) throw new Error('Transaksi sebelumnya masih berjalan — tunggu konfirmasi.');
  busy = true;
  try { return await createEscrowInner(); } finally { busy = false; }
}
async function createEscrowInner() {
  if (!wallet) throw new Error('Hubungkan Freighter (testnet) sebagai klien dulu.');
  await requireAllowlist();
  const freelancer = $('f-freelancer').value.trim(), arbiter = $('f-arbiter').value.trim();
  const symbol = $('f-token').value, token = symbol === 'XLM' ? XLM_SAC : USDC_SAC;
  validateParties(wallet, freelancer, arbiter, token);
  const now = Math.floor(Date.now() / 1000);
  const milestones = [...document.querySelectorAll('.ms-row')].map((row, i) => {
    const amount = parseAmount7(row.querySelector('.ms-amount').value);
    const deadline = Math.floor(new Date(row.querySelector('.ms-deadline').value).getTime() / 1000);
    if (!(deadline > now && deadline <= now + 15552000)) throw new Error(`Deadline milestone ${i + 1} harus di masa depan dan ≤180 hari.`);
    return { title: row.querySelector('.ms-title').value.trim(), amount: amount.toString(),
      deadline, review_window: Number(row.querySelector('.ms-review').value) };
  });
  for (let i = 1; i < milestones.length; i++)
    if (milestones[i].deadline < milestones[i - 1].deadline)
      throw new Error('Deadline milestone tidak boleh menurun antar-milestone.');
  if (!$('f-title').value.trim()) throw new Error('Judul proyek wajib diisi.');
  const terms = { title: $('f-title').value.trim(), description: $('f-desc').value.trim(),
    client: wallet, freelancer, arbiter, token, tokenSymbol: symbol, milestones };
  if (symbol === 'USDC') await preflightUsdc([['Klien', wallet], ['Freelancer', freelancer]], wallet,
    milestones.reduce((a, m) => a + BigInt(m.amount), 0n));
  const termsText = canonicalTerms(terms);
  const termsHash = await sha256Hex(termsText);
  const msSc = S.xdr.ScVal.scvVec(milestones.map(m => S.xdr.ScVal.scvMap([
    new S.xdr.ScMapEntry({ key: S.xdr.ScVal.scvSymbol('amount'), val: S.nativeToScVal(BigInt(m.amount), { type: 'i128' }) }),
    new S.xdr.ScMapEntry({ key: S.xdr.ScVal.scvSymbol('deadline'), val: u64Sc(m.deadline) }),
    new S.xdr.ScMapEntry({ key: S.xdr.ScVal.scvSymbol('review_window'), val: u64Sc(m.review_window) }),
  ])));
  const { hash, retval } = await invoke('create_escrow',
    [addrSc(wallet), addrSc(freelancer), addrSc(arbiter), addrSc(token), bytesSc(termsHash), msSc]);
  const id = retval !== null && retval !== undefined ? Number(retval)
    : Number(await readCall('escrow_count', [])) - 1;
  const link = `${location.origin}${location.pathname}?escrow=${id}#terms=${b64urlEncode(termsText)}`;
  $('create-result').innerHTML = `<p>✓ Escrow #${id} dibuat. Tx <a href="${EXPLORER}/tx/${hash}" target="_blank" rel="noopener">${hash.slice(0, 12)}…</a></p>
    <p>Kirim link ini ke freelancer (WhatsApp/Telegram). Ia meninjau syarat, verifikasi hash, lalu accept; sesudah itu Anda bisa fund.</p>
    <input readonly id="created-link" value="${escHtml(link)}">
    <div class="actions"><button type="button" id="btn-copy-link">Salin link</button>
    <button type="button" class="secondary" id="btn-open-created">Buka escrow #${id}</button></div>`;
  $('created-link').onclick = e => e.target.select();
  $('btn-copy-link').onclick = () => navigator.clipboard.writeText(link)
    .then(() => toast('Link tersalin.')).catch(() => toast('Gagal menyalin otomatis — salin manual dari kolom link.'));
  $('btn-open-created').onclick = () => loadEscrow(id, termsText).catch(e => toast(translateError(e)));
}

/* ---------- init ---------- */
$('contract-id').textContent = CONTRACT_ID;
$('contract-explorer').href = `${EXPLORER}/contract/${CONTRACT_ID}`;
$('disclosure-create').innerHTML = DISCLOSURE_HTML;
$('btn-connect').addEventListener('click', connectWallet);
document.querySelectorAll('.demo-btn').forEach(b => b.addEventListener('click', () =>
  loadEscrow(Number(b.dataset.escrow)).catch(e => toast(translateError(e)))));
$('btn-open').addEventListener('click', () => {
  const id = Number($('open-id').value);
  if (!Number.isInteger(id) || id < 0) return toast('ID escrow tidak valid.');
  loadEscrow(id).catch(e => toast(translateError(e)));
});
$('btn-add-ms').addEventListener('click', addMilestoneRow);
$('f-token').addEventListener('change', refreshCreateTotal);
$('create-form').addEventListener('submit', ev => createEscrow(ev).catch(e => toast(translateError(e))));
addMilestoneRow();
verifyAllowlist();
const params = new URLSearchParams(location.search);
const hashParams = new URLSearchParams(location.hash.replace(/^#/, ''));
if (params.get('escrow') !== null) {
  let termsText = null;
  try { if (hashParams.get('terms')) termsText = b64urlDecode(hashParams.get('terms')); } catch (_) {}
  loadEscrow(Number(params.get('escrow')), termsText).catch(e => toast(translateError(e)));
} else {
  loadEscrow(0).catch(e => toast('Demo escrow 0 gagal dimuat: ' + translateError(e)));
}
}
