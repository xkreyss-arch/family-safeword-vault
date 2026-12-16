'use strict';
/* Read-only probe for the Family SafeWord Vault frontend config.
   Simulates against Stellar TESTNET RPC only: sends NO transactions,
   needs NO secrets/wallet. Verifies that the contract pinned in
   docs/family.js answers with the v3 interface the UI encodes
   (accept 3/3 state, empty rotation, cumulative-cap records,
   demo_mode label, salted safeword fields, error codes 15/18/22/24,
   expire_rotation with no proposal -> #24 and vault 99 -> #1).
   Usage: node scripts/family-v2-e2e/probe-readonly.cjs
   Env:   CONTRACT_ID=<C...>   probe another deploy
          SKIP_VAULT0=1        skip vault-0 snapshot assertions
          RPC_URL=<url>        default https://soroban-testnet.stellar.org */
const fs = require('fs');
const path = require('path');
const assert = require('assert');

global.self = global;
const S = require(path.join(__dirname, '..', '..', 'docs', 'vendor', 'stellar-sdk.min.js'));
const family = require(path.join(__dirname, '..', '..', 'docs', 'family.js'));

const CONTRACT_ID = process.env.CONTRACT_ID || family.CONTRACT_ID;
const RPC_URL = process.env.RPC_URL || 'https://soroban-testnet.stellar.org';
// Public smoke account, simulation source only (same as docs/family.js).
const READ_SOURCE = 'GAY7XDF66EBNJZRZ3QTGPMQ5NPJ6JN54NIF5S2L6Q75DNL6BBDYSFWVP';

const srv = new S.rpc.Server(RPC_URL);
const addrSc = a => new S.Address(a).toScVal();
const u64Sc = v => S.nativeToScVal(BigInt(v), { type: 'u64' });
const i128Sc = v => S.nativeToScVal(BigInt(v), { type: 'i128' });
const bytesSc = b => S.xdr.ScVal.scvBytes(b);

async function simulate(fn, args, source) {
  const src = source || READ_SOURCE;
  const acct = await srv.getAccount(src).catch(() => new S.Account(src, '0'));
  const tx = new S.TransactionBuilder(acct,
    { fee: '100', networkPassphrase: S.Networks.TESTNET })
    .addOperation(new S.Contract(CONTRACT_ID).call(fn, ...args))
    .setTimeout(60).build();
  const sim = await srv.simulateTransaction(tx);
  if (S.rpc.Api.isSimulationError(sim)) return { error: String(sim.error) };
  return { retval: sim.result ? S.scValToNative(sim.result.retval) : null };
}
async function read(fn, args) {
  const r = await simulate(fn, args);
  assert(!r.error, `${fn} simulation failed: ${r.error}`);
  return r.retval;
}
async function expectError(label, fn, args, code, source) {
  const r = await simulate(fn, args, source);
  assert(r.error && r.error.includes(`Error(Contract, #${code})`),
    `${label}: expected contract error #${code}, got ${JSON.stringify(r)}`);
  console.log(`  ok ${label} -> #${code} (simulation rejected, 0 tx sent)`);
}

(async () => {
  console.log(`contract ${CONTRACT_ID} via ${RPC_URL} (read-only simulations)`);
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'docs', 'index.html'), 'utf8');
  assert(html.includes('mode contoh (demo)') && html.includes('Terima peran'),
    'index.html (Family Vault hero) must label DEMO and explain guardian accept');
  assert(html.includes('kontrak v3') && html.includes('kedaluwarsa'),
    'index.html (Family Vault hero) must present the v3 demo + expire_rotation bound');
  assert(!html.includes('batas M1') && !html.includes('belum diperbaiki'),
    'index.html (Family Vault hero) must not carry the old M1 disclosure');
  console.log('  ok index.html DEMO label + guardian onboarding + v3 bound, no old M1 text');

  // Pure-helper checks: expired rotation must not block, live must (v3 M1).
  const now = 2000000000;
  const rotVault = exp => ({ rotation: [{ old_guardian: 'G1', new_guardian: 'G2',
    approvals: [], execute_after: exp - 100, expires_at: exp }] });
  const live = family.rotationStatus(rotVault(now + 10), now);
  const atExpiry = family.rotationStatus(rotVault(now), now);
  const stale = family.rotationStatus(rotVault(now - 1), now);
  assert(live.blocking && live.live && !live.expired, 'live rotation must block');
  assert(atExpiry.blocking && !atExpiry.expired, 'at expires_at proposal is still live');
  assert(stale.expired && !stale.blocking && !stale.live, 'expired rotation must not block');
  assert(family.translateError('Error(Contract, #28)').includes('belum kedaluwarsa'));
  assert(family.translateError('Error(Contract, #27)').includes('tidak menahan permintaan'));
  assert.strictEqual(family.CONTRACT_ID,
    'CD6NFUI6NXKPTKR5XCIKQRS3RLK57JQZHF4RUPEX6VQ6MT6HJG5CM7ZD');
  assert(family.V2_CONTRACT_ID && family.V1_CONTRACT_ID &&
    family.V2_CONTRACT_ID !== family.CONTRACT_ID, 'v2/v1 proof constants kept');
  console.log('  ok rotationStatus live/at-expiry blocks, expired does not; errors 27/28 translated; config = v3');

  const [xlm, usdc] = await read('get_token_allowlist', []);
  assert.strictEqual(xlm, family.XLM_SAC);
  assert.strictEqual(usdc, family.USDC_SAC);
  console.log('  ok allowlist = XLM + USDC SAC constants from family.js');

  const count = Number(await read('vault_count', []));
  console.log(`  ok vault_count = ${count}`);
  assert(count >= 1, 'expected at least the demo vault 0');

  const v0 = await read('get_vault', [u64Sc(0)]);
  const guardians = v0.guardians;
  if (!process.env.SKIP_VAULT0) {
    assert.strictEqual(v0.demo_mode, true, 'vault 0 must be labelled demo_mode');
    assert.strictEqual(Number(v0.delay_secs), 60);
    assert.strictEqual(BigInt(v0.emergency_cap), 20000000n);
    const acc = family.acceptStatus(v0);
    assert.strictEqual(acc.complete, true, `vault 0 accept must be 3/3, got ${acc.count}/3`);
    assert(Array.isArray(v0.rotation) && v0.rotation.length === 0,
      'vault 0 rotation must be empty (v3 smoke proposal was cancelled)');
    assert.strictEqual(BigInt(v0.balance), 40000000n, 'vault 0 balance = 4 XLM');
    assert.strictEqual(Number(v0.request_count), 1, 'vault 0 has exactly request #0');
    assert(Array.isArray(v0.executed_releases) && v0.executed_releases.length >= 1,
      'executed_releases (cumulative cap record) must exist');
    const spent = v0.executed_releases.reduce((a, r) => a + BigInt(r.amount), 0n);
    assert.strictEqual(spent, 10000000n, 'vault 0 executed total = 1 XLM');
    assert(v0.safeword_salt && v0.safeword_salt.length === 16, 'salt must be 16 bytes');
    const r0 = await read('get_request', [u64Sc(0), u64Sc(0)]);
    const status = r => (Array.isArray(r.status) ? r.status[0] : r.status);
    assert.strictEqual(status(r0), 'Executed');
    assert.strictEqual(BigInt(r0.amount), 10000000n, 'req0 = 1 XLM');
    assert.strictEqual(r0.approvals.length, 2, 'req0 approvals = 2-of-3');
    assert(Number(r0.expires_at) > Number(r0.execute_after), 'expires_at must exist');
    console.log('  ok vault 0 v3: DEMO label, accept 3/3, rotation empty, balance 4 XLM, cumulative record 1 XLM, req0 Executed (2 approvals)');
  }

  // Negative simulations with the exact argument encoding the UI sends.
  const hash32 = new Uint8Array(32).fill(7);
  const salt16 = new Uint8Array(16).fill(9);
  const createArgs = (delay, demo, gs, salt) => [
    addrSc(READ_SOURCE), S.xdr.ScVal.scvVec(gs.map(addrSc)), addrSc(family.XLM_SAC),
    bytesSc(hash32), bytesSc(salt || salt16), i128Sc(20000000n), u64Sc(delay),
    S.nativeToScVal(demo, { type: 'bool' })];
  await expectError('create non-demo delay 0', 'create_vault',
    createArgs(0, false, guardians), 15);
  await expectError('create non-demo delay 3599', 'create_vault',
    createArgs(3599, false, guardians), 15);
  await expectError('create demo delay 61', 'create_vault',
    createArgs(61, true, guardians), 15);
  await expectError('create zero salt', 'create_vault',
    createArgs(3600, false, guardians, new Uint8Array(16)), 26);
  await expectError('create guardian = contract address', 'create_vault',
    createArgs(3600, false, [CONTRACT_ID, guardians[1], guardians[2]]), 22);
  const okCreate = await simulate('create_vault', createArgs(3600, false, guardians));
  assert(!okCreate.error, `create non-demo delay 3600 must simulate OK: ${okCreate.error}`);
  console.log('  ok create non-demo delay 3600 (floor) simulates OK, 0 tx sent');
  await expectError('accept again by accepted guardian', 'accept_guardian',
    [u64Sc(0), addrSc(guardians[0])], 18, guardians[0]);
  await expectError('approve rotation with none pending', 'approve_rotation',
    [u64Sc(0), addrSc(guardians[0])], 24, guardians[0]);
  await expectError('expire_rotation with no proposal (v3)', 'expire_rotation',
    [u64Sc(0)], 24);
  await expectError('expire_rotation vault 99 (v3)', 'expire_rotation',
    [u64Sc(99)], 1);

  console.log('PROBE PASS (read-only, 0 transactions sent)');
})().catch(e => { console.error('PROBE FAIL:', e.message); process.exit(1); });
