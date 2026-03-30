export interface ServerConfig {
  id: string;
  label: string;          // "EU — Frankfurt"
  url: string;            // base URL of the benchmark service
  color: string;          // hex color for charts
}

export interface PingResult {
  seq: number;
  rtt_ms: number;         // round-trip time measured client-side
  server_ts: number;      // Unix timestamp from server response
  success: boolean;
  error?: string;
}

export interface LatencyStats {
  min: number;
  max: number;
  mean: number;
  p50: number;
  p95: number;
  p99: number;
  jitter: number;         // std deviation
  samples: number;
}

export interface ThroughputResult {
  size_kb: number;
  elapsed_ms: number;
  mbps: number;
  success: boolean;
  error?: string;
}

export interface ServerInfo {
  region: string;
  zone: string;
  tier: string;
  location_label: string;
  lat: number;
  lon: number;
  node: string;
  version: string;
  server_time: number;
}

export interface RegionResult {
  server: ServerConfig;
  info: ServerInfo | null;
  pings: PingResult[];
  latency: LatencyStats | null;
  throughput: ThroughputResult | null;
  status: "idle" | "running" | "done" | "error";
  error?: string;
}

export type BenchmarkPhase =
  | "idle"
  | "resolving"
  | "latency"
  | "throughput"
  | "done";

export interface BenchmarkState {
  phase: BenchmarkPhase;
  results: RegionResult[];
  startedAt: number | null;
  completedAt: number | null;
}
