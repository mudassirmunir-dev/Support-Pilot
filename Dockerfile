FROM python:3.14-slim AS api
WORKDIR /srv
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 HF_HOME=/srv/cache
COPY ai/requirements.txt ai/
COPY backend/requirements.txt backend/
RUN pip install --no-cache-dir --index-url https://download.pytorch.org/whl/cpu torch && \
    pip install --no-cache-dir -r backend/requirements.txt && \
    useradd --create-home api && mkdir cache && chown api cache
COPY ai/ ai/
COPY backend/app/ backend/app/
USER api
RUN python -c "from ai.embeddings import embed; embed(['health check'])"
ENV HF_HUB_OFFLINE=1
EXPOSE 8000
CMD ["uvicorn","backend.app.main:app","--host","0.0.0.0","--port","8000"]


FROM node:22-slim AS site
WORKDIR /site
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
ARG SUPABASE_URL
ARG SUPABASE_PUBLISHABLE_KEY
RUN test -n "$SUPABASE_URL" && test -n "$SUPABASE_PUBLISHABLE_KEY" && \
    VITE_API_URL=/api VITE_SUPABASE_URL="$SUPABASE_URL" \
    VITE_SUPABASE_PUBLISHABLE_KEY="$SUPABASE_PUBLISHABLE_KEY" npm run build

FROM python:3.12-slim AS railway
WORKDIR /srv
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 EMBEDDING_RUNTIME=onnx \
    EMBEDDING_DIRECTORY=/srv/model OMP_NUM_THREADS=1 TOKENIZERS_PARALLELISM=false
COPY backend/requirements-railway.txt backend/
RUN pip install --no-cache-dir -r backend/requirements-railway.txt && \
    useradd --create-home api && mkdir /srv/model && chown api /srv/model
ARG MODEL_REVISION=1110a243fdf4706b3f48f1d95db1a4f5529b4d41
RUN python -c "import urllib.request as u; base='https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2/resolve/${MODEL_REVISION}/'; u.urlretrieve(base+'tokenizer.json','/srv/model/tokenizer.json'); u.urlretrieve(base+'onnx/model.onnx','/srv/model/model.onnx')"
COPY ai/ ai/
COPY backend/app/ backend/app/
COPY --from=site /site/dist/ /srv/public/
USER api
EXPOSE 8000
CMD ["python", "-m", "backend.app.railway"]
