from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.minora.db.models import Dataset


class DatasetRepository:
    def __init__(self, session: Session):
        self.session = session

    def list(self) -> list[Dataset]:
        return list(self.session.scalars(select(Dataset).order_by(Dataset.created_at.desc())))

    def get(self, dataset_id: str) -> Dataset | None:
        return self.session.get(Dataset, dataset_id)

    def add(self, dataset: Dataset) -> Dataset:
        self.session.add(dataset)
        self.session.commit()
        self.session.refresh(dataset)
        return dataset
