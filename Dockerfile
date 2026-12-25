FROM python:3.14-slim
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
