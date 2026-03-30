#!/bin/bash
set -euo pipefail

# Install Docker
apt-get update -q
apt-get install -y -q docker.io docker-compose-plugin curl

systemctl enable --now docker

# Create compose file
mkdir -p /opt/geoedge
cat > /opt/geoedge/docker-compose.yml <<COMPOSE
version: "3.9"
services:
  benchmark:
    image: ${registry}/geoedge-benchmark:${image_tag}
    restart: unless-stopped
    ports:
      - "8080:8080"
    environment:
      REGION: ${region_env}
      ZONE: ${zone}
      DEPLOYMENT_TIER: ${tier}
      LOCATION_LABEL: "${location_label}"
      LATITUDE: "${latitude}"
      LONGITUDE: "${longitude}"
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://localhost:8080/healthz"]
      interval: 15s
      timeout: 5s
      retries: 3

  prometheus:
    image: prom/prometheus:v2.52.0
    restart: unless-stopped
    ports:
      - "9090:9090"
    volumes:
      - /opt/geoedge/prometheus.yml:/etc/prometheus/prometheus.yml:ro
      - prom_data:/prometheus
    command:
      - "--config.file=/etc/prometheus/prometheus.yml"
      - "--storage.tsdb.retention.time=30d"

volumes:
  prom_data:
COMPOSE

# Prometheus config targeting local benchmark node
cat > /opt/geoedge/prometheus.yml <<PROM
global:
  scrape_interval: 15s
scrape_configs:
  - job_name: benchmark
    static_configs:
      - targets: ["benchmark:8080"]
        labels:
          region: ${region_env}
PROM

cd /opt/geoedge
docker compose pull
docker compose up -d
