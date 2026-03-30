/**
 * Medium-load latency scenario
 * Goal: observe latency degradation under moderate concurrent load.
 * Ramp up → sustain → ramp down.
 */

import { sleep } from "k6";
import { probePing } from "../lib/helpers.js";

const EU_URL   = __ENV.EU_URL   || "http://localhost:8081";
const APAC_URL = __ENV.APAC_URL || "http://localhost:8082";

export const options = {
  stages: [
    { duration: "30s", target: 20 },
    { duration: "3m",  target: 20 },
    { duration: "30s", target: 0  },
  ],
  thresholds: {
    "benchmark_rtt_ms":  ["p(50)<200", "p(95)<800"],
    "benchmark_errors":  ["rate<0.02"],
  },
};

let seq = 0;

export default function () {
  // Alternate between regions to produce comparable samples
  if (__VU % 2 === 0) {
    probePing(EU_URL, seq++);
  } else {
    probePing(APAC_URL, seq++);
  }
  sleep(0.2);
}
