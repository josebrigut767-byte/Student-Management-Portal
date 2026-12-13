'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DAY = 86400000;
const KEY_PREFIX = 'SE1';

// 1) Paste the PUBLIC key printed by "node tools/keygen.cjs init" between the backticks.
const PUBLIC_KEY = `PASTE_PUBLIC_KEY_HERE`;
// 2) Any random text. It only makes casual editing of the saved trial dates detectable.
const STATE_SECRET = '9a9e77d510d3ea0d70e4c5f0836c45587b8d9f50532cce0b';

function createLicense({ dirs, publicKey = PUBLIC_KEY, now = Date.now, trialDays = 7, clockToleranceMs = 5 * 60 * 1000 }) {
  const files = dirs.map((d) => path.join(d, 'license.dat'));
  const sign = (s) => crypto.createHmac('sha256', STATE_SECRET).update(s).digest('hex');

  function readCopy(f) {
    let raw;
    try { raw = fs.readFileSync(f, 'utf8'); } catch { return null; } // missing
    try {
      const { d, s } = JSON.parse(raw);
      if (crypto.timingSafeEqual(Buffer.from(String(s)), Buffer.from(sign(JSON.stringify(d)))) && Number.isFinite(d.firstRun) && Number.isFinite(d.lastSeen)) return d;
    } catch { /* fall through */ }
    return 'bad'; // edited or corrupted
  }
  function writeAll(d) {
    const out = JSON.stringify({ d, s: sign(JSON.stringify(d)) });
    let ok = false;
    for (const f of files) { try { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, out); ok = true; } catch { /* try the other copy */ } }
    return ok;
  }
  // Two copies are kept. The earliest start date and latest "last seen" time across them win.
  function load() {
    const copies = files.map(readCopy);
    const good = copies.filter((c) => c && c !== 'bad');
    if (good.length) return { firstRun: Math.min(...good.map((c) => c.firstRun)), lastSeen: Math.max(...good.map((c) => c.lastSeen)), key: (good.find((c) => c.key) || {}).key || null };
    return copies.every((c) => c === null) ? null : 'bad';
  }

  function verifyKey(str) {
    if (!publicKey || publicKey.includes('PASTE_PUBLIC_KEY')) return { ok: false, reason: 'unconfigured' };
    const parts = String(str || '').trim().split('.');
    if (parts.length !== 3 || parts[0] !== KEY_PREFIX) return { ok: false, reason: 'format' };
    let payload;
    try {
      const valid = crypto.verify(null, Buffer.from(parts[0] + '.' + parts[1]), publicKey, Buffer.from(parts[2], 'base64url'));
      if (!valid) return { ok: false, reason: 'signature' };
      payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    } catch { return { ok: false, reason: 'signature' }; }
    if (payload.exp && now() > Date.parse(payload.exp)) return { ok: false, reason: 'expired', payload };
    return { ok: true, payload };
  }

  function status() {
    const t = now();
    let d = load();
    if (d === 'bad') return { state: 'locked', reason: 'tampered' };
    if (!d) { d = { firstRun: t, lastSeen: t, key: null }; writeAll(d); }

    if (d.key) {
      const v = verifyKey(d.key);
      if (v.ok) { // licensed users are never locked by a clock change; just resync
        writeAll({ firstRun: d.firstRun, lastSeen: t, key: d.key });
        return { state: 'licensed', licensee: v.payload.name || '', expires: v.payload.exp || null };
      }
      if (v.reason === 'expired') return { state: 'locked', reason: 'license-expired' };
    }
    if (t < d.lastSeen - clockToleranceMs) return { state: 'locked', reason: 'clock' };
    writeAll({ firstRun: d.firstRun, lastSeen: Math.max(d.lastSeen, t), key: d.key || null });
    const endsAt = d.firstRun + trialDays * DAY;
    if (t < endsAt) return { state: 'trial', daysLeft: Math.ceil((endsAt - t) / DAY), endsAt };
    return { state: 'locked', reason: 'trial-ended' };
  }

  function activate(keyStr) {
    const v = verifyKey(keyStr);
    if (!v.ok) return { ok: false, reason: v.reason };
    const t = now();
    let d = load();
    if (d === 'bad') d = { firstRun: 0, lastSeen: t, key: null }; // tampered data earns no free trial
    else if (!d) d = { firstRun: t, lastSeen: t, key: null };
    if (!writeAll({ firstRun: d.firstRun, lastSeen: t, key: String(keyStr).trim() })) return { ok: false, reason: 'storage' };
    return { ok: true, status: status() };
  }
  return { status, activate, verifyKey };
}

module.exports = { createLicense };
