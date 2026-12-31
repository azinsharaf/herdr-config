# Copy mods/, layouts/, themes/ and backgrounds/ into the Herdr home. -Watch re-copies on every save.
param([switch]$Watch)
$ErrorActionPreference = 'Stop'
$repo = $PSScriptRoot
$dest = if ($env:HERDR_APP_HOME) { $env:HERDR_APP_HOME } else { Join-Path $HOME '.config/herdr-app' }
$dirs = 'mods', 'layouts', 'themes', 'backgrounds'

function Copy-One([string]$src) {
  $rel = [IO.Path]::GetRelativePath($repo, $src)
  $to = Join-Path $dest $rel
  New-Item -ItemType Directory -Force -Path (Split-Path $to) | Out-Null
  Copy-Item -LiteralPath $src -Destination $to -Force
  Write-Host "copied $rel"
}

function Copy-All {
  foreach ($d in $dirs) {
    $p = Join-Path $repo $d
    if (Test-Path $p) { Get-ChildItem $p -Recurse -File | ForEach-Object { Copy-One $_.FullName } }
  }
}

Copy-All
if (-not $Watch) { return }

Write-Host "watching $repo (ctrl-c to stop)"
$watchers = @()
foreach ($d in $dirs) {
  $p = Join-Path $repo $d
  if (-not (Test-Path $p)) { continue }
  $w = [IO.FileSystemWatcher]::new($p)
  $w.IncludeSubdirectories = $true
  $w.EnableRaisingEvents = $true
  foreach ($ev in 'Changed', 'Created', 'Renamed') {
    Register-ObjectEvent $w $ev -SourceIdentifier "hx-$d-$ev" | Out-Null
  }
  $watchers += $w
}
try {
  while ($true) {
    $e = Wait-Event -Timeout 1
    if (-not $e) { continue }
    $pending = [Collections.Generic.HashSet[string]]::new()
    do {
      $pending.Add($e.SourceEventArgs.FullPath) | Out-Null
      Remove-Event -EventIdentifier $e.EventIdentifier
      $e = Wait-Event -Timeout 0.2   # debounce: gather the burst
    } while ($e)
    foreach ($src in $pending) {
      if (Test-Path -LiteralPath $src -PathType Leaf) {
        try { Copy-One $src } catch { Write-Host "skipped: $($_.Exception.Message)" }
      }
    }
  }
} finally {
  Get-EventSubscriber | Unregister-Event
  $watchers | ForEach-Object { $_.Dispose() }
}
