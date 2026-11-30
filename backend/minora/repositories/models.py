from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.minora.db.models import PredictionRecord, TrainingRun


class ModelRepository:
    def __init__(self, session: Session):
        self.session = session

    def list(self) -> list[TrainingRun]:
        return list(self.session.scalars(select(TrainingRun).order_by(TrainingRun.created_at.desc())))

    def get(self, model_id: str) -> TrainingRun | None:
        return self.session.get(TrainingRun, model_id)

    def add_run(self, run: TrainingRun) -> TrainingRun:
        self.session.add(run)
        self.session.commit()
        self.session.refresh(run)
        return run

    def add_predictions(self, records: list[PredictionRecord]) -> None:
        self.session.add_all(records)
        self.session.commit()

    def list_predictions(self, limit: int = 100) -> list[PredictionRecord]:
        stmt = select(PredictionRecord).order_by(PredictionRecord.created_at.desc()).limit(limit)
        return list(self.session.scalars(stmt))
