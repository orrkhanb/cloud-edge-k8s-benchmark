import type { RegionResult } from "../lib/types";
import { formatMs, formatMbps } from "../lib/stats";

interface Props {
  result: RegionResult;
}

const STATUS_BADGE: Record<string, string> = {
  idle: "Idle",
  running: "Measuring…",
  done: "Complete",
  error: "Error",
};

export default function RegionCard({ result }: Props) {
  const { server, info, latency, throughput, pings, status } = result;
  const successfulPings = pings.filter((p) => p.success).length;

  return (
    <div
      className={`card region-card region-card--${status}`}
      style={{ "--accent": server.color } as React.CSSProperties}
    >
      {/* Header */}
      <div className="region-card__header">
        <div>
          <div className="region-card__label">{server.label}</div>
          {info && (
            <div className="region-card__meta">
              {info.tier === "edge" ? "Edge node" : "Cloud node"} ·{" "}
              {info.region}
            </div>
          )}
        </div>
        <span className={`badge badge--${status}`}>{STATUS_BADGE[status]}</span>
      </div>

      {/* Error state */}
      {status === "error" && (
        <div className="region-card__error">
          <span>⚠</span> {result.error ?? "Connection failed"}
        </div>
      )}

      {/* Metrics grid */}
      <div className="metrics-grid">
        <Metric
          label="P50 Latency"
          value={latency ? formatMs(latency.p50) : "—"}
          sub={latency ? `p95: ${formatMs(latency.p95)}` : undefined}
          loading={status === "running" && !latency}
        />
        <Metric
          label="P99 Latency"
          value={latency ? formatMs(latency.p99) : "—"}
          sub={latency ? `jitter: ±${formatMs(latency.jitter)}` : undefined}
          loading={status === "running" && !latency}
        />
        <Metric
          label="Download Speed"
          value={throughput?.success ? formatMbps(throughput.mbps) : "—"}
          sub={
            throughput?.success
              ? `${throughput.elapsed_ms.toFixed(0)} ms elapsed`
              : undefined
          }
          loading={status === "running" && !throughput}
        />
        <Metric
          label="Packet Loss"
          value={
            pings.length > 0
              ? `${(((pings.length - successfulPings) / pings.length) * 100).toFixed(0)}%`
              : "—"
          }
          sub={
            pings.length > 0
              ? `${successfulPings}/${pings.length} probes`
              : undefined
          }
          loading={status === "running" && pings.length === 0}
        />
      </div>

      {/* Mini ping history */}
      {pings.length > 0 && (
        <div className="ping-sparkline">
          {pings.slice(-20).map((p, i) => (
            <PingBar key={i} ping={p} max={Math.max(...pings.map((x) => x.rtt_ms))} />
          ))}
        </div>
      )}
    </div>
  );
}

function Metric({
  label,
  value,
  sub,
  loading,
}: {
  label: string;
  value: string;
  sub?: string;
  loading?: boolean;
}) {
  return (
    <div className="metric">
      <div className="metric__label">{label}</div>
      <div className={`metric__value ${loading ? "metric__value--loading" : ""}`}>
        {loading ? <span className="skeleton" /> : value}
      </div>
      {sub && <div className="metric__sub">{sub}</div>}
    </div>
  );
}

function PingBar({ ping, max }: { ping: { rtt_ms: number; success: boolean }; max: number }) {
  if (!ping.success)
    return <div className="ping-bar ping-bar--failed" title="Failed" />;
  const pct = Math.max(4, (ping.rtt_ms / Math.max(max, 1)) * 100);
  return (
    <div
      className="ping-bar"
      style={{ height: `${pct}%` }}
      title={`${ping.rtt_ms.toFixed(1)} ms`}
    />
  );
}
