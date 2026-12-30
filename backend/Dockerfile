# ============================================================
# SCDFP BACKEND - Render Docker Deployment
# ============================================================

FROM python:3.13-slim

# ------------------------------------------------------------
# System dependencies
# ------------------------------------------------------------
RUN apt-get update && apt-get install -y \
    build-essential \
    gcc \
    g++ \
    && rm -rf /var/lib/apt/lists/*

# ------------------------------------------------------------
# Python configuration
# ------------------------------------------------------------
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
ENV PYTHONIOENCODING=utf-8
ENV PYTHONUTF8=1

# ------------------------------------------------------------
# Backend working directory
# ------------------------------------------------------------
WORKDIR /app

# ------------------------------------------------------------
# Python dependencies
# ------------------------------------------------------------
COPY requirements.txt .

RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

# ------------------------------------------------------------
# Node.js
# ------------------------------------------------------------
RUN apt-get update && apt-get install -y \
    curl \
    && curl -fsSL https://deb.nodesource.com/setup_22.x | bash - \
    && apt-get install -y nodejs \
    && rm -rf /var/lib/apt/lists/*

# ------------------------------------------------------------
# Node dependencies
# ------------------------------------------------------------
COPY package*.json ./

RUN npm ci --omit=dev

# ------------------------------------------------------------
# Copy backend
# ------------------------------------------------------------
COPY . .

# ------------------------------------------------------------
# Render provides PORT
# ------------------------------------------------------------
ENV PORT=5000

EXPOSE 5000

# ------------------------------------------------------------
# Start Express
# ------------------------------------------------------------
CMD ["npm", "start"]