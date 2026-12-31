"""Initial PostgreSQL schema for campaigns, ml_predictions, and ai_analyses.

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-12-31 20:05:00
"""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0001_initial_schema"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "campaigns",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("campaign_name", sa.String(length=200), nullable=False),
        sa.Column("category", sa.String(length=120), nullable=False),
        sa.Column("objective", sa.String(length=100), nullable=False),
        sa.Column("product_description", sa.Text(), nullable=False),
        sa.Column("target_audience", sa.Text(), nullable=False),
        sa.Column("budget_inr", sa.Float(), nullable=False),
        sa.Column("duration", sa.String(length=60), nullable=False),
        sa.Column("creator_type", sa.String(length=60), nullable=False),
        sa.Column("risk_preference", sa.String(length=60), nullable=False),
        sa.Column("instructions", sa.Text(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_campaigns_created_at", "campaigns", ["created_at"], unique=False)
    op.create_index("ix_campaigns_objective", "campaigns", ["objective"], unique=False)

    op.create_table(
        "ml_predictions",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("campaign_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("predicted_likes", sa.Float(), nullable=False),
        sa.Column("predicted_comments", sa.Float(), nullable=False),
        sa.Column("follower_count", sa.BigInteger(), nullable=False),
        sa.Column("sponsored", sa.SmallInteger(), nullable=False),
        sa.Column("model_version", sa.String(length=120), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["campaign_id"], ["campaigns.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_ml_predictions_campaign_id", "ml_predictions", ["campaign_id"], unique=False
    )
    op.create_index(
        "ix_ml_predictions_campaign_created",
        "ml_predictions",
        ["campaign_id", "created_at"],
        unique=False,
    )

    op.create_table(
        "ai_analyses",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("campaign_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("ml_prediction_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("gemini_model", sa.String(length=100), nullable=False),
        sa.Column(
            "analysis_json", postgresql.JSONB(astext_type=sa.Text()), nullable=False
        ),
        sa.Column(
            "decision_council_json",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["campaign_id"], ["campaigns.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(
            ["ml_prediction_id"], ["ml_predictions.id"], ondelete="SET NULL"
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_ai_analyses_campaign_id", "ai_analyses", ["campaign_id"], unique=False
    )
    op.create_index(
        "ix_ai_analyses_ml_prediction_id",
        "ai_analyses",
        ["ml_prediction_id"],
        unique=False,
    )
    op.create_index(
        "ix_ai_analyses_campaign_created",
        "ai_analyses",
        ["campaign_id", "created_at"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_ai_analyses_campaign_created", table_name="ai_analyses")
    op.drop_index("ix_ai_analyses_ml_prediction_id", table_name="ai_analyses")
    op.drop_index("ix_ai_analyses_campaign_id", table_name="ai_analyses")
    op.drop_table("ai_analyses")

    op.drop_index("ix_ml_predictions_campaign_created", table_name="ml_predictions")
    op.drop_index("ix_ml_predictions_campaign_id", table_name="ml_predictions")
    op.drop_table("ml_predictions")

    op.drop_index("ix_campaigns_objective", table_name="campaigns")
    op.drop_index("ix_campaigns_created_at", table_name="campaigns")
    op.drop_table("campaigns")
