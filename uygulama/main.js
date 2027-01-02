'use strict';
const { app, BrowserWindow, ipcMain, Menu, shell, session, dialog, net } = require('electron');
const crypto = require('crypto');
const http = require('http');
const os = require('os');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;

/* alıcı kurulumunda main.js yanında kanal.json bulunur: ayrı veri klasörü, internetten güncelleme yok */
const KANAL = (() => { const f = path.join(__dirname, 'kanal.json'); if (!fs.existsSync(f)) return null; try { return JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')); } catch (e) { return {}; } })();
const ALICI = !!KANAL;
app.setName('İşte Hesap');
app.setPath('userData', path.join(app.getPath('appData'), ALICI ? String(KANAL.veriKlasoru || 'Iste Hesap Alici').replace(/[^\w .-]/g, '') : 'Iste Hesap'));
const KOK = app.getPath('userData');            // ~/Library/Application Support/Iste Hesap
const VERI = path.join(KOK, 'Veriler');
const YEDEK = path.join(KOK, 'Yedekler');
const YEDEK_GUN = 30;
fs.mkdirSync(VERI, { recursive: true });
fs.mkdirSync(YEDEK, { recursive: true });

/* ---- program güncellemesi: yeni index.html, imza gerektirmeden Guncelleme klasörüne konur ---- */
const PAKET = path.join(__dirname, 'app', 'index.html');
const GDIR = path.join(KOK, 'Guncelleme'), GUN = path.join(GDIR, 'index.html');
const surumAd = n => { n = Math.max(0, +n || 0); return (1 + Math.floor(n / 100)) + '.' + String(n % 100).padStart(2, '0'); };
const surumYazi = t => { const m = /name="ih-surum" content="(\d+)"/.exec(String(t).slice(0, 4096)); return m ? +m[1] : 0; };
function surum(f) { try { const fd = fs.openSync(f, 'r'), b = Buffer.alloc(4096); fs.readSync(fd, b, 0, 4096, 0); fs.closeSync(fd); const m = /name="ih-surum" content="(\d+)"/.exec(b.toString('utf8')); return m ? +m[1] : 0; } catch (e) { return 0; } }
function sayfa() {
  if (ALICI) return PAKET;
  if (fs.existsSync(GUN)) { if (surum(GUN) > surum(PAKET)) return GUN; try { fs.rmSync(GUN); } catch (e) {} }
  return PAKET;
}
/* ---- otomatik güncelleme: GitHub'daki iste-hesap deposundan ---- */
const GH = 'https://raw.githubusercontent.com/jackillerrr/iste-hesap/main/guncelleme/';
const SAYFA = 'https://github.com/jackillerrr/iste-hesap';
const surumKarsilastir = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); } return 0; };
async function getir(ad) { const r = await net.fetch(GH + ad + '?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw new Error('Sunucu yanıtı ' + r.status); return r; }
async function denetle() {
  if (ALICI) throw new Error('Bu kurulumda otomatik güncelleme yok');
  const m = await (await getir('surum.json')).json(); const simdi = surum(sayfa());
  return { var: +m.surum > simdi, simdi, yeni: +m.surum, tarih: m.tarih || '', notlar: Array.isArray(m.notlar) ? m.notlar.map(String).slice(0, 30) : [],
    uygulamaGerekli: !!(m.enAzUygulama && surumKarsilastir(app.getVersion(), m.enAzUygulama) < 0), enAzUygulama: m.enAzUygulama || '', sayfa: SAYFA };
}
let indiriliyor = false;
async function indirKur() {
  if (ALICI) return { ok: false, hata: 'Bu kurulumda otomatik güncelleme yok' };
  if (indiriliyor) return { ok: false, hata: 'Güncelleme zaten indiriliyor' }; indiriliyor = true;
  try {
    const m = await (await getir('surum.json')).json(), simdi = surum(sayfa());
    if (!(+m.surum > simdi)) return { ok: false, hata: 'Program zaten güncel' };
    if (m.enAzUygulama && surumKarsilastir(app.getVersion(), m.enAzUygulama) < 0) return { ok: false, hata: 'Bu güncelleme için uygulamanın yeni sürümünü kurmanız gerekiyor', sayfa: SAYFA };
    const buf = Buffer.from(await (await getir(m.dosya || 'index.html')).arrayBuffer());
    const sha = crypto.createHash('sha256').update(buf).digest('hex'), t = buf.toString('utf8');
    if (m.sha256 && sha !== String(m.sha256).toLowerCase()) throw new Error('İndirilen dosya bozuk (doğrulama tutmadı)');
    if (surumYazi(t) !== +m.surum || !t.includes('isteHesapMasaustu') || buf.length < 100000) throw new Error('İndirilen dosya geçerli bir İşte Hesap sürümü değil');
    await Promise.all([...sira.values()].map(p => p.catch(() => {})));
    try { await yedekAl(true); } catch (e) {}
    fs.mkdirSync(GDIR, { recursive: true }); const tmp = GUN + '.tmp'; fs.writeFileSync(tmp, buf); fs.renameSync(tmp, GUN);
    setTimeout(() => { if (win) win.loadFile(sayfa()); }, 300);
    return { ok: true, surum: +m.surum };
  } catch (e) { return { ok: false, hata: e.message || String(e) }; } finally { indiriliyor = false; }
}
async function menudenDenetle() {
  let d; try { d = await denetle(); } catch (e) { return dialog.showMessageBox(win, { type: 'warning', message: 'Güncelleme denetlenemedi', detail: 'İnternet bağlantınızı kontrol edin. (' + e.message + ')' }); }
  if (!d.var) return dialog.showMessageBox(win, { type: 'info', message: 'Program güncel', detail: 'Yüklü sürüm: ' + surumAd(d.simdi) });
  const r = await dialog.showMessageBox(win, { type: 'info', buttons: ['Şimdi güncelle', 'Sonra'], defaultId: 0, cancelId: 1, message: 'Yeni sürüm var: ' + surumAd(d.yeni), detail: d.notlar.map(x => '• ' + x).join('\n') });
  if (r.response === 0) { const s = await indirKur(); if (!s.ok) dialog.showMessageBox(win, { type: 'warning', message: 'Güncellenemedi', detail: s.hata }); }
}

async function guncellemeYukle() {
  if (ALICI) return;
  const r = await dialog.showOpenDialog(win, { title: 'Güncelleme dosyasını seçin', properties: ['openFile'], filters: [{ name: 'İşte Hesap güncellemesi', extensions: ['html'] }] });
  if (r.canceled || !r.filePaths[0]) return;
  const f = r.filePaths[0], yeni = surum(f), simdi = surum(sayfa());
  let ok = false; try { const t = fs.readFileSync(f, 'utf8'); ok = yeni > 0 && t.includes('isteHesapMasaustu') && t.length > 100000; } catch (e) {}
  if (!ok) return dialog.showMessageBox(win, { type: 'warning', message: 'Bu dosya bir İşte Hesap güncellemesi değil.' });
  if (yeni <= simdi) return dialog.showMessageBox(win, { type: 'info', message: 'Bu sürüm zaten yüklü', detail: 'Yüklü sürüm: ' + surumAd(simdi) + ' · Seçilen dosya: ' + surumAd(yeni) });
  await Promise.all([...sira.values()].map(p => p.catch(() => {})));
  try { await yedekAl(true); } catch (e) {}
  fs.mkdirSync(GDIR, { recursive: true }); fs.copyFileSync(f, GUN);
  await dialog.showMessageBox(win, { type: 'info', message: 'Güncelleme yüklendi', detail: 'Sürüm ' + surumAd(simdi) + ' → ' + surumAd(yeni) + '. Kayıtlarınız yerinde; güncellemeden önce yedek alındı.' });
  if (win) win.loadFile(sayfa());
}

const dosya = k => path.join(VERI, encodeURIComponent(String(k)) + '.json');
const bugun = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

/* ---- güvenli yazma: önce geçici dosya, sonra yerine taşı; aynı anahtara yazmalar sıraya girer ---- */
const sira = new Map();
function yaz(k, v) {
  const onceki = sira.get(k) || Promise.resolve();
  const is = onceki.catch(() => {}).then(async () => {
    const f = dosya(k), tmp = f + '.' + process.pid + '.tmp';
    await fsp.writeFile(tmp, JSON.stringify(v));
    await fsp.rename(tmp, f);
  });
  sira.set(k, is);
  return is;
}
async function oku(k) {
  try { return JSON.parse(await fsp.readFile(dosya(k), 'utf8')); }
  catch (e) { if (e.code === 'ENOENT') return undefined; throw new Error('Kayıt dosyası okunamadı: ' + k + ' (' + e.message + ')'); }
}

/* ---- otomatik yedek: günde bir kez Veriler klasörünün kopyası, son 30 gün saklanır ---- */
function yedekler() {
  try { return fs.readdirSync(YEDEK).filter(n => /^\d{4}-\d{2}-\d{2}$/.test(n)).sort(); } catch (e) { return []; }
}
async function yedekAl(zorla) {
  await Promise.all([...sira.values()].map(p => p.catch(() => {})));
  const dosyalar = fs.readdirSync(VERI).filter(n => n.endsWith('.json'));
  if (!dosyalar.length) return null;
  const hedef = path.join(YEDEK, bugun());
  if (fs.existsSync(hedef) && !zorla) return hedef;
  fs.mkdirSync(hedef, { recursive: true });
  for (const n of dosyalar) fs.copyFileSync(path.join(VERI, n), path.join(hedef, n));
  const l = yedekler();
  for (const eski of l.slice(0, Math.max(0, l.length - YEDEK_GUN))) fs.rmSync(path.join(YEDEK, eski), { recursive: true, force: true });
  return hedef;
}

ipcMain.handle('veri:oku', (_e, k) => oku(k));
ipcMain.handle('veri:anahtarlar', () => { try { return fs.readdirSync(VERI).filter(n => n.endsWith('.json')).map(n => decodeURIComponent(n.slice(0, -5))); } catch (e) { return []; } });

/* ================= Telefon eşitleme sunucusu (yerel ağ) ================= */
const ESL_PORT = 47321, ESL_DOSYA = path.join(KOK, 'esitleme.json');
let ES = { acik: false, macId: crypto.randomBytes(8).toString('hex'), cihazlar: [] };
try { ES = { ...ES, ...JSON.parse(fs.readFileSync(ESL_DOSYA, 'utf8')) }; } catch (e) {}
const esKaydet = () => { try { fs.writeFileSync(ESL_DOSYA + '.tmp', JSON.stringify(ES)); fs.renameSync(ESL_DOSYA + '.tmp', ESL_DOSYA); } catch (e) { console.error(e); } };
esKaydet();
let kod = null, kodSon = 0, yanlis = 0, srv = null, srvHata = '';
function yeniKod() { kod = String(crypto.randomInt(0, 1000000)).padStart(6, '0'); kodSon = Date.now() + 10 * 60e3; yanlis = 0; uiBildir(); }
function ipler() { const l = []; for (const [ad, a] of Object.entries(os.networkInterfaces())) for (const x of a || []) if (x.family === 'IPv4' && !x.internal && !/^169\.254\./.test(x.address)) l.push({ ad, ip: x.address }); return l; }
const sha = t => crypto.createHash('sha256').update(String(t)).digest();
function sifrele(key, obj) { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv); const v = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final(), c.getAuthTag()]); return { iv: iv.toString('base64'), veri: v.toString('base64') }; }
function coz(key, p) { const iv = Buffer.from(p.iv, 'base64'), b = Buffer.from(p.veri, 'base64'); const d = crypto.createDecipheriv('aes-256-gcm', key, iv); d.setAuthTag(b.subarray(b.length - 16)); return JSON.parse(Buffer.concat([d.update(b.subarray(0, b.length - 16)), d.final()]).toString('utf8')); }
const kodAnahtar = (k, salt) => crypto.pbkdf2Sync(String(k), String(salt), 150000, 32, 'sha256');
function uiBildir() { if (win) win.webContents.send('esl:degisti'); }
let istekNo = 0; const bekleyen = new Map();
ipcMain.on('esitle:cevap', (_e, m) => { const b = bekleyen.get(m.no); if (!b) return; bekleyen.delete(m.no); m.hata ? b.rej(new Error(m.hata)) : b.res(m.r); });
async function rendererIste(veri) {
  if (!win) { pencere(true); await new Promise(r => win.webContents.once('did-finish-load', r)); }
  return new Promise((res, rej) => { const n = ++istekNo; bekleyen.set(n, { res, rej }); win.webContents.send('esitle:istek', { no: n, veri }); setTimeout(() => { if (bekleyen.has(n)) { bekleyen.delete(n); rej(new Error('Uygulama yanıt vermedi')); } }, 90000); });
}
function govde(req, sinir) { return new Promise((res, rej) => { const p = []; let n = 0; req.on('data', d => { n += d.length; if (n > sinir) { rej(new Error('çok büyük')); req.destroy(); } else p.push(d); }); req.on('end', () => { try { res(p.length ? JSON.parse(Buffer.concat(p).toString('utf8')) : {}); } catch (e) { rej(e); } }); req.on('error', rej); }); }
function yanit(res, kodNo, obj) { const b = Buffer.from(JSON.stringify(obj)); res.writeHead(kodNo, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': b.length, 'Cache-Control': 'no-store' }); res.end(b); }
async function istekIsle(req, res) {
  try {
    const u = (req.url || '').split('?')[0];
    if (req.method === 'GET' && u === '/ih/durum') return yanit(res, 200, { ad: 'İşte Hesap', macId: ES.macId, macAd: os.hostname().replace(/\.local$/, ''), surum: 1 });
    if (req.method === 'POST' && u === '/ih/esle') {
      const b = await govde(req, 10000);
      if (!kod || Date.now() > kodSon) return yanit(res, 403, { hata: 'Eşleştirme kodunun süresi doldu. Mac\'te yeni kod alın.' });
      if (String(b.kod || '') !== kod) { if (++yanlis >= 5) { kod = null; uiBildir(); } return yanit(res, 403, { hata: 'Eşleştirme kodu yanlış.' }); }
      const id = String(b.cihaz?.id || crypto.randomBytes(8).toString('hex')).slice(0, 64), ad = String(b.cihaz?.ad || 'Telefon').slice(0, 60);
      const token = crypto.randomBytes(32).toString('hex'), cevap = sifrele(kodAnahtar(kod, ES.macId), { token, macId: ES.macId, macAd: os.hostname().replace(/\.local$/, '') });
      ES.cihazlar = ES.cihazlar.filter(c => c.id !== id).concat([{ id, ad, token, tarih: Date.now(), son: 0 }]); esKaydet(); kod = null; uiBildir();
      return yanit(res, 200, cevap);
    }
    if (req.method === 'POST' && u === '/ih/esitle') {
      const c = ES.cihazlar.find(x => x.id === String(req.headers['x-cihaz'] || ''));
      if (!c) return yanit(res, 401, { hata: 'Bu telefon eşleştirilmemiş. Yeniden eşleştirin.' });
      const key = sha(c.token); let v;
      try { v = coz(key, await govde(req, 200 * 1024 * 1024)); } catch (e) { return yanit(res, 401, { hata: 'Eşleştirme geçersiz. Yeniden eşleştirin.' }); }
      if (Math.abs(Date.now() - (+v.zaman || 0)) > 10 * 60e3) return yanit(res, 400, { hata: 'Telefonun ve Mac\'in saati birbirinden çok farklı. Saat ayarlarını kontrol edin.' });
      const r = await rendererIste({ since: +v.since || 0, degisiklikler: v.degisiklikler || {}, cihaz: c.ad });
      c.son = Date.now(); esKaydet(); uiBildir();
      return yanit(res, 200, sifrele(key, r));
    }
    yanit(res, 404, { hata: 'Bulunamadı' });
  } catch (e) { console.error(e); try { yanit(res, 500, { hata: e.message || String(e) }); } catch (_) {} }
}
function sunucu(ac) {
  if (ac && !srv) { srvHata = ''; srv = http.createServer(istekIsle); srv.on('error', e => { srvHata = e.code === 'EADDRINUSE' ? 'Eşitleme kapısı (' + ESL_PORT + ') başka bir program tarafından kullanılıyor' : e.message; srv = null; uiBildir(); }); srv.listen(ESL_PORT, '0.0.0.0'); }
  else if (!ac && srv) { srv.close(); srv = null; }
}
ipcMain.handle('esl:durum', () => ({ acik: ES.acik, calisiyor: !!srv, hata: srvHata, port: ESL_PORT, ipler: ipler(), macAd: os.hostname().replace(/\.local$/, ''), kod: kod && Date.now() < kodSon ? kod : null, kodSon, cihazlar: ES.cihazlar.map(({ id, ad, tarih, son }) => ({ id, ad, tarih, son })) }));
ipcMain.handle('esl:ac', (_e, a) => { ES.acik = !!a; esKaydet(); sunucu(ES.acik); if (ES.acik && !ES.cihazlar.length) yeniKod(); return true; });
ipcMain.handle('esl:kod', () => { yeniKod(); return kod; });
ipcMain.handle('esl:sil', (_e, id) => { ES.cihazlar = ES.cihazlar.filter(c => c.id !== id); esKaydet(); uiBildir(); return true; });
ipcMain.handle('veri:yaz', (_e, k, v) => yaz(k, v));
ipcMain.handle('veri:bilgi', () => { const l = yedekler(); return { veri: VERI, yedek: YEDEK, sonYedek: l[l.length - 1] || null, yedekSayisi: l.length, gun: YEDEK_GUN, surum: app.getVersion(), icerik: surum(sayfa()) }; });
ipcMain.handle('veri:guncelle', () => guncellemeYukle());
ipcMain.handle('gun:denetle', async () => { try { return await denetle(); } catch (e) { return { hata: e.message || String(e) }; } });
ipcMain.handle('gun:kur', () => indirKur());
ipcMain.handle('gun:sayfa', () => shell.openExternal(SAYFA));
ipcMain.handle('veri:yedekAl', async () => { const h = await yedekAl(true); return h ? path.basename(h) : null; });
ipcMain.handle('veri:klasorAc', (_e, n) => shell.openPath(n === 'yedek' ? YEDEK : VERI));

let win = null, cikiyor = false;
function pencere(gizli) {
  win = new BrowserWindow({
    width: 1440, height: 920, minWidth: 900, minHeight: 600, show: false,
    title: 'İşte Hesap', backgroundColor: '#f4f6f5',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false }
  });
  win.loadFile(sayfa());
  if (!gizli) win.once('ready-to-show', () => win.show());
  // Mac'te kapatma düğmesi pencereyi gizler; program arka planda açık kalır (eşitleme için de)
  win.on('close', e => { if (process.platform === 'darwin' && !cikiyor) { e.preventDefault(); win.hide(); } });
  // uygulama dışına gitme yok; bağlantılar varsayılan tarayıcıda açılır
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/i.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) { e.preventDefault(); if (/^https?:/i.test(url)) shell.openExternal(url); } });
  win.on('closed', () => { win = null; });
}

function menu() {
  const mac = process.platform === 'darwin';
  const t = [
    ...(mac ? [{ label: 'İşte Hesap', submenu: [
      { role: 'about', label: 'İşte Hesap Hakkında' }, { type: 'separator' },
      { role: 'hide', label: 'İşte Hesap\'ı Gizle' }, { role: 'hideOthers', label: 'Diğerlerini Gizle' }, { role: 'unhide', label: 'Tümünü Göster' }, { type: 'separator' },
      { role: 'quit', label: 'İşte Hesap\'tan Çık' }] }] : []),
    { label: 'Dosya', submenu: [
      { label: 'Şimdi yedek al', click: async () => { const h = await yedekAl(true); dialog.showMessageBox(win, { type: 'info', message: h ? 'Yedek alındı' : 'Yedeklenecek kayıt yok', detail: h || '' }); } },
      { label: 'Yedek klasörünü aç', click: () => shell.openPath(YEDEK) },
      { label: 'Veri klasörünü aç', click: () => shell.openPath(VERI) },
      ...(ALICI ? [] : [{ label: 'Güncellemeleri denetle…', click: () => menudenDenetle() },
      { label: 'Dosyadan güncelleme yükle…', click: () => guncellemeYukle() }]),
      { type: 'separator' }, { label: 'Yazdır…', accelerator: 'CmdOrCtrl+P', click: () => win && win.webContents.print() },
      ...(mac ? [] : [{ type: 'separator' }, { role: 'quit', label: 'Çıkış' }])] },
    { label: 'Düzen', submenu: [
      { role: 'undo', label: 'Geri Al' }, { role: 'redo', label: 'Yinele' }, { type: 'separator' },
      { role: 'cut', label: 'Kes' }, { role: 'copy', label: 'Kopyala' }, { role: 'paste', label: 'Yapıştır' }, { role: 'selectAll', label: 'Tümünü Seç' }] },
    { label: 'Görünüm', submenu: [
      { role: 'reload', label: 'Yenile' }, { type: 'separator' },
      { role: 'resetZoom', label: 'Gerçek Boyut' }, { role: 'zoomIn', label: 'Yakınlaştır' }, { role: 'zoomOut', label: 'Uzaklaştır' }, { type: 'separator' },
      { role: 'togglefullscreen', label: 'Tam Ekran' }] },
    { label: 'Pencere', submenu: [{ role: 'minimize', label: 'Küçült' }, { role: 'zoom', label: 'Büyüt' }, ...(mac ? [{ type: 'separator' }, { role: 'front', label: 'Tümünü Öne Getir' }] : [{ role: 'close', label: 'Kapat' }])] }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(t));
}

if (!app.requestSingleInstanceLock()) { app.quit(); }
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); if (!win.isVisible()) win.show(); win.focus(); } else pencere(); });
  app.whenReady().then(async () => {
    app.setAboutPanelOptions({ applicationName: 'İşte Hesap', applicationVersion: app.getVersion(), copyright: 'Ladivu' });
    menu();
    // PDF ve yedek dosyası kaydederken nereye kaydedileceğini sor
    session.defaultSession.on('will-download', (_e, item) => {
      item.setSaveDialogOptions({ title: 'Kaydet', defaultPath: path.join(app.getPath('downloads'), item.getFilename()) });
    });
    try { await yedekAl(false); } catch (e) { console.error('yedek', e); }
    pencere();
    if (ES.acik) sunucu(true);
    app.on('activate', () => { if (win) { if (!win.isVisible()) win.show(); win.focus(); } else pencere(); });
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
  app.on('before-quit', async e => {
    if (cikiyor) return; e.preventDefault(); cikiyor = true;
    try { await Promise.all([...sira.values()].map(p => p.catch(() => {}))); await yedekAl(true); } catch (x) { console.error(x); }
    app.quit();
  });
}
