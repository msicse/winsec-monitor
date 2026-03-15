import os
import logging
from pathlib import Path
from datetime import datetime
from dotenv import load_dotenv

load_dotenv()

# Backend Configuration
BACKEND_URL = os.getenv("BACKEND_URL", "http://localhost:8000")
API_KEY = os.getenv("API_KEY", "test-key")

# Data Collection Configuration
DATA_INTERVAL = int(os.getenv("DATA_INTERVAL", "30"))

# Action command polling interval (seconds)
ACTION_POLL_INTERVAL = int(os.getenv("ACTION_POLL_INTERVAL", "15"))

# Screenshot Configuration
ENABLE_SCREENSHOT = os.getenv("ENABLE_SCREENSHOT", "False").lower() == "true"
SCREENSHOT_INTERVAL = int(os.getenv("SCREENSHOT_INTERVAL", "300"))

# Data Filtering Configuration
ENABLE_COMPRESSION = os.getenv("ENABLE_COMPRESSION", "True").lower() == "true"
FILTER_PROCESSES = os.getenv("FILTER_PROCESSES", "True").lower() == "true"
MIN_CPU_PERCENT = float(os.getenv("MIN_CPU_PERCENT", "1.0"))
MIN_MEMORY_MB = int(os.getenv("MIN_MEMORY_MB", "50"))
MAX_PROCESSES = int(os.getenv("MAX_PROCESSES", "100"))
MAX_CONNECTIONS = int(os.getenv("MAX_CONNECTIONS", "30"))

# Logging Configuration
LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO")
LOG_TO_FILE = os.getenv("LOG_TO_FILE", "True").lower() == "true"
LOG_DIR = os.getenv("LOG_DIR", "logs")

# Create logs directory
log_path = Path(LOG_DIR)
log_path.mkdir(parents=True, exist_ok=True)

# Generate log filename with timestamp
log_filename = log_path / f"agent_{datetime.now().strftime('%Y%m%d')}.log"

# Configure logging with both file and console handlers
handlers = [logging.StreamHandler()]  # Console output

if LOG_TO_FILE:
    file_handler = logging.FileHandler(log_filename, encoding='utf-8')
    file_handler.setFormatter(
        logging.Formatter('%(asctime)s - %(name)s - %(levelname)s - %(message)s')
    )
    handlers.append(file_handler)

logging.basicConfig(
    level=getattr(logging, LOG_LEVEL.upper()),
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=handlers
)