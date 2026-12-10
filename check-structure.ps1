# check-structure.ps1
# Lists the functional files of the BeSafe project and flags files in the wrong place.
# Run from the project root (the folder that contains "frontend" and "supabase"):
#   powershell -ExecutionPolicy Bypass -File .\check-structure.ps1
# It prints only paths and sizes, never file contents or key values.

$rootPath = (Get-Location).Path

if (-not (Test-Path (Join-Path $rootPath 'frontend')) -or -not (Test-Path (Join-Path $rootPath 'supabase'))) {
  Write-Host "Run this from the besafe root folder (it must contain 'frontend' and 'supabase')." -ForegroundColor Red
  exit 1
}

Start-Transcript -Path (Join-Path $rootPath 'structure-report.txt') -Force | Out-Null

# Folders that are not part of the source code
$skip = '\\(node_modules|\.git|dist|\.vite|\.temp|\.branches)(\\|$)'

function Get-Files($area) {
  @(Get-ChildItem -Path (Join-Path $rootPath $area) -Recurse -File -Force -ErrorAction SilentlyContinue |
    Where-Object { $_.FullName -notmatch $skip })
}

function Rel($file) { $file.FullName.Substring($rootPath.Length + 1) }

function Show-Area($title, $files) {
  Write-Host ""
  Write-Host "== $title ($($files.Count) files) ==" -ForegroundColor Cyan
  $files | Sort-Object FullName | ForEach-Object {
    '{0,-72} {1,7} KB' -f (Rel $_), [math]::Round($_.Length / 1KB, 1)
  }
}

$warn = New-Object System.Collections.Generic.List[string]

$front = Get-Files 'frontend'
$back  = Get-Files 'supabase'
$docs  = if (Test-Path (Join-Path $rootPath 'docs')) { Get-Files 'docs' } else { @() }
$loose = @(Get-ChildItem -Path $rootPath -File -Force | Where-Object { $_.Name -ne 'structure-report.txt' })

Show-Area 'FRONTEND (React interface)' $front
Show-Area 'BACKEND (supabase: database and Edge Functions)' $back
Show-Area 'DOCS' $docs

Write-Host ""
Write-Host "== ROOT FILES ($($loose.Count) files) ==" -ForegroundColor Cyan
$loose | Sort-Object Name | ForEach-Object { $_.Name }

# ---- Checks: backend files inside frontend ----
foreach ($f in $front) {
  $r = Rel $f
  if (($f.Extension -in '.sql', '.ts') -or $f.Name -eq 'config.toml') {
    $warn.Add("Backend-type file inside frontend: $r")
  }
  if ($r -match '\\(supabase|functions)\\') {
    $warn.Add("Backend folder inside frontend: $r")
  }
  if ($f.Name -like '.env*' -and $f.Name -notin '.env.example', '.env.local') {
    $warn.Add("Unexpected env file inside frontend: $r")
  }
}

# ---- Checks: frontend files inside supabase ----
foreach ($f in $back) {
  if ($f.Extension -in '.jsx', '.css', '.html') {
    $warn.Add("Frontend-type file inside supabase: $(Rel $f)")
  }
}

# ---- Check: secrets in frontend (path and line number only) ----
$hits = $front | Select-String -Pattern 'sb_secret_|service_role|TURNSTILE_SECRET' -ErrorAction SilentlyContinue
foreach ($h in $hits) {
  $warn.Add("Possible secret in frontend: $($h.Path.Substring($rootPath.Length + 1)):$($h.LineNumber)")
}

# ---- Check: env files tracked by Git ----
if (Get-Command git -ErrorAction SilentlyContinue) {
  $tracked = git ls-files 2>$null
  foreach ($t in $tracked) {
    if ($t -match '(^|/)\.env' -and $t -notmatch '\.example$') {
      $warn.Add("Env file is tracked by Git: $t")
    }
  }
}

# ---- Expected files ----
Write-Host ""
Write-Host "== EXPECTED FILES ==" -ForegroundColor Cyan
$expected = @(
  'supabase\config.toml',
  'supabase\seed.sql',
  'supabase\functions\submit-report\index.ts',
  'frontend\package.json',
  'frontend\.env.local',
  'frontend\src\api\reports.js',
  'frontend\src\api\supabaseClient.js',
  'frontend\src\TurnstileWidget.jsx',
  'docs\api-contract.md',
  'README.md'
)
foreach ($e in $expected) {
  if (Test-Path (Join-Path $rootPath $e)) {
    Write-Host ("OK       " + $e) -ForegroundColor Green
  } else {
    Write-Host ("MISSING  " + $e) -ForegroundColor Yellow
  }
}
$migrations = @(Get-ChildItem -Path (Join-Path $rootPath 'supabase\migrations') -Filter *.sql -ErrorAction SilentlyContinue)
Write-Host ("Migrations found: " + $migrations.Count + " (expected 3 or more)")

# ---- Summary ----
Write-Host ""
Write-Host "== SUMMARY ==" -ForegroundColor Cyan
if ($warn.Count -eq 0) {
  Write-Host "No misplaced files or secrets found." -ForegroundColor Green
} else {
  foreach ($w in $warn) { Write-Host "WARNING: $w" -ForegroundColor Red }
}

Write-Host ""
Write-Host "Report saved to structure-report.txt (paths only, safe to share; do not commit it)."
Stop-Transcript | Out-Null
