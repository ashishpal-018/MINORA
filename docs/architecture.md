# MINORA Architecture

MINORA is a local-first modular monolith. The React client communicates with one FastAPI application; the application owns orchestration and persistence. The independent Python `ml/` package performs tabular data preparation, training, evaluation, and inference in-process. This is not a separate ML service or a distributed system.

## System architecture

```mermaid
flowchart LR
    Browser["React + Vite browser"]
    ApiClient["Frontend API client"]
    Routes["FastAPI routes"]
    Schemas["API schemas"]
    Services["Application services"]
    Repositories["Repositories"]
    DbModels["SQLAlchemy models"]
    Database["SQLite database"]
    Ml["Top-level ml package"]
    Raw["Uploaded CSV files"]
    Processed["Processed datasets (reserved)"]
    Artifacts["Trained model artifacts"]

    Browser --> ApiClient
    ApiClient -->|"HTTP JSON / multipart"| Routes
    Routes --> Schemas
    Routes --> Services
    Services --> Repositories
    Repositories --> DbModels
    DbModels --> Database
    Services -->|"DataFrames, train/predict calls"| Ml
    Services -->|"read / store"| Raw
    Services -->|"save / load"| Artifacts
    Ml -. "future derived data only" .-> Processed
```

## Component responsibilities

- **`frontend/`** — Vite/React browser application. `src/pages/` owns route-level screens, `src/components/` contains shared presentation components, and `src/api/client.ts` is the HTTP boundary. Pages use React hooks locally; a shared hooks module is intentionally deferred until behavior is reused.
- **`backend/minora/main.py`** — FastAPI composition root: middleware, router registration, and application lifespan.
- **`backend/minora/api/routes/`** — HTTP endpoints, dependency injection, response status mapping, and HTTP-level error translation.
- **`backend/minora/api/schemas.py`** — Pydantic request/response contracts. They are separate from SQLAlchemy persistence entities.
- **`backend/minora/services/`** — Application orchestration and coordination of file storage, repositories, and ML operations.
- **`backend/minora/repositories/`** — Database query and persistence operations.
- **`backend/minora/db/models.py`** — ORM entity definitions and relationships. `backend/minora/database.py` owns the SQLAlchemy base, engine, session factory, and request-scoped session dependency.
- **`backend/minora/config.py`** — Environment-backed settings with the `MINORA_` prefix, cached settings access, and storage paths.
- **`ml/`** — Framework-independent tabular ML functions: CSV loading, validation, profiling, preprocessing, training, evaluation, prediction, and model artifact IO. It must not import FastAPI, application services, repositories, SQLAlchemy, or frontend code.
- **`backend/minora/migrations/`** — Alembic environment and versioned schema changes. The migration environment imports ORM models to expose metadata.
- **`data/` and `models/`** — Local input/derived-data and trained-artifact storage. These are storage locations, not Python application packages.
- **`tests/`** — Backend/API workflow and isolated ML behavior tests. Test fixtures use synthetic test data; uploaded workspace data is not treated as test data.

## Dependency direction

```text
frontend pages -> frontend API client -> HTTP -> API routes -> API schemas
                                                   |
                                                   v
                                            application services
                                             /             \
                                            v               v
                                    repositories         top-level ml
                                         |             (no backend imports)
                                         v
                              database session / ORM models
                                         |
                                         v
                                      database
```

Routes may depend on services, repositories, schemas, and database session dependencies. Services may depend on repositories and the top-level ML package. Repositories depend on ORM models and a supplied SQLAlchemy session. The ML package has no dependency on the web or persistence layers. Lower layers must not import routes or application services; shared settings are read at the application boundary rather than imported by ML functions. Compatibility re-export modules preserve prior backend ML/schema/entity import paths without reversing these dependencies.

## Database architecture

The initial relational model is:

```mermaid
erDiagram
    DATASETS ||--o{ TRAINING_RUNS : "source dataset"
    TRAINING_RUNS ||--o{ PREDICTION_RECORDS : "produces"
```

- A dataset owns zero or more training runs.
- A training run references one dataset and owns zero or more prediction records.
- Every prediction record references its training run, so model metadata and prediction history can be traced.
- Alembic revisions describe schema evolution. The existing local startup `create_all` remains for quick-start compatibility; deployments that already use migrations should apply revisions with `alembic upgrade head`.

## API communication flow

The browser API client sends JSON requests and multipart CSV uploads to the FastAPI routes. Routes validate request shapes through Pydantic schemas, resolve the request-scoped database session, and call application services. Services coordinate persistence and ML calls; repositories perform database operations. Routes map known missing-resource and domain-validation errors to HTTP responses. Unhandled failures remain server errors rather than being converted to success-shaped defaults.

The API and frontend are separate deployable containers in Compose. `MINORA_CORS_ORIGINS` controls browser origins, and `VITE_API_URL` selects the API base URL at frontend build time.

## Data flow

1. A user selects and uploads a CSV. The API enforces the configured upload-size and file-extension checks; the dataset service parses and records observed columns and shape.
2. The original uploaded file remains under `data/datasets/` and is referenced by its dataset record. Profiling and preview read that source file. There is no inferred or fabricated mining-specific schema.
3. For training, the request selects its target column and feature columns. The application service passes the selected frame and parameters to `ml/`; the pipeline validates inputs, prepares data, trains, and evaluates on a held-out split.
4. The service persists observed training metadata and metrics, and saves the fitted pipeline under `models/`.
5. Prediction requests pass records to the registered pipeline. The service saves request inputs and actual model outputs as prediction history.

## ML pipeline flow

```text
selected CSV + configurable target/features
    -> CSV read and input validation
    -> train/test split
    -> fitted feature preprocessing + estimator
    -> held-out evaluation
    -> persisted fitted pipeline + observed metrics
    -> future records -> saved pipeline -> predictions
```

Target labels are taken from the user-selected dataset column; they are not hard-coded by MINORA. The application does not prescribe geological thresholds, mining methods, target classes, or quality criteria. Evaluation metrics are computed from real execution inputs and are not supplied as defaults or claims.

## Data and artifact integrity

- `data/datasets/` holds uploaded source CSV datasets (raw input); do not silently rewrite these files during preprocessing.
- `data/processed/` is reserved for explicitly derived datasets. No current feature writes into it.
- `models/` holds trained, serialized model artifacts. The database stores references and metadata.
- `tests/` uses generated/synthetic fixtures and temporary storage. Test records and workspace uploads are not interchangeable.
- Database backups must be coordinated with their referenced uploaded CSV and model artifact directories.

## Directory structure

```text
backend/minora/
  api/
    routes/                 # HTTP endpoints
    schemas.py              # API contracts
  db/
    models.py               # SQLAlchemy entities and relationships
  migrations/               # Alembic environment, template, revisions
  repositories/             # Persistence queries
  services/                 # Application orchestration
  config.py                 # MINORA_* settings
  database.py               # Engine, session, declarative base
  main.py                   # FastAPI composition root
ml/                         # Independent ML pipeline package
data/
  datasets/                 # Uploaded source datasets
  processed/                # Reserved derived-data storage
models/                     # Trained model artifacts
frontend/src/
  api/                      # HTTP client
  components/               # Shared UI
  pages/                    # Route-level screens
  types.ts                  # Frontend API types
tests/                      # API workflow and ML tests
docs/                       # Architecture and operations documentation
.github/workflows/ci.yml    # Backend tests and frontend build
```

## Operational boundaries

The application is intended for a local/trusted environment and does not provide authentication or tenant isolation. Model artifacts use joblib/pickle serialization and must be loaded only from trusted, access-controlled storage. API validation errors are returned through FastAPI; unexpected failures should be surfaced as server errors and investigated through the hosting process logs. Before public deployment, add an authentication/authorization model, upload/resource limits, artifact provenance controls, operational logging/monitoring, and a production database/storage strategy.
