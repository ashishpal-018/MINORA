# Architecture

MINORA is a single-user local workspace with a browser client and a JSON API.

```text
React/Vite browser
        │ HTTP (JSON + multipart CSV)
        ▼
FastAPI routes ── services ── repositories ── SQLAlchemy ── SQLite
                        │                          │
                        ├─ pandas CSV reader       └─ dataset / training / prediction records
                        └─ scikit-learn pipeline ─── joblib model artifacts
```

## Data flow

1. The upload route enforces the configured byte limit and CSV extension. The dataset service stores the file under a generated filename, parses it, and persists its observed shape and column names.
2. Preview and profile operations read the stored CSV. Profiles report values computed from the file rather than domain-specific interpretations.
3. Training validates the chosen feature/target columns, splits the selected rows, fits preprocessing and estimator together, and evaluates on the held-out portion. The fitted pipeline is serialized; its metadata and metrics are committed to SQLite.
4. Prediction loads the registered pipeline, checks for required feature columns, produces outputs, and saves each input/output pair as a history record.

## Persistence

`datasets`, `training_runs`, and `prediction_records` are SQLAlchemy entities. Alembic contains an initial migration; application startup also creates missing tables for a straightforward local quick start. Dataset paths and model artifact paths are stored in the database, so preserve the configured storage directories when moving a database.

## ML behavior

- Numeric targets use regression; non-numeric and boolean targets use classification.
- Numeric features use median imputation and scaling. Other feature columns use most-frequent imputation and one-hot encoding with unknown categories ignored at prediction time.
- Dummy estimators provide a baseline. Random forest is the default. XGBoost is optional and supports binary classification or regression in this implementation.
- Regression `r2` is recorded as undefined (`null`) when its held-out target cannot define the statistic, rather than substituting a score.
- Evaluation scores only describe the random held-out split. They do not establish causal validity, fairness, representativeness, or future performance.

## Boundaries

This MVP has no authentication or multi-tenant isolation and is intended for local/trusted environments. Before exposing it publicly, add authentication, request quotas, upload scanning, artifact provenance/version controls, and a production deployment strategy.
