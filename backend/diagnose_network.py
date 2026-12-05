import sys
import ssl
import certifi
import pymongo
import urllib.request
import os
from pathlib import Path
from dotenv import load_dotenv

print(f"Python: {sys.version}")
print(f"SSL Version: {ssl.OPENSSL_VERSION}")
print(f"PyMongo Version: {pymongo.__version__}")
print(f"Certifi Path: {certifi.where()}")

# Check Public IP
try:
    with urllib.request.urlopen("https://api.ipify.org", timeout=5) as resp:
        public_ip = resp.read().decode("utf-8").strip()
        print(f"Current Machine Public IP: {public_ip}")
except Exception as e:
    print(f"Could not determine public IP: {e}")

# Load .env
env_file = Path(__file__).resolve().parent / ".env"
load_dotenv(dotenv_path=env_file)
uri = os.getenv("MONGODB_URI")
if uri:
    # Mask password for security
    import re
    masked = re.sub(r":([^@]+)@", ":****@", uri)
    print(f"Loaded MONGODB_URI: {masked}")
else:
    print("MONGODB_URI is NOT set in backend/.env")
