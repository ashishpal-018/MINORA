# MINORA

MINORA is a local-first machine-learning workspace for tabular CSV data. It includes a FastAPI API, SQLite persistence, reusable scikit-learn training pipelines, and a React/Vite web interface.

## What it does

- Upload CSV datasets and inspect a row preview, column types, missing values, numeric summaries, unique counts, and exact duplicate-row count.
- Configure a target and one or more feature columns, then train a dummy baseline or random forest. XGBoost is available as an optional extra.
- Automatically infer classification for non-numeric/boolean targets and regression for numeric targets. Numeric and categorical inputs are imputed/encoded in a saved pipeline.
- Evaluate on a held-out split and show observed classification (`accuracy`, weighted `f1`) or regression (`mae`, `r2`) metrics. No domain-specific labels, thresholds, or performance claims are supplied by MINORA.
- Save model artifacts and training metadata; submit predictions and retain prediction history.
- View aggregate workspace analytics and manage datasets, models, and predictions through the React UI.

## Quick start (Windows PowerShell)

Use Python 3.10–3.13 and Node.js 20+ (Python 3.12 is recommended).

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn backend.minora.main:app --reload
```

In another terminal:

```powershell
Set-Location frontend
npm install
npm run dev
```

Open `http://localhost:5173`; the API is at `http://localhost:8000` and interactive API documentation at `http://localhost:8000/docs`. The API creates the SQLite tables on startup. To initialize via Alembic instead, run `alembic upgrade head` from the workspace root.

## Configuration

Copy `.env.example` to `.env`. Settings use the `MINORA_` prefix:

| Variable | Default | Description |
| --- | --- | --- |
| `MINORA_DATABASE_URL` | `sqlite:///./data/minora.db` (local workspace path) | SQLAlchemy database URL |
| `MINORA_DATA_DIR` | `./data` | Uploaded CSV storage root |
| `MINORA_MODEL_DIR` | `./models` | Serialized fitted pipelines |
| `MINORA_CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated allowed browser origins |
| `MINORA_MAX_UPLOAD_MB` | `50` | Maximum CSV upload size |

Uploaded datasets and saved pipelines are local files. Back them up alongside the database if you need to preserve the workspace.

## API outline

- `GET /api/health`
- `GET /api/analytics/summary`
- `GET /api/datasets`, `POST /api/datasets/upload`
- `GET /api/datasets/{id}/preview`, `GET /api/datasets/{id}/profile`
- `POST /api/train` with `dataset_id`, `target_column`, `feature_columns`, `algorithm`, optional `test_size` and `random_state`
- `GET /api/models`, `GET /api/models/{id}`
- `POST /api/models/{id}/predict` with `{"records":[{"feature": value}]}`
- `GET /api/predictions`

For detailed request/response schemas, run the API and open `/docs`.

## Tests and build

```powershell
python -m pytest
Set-Location frontend
npm run build
```

Optional XGBoost support: `pip install -e ".[xgboost]"`.

## Docker

From the workspace root, run `docker compose up --build`. The frontend is served on `http://localhost:4173` and the API on `http://localhost:8000`. Named Docker volumes retain SQLite data, uploads, and model artifacts.

## Project map

- `backend/minora/ml/` — CSV loading, profiling, validation, preprocessing, training, evaluation, prediction, artifact registry
- `backend/minora/api/` — FastAPI route modules
- `backend/minora/api/schemas.py` — request and response contracts
- `backend/minora/services/` and `repositories/` — application and persistence operations
- `backend/minora/db/models.py` — SQLAlchemy entities and relationships
- `backend/minora/migrations/` — Alembic environment and initial schema migration
- `ml/` — independent machine-learning pipeline package
- `frontend/src/pages/`, `components/`, and `api/` — screens, shared UI, and HTTP client
- `data/datasets/`, `data/processed/`, `models/`, `notebooks/` — uploaded source data, reserved derived data, model artifacts, and notebook workspace
- `docs/` — architecture and operational notes
