"""Compatibility exports for ORM entities formerly defined in this module."""

from backend.minora.db.models import Dataset, PredictionRecord, TrainingRun, utc_now

__all__ = ["Dataset", "PredictionRecord", "TrainingRun", "utc_now"]
