# Operations

## Local development

Install Python dependencies from `requirements.txt`, copy `.env.example` to `.env`, then run:

```powershell
uvicorn backend.minora.main:app --reload
```

Run the browser application from `frontend` with `npm install` and `npm run dev`. Set `VITE_API_URL` at build time if the API is hosted at a different origin.

## Database migrations

Apply the initial schema with `alembic upgrade head`. The API's startup `create_all` is intentionally convenient for a local MVP; use migrations as the authoritative upgrade path for an existing deployment. Back up the SQLite file before schema changes.

## Storage and lifecycle

- Uploaded CSVs are named with generated IDs under `<MINORA_DATA_DIR>/datasets`.
- Trained scikit-learn pipelines use generated IDs under `<MINORA_MODEL_DIR>`.
- The SQLite database retains metadata and prediction inputs/outputs. The current API does not include deletion or retention endpoints; clean up a workspace only when the database and referenced files can be updated consistently.
- Never use untrusted joblib artifacts: loading pickle-based model files can execute code. Store model artifacts in a trusted, access-controlled directory.

## Validation

Run `python -m pytest` for backend/ML workflow tests and `npm run build` in `frontend` for the client typecheck and production bundle.
