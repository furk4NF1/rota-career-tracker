# Rota'yı açma

1. `Baslat.cmd` dosyasına çift tıkla.
2. Uygulama `http://127.0.0.1:8087` adresinde açılır. Açılan pencere açık kalmalıdır.
3. **Yeni başvuru** ile şirket ve pozisyon ekle; başvurunun durumunu seç.
4. Görüşme tarihini ekleyip durumu **Görüşme** seçersen ajandada görünür.
5. Başvuru formundaki **Sonraki adımın** bölümüne takip tarihi ve yapılacak işi yaz. **Takip planı** menüsünden geciken, bugünkü, yaklaşan ve tamamlanan adımları görebilirsin.

Takip adımlarını **Tamamla** ile işaretleyebilir, **Yeniden aç** ile bekleyenlere geri alabilirsin. Tarih veya yapılacak adım değişince takip yeniden bekleyen olur. **Takibi kaldır** seçeneği form kaydedildiğinde yalnızca takibi kaldırır. Her başvuruda tek bir güncel takip adımı tutulur; geçmiş görev arşivi oluşmaz. Bu işlem başvurunun aşamasını değiştirmez. Takipler yalnızca uygulama içinde gösterilir; otomatik e-posta veya sistem bildirimi gönderilmez.

Üst menüden başvurularına, görüşmelerine ve hazırlık rehberine geçebilirsin. Bilgisayarda başvuru kartını başka aşamaya sürükleyip bırakmak durumu kaydeder. Telefonda veya klavyeyle aynı işlem kartın altındaki durum menüsünden yapılır. Cihazında hareketleri azaltma seçeneği açıksa arayüz animasyonları kapatılır.

**Örneklerle keşfet**, altı kurgusal başvuru ekler. Üstteki **Örnekleri temizle** düğmesiyle kaldırabilirsin; kendi eklediğin kayıtlar silinmez.

Arama ve filtreler birlikte çalışır. **CSV indir**, o anda filtrelere uyan kayıtları indirir. CSV kişisel notlarını da içerir; paylaşmadan önce kontrol et.

## Kod değişince

Önce uygulamayı kapat, `Derle.cmd` dosyasını çalıştır ve `Baslat.cmd` ile tekrar aç. Başka bir bilgisayarda Java 17+, Node.js 22.18+ ve Maven gerekir. İlk kurulum paketleri internetten indirir.

## Veriler

Başvurular `backend/data/` klasöründedir. Sunucuyu kapatıp bu klasörü yedekleyebilirsin. Veritabanını silmek başvuruları siler. Bu klasör GitHub'a yüklenmemesi için `.gitignore` içinde dışarıda tutulur.

Takip planı güncellemesini ilk açışında gerekli alanlar mevcut veritabanına eklenir; eski başvurular ve notlar korunur. Güncellemeden önce sunucuyu kapatıp `backend/data/` klasörünü yedekle.

Bu sürüm tek kişi ve yerel kullanım içindir. Üye girişi ve internet üzerinden erişim yoktur. Görüşme saatleri bilgisayarının yerel saatine göredir; e-posta veya bildirim gönderilmez.

## Başvuru detayları ve süreç geçmişi

Başvuru kartına, liste görünümündeki **Detaylar** düğmesine veya bir görüşmeye tıklayarak detay penceresini açabilirsin. Şirket özeti, ilan bağlantısı, görüşme tarihi, sonraki takip adımı ve süreç geçmişi bu pencerededir. **Başvuruyu düzenle** ile bilgileri değiştirebilirsin.

- Pano veya düzenleme formundan yapılan durum değişiklikleri tarih ve saatiyle otomatik kaydedilir.
- **Yeni bir gelişme ekle** alanına en fazla 2.000 karakterlik not yazabilirsin. Notlara kaydedildikleri tarih ve saat eklenir.
- **Tümü / Aşamalar / Notlar** düğmeleri geçmişi filtreler. Yanlış yazılmış bir notu onay vererek silip yeniden ekleyebilirsin; otomatik aşama kayıtları tek tek silinmez.
- Eski başvurularda geçmiş takibi mevcut durumdan başlar; bilinmeyen geçmiş tarihler oluşturulmaz. Genel notların ve mevcut başvuruların korunur.
- CSV dosyası güncel başvuru bilgilerini içerir; süreç geçmişini içermez. Geçmiş dahil tam yedek için uygulamayı kapatıp `backend/data/` klasörünü kopyala. Başvuruyu silmek o başvurunun süreç geçmişini de siler.


## Mülakat hazırlığı

Bir başvuruyu açıp **Mülakat hazırlığı** bölümüne geç:

1. Beş hazırlık maddesini tamamladıkça işaretle. İlerleme çubuğu bu maddeleri ölçer; mülakat başarısı puanı değildir.
2. Önerilen sorulardan birini seç veya **Kendi sorunu ekle** ile soru oluştur. En fazla 12 soru saklayabilirsin; cevaplarını kendin yazarsın.
3. Görüşme sonrası neler sorulduğunu, iyi geçen noktaları ve geliştireceklerini yaz.
4. **Hazırlığı kaydet** düğmesine bas. İşaretlemeler ve metinler bu düğmeye basınca saklanır.

Soru en fazla 300, cevap 2.000, her değerlendirme alanı 3.000 karakter olabilir. Kaldırdığın soru ve cevap, hazırlığı kaydettiğinde silinir. Bölümler arasında geçerken taslak korunur; kaydetmeden kapatırken uyarı gösterilir. Başka pencerede kayıt değişmişse eski sürüm üzerine yazılmaz; taslağını kopyalayıp güncel kaydı yükleyebilirsin.

Her başvurunun bir güncel hazırlık alanı vardır; farklı görüşme turlarının ayrı arşivi tutulmaz. Mevcut genel notların ve süreç geçmişin korunur. Hazırlık verileri CSV özetinde bulunmaz; tam veritabanı yedeğine dahildir. Başvuruyu silersen ona ait hazırlık verileri de silinir.
