// Uji jembatan (monitor/server.js) pada salinan sementara. Pergantian sesi nyata: SLOW=1 (menunggu ±2 menit).
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const H = require('./helpers.cjs');

test('Laporan masuk, hitungan hanya naik (monotonik), /api/me memberi status ke tab baru', async () => {
  const s = await H.jalankanServer();
  try {
    await s.lapor({ uid: 'u1', nama: 'Budi XII 01', violation: 5, event: 'tab_switch' });
    const r = await s.lapor({ uid: 'u1', nama: 'Budi XII 01', violation: 3, event: 'heartbeat' });
    assert.equal(r.violation, 5, 'tidak boleh turun');
    const me = await fetch(s.base + '/api/me?uid=u1').then(r => r.json()); assert.equal(me.violation, 5); assert.equal(me.locked, true);
    assert.equal((await s.status()).students, 1);
  } finally { s.stop(); }
});

test('Pelanggaran ke-30 mengunci permanen di sisi server', async () => {
  const s = await H.jalankanServer();
  try {
    const r = await s.lapor({ uid: 'u2', nama: 'Siti', violation: 30, event: 'wrong_otp' });
    assert.equal(r.locked, true);
    const un = await s.lapor({ uid: 'u2', nama: 'Siti', violation: 30, event: 'unlock' });
    assert.equal(un.locked, true, 'tetap terkunci pada 30');
  } finally { s.stop(); }
});

test('Ganti hari: data kemarin diarsipkan dan daftar dikosongkan', async () => {
  const kemarin = new Date(Date.now() - 86400000); const tgl = d => d.toLocaleDateString('sv-SE');
  const s = await H.jalankanServer({ siapkan: mon => {
    fs.writeFileSync(path.join(mon, 'data.json'), JSON.stringify({ old: { uid: 'old', nama: 'Kemarin', violationCount: 9, unlockCount: 0, log: [], lastSeen: Date.now() - 86400000 } }));
    fs.writeFileSync(path.join(mon, 'day.txt'), tgl(kemarin));
  } });
  try {
    await new Promise(r => setTimeout(r, 1200));
    const st = await s.status(); assert.equal(st.students, 0, 'daftar kemarin harus kosong');
    assert.ok(fs.existsSync(path.join(s.mon, 'data-' + tgl(kemarin) + '.json')), 'arsip kemarin harus ada');
  } finally { s.stop(); }
});

test('Pergantian sesi mengosongkan daftar dan mengarsipkan (lambat)', { skip: !process.env.SLOW }, async () => {
  const t = new Date(Date.now() + 2 * 60000); const hhmm = String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0');
  const s = await H.jalankanServer({ env: { SESI_RESET: hhmm } });
  try {
    await s.lapor({ uid: 'u3', nama: 'Dewi', violation: 2, event: 'tab_switch' });
    assert.equal((await s.status()).students, 1);
    await new Promise(r => setTimeout(r, 3 * 60000));
    assert.equal((await s.status()).students, 0);
    assert.ok(fs.readdirSync(s.mon).some(f => /^data-\d{4}-\d{2}-\d{2}-\d{4}\.json$/.test(f)));
  } finally { s.stop(); }
});
