# Load Tests

## Prerequisites

```bash
# Install k6
# Linux
sudo gpg -k && sudo gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg \
  --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69
echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" \
  | sudo tee /etc/apt/sources.list.d/k6.list
sudo apt-get update && sudo apt-get install k6

# macOS
brew install k6
```

## Running scenarios

```bash
# Export server URLs
export EU_URL=http://YOUR_EU_IP:8080
export APAC_URL=http://YOUR_APAC_IP:8080

# Baseline latency (low load)
k6 run -e EU_URL=$EU_URL -e APAC_URL=$APAC_URL k6/scenarios/latency-low.js

# Medium concurrent load
k6 run -e EU_URL=$EU_URL -e APAC_URL=$APAC_URL k6/scenarios/latency-medium.js

# Throughput comparison
k6 run -e EU_URL=$EU_URL -e APAC_URL=$APAC_URL k6/scenarios/throughput-comparison.js
```

## Export results to CSV

```bash
k6 run --out csv=results/run-$(date +%Y%m%d-%H%M).csv \
  -e EU_URL=$EU_URL -e APAC_URL=$APAC_URL \
  k6/scenarios/latency-medium.js
```

## Send metrics to Prometheus remote write

```bash
k6 run --out experimental-prometheus-rw \
  -e K6_PROMETHEUS_RW_SERVER_URL=http://localhost:9090/api/v1/write \
  k6/scenarios/latency-medium.js
```
