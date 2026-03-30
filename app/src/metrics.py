from prometheus_client import Counter, Gauge, Histogram

REQUEST_LATENCY = Histogram(
    "benchmark_http_duration_seconds",
    "HTTP request duration including network overhead",
    labelnames=["method", "path", "status", "region"],
    buckets=(0.001, 0.005, 0.010, 0.025, 0.050, 0.100, 0.250, 0.500, 1.0, 2.5, 5.0),
)

PROCESSING_DURATION = Histogram(
    "benchmark_processing_seconds",
    "Server-side workload execution time",
    labelnames=["workload", "tier"],
    buckets=(0.001, 0.005, 0.010, 0.025, 0.050, 0.100, 0.500, 1.0, 5.0),
)

REQUEST_COUNTER = Counter(
    "benchmark_requests_total",
    "Total requests by workload type and outcome",
    labelnames=["workload", "status"],
)

TASK_COUNTER = Counter(
    "benchmark_tasks_total",
    "Individual task executions",
    labelnames=["task"],
)

ACTIVE_REQUESTS = Gauge(
    "benchmark_active_requests",
    "Currently in-flight requests",
)
