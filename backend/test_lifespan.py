import asyncio
import sys
from pathlib import Path

backend_dir = Path(__file__).resolve().parent
sys.path.insert(0, str(backend_dir))

from app.main import app, lifespan

async def test():
    print("Entering FastAPI Lifespan...")
    async with lifespan(app):
        print("Lifespan active! Application started successfully.")
    print("Lifespan exited cleanly!")

if __name__ == "__main__":
    asyncio.run(test())
