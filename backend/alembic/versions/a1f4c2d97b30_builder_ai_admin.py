"""resume builder, ATS checks, AI keys, activity log, job roles

Revision ID: a1f4c2d97b30
Revises: c9332264160e
Create Date: 2026-12-27 12:00:00

"""
import uuid
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

from src.utils.config import ROLE_SKILLS

revision: str = 'a1f4c2d97b30'
down_revision: Union[str, Sequence[str], None] = 'c9332264160e'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

DISPLAY_NAMES = {
    "react_frontend": "React Frontend Developer",
    "django_backend": "Django Backend Developer",
    "fullstack_developer": "Full Stack Developer",
    "data_scientist": "Data Scientist",
}

ANALYSIS_COLUMNS = [
    ("title", sa.String()), ("role", sa.String()), ("job_description", sa.Text()),
    ("resume_text", sa.Text()), ("ats_score", sa.Integer()), ("ats_checks", sa.JSON()),
    ("verdict", sa.JSON()), ("ai_review", sa.JSON()),
]


def upgrade() -> None:
    op.add_column('users', sa.Column('is_active', sa.Boolean(), server_default=sa.true(), nullable=False))
    op.add_column('users', sa.Column('can_use_shared_key', sa.Boolean(), server_default=sa.false(), nullable=False))
    op.add_column('users', sa.Column('groq_api_key_encrypted', sa.Text(), nullable=True))

    op.alter_column('resume_analyses', 'user_id', existing_type=sa.String(), nullable=True)
    op.add_column('resume_analyses', sa.Column('status', sa.String(), server_default='done', nullable=False))
    for name, type_ in ANALYSIS_COLUMNS:
        op.add_column('resume_analyses', sa.Column(name, type_, nullable=True))

    op.create_table('resumes',
        sa.Column('id', sa.String(), nullable=False),
        sa.Column('user_id', sa.String(), nullable=False),
        sa.Column('title', sa.String(), nullable=False),
        sa.Column('template', sa.String(), nullable=False),
        sa.Column('data', sa.JSON(), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_resumes_user_id'), 'resumes', ['user_id'])

    op.create_table('activity_logs',
        sa.Column('id', sa.String(), nullable=False),
        sa.Column('user_id', sa.String(), nullable=True),
        sa.Column('action', sa.String(), nullable=False),
        sa.Column('detail', sa.Text(), nullable=True),
        sa.Column('ip_hash', sa.String(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    for column in ('user_id', 'action', 'ip_hash', 'created_at'):
        op.create_index(op.f(f'ix_activity_logs_{column}'), 'activity_logs', [column])

    op.create_table('app_settings',
        sa.Column('key', sa.String(), nullable=False),
        sa.Column('value', sa.Text(), nullable=False),
        sa.PrimaryKeyConstraint('key'),
    )

    job_roles = op.create_table('job_roles',
        sa.Column('id', sa.String(), nullable=False),
        sa.Column('name', sa.String(), nullable=False),
        sa.Column('display_name', sa.String(), nullable=False),
        sa.Column('skills', sa.JSON(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('name'),
    )
    op.bulk_insert(job_roles, [
        {
            "id": str(uuid.uuid4()),
            "name": name,
            "display_name": DISPLAY_NAMES.get(name, name.replace("_", " ").title()),
            "skills": list(dict.fromkeys(s for group in groups.values() for s in group)),
        }
        for name, groups in ROLE_SKILLS.items()
    ])


def downgrade() -> None:
    op.drop_table('job_roles')
    op.drop_table('app_settings')
    op.drop_table('activity_logs')
    op.drop_table('resumes')
    for name, _ in reversed(ANALYSIS_COLUMNS):
        op.drop_column('resume_analyses', name)
    op.drop_column('resume_analyses', 'status')
    # Guest analyses cannot exist in the old schema.
    op.execute("DELETE FROM resume_analyses WHERE user_id IS NULL")
    op.alter_column('resume_analyses', 'user_id', existing_type=sa.String(), nullable=False)
    op.drop_column('users', 'groq_api_key_encrypted')
    op.drop_column('users', 'can_use_shared_key')
    op.drop_column('users', 'is_active')
