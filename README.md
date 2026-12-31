# İşte Hesap

Ladivu için ön muhasebe programı (cari hesaplar, satış/alış, kasa-banka, çek/senet, masraf, raporlar).

## Klasörler

- `guncelleme/` – Masaüstü uygulamasının otomatik güncelleme kaynağı.
  - `index.html` programın kendisi (tek dosya, çevrimdışı çalışır).
  - `surum.json` en son sürümün numarası, tarihi, sha256 özeti ve notları. Uygulama açılışta ve 6 saatte bir bu dosyaya bakar.
- `uygulama/` – Mac/Windows masaüstü kabuğu (Electron): pencere, menüler, veri klasörü, günlük otomatik yedek, güncelleme indirme.
- `mobil/` – Android uygulaması (Capacitor). `guncelleme/index.html` her değiştiğinde GitHub Actions APK derleyip **Releases** sayfasına koyar.
- `kaynak/` – Programın işaretli ana kaynağı, derleyici ve alıcı kanalları (ayrıntı: `kaynak/README.md`).
- `yayinla.py` – Yeni sürüm yayınlarken `surum.json` dosyasını üretir.

## Kayıtlar nerede?

Müşteri, satış, kasa vb. kayıtlar **bu depoda değil**, kullanıcının bilgisayarında durur:

- Mac: `~/Library/Application Support/Iste Hesap/Veriler` (günlük yedekler: `.../Yedekler`, son 30 gün)
- Windows: `%APPDATA%\Iste Hesap\Veriler` (yedekler: `...\Yedekler`)

## Windows kurulumu

`guncelleme/index.html` veya `uygulama/` her değiştiğinde GitHub Actions Windows'ta `IsteHesap-Kurulum-<sürüm>.exe` ve taşınabilir zip üretip **Releases** sayfasına `windows-<no>` etiketiyle koyar.

## Yeni sürüm yayınlama

1. `kaynak/index.html` dosyasında değişikliği yapın; içindeki `<meta name="ih-surum" content="N">` numarasını bir artırın ve `python3 kaynak/derle.py kaynak/kanallar/ladivu.json` ile `guncelleme/index.html` dosyasını üretin.
2. `python3 yayinla.py "Değişiklik 1" "Değişiklik 2"`
3. Değişiklikleri `main` dalına gönderin. Uygulamalar birkaç dakika içinde "Güncelleme var" düğmesini gösterir.

Uygulama kabuğunda (uygulama/) değişiklik gerekiyorsa `surum.json` içindeki `enAzUygulama` alanı yükseltilir; eski kabuklar o güncellemeyi kurmak yerine indirme sayfasını önerir.

## Android APK imzası

APK, depo ayarlarındaki iki gizli değerle imzalanır: `IH_KEYSTORE_B64` (imza anahtarının base64 hali) ve `IH_KS_PASS` (parolası). Bunlar tanımlı değilse derleme deneme imzasıyla yapılır ve sürüm "ön sürüm" olarak işaretlenir.
