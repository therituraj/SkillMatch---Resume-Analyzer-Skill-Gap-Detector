import json
import asyncio
import aio_pika
from src.utils import config

async def push_to_rabbitmq(payload: dict):
    connection = await aio_pika.connect_robust(config.RABBITMQ_HOST)
    async with connection:
        channel = await connection.channel()
        queue = await channel.declare_queue(config.QUEUE_NAME, durable=True)

        await channel.default_exchange.publish(
            aio_pika.Message(
                body=json.dumps(payload).encode(),
                delivery_mode=aio_pika.DeliveryMode.PERSISTENT
            ),
            routing_key=config.QUEUE_NAME
        )
