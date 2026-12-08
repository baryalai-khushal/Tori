param(
    [string] $PreviousInstaller = 'release/Tori-1.0.0-Windows-x64.exe',
    [string] $Installer = 'release/Tori-1.1.0-Windows-x64.exe',
    [switch] $DesktopJourneys
)
$ErrorActionPreference = 'Stop'
$oldPackage = (Resolve-Path -LiteralPath $PreviousInstaller).Path
$newPackage = (Resolve-Path -LiteralPath $Installer).Path
$registry = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall'
$existing = Get-ChildItem -LiteralPath $registry -ErrorAction SilentlyContinue |
    Get-ItemProperty -ErrorAction SilentlyContinue | Where-Object DisplayName -EQ 'Tori'
if ($existing) { throw 'An existing Tori installation was found. Run this fixture in a different Windows account.' }
$fixture = Join-Path $env:TEMP ('Tori-upgrade-' + [guid]::NewGuid().ToString('N'))
$folder = Join-Path $fixture 'application'
New-Item -ItemType Directory -Path $fixture | Out-Null
$program = Join-Path $folder 'Tori.exe'
$uninstaller = Join-Path $folder 'Uninstall Tori.exe'

function Install-TestPackage([string] $package) {
    $instance = Start-Process -FilePath $package -ArgumentList ('/S /D=' + $folder) -Wait -PassThru -WindowStyle Hidden
    if ($instance.ExitCode -ne 0 -or -not (Test-Path -LiteralPath $program)) { throw "Installer exited with $($instance.ExitCode)." }
}

try {
    Install-TestPackage $oldPackage
    node (Join-Path $PSScriptRoot 'upgrade-fixture.mjs') $program $fixture seed
    if ($LASTEXITCODE -ne 0) { throw 'The 1.0.0 seed journey failed.' }
    Install-TestPackage $newPackage
    node (Join-Path $PSScriptRoot 'upgrade-fixture.mjs') $program $fixture verify
    if ($LASTEXITCODE -ne 0) { throw 'The 1.1.0 upgrade verification failed.' }
    if ($DesktopJourneys) {
        $env:TORI_PACKAGED_EXE = $program
        npm.cmd run test:e2e
        if ($LASTEXITCODE -ne 0) { throw 'The installed desktop journeys failed.' }
    }
    Write-Output "Upgrade evidence is at $fixture."
} finally {
    if (Test-Path -LiteralPath $uninstaller) {
        $instance = Start-Process -FilePath $uninstaller -ArgumentList '/S' -Wait -PassThru -WindowStyle Hidden
        if ($instance.ExitCode -ne 0 -or (Test-Path -LiteralPath $program)) { throw 'The fixture uninstaller failed.' }
        Write-Output 'Tori was removed from the test installation folder.'
    }
}
