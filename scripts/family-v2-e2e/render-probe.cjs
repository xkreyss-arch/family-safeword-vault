'use strict';
/* Render probe: runs the real docs/family.js browser code in Node with a
   minimal DOM stub against live TESTNET RPC (read-only, no wallet, no tx).
   Asserts the vault-0 demo detail actually renders the v3 sections:
   DEMO label, guardian accept 3/3, cumulative 24 h cap, rotation panel
   (empty), Executed request, v3 contract ID. Usage:
     node scripts/family-v2-e2e/render-probe.cjs [vaultId] */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

global.self = global;
const S = require(path.join(__dirname, '..', '..', 'docs', 'vendor', 'stellar-sdk.min.js'));
const vaultId = process.argv[2] || '0';

const elements = {};
function element(id) {
  if (!elements[id]) {
    elements[id] = {
      id, textContent: '', innerHTML: '', className: '', hidden: false,
      href: '', value: '', disabled: false,
      addEventListener() {}, querySelectorAll() { return []; },
    };
  }
  return elements[id];
}
const sandbox = {
  console, setTimeout, setInterval, clearInterval, URLSearchParams,
  TextEncoder, crypto: globalThis.crypto, fetch: globalThis.fetch,
  document: {
    getElementById: element,
    querySelectorAll() { return []; },
  },
  location: { search: `?vault=${vaultId}`, origin: 'http://localhost', pathname: '/family.html' },
  navigator: {},
};
sandbox.window = sandbox;
sandbox.window.StellarSdk = S;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(
  fs.readFileSync(path.join(__dirname, '..', '..', 'docs', 'family.js'), 'utf8'),
  sandbox, { filename: 'family.js' });

const deadline = Date.now() + 60000;
(function poll() {
  const detail = elements['detail-body'] ? elements['detail-body'].innerHTML : '';
  const allow = elements['allowlist-status'] ? elements['allowlist-status'].textContent : '';
  const toast = elements.toast ? elements.toast.textContent : '';
  if ((detail.includes('Accept peran guardian') && allow.includes('terverifikasi')) || Date.now() > deadline) {
    try {
      assert(allow.includes('terverifikasi'), `allowlist not verified: ${allow}`);
      assert(detail.includes('MODE DEMO'), 'DEMO label missing from detail');
      assert(detail.includes('Accept peran guardian'), 'accept section missing');
      assert(detail.includes('3/3'), 'accept 3/3 missing');
      assert(detail.includes('sudah menerima peran'), 'per-guardian accept marks missing');
      assert(detail.includes('kumulatif anti-salami'), 'cumulative cap missing');
      assert(detail.includes('sisa kuota 24 jam'), 'remaining 24 h quota missing');
      assert(detail.includes('Rotasi guardian'), 'rotation panel missing');
      assert(detail.includes('Tidak ada rotasi pending'), 'empty rotation state missing');
      assert(detail.includes('Executed'), 'Executed request missing');
      assert(detail.includes('CD6NFUI6NXKPTKR5XCIKQRS3RLK57JQZHF4RUPEX6VQ6MT6HJG5CM7ZD'),
        'v3 contract ID missing from detail');
      assert(!detail.includes('batas jujur M1'), 'old M1 disclosure still rendered');
      console.log(`  ok allowlist: ${allow}`);
      console.log('  ok detail renders DEMO label, accept 3/3, cumulative cap + remaining quota, empty rotation panel, Executed, v3 contract ID');
      console.log('RENDER PROBE PASS (read-only, no wallet, 0 transactions sent)');
      process.exit(0);
    } catch (e) {
      console.error('RENDER PROBE FAIL:', e.message);
      console.error('toast:', toast);
      process.exit(1);
    }
  }
  setTimeout(poll, 500);
})();
