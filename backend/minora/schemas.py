from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field


class DatasetOut(BaseModel):
    id: str
    name: str
    filename: str
    row_count: int
    column_count: int
    columns: list[str]
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ColumnProfile(BaseModel):
    name: str
    dtype: str
    non_null: int
    missing: int
    unique: int
    sample_values: list[Any]
    mean: float | None = None
    std: float | None = None
    minimum: Any | None = None
    maximum: Any | None = None


class DatasetProfile(BaseModel):
    dataset_id: str
    row_count: int
    column_count: int
    duplicate_rows: int
    columns: list[ColumnProfile]


class PreviewOut(BaseModel):
    dataset_id: str
    columns: list[str]
    rows: list[dict[str, Any]]
    total_rows: int


class TrainRequest(BaseModel):
    dataset_id: str
    target_column: str
    feature_columns: list[str] = Field(min_length=1)
    algorithm: Literal["dummy", "random_forest", "xgboost"] = "random_forest"
    test_size: float = Field(default=0.2, gt=0.0, lt=0.5)
    random_state: int = 42


class ModelOut(BaseModel):
    id: str
    dataset_id: str
    target_column: str
    feature_columns: list[str]
    algorithm: str
    task_type: str
    metrics: dict[str, Any]
    created_at: datetime


class PredictionRequest(BaseModel):
    records: list[dict[str, Any]] = Field(min_length=1, max_length=1000)


class PredictionItem(BaseModel):
    id: str
    model_id: str
    input: dict[str, Any]
    prediction: Any
    created_at: datetime


class AnalyticsOut(BaseModel):
    datasets: int
    models: int
    predictions: int
    latest_training: ModelOut | None = None
