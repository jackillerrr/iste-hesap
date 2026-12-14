'use strict';
const { app, BrowserWindow, ipcMain, Menu, shell, session, dialog, net } = require('electron');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;

app.setName('İşte Hesap');
app.setPath('userData', path.join(app.getPath('appData'), 'Iste Hesap'));
const KOK = app.getPath('userData');            // ~/Library/Application Support/Iste Hesap
const VERI = path.join(KOK, 'Veriler');
const YEDEK = path.join(KOK, 'Yedekler');
const YEDEK_GUN = 30;
fs.mkdirSync(VERI, { recursive: true });
fs.mkdirSync(YEDEK, { recursive: true });

/* ---- program güncellemesi: yeni index.html, imza gerektirmeden Guncelleme klasörüne konur ---- */
const PAKET = path.join(__dirname, 'app', 'index.html');
const GDIR = path.join(KOK, 'Guncelleme'), GUN = path.join(GDIR, 'index.html');
const surumYazi = t => { const m = /name="ih-surum" content="(\d+)"/.exec(String(t).slice(0, 4096)); return m ? +m[1] : 0; };
function surum(f) { try { const fd = fs.openSync(f, 'r'), b = Buffer.alloc(4096); fs.readSync(fd, b, 0, 4096, 0); fs.closeSync(fd); const m = /name="ih-surum" content="(\d+)"/.exec(b.toString('utf8')); return m ? +m[1] : 0; } catch (e) { return 0; } }
function sayfa() {
  if (fs.existsSync(GUN)) { if (surum(GUN) > surum(PAKET)) return GUN; try { fs.rmSync(GUN); } catch (e) {} }
  return PAKET;
}
/* ---- otomatik güncelleme: GitHub'daki iste-hesap deposundan ---- */
const GH = 'https://raw.githubusercontent.com/jackillerrr/iste-hesap/main/guncelleme/';
const SAYFA = 'https://github.com/jackillerrr/iste-hesap';
const surumKarsilastir = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); } return 0; };
async function getir(ad) { const r = await net.fetch(GH + ad + '?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw new Error('Sunucu yanıtı ' + r.status); return r; }
async function denetle() {
  const m = await (await getir('surum.json')).json(); const simdi = surum(sayfa());
  return { var: +m.surum > simdi, simdi, yeni: +m.surum, tarih: m.tarih || '', notlar: Array.isArray(m.notlar) ? m.notlar.map(String).slice(0, 30) : [],
    uygulamaGerekli: !!(m.enAzUygulama && surumKarsilastir(app.getVersion(), m.enAzUygulama) < 0), enAzUygulama: m.enAzUygulama || '', sayfa: SAYFA };
}
let indiriliyor = false;
async function indirKur() {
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
  if (!d.var) return dialog.showMessageBox(win, { type: 'info', message: 'Program güncel', detail: 'Yüklü sürüm: ' + d.simdi });
  const r = await dialog.showMessageBox(win, { type: 'info', buttons: ['Şimdi güncelle', 'Sonra'], defaultId: 0, cancelId: 1, message: 'Yeni sürüm var: ' + d.yeni, detail: d.notlar.map(x => '• ' + x).join('\n') });
  if (r.response === 0) { const s = await indirKur(); if (!s.ok) dialog.showMessageBox(win, { type: 'warning', message: 'Güncellenemedi', detail: s.hata }); }
}

async function guncellemeYukle() {
  const r = await dialog.showOpenDialog(win, { title: 'Güncelleme dosyasını seçin', properties: ['openFile'], filters: [{ name: 'İşte Hesap güncellemesi', extensions: ['html'] }] });
  if (r.canceled || !r.filePaths[0]) return;
  const f = r.filePaths[0], yeni = surum(f), simdi = surum(sayfa());
  let ok = false; try { const t = fs.readFileSync(f, 'utf8'); ok = yeni > 0 && t.includes('isteHesapMasaustu') && t.length > 100000; } catch (e) {}
  if (!ok) return dialog.showMessageBox(win, { type: 'warning', message: 'Bu dosya bir İşte Hesap güncellemesi değil.' });
  if (yeni <= simdi) return dialog.showMessageBox(win, { type: 'info', message: 'Bu sürüm zaten yüklü', detail: 'Yüklü sürüm: ' + simdi + ' · Seçilen dosya: ' + yeni });
  await Promise.all([...sira.values()].map(p => p.catch(() => {})));
  try { await yedekAl(true); } catch (e) {}
  fs.mkdirSync(GDIR, { recursive: true }); fs.copyFileSync(f, GUN);
  await dialog.showMessageBox(win, { type: 'info', message: 'Güncelleme yüklendi', detail: 'Sürüm ' + simdi + ' → ' + yeni + '. Kayıtlarınız yerinde; güncellemeden önce yedek alındı.' });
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
ipcMain.handle('veri:yaz', (_e, k, v) => yaz(k, v));
ipcMain.handle('veri:bilgi', () => { const l = yedekler(); return { veri: VERI, yedek: YEDEK, sonYedek: l[l.length - 1] || null, yedekSayisi: l.length, gun: YEDEK_GUN, surum: app.getVersion(), icerik: surum(sayfa()) }; });
ipcMain.handle('veri:guncelle', () => guncellemeYukle());
ipcMain.handle('gun:denetle', async () => { try { return await denetle(); } catch (e) { return { hata: e.message || String(e) }; } });
ipcMain.handle('gun:kur', () => indirKur());
ipcMain.handle('gun:sayfa', () => shell.openExternal(SAYFA));
ipcMain.handle('veri:yedekAl', async () => { const h = await yedekAl(true); return h ? path.basename(h) : null; });
ipcMain.handle('veri:klasorAc', (_e, n) => shell.openPath(n === 'yedek' ? YEDEK : VERI));

let win = null;
function pencere() {
  win = new BrowserWindow({
    width: 1440, height: 920, minWidth: 900, minHeight: 600, show: false,
    title: 'İşte Hesap', backgroundColor: '#f4f6f5',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false }
  });
  win.loadFile(sayfa());
  win.once('ready-to-show', () => win.show());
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
      { label: 'Güncellemeleri denetle…', click: () => menudenDenetle() },
      { label: 'Dosyadan güncelleme yükle…', click: () => guncellemeYukle() },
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
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(async () => {
    app.setAboutPanelOptions({ applicationName: 'İşte Hesap', applicationVersion: app.getVersion(), copyright: 'Ladivu' });
    menu();
    // PDF ve yedek dosyası kaydederken nereye kaydedileceğini sor
    session.defaultSession.on('will-download', (_e, item) => {
      item.setSaveDialogOptions({ title: 'Kaydet', defaultPath: path.join(app.getPath('downloads'), item.getFilename()) });
    });
    try { await yedekAl(false); } catch (e) { console.error('yedek', e); }
    pencere();
    app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) pencere(); });
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
  let cikiyor = false;
  app.on('before-quit', async e => {
    if (cikiyor) return; e.preventDefault(); cikiyor = true;
    try { await Promise.all([...sira.values()].map(p => p.catch(() => {}))); await yedekAl(true); } catch (x) { console.error(x); }
    app.quit();
  });
}
