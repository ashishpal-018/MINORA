from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from backend.minora.database import get_db
from backend.minora.entities import Dataset, PredictionRecord, TrainingRun
from backend.minora.schemas import AnalyticsOut

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/summary", response_model=AnalyticsOut)
def summary(session: Session = Depends(get_db)):
    datasets = session.scalar(select(func.count()).select_from(Dataset)) or 0
    models = session.scalar(select(func.count()).select_from(TrainingRun)) or 0
    predictions = session.scalar(select(func.count()).select_from(PredictionRecord)) or 0
    latest = session.scalar(select(TrainingRun).order_by(TrainingRun.created_at.desc()).limit(1))
    latest_out = None
    if latest:
        import json
        from backend.minora.schemas import ModelOut

        latest_out = ModelOut(
            id=latest.id, dataset_id=latest.dataset_id, target_column=latest.target_column,
            feature_columns=json.loads(latest.feature_columns_json), algorithm=latest.algorithm,
            task_type=latest.task_type, metrics=json.loads(latest.metrics_json), created_at=latest.created_at,
        )
    return AnalyticsOut(datasets=datasets, models=models, predictions=predictions, latest_training=latest_out)
