# GeoEdge Benchmark

**Real-time geographic network performance measurement platform.**

Measures and visualises latency, throughput, and packet loss from a client's
browser to servers deployed in multiple geographic regions. Designed to
demonstrate the network-level impact of edge node placement relative to the
end user — a core problem in CDN design, multi-access edge computing (MEC),
and distributed systems research.

---

## Why this matters

The speed of light through fibre is approximately 200,000 km/s. Frankfurt to
Singapore is ~10,300 km — a minimum round-trip propagation delay of ~103 ms,
before any routing, queuing, or processing overhead.

For a user in Central Europe, a server in Frankfurt will always be
measurably faster than one in Singapore. The question this platform
answers precisely: **by how much, under what conditions, and does it matter
for real applications?**

This is the foundational problem behind:
- Content delivery networks (CDN)
- ETSI Multi-Access Edge Computing (MEC / GS MEC 002)
- 5G edge offloading
- Federated cloud deployments
- Latency-sensitive applications (real-time collaboration, gaming, video)

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     User's Browser                          │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │          GeoEdge Dashboard (React + Vite)            │   │
│  │                                                      │   │
│  │  ┌─────────────────┐    ┌─────────────────┐         │   │
│  │  │  EU — Frankfurt │    │ APAC — Singapore│         │   │
│  │  │  RTT / Speed    │    │  RTT / Speed    │         │   │
│  │  └────────┬────────┘    └────────┬────────┘         │   │
│  │           │ HTTP (direct)        │ HTTP (direct)    │   │
│  └───────────┼──────────────────────┼──────────────────┘   │
└──────────────┼──────────────────────┼──────────────────────┘
               │                      │
               ▼                      ▼
   ┌───────────────────┐  ┌───────────────────────┐
   │  Benchmark Node   │  │   Benchmark Node      │
   │  EU (Frankfurt)   │  │   APAC (Singapore)    │
   │                   │  │                       │
   │  FastAPI :8080    │  │  FastAPI :8080        │
   │  Prometheus :9090 │  │  Prometheus :9090     │
   │  Grafana :3001    │  │                       │
   │                   │  │                       │
   │  EC2 t3.small     │  │  EC2 t3.small         │
   │  eu-central-1     │  │  ap-southeast-1       │
   └───────────────────┘  └───────────────────────┘
```

**Key design decision:** measurements are performed client-side, directly from
the user's browser. This captures the actual network path the user would
experience, not an artificial server-to-server measurement.

---

## Repository Structure

```
.
├── app/                    # FastAPI benchmark service (deployed on every node)
│   ├── src/
│   │   ├── main.py         # Endpoints: /ping /ttfb /download/{kb} /process /info
│   │   ├── config.py       # Pydantic settings (region, tier, location)
│   │   └── metrics.py      # Prometheus metric definitions
│   ├── Dockerfile
│   └── requirements.txt
│
├── frontend/               # React + TypeScript dashboard
│   ├── src/
│   │   ├── App.tsx
│   │   ├── components/     # Dashboard, RegionCard, LatencyChart, ComparisonBar
│   │   ├── lib/            # benchmark.ts, stats.ts, types.ts
│   │   └── styles/
│   ├── Dockerfile
│   └── nginx.conf
│
├── infra/
│   ├── terraform/          # Provisions EC2 nodes in EU + APAC
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   └── modules/server/ # Reusable server module
│   └── ansible/            # Deploys Docker stack on each node
│       ├── inventory.yml
│       ├── playbooks/
│       └── roles/
│
├── monitoring/
│   ├── prometheus/         # Scrape config + alerting rules
│   └── grafana/            # Dashboard JSON + provisioning
│
├── load-tests/k6/          # k6 load scenarios (latency + throughput)
│
├── results/
│   ├── METHODOLOGY.md      # Experimental design, variables, protocol
│   ├── REPORT_TEMPLATE.md  # Structured report template
│   └── analyze.py          # k6 CSV → percentile summary
│
├── docker-compose.yml          # Full local dev stack
├── docker-compose.eu.yml       # EU production deploy
└── docker-compose.apac.yml     # APAC production deploy
```

---

## Quick Start — Local (both servers on one machine)

```bash
git clone https://github.com/orrkhanb/cloud-edge-k8s-benchmark
cd cloud-edge-k8s-benchmark

# Start EU node (port 8081), APAC node (port 8082), frontend (port 3000)
docker compose up --build

# Open the dashboard
open http://localhost:3000
```

The frontend will auto-configure to use `localhost:8081` and `localhost:8082`.
Click **Run Benchmark** to start measuring.

---

## Production Deployment

### Step 1 — Provision servers (Terraform)

```bash
cd infra/terraform

cp terraform.tfvars.example terraform.tfvars
# Edit terraform.tfvars: set key_pair_name, admin_cidrs

terraform init
terraform plan
terraform apply

# Note the output:
# eu_benchmark_url  = "http://X.X.X.X:8080"
# apac_benchmark_url = "http://Y.Y.Y.Y:8080"
```

### Step 2 — Deploy application (Ansible)

```bash
cd infra/ansible

# Set server IPs from Terraform output
export EU_SERVER_IP=$(terraform -chdir=../terraform output -raw eu_server_ip)
export APAC_SERVER_IP=$(terraform -chdir=../terraform output -raw apac_server_ip)

ansible-playbook -i inventory.yml playbooks/deploy.yml
```

### Step 3 — Build and deploy the frontend

```bash
cd frontend

# Set server URLs
VITE_EU_SERVER_URL=http://$EU_SERVER_IP:8080 \
VITE_APAC_SERVER_URL=http://$APAC_SERVER_IP:8080 \
npm run build

# Serve the dist/ folder from any static host (nginx, Vercel, S3+CloudFront)
```

---

## API Reference

All endpoints respond in JSON unless stated otherwise.

| Method | Path | Description |
|--------|------|-------------|
| GET | `/ping` | Minimal latency probe — returns immediately |
| GET | `/ttfb` | Time-To-First-Byte probe with minimal CPU work |
| GET | `/download/{size_kb}` | Returns `size_kb` KB of random bytes for throughput test |
| GET | `/process` | CPU + async I/O benchmark |
| GET | `/info` | Server metadata (region, tier, coordinates) |
| GET | `/metrics` | Prometheus metrics |
| GET | `/healthz` | Liveness probe |
| GET | `/readyz` | Readiness probe |

**Download size limits:** 1 KB – 50 MB per request.

---

## Metrics (Prometheus)

| Metric | Type | Labels |
|--------|------|--------|
| `benchmark_http_duration_seconds` | Histogram | method, path, status, region |
| `benchmark_processing_seconds` | Histogram | workload, tier |
| `benchmark_requests_total` | Counter | workload, status |
| `benchmark_active_requests` | Gauge | — |

Access Grafana at `http://SERVER_IP:3001` (admin / benchmark2024 for local dev).

---

## Running Experiments

```bash
export EU_URL=http://EU_SERVER_IP:8080
export APAC_URL=http://APAC_SERVER_IP:8080

# 1. Baseline latency
k6 run -e EU_URL=$EU_URL -e APAC_URL=$APAC_URL \
  load-tests/k6/scenarios/latency-low.js

# 2. Load test
k6 run -e EU_URL=$EU_URL -e APAC_URL=$APAC_URL \
  load-tests/k6/scenarios/latency-medium.js

# 3. Throughput
k6 run -e EU_URL=$EU_URL -e APAC_URL=$APAC_URL \
  load-tests/k6/scenarios/throughput-comparison.js

# 4. Analyse results
python results/analyze.py results/raw/run-YYYYMMDD-HHMM.csv
```

Fill in [results/REPORT_TEMPLATE.md](results/REPORT_TEMPLATE.md) with your measurements.

---

## Extending the Benchmark

**Add a third region (e.g. US-East):**

1. Add a third server block in `infra/terraform/main.tf`
2. Add the host to `infra/ansible/inventory.yml`
3. Add a third `ServerConfig` entry in `frontend/src/App.tsx`
4. Set `VITE_US_SERVER_URL` at build time

**Change the measured workload:**

The `/process` endpoint accepts `cpu_iterations` and `io_delay_ms` query
parameters to tune the compute/IO ratio — useful for studying edge offload
scenarios where a computationally-intensive task is delegated to a nearby node.

---

## Technology Stack

| Component | Technology |
|-----------|-----------|
| Backend | Python 3.12 · FastAPI · Uvicorn |
| Frontend | React 18 · TypeScript · Vite · Chart.js |
| Containers | Docker · Docker Compose |
| Infrastructure | Terraform 1.7 · Ansible |
| Monitoring | Prometheus · Grafana |
| Load testing | k6 |
| CI/CD | GitLab CI |
| Cloud | AWS EC2 (eu-central-1, ap-southeast-1) |

---

## Relevant Standards and Research

- ETSI GS MEC 002 — MEC Technical Requirements
- ETSI GS MEC 003 — MEC Framework and Reference Architecture
- RFC 7540 — HTTP/2 (connection setup cost affects TTFB)
- Rabinovich & Spatschek (2002) — *Web Caching and Replication*
- Shi et al. (2016) — *Edge Computing: Vision and Challenges* (IEEE IoT Journal)

---

## License

MIT
