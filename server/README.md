# Phonix Backend (Phase 3)

FastAPI backend serving the word catalog and a deterministic mock `/score` endpoint.

## Windows PowerShell Commands

Activate the virtual environment from `server/`:

```powershell
cd server
.\venv\Scripts\Activate.ps1
```

Run the API server:

```powershell
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Run tests:

```powershell
pytest
```

Rebuild `app/data/words.json` from CMUdict and sync data files to `mobile/src/data/`:

```powershell
python scripts/build_words.py
python scripts/sync_to_mobile.py
```

Open interactive Swagger docs at `http://localhost:8000/docs`.
