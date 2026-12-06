$ErrorActionPreference = 'Stop'
if ($env:OS -ne 'Windows_NT') { throw 'Windows is required.' }

$dist = Join-Path $PSScriptRoot 'dist'
$source = Join-Path $dist ('collector-source-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $dist -Force | Out-Null
git clone --depth 1 --branch v1.11.0 https://github.com/doggy8088/TokenUsageInsights.git $source
if ($LASTEXITCODE) { throw 'Could not clone the collector source.' }
$commit = git -C $source rev-parse HEAD
if ($commit -ne '49805f157a3061f9d29bcac60eb46d6c436877ed') { throw 'The dependency tag does not match the pinned commit.' }
git -C $source apply (Join-Path $PSScriptRoot 'collector-usage-only.patch')
if ($LASTEXITCODE) { throw 'Could not apply the usage-only patch.' }
cargo build --release --locked --manifest-path (Join-Path $source 'Cargo.toml')
if ($LASTEXITCODE) { throw 'Could not build the usage-only collector.' }
Copy-Item -LiteralPath (Join-Path $source 'target/release/token-usage-insights.exe') -Destination (Join-Path $dist 'token-usage-insights-usage-only.exe') -Force
