"""
Windows Service Installer for Monitoring Agent
Allows the agent to run as a Windows Service
"""

import sys
import os
import win32serviceutil
import win32service
import win32event
import servicemanager
import socket
import time
import logging
from pathlib import Path

# Add the project root to the path
SERVICE_DIR = Path(__file__).parent
sys.path.insert(0, str(SERVICE_DIR))

class MonitoringAgentService(win32serviceutil.ServiceFramework):
    """Windows Service for the Monitoring Agent"""
    
    _svc_name_ = "MonitoringAgent"
    _svc_display_name_ = "Windows Monitoring Agent"
    _svc_description_ = "Monitors system metrics and sends data to central dashboard"
    
    def __init__(self, args):
        win32serviceutil.ServiceFramework.__init__(self, args)
        self.hWaitStop = win32event.CreateEvent(None, 0, 0, None)
        socket.setdefaulttimeout(60)
        self.is_alive = True
        
        # Setup logging
        log_dir = SERVICE_DIR / "logs"
        log_dir.mkdir(exist_ok=True)
        
        logging.basicConfig(
            level=logging.INFO,
            format='%(asctime)s - %(levelname)s - %(message)s',
            handlers=[
                logging.FileHandler(log_dir / "service.log"),
                logging.StreamHandler()
            ]
        )
        self.logger = logging.getLogger(__name__)
    
    def SvcStop(self):
        """Stop the service"""
        self.logger.info("Service stop requested")
        self.ReportServiceStatus(win32service.SERVICE_STOP_PENDING)
        win32event.SetEvent(self.hWaitStop)
        self.is_alive = False
    
    def SvcDoRun(self):
        """Run the service"""
        self.logger.info("Service is starting")
        servicemanager.LogMsg(
            servicemanager.EVENTLOG_INFORMATION_TYPE,
            servicemanager.PYS_SERVICE_STARTED,
            (self._svc_name_, '')
        )
        self.main()
    
    def main(self):
        """Main service loop"""
        try:
            # Import the agent main module
            from src.main import send_data
            
            self.logger.info("Monitoring Agent Service started successfully")
            
            # Run the monitoring loop
            while self.is_alive:
                try:
                    # Send data
                    send_data()
                    
                    # Wait for 30 seconds or stop event
                    rc = win32event.WaitForSingleObject(self.hWaitStop, 30000)
                    if rc == win32event.WAIT_OBJECT_0:
                        # Stop signal received
                        break
                        
                except Exception as e:
                    self.logger.error(f"Error in monitoring loop: {e}", exc_info=True)
                    time.sleep(5)  # Wait before retrying
            
            self.logger.info("Monitoring Agent Service stopped")
            
        except Exception as e:
            self.logger.error(f"Fatal error in service: {e}", exc_info=True)
            servicemanager.LogErrorMsg(f"Service failed: {str(e)}")

def install_service():
    """Install the service"""
    if len(sys.argv) == 1:
        try:
            import servicemanager
            import win32serviceutil
            
            # Install the service
            win32serviceutil.HandleCommandLine(MonitoringAgentService)
            
        except Exception as e:
            print(f"Error: {e}")
            sys.exit(1)
    else:
        win32serviceutil.HandleCommandLine(MonitoringAgentService)

if __name__ == '__main__':
    if len(sys.argv) == 1:
        # Called with no arguments - try to start the service
        servicemanager.Initialize()
        servicemanager.PrepareToHostSingle(MonitoringAgentService)
        servicemanager.StartServiceCtrlDispatcher()
    else:
        # Called with arguments - handle as command line (install, remove, etc.)
        win32serviceutil.HandleCommandLine(MonitoringAgentService)
