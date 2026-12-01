FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
COPY ../rag-doc-qa /rag-doc-qa
CMD ["python", "run_eval.py", "--out", "report.json"]
