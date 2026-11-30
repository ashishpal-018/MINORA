from collections.abc import Sequence

import pandas as pd


def validate_training_data(
    frame: pd.DataFrame, target: str, features: Sequence[str]
) -> None:
    if target not in frame.columns:
        raise ValueError(f"Target column '{target}' does not exist in this dataset.")
    if not features:
        raise ValueError("Select at least one feature column.")
    if len(set(features)) != len(features):
        raise ValueError("Feature columns must be unique.")
    if target in features:
        raise ValueError("The target column cannot also be used as a feature.")
    missing = [column for column in features if column not in frame.columns]
    if missing:
        raise ValueError(f"Unknown feature column(s): {', '.join(missing)}.")
    if len(frame) < 4:
        raise ValueError("At least four rows are needed for a train/test evaluation split.")
    if frame[target].isna().any():
        raise ValueError("Target values cannot be missing; clean the target column first.")
    if frame[target].nunique() < 2:
        raise ValueError("The target must contain at least two distinct values.")
    if frame[list(features)].isna().all(axis=1).all():
        raise ValueError("Every row is missing all selected feature values.")
