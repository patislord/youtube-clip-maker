# Yardımcıyı kaldırır: klasörünü ve tarayıcı kayıtlarını siler. İndirilen kliplere dokunmaz.
. "$PSScriptRoot\common.ps1"

Remove-Helper $name $target
Remove-Helper $oldName $oldTarget

Write-Host (Get-Text 'Yardımcı program kaldırıldı. İndirdiğin klipler duruyor.' 'The helper was removed. Your downloaded clips were kept.')
Write-Host (Get-Text 'Son adım: edge://extensions veya chrome://extensions sayfasından eklentiyi kaldır.' 'Last step: remove the extension on the edge://extensions or chrome://extensions page.')
