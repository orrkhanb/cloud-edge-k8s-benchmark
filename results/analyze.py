"""
Post-processing script for k6 CSV output.
Computes percentiles, generates comparison plots, and prints a summary table.

Usage:
    python results/analyze.py results/raw/run-YYYYMMDD-HHMM.csv
"""

import sys
import csv
import statistics
from pathlib import Path
from collections import defaultdict


def percentile(data: list[float], p: float) -> float:
    if not data:
        return 0.0
    s = sorted(data)
    idx = max(0, int(len(s) * p / 100) - 1)
    return s[idx]


def load_k6_csv(path: str) -> dict[str, list[float]]:
    """Parse k6 CSV export. Groups RTT by region tag."""
    samples: dict[str, list[float]] = defaultdict(list)

    with open(path, newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            if row.get("metric_name") != "benchmark_rtt_ms":
                continue
            region = row.get("tags", "").split("region:")[1].split(",")[0] if "region:" in row.get("tags", "") else "unknown"
            try:
                samples[region].append(float(row["metric_value"]))
            except (ValueError, KeyError):
                continue

    return dict(samples)


def print_table(samples: dict[str, list[float]]) -> None:
    print(f"\n{'Metric':<12}", end="")
    for region in sorted(samples):
        print(f"  {region:>20}", end="")
    print()
    print("-" * (12 + 22 * len(samples)))

    metrics = {
        "min":    lambda d: min(d),
        "p50":    lambda d: percentile(d, 50),
        "p95":    lambda d: percentile(d, 95),
        "p99":    lambda d: percentile(d, 99),
        "max":    lambda d: max(d),
        "mean":   lambda d: statistics.mean(d),
        "jitter": lambda d: statistics.stdev(d) if len(d) > 1 else 0,
        "n":      lambda d: len(d),
    }

    for label, fn in metrics.items():
        print(f"{label:<12}", end="")
        for region in sorted(samples):
            val = fn(samples[region])
            if label == "n":
                print(f"  {int(val):>20}", end="")
            else:
                print(f"  {val:>19.2f}ms", end="")
        print()


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python analyze.py <k6-output.csv>")
        sys.exit(1)

    path = sys.argv[1]
    if not Path(path).exists():
        print(f"File not found: {path}")
        sys.exit(1)

    samples = load_k6_csv(path)
    if not samples:
        print("No benchmark_rtt_ms samples found. Check metric name in CSV.")
        sys.exit(1)

    print(f"\nAnalysis of: {path}")
    print_table(samples)

    # Compute advantage
    regions = sorted(samples)
    if len(regions) == 2:
        a, b = regions
        p50_a = percentile(samples[a], 50)
        p50_b = percentile(samples[b], 50)
        faster = a if p50_a < p50_b else b
        diff = abs(p50_a - p50_b)
        pct = diff / max(p50_a, p50_b) * 100
        print(f"\n{faster} is faster by {diff:.1f} ms ({pct:.0f}%) at p50")
