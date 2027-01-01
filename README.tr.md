# YouTube Klip Alıcı

[English](README.md) | **Türkçe**

Eklenti simgesine basınca YouTube videosunun altında bir panel açılır, tekrar basınca kapanır. Başlangıç ve bitişi yazarsın; videonun yalnızca o aralığı MP4, MP3 veya GIF olarak İndirilenler klasörüne iner.

## Kurulum (Edge / Chrome)

1. [Son sürümün](https://github.com/patislord/youtube-clip-maker/releases/latest) zip dosyasını indirip kalıcı bir klasöre çıkar. [Node.js](https://nodejs.org) kurulu olmalı.
2. `install.bat` dosyasını çalıştır. `yt-dlp` ve `ffmpeg`'i indirir, yardımcıyı tarayıcılara tanıtır. Windows uyarırsa **Ek bilgi > Yine de çalıştır**'ı seç.
3. `edge://extensions` (Chrome: `chrome://extensions`) sayfasında **Geliştirici modu**nu aç.
4. **Açılmışı yükle**'ye (Chrome'da **Paketlenmemiş öğe yükle**) tıkla ve `extension` klasörünü seç.
5. Yapboz simgesinden eklentiyi araç çubuğuna sabitle, açık YouTube sekmelerini yenile.

## Kullanım

1. Başlangıç ve bitişi yaz (`1:23`, `83`, `1:02:03`, `1:23.5`) ya da **Şu an** düğmesini kullan.
2. Formatı seç:
   - **MP4:** video. Görüntü biçimi ve 144p ile 2160p (4K) arasında kalite seçilebilir; videoda o kalite yoksa bir altı iner.
   - **MP3:** yalnızca ses, 192 kbps.
   - **GIF:** sessiz ve hareketli. En fazla 30 saniye, saniyede 15 kare, 144p ile 1080p arası. Kalite arttıkça dosya hızla büyür: 10 saniye 360p'de yaklaşık 7 MB, 1080p'de yaklaşık 50 MB.

   Dikey 9:16'da **Kırpma yeri** görüntüyü sola veya sağa kaydırır; dikey klip en fazla 1080x1920 olur.
3. **Klibi indir**'e bas. İndirme sürerken videoyu izleyebilir ya da sekmeyi kapatabilirsin.

Panel tarayıcının diliyle açılır. Sağdaki menüden 10 dilden birini seçebilirsin, seçimin hatırlanır.

## Bilinmesi gerekenler

- Proje klasörünü taşırsan eklentiyi yeni yerinden yüklemen yeterli.
- Güncellemek için klasörü yeni sürümle değiştir, `install.bat`'ı yeniden çalıştır ve eklentiyi yenile.
- YouTube değişip indirme bozulursa yardımcı, `yt-dlp`'yi kendisi güncelleyip bir kez daha dener.
- Canlı yayın, gizli, üyelere özel, yaş sınırlı ve kopya korumalı videolar desteklenmez.

## Yasal kullanım

Yalnızca sana ait, izin aldığın veya lisansı izin veren videoları indir; başkalarının içeriğini izinsiz paylaşma. YouTube'un şartları izinsiz indirmeyi kısıtlar. Kullanımdan sen sorumlusun.

## Kaldırma

1. `uninstall.bat` dosyasını çalıştır. Yardımcıyı, `yt-dlp` ve `ffmpeg`'i, tarayıcı kayıtlarını siler; indirdiğin klipler durur.
2. Eklentiyi tarayıcıdan kaldır.

## Lisans

[MIT](LICENSE)
