# Windows Monitoring Agent - Automated Installer
# Run as Administrator

param(
    [Parameter(Mandatory=$true)]
    [string]$BackendUrl,
    
    [Parameter(Mandatory=$false)]
    [string]$InstallPath = "C:\MonitoringAgent",
    
    [Parameter(Mandatory=$false)]
    [switch]$InstallAsService
)

# Check if running as Administrator
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Error "This script must be run as Administrator"
    exit 1
}

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "Windows Monitoring Agent Installer" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Check Python installation
Write-Host "[1/7] Checking Python installation..." -ForegroundColor Yellow
try {
    $pythonVersion = & python --version 2>&1
    Write-Host "✓ Found: $pythonVersion" -ForegroundColor Green
} catch {
    Write-Error "Python is not installed or not in PATH. Please install Python 3.8+ from https://www.python.org/downloads/"
    exit 1
}

# Step 2: Create installation directory
Write-Host "[2/7] Creating installation directory..." -ForegroundColor Yellow
if (Test-Path $InstallPath) {
    Write-Host "! Directory already exists, cleaning up..." -ForegroundColor Yellow
    Remove-Item -Recurse -Force "$InstallPath\venv" -ErrorAction SilentlyContinue
} else {
    New-Item -ItemType Directory -Path $InstallPath -Force | Out-Null
}
Write-Host "✓ Directory created: $InstallPath" -ForegroundColor Green

# Step 3: Copy agent files
Write-Host "[3/7] Copying agent files..." -ForegroundColor Yellow
$sourceDir = $PSScriptRoot
Copy-Item -Path "$sourceDir\*" -Destination $InstallPath -Recurse -Force -Exclude @("venv", "__pycache__", "*.pyc", "logs")
Write-Host "✓ Files copied successfully" -ForegroundColor Green

# Step 4: Create virtual environment
Write-Host "[4/7] Creating virtual environment..." -ForegroundColor Yellow
Set-Location $InstallPath
& python -m venv venv
if ($LASTEXITCODE -ne 0) {
    Write-Error "Failed to create virtual environment"
    exit 1
}
Write-Host "✓ Virtual environment created" -ForegroundColor Green

# Step 5: Install dependencies
Write-Host "[5/7] Installing dependencies..." -ForegroundColor Yellow
& "$InstallPath\venv\Scripts\pip.exe" install --upgrade pip
& "$InstallPath\venv\Scripts\pip.exe" install -r "$InstallPath\requirements.txt"
if ($LASTEXITCODE -ne 0) {
    Write-Error "Failed to install dependencies"
    exit 1
}
Write-Host "✓ Dependencies installed" -ForegroundColor Green

# Step 6: Configure backend URL
Write-Host "[6/7] Configuring backend URL..." -ForegroundColor Yellow
$configPath = "$InstallPath\src\utils\config.py"
if (Test-Path $configPath) {
    $configContent = Get-Content $configPath -Raw
    $configContent = $configContent -replace 'BACKEND_URL = os\.getenv\("BACKEND_URL", ".*?"\)', "BACKEND_URL = os.getenv(`"BACKEND_URL`", `"$BackendUrl`")"
    Set-Content -Path $configPath -Value $configContent
    Write-Host "✓ Backend URL configured: $BackendUrl" -ForegroundColor Green
} else {
    Write-Warning "Config file not found, creating .env file"
    Set-Content -Path "$InstallPath\.env" -Value "BACKEND_URL=$BackendUrl"
}

# Step 7: Test installation
Write-Host "[7/7] Testing installation..." -ForegroundColor Yellow
$testProcess = Start-Process -FilePath "$InstallPath\venv\Scripts\python.exe" -ArgumentList "-m", "src.main" -WorkingDirectory $InstallPath -PassThru -WindowStyle Hidden
Start-Sleep -Seconds 5
if ($testProcess.HasExited) {
    Write-Error "Agent failed to start. Check logs at $InstallPath\logs\agent.log"
    exit 1
}
Stop-Process -Id $testProcess.Id -Force
Write-Host "✓ Agent test successful" -ForegroundColor Green

# Optional: Install as Windows Service
if ($InstallAsService) {
    Write-Host ""
    Write-Host "[BONUS] Installing as Windows Service..." -ForegroundColor Yellow
    
    # Install pywin32 if not already installed
    & "$InstallPath\venv\Scripts\pip.exe" install pywin32
    
    if (Test-Path "$InstallPath\install_service.py") {
        & "$InstallPath\venv\Scripts\python.exe" "$InstallPath\install_service.py" install
        & "$InstallPath\venv\Scripts\python.exe" "$InstallPath\install_service.py" start
        Write-Host "✓ Service installed and started" -ForegroundColor Green
    } else {
        Write-Warning "Service installer not found. You can start the agent manually."
    }
}

# Summary
Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "Installation Complete!" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Installation Path: $InstallPath" -ForegroundColor White
Write-Host "Backend URL: $BackendUrl" -ForegroundColor White
Write-Host ""
Write-Host "To start the agent manually:" -ForegroundColor Yellow
Write-Host "  cd $InstallPath" -ForegroundColor White
Write-Host "  .\venv\Scripts\python.exe -m src.main" -ForegroundColor White
Write-Host ""
Write-Host "To install as service (if not done):" -ForegroundColor Yellow
Write-Host "  cd $InstallPath" -ForegroundColor White
Write-Host "  .\venv\Scripts\python.exe install_service.py install" -ForegroundColor White
Write-Host "  .\venv\Scripts\python.exe install_service.py start" -ForegroundColor White
Write-Host ""
Write-Host "Check dashboard at: http://YOUR_BACKEND_IP:5174" -ForegroundColor Cyan
Write-Host ""
