import type { BenchmarkState } from "../lib/types";
import RegionCard from "./RegionCard";
import LatencyChart from "./LatencyChart";
import ComparisonBar from "./ComparisonBar";
import { formatMs, formatMbps } from "../lib/stats";

interface Props {
  state: BenchmarkState;
  onRun: () => void;
  onOpenConfig: () => void;
}

const PHASE_LABELS: Record<string, string> = {
  idle: "",
  resolving: "Connecting to servers…",
  latency: "Measuring latency…",
  throughput: "Measuring download speed…",
  done: "Benchmark complete",
};

export default function Dashboard({ state, onRun, onOpenConfig }: Props) {
  const isRunning = ["resolving", "latency", "throughput"].includes(state.phase);
  const duration =
    state.startedAt && state.completedAt
      ? ((state.completedAt - state.startedAt) / 1000).toFixed(1)
      : null;

  return (
    <div className="app">
      {/* ── Header ── */}
      <header className="header">
        <div className="header-inner">
          <div>
            <h1 className="header-title">GeoEdge Benchmark</h1>
            <p className="header-subtitle">
              Real-time geographic network performance measurement
            </p>
          </div>
          <div className="header-actions">
            <button
              className="btn btn-ghost"
              onClick={onOpenConfig}
              disabled={isRunning}
            >
              ⚙ Configure Servers
            </button>
            <button
              className="btn btn-primary"
              onClick={onRun}
              disabled={isRunning}
            >
              {isRunning ? (
                <>
                  <span className="spinner" /> Running…
                </>
              ) : (
                "▶ Run Benchmark"
              )}
            </button>
          </div>
        </div>

        {/* Status bar */}
        {(isRunning || state.phase === "done") && (
          <div className="status-bar">
            <span
              className={`status-dot ${isRunning ? "status-dot--running" : "status-dot--done"}`}
            />
            <span>{PHASE_LABELS[state.phase]}</span>
            {duration && (
              <span className="status-duration">Completed in {duration}s</span>
            )}
          </div>
        )}
      </header>

      <main className="main">
        {/* ── Region cards ── */}
        <section className="regions-grid">
          {state.results.map((result) => (
            <RegionCard key={result.server.id} result={result} />
          ))}
        </section>

        {/* ── Comparison bars (only when we have data) ── */}
        {state.results.some((r) => r.latency) && (
          <section className="card comparison-section">
            <h2 className="section-title">Latency Comparison</h2>
            <div className="comparison-grid">
              {(["p50", "p95", "p99", "mean"] as const).map((metric) => (
                <ComparisonBar
                  key={metric}
                  label={metric === "mean" ? "Mean" : metric.toUpperCase()}
                  values={state.results.map((r) => ({
                    label: r.server.label,
                    value: r.latency ? r.latency[metric] : 0,
                    color: r.server.color,
                  }))}
                  format={formatMs}
                  unit="ms"
                />
              ))}
            </div>
          </section>
        )}

        {/* ── Throughput comparison ── */}
        {state.results.some((r) => r.throughput?.success) && (
          <section className="card comparison-section">
            <h2 className="section-title">Download Throughput (2 MB payload)</h2>
            <ComparisonBar
              label="Speed"
              values={state.results.map((r) => ({
                label: r.server.label,
                value: r.throughput?.mbps ?? 0,
                color: r.server.color,
              }))}
              format={formatMbps}
              unit="Mbps"
              higherIsBetter
            />
          </section>
        )}

        {/* ── Live latency chart ── */}
        {state.results.some((r) => r.pings.length > 0) && (
          <section className="card chart-section">
            <h2 className="section-title">Round-Trip Latency over Time</h2>
            <LatencyChart results={state.results} />
          </section>
        )}

        {/* ── Empty state ── */}
        {state.phase === "idle" && (
          <section className="empty-state">
            <div className="empty-icon">◎</div>
            <h2>No measurements yet</h2>
            <p>
              Configure your server endpoints and click{" "}
              <strong>Run Benchmark</strong> to start measuring latency and
              download speed from your location to each regional server.
            </p>
          </section>
        )}
      </main>

      <footer className="footer">
        <span>
          Measurements performed client-side from your browser to each server.
          Results reflect your network path, not server-to-server routing.
        </span>
      </footer>
    </div>
  );
}
