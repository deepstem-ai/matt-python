# DeepDistrict - open the newest kit from Downloads without the "Security Warning" (no Extract All needed).
# Installed by the kit menu into  %USERPROFILE%\DeepDistrict\Kit-Opener  with a Desktop icon "อัปเดต DeepDistrict".
# It only unpacks the kit zip and opens its menu; it never touches DeepDistrict data.
$ErrorActionPreference = 'Continue'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$Host.UI.RawUI.WindowTitle = 'DeepDistrict - new version'
$dl = Join-Path $env:USERPROFILE 'Downloads'
$zip = Get-ChildItem -Path $dl -Filter 'DeepDistrict-Kit-v*.zip' -File -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $zip) {
  Write-Host ''
  Write-Host '  No DeepDistrict kit in Downloads yet. Download the new DeepDistrict-Kit-v….zip first.' -ForegroundColor Yellow
  Write-Host '  ยังไม่พบไฟล์ DeepDistrict-Kit-v….zip ในโฟลเดอร์ Downloads กรุณาดาวน์โหลดไฟล์ชุดใหม่ก่อน' -ForegroundColor Yellow
  Write-Host ''; Read-Host '  Press Enter · กด Enter' | Out-Null; exit 1
}
Write-Host ('  Opening ' + $zip.Name + ' … / กำลังเปิดชุด ' + $zip.Name) -ForegroundColor Cyan
Unblock-File -Path $zip.FullName -ErrorAction SilentlyContinue          # the zip came from the internet: mark it as yours
$name = [IO.Path]::GetFileNameWithoutExtension($zip.Name)
$dest = Join-Path $dl $name
$menu = Join-Path $dest (Join-Path $name '_files\DeepDistrict-Menu.ps1')
try {
  Expand-Archive -Path $zip.FullName -DestinationPath $dest -Force -ErrorAction Stop
} catch {
  Write-Host ('  ⚠ Could not unpack: ' + $_.Exception.Message) -ForegroundColor Red
  Write-Host '  ⚠ แตกไฟล์ไม่สำเร็จ ปิดหน้าต่าง DeepDistrict ที่เปิดค้างไว้ แล้วลองอีกครั้ง' -ForegroundColor Red
  Read-Host '  Press Enter · กด Enter' | Out-Null; exit 1
}
Get-ChildItem -Path $dest -Recurse -File -ErrorAction SilentlyContinue | Unblock-File -ErrorAction SilentlyContinue
if (-not (Test-Path $menu)) { $menu = Get-ChildItem -Path $dest -Recurse -Filter 'DeepDistrict-Menu.ps1' -File | Select-Object -First 1 -ExpandProperty FullName }
if (-not $menu) { Write-Host '  ⚠ This zip is not a DeepDistrict kit.' -ForegroundColor Red; Read-Host '  Press Enter' | Out-Null; exit 1 }
& powershell -NoProfile -ExecutionPolicy Bypass -File $menu
