#!/usr/bin/env node
// Run on YOUR computer only. Never ship this file or the private key with the app.
//   node tools/keygen.cjs init
//   node tools/keygen.cjs issue --name "Mama Ada Stores" --days 7
//   node tools/keygen.cjs issue --name "Mama Ada Stores" --perpetual
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const dir = process.env.LICENSE_KEY_DIR || path.join(os.homedir(), '.studentportal-keys');
const privPath = path.join(dir, 'private.pem');
const b64u = (b) => Buffer.from(b).toString('base64url');
const [cmd, ...rest] = process.argv.slice(2);
const arg = (n) => { const i = rest.indexOf('--' + n); return i >= 0 ? rest[i + 1] : undefined; };
const fail = (m) => { console.error(m); process.exit(1); };

if (cmd === 'init') {
  if (fs.existsSync(privPath)) fail(`A private key already exists at ${privPath}. Not overwriting it.`);
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(privPath, privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600 });
  console.log(`Private key saved to: ${privPath}\nBack it up somewhere safe and never share it.\n`);
  console.log('Paste this PUBLIC key into PUBLIC_KEY in electron/license.cjs:\n');
  console.log(publicKey.export({ type: 'spki', format: 'pem' }));
} else if (cmd === 'issue') {
  const name = arg('name');
  const days = Number(arg('days'));
  const perpetual = rest.includes('--perpetual');
  if (!name) fail('Add --name "Customer name".');
  if (!perpetual && !(days > 0)) fail('Add --days <number> or --perpetual.');
  if (!fs.existsSync(privPath)) fail('No private key found. Run: node tools/keygen.cjs init');
  const now = new Date();
  const payload = { v: 1, id: crypto.randomBytes(6).toString('hex'), name, iss: now.toISOString(), exp: perpetual ? null : new Date(now.getTime() + days * 86400000).toISOString() };
  const body = KEY_PREFIX() + '.' + b64u(JSON.stringify(payload));
  const sig = crypto.sign(null, Buffer.from(body), crypto.createPrivateKey(fs.readFileSync(privPath)));
  console.log(`Licensed to: ${name}\nExpires: ${payload.exp || 'never'}\n\n${body}.${b64u(sig)}\n`);
} else {
  fail('Usage:\n  node tools/keygen.cjs init\n  node tools/keygen.cjs issue --name "Customer" --days 7\n  node tools/keygen.cjs issue --name "Customer" --perpetual');
}
function KEY_PREFIX() { return 'SE1'; }
