from pathlib import Path
from typing import Any

import joblib


def save_pipeline(pipeline: Any, model_dir: Path, model_id: str) -> Path:
    model_dir.mkdir(parents=True, exist_ok=True)
    destination = model_dir / f"{model_id}.joblib"
    joblib.dump(pipeline, destination)
    return destination


def load_pipeline(model_path: str | Path) -> Any:
    path = Path(model_path)
    if not path.is_file():
        raise FileNotFoundError("The saved model artifact is missing.")
    return joblib.load(path)
