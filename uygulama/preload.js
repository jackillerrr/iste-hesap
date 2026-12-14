'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('isteHesapMasaustu', {
  oku: k => ipcRenderer.invoke('veri:oku', k),
  yaz: (k, v) => ipcRenderer.invoke('veri:yaz', k, v),
  bilgi: () => ipcRenderer.invoke('veri:bilgi'),
  yedekAl: () => ipcRenderer.invoke('veri:yedekAl'),
  klasorAc: n => ipcRenderer.invoke('veri:klasorAc', n),
  guncelle: () => ipcRenderer.invoke('veri:guncelle'),
  gunDenetle: () => ipcRenderer.invoke('gun:denetle'),
  gunKur: () => ipcRenderer.invoke('gun:kur'),
  gunSayfa: () => ipcRenderer.invoke('gun:sayfa'),
  anahtarlar: () => ipcRenderer.invoke('veri:anahtarlar'),
  esitleDinle: f => ipcRenderer.on('esitle:istek', async (_e, m) => { try { ipcRenderer.send('esitle:cevap', { no: m.no, r: await f(m.veri) }); } catch (x) { ipcRenderer.send('esitle:cevap', { no: m.no, hata: x.message || String(x) }); } }),
  eslDurum: () => ipcRenderer.invoke('esl:durum'),
  eslAc: a => ipcRenderer.invoke('esl:ac', a),
  eslKod: () => ipcRenderer.invoke('esl:kod'),
  eslSil: id => ipcRenderer.invoke('esl:sil', id),
  eslDegisti: f => ipcRenderer.on('esl:degisti', () => f()),
  platform: process.platform
});
