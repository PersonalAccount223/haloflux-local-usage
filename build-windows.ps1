param(
    [string]$CacheDirectory = (Join-Path $PSScriptRoot 'dist\downloads'),
    [string]$CollectorExecutable
)

$ErrorActionPreference = 'Stop'
if ($env:OS -ne 'Windows_NT') { throw 'Windows is required.' }

$dist = Join-Path $PSScriptRoot 'dist'
if (!$CollectorExecutable) {
    $CollectorExecutable = (Join-Path $dist 'token-usage-insights-usage-only.exe')
}
if (-not (Test-Path -LiteralPath $CollectorExecutable -PathType Leaf)) {
    throw 'Build the usage-only collector with build-collector.ps1 first.'
}
$CollectorExecutable = (Resolve-Path -LiteralPath $CollectorExecutable).Path
$cache = [IO.Path]::GetFullPath($CacheDirectory)
New-Item -ItemType Directory -Force -Path $dist, $cache | Out-Null

function Get-VerifiedArchive($FileName, $Url, $Hash) {
    $file = Join-Path $cache $FileName
    if (-not (Test-Path -LiteralPath $file)) {
        $partial = $file + '.partial'
        Invoke-WebRequest -UseBasicParsing -Uri $Url -OutFile $partial
        if ((Get-FileHash -LiteralPath $partial).Hash -ne $Hash) { throw "SHA-256 mismatch: $FileName" }
        Move-Item -LiteralPath $partial -Destination $file
    }
    if ((Get-FileHash -LiteralPath $file).Hash -ne $Hash) { throw "SHA-256 mismatch: $FileName" }
    return $file
}

$nodeName = 'node-v24.16.0-win-x64.zip'
$insightsName = 'token-usage-insights-v1.11.0-x86_64-pc-windows-msvc.zip'
$nodeZip = Get-VerifiedArchive $nodeName "https://nodejs.org/dist/v24.16.0/$nodeName" 'edaca9bd58ec8e92037dac4e877d52f6b8f430b81c18b57e264b4e2fb111cd56'
$insightsZip = Get-VerifiedArchive $insightsName "https://github.com/doggy8088/TokenUsageInsights/releases/download/v1.11.0/$insightsName" '6f4fbf5b9805b8f8883c1a7488109e9626240888f6698bcc2db671bef6de4a69'

$temp = Join-Path $dist ('build-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $temp | Out-Null
try {
    Expand-Archive -LiteralPath $nodeZip -DestinationPath $temp
    Expand-Archive -LiteralPath $insightsZip -DestinationPath $temp
    $stage = Join-Path $temp 'HALOFLUX-Windows-x64'
    $wallpaper = Join-Path $stage 'wallpaper'
    $node = Join-Path $stage 'node-runtime'
    $runtime = Join-Path $wallpaper 'native-runtime'
    New-Item -ItemType Directory -Path $node, $runtime | Out-Null

    foreach ($name in 'index.html', 'magpie-hud.js', 'native-telemetry.mjs', 'native-timing.mjs', 'preview.jpg', 'project.json', 'wp.js', 'audio') {
        Copy-Item -LiteralPath (Join-Path $PSScriptRoot "wallpaper/$name") -Destination $wallpaper -Recurse
    }
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'LICENSE') -Destination $wallpaper
    foreach ($name in 'Install.cmd', 'Start Collector.cmd', 'install.mjs') {
        Copy-Item -LiteralPath (Join-Path $PSScriptRoot $name) -Destination $stage
    }
    $instructions = (-join (0x5B89, 0x88C5, 0x8BF4, 0x660E | ForEach-Object { [char]$_ })) + '.txt'
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot $instructions) -Destination $stage
    foreach ($name in 'node.exe', 'LICENSE') {
        Copy-Item -LiteralPath (Join-Path $temp "node-v24.16.0-win-x64/$name") -Destination $node
    }
    foreach ($name in 'pricing.csv', 'LICENSE', 'VERSION') {
        Copy-Item -LiteralPath (Join-Path $temp "token-usage-insights-v1.11.0-x86_64-pc-windows-msvc/$name") -Destination $runtime -Recurse
    }
    Copy-Item -LiteralPath $CollectorExecutable -Destination (Join-Path $runtime 'token-usage-insights.exe')
    $archive = Join-Path $dist 'HALOFLUX-Wallpaper-Windows-x64.zip'
    Compress-Archive -LiteralPath $stage -DestinationPath $archive -Force
    Get-Item -LiteralPath $archive
} finally {
    $fullTemp = [IO.Path]::GetFullPath($temp)
    $prefix = [IO.Path]::GetFullPath($dist).TrimEnd('\') + '\'
    if ($fullTemp.StartsWith($prefix + 'build-', [StringComparison]::OrdinalIgnoreCase)) {
        Remove-Item -LiteralPath $fullTemp -Recurse -Force
    }
}
