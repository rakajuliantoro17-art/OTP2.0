// Pembantu bersama untuk semua uji. Semua path relatif terhadap repo (bukan path mesin tertentu).
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..');

function playwright() {
  try { return require('playwright'); }
  catch (_) { throw new Error('Playwright belum terpasang. Jalankan: npm i --no-save playwright && npx playwright install chromium'); }
}

// Hash OTP identik dengan inject.html (rumus yang sama persis).
const H = s => { let h = 0; for (let i = 0; i < s.length; i++) { h = (h << 5) - h + s.charCodeAt(i); h |= 0 } return (Math.abs(h) % 1000000).toString().padStart(6, '0') };
const SECRET = 'SOOKO_HEBAT_2026';
const menit = () => Math.floor(Date.now() / 1000 / 60);
const otpBiasa = () => H(menit() + SECRET);
const otpMaster = () => H(menit() + SECRET + '_MASTER');

// Halaman palsu "Moodle" yang menyisipkan inject.html. file = path inject (default: yang di repo).
function servePage(file = path.join(ROOT, 'moodle/inject.html')) {
  const inj = fs.readFileSync(file, 'utf8');
  const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(`<html><head><meta name="viewport" content="width=device-width"></head><body><h1>x</h1>${inj}</body></html>`) }).listen(0);
  return { srv, url: `http://localhost:${srv.address().port}/mod/quiz/attempt.php`, close: () => srv.close() };
}

// Buka tab siswa dengan jembatan diblokir (uji berdiri sendiri).
async function bukaSiswa(browser, url, userid = '5', waitMs = 800) {
  const c = await browser.newContext({ viewport: { width: 1000, height: 700 } });
  const p = await c.newPage();
  await p.route('**/10.10.10.241:3000/**', r => r.abort());
  await p.addInitScript(id => { window.M = { cfg: { userid: id } } }, userid);
  await p.goto(url); await p.waitForTimeout(waitMs);
  return { c, p };
}
const keadaan = p => p.evaluate(() => ({ v: +sessionStorage.getItem('cbt_v') || 0, ov: getComputedStyle(document.getElementById('cbtOverlay')).display }));

// Dashboard panitia dirakit di halaman kosong dari file asli.
async function dashboard(browser, rows) {
  const R = path.join(ROOT, 'panitia') + path.sep;
  const p = await browser.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.setContent('<html><body><div id="statsMount"></div><div id="tableMount"></div></body></html>');
  await p.evaluate(h => { document.getElementById('statsMount').innerHTML = h.stats; document.getElementById('tableMount').innerHTML = h.table },
    { stats: fs.readFileSync(R + 'components/stats.html', 'utf8'), table: fs.readFileSync(R + 'components/table.html', 'utf8') });
  await p.addScriptTag({ content: fs.readFileSync(R + 'js/ui.js', 'utf8') });
  await p.evaluate(() => document.dispatchEvent(new Event('DOMContentLoaded')));
  if (rows) await p.evaluate(r => { updateDashboardStats(r); renderStudentsTable(r) }, rows);
  return { p, errs };
}

// Jalankan salinan monitor/server.js di folder sementara (tanpa Firebase, tanpa menyentuh data asli).
async function jalankanServer({ env = {}, siapkan } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cbt-srv-'));
  const mon = path.join(dir, 'monitor'); fs.mkdirSync(mon, { recursive: true });
  for (const f of ['server.js', 'dashboard.html', 'pengawas.html']) { try { fs.copyFileSync(path.join(ROOT, 'monitor', f), path.join(mon, f)) } catch (_) {} }
  if (siapkan) siapkan(mon);
  const port = 4300 + Math.floor(Math.random() * 500);
  const log = [];
  const child = spawn(process.execPath, [path.join(mon, 'server.js')], { cwd: mon, env: { ...process.env, PORT: port, FIREBASE_DB: 'http://127.0.0.1:1', ...env } });
  child.stdout.on('data', d => log.push(String(d))); child.stderr.on('data', d => log.push(String(d)));
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 50; i++) { try { await fetch(base + '/api/me?uid=x'); break } catch (_) { await new Promise(r => setTimeout(r, 100)) } }
  const lapor = (o) => fetch(base + '/api/report', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify(o) }).then(r => r.json());
  const status = () => fetch(base + '/api/status').then(r => r.json());
  const stop = () => { child.kill(); try { fs.rmSync(dir, { recursive: true, force: true }) } catch (_) {} };
  return { base, mon, log, lapor, status, stop, child };
}
module.exports = { ROOT, playwright, otpBiasa, otpMaster, servePage, bukaSiswa, keadaan, dashboard, jalankanServer };
