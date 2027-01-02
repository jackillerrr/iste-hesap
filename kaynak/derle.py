#!/usr/bin/env python3
"""İşte Hesap derleyici: işaretli kaynaktan kanala (alıcıya) özel program üretir.

İşaretler (kaynak dosyada, her bağlamda düz metin olarak aranır):
    /*@ad{*/ ... /*@}*/      -> 'ad' eklentisi kanalda varsa kalır, yoksa tamamen silinir
    /*@!ad{*/ ... /*@}*/     -> 'ad' eklentisi kanalda YOKSA kalır (yedek / boş tanımlar)
İç içe kullanılabilir. Çıktıda hiçbir işaret kalmaz.

Kullanım: python3 derle.py kanallar/ladivu.json [kaynak.html]
"""
import json, re, sys, pathlib, hashlib
ISARET = re.compile(r'/\*@(!?)([a-zA-Z0-9_-]+)\{\*/|/\*@\}\*/')

def derle(metin, eklentiler):
    eklentiler = set(eklentiler)
    out, yigin, poz = [], [], 0
    def acik():
        return all(yigin)
    for m in ISARET.finditer(metin):
        if acik():
            out.append(metin[poz:m.start()])
        if m.group(2):                       # açılış
            neg, ad = m.group(1) == '!', m.group(2)
            yigin.append((ad in eklentiler) != neg)
        else:                                # kapanış
            if not yigin:
                raise SystemExit(f'Fazla kapanış işareti, konum {m.start()}')
            yigin.pop()
        poz = m.end()
    if yigin:
        raise SystemExit('Kapanmamış eklenti işareti var')
    out.append(metin[poz:])
    return ''.join(out)

def isaretler(metin):
    return sorted({m.group(2) for m in ISARET.finditer(metin) if m.group(2)})

if __name__ == '__main__':
    kok = pathlib.Path(__file__).resolve().parent
    kanal_yolu = pathlib.Path(sys.argv[1])
    kanal = json.loads(kanal_yolu.read_text(encoding='utf-8'))
    kaynak = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else kok / 'index.html'
    metin = kaynak.read_text(encoding='utf-8')
    bilinen = isaretler(metin)
    bilinmeyen = [e for e in kanal.get('eklentiler', []) if e not in bilinen]
    if bilinmeyen:
        raise SystemExit('Kaynakta bulunmayan eklenti: ' + ', '.join(bilinmeyen))
    cikti = derle(metin, kanal.get('eklentiler', []))
    # alıcı kurulumlarına lisans doğrulama (açık) anahtarı gömülür; gizli anahtar asla burada olmaz
    anahtar = kanal.get('lisansAnahtari', '')
    if anahtar:
        if not re.fullmatch(r'[A-Za-z0-9_-]{80,100}', anahtar):
            raise SystemExit('lisansAnahtari açık anahtar biçiminde değil')
        if cikti.count("const LIS_PUB='';") != 1:
            raise SystemExit('Çıktıda lisans anahtarı yeri bulunamadı')
        cikti = cikti.replace("const LIS_PUB='';", f"const LIS_PUB='{anahtar}';")
    hedef = (kanal_yolu.parent / kanal['cikti']).resolve()
    hedef.parent.mkdir(parents=True, exist_ok=True)
    hedef.write_text(cikti, encoding='utf-8')
    print(f"{kanal.get('ad','?')}: {', '.join(kanal.get('eklentiler',[])) or 'yalnız çekirdek'} -> {hedef}  "
          f"({len(cikti.encode())} bayt, sha256 {hashlib.sha256(cikti.encode()).hexdigest()[:12]})")
