import asyncio
import aio_pika
import json
from PyPDF2 import PdfReader
import docx
from src.utils import config

def extract_text_from_file(file_path):
    if file_path.endswith(".pdf"):
        reader = PdfReader(file_path)
        return "\n".join(page.extract_text() for page in reader.pages if page.extract_text())
    elif file_path.endswith(".docx"):
        doc = docx.Document(file_path)
        return "\n".join(p.text for p in doc.paragraphs)
    elif file_path.endswith(".txt"):
        with open(file_path, "r", encoding="utf-8") as f:
            return f.read()
    return ""

async def process_task(message: aio_pika.IncomingMessage):
    async with message.process():
        data = json.loads(message.body)
        file_path = data.get("file_path")
        resume_text = data.get("resume_text")
        job_description = data.get("job_description")
        expertise = data.get("expertise")

        if file_path:
            resume_content = extract_text_from_file(file_path)
        else:
            resume_content = resume_text

        # TODO: work on processed content
        print("Processing resume:", resume_content)

async def main():
    connection = await aio_pika.connect_robust(config.RABBITMQ_HOST)
    async with connection:
        channel = await connection.channel()
        await channel.set_qos(prefetch_count=1)
        queue = await channel.declare_queue(config.QUEUE_NAME, durable=True)
        await queue.consume(process_task)
        print("Worker started, waiting for tasks...")
        await asyncio.Future()  # run forever

if __name__ == "__main__":
    asyncio.run(main())
