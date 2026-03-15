# Agent Deployment Guide

## Overview
This guide explains how to install and deploy the Windows Monitoring Agent on multiple client machines.

## Prerequisites
- Windows 10/11 (64-bit)
- Python 3.8 or higher
- Administrator privileges
- Network access to the backend server

## Deployment Options

### Option 1: Manual Installation (Quick Setup)

#### Step 1: Transfer Files
1. Copy the entire `agent` folder to the target machine (e.g., `C:\MonitoringAgent\`)
2. Ensure the folder structure is preserved

#### Step 2: Install Python
1. Download Python from https://www.python.org/downloads/
2. During installation, check "Add Python to PATH"
3. Verify: Open PowerShell and run `python --version`

#### Step 3: Install Dependencies
```powershell
cd C:\MonitoringAgent
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

#### Step 4: Configure Backend URL
Edit `src/utils/config.py` or create `.env` file:
```
BACKEND_URL=http://YOUR_BACKEND_IP:8000
```

#### Step 5: Test Run
```powershell
cd C:\MonitoringAgent
.\venv\Scripts\python.exe -m src.main
```

#### Step 6: Install as Windows Service (Recommended)
```powershell
# Run as Administrator
.\venv\Scripts\python.exe install_service.py install
.\venv\Scripts\python.exe install_service.py start
```

---

### Option 2: Automated Installer Script (Recommended)

Use the PowerShell installer script for quick deployment:

```powershell
# Run as Administrator
.\install_agent.ps1 -BackendUrl "http://YOUR_BACKEND_IP:8000" -InstallPath "C:\MonitoringAgent"
```

---

### Option 3: Windows Service Installation

#### Create Service Wrapper
The agent can run as a Windows Service using `pywin32`:

1. Install service dependencies:
```powershell
pip install pywin32
```

2. Install the service:
```powershell
python install_service.py install
```

3. Start the service:
```powershell
python install_service.py start
```

4. Service Management:
```powershell
# Stop service
python install_service.py stop

# Remove service
python install_service.py remove

# Check status
sc query MonitoringAgent
```

---

## Post-Installation

### Verify Agent is Running
1. Open browser and go to your dashboard: `http://YOUR_BACKEND_IP:5174`
2. The new machine should appear in the machines list within 30 seconds

### Check Logs
```powershell
cd C:\MonitoringAgent
type logs\agent.log
```

### Firewall Configuration
Ensure outbound connections are allowed to your backend server on port 8000.

---

## Troubleshooting

### Agent not appearing in dashboard
- Verify backend URL is correct
- Check firewall settings
- Review logs: `logs\agent.log`
- Test network connectivity: `curl http://YOUR_BACKEND_IP:8000/machines`

### Service won't start
- Run as Administrator
- Check Python path in service configuration
- Review Windows Event Viewer for service errors

### Permission errors
- Run PowerShell as Administrator
- Ensure write permissions to installation directory

---

## Uninstallation

### Remove Service
```powershell
python install_service.py stop
python install_service.py remove
```

### Delete Files
```powershell
Remove-Item -Recurse -Force C:\MonitoringAgent
```

---

## Security Considerations

1. **Network Security**: Use HTTPS for production (configure reverse proxy)
2. **Authentication**: Add API keys to backend endpoints
3. **Encryption**: Ensure data transmission is encrypted
4. **Access Control**: Limit dashboard access to authorized users
5. **Updates**: Keep Python and dependencies updated

---

## Bulk Deployment

### Using Group Policy (Domain Environment)
1. Create MSI package or deploy via GPO
2. Use startup scripts to install Python and dependencies
3. Configure backend URL via registry or environment variables

### Using Remote PowerShell
```powershell
# Deploy to multiple machines
$machines = @("PC001", "PC002", "PC003")
foreach ($machine in $machines) {
    Invoke-Command -ComputerName $machine -ScriptBlock {
        # Installation commands here
    }
}
```

### Using SCCM/Intune
Package the agent with dependencies for enterprise deployment.

---

## Support

For issues or questions, check logs at `logs\agent.log` or contact your system administrator.
