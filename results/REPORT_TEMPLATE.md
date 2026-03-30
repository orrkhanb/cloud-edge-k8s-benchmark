# Geographic Network Performance Benchmark Report

**Date:** YYYY-MM-DD
**Researcher:** [Name]
**Client Location:** [City, Country]
**Client Network:** [University LAN / Home WiFi / 4G]
**Client ISP:** [ISP name]

---

## 1. Problem Statement

Modern distributed applications must decide where to deploy service replicas:
centralised cloud nodes offer economies of scale, while edge nodes reduce latency
for geographically proximate users. This report quantifies the latency and
throughput difference observed from a single client location to servers in two
regions: **EU (Frankfurt)** and **APAC (Singapore)**.

---

## 2. Setup

| Parameter | EU Server | APAC Server |
|-----------|-----------|-------------|
| Region | eu-central-1 (Frankfurt) | ap-southeast-1 (Singapore) |
| Instance type | t3.small | t3.small |
| OS | Ubuntu 22.04 | Ubuntu 22.04 |
| Service version | 1.0.0 | 1.0.0 |
| Geographic distance from client | ~XXX km | ~XXX km |

---

## 3. Experiments

### 3.1 Baseline Latency (n=20 probes per region)

| Metric | EU | APAC | Δ |
|--------|----|------|---|
| Min RTT | — ms | — ms | — ms |
| P50 RTT | — ms | — ms | — ms |
| P95 RTT | — ms | — ms | — ms |
| P99 RTT | — ms | — ms | — ms |
| Jitter (σ) | — ms | — ms | — ms |
| Packet loss | —% | —% | — |

### 3.2 Download Throughput

| Payload | EU Speed | APAC Speed | Δ |
|---------|----------|-----------|---|
| 1 MB | — Mbps | — Mbps | — Mbps |
| 5 MB | — Mbps | — Mbps | — Mbps |

### 3.3 Latency under Load (k6 medium scenario, 20 VU, 3 min)

| Metric | EU | APAC |
|--------|----|------|
| P50 | — ms | — ms |
| P95 | — ms | — ms |
| P99 | — ms | — ms |
| Error rate | —% | —% |

---

## 4. Results

### 4.1 RTT Distribution

_[Insert CDF plot: RTT distribution EU vs APAC]_

### 4.2 Latency over Time

_[Insert line chart: RTT per probe sequence, both regions]_

### 4.3 Throughput Comparison

_[Insert bar chart: Mbps per payload size, both regions]_

---

## 5. Analysis

### 5.1 Latency

Describe the observed difference, relate it to physical distance
(expected propagation delay = distance / speed-of-light-in-fiber ≈ distance / 200,000 km/s).

Compare to the theoretical minimum:
- Frankfurt → Singapore ≈ 10,300 km → min RTT ≈ 103 ms (propagation only)
- Observed overhead: __ ms (routing, queuing, processing)

### 5.2 Throughput

Explain how TCP throughput is bounded by RTT (bandwidth-delay product):
`Throughput ≤ window_size / RTT`. With RTT = 150 ms and default TCP window
= 64 KB: max throughput ≈ 64 × 8 / 0.15 ≈ 3.4 Mbps per connection.

### 5.3 Implications for edge deployment

If serving a user in __ with < 50 ms latency requirement, the EU server
[can / cannot] satisfy this. The APAC server [can / cannot].

---

## 6. Conclusion

Summarise:
1. Measured latency advantage of the closer server
2. Throughput difference and its cause (RTT-bound TCP)
3. Conditions under which an edge deployment is justified
4. Limitations of this study (single client, single ISP, etc.)

---

## Appendix A — Raw Data

CSV files in `/results/raw/`. Analysed with `results/analyze.py`.

## Appendix B — Reproducibility

```bash
git clone https://github.com/orrkhanb/cloud-edge-k8s-benchmark
cd cloud-edge-k8s-benchmark
# Follow README.md Quick Start
```
