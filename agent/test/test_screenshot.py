"""
Test screenshot functionality
"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from src.core.screenshot import take_screenshot, capture_screenshot_base64
import logging

logging.basicConfig(level=logging.INFO)

def test_screenshot():
    print("Testing multi-monitor screenshot capture...")
    print("-" * 50)
    
    # Test 1: Save screenshots locally
    print("\n1. Testing take_screenshot() - saves all monitors to files:")
    saved_files = take_screenshot()
    if saved_files:
        print(f"✓ Success! Captured {len(saved_files)} monitor(s)")
        for file in saved_files:
            file_size = os.path.getsize(file) / 1024  # KB
            print(f"  - {file} ({file_size:.1f} KB)")
    else:
        print("✗ Failed to capture screenshots")
    
    # Test 2: Base64 encoding
    print("\n2. Testing capture_screenshot_base64() - primary monitor:")
    screenshot_b64 = capture_screenshot_base64()
    if screenshot_b64:
        print(f"✓ Success! Base64 encoded ({len(screenshot_b64)} characters)")
        print(f"  Preview: {screenshot_b64[:100]}...")
    else:
        print("✗ Failed to encode screenshot")
    
    print("\n" + "-" * 50)
    print("Screenshot test complete!")

if __name__ == "__main__":
    test_screenshot()
