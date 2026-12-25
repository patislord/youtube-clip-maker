# Yardımcıyı kurar: yt-dlp ve ffmpeg'i indirir, Edge ve Chrome'a tanıtır.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = 'Tls12'

$name = 'com.youtube_klip_alici'
$target = Join-Path $env:LOCALAPPDATA 'YouTubeKlipAlici'
$extension = Join-Path (Split-Path $PSScriptRoot) 'eklenti'
$utf8 = New-Object Text.UTF8Encoding $false

$node = (Get-Command node.exe -ErrorAction SilentlyContinue).Source
if (-not $node) { throw 'Node.js bulunamadı. https://nodejs.org adresinden kurup tekrar dene.' }

function Get-Verified($url, $sumsUrl, $file) {
    $asset = Split-Path $url -Leaf
    $sums = (New-Object Net.WebClient).DownloadString($sumsUrl)
    $line = $sums -split "`n" | Where-Object { $_.Trim() -match ('^\S+\s+\*?' + [regex]::Escape($asset) + '$') } | Select-Object -First 1
    if (-not $line) { throw "$asset için doğrulama kodu bulunamadı." }
    Invoke-WebRequest $url -OutFile $file -UseBasicParsing
    if ((Get-FileHash $file -Algorithm SHA256).Hash -ne ($line.Trim() -split '\s+')[0]) {
        Remove-Item $file
        throw "$asset doğrulanamadı, silindi."
    }
}

New-Item -ItemType Directory -Force $target | Out-Null

if (-not (Test-Path "$target\yt-dlp.exe")) {
    Write-Host 'yt-dlp indiriliyor...'
    $base = 'https://github.com/yt-dlp/yt-dlp/releases/latest/download'
    Get-Verified "$base/yt-dlp.exe" "$base/SHA2-256SUMS" "$target\yt-dlp.exe"
}
if (-not (Test-Path "$target\ffmpeg.exe")) {
    Write-Host 'ffmpeg indiriliyor (yaklaşık 200 MB)...'
    $base = 'https://github.com/yt-dlp/FFmpeg-Builds/releases/download/latest'
    $zip = "$target\ffmpeg.zip"
    Get-Verified "$base/ffmpeg-master-latest-win64-gpl.zip" "$base/checksums.sha256" $zip
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $archive = [IO.Compression.ZipFile]::OpenRead($zip)
    try {
        $entry = $archive.Entries | Where-Object { $_.Name -eq 'ffmpeg.exe' } | Select-Object -First 1
        [IO.Compression.ZipFileExtensions]::ExtractToFile($entry, "$target\ffmpeg.exe", $true)
    } finally { $archive.Dispose() }
    Remove-Item $zip
}

Copy-Item "$PSScriptRoot\host.js" $target -Force
[IO.File]::WriteAllText("$target\host.bat", "@echo off`r`nchcp 65001 >nul`r`n`"$node`" `"%~dp0host.js`"`r`n", $utf8)
$downloads = (New-Object -ComObject Shell.Application).Namespace('shell:Downloads').Self.Path
[IO.File]::WriteAllText("$target\config.json", (@{ downloads = $downloads } | ConvertTo-Json), $utf8)

# Paketlenmemiş eklentinin kimliği, klasör yolunun SHA-256 özetinden türetilir.
$hash = [Security.Cryptography.SHA256]::Create().ComputeHash([Text.Encoding]::Unicode.GetBytes($extension))
$id = -join ($hash[0..15] | ForEach-Object { [char](97 + ($_ -shr 4)); [char](97 + ($_ -band 15)) })
$manifest = @{
    name = $name
    description = 'YouTube Klip Alıcı yardımcısı'
    path = "$target\host.bat"
    type = 'stdio'
    allowed_origins = @("chrome-extension://$id/")
} | ConvertTo-Json
[IO.File]::WriteAllText("$target\$name.json", $manifest, $utf8)
foreach ($browser in 'Microsoft\Edge', 'Google\Chrome') {
    $key = "HKCU:\Software\$browser\NativeMessagingHosts\$name"
    New-Item $key -Force | Out-Null
    Set-Item $key "$target\$name.json"
}
Write-Host "Kurulum tamam. Eklenti kimliği: $id"
