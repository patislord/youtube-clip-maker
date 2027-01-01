# Yardımcıyı kurar: yt-dlp ve ffmpeg'i indirir, Edge ve Chrome'a tanıtır.
. "$PSScriptRoot\common.ps1"
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = 'Tls12'

$extension = Join-Path (Split-Path $PSScriptRoot) 'extension'
$utf8 = New-Object Text.UTF8Encoding $false

$node = (Get-Command node.exe -ErrorAction SilentlyContinue).Source
if (-not $node) { throw (Get-Text 'Node.js bulunamadı. https://nodejs.org adresinden kurup tekrar dene.' 'Node.js was not found. Install it from https://nodejs.org and try again.') }

# İndirme yarıda kalırsa eksik dosya sağlam sanılmasın diye, asıl adını doğrulanınca alır.
function Get-Verified($url, $sumsUrl, $file) {
    $asset = Split-Path $url -Leaf
    $sums = (New-Object Net.WebClient).DownloadString($sumsUrl)
    $line = $sums -split "`n" | Where-Object { $_.Trim() -match ('^\S+\s+\*?' + [regex]::Escape($asset) + '$') } | Select-Object -First 1
    if (-not $line) { throw (Get-Text "$asset için doğrulama kodu bulunamadı." "No checksum was found for $asset.") }
    Invoke-WebRequest $url -OutFile "$file.part" -UseBasicParsing
    if ((Get-FileHash "$file.part" -Algorithm SHA256).Hash -ne ($line.Trim() -split '\s+')[0]) {
        Remove-Item "$file.part"
        throw (Get-Text "$asset doğrulanamadı, silindi." "$asset failed verification and was deleted.")
    }
    Move-Item "$file.part" $file -Force
}

New-Item -ItemType Directory -Force $target | Out-Null

# Eski sürümden geçenlerde yt-dlp ve ffmpeg yeniden inmesin.
foreach ($file in 'yt-dlp.exe', 'ffmpeg.exe') {
    if ((Test-Path "$oldTarget\$file") -and -not (Test-Path "$target\$file")) { Move-Item "$oldTarget\$file" $target }
}

if (-not (Test-Path "$target\yt-dlp.exe")) {
    Write-Host (Get-Text 'yt-dlp indiriliyor...' 'Downloading yt-dlp...')
    $base = 'https://github.com/yt-dlp/yt-dlp/releases/latest/download'
    Get-Verified "$base/yt-dlp.exe" "$base/SHA2-256SUMS" "$target\yt-dlp.exe"
}
if (-not (Test-Path "$target\ffmpeg.exe")) {
    Write-Host (Get-Text 'ffmpeg indiriliyor (yaklaşık 90 MB)...' 'Downloading ffmpeg (about 90 MB)...')
    $base = 'https://github.com/yt-dlp/FFmpeg-Builds/releases/download/latest'
    $zip = "$target\ffmpeg.zip"
    Get-Verified "$base/ffmpeg-master-latest-win64-gpl-shared.zip" "$base/checksums.sha256" $zip
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $archive = [IO.Compression.ZipFile]::OpenRead($zip)
    try {
        # ffmpeg.exe en son çıkar; yarıda kalan kurulum tamamlanmış sanılmaz.
        foreach ($dll in $archive.Entries | Where-Object { $_.FullName -like '*/bin/*.dll' }) {
            [IO.Compression.ZipFileExtensions]::ExtractToFile($dll, "$target\$($dll.Name)", $true)
        }
        $entry = $archive.Entries | Where-Object { $_.Name -eq 'ffmpeg.exe' } | Select-Object -First 1
        [IO.Compression.ZipFileExtensions]::ExtractToFile($entry, "$target\ffmpeg.exe.part", $true)
    } finally { $archive.Dispose() }
    Move-Item "$target\ffmpeg.exe.part" "$target\ffmpeg.exe"
    Remove-Item $zip
}
# Windows'un program sıkıştırması: dosyalar aynı çalışır, diskte çok daha az yer kaplar. Desteklenmeyen diskte atlanır.
Get-ChildItem "$target\*" -Include 'ffmpeg.exe', '*.dll' | ForEach-Object { compact.exe /c /exe:lzx $_.FullName | Out-Null }

Copy-Item -LiteralPath "$PSScriptRoot\host.js" $target -Force
[IO.File]::WriteAllText("$target\host.bat", "@echo off`r`nchcp 65001 >nul`r`n`"$node`" `"%~dp0host.js`"`r`n", $utf8)
$downloads = (New-Object -ComObject Shell.Application).Namespace('shell:Downloads').Self.Path
[IO.File]::WriteAllText("$target\config.json", (@{ downloads = $downloads } | ConvertTo-Json), $utf8)

# Eklentinin kimliği, manifest.json'daki "key" değerinin SHA-256 özetinden türer; klasör taşınsa da değişmez.
$publicKey = (Get-Content -LiteralPath "$extension\manifest.json" -Raw | ConvertFrom-Json).key
$hash = [Security.Cryptography.SHA256]::Create().ComputeHash([Convert]::FromBase64String($publicKey))
$id = -join ($hash[0..15] | ForEach-Object { [char](97 + ($_ -shr 4)); [char](97 + ($_ -band 15)) })
$manifest = @{
    name = $name
    description = 'YouTube Clip Maker helper'
    path = "$target\host.bat"
    type = 'stdio'
    allowed_origins = @("chrome-extension://$id/")
} | ConvertTo-Json
[IO.File]::WriteAllText("$target\$name.json", $manifest, $utf8)
foreach ($key in Get-BrowserKeys $name) {
    New-Item $key -Force | Out-Null
    Set-Item $key "$target\$name.json"
}
Remove-Helper $oldName $oldTarget

Write-Host (Get-Text 'Yardımcı program kuruldu.' 'The helper is installed.')
Write-Host (Get-Text 'Son adım: edge://extensions veya chrome://extensions sayfasında Geliştirici modunu aç ve şu klasörü yükle:' 'Last step: turn on Developer mode on the edge://extensions or chrome://extensions page and load this folder:')
Write-Host $extension
