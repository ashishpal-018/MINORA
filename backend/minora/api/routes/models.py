import json

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.minora.database import get_db
from backend.minora.repositories.datasets import DatasetRepository
from backend.minora.repositories.models import ModelRepository
from backend.minora.api.schemas import ModelOut, PredictionItem, PredictionRequest, TrainRequest
from backend.minora.services.models import create_predictions, train_and_register

router = APIRouter(tags=["models"])


def _model_out(run) -> ModelOut:
    return ModelOut(
        id=run.id, dataset_id=run.dataset_id, target_column=run.target_column,
        feature_columns=json.loads(run.feature_columns_json), algorithm=run.algorithm,
        task_type=run.task_type, metrics=json.loads(run.metrics_json), created_at=run.created_at,
    )


@router.get("/models", response_model=list[ModelOut])
def list_models(session: Session = Depends(get_db)):
    return [_model_out(run) for run in ModelRepository(session).list()]


@router.get("/models/{model_id}", response_model=ModelOut)
def get_model(model_id: str, session: Session = Depends(get_db)):
    run = ModelRepository(session).get(model_id)
    if run is None:
        raise HTTPException(status_code=404, detail="Model not found.")
    return _model_out(run)


@router.post("/train", response_model=ModelOut, status_code=201)
def train(request: TrainRequest, session: Session = Depends(get_db)):
    dataset = DatasetRepository(session).get(request.dataset_id)
    if dataset is None:
        raise HTTPException(status_code=404, detail="Dataset not found.")
    try:
        return _model_out(train_and_register(session, dataset, request))
    except (ValueError, FileNotFoundError) as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/models/{model_id}/predict", response_model=list[PredictionItem], status_code=201)
def predict(model_id: str, request: PredictionRequest, session: Session = Depends(get_db)):
    run = ModelRepository(session).get(model_id)
    if run is None:
        raise HTTPException(status_code=404, detail="Model not found.")
    try:
        predictions = create_predictions(session, run, request.records)
    except (ValueError, FileNotFoundError) as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return [
        PredictionItem(
            id=item.id,
            model_id=item.training_run_id,
            input=json.loads(item.input_json),
            prediction=json.loads(item.output_json)["prediction"],
            created_at=item.created_at,
        )
        for item in predictions
    ]


@router.get("/predictions", response_model=list[PredictionItem])
def list_predictions(limit: int = 100, session: Session = Depends(get_db)):
    if not 1 <= limit <= 500:
        raise HTTPException(status_code=422, detail="Limit must be between 1 and 500.")
    return [
        PredictionItem(
            id=item.id, model_id=item.training_run_id, input=json.loads(item.input_json),
            prediction=json.loads(item.output_json)["prediction"], created_at=item.created_at,
        )
        for item in ModelRepository(session).list_predictions(limit)
    ]
