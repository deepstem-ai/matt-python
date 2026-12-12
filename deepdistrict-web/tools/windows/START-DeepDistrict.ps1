# DeepDistrict: find the program folder that holds your newest data and start it - no digging through folders.
# Looks next to this file, in Downloads, Desktop and Documents (a few levels deep) for start.bat with server\data\deepdistrict.db,
# picks the one whose data changed last, and starts it. Nothing is changed or moved.
$ErrorActionPreference = 'SilentlyContinue'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$home2 = [Environment]::GetFolderPath('UserProfile')
$roots = @($here, (Join-Path $home2 'DeepDistrict'), (Join-Path $home2 'Downloads'), [Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('MyDocuments')) | Select-Object -Unique
$found = @()
foreach ($r in $roots) {
  if (-not (Test-Path $r)) { continue }
  Get-ChildItem -Path $r -Filter 'start.bat' -Recurse -Depth 5 -File | ForEach-Object {
    $db = Join-Path $_.DirectoryName 'server\data\deepdistrict.db'
    if (Test-Path $db) {
      $t = (Get-Item $db).LastWriteTime
      $wal = $db + '-wal'
      if ((Test-Path $wal) -and ((Get-Item $wal).LastWriteTime -gt $t)) { $t = (Get-Item $wal).LastWriteTime }
      $found += [pscustomobject]@{ Bat = $_.FullName; Dir = $_.DirectoryName; Changed = $t; Size = (Get-Item $db).Length }
    }
  }
}
$found = $found | Sort-Object Bat -Unique
if ($found) {   # the real data, not a fresh empty copy: only databases at least half the size of the biggest, newest first
  $max = ($found | Measure-Object Size -Maximum).Maximum
  $found = @($found | Where-Object { $_.Size -ge ($max / 2) } | Sort-Object Changed -Descending)
}
if (-not $found) {
  Write-Host 'No DeepDistrict program folder with data was found in Downloads, Desktop or Documents.'
  Write-Host 'Extract the release zip first (or run DeepDistrict-Fix-All.bat).'
  Read-Host 'Press Enter to close'
  exit 1
}
Write-Host 'DeepDistrict program folders found (newest data first):'
$i = 0
foreach ($f in $found) { $i++; Write-Host ("  {0}. {1}   (data changed {2:yyyy-MM-dd HH:mm})" -f $i, $f.Dir, $f.Changed) }
$pick = $found[0]
Write-Host ''
Write-Host ('Starting: ' + $pick.Dir)
Start-Process -FilePath $pick.Bat -WorkingDirectory $pick.Dir
