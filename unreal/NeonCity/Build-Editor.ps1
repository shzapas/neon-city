param([string]$UERoot = $env:UE_ROOT, [switch]$Launch)
$ErrorActionPreference = 'Stop'
if (-not $UERoot) { $UERoot = 'C:\Program Files\Epic Games\UE_5.7' }
$Project = Join-Path $PSScriptRoot 'NeonCity.uproject'
$Build = Join-Path $UERoot 'Engine\Build\BatchFiles\Build.bat'
$Editor = Join-Path $UERoot 'Engine\Binaries\Win64\UnrealEditor.exe'
if (!(Test-Path $Build) -or !(Test-Path $Editor)) { throw "Unreal Engine not found. Pass -UERoot with the installed engine directory." }
& $Build NeonCityEditor Win64 Development "-Project=$Project" -WaitMutex
if ($LASTEXITCODE -ne 0) { throw "UnrealBuildTool failed: $LASTEXITCODE" }
if ($Launch) { Start-Process -FilePath $Editor -ArgumentList ('"' + $Project + '"') }
