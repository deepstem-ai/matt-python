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

function Unblock($dir) {   # no "Security Warning" pop-ups for the program's own .bat/.ps1 files (data files are not touched)
  Get-ChildItem -Path $dir -Recurse -File -Include *.bat, *.ps1, *.py -ErrorAction SilentlyContinue |
    Where-Object { $_.FullName -notmatch '\\server\\data\\' } | Unblock-File -ErrorAction SilentlyContinue
}
function Running {   # DeepDistrict servers running on this computer: @{Port; Version}
  $r = @()
  foreach ($port in 8000..8010) {
    try { $j = Invoke-RestMethod -Uri ("http://127.0.0.1:{0}/api/status" -f $port) -TimeoutSec 1; if ($j.version) { $r += [pscustomobject]@{ Port = $port; Version = $j.version } } } catch { }
  }
  return $r
}
function Stop-Old {   # an older DeepDistrict that is still running (often minimized) would keep showing the old version
  $old = @(Running | Where-Object { $_.Version -ne $NewVer })
  if (-not $old) { return }
  Say ('Closing the old DeepDistrict that is still running (v' + (($old | ForEach-Object { $_.Version }) -join ', v') + ')… / กำลังปิดโปรแกรมเวอร์ชันเก่าที่ยังเปิดอยู่') Yellow
  Get-CimInstance Win32_Process -Filter "Name like 'python%' or Name like 'py.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -match 'server[\\/]app\.py' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  Start-Sleep 2
  if (@(Running | Where-Object { $_.Version -ne $NewVer })) { Say 'An old DeepDistrict window is still open: close it (taskbar), then choose 1 again. / ยังมีหน้าต่างเก่าเปิดอยู่ ปิดที่แถบงานแล้วเลือก 1 ใหม่' Red }
  else { Say '✓ Old version closed (your data is saved). / ปิดเวอร์ชันเก่าแล้ว ข้อมูลบันทึกไว้ครบ' Green }
}
function Do-Start {   # brings the program up to this kit's version if needed (data untouched), then opens the sign-in page
  $p = Py; if (-not $p) { return $false }
  Stop-Old
  Say 'Starting DeepDistrict… / กำลังเปิด DeepDistrict…' Cyan
  $out = @(& $p (Join-Path $Files 'fix_all.py') --start 2>&1 | ForEach-Object { "$_" })
  $out | Where-Object { $_ -notmatch '^(START|OPEN)=' } | ForEach-Object { Say $_ }
  $o = $out | Where-Object { $_ -match '^OPEN=\d+$' } | Select-Object -Last 1
  if ($o) { Start-Process ('http://localhost:' + $o.Substring(5) + '/admin/'); return $true }
  $s = $out | Where-Object { $_ -match '^START=' } | Select-Object -Last 1
  if (-not $s) { return $false }
  $t = $s.Substring(6)
  Unblock $t
  # the server runs in a minimized window (closing it stops DeepDistrict); the browser opens the sign-in page by itself
  Start-Process -FilePath (Join-Path $t 'start.bat') -WorkingDirectory $t -WindowStyle Minimized
  Say ("Program folder: " + $t)
  $ok = $null
  foreach ($i in 1..20) { Start-Sleep 1; $ok = Running | Select-Object -First 1; if ($ok) { break } }
  if ($ok -and $ok.Version -eq $NewVer) {
    Say ("✓ DeepDistrict v{0} is running. The browser opens the sign-in page by itself." -f $ok.Version) Green
    Say ("  ✓ เปิดโปรแกรมเวอร์ชัน {0} แล้ว เบราว์เซอร์จะเปิดหน้าเข้าสู่ระบบให้เอง · มุมซ้ายบนต้องขึ้น v{0}" -f $ok.Version) Green
    return $true
  }
  if ($ok) { Say ("⚠ The running version is v{0}, not v{1}. Take a photo of this window and send it for help." -f $ok.Version, $NewVer) Red }
  else { Say '⚠ DeepDistrict did not start. Open the DeepDistrict window on the taskbar, take a photo and send it for help.' Red }
  return $false
}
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
function Do-Backup {
  $p = Py; if (-not $p) { return }
  & $p (Join-Path $Files 'fix_all.py') --backup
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

Unblock $Kit
while ($true) {
  Clear-Host
  Say "  DeepDistrict  $NewVer" Cyan
  Say '  ─────────────────────────────────────────────'
  Say '  1  Start DeepDistrict                        เปิดโปรแกรม' White
  Say "  2  Update to $NewVer / repair (keeps data)   อัปเดต/ซ่อม (ข้อมูลอยู่ครบ)" White
  Say '  3  My data is on a USB drive / other disk    ข้อมูลอยู่ในแฟลชไดรฟ์/ดิสก์อื่น' White
  Say '  4  Forgot the admin password                 ลืมรหัสผ่านแอดมิน' White
  Say '  5  Clean up old downloads                    ลบไฟล์ดาวน์โหลดเก่า' White
  Say '  6  Back up my data now                       สำรองข้อมูลตอนนี้' White
  Say '  0  Close                                     ปิด' White
  Say '  ─────────────────────────────────────────────'
  Say '  New version? Choose 2 once, then 1 every day.  มีเวอร์ชันใหม่: เลือก 2 ครั้งเดียว แล้วใช้ 1 ทุกวัน' DarkGray
  Say '  Backups are automatic (every 10 min) in  DeepDistrict Backups  in your user folder.  สำรองอัตโนมัติทุก 10 นาที' DarkGray
  $c = Read-Host "`n  Choose / เลือก"
  switch ($c.Trim()) {
    '1' { if (Do-Start) { Start-Sleep 4; exit 0 } else { Pause1 } }
    '2' { Do-Update $null; Pause1 }
    '3' { Do-Usb; Pause1 }
    '4' { Do-Password; Pause1 }
    '5' { Do-Cleanup; Pause1 }
    '6' { Do-Backup; Pause1 }
    '0' { exit 0 }
    default { }
  }
}
