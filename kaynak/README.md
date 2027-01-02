# Kaynak ve kanallar

`index.html` programın **işaretli ana kaynağıdır**. Yayına giden dosyalar buradan derlenir; bu dosya doğrudan dağıtılmaz.

## Eklenti işaretleri

```
/*@siparis{*/  ...  /*@}*/      siparis eklentisi kanalda varsa kalır, yoksa tamamen silinir
/*@!ladivu{*/  ...  /*@}*/      ladivu eklentisi kanalda YOKSA kalır (boş tanımlar, genel metinler)
```

İşaretler iç içe kullanılabilir; HTML, CSS, JS ve metin içinde düz metin olarak aranır. Derlenen dosyada hiçbir işaret kalmaz ve kanala dahil olmayan eklentinin kodu dosyada bulunmaz.

Şu anki eklentiler:

| Eklenti   | İçerik |
|-----------|--------|
| `siparis` | Siparişler, üretim aşamaları, dizilim çizimi, iş emri, sevk, ana sayfa sipariş kutusu |
| `etiket`  | Ayarlar > Etiketler (koli/paket etiketi) |
| `ladivu`  | Ladivu'ya özel: katalog çizimleri (Strada, Stella, Emilio, Capella), BizimHesap aktarım düzeltmeleri, varsayılan firma adı |

Bir alıcıya özel modül veya bir modülün farklı hali için yeni bir ad verin (ör. `siparis-firmax`) ve kodu o adla işaretleyin; sadece o kanal alır.

## Kanallar

`kanallar/*.json` her alıcıyı tanımlar:

```json
{ "ad": "Ladivu", "eklentiler": ["siparis", "etiket", "ladivu"], "cikti": "../../guncelleme/index.html" }
```

Derlemek için: `python3 kaynak/derle.py kaynak/kanallar/ladivu.json`

Ladivu kanalının çıktısı `guncelleme/index.html`'dir (Mac, Windows ve Android buradan güncellenir). Diğer kanalların çıktısı `dagitim/` altına yazılır ve depoya konmaz.

> Not: Bu depo şu an herkese açık. Alıcıya özel ve gizli kalması gereken modüller eklenmeden önce depo gizli yapılmalı ve alıcı kanalları lisanslı bir dağıtım yerine taşınmalıdır.

## Lisans

- Lisans kodlarını yalnız Ladivu programındaki **Ayarlar → Lisanslar** sayfası üretir (`ladivu` eklentisi).
  İmza anahtarı (ECDSA P-256) orada bir kez oluşturulur; **gizli anahtar yalnız o programın kayıtlarında ve
  sahibin indirdiği yedek dosyasında durur, bu depoya asla konmaz.**
- Alıcı kanallarına yalnız **açık anahtar** gömülür: kanal dosyasına `"lisansAnahtari": "<açık anahtar>"` eklenir,
  `derle.py` bunu çıktıdaki `const LIS_PUB='';` yerine yazar.
- Kod biçimi `IH1.<veri>.<imza>`; veri `{i,f,m,b,s,t}` = kimlik, firma, modüller, başlangıç, bitiş, üretim tarihi.
- Alıcı programı geçerli kod olmadan açılmaz; süre dolunca **sadece okuma** (kayıtlar görünür/yazdırılır,
  yeni kayıt ve güncelleme yok). Lisansta olmayan modüllerin menüsü gizlenir.

### Alıcı kurulumu

- `kanallar/alici.json` standart alıcı kanalıdır (sipariş + etiket modülleri içinde; lisans hangisini açarsa o görünür).
  Her sürümde Ladivu ile birlikte derlenir: `python3 kaynak/derle.py kaynak/kanallar/alici.json` → `alici/index.html`.
- `alici/index.html` değişince `.github/workflows/alici.yml` Windows kurulumu, taşınabilir zip ve Android APK üretir
  (`alici-<no>` yayını). Windows'ta ayrı kimlik/klasör ve `%APPDATA%\Iste Hesap Alici` veri klasörü kullanılır,
  Android'de uygulama kimliği `com.istehesap.app`; ikisi de Ladivu kurulumuyla çakışmaz ve internetten güncelleme almaz.
