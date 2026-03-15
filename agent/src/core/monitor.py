import psutil
import platform
import socket
from .machine_id import get_or_create_machine_id

def get_processes():
    processes = []
    for proc in psutil.process_iter(['pid', 'name', 'cpu_percent', 'memory_info']):
        try:
            processes.append({
                'pid': proc.info['pid'],
                'name': proc.info['name'],
                'cpu_percent': proc.info['cpu_percent'],
                'memory_mb': proc.info['memory_info'].rss / 1024 / 1024 if proc.info['memory_info'] else 0
            })
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            continue
    return processes

def get_system_info():
    return {
        'hostname': platform.node(),
        'os': platform.system() + " " + platform.release(),
        'platform': platform.platform(),
        'architecture': platform.machine(),
        'cpu_count': psutil.cpu_count(),
        'memory_gb': psutil.virtual_memory().total / 1024 / 1024 / 1024,
        'ip': socket.gethostbyname(socket.gethostname()),
        'machine_id': get_or_create_machine_id()  # Persistent machine ID
    }

def get_cpu_usage():
    """Get current CPU usage percentage"""
    return psutil.cpu_percent(interval=1)

def get_memory_usage():
    """Get detailed memory usage"""
    mem = psutil.virtual_memory()
    return {
        'total': mem.total / 1024 / 1024 / 1024,  # GB
        'available': mem.available / 1024 / 1024 / 1024,  # GB
        'used': mem.used / 1024 / 1024 / 1024,  # GB
        'percent': mem.percent
    }

def get_disk_usage():
    """Get disk usage for all partitions"""
    disks = []
    for partition in psutil.disk_partitions():
        try:
            usage = psutil.disk_usage(partition.mountpoint)
            disks.append({
                'device': partition.device,
                'mountpoint': partition.mountpoint,
                'fstype': partition.fstype,
                'total': usage.total / 1024 / 1024 / 1024,  # GB
                'used': usage.used / 1024 / 1024 / 1024,  # GB
                'free': usage.free / 1024 / 1024 / 1024,  # GB
                'percent': usage.percent
            })
        except PermissionError:
            continue
    return disks