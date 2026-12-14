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
  platform: process.platform
});
