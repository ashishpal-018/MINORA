import json

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from sqlalchemy.orm import Session

from backend.minora.database import get_db
from backend.minora.repositories.datasets import DatasetRepository
from backend.minora.api.schemas import DatasetOut, DatasetProfile, PreviewOut
from backend.minora.services.datasets import get_profile, load_dataset_frame, persist_dataset

router = APIRouter(prefix="/datasets", tags=["datasets"])


def _out(dataset) -> DatasetOut:
    return DatasetOut(
        id=dataset.id, name=dataset.name, filename=dataset.filename,
        row_count=dataset.row_count, column_count=dataset.column_count,
        columns=json.loads(dataset.columns_json), created_at=dataset.created_at,
    )


def _find(session: Session, dataset_id: str):
    dataset = DatasetRepository(session).get(dataset_id)
    if dataset is None:
        raise HTTPException(status_code=404, detail="Dataset not found.")
    return dataset


@router.get("", response_model=list[DatasetOut])
def list_datasets(session: Session = Depends(get_db)):
    return [_out(item) for item in DatasetRepository(session).list()]


@router.post("/upload", response_model=DatasetOut, status_code=201)
async def upload_dataset(file: UploadFile = File(...), session: Session = Depends(get_db)):
    from backend.minora.config import get_settings

    settings = get_settings()
    if file.filename is None or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=415, detail="Upload a .csv file.")
    content = await file.read(settings.max_upload_mb * 1024 * 1024 + 1)
    if len(content) > settings.max_upload_mb * 1024 * 1024:
        raise HTTPException(status_code=413, detail=f"File exceeds the {settings.max_upload_mb} MB upload limit.")
    try:
        return _out(persist_dataset(session, file.filename, content))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/{dataset_id}/preview", response_model=PreviewOut)
def preview_dataset(
    dataset_id: str,
    limit: int = Query(default=20, ge=1, le=200),
    session: Session = Depends(get_db),
):
    dataset = _find(session, dataset_id)
    frame = load_dataset_frame(dataset).head(limit)
    frame = frame.astype(object).where(frame.notna(), None)
    return PreviewOut(
        dataset_id=dataset.id,
        columns=list(frame.columns),
        rows=frame.to_dict(orient="records"),
        total_rows=dataset.row_count,
    )


@router.get("/{dataset_id}/profile", response_model=DatasetProfile)
def profile_dataset(dataset_id: str, session: Session = Depends(get_db)):
    dataset = _find(session, dataset_id)
    return {"dataset_id": dataset.id, **get_profile(dataset)}
