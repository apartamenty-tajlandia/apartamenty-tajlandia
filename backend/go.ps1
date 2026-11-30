Set-Location -LiteralPath $PSScriptRoot
if (-not (Test-Path node_modules)) { npm install; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE } }
npm run dev @args
