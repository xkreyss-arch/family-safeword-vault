#!/usr/bin/env node
// Kabar untuk penjaga — watcher notifikasi Family SafeWord Vault (testnet).
//
// Program kecil zero-dependency (Node >= 18, hanya fetch bawaan) yang
// dijalankan keluarga sendiri: membaca keadaan brankas dari RPC publik
// Soroban testnet, mendeteksi perubahan permintaan pencairan, lalu
// mengirim kabar bahasa manusia ke webhook generik dan/atau bot
// Telegram milik keluarga sendiri.
//
// Jujur soal batas: ini BUKAN push bawaan. Kabar hanya terkirim selama
// program ini jalan di mesin keluarga. Token bot dan alamat webhook
// hanya dibaca dari environment/file lokal gitignored, tidak pernah
// dicetak, dan tidak pernah masuk repo. Pesan tidak bisa menyetujui
// apa pun — setuju/batalkan tetap di halaman brankas + Freighter.
// Desain + batas klaim lengkap: docs/notifikasi-guardian.md
//
// Pakai:
//   node scripts/guardian-notify.mjs --once --dry-run     # lihat, tanpa kirim
//   GUARDIAN_VAULT_ID=0 GUARDIAN_WEBHOOK_URL=https://… \
//   GUARDIAN_TELEGRAM_BOT_TOKEN=… GUARDIAN_TELEGRAM_CHAT_ID=… \
//     node scripts/guardian-notify.mjs                    # jalan terus
//   node scripts/guardian-notify.mjs --test-message       # satu pesan uji

import { readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const DEFAULT_CONTRACT_ID = 'CD6NFUI6NXKPTKR5XCIKQRS3RLK57JQZHF4RUPEX6VQ6MT6HJG5CM7ZD'; // v3 testnet
const DEFAULT_RPC_URL = 'https://soroban-testnet.stellar.org';
const DEFAULT_FRONTEND_URL = 'https://xkreyss-arch.github.io/family-safeword-vault/';
const XLM_SAC = 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC';
const USDC_SAC = 'CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA';
const APPROVALS_REQUIRED = 2;

/* ---------------- StrKey + XDR mini (cukup untuk baca contract data) ---------------- */
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function base32Decode(s) {
  let bits = 0, value = 0; const out = [];
  for (const ch of s.replace(/=+$/, '')) {
    const idx = B32.indexOf(ch);
    if (idx < 0) throw new Error(`Karakter StrKey tidak valid: ${ch}`);
    value = (value << 5) | idx; bits += 5;
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 0xff); bits -= 8; }
  }
  return Buffer.from(out);
}
function base32Encode(buf) {
  let bits = 0, value = 0, out = '';
  for (const b of buf) {
    value = (value << 8) | b; bits += 8;
    while (bits >= 5) { out += B32[(value >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}
function crc16(buf) { // XMODEM, seperti StrKey Stellar
  let crc = 0;
  for (const b of buf) {
    crc ^= b << 8;
    for (let i = 0; i < 8; i++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc;
}
export function strKeyDecode(s) {
  const raw = base32Decode(String(s).trim());
  if (raw.length !== 35) throw new Error('StrKey harus 56 karakter (35 byte).');
  const body = raw.subarray(0, 33);
  const given = raw[33] | (raw[34] << 8);
  if (crc16(body) !== given) throw new Error('Checksum StrKey tidak cocok — alamat salah ketik?');
  return { version: raw[0], payload: Buffer.from(raw.subarray(1, 33)) };
}
export function strKeyEncode(version, payload) {
  const body = Buffer.concat([Buffer.from([version]), payload]);
  const crc = crc16(body);
  return base32Encode(Buffer.concat([body, Buffer.from([crc & 0xff, crc >> 8])]));
}

class Reader {
  constructor(buf) { this.buf = buf; this.off = 0; }
  need(n) { if (this.off + n > this.buf.length) throw new Error('XDR terpotong/tidak lengkap.'); }
  i32() { this.need(4); const v = this.buf.readInt32BE(this.off); this.off += 4; return v; }
  u32() { this.need(4); const v = this.buf.readUInt32BE(this.off); this.off += 4; return v; }
  u64() { this.need(8); const v = this.buf.readBigUInt64BE(this.off); this.off += 8; return v; }
  i64() { this.need(8); const v = this.buf.readBigInt64BE(this.off); this.off += 8; return v; }
  bytes(n) { this.need(n); const v = Buffer.from(this.buf.subarray(this.off, this.off + n)); this.off += n; return v; }
  varBytes() { const n = this.u32(); const v = this.bytes(n); const pad = (4 - (n % 4)) % 4; this.bytes(pad); return v; }
  address() {
    const type = this.i32();
    if (type === 0) { // akun G…: AccountID = PublicKey union (jenis 0 = ed25519)
      const pkType = this.i32();
      if (pkType !== 0) throw new Error(`Jenis kunci publik tidak didukung watcher: ${pkType}`);
      return strKeyEncode(48, this.bytes(32));
    }
    if (type === 1) return strKeyEncode(16, this.bytes(32)); // kontrak C…
    throw new Error(`Jenis alamat XDR tidak didukung watcher: ${type}`);
  }
}
// ScVal -> JS: map=objek, vec=array, alamat=StrKey, i128/u128/u64=BigInt,
// enum unit Soroban = [ "Pending" ], Option kosong = null.
export function decodeScVal(r) {
  const at = r.off;
  const type = r.i32();
  try { return decodeScValBody(r, type); }
  catch (e) { throw new Error(`${e.message} (ScVal jenis ${type} di offset ${at})`); }
}
function decodeScValBody(r, type) {
  switch (type) {
    case 0: return r.i32() !== 0;                    // bool
    case 1: return null;                             // void / Option kosong
    case 3: return r.u32();                          // u32
    case 4: return r.i32();                          // i32
    case 5: return r.u64();                          // u64
    case 6: return r.i64();                          // i64
    case 7: case 8: return r.u64();                  // timepoint/duration
    case 9: { const hi = r.u64(), lo = r.u64(); return (hi << 64n) | lo; }   // u128
    case 10: { const hi = r.i64(), lo = r.u64(); return (hi << 64n) | lo; }  // i128
    case 13: return r.varBytes().toString('hex');    // bytes
    case 14: case 15: return r.varBytes().toString('utf8'); // string/symbol
    case 16: {                                       // vec (Option: bool hadir)
      if (r.i32() === 0) return null;
      const n = r.u32(); if (n > 10000) throw new Error('Vec XDR terlalu besar.');
      return Array.from({ length: n }, () => decodeScVal(r));
    }
    case 17: {                                       // map
      if (r.i32() === 0) return null;
      const n = r.u32(); if (n > 10000) throw new Error('Map XDR terlalu besar.');
      const obj = {};
      for (let i = 0; i < n; i++) { const k = decodeScVal(r); obj[String(k)] = decodeScVal(r); }
      return obj;
    }
    case 18: return r.address();                     // address
    default: throw new Error(`Jenis ScVal XDR tidak didukung watcher: ${type}`);
  }
}
function wI32(parts, v) { const b = Buffer.alloc(4); b.writeInt32BE(v); parts.push(b); }
function wU32(parts, v) { const b = Buffer.alloc(4); b.writeUInt32BE(v); parts.push(b); }
function wU64(parts, v) { const b = Buffer.alloc(8); b.writeBigUInt64BE(BigInt(v)); parts.push(b); }
function wSymbol(parts, s) {
  wI32(parts, 15); const data = Buffer.from(s, 'utf8'); wU32(parts, data.length);
  parts.push(data); const pad = (4 - (data.length % 4)) % 4; if (pad) parts.push(Buffer.alloc(pad));
}
// LedgerKey contractData persisten untuk DataKey::Vault(id) / Request(id, i),
// pola kunci yang sama dengan probe TTL di docs/family.js.
export function encodeLedgerKey(contractId, parts) {
  const { version, payload } = strKeyDecode(contractId);
  if (version !== 16) throw new Error('ID kontrak harus diawali C (StrKey kontrak).');
  const out = [];
  wI32(out, 6);            // LedgerEntryType CONTRACT_DATA
  wI32(out, 1);            // SCAddressType CONTRACT
  out.push(payload);
  wI32(out, 16); wI32(out, 1); wU32(out, parts.length); // scvVec([symbol, u64…])
  wSymbol(out, parts[0]);
  for (const p of parts.slice(1)) { wI32(out, 5); wU64(out, p); } // scvU64
  wI32(out, 1);            // durability PERSISTENT
  return Buffer.concat(out).toString('base64');
}
function decodeLedgerEntry(xdrB64) {
  const r = new Reader(Buffer.from(xdrB64, 'base64'));
  // RPC getLedgerEntries mengembalikan LedgerEntryData langsung
  // (jenis 6 di depan); bentuk LedgerEntry penuh diawali
  // lastModifiedLedgerSeq. Terima dua-duanya.
  let dataType = r.i32();
  if (dataType !== 6) dataType = r.i32();
  if (dataType !== 6) throw new Error(`Entri ledger bukan contract data (jenis ${dataType}).`);
  r.i32();                                   // ContractDataEntry ext
  r.address();                               // kontrak pemilik
  const key = decodeScVal(r);                // ["Vault", id] / ["Request", id, i]
  r.i32();                                   // durability
  const val = decodeScVal(r);
  return { key, val };
}

/* ---------------- konfigurasi (env > file lokal; rahasia tidak dicetak) ---------------- */
function parseArgs(argv) {
  const args = { once: false, dryRun: false, testMessage: false, config: null, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--once') args.once = true;
    else if (a === '--dry-run') args.dryRun = true;
    else if (a === '--test-message') args.testMessage = true;
    else if (a === '--config') args.config = argv[++i];
    else if (a === '--help' || a === '-h') args.help = true;
    else throw new Error(`Argumen tidak dikenal: ${a} (lihat --help)`);
  }
  return args;
}
function checkUrl(raw, label) {
  let u;
  try { u = new URL(raw); } catch { throw new Error(`${label} bukan URL valid.`); }
  const local = ['localhost', '127.0.0.1', '::1'].includes(u.hostname);
  if (u.protocol !== 'https:' && !(local && u.protocol === 'http:'))
    throw new Error(`${label} wajib HTTPS (http hanya untuk localhost uji lokal).`);
  return u;
}
function loadConfig(args) {
  let fileCfg = {};
  const configPath = args.config || process.env.GUARDIAN_CONFIG || null;
  if (configPath) {
    if (!existsSync(configPath)) throw new Error(`File konfigurasi tidak ditemukan: ${configPath}`);
    fileCfg = JSON.parse(readFileSync(configPath, 'utf8'));
  }
  const get = (name, dflt = '') => process.env[name] ?? fileCfg[name] ?? dflt;
  const vaultId = Number(get('GUARDIAN_VAULT_ID', '0'));
  if (!Number.isSafeInteger(vaultId) || vaultId < 0)
    throw new Error('GUARDIAN_VAULT_ID harus bilangan bulat >= 0.');
  const pollSecs = Math.max(10, Number(get('GUARDIAN_POLL_SECS', '30')) || 30);
  const webhookUrl = String(get('GUARDIAN_WEBHOOK_URL') || '');
  const telegramToken = String(get('GUARDIAN_TELEGRAM_BOT_TOKEN') || '');
  const telegramChatId = String(get('GUARDIAN_TELEGRAM_CHAT_ID') || '');
  const telegramApiBase = String(get('GUARDIAN_TELEGRAM_API_BASE', 'https://api.telegram.org')).replace(/\/$/, '');
  if (webhookUrl) checkUrl(webhookUrl, 'GUARDIAN_WEBHOOK_URL');
  if (telegramToken || telegramChatId) {
    if (!telegramToken || !telegramChatId)
      throw new Error('Telegram butuh GUARDIAN_TELEGRAM_BOT_TOKEN dan GUARDIAN_TELEGRAM_CHAT_ID dua-duanya.');
    checkUrl(telegramApiBase, 'GUARDIAN_TELEGRAM_API_BASE');
  }
  const frontendBase = String(get('GUARDIAN_FRONTEND_URL', DEFAULT_FRONTEND_URL));
  checkUrl(frontendBase, 'GUARDIAN_FRONTEND_URL');
  return {
    vaultId, pollSecs, webhookUrl, telegramToken, telegramChatId, telegramApiBase,
    contractId: String(get('GUARDIAN_CONTRACT_ID', DEFAULT_CONTRACT_ID)),
    rpcUrl: String(get('GUARDIAN_RPC_URL', DEFAULT_RPC_URL)),
    frontendUrl: `${frontendBase}${frontendBase.includes('?') ? '&' : '?'}vault=${vaultId}`,
    stateFile: String(get('GUARDIAN_STATE_FILE', '.guardian-notify-state.json')),
    timeZone: String(get('GUARDIAN_TIMEZONE', 'Asia/Jakarta')),
  };
}
const redactHost = (raw) => { try { return new URL(raw).host; } catch { return '(tidak valid)'; } };

/* ---------------- baca keadaan brankas dari RPC ---------------- */
async function rpc(cfg, method, params) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(cfg.rpcUrl, {
      method: 'POST', signal: ctrl.signal,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    });
    if (!res.ok) throw new Error(`RPC HTTP ${res.status}`);
    const body = await res.json();
    if (body.error) throw new Error(`RPC menolak: ${body.error.message || JSON.stringify(body.error)}`);
    return body.result;
  } finally { clearTimeout(timer); }
}
async function readEntries(cfg, keyPartsList) {
  const keys = keyPartsList.map(p => encodeLedgerKey(cfg.contractId, p));
  const result = await rpc(cfg, 'getLedgerEntries', { keys });
  const byKey = new Map();
  for (const e of (result.entries || [])) {
    const { key, val } = decodeLedgerEntry(e.xdr);
    byKey.set(JSON.stringify(key, (_, v) => typeof v === 'bigint' ? Number(v) : v), val);
  }
  return { byKey, latestLedger: result.latestLedger };
}
const num = (v) => typeof v === 'bigint' ? Number(v) : Number(v || 0);
export async function readVaultSnapshot(cfg) {
  const first = await readEntries(cfg, [['Vault', cfg.vaultId]]);
  const vault = first.byKey.get(JSON.stringify(['Vault', cfg.vaultId]));
  if (!vault) throw new Error(`Brankas nomor ${cfg.vaultId} tidak ditemukan di kontrak ini (atau datanya terarsip).`);
  const requestCount = num(vault.request_count);
  if (!(requestCount >= 0 && requestCount <= 1000)) throw new Error('Jumlah permintaan di luar kewajaran — data tidak dipercaya.');
  let requests = [];
  if (requestCount > 0) {
    const parts = Array.from({ length: requestCount }, (_, i) => ['Request', cfg.vaultId, i]);
    const got = await readEntries(cfg, parts);
    requests = parts.map((_, i) => {
      const r = got.byKey.get(JSON.stringify(['Request', cfg.vaultId, i]));
      if (!r) throw new Error(`Permintaan nomor ${i} tidak ditemukan padahal terhitung di brankas.`);
      return {
        id: i,
        status: Array.isArray(r.status) ? r.status[0] : String(r.status),
        amount: String(r.amount), requester: r.requester, recipient: r.recipient,
        approvals: r.approvals || [], executeAfter: num(r.execute_after),
        expiresAt: num(r.expires_at), createdAt: num(r.created_at),
        vetoedBy: r.vetoed_by || null,
      };
    });
  }
  return {
    vaultId: cfg.vaultId, latestLedger: first.latestLedger,
    balance: String(vault.balance), token: vault.token,
    guardians: vault.guardians || [], demoMode: !!vault.demo_mode,
    delaySecs: num(vault.delay_secs), requestCount,
    activeRequest: vault.active_request === null || vault.active_request === undefined
      ? null : num(vault.active_request),
    requests, readyNotified: [], savedAt: new Date().toISOString(),
  };
}

/* ---------------- deteksi perubahan ---------------- */
export function diffSnapshots(prev, curr, nowSecs) {
  const events = [];
  const prevById = new Map(((prev && prev.requests) || []).map(r => [r.id, r]));
  const readyNotified = new Set((prev && prev.readyNotified) || []);
  for (const req of curr.requests) {
    const before = prevById.get(req.id);
    const ready = req.status === 'Pending' && req.approvals.length >= APPROVALS_REQUIRED
      && nowSecs >= req.executeAfter;
    if (!before) {
      // Baseline pertama: riwayat lama yang sudah selesai tidak diumumkan;
      // permintaan yang masih menunggu tetap diumumkan (itulah gunanya).
      if (req.status === 'Pending') events.push({ type: 'request_pending', req });
      else if (prev) events.push({ type: `request_${req.status.toLowerCase()}`, req });
      if (ready) readyNotified.add(req.id);
      continue;
    }
    if (before.status === 'Pending' && req.status !== 'Pending') {
      events.push({ type: `request_${req.status.toLowerCase()}`, req });
    } else if (req.status === 'Pending' && req.approvals.length > before.approvals.length) {
      events.push({ type: 'request_approved', req });
    }
    if (ready && !readyNotified.has(req.id)) {
      events.push({ type: 'request_ready', req });
      readyNotified.add(req.id);
    }
  }
  curr.readyNotified = [...readyNotified];
  return events;
}

/* ---------------- pesan bahasa manusia ---------------- */
export function fmtAmount(stroops) {
  const n = BigInt(stroops); const neg = n < 0n; const a = neg ? -n : n;
  const whole = a / 10000000n, frac = String(a % 10000000n).padStart(7, '0').replace(/0+$/, '');
  return `${neg ? '-' : ''}${whole}${frac ? '.' + frac : ''}`;
}
export function humanDuration(secs) {
  const s = Math.max(0, Math.round(secs));
  if (s < 60) return `${s} detik`;
  if (s < 3600) return `${Math.ceil(s / 60)} menit`;
  if (s < 86400) { const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return m ? `${h} jam ${m} menit` : `${h} jam`; }
  const d = Math.floor(s / 86400), h = Math.round((s % 86400) / 3600);
  return h ? `${d} hari ${h} jam` : `${d} hari`;
}
const shortAddr = (a) => a && a.length > 10 ? `${a.slice(0, 4)}…${a.slice(-4)}` : String(a || '');
const tokenSymbol = (t) => t === XLM_SAC ? 'XLM' : t === USDC_SAC ? 'USDC' : 'token uji coba';
function fmtClock(cfg, secs) {
  try {
    return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: cfg.timeZone })
      .format(new Date(secs * 1000));
  } catch { return new Date(secs * 1000).toISOString(); }
}
export function formatMessage(cfg, snapshot, event, nowSecs) {
  const { type, req } = event;
  const amount = `${fmtAmount(req.amount)} ${tokenSymbol(snapshot.token)}`;
  const gi = snapshot.guardians.indexOf(req.requester);
  const who = gi >= 0 ? `Penjaga ${gi + 1}` : `dompet ${shortAddr(req.requester)}`;
  const head = {
    request_pending: 'Ada permintaan pencairan menunggu di brankas keluarga.',
    request_approved: 'Satu penjaga lagi menyetujui permintaan pencairan.',
    request_vetoed: 'Permintaan pencairan dibatalkan penjaga. Uang tetap aman di brankas.',
    request_executed: 'Permintaan pencairan sudah dicairkan.',
    request_expired: 'Permintaan pencairan kedaluwarsa dan tidak bisa dicairkan.',
    request_ready: 'Waktu tunggu selesai — permintaan siap dicairkan.',
    test: 'Pesan uji kabar penjaga. Tidak ada permintaan pencairan baru.',
  }[type] || 'Keadaan brankas keluarga berubah.';
  const lines = [head, '',
    `Jumlah: ${amount} (mode uji coba/testnet, bukan uang nyata)`,
    `Diminta oleh: ${who}`,
    `Penerima: ${shortAddr(req.recipient)}`,
    `Persetujuan penjaga: ${req.approvals.length} dari ${APPROVALS_REQUIRED} yang dibutuhkan`];
  if (req.status === 'Pending') {
    const left = req.executeAfter - nowSecs;
    lines.push(left > 0
      ? `Uang paling cepat bisa cair ${fmtClock(cfg, req.executeAfter)} (sekitar ${humanDuration(left)} lagi). Waktu tunggu tidak bisa dipotong.`
      : 'Waktu tunggu sudah selesai.');
    lines.push('', 'Yang perlu dilakukan penjaga:',
      '1. Telepon peminta lewat nomor lama yang sudah dikenal — bukan nomor dari pesan ini. Suara bisa dipalsukan.',
      '2. Buka halaman brankas, periksa jumlah dan penerima.',
      '3. Yakin: tekan Setujui. Ragu saja: tekan Batalkan — uang tetap aman.');
  } else if (type === 'request_vetoed' && req.vetoedBy) {
    const vi = snapshot.guardians.indexOf(req.vetoedBy);
    lines.push(`Dibatalkan oleh: ${vi >= 0 ? `Penjaga ${vi + 1}` : shortAddr(req.vetoedBy)}`);
  }
  lines.push('', `Buka brankas: ${cfg.frontendUrl}`);
  return lines.join('\n');
}

/* ---------------- pengiriman ---------------- */
async function postJson(url, payload, label) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(url, {
      method: 'POST', signal: ctrl.signal,
      headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload),
    });
    const text = await res.text().catch(() => '');
    if (!res.ok) throw new Error(`${label} HTTP ${res.status}: ${text.slice(0, 200)}`);
    return text;
  } finally { clearTimeout(timer); }
}
async function deliver(cfg, snapshot, event, text, dryRun) {
  const payload = {
    text, event: event.type, vault_id: cfg.vaultId, request_id: event.req.id,
    amount: fmtAmount(event.req.amount), token: tokenSymbol(snapshot.token),
    status: event.req.status, approvals: event.req.approvals.length,
    approvals_required: APPROVALS_REQUIRED, execute_after: event.req.executeAfter,
    url: cfg.frontendUrl, testnet: true, sent_at: new Date().toISOString(),
  };
  const channels = [];
  if (cfg.webhookUrl) channels.push('webhook');
  if (cfg.telegramToken) channels.push('telegram');
  if (dryRun) {
    console.log(`[dry-run] tidak dikirim. Saluran yang akan dipakai: ${channels.join(', ') || '(belum ada — hanya dicetak)'}`);
    console.log('--- pesan ---'); console.log(text); console.log('--- payload webhook (JSON) ---');
    console.log(JSON.stringify(payload, null, 2));
    if (cfg.telegramToken) {
      console.log('--- payload Telegram (token tidak dicetak) ---');
      console.log(JSON.stringify({ chat_id: `…${cfg.telegramChatId.slice(-3)}`, text, disable_web_page_preview: true }, null, 2));
    }
    return;
  }
  if (!channels.length) { console.log(text); console.log('(tidak ada webhook/Telegram diatur — pesan hanya dicetak di sini)'); return; }
  const failures = [];
  if (cfg.webhookUrl) {
    try { await postJson(cfg.webhookUrl, payload, 'Webhook'); console.log(`Webhook terkirim ke ${redactHost(cfg.webhookUrl)} (${event.type}, permintaan ${event.req.id}).`); }
    catch (e) { failures.push(e.message); }
  }
  if (cfg.telegramToken) {
    try {
      const out = await postJson(`${cfg.telegramApiBase}/bot${cfg.telegramToken}/sendMessage`,
        { chat_id: cfg.telegramChatId, text, disable_web_page_preview: true }, 'Telegram');
      let ok = true; try { ok = JSON.parse(out).ok !== false; } catch { /* mock boleh non-JSON */ }
      if (!ok) throw new Error('Telegram menolak pesan (ok=false).');
      console.log(`Telegram terkirim lewat ${redactHost(cfg.telegramApiBase)} (${event.type}, permintaan ${event.req.id}).`);
    } catch (e) { failures.push(String(e.message).replaceAll(cfg.telegramToken, '(token disembunyikan)')); }
  }
  if (failures.length) throw new Error(failures.join(' | '));
}

/* ---------------- state lokal ---------------- */
function loadState(cfg) {
  if (!existsSync(cfg.stateFile)) return null;
  try {
    const s = JSON.parse(readFileSync(cfg.stateFile, 'utf8'));
    return s && s.vaultId === cfg.vaultId ? s : null;
  } catch { console.error(`File state ${cfg.stateFile} rusak — mulai dari baseline baru.`); return null; }
}
function saveState(cfg, snapshot) {
  const tmp = `${cfg.stateFile}.tmp`;
  writeFileSync(tmp, JSON.stringify(snapshot, null, 2), { mode: 0o600 });
  renameSync(tmp, cfg.stateFile);
}

async function pollOnce(cfg, dryRun) {
  const prev = loadState(cfg);
  const curr = await readVaultSnapshot(cfg);
  const nowSecs = Math.floor(Date.now() / 1000);
  const pending = curr.requests.filter(r => r.status === 'Pending');
  console.log(`Brankas ${cfg.vaultId}: isi ${fmtAmount(curr.balance)} ${tokenSymbol(curr.token)}, ` +
    `${curr.requestCount} permintaan tercatat, ${pending.length} menunggu` +
    `${curr.demoMode ? ', mode contoh (demo)' : ''} (ledger ${curr.latestLedger}).`);
  const events = diffSnapshots(prev, curr, nowSecs);
  if (!events.length) console.log(prev ? 'Tidak ada perubahan sejak pemeriksaan terakhir.' : 'Baseline dicatat; tidak ada permintaan menunggu untuk diumumkan.');
  for (const event of events) {
    await deliver(cfg, curr, event, formatMessage(cfg, curr, event, nowSecs), dryRun);
  }
  // State hanya dimajukan sesudah semua kabar berhasil (atau dry-run:
  // tidak dimajukan sama sekali, supaya kabar tidak tertelan uji coba).
  if (!dryRun) saveState(cfg, curr);
  return events.length;
}

const HELP = `Kabar untuk penjaga — watcher notifikasi brankas keluarga (testnet)

  node scripts/guardian-notify.mjs [--once] [--dry-run] [--test-message] [--config file]

Environment: GUARDIAN_VAULT_ID (bawaan 0), GUARDIAN_WEBHOOK_URL,
GUARDIAN_TELEGRAM_BOT_TOKEN + GUARDIAN_TELEGRAM_CHAT_ID,
GUARDIAN_FRONTEND_URL, GUARDIAN_POLL_SECS (bawaan 30, minimum 10),
GUARDIAN_STATE_FILE, GUARDIAN_RPC_URL, GUARDIAN_CONTRACT_ID.
Token tidak pernah dicetak. Batas klaim: docs/notifikasi-guardian.md`;

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) { console.log(HELP); return; }
  const cfg = loadConfig(args);
  console.log(`Watcher kabar penjaga: brankas ${cfg.vaultId}, RPC ${redactHost(cfg.rpcUrl)}, ` +
    `webhook ${cfg.webhookUrl ? redactHost(cfg.webhookUrl) : '(tidak diatur)'}, ` +
    `Telegram ${cfg.telegramToken ? `diatur (chat …${cfg.telegramChatId.slice(-3)})` : '(tidak diatur)'}` +
    `${args.dryRun ? ', mode dry-run' : ''}.`);
  if (cfg.telegramToken && redactHost(cfg.telegramApiBase) !== 'api.telegram.org')
    console.log(`PERINGATAN: GUARDIAN_TELEGRAM_API_BASE menunjuk ${redactHost(cfg.telegramApiBase)} — token bot akan dikirim ke host itu. Hanya untuk uji mock lokal.`);
  if (args.testMessage) {
    const snapshot = await readVaultSnapshot(cfg).catch(() => null);
    const base = snapshot || { token: XLM_SAC, guardians: [], requests: [] };
    const req = (snapshot && snapshot.requests[snapshot.requests.length - 1]) ||
      { id: 0, status: 'Pending', amount: '10000000', requester: '', recipient: '', approvals: [], executeAfter: Math.floor(Date.now() / 1000) + 3600 };
    const event = { type: 'test', req };
    await deliver(cfg, base, event, formatMessage(cfg, base, event, Math.floor(Date.now() / 1000)), args.dryRun);
    return;
  }
  if (args.once) { await pollOnce(cfg, args.dryRun); return; }
  console.log(`Berjalan terus, memeriksa tiap ${cfg.pollSecs} detik. Ctrl+C untuk berhenti. Kabar berhenti bila program ini mati — ini bukan push bawaan.`);
  let stopping = false;
  process.on('SIGINT', () => { stopping = true; console.log('\nBerhenti.'); process.exit(0); });
  while (!stopping) {
    try { await pollOnce(cfg, args.dryRun); }
    catch (e) { console.error(`Pemeriksaan gagal (dicoba lagi nanti): ${e.message}`); }
    await new Promise(r => setTimeout(r, cfg.pollSecs * 1000));
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(e => { console.error(`Gagal: ${e.message}`); process.exit(1); });
}
