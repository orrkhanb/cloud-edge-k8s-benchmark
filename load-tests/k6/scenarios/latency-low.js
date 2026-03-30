/**
 * Low-load latency scenario
 * Goal: establish baseline latency p50/p95/p99 with minimal concurrency.
 * Target: 5 VU, 120 seconds
 */

import { sleep } from "k6";
import { probePing } from "../lib/helpers.js";

const EU_URL   = __ENV.EU_URL   || "http://localhost:8081";
const APAC_URL = __ENV.APAC_URL || "http://localhost:8082";

export const options = {
  scenarios: {
    eu_latency: {
      executor: "constant-vus",
      vus: 5,
      duration: "2m",
      tags: { region: "eu" },
    },
    apac_latency: {
      executor: "constant-vus",
      vus: 5,
      duration: "2m",
      tags: { region: "apac" },
    },
  },
  thresholds: {
    "benchmark_rtt_ms{region:eu}":   ["p(95)<500"],
    "benchmark_rtt_ms{region:apac}": ["p(95)<1000"],
    "benchmark_errors":              ["rate<0.01"],
  },
};

let seq = 0;

export default function () {
  const isEu = __ENV.SCENARIO === "eu_latency";
  probePing(isEu ? EU_URL : APAC_URL, seq++);
  sleep(0.5);
}
