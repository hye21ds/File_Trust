param([ValidateSet('install','dev','build','test','e2e','preview','evidence')][string]$Task = 'dev')
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Install Node.js 24 with npm first.' }
function Invoke-FileTrustNpm {
    if (Get-Command npm.cmd -ErrorAction SilentlyContinue) { & npm.cmd @args }
    else {
        $cli = Join-Path $PSScriptRoot '.tools/npm/package/bin/npm-cli.js'
        if (-not (Test-Path -LiteralPath $cli)) {
            New-Item -ItemType Directory -Force -Path .tools/npm | Out-Null
            Invoke-WebRequest -UseBasicParsing -Uri 'https://registry.npmjs.org/npm/-/npm-11.6.2.tgz' -OutFile .tools/npm.tgz
            if ((Get-FileHash .tools/npm.tgz).Hash -ne '585F95094EE5CB2788EE11D90F2A518A7C9EF6E083FA141D0B63CA3383675A20') {throw 'npm checksum mismatch'}
            tar.exe -xf .tools/npm.tgz -C .tools/npm
            if ($LASTEXITCODE) {throw 'npm extraction failed'}
        }
        & node $cli @args
    }
    if ($LASTEXITCODE) { throw 'FileTrust command failed' }
}
if ($Task -eq 'install' -or -not (Test-Path 'node_modules/.bin/vite.cmd')) { Invoke-FileTrustNpm ci }
if ($Task -eq 'install') { exit 0 }
if ($Task -eq 'e2e') { Invoke-FileTrustNpm run build }
Invoke-FileTrustNpm run $Task
