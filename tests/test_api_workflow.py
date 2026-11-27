import csv
import io
import shutil
from pathlib import Path
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from backend.minora.config import Settings
from backend.minora.database import Base, get_db
from backend.minora.main import app


def test_upload_profile_train_and_predict(monkeypatch):
    workspace = Path(__file__).resolve().parents[1] / "data" / f".pytest-workspace-{uuid4().hex}"
    settings = Settings(
        database_url="sqlite://",
        data_dir=workspace / "data",
        model_dir=workspace / "models",
    )
    monkeypatch.setattr("backend.minora.services.datasets.get_settings", lambda: settings)
    monkeypatch.setattr("backend.minora.services.models.get_settings", lambda: settings)

    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    session_factory = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)

    def override_db():
        session = session_factory()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = override_db
    client = TestClient(app)
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["age", "region", "member"])
    for index in range(24):
        writer.writerow([20 + index, "east" if index % 2 else "west", "yes" if index % 2 else "no"])

    try:
        upload = client.post(
            "/api/datasets/upload",
            files={"file": ("members.csv", output.getvalue().encode("utf-8"), "text/csv")},
        )
        assert upload.status_code == 201, upload.text
        dataset = upload.json()
        assert dataset["row_count"] == 24
        assert dataset["columns"] == ["age", "region", "member"]

        preview = client.get(f"/api/datasets/{dataset['id']}/preview")
        profile = client.get(f"/api/datasets/{dataset['id']}/profile")
        assert preview.status_code == 200 and len(preview.json()["rows"]) == 20
        assert profile.json()["columns"][0]["name"] == "age"

        trained = client.post("/api/train", json={
            "dataset_id": dataset["id"],
            "target_column": "member",
            "feature_columns": ["age", "region"],
            "algorithm": "random_forest",
        })
        assert trained.status_code == 201, trained.text
        model = trained.json()
        assert set(model["metrics"]) == {"accuracy", "f1_weighted"}

        prediction = client.post(f"/api/models/{model['id']}/predict", json={
            "records": [{"age": 31, "region": "east"}],
        })
        assert prediction.status_code == 201, prediction.text
        assert len(prediction.json()) == 1
        assert prediction.json()[0]["prediction"] in {"yes", "no"}
        assert len(client.get("/api/predictions").json()) == 1
        assert client.get("/api/analytics/summary").json()["predictions"] == 1
    finally:
        client.close()
        app.dependency_overrides.pop(get_db, None)
        Base.metadata.drop_all(engine)
        engine.dispose()
        shutil.rmtree(workspace, ignore_errors=True)
