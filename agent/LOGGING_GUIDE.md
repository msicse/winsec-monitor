# Agent Logging System

## Overview
The agent now logs all operations to help you track and debug any issues.

---

## Log Configuration

### Environment Variables (`.env`):
```env
LOG_LEVEL=INFO        # Options: DEBUG, INFO, WARNING, ERROR, CRITICAL
LOG_TO_FILE=True      # Save logs to file (True/False)
LOG_DIR=logs          # Directory to store log files
```

### Log Levels:
- **DEBUG**: Detailed information for diagnosing problems (every step)
- **INFO**: General informational messages (default)
- **WARNING**: Warning messages for potential issues
- **ERROR**: Error messages when something fails
- **CRITICAL**: Critical errors that may cause agent to stop

---

## Log File Location
```
agent/logs/agent_YYYYMMDD.log
```
Example: `agent/logs/agent_20251124.log`

Logs are automatically:
- ✅ Created daily (one file per day)
- ✅ Saved with UTF-8 encoding
- ✅ Displayed in console + saved to file

---

## View Logs

### Method 1: Log Viewer Script
```powershell
cd agent
python view_logs.py
```

**Features:**
- 📁 List all log files
- 📄 View recent logs (last 50 lines)
- 🔍 Filter by log level
- ❌ Show only errors/warnings
- 📊 Show statistics (counts of each log level)

### Method 2: Direct File Access
Open the log file in any text editor:
```
agent/logs/agent_20251124.log
```

### Method 3: PowerShell
```powershell
# View last 50 lines
Get-Content agent/logs/agent_20251124.log -Tail 50

# View errors only
Get-Content agent/logs/agent_20251124.log | Select-String "ERROR"

# View in real-time (follow)
Get-Content agent/logs/agent_20251124.log -Wait -Tail 10
```

---

## Log Entry Format

### Console Output:
```
2025-11-24 00:57:48,039 - INFO - ✓ Data sent successfully from Afra-PC - 337 processes
```

### File Output:
```
2025-11-24 00:57:48,039 - root - INFO - ✓ Data sent successfully from Afra-PC - 337 processes
```

**Format**: `TIMESTAMP - LOGGER - LEVEL - MESSAGE`

---

## What Gets Logged

### Startup:
```
🚀 Starting Windows Monitoring Agent
📋 Machine ID: da4cbf06-b94b-4764-bc4a-3c0a272f7116
🌐 Backend URL: http://localhost:8000
⏱️  Data interval: 30 seconds
📸 Screenshot capture: DISABLED
```

### Data Collection (INFO level):
```
✓ Data sent successfully from Afra-PC - 337 processes, 50 connections
```

### Data Collection (DEBUG level):
```
Collecting system info...
System info collected: Afra-PC
Collecting processes...
Collected 337 processes
Collecting CPU usage...
CPU usage: 15.2%
Collecting memory usage...
Memory usage: 45.3%
Collecting disk usage...
Collected 2 disk partitions
Collecting network stats...
Network stats collected: 12345678 bytes sent
Collecting network interfaces...
Collected 3 network interfaces
Collecting network connections...
Collected 50 active connections
Sending data to http://localhost:8000/ingest...
```

### Errors:
```
✗ Connection error: Cannot reach backend at http://localhost:8000
✗ Request timeout while sending data to backend
✗ Failed to send data: HTTP 500 - Internal Server Error
✗ Unexpected error in send_data: [error details]
```

### Screenshot (if enabled):
```
✓ Screenshots saved: 2 monitor(s) captured
  - screenshots/screenshot_20251124_005748_monitor1.png
  - screenshots/screenshot_20251124_005748_monitor2.png
✓ Screenshot sent to backend successfully
```

---

## Troubleshooting

### Agent not sending data?
```powershell
# Check logs for errors
python view_logs.py
# Select 'e' to see errors only
```

Common errors and solutions:

**Connection Error**:
```
✗ Connection error: Cannot reach backend at http://localhost:8000
```
→ Solution: Check if backend is running, verify BACKEND_URL in .env

**Timeout Error**:
```
✗ Request timeout while sending data to backend
```
→ Solution: Backend is slow/overloaded, increase timeout or check backend logs

**Authentication Error**:
```
✗ Failed to send data: HTTP 401 - Unauthorized
```
→ Solution: Check API_KEY in .env matches backend

---

## Debug Mode

### Enable detailed logging:
Edit `.env`:
```env
LOG_LEVEL=DEBUG
```

Restart agent to see detailed step-by-step logs:
```powershell
python -m src.main
```

### Disable file logging (console only):
Edit `.env`:
```env
LOG_TO_FILE=False
```

---

## Log Rotation

Logs are automatically rotated by date:
- Today: `agent_20251124.log`
- Tomorrow: `agent_20251125.log`

Old logs are kept indefinitely. To clean up:
```powershell
# Keep only last 7 days
Get-ChildItem agent/logs/*.log | Where-Object {$_.CreationTime -lt (Get-Date).AddDays(-7)} | Remove-Item
```

---

## Quick Commands

```powershell
# View latest log
python view_logs.py

# Show errors only
python view_logs.py
# Then press 'e'

# Show statistics
python view_logs.py
# Then press 's'

# Follow log in real-time (PowerShell)
Get-Content agent/logs/agent_20251124.log -Wait -Tail 10

# Count errors
(Get-Content agent/logs/agent_20251124.log | Select-String "ERROR").Count

# Find specific machine's logs
Get-Content agent/logs/agent_20251124.log | Select-String "Afra-PC"
```

---

## Log Symbols Reference

- ✓ : Success
- ✗ : Failure
- 🚀 : Starting/initialization
- 📋 : Information
- 🌐 : Network/URL
- ⏱️  : Timing/interval
- 📸 : Screenshot related
- 📤 : Sending data
- ⚠️  : Warning
- ❌ : Critical error
- 🔍 : Debug/detailed info

---

## Performance Impact

Logging has minimal performance impact:
- **INFO level**: ~1-2% CPU overhead
- **DEBUG level**: ~3-5% CPU overhead (use only when troubleshooting)
- **File I/O**: Asynchronous, doesn't block data collection

---

## Support

If you encounter persistent errors:
1. Enable DEBUG logging
2. Reproduce the issue
3. Share the relevant log entries from `agent/logs/agent_YYYYMMDD.log`
