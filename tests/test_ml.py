from pathlib import Path
from uuid import uuid4

import pandas as pd
import pytest

from backend.minora.ml.csv_loader import DatasetReadError, read_csv
from backend.minora.ml.evaluation import evaluate_predictions
from backend.minora.ml.profile import profile_frame
from backend.minora.ml.training import train_model
from backend.minora.ml.validation import validate_training_data


def test_profile_reports_observed_missing_and_duplicate_values():
    frame = pd.DataFrame({"value": [1.0, None, 1.0], "kind": ["a", "b", "a"]})
    profile = profile_frame(frame)

    assert profile["row_count"] == 3
    assert profile["duplicate_rows"] == 1
    value = next(column for column in profile["columns"] if column["name"] == "value")
    assert value["missing"] == 1
    assert value["mean"] == 1.0
    assert value["minimum"] == 1.0


def test_training_preprocesses_missing_and_categorical_features():
    frame = pd.DataFrame({
        "signal": [1.0, 2.0, None, 4.0, 5.0, 6.0, 7.0, 8.0, 9.0, 10.0],
        "group": ["north", "south"] * 5,
        "label": ["yes", "no"] * 5,
    })

    result = train_model(frame, "label", ["signal", "group"], algorithm="dummy", random_state=7)

    assert result.task_type == "classification"
    assert set(result.metrics) == {"accuracy", "f1_weighted"}
    assert len(result.pipeline.predict(frame[["signal", "group"]])) == len(frame)


def test_validation_rejects_target_as_feature():
    frame = pd.DataFrame({"feature": [1, 2, 3, 4], "target": [0, 1, 0, 1]})
    with pytest.raises(ValueError, match="cannot also be used"):
        validate_training_data(frame, "target", ["target"])


def test_regression_r2_is_not_reported_for_constant_test_target():
    metrics = evaluate_predictions("regression", [4.0, 4.0], [3.5, 4.5])

    assert metrics["mae"] == 0.5
    assert metrics["r2"] is None


def test_csv_loader_rejects_empty_file():
    source = Path(__file__).resolve().parents[1] / "data" / f".pytest-empty-{uuid4().hex}.csv"
    try:
        source.write_text("", encoding="utf-8")
        with pytest.raises(DatasetReadError):
            read_csv(source)
    finally:
        source.unlink(missing_ok=True)
