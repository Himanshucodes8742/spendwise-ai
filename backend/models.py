"""SQLAlchemy ORM models for SpendWise AI PostgreSQL persistence."""

from __future__ import annotations

import uuid
from datetime import datetime

from sqlalchemy import (
    BigInteger,
    DateTime,
    Float,
    ForeignKey,
    Index,
    SmallInteger,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base


class Campaign(Base):
    """Persisted influencer campaign brief."""

    __tablename__ = "campaigns"
    __table_args__ = (
        Index("ix_campaigns_created_at", "created_at"),
        Index("ix_campaigns_objective", "objective"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    campaign_name: Mapped[str] = mapped_column(String(200), nullable=False)
    category: Mapped[str] = mapped_column(String(120), nullable=False, default="General")
    objective: Mapped[str] = mapped_column(String(100), nullable=False)
    product_description: Mapped[str] = mapped_column(Text, nullable=False)
    target_audience: Mapped[str] = mapped_column(Text, nullable=False)
    budget_inr: Mapped[float] = mapped_column(Float, nullable=False)
    duration: Mapped[str] = mapped_column(String(60), nullable=False, default="30 Days")
    creator_type: Mapped[str] = mapped_column(String(60), nullable=False, default="Micro")
    risk_preference: Mapped[str] = mapped_column(
        String(60), nullable=False, default="Balanced"
    )
    instructions: Mapped[str] = mapped_column(Text, nullable=False, default="")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    ml_predictions: Mapped[list["MLPrediction"]] = relationship(
        "MLPrediction",
        back_populates="campaign",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="MLPrediction.created_at.desc()",
    )
    ai_analyses: Mapped[list["AIAnalysis"]] = relationship(
        "AIAnalysis",
        back_populates="campaign",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="AIAnalysis.created_at.desc()",
    )


class MLPrediction(Base):
    """Persisted ML engagement prediction linked to a campaign."""

    __tablename__ = "ml_predictions"
    __table_args__ = (
        Index("ix_ml_predictions_campaign_created", "campaign_id", "created_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    campaign_id: Mapped[uuid.UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("campaigns.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    predicted_likes: Mapped[float] = mapped_column(Float, nullable=False)
    predicted_comments: Mapped[float] = mapped_column(Float, nullable=False)
    follower_count: Mapped[int] = mapped_column(BigInteger, nullable=False)
    sponsored: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    model_version: Mapped[str] = mapped_column(String(120), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    campaign: Mapped[Campaign] = relationship("Campaign", back_populates="ml_predictions")
    ai_analyses: Mapped[list["AIAnalysis"]] = relationship(
        "AIAnalysis", back_populates="ml_prediction"
    )


class AIAnalysis(Base):
    """Persisted Gemini AI campaign intelligence and Decision Council record."""

    __tablename__ = "ai_analyses"
    __table_args__ = (
        Index("ix_ai_analyses_campaign_created", "campaign_id", "created_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    campaign_id: Mapped[uuid.UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("campaigns.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    ml_prediction_id: Mapped[uuid.UUID | None] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("ml_predictions.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    gemini_model: Mapped[str] = mapped_column(String(100), nullable=False)
    analysis_json: Mapped[dict] = mapped_column(JSONB, nullable=False)
    decision_council_json: Mapped[list] = mapped_column(JSONB, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    campaign: Mapped[Campaign] = relationship("Campaign", back_populates="ai_analyses")
    ml_prediction: Mapped[MLPrediction | None] = relationship(
        "MLPrediction", back_populates="ai_analyses"
    )
