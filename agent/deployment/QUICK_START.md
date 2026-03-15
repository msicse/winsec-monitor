# Quick Start - Deploy Agent to New Machine

## 🚀 Fastest Method (5 minutes)

### Step 1: Copy Agent Folder
Transfer the entire `agent` folder to the target machine (e.g., via USB, network share, or remote desktop).

### Step 2: Run Installer
Open PowerShell as Administrator on the target machine:

```powershell
cd C:\path\to\agent
.\install_agent.ps1 -BackendUrl "http://YOUR_BACKEND_IP:8000" -InstallPath "C:\MonitoringAgent" -InstallAsService
```

**Replace `YOUR_BACKEND_IP` with your actual backend server IP address!**

### Step 3: Verify
1. Open your dashboard: `http://YOUR_BACKEND_IP:5174`
2. The new machine should appear within 30 seconds

That's it! ✅

---

## 📋 Manual Method (If installer fails)

### 1. Install Python
- Download from https://www.python.org/downloads/
- Check "Add Python to PATH" during installation

### 2. Setup Agent
```powershell
# Copy agent folder to C:\MonitoringAgent

cd C:\MonitoringAgent

# Create virtual environment
python -m venv venv

# Activate environment
.\venv\Scripts\Activate.ps1

# Install dependencies
pip install -r requirements.txt
```

### 3. Configure Backend URL
Edit `src\utils\config.py` and change:
```python
BACKEND_URL = os.getenv("BACKEND_URL", "http://YOUR_BACKEND_IP:8000")
```

### 4. Run Agent
```powershell
cd C:\MonitoringAgent
.\venv\Scripts\python.exe -m src.main
```

---

## 🔧 Troubleshooting

### "Script cannot be loaded" error
```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

### Agent not appearing in dashboard
- Check firewall allows outbound connection to port 8000
- Verify backend URL is correct
- Check logs: `C:\MonitoringAgent\logs\agent.log`

### Service won't start
- Ensure running as Administrator
- Check Windows Event Viewer → Windows Logs → Application

---

## 📦 Bulk Deployment (Multiple PCs)

### Option A: Group Policy (Domain)
1. Share the installer script on network
2. Create GPO with startup script:
```powershell
\\server\share\install_agent.ps1 -BackendUrl "http://BACKEND_IP:8000" -InstallAsService
```

### Option B: Remote PowerShell
```powershell
$pcs = @("PC001", "PC002", "PC003")
$backendUrl = "http://YOUR_BACKEND_IP:8000"

foreach ($pc in $pcs) {
    # Copy files
    Copy-Item -Path ".\agent" -Destination "\\$pc\C$\MonitoringAgent" -Recurse
    
    # Run installer remotely
    Invoke-Command -ComputerName $pc -ScriptBlock {
        cd C:\MonitoringAgent
        .\install_agent.ps1 -BackendUrl $using:backendUrl -InstallAsService
    }
}
```

---

## 🛑 Uninstall

```powershell
cd C:\MonitoringAgent
.\uninstall_agent.ps1
```

---

## 📞 Support

Check the full [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) for detailed information.
