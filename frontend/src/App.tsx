import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchServerInfo,
  runLatencyTest,
  runThroughputTest,
} from "./lib/benchmark";
import { computeLatencyStats } from "./lib/stats";
import type {
  BenchmarkPhase,
  BenchmarkState,
  RegionResult,
  ServerConfig,
} from "./lib/types";
import Dashboard from "./components/Dashboard";
import ServerConfigModal from "./components/ServerConfigModal";

// ---------------------------------------------------------------------------
// Default server configuration — override via the settings modal or env vars
// ---------------------------------------------------------------------------

const DEFAULT_SERVERS: ServerConfig[] = [
  {
    id: "eu",
    label: "EU — Frankfurt",
    url: import.meta.env.VITE_EU_SERVER_URL ?? "http://localhost:8081",
    color: "#3b82f6",
  },
  {
    id: "apac",
    label: "APAC — Singapore",
    url: import.meta.env.VITE_APAC_SERVER_URL ?? "http://localhost:8082",
    color: "#f59e0b",
  },
];

function makeInitialResult(server: ServerConfig): RegionResult {
  return {
    server,
    info: null,
    pings: [],
    latency: null,
    throughput: null,
    status: "idle",
  };
}

export default function App() {
  const [servers, setServers] = useState<ServerConfig[]>(DEFAULT_SERVERS);
  const [showConfig, setShowConfig] = useState(false);
  const [benchmark, setBenchmark] = useState<BenchmarkState>({
    phase: "idle",
    results: DEFAULT_SERVERS.map(makeInitialResult),
    startedAt: null,
    completedAt: null,
  });

  const abortRef = useRef<AbortController | null>(null);

  // Keep results in sync when server list changes
  useEffect(() => {
    setBenchmark((prev) => ({
      ...prev,
      results: servers.map((s) => {
        const existing = prev.results.find((r) => r.server.id === s.id);
        return existing ? { ...existing, server: s } : makeInitialResult(s);
      }),
    }));
  }, [servers]);

  const updateResult = useCallback(
    (serverId: string, patch: Partial<RegionResult>) => {
      setBenchmark((prev) => ({
        ...prev,
        results: prev.results.map((r) =>
          r.server.id === serverId ? { ...r, ...patch } : r
        ),
      }));
    },
    []
  );

  const runBenchmark = useCallback(async () => {
    abortRef.current?.abort();
    abortRef.current = new AbortController();

    const now = Date.now();
    setBenchmark((prev) => ({
      phase: "resolving",
      results: prev.results.map((r) => ({
        ...makeInitialResult(r.server),
        status: "running",
      })),
      startedAt: now,
      completedAt: null,
    }));

    // ── Phase 1: resolve server info ──────────────────────────────────────
    setBenchmark((prev) => ({ ...prev, phase: "resolving" }));
    await Promise.all(
      servers.map(async (server) => {
        try {
          const info = await fetchServerInfo(server.url);
          updateResult(server.id, { info });
        } catch (err) {
          updateResult(server.id, {
            status: "error",
            error: `Cannot reach server: ${String(err)}`,
          });
        }
      })
    );

    // ── Phase 2: latency measurement ──────────────────────────────────────
    setBenchmark((prev) => ({ ...prev, phase: "latency" }));
    await Promise.all(
      servers.map(async (server) => {
        const pings = await runLatencyTest(server.url, (ping) => {
          setBenchmark((prev) => ({
            ...prev,
            results: prev.results.map((r) =>
              r.server.id === server.id
                ? { ...r, pings: [...r.pings, ping] }
                : r
            ),
          }));
        });
        const stats = computeLatencyStats(pings);
        updateResult(server.id, { pings, latency: stats });
      })
    );

    // ── Phase 3: throughput measurement ───────────────────────────────────
    setBenchmark((prev) => ({ ...prev, phase: "throughput" }));
    await Promise.all(
      servers.map(async (server) => {
        const throughput = await runThroughputTest(server.url);
        updateResult(server.id, {
          throughput,
          status: throughput.success ? "done" : "error",
        });
      })
    );

    setBenchmark((prev) => ({
      ...prev,
      phase: "done",
      completedAt: Date.now(),
    }));
  }, [servers, updateResult]);

  return (
    <>
      <Dashboard
        state={benchmark}
        onRun={runBenchmark}
        onOpenConfig={() => setShowConfig(true)}
      />
      {showConfig && (
        <ServerConfigModal
          servers={servers}
          onSave={(updated) => {
            setServers(updated);
            setShowConfig(false);
          }}
          onClose={() => setShowConfig(false)}
        />
      )}
    </>
  );
}
