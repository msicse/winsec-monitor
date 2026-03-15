import psutil
import socket

def get_network_connections():
    """Get all active network connections"""
    connections = []
    try:
        for conn in psutil.net_connections(kind='inet'):
            try:
                connections.append({
                    'protocol': 'TCP' if conn.type == socket.SOCK_STREAM else 'UDP',
                    'local_address': f"{conn.laddr.ip}:{conn.laddr.port}" if conn.laddr else 'N/A',
                    'remote_address': f"{conn.raddr.ip}:{conn.raddr.port}" if conn.raddr else 'N/A',
                    'status': conn.status,
                    'pid': conn.pid
                })
            except:
                continue
    except (psutil.AccessDenied, PermissionError):
        pass
    return connections

def get_network_stats():
    """Get network interface statistics"""
    net_io = psutil.net_io_counters()
    return {
        'bytes_sent': net_io.bytes_sent,
        'bytes_recv': net_io.bytes_recv,
        'packets_sent': net_io.packets_sent,
        'packets_recv': net_io.packets_recv,
        'errors_in': net_io.errin,
        'errors_out': net_io.errout,
        'drops_in': net_io.dropin,
        'drops_out': net_io.dropout
    }

def get_network_interfaces():
    """Get all network interface addresses"""
    interfaces = []
    for interface, addrs in psutil.net_if_addrs().items():
        for addr in addrs:
            if addr.family == socket.AF_INET:  # IPv4
                interfaces.append({
                    'interface': interface,
                    'ip': addr.address,
                    'netmask': addr.netmask,
                    'broadcast': addr.broadcast
                })
    return interfaces
