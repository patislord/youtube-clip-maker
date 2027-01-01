# YouTube Clip Maker

**English** | [Türkçe](#türkçe)

![The clip panel under the YouTube player](docs/panel-en.png)

A Microsoft Edge / Google Chrome extension for Windows that downloads just the part of a YouTube video you want. Type a start and end time under the video, and that section is saved as an MP4, MP3 or GIF in your Downloads folder.

The interface is available in 10 languages: Deutsch, English, Español, Français, Italiano, Português, Türkçe, Русский, 日本語 and 한국어. It follows your browser's language; you can switch in the panel and your choice is remembered.

> **Legal use only:** Download only videos you own, have permission to use, or that are licensed for reuse. See [Legal use](#legal-use).

## Features

- Downloads only the selected section, not the whole video
- Saves it as MP4 video, MP3 audio (192 kbps) or an animated GIF
- Start and end times can be typed (`1:23`, `83`, `1:02:03`, `1:23.5`) or taken from the current playback position
- Original aspect ratio, or vertical 9:16 for Shorts, Reels and TikTok, with an adjustable crop position and live preview
- MP4 quality from 144p to 2160p (4K), or the highest available; if a video doesn't have the chosen quality, the next lower one is used (vertical clips are at most 1080x1920)
- H.264 + AAC video that plays almost everywhere
- GIFs up to 30 seconds long, from 144p to 1080p at 15 frames per second. Higher quality makes much larger files: 10 seconds is roughly 7 MB at 360p and 50 MB at 1080p
- Downloads continue in the background, even if the tab is closed
- The panel is toggled from the toolbar icon

## Requirements

- 64-bit Windows (tested on Windows 11 with Edge)
- Microsoft Edge or Google Chrome, version 116 or newer
- [Node.js](https://nodejs.org), a current LTS release (tested with version 24)
- About 100 MB of disk space for the helper (roughly 270 MB during setup)

## Installation

1. Download the zip from the [latest release](https://github.com/patislord/youtube-clip-maker/releases/latest) and extract it to a permanent folder.
2. Run `install.bat`. It downloads yt-dlp and ffmpeg, verifies their checksums, and registers the helper for the current Windows user. No administrator rights are needed.
3. Open `edge://extensions` or `chrome://extensions` and turn on **Developer mode**.
4. Click **Load unpacked** and select the `extension` folder.
5. Pin the extension to the toolbar and refresh any open YouTube tabs.

If you move the folder later, just load the extension from its new location. To update, replace the folder with the new release, run `install.bat` again and reload the extension.

## Usage

1. Open a YouTube video and click the extension icon. The panel appears under the player.
2. Enter **Start** and **End**, or press **Now** to use the current position.
3. Choose the **Format** (MP4, MP3 or GIF), then **Aspect** and **Quality** where they apply. For vertical clips, **Crop position** moves the crop left or right.
4. Click **Download clip**. **Show in folder** then shows the file in Explorer.

## How it works

A browser extension cannot easily fetch and merge YouTube's separate audio and video streams, so the work is split in two:

| Part | Role |
|---|---|
| `extension/panel.js` | The panel shown under the player |
| `extension/i18n.js` | Interface text in all languages |
| `extension/time.js` | Time parsing and formatting |
| `extension/background.js` | Connects the panel to the helper through native messaging |
| `helper/host.js` | Local helper: finds the streams with yt-dlp, then cuts, crops and encodes with ffmpeg |
| `helper/install.ps1`, `helper/uninstall.ps1` | Installer and uninstaller, started by `install.bat` and `uninstall.bat` |

The helper is installed to `%LOCALAPPDATA%\YouTubeClipMaker`. It runs only while a request is being handled.

## Troubleshooting

- **"Helper not found":** run `install.bat` again.
- **Windows warns about `install.bat`:** the script is not signed, so Windows may ask before running it. Choose **More info > Run anyway**, or **Run**.
- **"Waiting for YouTube's ad period":** this is normal. On videos with ads, YouTube only opens the file after a few seconds.
- **Downloads stop working after a YouTube change:** the helper updates yt-dlp and retries once when a lookup fails. If that does not help, delete `yt-dlp.exe` from the helper folder and run `install.bat` again.

## Limitations

Live streams, the Shorts player, and private, members-only, age-restricted or DRM-protected videos are not supported.

## Uninstalling

1. Run `uninstall.bat`. It removes the helper, yt-dlp, ffmpeg and the browser registration. Your downloaded clips are kept.
2. Remove the extension from the browser.

## Legal use

- Only download videos that you own, that you have the rights holder's permission to use, or whose license allows it (for example Creative Commons, within its terms).
- Do not re-upload or share other people's content without permission. Short length, giving credit or not making money does not by itself make it legal.
- YouTube's Terms of Service restrict downloading without permission.
- Copyright law differs between countries. You are responsible for how you use this tool and the clips you make.

This project is not affiliated with YouTube or Google. This section is general information, not legal advice.

[yt-dlp](https://github.com/yt-dlp/yt-dlp) and [ffmpeg](https://ffmpeg.org) are separate projects with their own licenses. They are downloaded during setup and are not included in this repository.

## License

[MIT](LICENSE)

---

# Türkçe

![YouTube oynatıcısının altındaki klip paneli](docs/panel.png)

YouTube videosunun yalnızca istediğin bölümünü indiren, Windows için Microsoft Edge / Google Chrome eklentisi. Videonun altındaki panele başlangıç ve bitişi yazarsın, o aralık MP4, MP3 veya GIF olarak İndirilenler klasörüne kaydedilir.

## Özellikler

- Videonun tamamını değil, yalnızca seçtiğin aralığı indirir
- MP4 video, MP3 ses (192 kbps) veya hareketli GIF (en fazla 30 saniye) olarak kaydeder
- Süreleri elle yazabilir ya da **Şu an** düğmesiyle videodan alabilirsin
- Orijinal görüntü veya Shorts, Reels ve TikTok için dikey 9:16; kırpma yeri ayarlanabilir
- MP4'te 144p'den 2160p'ye (4K), GIF'te 144p'den 1080p'ye kadar kalite seçenekleri; videoda seçtiğin kalite yoksa bir altı iner (dikey klip en fazla 1080x1920)
- Sekmeyi kapatsan bile indirme arkada tamamlanır
- 10 dilde arayüz; tarayıcının diliyle açılır, paneldeki menüden değişir

## Kurulum

1. [Node.js](https://nodejs.org) kurulu olsun. [Son sürümün](https://github.com/patislord/youtube-clip-maker/releases/latest) zip dosyasını indirip kalıcı bir klasöre çıkar.
2. `install.bat` dosyasını çalıştır. yt-dlp ve ffmpeg'i indirip yardımcı programı kurar.
3. `edge://extensions` veya `chrome://extensions` sayfasında **Geliştirici modu**nu aç.
4. **Açılmışı yükle**'ye (Chrome'da **Paketlenmemiş öğe yükle**) tıkla ve `extension` klasörünü seç.
5. Eklentiyi araç çubuğuna sabitle, açık YouTube sekmelerini yenile.

Kaldırmak için `uninstall.bat` dosyasını çalıştır, sonra eklentiyi tarayıcıdan kaldır.

Kullanım, güncelleme ve sınırlamalar: [README.tr.md](README.tr.md)

## Yasal kullanım

- Yalnızca sana ait olan, hak sahibinden izin aldığın veya lisansı buna izin veren (ör. koşullarına uyarak Creative Commons) videoları indir.
- Başkalarının içeriğini izinsiz paylaşma veya yeniden yükleme. Klibin kısa olması, kaynak göstermek ya da para kazanmamak tek başına yasal hâle getirmez.
- YouTube'un Hizmet Şartları izinsiz indirmeyi kısıtlar.
- Telif yasaları ülkeye göre değişir. Bu aracı ve oluşturduğun klipleri nasıl kullandığından sen sorumlusun.

Bu projenin YouTube veya Google ile bağlantısı yoktur. Bu bölüm genel bilgidir, hukuki tavsiye değildir.

## Lisans

[MIT](LICENSE)
