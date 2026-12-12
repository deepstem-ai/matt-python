# DeepDistrict: put a "DeepDistrict" icon on the Desktop and in the Start menu that opens this program folder's start.bat.
# Run by start.bat each time (quiet; only writes the shortcut when it is missing or points somewhere else).
param([string]$Target)
$ErrorActionPreference = 'SilentlyContinue'
if (-not $Target -or -not (Test-Path $Target)) { exit 0 }
$Target = (Resolve-Path $Target).Path
$dir = Split-Path $Target -Parent
$icon = Join-Path $dir 'assets\images\brand\deepdistrict.ico'
$shell = New-Object -ComObject WScript.Shell
$places = @([Environment]::GetFolderPath('Desktop'), (Join-Path ([Environment]::GetFolderPath('StartMenu')) 'Programs'))
foreach ($p in $places) {
  if (-not $p -or -not (Test-Path $p)) { continue }
  $lnk = Join-Path $p 'DeepDistrict.lnk'
  if (Test-Path $lnk) {
    $old = $shell.CreateShortcut($lnk)
    if ($old.TargetPath -eq $Target -and $old.WindowStyle -eq 7) { continue }
  }
  $s = $shell.CreateShortcut($lnk)
  $s.TargetPath = $Target
  $s.WorkingDirectory = $dir
  $s.WindowStyle = 7   # minimized: the browser opens by itself, the server window stays out of the way
  $s.Description = 'Start DeepDistrict (website + back office)'
  if (Test-Path $icon) { $s.IconLocation = $icon }
  $s.Save()
  Write-Host ("Shortcut ready: " + $lnk)
}
