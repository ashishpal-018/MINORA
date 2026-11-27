import math
from typing import Any

import pandas as pd


def _json_value(value: Any) -> Any:
    if pd.isna(value):
        return None
    if hasattr(value, "item"):
        value = value.item()
    if isinstance(value, float) and not math.isfinite(value):
        return None
    return value


def profile_frame(frame: pd.DataFrame) -> dict[str, Any]:
    columns: list[dict[str, Any]] = []
    for name in frame.columns:
        series = frame[name]
        numeric = pd.to_numeric(series, errors="coerce")
        numeric_values = numeric.dropna()
        numeric_column = bool(len(numeric_values)) and (
            pd.api.types.is_numeric_dtype(series) or len(numeric_values) == series.notna().sum()
        )
        columns.append({
            "name": str(name),
            "dtype": str(series.dtype),
            "non_null": int(series.notna().sum()),
            "missing": int(series.isna().sum()),
            "unique": int(series.nunique(dropna=True)),
            "sample_values": [_json_value(value) for value in series.dropna().head(5).tolist()],
            "mean": float(numeric_values.mean()) if numeric_column else None,
            "std": float(numeric_values.std()) if numeric_column and len(numeric_values) > 1 else None,
            "minimum": _json_value(numeric_values.min()) if numeric_column else None,
            "maximum": _json_value(numeric_values.max()) if numeric_column else None,
        })
    return {
        "row_count": int(len(frame)),
        "column_count": int(len(frame.columns)),
        "duplicate_rows": int(frame.duplicated().sum()),
        "columns": columns,
    }
