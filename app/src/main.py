"""
Regional benchmark service — deployed identically on every geographic node.

Each instance is configured only by environment variables (region name, zone, tier).
The frontend measures RTT/throughput to multiple instances and compares them,
making the deployment location the only variable between measurements.
"""

import asyncio
import hashlib
import logging
import os
import time
import uuid
from typing import Optional

import structlog
from fastapi import FastAPI, HTTPException, Path, Query, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from prometheus_client import CONTENT_TYPE_LATEST, generate_latest

from app.src.config import Settings
from app.src.metrics import (
    ACTIVE_REQUESTS,
    PROCESSING_DURATION,
    REQUEST_COUNTER,
    REQUEST_LATENCY,
    TASK_COUNTER,
)

# ---------------------------------------------------------------------------
# Structured logging
# ---------------------------------------------------------------------------

structlog.configure(
    processors=[
        structlog.stdlib.add_log_level,
        structlog.stdlib.add_logger_name,
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.processors.format_exc_info,
        structlog.processors.JSONRenderer(),
    ],
    logger_factory=structlog.stdlib.LoggerFactory(),
    wrapper_class=structlog.stdlib.BoundLogger,
    cache_logger_on_first_use=True,
)
log = structlog.get_logger(__name__)

settings = Settings()

# ---------------------------------------------------------------------------
# Application
# ---------------------------------------------------------------------------

app = FastAPI(
    title=f"GeoEdge Benchmark Node — {settings.region}",
    version="1.0.0",
    docs_url="/docs" if settings.enable_swagger else None,
)

# CORS: open to all origins so browser-based clients can reach cross-origin nodes
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "OPTIONS"],
    allow_headers=["*"],
    expose_headers=["X-Request-Id", "X-Server-Region", "X-Processing-Time-Ms"],
)
app.add_middleware(GZipMiddleware, minimum_size=4096)


# ---------------------------------------------------------------------------
# Middleware — per-request instrumentation
# ---------------------------------------------------------------------------


@app.middleware("http")
async def instrument(request: Request, call_next):
    start = time.perf_counter()
    ACTIVE_REQUESTS.inc()
    request_id = str(uuid.uuid4())

    try:
        response = await call_next(request)
        duration = time.perf_counter() - start

        REQUEST_LATENCY.labels(
            method=request.method,
            path=request.url.path,
            status=response.status_code,
            region=settings.region,
        ).observe(duration)

        response.headers["X-Request-Id"] = request_id
        response.headers["X-Server-Region"] = settings.region
        response.headers["X-Processing-Time-Ms"] = f"{duration * 1000:.3f}"
        response.headers["X-Server-Timestamp"] = f"{time.time():.6f}"
        return response
    finally:
        ACTIVE_REQUESTS.dec()


# ---------------------------------------------------------------------------
# Health / meta
# ---------------------------------------------------------------------------


@app.get("/healthz", include_in_schema=False)
async def liveness():
    return {"status": "ok"}


@app.get("/readyz", include_in_schema=False)
async def readiness():
    return {"status": "ready"}


@app.get("/metrics", include_in_schema=False)
async def metrics():
    return Response(content=generate_latest(), media_type=CONTENT_TYPE_LATEST)


@app.get("/info")
async def info():
    """
    Return static node metadata.
    Used by the frontend to label charts and validate which server responded.
    """
    return {
        "region": settings.region,
        "zone": settings.zone,
        "tier": settings.deployment_tier,       # "cloud" | "edge"
        "location_label": settings.location_label,
        "lat": settings.latitude,
        "lon": settings.longitude,
        "node": settings.node_name,
        "version": "1.0.0",
        "server_time": time.time(),
    }


# ---------------------------------------------------------------------------
# Latency measurement
# ---------------------------------------------------------------------------


@app.get("/ping")
async def ping(
    seq: Optional[int] = Query(default=None, description="Sequence number for ordering"),
):
    """
    Minimal-overhead latency probe.

    The client records wall-clock time before and after this request.
    RTT = t_after - t_before. This endpoint does no processing — any latency
    above network round-trip is pure infrastructure overhead.
    """
    return {
        "pong": True,
        "seq": seq,
        "region": settings.region,
        "tier": settings.deployment_tier,
        "server_ts": time.time(),
    }


@app.get("/ttfb")
async def ttfb():
    """
    Time-To-First-Byte probe with a small server-side processing delay.
    Useful for measuring combined network + minimal processing overhead.
    """
    t_start = time.perf_counter()
    # Simulate minimal work (header parsing, routing)
    _ = hashlib.sha256(os.urandom(64)).hexdigest()
    processing_ms = (time.perf_counter() - t_start) * 1000

    return {
        "region": settings.region,
        "tier": settings.deployment_tier,
        "server_processing_ms": round(processing_ms, 3),
        "server_ts": time.time(),
    }


# ---------------------------------------------------------------------------
# Throughput measurement
# ---------------------------------------------------------------------------


@app.get("/download/{size_kb}")
async def download(
    size_kb: int = Path(..., ge=1, le=51200, description="Payload size in kilobytes (1–51200)"),
):
    """
    Return a pseudo-random payload of exactly *size_kb* kilobytes.

    The client measures wall-clock time to receive the full body and derives
    throughput as: Mbps = (size_kb * 8) / (elapsed_seconds * 1000).

    Cache-Control is set to no-store so repeated tests are not served from cache.
    The payload uses os.urandom to prevent transparent compression by proxies.
    """
    payload = os.urandom(size_kb * 1024)
    REQUEST_COUNTER.labels(workload="download", status="success").inc()
    return Response(
        content=payload,
        media_type="application/octet-stream",
        headers={
            "Cache-Control": "no-store, no-cache, must-revalidate",
            "Pragma": "no-cache",
            "X-Payload-Size-KB": str(size_kb),
            "X-Region": settings.region,
        },
    )


# ---------------------------------------------------------------------------
# Compute benchmark
# ---------------------------------------------------------------------------


def _cpu_work(iterations: int) -> str:
    digest = hashlib.sha256(b"geoedge-seed")
    for _ in range(iterations):
        digest = hashlib.sha256(digest.digest())
    return digest.hexdigest()


async def _io_work(delay_ms: float) -> None:
    await asyncio.sleep(delay_ms / 1000.0)


@app.get("/process")
async def process(
    cpu_iterations: int = Query(default=10_000, ge=100, le=500_000),
    io_delay_ms: float = Query(default=5.0, ge=0.0, le=2000.0),
):
    """
    Combined CPU + I/O benchmark for measuring compute overhead at the edge.

    This endpoint allows comparison of how much computational work can be
    performed in the same wall-clock time on cloud vs edge hardware —
    relevant for offload decision algorithms in MEC (ETSI GS MEC 002).
    """
    t_start = time.perf_counter()
    request_id = str(uuid.uuid4())

    t_cpu = time.perf_counter()
    digest = _cpu_work(cpu_iterations)
    cpu_ms = (time.perf_counter() - t_cpu) * 1000
    TASK_COUNTER.labels(task="cpu").inc()

    t_io = time.perf_counter()
    await _io_work(io_delay_ms)
    io_ms = (time.perf_counter() - t_io) * 1000
    TASK_COUNTER.labels(task="io").inc()

    total_ms = (time.perf_counter() - t_start) * 1000

    PROCESSING_DURATION.labels(
        workload="mixed",
        tier=settings.deployment_tier,
    ).observe(total_ms / 1000.0)
    REQUEST_COUNTER.labels(workload="process", status="success").inc()

    return {
        "request_id": request_id,
        "region": settings.region,
        "tier": settings.deployment_tier,
        "timings_ms": {
            "cpu": round(cpu_ms, 3),
            "io": round(io_ms, 3),
            "total": round(total_ms, 3),
        },
        "cpu_digest_prefix": digest[:16],
    }
