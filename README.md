# YouTube Clip Maker

**English** | [Türkçe](#türkçe)

![The clip panel under the YouTube player](docs/panel-en.png)

A Microsoft Edge / Google Chrome extension for Windows that downloads just the part of a YouTube video you want. Type a start and end time under the video, and that section is saved as an MP4 in your Downloads folder.

The interface is available in English and Turkish. Switch with the **EN / TR** menu in the panel; your choice is remembered.

> **Legal use only:** Download only videos you own, have permission to use, or that are licensed for reuse. See [Legal use](#legal-use).

## Features

- Downloads only the selected section, not the whole video
- Start and end times can be typed (`1:23`, `83`, `1:02:03`, `1:23.5`) or taken from the current playback position
- Original aspect ratio, or vertical 9:16 for Shorts, Reels and TikTok, with an adjustable crop position and live preview
- 1080p, 720p or the highest available quality, including 4K (vertical clips are at most 1080x1920)
- H.264 + AAC output that plays almost everywhere
- Downloads continue in the background, even if the tab is closed
- The panel is toggled from the toolbar icon

## Requirements

- 64-bit Windows (tested on Windows 11 with Edge)
- Microsoft Edge or Google Chrome, version 116 or newer
- [Node.js](https://nodejs.org), a current LTS release (tested with version 24)
- About 200 MB of disk space for the helper (roughly 400 MB during setup)

## Installation

1. Download or clone this repository to a permanent location.
2. Run `yardimci\kur.bat`. It downloads yt-dlp and ffmpeg, verifies their checksums, and registers the helper for the current Windows user. No administrator rights are needed.
3. Open `edge://extensions` or `chrome://extensions` and turn on **Developer mode**.
4. Click **Load unpacked** and select the `eklenti` folder.
5. Pin the extension to the toolbar and refresh any open YouTube tabs.

If you move the folder later, run `kur.bat` again and load the extension from its new location. The helper only accepts connections from the extension ID, which is derived from the folder path.

## Usage

1. Open a YouTube video and click the extension icon. The panel appears under the player.
2. Enter **Start** and **End**, or press **Now** to use the current position.
3. Choose **Format** and **Quality**. For vertical clips, **Crop position** moves the crop left or right.
4. Click **Download clip**. **Show in folder** then shows the file in Explorer.

## How it works

A browser extension cannot easily fetch and merge YouTube's separate audio and video streams, so the work is split in two:

| Part | Role |
|---|---|
| `eklenti/panel.js` | The panel shown under the player |
| `eklenti/i18n.js` | English and Turkish interface text |
| `eklenti/time.js` | Time parsing and formatting |
| `eklenti/background.js` | Connects the panel to the helper through native messaging |
| `yardimci/host.js` | Local helper: finds the streams with yt-dlp, then cuts, crops and encodes with ffmpeg |
| `yardimci/kur.ps1` | Installer, started by `kur.bat` |

The helper is installed to `%LOCALAPPDATA%\YouTubeKlipAlici`. It runs only while a request is being handled.

## Troubleshooting

- **"Helper not found":** run `yardimci\kur.bat` again.
- **"Waiting for YouTube's ad period":** this is normal. On videos with ads, YouTube only opens the file after a few seconds.
- **Downloads stop working after a YouTube change:** the helper updates yt-dlp and retries once when a lookup fails. If that does not help, delete `yt-dlp.exe` from the helper folder and run `kur.bat` again.

## Limitations

Live streams, the Shorts player, and private, members-only, age-restricted or DRM-protected videos are not supported.

## Uninstalling

1. Remove the extension from the browser.
2. Delete `%LOCALAPPDATA%\YouTubeKlipAlici`.
3. Delete these registry keys:
   - `HKCU\Software\Microsoft\Edge\NativeMessagingHosts\com.youtube_klip_alici`
   - `HKCU\Software\Google\Chrome\NativeMessagingHosts\com.youtube_klip_alici`

## Legal use

- Only download videos that you own, that you have the rights holder's permission to use, or whose license allows it (for example Creative Commons, within its terms).
- Do not re-upload or share other people's content without permission. Short length, giving credit or not making money does not by itself make it legal.
- YouTube's Terms of Service restrict downloading without permission.
- Copyright law differs between countries. You are responsible for how you use this tool and the clips you make.

This project is not affiliated with YouTube or Google. This section is general information, not legal advice.

[yt-dlp](https://github.com/yt-dlp/yt-dlp) and [ffmpeg](https://ffmpeg.org) are separate projects with their own licenses. They are downloaded during setup and are not included in this repository.

---

# Türkçe

![YouTube oynatıcısının altındaki klip paneli](docs/panel.png)

YouTube videosunun yalnızca istediğin bölümünü indiren, Windows için Microsoft Edge / Google Chrome eklentisi. Videonun altındaki panele başlangıç ve bitişi yazarsın, o aralık MP4 olarak İndirilenler klasörüne kaydedilir.

## Özellikler

- Videonun tamamını değil, yalnızca seçtiğin aralığı indirir
- Süreleri elle yazabilir ya da **Şu an** düğmesiyle videodan alabilirsin
- Orijinal görüntü veya Shorts, Reels ve TikTok için dikey 9:16; kırpma yeri ayarlanabilir
- 1080p, 720p veya en yüksek kalite (4K dahil; dikey klip en fazla 1080x1920)
- Sekmeyi kapatsan bile indirme arkada tamamlanır
- Türkçe ve İngilizce arayüz; panelin sağındaki **TR / EN** menüsünden değişir

## Kurulum

1. [Node.js](https://nodejs.org) kurulu olsun, bu depoyu kalıcı bir klasöre indir.
2. `yardimci\kur.bat` dosyasını çalıştır. yt-dlp ve ffmpeg'i indirip yardımcı programı kurar.
3. `edge://extensions` veya `chrome://extensions` sayfasında **Geliştirici modu**nu aç.
4. **Açılmışı yükle**'ye (Chrome'da **Paketlenmemiş öğe yükle**) tıkla ve `eklenti` klasörünü seç.
5. Eklentiyi araç çubuğuna sabitle, açık YouTube sekmelerini yenile.

Kullanım, sınırlamalar ve kaldırma adımları: [OKUBENİ.md](OKUBENİ.md)

## Yasal kullanım

- Yalnızca sana ait olan, hak sahibinden izin aldığın veya lisansı buna izin veren (ör. koşullarına uyarak Creative Commons) videoları indir.
- Başkalarının içeriğini izinsiz paylaşma veya yeniden yükleme. Klibin kısa olması, kaynak göstermek ya da para kazanmamak tek başına yasal hâle getirmez.
- YouTube'un Hizmet Şartları izinsiz indirmeyi kısıtlar.
- Telif yasaları ülkeye göre değişir. Bu aracı ve oluşturduğun klipleri nasıl kullandığından sen sorumlusun.

Bu projenin YouTube veya Google ile bağlantısı yoktur. Bu bölüm genel bilgidir, hukuki tavsiye değildir.
