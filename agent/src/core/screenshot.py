import os
import base64
from datetime import datetime
from pathlib import Path
import logging

try:
    import mss
    import mss.tools
    SCREENSHOT_AVAILABLE = True
except ImportError:
    SCREENSHOT_AVAILABLE = False

logger = logging.getLogger(__name__)

def get_screenshot_timestamp():
    """Generate timestamp for screenshot filename"""
    return datetime.now().strftime("%Y%m%d_%H%M%S")

def get_screenshots_dir(base_dir="screenshots"):
    """Get screenshots directory path"""
    screenshots_path = Path(base_dir)
    screenshots_path.mkdir(parents=True, exist_ok=True)
    return screenshots_path

def take_screenshot(save_dir="screenshots"):
    """
    Capture screenshots of all monitors
    Args:
        save_dir: Directory to save screenshots
    Returns:
        list: List of saved file paths
    """
    if not SCREENSHOT_AVAILABLE:
        logger.error("mss library not installed. Install with: pip install mss")
        return []
    
    target_dir = get_screenshots_dir(save_dir)
    saved_files = []

    try:
        with mss.mss() as sct:
            for idx, monitor in enumerate(sct.monitors[1:], start=1):
                # Generate filename with timestamp
                timestamp = get_screenshot_timestamp()
                filename = f"screenshot_{timestamp}_monitor{idx}.png"
                file_path = target_dir / filename

                # Capture monitor
                screenshot = sct.grab(monitor)

                # Save file
                mss.tools.to_png(screenshot.rgb, screenshot.size, output=str(file_path))
                saved_files.append(str(file_path))
                logger.info(f"Screenshot saved: {file_path}")

        return saved_files

    except Exception as e:
        logger.exception(f"Screenshot failed: {e}")
        return []

def capture_screenshot_base64():
    """
    Capture screenshot and return as base64 string
    Returns:
        str: Base64 encoded screenshot or None if failed
    """
    if not SCREENSHOT_AVAILABLE:
        logger.error("mss library not installed")
        return None
    
    try:
        with mss.mss() as sct:
            # Capture primary monitor (index 1)
            monitor = sct.monitors[1]
            screenshot = sct.grab(monitor)
            
            # Convert to PNG bytes
            png_bytes = mss.tools.to_png(screenshot.rgb, screenshot.size)
            
            # Encode to base64
            img_str = base64.b64encode(png_bytes).decode()
            return img_str
            
    except Exception as e:
        logger.exception(f"Screenshot base64 conversion failed: {e}")
        return None

def capture_screenshot(save_path=None, as_base64=False):
    """
    Capture screenshot - compatibility wrapper
    Args:
        save_path: Path to save screenshot file (deprecated, use save_dir)
        as_base64: Return base64 encoded string instead of saving
    Returns:
        str: File path or base64 string or None if failed
    """
    if as_base64:
        return capture_screenshot_base64()
    
    if save_path:
        # Legacy support - save to specific path
        if not SCREENSHOT_AVAILABLE:
            return None
        try:
            os.makedirs(os.path.dirname(save_path), exist_ok=True)
            with mss.mss() as sct:
                monitor = sct.monitors[1]
                screenshot = sct.grab(monitor)
                mss.tools.to_png(screenshot.rgb, screenshot.size, output=save_path)
                return save_path
        except Exception as e:
            logger.error(f"Screenshot save failed: {e}")
            return None
    
    # Default behavior - save to screenshots directory
    files = take_screenshot()
    return files[0] if files else None
