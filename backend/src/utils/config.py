import os
from dotenv import load_dotenv

# Load .env once, as early as possible
load_dotenv()

RABBITMQ_HOST = os.getenv("RABBITMQ_HOST")
QUEUE_NAME = os.getenv("QUEUE_NAME")
TEMP_DIR = os.getenv("TEMP_DIR", "temp_uploads")