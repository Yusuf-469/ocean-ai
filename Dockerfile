# One container: FastAPI serves the API and the built React app.
# Hugging Face Spaces expects port 7860; set GROQ_API_KEY (and FORGE_ACCESS_CODE) as Space secrets.

FROM node:20-slim AS web
WORKDIR /web
COPY web/package.json web/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY web/ ./
RUN npm run build

FROM python:3.11-slim
ENV PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1 HF_HOME=/app/.cache/hf
WORKDIR /app

# CPU-only torch first, so sentence-transformers doesn't pull the multi-GB CUDA build
RUN pip install torch --index-url https://download.pytorch.org/whl/cpu
COPY requirements.txt .
RUN pip install -r requirements.txt

# bake the embedding model into the image: no download on a cold start, works offline
RUN python -c "from sentence_transformers import SentenceTransformer; SentenceTransformer('sentence-transformers/all-MiniLM-L6-v2')"

COPY forgeai/ forgeai/
COPY api/ api/
COPY demos/ demos/
COPY runs/ runs/
COPY --from=web /web/dist web/dist

RUN useradd -m forge && chown -R forge /app
USER forge
EXPOSE 7860
CMD ["uvicorn", "api.app:app", "--host", "0.0.0.0", "--port", "7860"]
