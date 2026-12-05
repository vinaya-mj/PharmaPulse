import sys
from pathlib import Path

# Add backend directory to sys.path
backend_dir = Path(__file__).resolve().parent
sys.path.insert(0, str(backend_dir))

try:
    import app.main
    print("SUCCESS: app.main imported successfully!")
except Exception as e:
    import traceback
    print("FAILED TO IMPORT app.main:")
    traceback.print_exc()
