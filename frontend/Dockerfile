# ── Stage 1: build ────────────────────────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci --prefer-offline

COPY . .

# Server URLs are injected at build time via ARG
ARG VITE_EU_SERVER_URL=http://localhost:8081
ARG VITE_APAC_SERVER_URL=http://localhost:8082
ENV VITE_EU_SERVER_URL=$VITE_EU_SERVER_URL
ENV VITE_APAC_SERVER_URL=$VITE_APAC_SERVER_URL

RUN npm run build


# ── Stage 2: serve ────────────────────────────────────────────────────────────
FROM nginx:1.27-alpine AS runtime

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

HEALTHCHECK --interval=15s --timeout=5s CMD wget -qO- http://localhost/healthz || exit 1
