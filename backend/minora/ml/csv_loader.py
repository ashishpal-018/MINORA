from pathlib import Path

import pandas as pd


class DatasetReadError(ValueError):
    pass


def read_csv(path: str | Path) -> pd.DataFrame:
    try:
        frame = pd.read_csv(path)
    except (UnicodeDecodeError, pd.errors.ParserError, OSError, ValueError) as exc:
        raise DatasetReadError(f"Could not read CSV: {exc}") from exc
    if frame.empty or len(frame.columns) == 0:
        raise DatasetReadError("CSV must contain at least one data row and one column.")
    if frame.columns.duplicated().any():
        raise DatasetReadError("CSV column names must be unique.")
    frame.columns = [str(column).strip() for column in frame.columns]
    if any(not column for column in frame.columns):
        raise DatasetReadError("CSV column names cannot be empty.")
    if len(set(frame.columns)) != len(frame.columns):
        raise DatasetReadError("CSV column names must be unique after trimming whitespace.")
    return frame
