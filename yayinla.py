#!/usr/bin/env python3
"""Yeni sürüm yayınlama: guncelleme/index.html içindeki ih-surum numarasını okur,
guncelleme/surum.json dosyasını sha256 ve notlarla yeniden yazar.
Kullanım: python3 yayinla.py "Not 1" "Not 2" ..."""
import hashlib, json, re, sys, datetime, pathlib
kok = pathlib.Path(__file__).resolve().parent / 'guncelleme'
b = (kok / 'index.html').read_bytes()
m = re.search(rb'name="ih-surum" content="(\d+)"', b[:4096])
if not m: sys.exit('index.html içinde ih-surum bulunamadı')
eski = {}
try: eski = json.loads((kok / 'surum.json').read_text('utf-8'))
except Exception: pass
veri = {
  "surum": int(m.group(1)),
  "surumAdi": f"{1 + int(m.group(1)) // 100}.{int(m.group(1)) % 100:02d}",
  "tarih": datetime.date.today().isoformat(),
  "dosya": "index.html",
  "sha256": hashlib.sha256(b).hexdigest(),
  "enAzUygulama": eski.get("enAzUygulama", "1.2.0"),
  "notlar": sys.argv[1:] or eski.get("notlar", []),
}
(kok / 'surum.json').write_text(json.dumps(veri, ensure_ascii=False, indent=2) + '\n', 'utf-8')
print('surum.json yazıldı: sürüm', veri['surumAdi'], '(' + str(veri['surum']) + ')')
