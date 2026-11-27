import json
import uuid

from sqlalchemy.orm import Session

from backend.minora.config import get_settings
from backend.minora.entities import Dataset, PredictionRecord, TrainingRun
from backend.minora.ml.model_registry import load_pipeline, save_pipeline
from backend.minora.ml.prediction import predict_records
from backend.minora.ml.training import train_model
from backend.minora.repositories.models import ModelRepository
from backend.minora.services.datasets import load_dataset_frame


def train_and_register(session: Session, dataset: Dataset, request) -> TrainingRun:
    frame = load_dataset_frame(dataset)
    result = train_model(
        frame=frame,
        target_column=request.target_column,
        feature_columns=request.feature_columns,
        algorithm=request.algorithm,
        test_size=request.test_size,
        random_state=request.random_state,
    )
    model_id = str(uuid.uuid4())
    model_path = save_pipeline(result.pipeline, get_settings().model_dir, model_id)
    run = TrainingRun(
        id=model_id,
        dataset_id=dataset.id,
        target_column=request.target_column,
        feature_columns_json=json.dumps(result.feature_columns),
        algorithm=request.algorithm,
        task_type=result.task_type,
        metrics_json=json.dumps(result.metrics),
        model_path=str(model_path.resolve()),
    )
    try:
        return ModelRepository(session).add_run(run)
    except Exception:
        model_path.unlink(missing_ok=True)
        raise


def create_predictions(session: Session, run: TrainingRun, records: list[dict]) -> list[PredictionRecord]:
    pipeline = load_pipeline(run.model_path)
    features = json.loads(run.feature_columns_json)
    outputs = predict_records(pipeline, features, records)
    predictions = [
        PredictionRecord(
            training_run_id=run.id,
            input_json=json.dumps(record, default=str),
            output_json=json.dumps({"prediction": output}, default=str),
        )
        for record, output in zip(records, outputs)
    ]
    ModelRepository(session).add_predictions(predictions)
    return predictions
