"""FastAPI service for the NL→SQL copilot."""
from __future__ import annotations

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from db import DB_PATH, execute_safe, seed
from translator import SCHEMA, translate

if not DB_PATH.exists():
    seed()

app = FastAPI(title="Data Copilot — NL to SQL", version="1.0.0")


class AskRequest(BaseModel):
    question: str = Field(..., min_length=3)


@app.get("/health")
def health():
    return {"status": "ok", "tables": list(SCHEMA)}


@app.get("/schema")
def schema():
    return {"schema": SCHEMA}


@app.post("/ask")
def ask(req: AskRequest):
    t = translate(req.question)
    try:
        result = execute_safe(t["sql"])
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
    return {"question": req.question, "sql": t["sql"],
            "explanation": t["explanation"], "mode": t["mode"], **result}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8002)
