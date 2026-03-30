import type { PingResult, ServerInfo, ThroughputResult } from "./types";

const PING_COUNT = 20;
const DOWNLOAD_SIZE_KB = 2048; // 2 MB — large enough for meaningful throughput, small enough to be fast
const TIMEOUT_MS = 10_000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(`Timeout after ${ms}ms`)), ms)
    ),
  ]);
}

export async function fetchServerInfo(baseUrl: string): Promise<ServerInfo> {
  const res = await withTimeout(
    fetch(`${baseUrl}/info`, { cache: "no-store" }),
    TIMEOUT_MS
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function ping(baseUrl: string, seq: number): Promise<PingResult> {
  const t0 = performance.now();
  try {
    const res = await withTimeout(
      fetch(`${baseUrl}/ping?seq=${seq}`, {
        cache: "no-store",
        // Bypass any service worker caching
        headers: { "Cache-Control": "no-cache" },
      }),
      TIMEOUT_MS
    );
    const t1 = performance.now();

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    return {
      seq,
      rtt_ms: t1 - t0,
      server_ts: data.server_ts,
      success: true,
    };
  } catch (err) {
    return {
      seq,
      rtt_ms: -1,
      server_ts: 0,
      success: false,
      error: String(err),
    };
  }
}

export async function runLatencyTest(
  baseUrl: string,
  onProgress: (result: PingResult) => void
): Promise<PingResult[]> {
  const results: PingResult[] = [];

  for (let i = 0; i < PING_COUNT; i++) {
    // Small gap between pings to avoid burst effects skewing results
    if (i > 0) await new Promise((r) => setTimeout(r, 50));
    const result = await ping(baseUrl, i);
    results.push(result);
    onProgress(result);
  }

  return results;
}

export async function runThroughputTest(
  baseUrl: string,
  sizeKb: number = DOWNLOAD_SIZE_KB
): Promise<ThroughputResult> {
  const url = `${baseUrl}/download/${sizeKb}`;
  const t0 = performance.now();

  try {
    const res = await withTimeout(
      fetch(url, {
        cache: "no-store",
        headers: { "Cache-Control": "no-cache" },
      }),
      60_000
    );

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    // Read the full body
    const buf = await res.arrayBuffer();
    const t1 = performance.now();
    const elapsed_ms = t1 - t0;
    const actual_kb = buf.byteLength / 1024;
    const mbps = (actual_kb * 8) / elapsed_ms; // Mbps = (KB * 8 bits/byte) / ms = Mbits/ms ≈ Gbps...
    // Correct: (KB * 1024 * 8 bits) / (elapsed_ms / 1000 s) / 1_000_000 bits/Mb
    const mbps_correct = (actual_kb * 1024 * 8) / (elapsed_ms / 1000) / 1_000_000;

    return {
      size_kb: actual_kb,
      elapsed_ms,
      mbps: mbps_correct,
      success: true,
    };
  } catch (err) {
    return {
      size_kb: sizeKb,
      elapsed_ms: -1,
      mbps: 0,
      success: false,
      error: String(err),
    };
  }
}
