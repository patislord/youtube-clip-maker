# YouTube Klip Alıcı

Eklenti simgesine basınca YouTube videosunun altında bir panel açılır, tekrar basınca kapanır. Başlangıç ve bitişi yazarsın; videonun yalnızca o aralığı MP4 olarak İndirilenler klasörüne iner.

## Kurulum (Edge / Chrome)

1. `yardimci\kur.bat` dosyasını çalıştır. `yt-dlp` ve `ffmpeg`'i indirir, yardımcıyı tarayıcılara tanıtır. Node.js kurulu olmalı.
2. `edge://extensions` (Chrome: `chrome://extensions`) sayfasında **Geliştirici modu**nu aç.
3. **Açılmışı yükle**'ye (Chrome'da **Paketlenmemiş öğe yükle**) tıkla ve `eklenti` klasörünü seç.
4. Yapboz simgesinden eklentiyi araç çubuğuna sabitle, açık YouTube sekmelerini yenile.

## Kullanım

1. Başlangıç ve bitişi yaz (`1:23`, `83`, `1:02:03`, `1:23.5`) ya da **Şu an** düğmesini kullan.
2. Format ve kaliteyi seç. Dikey 9:16'da **Kırpma yeri** görüntüyü sola veya sağa kaydırır; dikey klip en fazla 1080x1920 olur.
3. **Klibi indir**'e bas. İndirme sürerken videoyu izleyebilir ya da sekmeyi kapatabilirsin.

Panelin dilini sağdaki **TR / EN** menüsünden değiştirebilirsin, seçimin hatırlanır.

## Bilinmesi gerekenler

- Proje klasörünü taşırsan `kur.bat`'ı yeniden çalıştır ve eklentiyi yeni yerinden yükle.
- YouTube değişip indirme bozulursa yardımcı, `yt-dlp`'yi kendisi güncelleyip bir kez daha dener.
- Canlı yayın, gizli, üyelere özel, yaş sınırlı ve kopya korumalı videolar desteklenmez.

## Yasal kullanım

Yalnızca sana ait, izin aldığın veya lisansı izin veren videoları indir; başkalarının içeriğini izinsiz paylaşma. YouTube'un şartları izinsiz indirmeyi kısıtlar. Kullanımdan sen sorumlusun.

## Kaldırma

Eklentiyi tarayıcıdan kaldır, `%LOCALAPPDATA%\YouTubeKlipAlici` klasörünü sil ve kayıt defterinde şu anahtarları kaldır:

- `HKCU\Software\Microsoft\Edge\NativeMessagingHosts\com.youtube_klip_alici`
- `HKCU\Software\Google\Chrome\NativeMessagingHosts\com.youtube_klip_alici`
