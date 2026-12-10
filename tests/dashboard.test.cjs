// Uji dashboard panitia: hanya siswa aktif, statistik, urut kolom, log kejadian, spanduk data basi.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const H = require('./helpers.cjs');
const { chromium } = H.playwright();
const brs = []; const luncur = async () => { const b = await chromium.launch(); brs.push(b); return b };
test.after(() => Promise.all(brs.map(b => b.close().catch(() => {}))));
const now = Date.now();
const mk = (n, k, pr, v, st, min) => ({ name: n, kelas: k, progress: pr + '/40', violation: v, status: st, lastSeen: now - min * 60000 });
const nama = p => p.evaluate(() => [...document.querySelectorAll('#studentsTableBody tr td:first-child')].map(x => x.textContent));

test('Tabel hanya siswa aktif; kritis tetap tampil; "Tampilkan semua" dan kosong setelah reset', async () => {
  const b = await luncur();
  const rows = ['A online:0.2:1:safe', 'B 5mnt:5:2:safe', 'C putus 30mnt:30:3:safe', 'D putus tapi kritis:30:27:danger', 'E putus 90mnt:90:0:safe', 'F warn:2:12:warn']
    .map(s => { const [n, m, v, st] = s.split(':'); return mk(n, 'XI 01', 1, +v, st, +m) });
  const { p, errs } = await H.dashboard(b, rows);
  assert.deepEqual(await nama(p), ['A online', 'B 5mnt', 'D putus tapi kritis', 'F warn']);
  await p.click('#activeToggle'); assert.equal((await nama(p)).length, 6);
  await p.click('#activeToggle');
  await p.evaluate(() => { updateDashboardStats([]); renderStudentsTable([]) });
  assert.ok(!(await nama(p)).some(n => /online|warn|kritis/.test(n)), 'tak ada siswa lama setelah reset');
  assert.equal(await p.evaluate(() => document.getElementById('statActive').innerText.trim()), '0');
  assert.deepEqual(errs, []);
});

test('Semua kolom bisa diurutkan: klik 1 = awal, klik 3 = kembali ke urutan asli', async () => {
  const b = await luncur();
  const rows = [mk('Citra', 'XII 01', 9, 3, 'safe', 1), mk('Andi', 'XI 12', 30, 27, 'danger', 0.2), mk('Budi', 'XI 02', 11, 12, 'warn', 3), mk('Dewi', 'X 05', 40, 0, 'safe', 2), mk('Eko', 'XII 10', 2, 1, 'safe', 0.5)];
  const { p, errs } = await H.dashboard(b, rows);
  const asli = await nama(p);
  await p.click('th[data-sort="name"]'); assert.deepEqual(await nama(p), ['Andi', 'Budi', 'Citra', 'Dewi', 'Eko']);
  await p.click('th[data-sort="name"]'); assert.deepEqual(await nama(p), ['Eko', 'Dewi', 'Citra', 'Budi', 'Andi']);
  await p.click('th[data-sort="name"]'); assert.deepEqual(await nama(p), asli);
  await p.click('th[data-sort="violation"]'); assert.equal((await nama(p))[0], 'Andi', 'angka: terbesar dulu');
  for (const k of ['kelas', 'progress', 'unlock', 'status', 'conn']) { await p.click(`th[data-sort="${k}"]`); assert.equal((await nama(p)).length, 5, k) }
  assert.deepEqual(errs, []);
});

function ambilFungsi(src, name) { const i = src.indexOf('function ' + name + '('); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] == '{') d++; else if (src[j] == '}') { d--; if (d == 0) break } } return src.slice(i, j + 1) }
test('Riwayat kejadian dipetakan dan spanduk DATA BASI muncul/hilang', async () => {
  const src = fs.readFileSync(path.join(H.ROOT, 'panitia/js/realtime.js'), 'utf8');
  const b = await luncur(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.setContent('<html><body><main class="main"><div id="topbarMount"></div></main></body></html>');
  await p.addScriptTag({ content: ambilFungsi(src, 'normalizeStudent') + '\n' + ambilFungsi(src, 'setStaleBanner') });
  assert.equal((await p.evaluate(() => normalizeStudent('u', { nama: 'A', logs: [{ type: 'tab_switch', time: 1 }] }).logs))[0].type, 'tab_switch');
  assert.equal((await p.evaluate(() => normalizeStudent('u', { nama: 'A', log: [{ e: 'right_click', t: 5 }] }).logs))[0].type, 'right_click');
  assert.deepEqual(await p.evaluate(() => normalizeStudent('u', { nama: 'A' }).logs), []);
  const vis = () => p.evaluate(() => { const e = document.getElementById('staleBanner'); return e ? { d: e.style.display, t: e.textContent } : null });
  await p.evaluate(() => setStaleBanner(true, 1234 * 60)); const a = await vis(); assert.match(a.t, /DATA BASI/); assert.notEqual(a.d, 'none');
  await p.evaluate(() => setStaleBanner(false)); assert.equal((await vis()).d, 'none');
  assert.deepEqual(errs, []);
});
