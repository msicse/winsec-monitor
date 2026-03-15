# Windows Monitoring Agent - Uninstaller
# Run as Administrator

param(
    [Parameter(Mandatory=$false)]
    [string]$InstallPath = "C:\MonitoringAgent"
)

# Check if running as Administrator
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Error "This script must be run as Administrator"
    exit 1
}

Write-Host "============================================" -ForegroundColor Red
Write-Host "Windows Monitoring Agent Uninstaller" -ForegroundColor Red
Write-Host "============================================" -ForegroundColor Red
Write-Host ""

# Check if installation exists
if (-not (Test-Path $InstallPath)) {
    Write-Warning "Installation not found at: $InstallPath"
    exit 0
}

# Step 1: Stop and remove service if exists
Write-Host "[1/3] Checking for Windows Service..." -ForegroundColor Yellow
$service = Get-Service -Name "MonitoringAgent" -ErrorAction SilentlyContinue
if ($service) {
    Write-Host "Found service, stopping and removing..." -ForegroundColor Yellow
    
    if (Test-Path "$InstallPath\venv\Scripts\python.exe") {
        & "$InstallPath\venv\Scripts\python.exe" "$InstallPath\install_service.py" stop
        & "$InstallPath\venv\Scripts\python.exe" "$InstallPath\install_service.py" remove
    } else {
        # Try to stop service directly
        Stop-Service -Name "MonitoringAgent" -Force -ErrorAction SilentlyContinue
        sc.exe delete "MonitoringAgent"
    }
    
    Write-Host "✓ Service removed" -ForegroundColor Green
} else {
    Write-Host "✓ No service found" -ForegroundColor Green
}

# Step 2: Stop any running agent processes
Write-Host "[2/3] Stopping agent processes..." -ForegroundColor Yellow
$agentProcesses = Get-Process | Where-Object { $_.Path -like "$InstallPath\*" }
if ($agentProcesses) {
    $agentProcesses | Stop-Process -Force
    Write-Host "✓ Stopped $($agentProcesses.Count) process(es)" -ForegroundColor Green
} else {
    Write-Host "✓ No running processes found" -ForegroundColor Green
}

# Step 3: Remove installation directory
Write-Host "[3/3] Removing installation files..." -ForegroundColor Yellow
try {
    Remove-Item -Path $InstallPath -Recurse -Force -ErrorAction Stop
    Write-Host "✓ Files removed successfully" -ForegroundColor Green
} catch {
    Write-Warning "Could not remove some files. They may be in use."
    Write-Host "You may need to restart and manually delete: $InstallPath" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "============================================" -ForegroundColor Red
Write-Host "Uninstallation Complete!" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Red
Write-Host ""
