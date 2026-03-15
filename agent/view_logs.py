"""
Log Viewer Utility for Windows Monitoring Agent
View and filter agent logs
"""
import os
import sys
from pathlib import Path
from datetime import datetime

def list_log_files(log_dir="logs"):
    """List all available log files"""
    log_path = Path(log_dir)
    if not log_path.exists():
        print(f"❌ Log directory '{log_dir}' not found")
        return []
    
    log_files = sorted(log_path.glob("*.log"), reverse=True)
    return log_files

def view_log(log_file, lines=50, level=None, follow=False):
    """
    View log file with options
    Args:
        log_file: Path to log file
        lines: Number of lines to show (default: 50, use 0 for all)
        level: Filter by log level (INFO, ERROR, WARNING, DEBUG, CRITICAL)
        follow: Follow log file (tail -f style)
    """
    if not os.path.exists(log_file):
        print(f"❌ Log file not found: {log_file}")
        return
    
    try:
        with open(log_file, 'r', encoding='utf-8') as f:
            log_lines = f.readlines()
        
        # Filter by level if specified
        if level:
            level_upper = level.upper()
            log_lines = [line for line in log_lines if level_upper in line]
        
        # Get last N lines
        if lines > 0:
            log_lines = log_lines[-lines:]
        
        # Display
        print("=" * 80)
        print(f"📄 Log File: {log_file}")
        print(f"📊 Total Lines: {len(log_lines)}")
        if level:
            print(f"🔍 Filtered by: {level}")
        print("=" * 80)
        print()
        
        for line in log_lines:
            # Color code by level
            line = line.rstrip()
            if 'ERROR' in line or 'CRITICAL' in line:
                print(f"\033[91m{line}\033[0m")  # Red
            elif 'WARNING' in line:
                print(f"\033[93m{line}\033[0m")  # Yellow
            elif '✓' in line or 'SUCCESS' in line:
                print(f"\033[92m{line}\033[0m")  # Green
            else:
                print(line)
        
        print()
        print("=" * 80)
        
    except Exception as e:
        print(f"❌ Error reading log: {e}")

def show_errors_only(log_file):
    """Show only errors and warnings"""
    view_log(log_file, lines=0, level="ERROR")
    print()
    view_log(log_file, lines=0, level="WARNING")

def show_stats(log_file):
    """Show statistics from log file"""
    if not os.path.exists(log_file):
        print(f"❌ Log file not found: {log_file}")
        return
    
    try:
        with open(log_file, 'r', encoding='utf-8') as f:
            log_lines = f.readlines()
        
        stats = {
            'total': len(log_lines),
            'info': sum(1 for line in log_lines if 'INFO' in line),
            'error': sum(1 for line in log_lines if 'ERROR' in line),
            'warning': sum(1 for line in log_lines if 'WARNING' in line),
            'critical': sum(1 for line in log_lines if 'CRITICAL' in line),
            'debug': sum(1 for line in log_lines if 'DEBUG' in line),
            'success': sum(1 for line in log_lines if '✓' in line),
            'failed': sum(1 for line in log_lines if '✗' in line),
        }
        
        print("=" * 80)
        print(f"📊 Log Statistics: {log_file}")
        print("=" * 80)
        print(f"📝 Total Lines:    {stats['total']}")
        print(f"ℹ️  INFO:          {stats['info']}")
        print(f"⚠️  WARNING:       {stats['warning']}")
        print(f"❌ ERROR:         {stats['error']}")
        print(f"🔥 CRITICAL:      {stats['critical']}")
        print(f"🔍 DEBUG:         {stats['debug']}")
        print()
        print(f"✓  Success:       {stats['success']}")
        print(f"✗  Failed:        {stats['failed']}")
        print("=" * 80)
        
    except Exception as e:
        print(f"❌ Error reading log: {e}")

def main():
    """Main log viewer interface"""
    print("\n🔍 Windows Monitoring Agent - Log Viewer")
    print("=" * 80)
    
    # List available logs
    log_files = list_log_files()
    
    if not log_files:
        print("❌ No log files found in 'logs/' directory")
        return
    
    print(f"\n📁 Available log files ({len(log_files)}):")
    for idx, log_file in enumerate(log_files, 1):
        size = os.path.getsize(log_file) / 1024  # KB
        print(f"  {idx}. {log_file.name} ({size:.1f} KB)")
    
    # Get user choice
    print("\n" + "=" * 80)
    print("Options:")
    print("  1-9: View specific log file")
    print("  'e': Show errors/warnings from latest log")
    print("  's': Show statistics from latest log")
    print("  'q': Quit")
    print("=" * 80)
    
    choice = input("\nEnter your choice: ").strip().lower()
    
    if choice == 'q':
        print("👋 Goodbye!")
        return
    
    if choice == 'e':
        show_errors_only(log_files[0])
    elif choice == 's':
        show_stats(log_files[0])
    elif choice.isdigit():
        idx = int(choice) - 1
        if 0 <= idx < len(log_files):
            view_log(log_files[idx], lines=100)
        else:
            print("❌ Invalid log file number")
    else:
        # Default: show last 50 lines of latest log
        view_log(log_files[0], lines=50)

if __name__ == "__main__":
    main()
