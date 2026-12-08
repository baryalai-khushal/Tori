param(
    [string] $Installer = 'release/Tori-1.0.0-Windows-x64.exe',
    [string] $PreviousInstaller
)
$ErrorActionPreference = 'Stop'
$installerPath = (Resolve-Path -LiteralPath $Installer).Path
$initialInstaller = if ($PreviousInstaller) { (Resolve-Path -LiteralPath $PreviousInstaller).Path } else { $installerPath }
$uninstallRoot = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall'
$installed = Get-ChildItem -LiteralPath $uninstallRoot -ErrorAction SilentlyContinue |
    Get-ItemProperty -ErrorAction SilentlyContinue | Where-Object DisplayName -EQ 'Tori'
if ($installed) { throw 'A Tori installation already exists for this user. Use a clean test account for the installer check.' }
$fixture = Join-Path $env:TEMP ('Tori-install-check-' + [guid]::NewGuid().ToString('N'))
$installFolder = Join-Path $fixture 'application'
$dataFolder = Join-Path $fixture 'profile'
New-Item -ItemType Directory -Path $fixture | Out-Null
$toriInstalled = $false
try {
    $setup = Start-Process -FilePath $initialInstaller -ArgumentList ('/S /D=' + $installFolder) -Wait -PassThru -WindowStyle Hidden
    if ($setup.ExitCode -ne 0) { throw "Installer exited with $($setup.ExitCode)." }
    $toriInstalled = $true
    $program = Join-Path $installFolder 'Tori.exe'
    if (-not (Test-Path -LiteralPath $program)) { throw 'The installer did not create Tori.exe in the test folder.' }
    $smoke = Join-Path $PSScriptRoot 'smoke-installed.mjs'
    $initialVersion = if ($PreviousInstaller) { '0.9.0' } else { '1.0.0' }
    node $smoke $program $dataFolder 'seed' $initialVersion
    if ($LASTEXITCODE -ne 0) { throw "Installed application check exited with $LASTEXITCODE." }
    if ($PreviousInstaller) {
        $upgrade = Start-Process -FilePath $installerPath -ArgumentList ('/S /D=' + $installFolder) -Wait -PassThru -WindowStyle Hidden
        if ($upgrade.ExitCode -ne 0) { throw "Upgrade installer exited with $($upgrade.ExitCode)." }
        node $smoke $program $dataFolder 'verify-only' '1.0.0'
        if ($LASTEXITCODE -ne 0) { throw "Upgraded application check exited with $LASTEXITCODE." }
    }
    Write-Output "The installation fixture is at $fixture."
} finally {
    $uninstaller = Join-Path $installFolder 'Uninstall Tori.exe'
    if ($toriInstalled -and (Test-Path -LiteralPath $uninstaller)) {
        $removed = Start-Process -FilePath $uninstaller -ArgumentList '/S' -Wait -PassThru -WindowStyle Hidden
        if ($removed.ExitCode -ne 0) { throw "Uninstaller exited with $($removed.ExitCode)." }
        if (Test-Path -LiteralPath (Join-Path $installFolder 'Tori.exe')) { throw 'Tori.exe remains after uninstall.' }
        Write-Output 'Uninstaller removed Tori.exe.'
    }
}
