"""
Data filtering and compression utilities
"""
import gzip
import json

def filter_processes(processes, min_cpu_percent=1.0, min_memory_mb=100, max_count=50):
    """
    Filter processes to reduce data size
    Args:
        processes: List of process dictionaries
        min_cpu_percent: Minimum CPU usage to include
        min_memory_mb: Minimum memory usage to include
        max_count: Maximum number of processes to return
    Returns:
        Filtered list of top processes
    """
    if not processes:
        return []
    
    # Filter by CPU or memory threshold
    filtered = [
        proc for proc in processes
        if proc.get('cpu_percent', 0) >= min_cpu_percent 
        or proc.get('memory_mb', 0) >= min_memory_mb
    ]
    
    # Sort by CPU usage (descending) and take top N
    filtered.sort(key=lambda x: x.get('cpu_percent', 0), reverse=True)
    
    return filtered[:max_count]

def filter_network_connections(connections, max_count=30):
    """
    Filter network connections to most active ones
    Args:
        connections: List of network connections
        max_count: Maximum number to return
    Returns:
        Filtered list of connections
    """
    if not connections:
        return []
    
    # Prioritize ESTABLISHED connections
    established = [c for c in connections if c.get('status') == 'ESTABLISHED']
    other = [c for c in connections if c.get('status') != 'ESTABLISHED']
    
    # Return established first, then others, up to max_count
    return (established + other)[:max_count]

def compress_data(data):
    """
    Compress data using gzip
    Args:
        data: Dictionary to compress
    Returns:
        Compressed bytes
    """
    json_str = json.dumps(data)
    return gzip.compress(json_str.encode('utf-8'))

def decompress_data(compressed_bytes):
    """
    Decompress gzip data
    Args:
        compressed_bytes: Compressed bytes
    Returns:
        Original dictionary
    """
    json_str = gzip.decompress(compressed_bytes).decode('utf-8')
    return json.loads(json_str)

def calculate_data_size(data):
    """
    Calculate size of data in bytes
    Args:
        data: Dictionary to measure
    Returns:
        Size in bytes
    """
    json_str = json.dumps(data)
    return len(json_str.encode('utf-8'))

def get_compression_stats(original_data, compressed_data):
    """
    Calculate compression statistics
    Args:
        original_data: Original dictionary
        compressed_data: Compressed bytes
    Returns:
        Dictionary with compression stats
    """
    original_size = calculate_data_size(original_data)
    compressed_size = len(compressed_data)
    ratio = (1 - compressed_size / original_size) * 100 if original_size > 0 else 0
    
    return {
        'original_bytes': original_size,
        'compressed_bytes': compressed_size,
        'ratio_percent': round(ratio, 2),
        'savings_kb': round((original_size - compressed_size) / 1024, 2)
    }
