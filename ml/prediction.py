from typing import Any

import pandas as pd


def predict_records(pipeline: Any, feature_columns: list[str], records: list[dict[str, Any]]) -> list[Any]:
    frame = pd.DataFrame(records)
    missing = [column for column in feature_columns if column not in frame.columns]
    if missing:
        raise ValueError(f"Missing required feature(s): {', '.join(missing)}.")
    predictions = pipeline.predict(frame[feature_columns])
    result = []
    for prediction in predictions:
        if hasattr(prediction, "item"):
            prediction = prediction.item()
        result.append(prediction)
    return result
