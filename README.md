# İşte Hesap

Ladivu için ön muhasebe programı (cari hesaplar, satış/alış, kasa-banka, çek/senet, masraf, raporlar).

## Klasörler

- `guncelleme/` – Masaüstü uygulamasının otomatik güncelleme kaynağı.
  - `index.html` programın kendisi (tek dosya, çevrimdışı çalışır).
  - `surum.json` en son sürümün numarası, tarihi, sha256 özeti ve notları. Uygulama açılışta ve 6 saatte bir bu dosyaya bakar.
- `uygulama/` – Mac/Windows masaüstü kabuğu (Electron): pencere, menüler, veri klasörü, günlük otomatik yedek, güncelleme indirme.
- `yayinla.py` – Yeni sürüm yayınlarken `surum.json` dosyasını üretir.

## Kayıtlar nerede?

Müşteri, satış, kasa vb. kayıtlar **bu depoda değil**, kullanıcının bilgisayarında durur:

- Mac: `~/Library/Application Support/Iste Hesap/Veriler` (günlük yedekler: `.../Yedekler`, son 30 gün)

## Yeni sürüm yayınlama

1. `guncelleme/index.html` dosyasını yeni sürümle değiştirin; içindeki `<meta name="ih-surum" content="N">` numarasını bir artırın.
2. `python3 yayinla.py "Değişiklik 1" "Değişiklik 2"`
3. Değişiklikleri `main` dalına gönderin. Uygulamalar birkaç dakika içinde "Güncelleme var" düğmesini gösterir.

Uygulama kabuğunda (uygulama/) değişiklik gerekiyorsa `surum.json` içindeki `enAzUygulama` alanı yükseltilir; eski kabuklar o güncellemeyi kurmak yerine indirme sayfasını önerir.
