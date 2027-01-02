// İşte Hesap: Programın tek dosyalık sürümünü (guncelleme/index.html) Android uygulamasının web klasörüne kopyalar.
const fs = require('fs'), path = require('path');
const kaynak = path.join(__dirname, '..', process.env.IH_KAYNAK || 'guncelleme/index.html');  // alıcı kurulumu: IH_KAYNAK=alici/index.html
fs.mkdirSync(path.join(__dirname, 'www'), { recursive: true });
fs.copyFileSync(kaynak, path.join(__dirname, 'www', 'index.html'));
console.log('www/index.html hazır');
