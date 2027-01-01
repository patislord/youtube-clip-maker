# install.ps1 ve uninstall.ps1'in ortak parçaları.
$ErrorActionPreference = 'Stop'

$name = 'com.youtube_clip_maker'
$target = Join-Path $env:LOCALAPPDATA 'YouTubeClipMaker'
# 3.0 öncesi sürümlerin kullandığı adlar; kurarken de kaldırırken de temizlenir.
$oldName = 'com.youtube_klip_alici'
$oldTarget = Join-Path $env:LOCALAPPDATA 'YouTubeKlipAlici'

# Windows dili Türkçe değilse İngilizce yazar.
$turkish = (Get-UICulture).TwoLetterISOLanguageName -eq 'tr'
function Get-Text($tr, $en) { if ($turkish) { $tr } else { $en } }

function Get-BrowserKeys($hostName) {
    foreach ($browser in 'Microsoft\Edge', 'Google\Chrome') { "HKCU:\Software\$browser\NativeMessagingHosts\$hostName" }
}

# Yardımcının tarayıcı kayıtlarını ve klasörünü siler.
function Remove-Helper($hostName, $folder) {
    foreach ($key in Get-BrowserKeys $hostName) {
        if (Test-Path $key) { Remove-Item $key -Recurse -Force }
    }
    if (-not (Test-Path -LiteralPath $folder)) { return }
    # Süren indirme dosyaları kilitler; yalnızca bu klasörden çalışan programlar durdurulur.
    $pattern = [WildcardPattern]::Escape($folder)
    Get-CimInstance Win32_Process |
        Where-Object { $_.ExecutablePath -like "$pattern\*" -or ($_.Name -eq 'node.exe' -and $_.CommandLine -like "*$pattern\host.js*") } |
        ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    for ($attempt = 1; Test-Path -LiteralPath $folder; $attempt++) {
        try { Remove-Item -LiteralPath $folder -Recurse -Force }
        catch {
            if ($attempt -ge 10) { throw }
            Start-Sleep -Milliseconds 300
        }
    }
}
