import json
import uuid
from pathlib import Path

import pandas as pd
from sqlalchemy.orm import Session

from backend.minora.config import get_settings
from backend.minora.entities import Dataset
from backend.minora.ml.csv_loader import read_csv
from backend.minora.ml.profile import profile_frame
from backend.minora.repositories.datasets import DatasetRepository


def persist_dataset(session: Session, original_name: str, content: bytes) -> Dataset:
    if not content:
        raise ValueError("The uploaded file is empty.")
    settings = get_settings()
    settings.datasets_dir.mkdir(parents=True, exist_ok=True)
    safe_name = Path(original_name).name
    if Path(safe_name).suffix.lower() != ".csv":
        raise ValueError("Only .csv files are supported.")
    destination = settings.datasets_dir / f"{uuid.uuid4()}.csv"
    destination.write_bytes(content)
    try:
        frame = read_csv(destination)
        columns = [str(column) for column in frame.columns]
        dataset = Dataset(
            name=Path(safe_name).stem or safe_name,
            filename=safe_name,
            file_path=str(destination.resolve()),
            row_count=len(frame),
            column_count=len(columns),
            columns_json=json.dumps(columns),
        )
        return DatasetRepository(session).add(dataset)
    except Exception:
        destination.unlink(missing_ok=True)
        raise


def load_dataset_frame(dataset: Dataset) -> pd.DataFrame:
    return read_csv(dataset.file_path)


def get_profile(dataset: Dataset) -> dict:
    return profile_frame(load_dataset_frame(dataset))
