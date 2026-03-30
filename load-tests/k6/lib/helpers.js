import { check, sleep } from "k6";
import http from "k6/http";
import { Trend, Counter, Rate } from "k6/metrics";

export const latencyTrend   = new Trend("benchmark_rtt_ms", true);
export const errorRate      = new Rate("benchmark_errors");
export const requestCounter = new Counter("benchmark_requests");

/**
 * Perform a single latency probe and record metrics.
 * @param {string} baseUrl
 * @param {number} seq
 */
export function probePing(baseUrl, seq) {
  const params = {
    tags: { url: baseUrl },
    headers: { "Cache-Control": "no-cache" },
  };

  const res = http.get(`${baseUrl}/ping?seq=${seq}`, params);
  requestCounter.add(1);

  const ok = check(res, {
    "ping status 200": (r) => r.status === 200,
    "ping rtt < 2s":   (r) => r.timings.duration < 2000,
  });

  latencyTrend.add(res.timings.duration);
  errorRate.add(!ok);

  return res;
}

/**
 * Download a payload and record throughput as a custom metric.
 * @param {string} baseUrl
 * @param {number} sizeKb
 */
export function probeDownload(baseUrl, sizeKb) {
  const res = http.get(`${baseUrl}/download/${sizeKb}`, {
    tags:    { url: baseUrl, test: "throughput" },
    headers: { "Cache-Control": "no-store" },
    responseType: "binary",
  });

  const ok = check(res, {
    "download status 200": (r) => r.status === 200,
    "correct size":        (r) => r.body.length === sizeKb * 1024,
  });

  errorRate.add(!ok);
  return res;
}
