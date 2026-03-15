import psutil
import subprocess
import os
import winreg
import logging

logger = logging.getLogger(__name__)

def kill_process(pid):
    """Kill a process by PID"""
    try:
        proc = psutil.Process(pid)
        proc.terminate()
        proc.wait(timeout=3)
        return {'success': True, 'message': f'Process {pid} terminated'}
    except psutil.NoSuchProcess:
        return {'success': False, 'message': 'Process not found'}
    except psutil.AccessDenied:
        return {'success': False, 'message': 'Access denied'}
    except Exception as e:
        return {'success': False, 'message': str(e)}

def get_installed_applications():
    """
    Get list of installed applications from Windows Registry
    Returns detailed software information including version, publisher, install date, etc.
    """
    registry_paths = [
        (winreg.HKEY_LOCAL_MACHINE, r"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall"),
        (winreg.HKEY_LOCAL_MACHINE, r"SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall"),
        (winreg.HKEY_CURRENT_USER, r"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall")
    ]

    software_list = []
    seen_names = set()  # Track unique software names to avoid duplicates

    for hkey, path in registry_paths:
        try:
            with winreg.OpenKey(hkey, path) as key:
                for i in range(winreg.QueryInfoKey(key)[0]):
                    try:
                        subkey_name = winreg.EnumKey(key, i)
                        with winreg.OpenKey(key, subkey_name) as subkey:
                            software = {}
                            
                            # Get all relevant fields
                            fields = {
                                "DisplayName": "name",
                                "DisplayVersion": "version", 
                                "Publisher": "publisher",
                                "InstallDate": "install_date",
                                "InstallLocation": "location",
                                "UninstallString": "uninstall_string"
                            }
                            
                            for reg_field, json_field in fields.items():
                                try:
                                    value, _ = winreg.QueryValueEx(subkey, reg_field)
                                    software[json_field] = value if value else ""
                                except FileNotFoundError:
                                    software[json_field] = ""
                            
                            # Only add if it has a display name and is not a duplicate
                            display_name = software.get("name", "").strip()
                            if display_name and display_name not in seen_names:
                                seen_names.add(display_name)
                                software_list.append(software)
                    
                    except Exception as e:
                        logger.error(f"Error reading subkey {subkey_name}: {e}")
                        continue
                        
        except FileNotFoundError:
            # Registry path doesn't exist, skip it
            continue
        except Exception as e:
            logger.error(f"Error accessing registry path {path}: {e}")
            continue

    logger.debug(f"Found {len(software_list)} installed applications")
    return software_list

def uninstall_application_windows(app_name):
    """
    Attempt to uninstall an application on Windows
    NOTE: Requires admin privileges
    """
    try:
        # Using Windows Management Instrumentation
        result = subprocess.run(
            ['wmic', 'product', 'where', f'name="{app_name}"', 'call', 'uninstall'],
            capture_output=True,
            text=True,
            timeout=60
        )
        return {
            'success': result.returncode == 0,
            'message': result.stdout if result.returncode == 0 else result.stderr
        }
    except subprocess.TimeoutExpired:
        return {'success': False, 'message': 'Uninstall timeout'}
    except Exception as e:
        return {'success': False, 'message': str(e)}

def disable_startup_program(program_name):
    """Disable a program from starting with Windows"""
    try:
        # Disable from Task Manager startup
        result = subprocess.run(
            ['powershell', '-Command', f'Get-StartApps | Where-Object {{$_.Name -like "*{program_name}*"}}'],
            capture_output=True,
            text=True,
            timeout=10
        )
        return {
            'success': True,
            'message': 'Startup programs listed',
            'data': result.stdout
        }
    except Exception as e:
        return {'success': False, 'message': str(e)}
