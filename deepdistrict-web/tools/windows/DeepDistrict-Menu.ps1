# DeepDistrict - one menu for everything (start, update, find data, password, clean up).
# Lives in the kit's _files folder; DeepDistrict.bat next to _files opens it. Nothing changes without asking first.
$ErrorActionPreference = 'Continue'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$env:PYTHONIOENCODING = 'utf-8'
$Files = Split-Path -Parent $MyInvocation.MyCommand.Path
$Kit = Split-Path -Parent $Files
$Base = Split-Path -Parent $Kit
$NewVer = ''
$vf = Join-Path $Files 'deepdistrict-web\VERSION'
if (Test-Path $vf) { $NewVer = (Get-Content $vf -Raw).Trim() }
function Say($t, $c = 'Gray') { Write-Host $t -ForegroundColor $c }
function Py {
  foreach ($c in @('python', 'py')) { if (Get-Command $c -ErrorAction SilentlyContinue) { return $c } }
  Say 'Python is not installed. Install it from python.org (tick "Add python.exe to PATH"), then try again.' Red
  Say 'ยังไม่ได้ติดตั้ง Python — ติดตั้งจาก python.org (ติ๊ก "Add python.exe to PATH") แล้วลองใหม่' Red
  return $null
}
function Live {   # program folders that hold the real data, newest first (same rule as START)
  $h = [Environment]::GetFolderPath('UserProfile')
  $roots = @((Join-Path $h 'DeepDistrict'), (Join-Path $h 'Downloads'), [Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('MyDocuments')) | Select-Object -Unique
  $f = @()
  foreach ($r in $roots) {
    if (-not (Test-Path $r)) { continue }
    Get-ChildItem -Path $r -Filter 'start.bat' -Recurse -Depth 5 -File -ErrorAction SilentlyContinue | ForEach-Object {
      $db = Join-Path $_.DirectoryName 'server\data\deepdistrict.db'
      if (Test-Path $db) {
        $t = (Get-Item $db).LastWriteTime; $w = $db + '-wal'
        if ((Test-Path $w) -and ((Get-Item $w).LastWriteTime -gt $t)) { $t = (Get-Item $w).LastWriteTime }
        $f += [pscustomobject]@{ Dir = $_.DirectoryName; Changed = $t; Size = (Get-Item $db).Length }
      }
    }
  }
  $f = @($f | Sort-Object Dir -Unique)
  if (-not $f) { return @() }
  $max = ($f | Measure-Object Size -Maximum).Maximum
  return @($f | Where-Object { $_.Size -ge ($max / 2) } | Sort-Object Changed -Descending)
}
function Pause1 { Read-Host "`nPress Enter to go back to the menu / กด Enter เพื่อกลับไปที่เมนู" | Out-Null }

function Do-Start { & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $Files 'START-DeepDistrict.ps1') }
function Do-Update($extra) {
  $p = Py; if (-not $p) { return }
  if ($extra) { & $p (Join-Path $Files 'fix_all.py') $extra } else { & $p (Join-Path $Files 'fix_all.py') }
}
function Do-Usb {
  Say 'Plug in the USB drive / disk that holds your DeepDistrict data. / เสียบแฟลชไดรฟ์หรือดิสก์ที่มีข้อมูล' Cyan
  $d = Read-Host 'Drive letter, e.g. D  (Enter = cancel) / ใส่อักษรไดรฟ์ เช่น D'
  if (-not $d) { return }
  $d = $d.Trim().TrimEnd(':', '\') + ':\'
  if (-not (Test-Path $d)) { Say "Drive $d not found. / ไม่พบไดรฟ์ $d" Red; return }
  Do-Update $d
}
function Do-Password {
  $l = Live
  if (-not $l) { Say 'No DeepDistrict with data was found — choose 2 first. / ไม่พบโปรแกรมที่มีข้อมูล — เลือกข้อ 2 ก่อน' Red; return }
  $t = $l[0].Dir
  Say "Program folder: $t" Cyan
  Say 'Close the black DeepDistrict window first. A copy of the data is saved before the password changes.' Yellow
  Say 'ปิดหน้าต่างดำของ DeepDistrict ก่อน ระบบสำรองข้อมูลให้ก่อนเปลี่ยนรหัสผ่าน' Yellow
  $p = Py; if (-not $p) { return }
  $env:DD_DATA_DIR = Join-Path $t 'server\data'
  Push-Location $t; & $p (Join-Path $t 'tools\reset_password.py'); Pop-Location
  Remove-Item Env:\DD_DATA_DIR -ErrorAction SilentlyContinue
}
function Do-Cleanup {
  # old downloads only: release zips, old kit zips, old kit folders — never a folder that holds data, never this kit
  Say "Looking in: $Base" Cyan
  $items = @()
  Get-ChildItem -Path $Base -File -ErrorAction SilentlyContinue | Where-Object { $_.Name -match '^(deepdistrict-web-v\d+\.\d+r\d+|DeepDistrict-Kit-v\d+\.\d+r\d+)\.zip$' } | ForEach-Object {
    if ($NewVer -and $_.Name -match ('v' + ($NewVer -replace ' ', '') -replace '\.', '\.') + '\.zip$') { return }   # keep this version's download
    $items += $_
  }
  Get-ChildItem -Path $Base -Directory -ErrorAction SilentlyContinue | Where-Object { $_.Name -match '^DeepDistrict-Kit-v\d+\.\d+r\d+$' -and $_.FullName -ne $Kit } | ForEach-Object {
    $db = Get-ChildItem -Path $_.FullName -Recurse -Filter 'deepdistrict.db*' -File -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($db) { Say ("  kept (holds data): " + $_.Name) Green } else { $items += $_ }
  }
  if (-not $items) { Say 'Nothing old to clean up. / ไม่มีไฟล์เก่าให้ลบ' Green; return }
  Say 'These old downloads are no longer needed / ไฟล์เก่าที่ไม่ต้องใช้แล้ว:' Yellow
  $items | ForEach-Object { Say ('  - ' + $_.Name) }
  Say 'Your data and backup folders are not touched. / ข้อมูลและโฟลเดอร์สำรองไม่ถูกแตะต้อง' Green
  $a = Read-Host 'Move them to the Recycle Bin? / ย้ายไปถังขยะ? (y/N)'
  if ($a -notmatch '^[Yy]') { Say 'Nothing changed. / ไม่มีอะไรเปลี่ยน'; return }
  Add-Type -AssemblyName Microsoft.VisualBasic
  foreach ($i in $items) {
    if ($i.PSIsContainer) { [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteDirectory($i.FullName, 'OnlyErrorDialogs', 'SendToRecycleBin') }
    else { [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteFile($i.FullName, 'OnlyErrorDialogs', 'SendToRecycleBin') }
  }
  Say ("Done: {0} moved to the Recycle Bin. / เสร็จ ย้าย {0} รายการไปถังขยะ" -f $items.Count) Cyan
}

while ($true) {
  Clear-Host
  Say "  DeepDistrict  $NewVer" Cyan
  Say '  ─────────────────────────────────────────────'
  Say '  1  Start DeepDistrict                        เปิดโปรแกรม' White
  Say "  2  Update to $NewVer / repair (keeps data)   อัปเดต/ซ่อม (ข้อมูลอยู่ครบ)" White
  Say '  3  My data is on a USB drive / other disk    ข้อมูลอยู่ในแฟลชไดรฟ์/ดิสก์อื่น' White
  Say '  4  Forgot the admin password                 ลืมรหัสผ่านแอดมิน' White
  Say '  5  Clean up old downloads                    ลบไฟล์ดาวน์โหลดเก่า' White
  Say '  0  Close                                     ปิด' White
  Say '  ─────────────────────────────────────────────'
  Say '  New version? Choose 2 once, then 1 every day.  มีเวอร์ชันใหม่: เลือก 2 ครั้งเดียว แล้วใช้ 1 ทุกวัน' DarkGray
  $c = Read-Host "`n  Choose / เลือก"
  switch ($c.Trim()) {
    '1' { Do-Start; Start-Sleep 3; exit 0 }
    '2' { Do-Update $null; Pause1 }
    '3' { Do-Usb; Pause1 }
    '4' { Do-Password; Pause1 }
    '5' { Do-Cleanup; Pause1 }
    '0' { exit 0 }
    default { }
  }
}
