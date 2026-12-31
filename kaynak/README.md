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
