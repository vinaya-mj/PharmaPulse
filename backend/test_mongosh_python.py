import os
import subprocess
from pathlib import Path
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent / ".env")
uri = os.getenv("MONGODB_URI")

# Run mongosh with uri
res = subprocess.run(["mongosh", uri, "--eval", "db.adminCommand({ping: 1})"], capture_output=True, text=True)
print("Return code:", res.returncode)
print("STDOUT:", res.stdout)
print("STDERR:", res.stderr)
