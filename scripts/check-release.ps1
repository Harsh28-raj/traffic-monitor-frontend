$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
node --test scripts/map-utils.test.js scripts/report-csv.test.js scripts/api-client.test.js
if ($LASTEXITCODE -ne 0) { throw 'Frontend utility tests failed' }
npm run lint
if ($LASTEXITCODE -ne 0) { throw 'Frontend lint failed' }
$buildDir = Join-Path ([System.IO.Path]::GetTempPath()) ("multicamera-release-" + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $buildDir -ErrorAction Stop | Out-Null
try {
    npm run build -- --outDir $buildDir
    if ($LASTEXITCODE -ne 0) { throw 'Frontend build failed' }
} finally {
    Remove-Item -LiteralPath $buildDir -Recurse -Force
}
git diff --check
if ($LASTEXITCODE -ne 0) { throw 'Whitespace errors found' }
Write-Output 'Frontend checks passed. This does not deploy, commit or push.'
