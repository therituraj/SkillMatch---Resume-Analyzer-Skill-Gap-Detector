"""Run the worker with: celery -A src.queue.celery_app worker"""
from celery import Celery

from src.utils.config import RABBITMQ_URL

celery_app = Celery("skillmatch", broker=RABBITMQ_URL, include=["src.queue.tasks"])
celery_app.conf.update(
    # Results live in Postgres, so Celery needs no result backend.
    task_ignore_result=True,
    # Redeliver a job if the worker dies halfway through it.
    task_acks_late=True,
    task_reject_on_worker_lost=True,
    worker_prefetch_multiplier=1,
    task_time_limit=180,
    task_soft_time_limit=150,
    worker_send_task_events=True,
    task_send_sent_event=True,
    broker_connection_retry_on_startup=True,
    # Fail the upload request quickly when RabbitMQ is down instead of hanging.
    broker_transport_options={"connect_timeout": 5},
    task_publish_retry_policy={"max_retries": 2, "interval_start": 0, "interval_step": 0.5},
)
