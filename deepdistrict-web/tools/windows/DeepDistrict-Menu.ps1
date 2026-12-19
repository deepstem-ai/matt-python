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
function Web-Auto {   # automatic website updates (menu 8): the website gets this version's program too (never any data)
  $p = Py; if (-not $p) { return }
  & $p (Join-Path $Files 'pa_deploy.py') --auto
}
function Do-Web {     # menu 7: put DeepDistrict on PythonAnywhere the first time, or update the website
  $p = Py; if (-not $p) { return }
  & $p (Join-Path $Files 'pa_deploy.py')
}
function Do-WebAuto { # menu 8: automatic website updates on / off
  $p = Py; if (-not $p) { return }
  & $p (Join-Path $Files 'pa_deploy.py') --toggle
}
function Do-Domain {  # menu 9: the centre's own domain (paid PythonAnywhere plans)
  $p = Py; if (-not $p) { return }
  & $p (Join-Path $Files 'pa_deploy.py') --own-domain
}
function Do-WebPassword {  # menu 10: the website's admin password, set again by the owner
  $p = Py; if (-not $p) { return }
  & $p (Join-Path $Files 'pa_deploy.py') --web-password
}
function Do-Start {   # brings the program up to this kit's version if needed (data untouched), then opens the sign-in page
  $p = Py; if (-not $p) { return $false }
  Stop-Old
  Say 'Starting DeepDistrict… / กำลังเปิด DeepDistrict…' Cyan
  $out = @(& $p (Join-Path $Files 'fix_all.py') --start 2>&1 | ForEach-Object { "$_" })
  $out | Where-Object { $_ -notmatch '^(START|OPEN)=' } | ForEach-Object { Say $_ }
  $o = $out | Where-Object { $_ -match '^OPEN=\d+$' } | Select-Object -Last 1
  if ($o) { Start-Process ('http://localhost:' + $o.Substring(5) + '/admin/'); Web-Auto; return $true }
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
    Web-Auto
    return $true
  }
  if ($ok) { Say ("⚠ The running version is v{0}, not v{1}. Take a photo of this window and send it for help." -f $ok.Version, $NewVer) Red }
  else { Say '⚠ DeepDistrict did not start. Open the DeepDistrict window on the taskbar, take a photo and send it for help.' Red }
  return $false
}
function Do-Update($extra) {
  $p = Py; if (-not $p) { return }
  if ($extra) { & $p (Join-Path $Files 'fix_all.py') $extra } else { & $p (Join-Path $Files 'fix_all.py') }
  Web-Auto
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
  Get-ChildItem -Path $Base -File -ErrorAction SilentlyContinue | Where-Object { $_.Name -match '^(deepdistrict-web-v\d+\.\d+r\d+(\.\d+)?|DeepDistrict-Kit-v\d+\.\d+r\d+(\.\d+)?)\.zip$' } | ForEach-Object {
    if ($NewVer -and $_.Name -match ('v' + ($NewVer -replace ' ', '') -replace '\.', '\.') + '\.zip$') { return }   # keep this version's download
    $items += $_
  }
  Get-ChildItem -Path $Base -Directory -ErrorAction SilentlyContinue | Where-Object { $_.Name -match '^DeepDistrict-Kit-v\d+\.\d+r\d+(\.\d+)?$' -and $_.FullName -ne $Kit } | ForEach-Object {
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

function Bar($t, $c = 'DarkCyan') {   # a coloured title bar across the window
  $w = [Math]::Max(60, [Math]::Min(78, $Host.UI.RawUI.WindowSize.Width - 2))
  Write-Host ''
  Write-Host ('  ' + $t).PadRight($w) -ForegroundColor White -BackgroundColor $c
}
function Screen($t) { Clear-Host; Bar $t; Write-Host '' }   # each action starts on a clean screen
$script:Sel = '1'          # the highlighted menu item (arrow keys move it, Enter opens it)
function Item($k, $en, $th, $c = 'Cyan', $tag = '', $tagc = 'DarkGray') {
  $on = ($k -eq $script:Sel)
  Write-Host $(if ($on) { ' > ' } else { '   ' }) -ForegroundColor Yellow -NoNewline
  Write-Host (' ' + $k.PadRight(2) + ' ') -ForegroundColor Black -BackgroundColor $c -NoNewline
  if ($on) {
    Write-Host ('  ' + $en.PadRight(36)) -ForegroundColor Black -BackgroundColor Yellow -NoNewline
    Write-Host $th -ForegroundColor Black -BackgroundColor Yellow -NoNewline
  } else {
    Write-Host ('  ' + $en.PadRight(36)) -ForegroundColor White -NoNewline
    Write-Host $th -ForegroundColor Gray -NoNewline
  }
  if ($tag) { Write-Host ('  ' + $tag) -ForegroundColor $tagc } else { Write-Host '' }
}
$Order = @('1', '6', '2', '7', '8', '9', '10', '3', '4', '5', '0')   # top-to-bottom order on screen
function Ask-Choice {
  # Arrow keys + Enter, or press the number directly (1 then 0 = 10). Falls back to typing when keys cannot be read.
  try { $null = $Host.UI.RawUI.KeyAvailable } catch { return (Read-Host ' ').Trim() }
  while ($true) {
    $k = $Host.UI.RawUI.ReadKey('NoEcho,IncludeKeyDown')
    $v = $k.VirtualKeyCode; $ch = [string]$k.Character
    if ($v -eq 38 -or $v -eq 40) {          # up / down
      $i = [Array]::IndexOf($Order, $script:Sel); if ($i -lt 0) { $i = 0 }
      $i = if ($v -eq 38) { ($i - 1 + $Order.Count) % $Order.Count } else { ($i + 1) % $Order.Count }
      $script:Sel = $Order[$i]; return ''   # redraw with the new highlight
    }
    if ($v -eq 13) { return $script:Sel }   # Enter
    if ($v -eq 27) { return '' }            # Esc: just redraw
    if ($ch -match '^[0-9]$') {
      if ($ch -eq '1') {                     # 1 or 10? wait a moment for a 0
        $t = [Diagnostics.Stopwatch]::StartNew()
        while ($t.ElapsedMilliseconds -lt 700) {
          if ($Host.UI.RawUI.KeyAvailable) {
            $k2 = $Host.UI.RawUI.ReadKey('NoEcho,IncludeKeyDown')
            if ([string]$k2.Character -eq '0') { $script:Sel = '10'; return '10' }
            break
          }
          Start-Sleep -Milliseconds 30
        }
      }
      $script:Sel = $ch; return $ch
    }
  }
}
function Section($en, $th) { Write-Host ''; Write-Host ('   ' + $en.ToUpper() + '  ·  ' + $th) -ForegroundColor DarkCyan }
function LocalUp {   # quick check (well under a second): is DeepDistrict open on this computer?
  foreach ($port in 8000..8003) {
    $c = New-Object Net.Sockets.TcpClient
    try { if ($c.ConnectAsync('127.0.0.1', $port).Wait(120) -and $c.Connected) { return $port } } catch { } finally { $c.Close() }
  }
  return 0
}
function WebConf {
  $f = Join-Path ([Environment]::GetFolderPath('UserProfile')) '.deepdistrict\pythonanywhere.json'
  try { return (Get-Content $f -Raw -Encoding UTF8 | ConvertFrom-Json) } catch { return $null }
}
function Pause1 {
  Write-Host ''
  Write-Host '  Press Enter to go back to the menu  ·  กด Enter เพื่อกลับไปที่เมนู ' -ForegroundColor Black -BackgroundColor Gray -NoNewline
  Read-Host | Out-Null
}

$Host.UI.RawUI.WindowTitle = "DeepDistrict $NewVer"
try { $Host.UI.RawUI.BackgroundColor = 'Black'; $Host.UI.RawUI.ForegroundColor = 'Gray' } catch { }
Clear-Host
Unblock $Kit
function Install-Opener {   # a Desktop icon that opens the next kit from Downloads with no "Security Warning" and no Extract All
  try {
    $src = Join-Path $Files 'Open-New-Kit.ps1'; if (-not (Test-Path $src)) { return }
    $home2 = Join-Path $env:USERPROFILE 'DeepDistrict\Kit-Opener'
    New-Item -ItemType Directory -Force -Path $home2 | Out-Null
    $dst = Join-Path $home2 'Open-New-Kit.ps1'
    Copy-Item $src $dst -Force; Unblock-File $dst -ErrorAction SilentlyContinue
    $desk = [Environment]::GetFolderPath('Desktop'); if (-not $desk) { return }
    $lnk = Join-Path $desk 'อัปเดต DeepDistrict.lnk'
    if (Test-Path $lnk) { return }
    $sh = New-Object -ComObject WScript.Shell; $s = $sh.CreateShortcut($lnk)
    $s.TargetPath = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
    $s.Arguments = '-NoProfile -ExecutionPolicy Bypass -File "' + $dst + '"'
    $s.WorkingDirectory = $home2
    $s.Description = 'Open the newest DeepDistrict kit from Downloads (no Extract All, no warning)'
    $ico = Join-Path $Files 'deepdistrict-web\assets\images\brand\deepdistrict.ico'
    if (Test-Path $ico) { Copy-Item $ico (Join-Path $home2 'deepdistrict.ico') -Force; $s.IconLocation = (Join-Path $home2 'deepdistrict.ico') }
    $s.Save()
  } catch { }
}
Install-Opener
while ($true) {
  Clear-Host
  if (-not $script:Quick -or $null -eq $web) { $up = LocalUp; $web = WebConf }   # moving the highlight redraws without re-checking
  Bar ("DeepDistrict   v$NewVer") 'DarkBlue'
  Write-Host '   ' -NoNewline
  if ($up) { Write-Host '● Open on this computer · เปิดอยู่ในเครื่องนี้' -ForegroundColor Green -NoNewline }
  else { Write-Host '○ Not open · ยังไม่ได้เปิด' -ForegroundColor DarkGray -NoNewline }
  if ($web -and $web.user) {
    $auto = if ($web.auto) { 'auto-update ON' } else { 'auto-update off' }
    $addr = if ($web.domain) { $web.domain } else { $web.user + '.pythonanywhere.com' }
    Write-Host ('    Website: ' + $addr + ' · ' + $auto) -ForegroundColor $(if ($web.auto) { 'Green' } else { 'Yellow' })
  } else { Write-Host '' }

  Section 'Every day' 'ใช้ทุกวัน'
  Item '1' 'Start DeepDistrict' 'เปิดโปรแกรม' 'Green'
  Item '6' 'Back up my data now' 'สำรองข้อมูลตอนนี้' 'Green' '(also automatic every 10 min)'
  Section 'New version' 'เวอร์ชันใหม่'
  Item '2' "Update to $NewVer / repair" 'อัปเดต/ซ่อม (ข้อมูลอยู่ครบ)' 'Cyan'
  Section 'Website' 'เว็บไซต์ PythonAnywhere'
  Item '7' 'Put online / update the website' 'ขึ้นเว็บ / อัปเดตเว็บ' 'Magenta'
  $a8 = if ($web -and $web.auto) { @('ON', 'Green') } elseif ($web -and $web.user) { @('off', 'Yellow') } else { @('choose 7 first', 'DarkGray') }
  Item '8' 'Automatic website updates on/off' 'เปิด/ปิด อัปเดตเว็บอัตโนมัติ' 'Magenta' $a8[0] $a8[1]
  Item '9' 'Use my own domain (deepdistrict.si)' 'ใช้โดเมนของตัวเอง' 'Magenta'
  Item '10' 'Forgot the WEBSITE admin password' 'ลืมรหัสผ่านแอดมินบนเว็บ' 'Magenta'
  Section 'Help' 'ช่วยเหลือ'
  Item '3' 'Data on a USB drive / other disk' 'ข้อมูลอยู่ในแฟลชไดรฟ์' 'DarkYellow'
  Item '4' 'Forgot the admin password (this PC)' 'ลืมรหัสผ่านแอดมิน (ในเครื่อง)' 'DarkYellow'
  Item '5' 'Clean up old downloads' 'ลบไฟล์ดาวน์โหลดเก่า' 'DarkYellow'
  Write-Host ''
  Item '0' 'Close' 'ปิด' 'DarkGray'
  Write-Host ''
  Write-Host '   New version? Choose 2 once, then 1 every day.  ·  มีเวอร์ชันใหม่: เลือก 2 ครั้งเดียว แล้วใช้ 1 ทุกวัน' -ForegroundColor DarkGray
  Write-Host '   Next kit: download the zip, then double-click "อัปเดต DeepDistrict" on the Desktop (no Extract All, no warning).' -ForegroundColor DarkGray
  Write-Host '   ชุดถัดไป: ดาวน์โหลด zip แล้วดับเบิลคลิกไอคอน "อัปเดต DeepDistrict" บนหน้าจอ (ไม่ต้อง Extract ไม่มีหน้าต่างเตือน)' -ForegroundColor DarkGray
  Write-Host ''
  Write-Host '   Press a number, or move with ↑ ↓ and press Enter · กดหมายเลข หรือเลื่อนด้วยลูกศร ↑ ↓ แล้วกด Enter ' -ForegroundColor Black -BackgroundColor Cyan
  $c = Ask-Choice
  if ($c -eq '') { $script:Quick = $true; continue }
  $script:Quick = $false
  switch ($c.Trim()) {
    '1' { Screen 'Start DeepDistrict  ·  เปิดโปรแกรม'; if (Do-Start) { Start-Sleep 4; exit 0 } else { Pause1 } }
    '2' { Screen "Update to $NewVer / repair  ·  อัปเดต/ซ่อม"; Do-Update $null; Pause1 }
    '3' { Screen 'Data on a USB drive / other disk  ·  ข้อมูลอยู่ในแฟลชไดรฟ์'; Do-Usb; Pause1 }
    '4' { Screen 'Forgot the admin password  ·  ลืมรหัสผ่านแอดมิน'; Do-Password; Pause1 }
    '5' { Screen 'Clean up old downloads  ·  ลบไฟล์ดาวน์โหลดเก่า'; Do-Cleanup; Pause1 }
    '6' { Screen 'Back up my data now  ·  สำรองข้อมูลตอนนี้'; Do-Backup; Pause1 }
    '7' { Screen 'Put online / update the website  ·  ขึ้นเว็บ / อัปเดตเว็บ'; Do-Web; Pause1 }
    '8' { Screen 'Automatic website updates  ·  อัปเดตเว็บอัตโนมัติ'; Do-WebAuto; Pause1 }
    '9' { Screen 'Use my own domain  ·  ใช้โดเมนของตัวเอง'; Do-Domain; Pause1 }
    '10' { Screen 'Forgot the website admin password  ·  ลืมรหัสผ่านแอดมินบนเว็บ'; Do-WebPassword; Pause1 }
    '0' { Clear-Host; exit 0 }
    default { }
  }
}
