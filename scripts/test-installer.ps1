# This job installs and uninstalls only on an ephemeral Windows runner.
$ErrorActionPreference = 'Stop'
if ($env:GITHUB_ACTIONS -ne 'true' -or $env:RUNNER_OS -ne 'Windows' -or $env:RUNNER_ENVIRONMENT -ne 'github-hosted') {
    throw 'Use a GitHub-hosted Windows runner for the installer checks.'
}
$version = (Get-Content -LiteralPath 'package.json' -Raw | ConvertFrom-Json).version
if ($version -notmatch '^0\.1\.(0|[1-9][0-9]*)$') { throw 'Unexpected version' }
$installer = (Resolve-Path -LiteralPath "release/SuperBioAgent-$version-win-x64-setup.exe").Path
$target = Join-Path $env:RUNNER_TEMP ('SuperBioAgent-' + [Guid]::NewGuid().ToString('N'))
$application = Join-Path $target 'SuperBioAgent.exe'
$uninstaller = Join-Path $target 'Uninstall SuperBioAgent.exe'
if (Test-Path -LiteralPath $target) { throw 'Test directory must be new' }

function Invoke-SbaSetup([string]$File, [string]$Arguments) {
    $process = Start-Process -FilePath $File -ArgumentList $Arguments -WindowStyle Hidden -PassThru -Wait
    if ($process.ExitCode -ne 0) { throw "Setup exited with code $($process.ExitCode)" }
}

try {
    Invoke-SbaSetup $installer "/S /D=$target"
    if (-not (Test-Path -LiteralPath $application -PathType Leaf)) { throw 'Missing installed app' }
    if (-not (Test-Path -LiteralPath $uninstaller -PathType Leaf)) { throw 'Missing uninstaller' }
    $installed = (Get-Item -LiteralPath $application).VersionInfo.ProductVersion
    # Windows PE resources may append a zero revision to the three-part app version.
    if ($installed -notin @($version, "$version.0")) { throw "Expected $version but installed $installed" }
    $env:SBA_TEST_EXE = $application
    pnpm test:e2e
    if ($LASTEXITCODE -ne 0) { throw 'Installed desktop tests failed' }
} finally {
    if (Test-Path -LiteralPath $uninstaller -PathType Leaf) {
        Invoke-SbaSetup $uninstaller "/S _?=$target"
        if (Test-Path -LiteralPath $application) { throw 'Application still installed after removal' }
    }
}
