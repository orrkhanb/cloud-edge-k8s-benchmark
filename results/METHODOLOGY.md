# Experimental Methodology

## Research Question

**How does geographic proximity between a client and a server affect observed
latency, throughput, and service quality, and what is the measurable benefit
of deploying an edge node closer to the end user?**

## Variables

### Independent Variables
| Variable | Values | Notes |
|----------|--------|-------|
| Server region | EU (Frankfurt), APAC (Singapore) | Controlled by deployment target |
| Payload size | 0 B (ping), 1 MB, 5 MB, 10 MB | Download throughput tests |
| Client location | Variable (each researcher's machine) | Record geolocation per run |
| Time of day | 08:00, 14:00, 20:00 UTC | Network congestion varies |
| Concurrent users | 1, 5, 20, 50 | k6 VU count |

### Dependent Variables
| Metric | Measurement Method | Unit |
|--------|-------------------|------|
| Round-trip latency | Client-side `performance.now()` around HTTP request | ms |
| TTFB | `res.timings.waiting` (k6) / PerformanceResourceTiming | ms |
| Throughput | Payload bytes / elapsed time | Mbps |
| Packet loss | Failed probes / total probes × 100 | % |
| Latency jitter | Standard deviation of RTT samples | ms |

### Controlled Variables
- Identical server hardware (same EC2 instance type)
- Identical Docker image and application code
- Identical network stack configuration
- Same benchmark payload generator (os.urandom — incompressible)
- Same number of probes per run (n=20 for latency, n=5 for throughput)

## Measurement Protocol

### Per-run procedure
1. Cold-start both servers (docker compose restart) to eliminate cache effects
2. Run 20 latency probes to each server, 50 ms apart
3. Run 3 download tests with 1 MB payload per server
4. Run 2 download tests with 5 MB payload per server
5. Record: client location (city, ISP), time of day, network type (WiFi/LAN/4G)
6. Repeat on 3 different days at 3 different times

### Statistical analysis
- Report p50, p95, p99 (not mean — latency distributions are right-skewed)
- Use Mann-Whitney U test for significance (non-parametric, no normality assumption)
- Plot CDFs of RTT distributions for visual comparison

## Expected Observations

### Hypothesis H1 — Latency
A client located in Europe will observe significantly lower RTT to the EU server
than to the APAC server, with expected difference of 100–200 ms based on
physical distance (~10,000 km × speed-of-light propagation + routing overhead).

### Hypothesis H2 — Throughput
Throughput to the nearer server will be higher on average, primarily because
TCP slow-start converges faster over lower-RTT connections.

### Hypothesis H3 — Jitter
Edge-proximate connections will show lower jitter (std deviation) because
fewer routing hops means fewer queueing delay contributors.

## Threats to Validity

| Threat | Mitigation |
|--------|-----------|
| ISP routing variation | Test from multiple client networks (university, home, mobile) |
| Time-of-day congestion | Run at 3 time windows per day |
| Browser caching | All requests include `Cache-Control: no-store` |
| Server warm-up effects | Discard first 3 measurements (warm-up phase) |
| Small sample size | Minimum 60 RTT samples per condition per run |

## Reproducibility

All experiments are scripted. To reproduce:

```bash
export EU_URL=http://EU_SERVER_IP:8080
export APAC_URL=http://APAC_SERVER_IP:8080

k6 run --out csv=results/$(date +%Y%m%d-%H%M)-low.csv \
  -e EU_URL=$EU_URL -e APAC_URL=$APAC_URL \
  load-tests/k6/scenarios/latency-low.js
```

Record the output CSV in `/results/raw/` and run `results/analyze.py` to
produce the summary statistics and plots.
