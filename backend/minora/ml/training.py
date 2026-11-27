from dataclasses import dataclass
from typing import Any

import pandas as pd
from sklearn.dummy import DummyClassifier, DummyRegressor
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import LabelEncoder

from backend.minora.ml.evaluation import evaluate_predictions
from backend.minora.ml.preprocessing import build_preprocessor
from backend.minora.ml.validation import validate_training_data


@dataclass
class TrainingResult:
    pipeline: Any
    task_type: str
    metrics: dict[str, float | None]
    feature_columns: list[str]


class EncodedTargetPipeline:
    def __init__(self, pipeline: Pipeline, encoder: LabelEncoder):
        self.pipeline = pipeline
        self.encoder = encoder

    def predict(self, features: pd.DataFrame):
        encoded = self.pipeline.predict(features).astype(int)
        return self.encoder.inverse_transform(encoded)


def _estimator(algorithm: str, task_type: str, random_state: int):
    if algorithm == "dummy":
        return DummyClassifier(strategy="most_frequent") if task_type == "classification" else DummyRegressor(strategy="mean")
    if algorithm == "random_forest":
        if task_type == "classification":
            return RandomForestClassifier(n_estimators=150, random_state=random_state, n_jobs=-1)
        return RandomForestRegressor(n_estimators=150, random_state=random_state, n_jobs=-1)
    if algorithm == "xgboost":
        try:
            from xgboost import XGBClassifier, XGBRegressor
        except ImportError as exc:
            raise ValueError("XGBoost is optional. Install the 'xgboost' extra to use it.") from exc
        if task_type == "classification":
            return XGBClassifier(n_estimators=100, random_state=random_state, eval_metric="logloss")
        return XGBRegressor(n_estimators=100, random_state=random_state)
    raise ValueError(f"Unsupported algorithm '{algorithm}'.")


def train_model(
    frame: pd.DataFrame,
    target_column: str,
    feature_columns: list[str],
    algorithm: str = "random_forest",
    test_size: float = 0.2,
    random_state: int = 42,
) -> TrainingResult:
    validate_training_data(frame, target_column, feature_columns)
    y = frame[target_column]
    task_type = "classification" if (
        not pd.api.types.is_numeric_dtype(y) or pd.api.types.is_bool_dtype(y)
    ) else "regression"
    if algorithm == "xgboost" and task_type == "classification" and y.nunique() > 2:
        raise ValueError("This XGBoost setup supports binary classification only; use another algorithm for multiclass targets.")
    stratify = None
    if task_type == "classification":
        counts = y.value_counts()
        test_count = max(1, int(round(len(frame) * test_size)))
        train_count = len(frame) - test_count
        if counts.min() >= 2 and test_count >= len(counts) and train_count >= len(counts):
            stratify = y
    train_x, test_x, train_y, test_y = train_test_split(
        frame[feature_columns], y, test_size=test_size, random_state=random_state, stratify=stratify
    )
    target_encoder = None
    train_target = train_y
    if algorithm == "xgboost" and task_type == "classification":
        target_encoder = LabelEncoder().fit(y)
        train_target = pd.Series(target_encoder.transform(train_y), index=train_y.index)
        if train_target.nunique() < 2:
            raise ValueError("The training split must contain at least two target classes for XGBoost.")
    pipeline = Pipeline([
        ("preprocess", build_preprocessor(frame, feature_columns)),
        ("estimator", _estimator(algorithm, task_type, random_state)),
    ])
    pipeline.fit(train_x, train_target)
    registered_pipeline = EncodedTargetPipeline(pipeline, target_encoder) if target_encoder else pipeline
    metrics = evaluate_predictions(task_type, test_y, registered_pipeline.predict(test_x))
    return TrainingResult(
        pipeline=registered_pipeline,
        task_type=task_type,
        metrics=metrics,
        feature_columns=feature_columns,
    )
