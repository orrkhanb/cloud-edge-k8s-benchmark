/**
 * Throughput comparison scenario
 * Downloads 1 MB, 5 MB, and 10 MB payloads from both regions
 * to compare raw transfer rates under controlled conditions.
 */

import { sleep } from "k6";
import { probeDownload } from "../lib/helpers.js";
import { Trend } from "k6/metrics";

const EU_URL   = __ENV.EU_URL   || "http://localhost:8081";
const APAC_URL = __ENV.APAC_URL || "http://localhost:8082";

const euThroughput   = new Trend("throughput_eu_kbps",   true);
const apacThroughput = new Trend("throughput_apac_kbps", true);

export const options = {
  scenarios: {
    eu_download: {
      executor: "constant-vus",
      vus: 3,
      duration: "3m",
      env: { TARGET: "eu" },
    },
    apac_download: {
      executor: "constant-vus",
      vus: 3,
      duration: "3m",
      env: { TARGET: "apac" },
    },
  },
  thresholds: {
    "benchmark_errors": ["rate<0.05"],
  },
};

const SIZES_KB = [1024, 5120]; // 1 MB, 5 MB

export default function () {
  const isEu = __ENV.TARGET === "eu";
  const url   = isEu ? EU_URL : APAC_URL;
  const trend = isEu ? euThroughput : apacThroughput;

  for (const sizeKb of SIZES_KB) {
    const res = probeDownload(url, sizeKb);
    if (res.status === 200) {
      // kbps = (sizeKb * 8 bits) / (elapsed_ms / 1000 s) / 1000
      const kbps = (sizeKb * 8 * 1000) / res.timings.duration;
      trend.add(kbps);
    }
    sleep(1);
  }
}
