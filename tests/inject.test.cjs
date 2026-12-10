// Uji inject.html (kunci di HP siswa). Jalankan: node --test tests/
const test = require('node:test'), assert = require('node:assert/strict');
const H = require('./helpers.cjs');
const { chromium } = H.playwright();
const klik = p => p.evaluate(() => document.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })));

test('Master OTP di bawah 26 pelanggaran ditolak, tanpa menambah hitungan; OTP biasa membuka', async () => {
  const pg = H.servePage(), b = await chromium.launch();
  try {
    const { p } = await H.bukaSiswa(b, pg.url);
    await klik(p); await p.waitForTimeout(500);
    const awal = await H.keadaan(p); assert.equal(awal.v, 1); assert.equal(awal.ov, 'flex');
    await p.fill('#cbtInput', H.otpMaster()); await p.click('#cbtBtn'); await p.waitForTimeout(500);
    assert.equal((await H.keadaan(p)).v, 1, 'Master OTP <26 tidak boleh menambah pelanggaran');
    assert.equal((await H.keadaan(p)).ov, 'flex', 'Master OTP <26 tidak boleh membuka');
    await p.waitForTimeout(2200); await p.fill('#cbtInput', '111111'); await p.click('#cbtBtn'); await p.waitForTimeout(500);
    assert.equal((await H.keadaan(p)).v, 2, 'kode salah harus +1');
    await p.waitForTimeout(2200); await p.fill('#cbtInput', H.otpBiasa()); await p.click('#cbtBtn'); await p.waitForTimeout(500);
    assert.equal((await H.keadaan(p)).ov, 'none', 'OTP biasa harus membuka');
  } finally { await b.close(); pg.close(); }
});

// Meniru HP yang timer-nya dibekukan saat siswa membuka aplikasi lain (kasus TikTok).
const bekukanTimer = p => p.evaluate(() => { window.__st = window.setTimeout; window.setTimeout = () => 0 });
const pulihkanTimer = p => p.evaluate(() => { window.setTimeout = window.__st });
const sembunyi = (p, h) => p.evaluate(h => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')) }, h);

test('Keluar aplikasi 2 detik saat timer dibekukan tetap terkunci (+1)', async () => {
  const pg = H.servePage(), b = await chromium.launch();
  try {
    const { p } = await H.bukaSiswa(b, pg.url, '7', 3300);
    await bekukanTimer(p); await sembunyi(p, true); await p.waitForTimeout(2000); await pulihkanTimer(p); await sembunyi(p, false); await p.waitForTimeout(300);
    const s = await H.keadaan(p); assert.equal(s.v, 1); assert.equal(s.ov, 'flex');
  } finally { await b.close(); pg.close(); }
});
test('Keluar tab 2 detik dengan timer normal dihitung tepat satu kali', async () => {
  const pg = H.servePage(), b = await chromium.launch();
  try {
    const { p } = await H.bukaSiswa(b, pg.url, '7', 3300);
    await sembunyi(p, true); await p.waitForTimeout(2000); await sembunyi(p, false); await p.waitForTimeout(300);
    assert.equal((await H.keadaan(p)).v, 1, 'tidak boleh dobel');
  } finally { await b.close(); pg.close(); }
});
test('Kilasan 0,3 detik diabaikan (notifikasi / tarik bayangan)', async () => {
  const pg = H.servePage(), b = await chromium.launch();
  try {
    const { p } = await H.bukaSiswa(b, pg.url, '7', 3300);
    await bekukanTimer(p); await sembunyi(p, true); await p.waitForTimeout(300); await pulihkanTimer(p); await sembunyi(p, false); await p.waitForTimeout(300);
    assert.equal((await H.keadaan(p)).v, 0);
  } finally { await b.close(); pg.close(); }
});
test('Blur lalu fokus 2 detik saat timer dibekukan terkunci', async () => {
  const pg = H.servePage(), b = await chromium.launch();
  try {
    const { p } = await H.bukaSiswa(b, pg.url, '7', 3300);
    await p.evaluate(() => { window.__st = window.setTimeout; window.setTimeout = () => 0; window.dispatchEvent(new Event('blur')) });
    await p.waitForTimeout(2000);
    await p.evaluate(() => { window.setTimeout = window.__st; window.dispatchEvent(new Event('focus')) }); await p.waitForTimeout(300);
    assert.equal((await H.keadaan(p)).v, 1);
  } finally { await b.close(); pg.close(); }
});
