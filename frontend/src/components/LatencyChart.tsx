import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { Line } from "react-chartjs-2";
import type { RegionResult } from "../lib/types";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface Props {
  results: RegionResult[];
}

export default function LatencyChart({ results }: Props) {
  const maxLen = Math.max(...results.map((r) => r.pings.length));
  const labels = Array.from({ length: maxLen }, (_, i) => `#${i + 1}`);

  const datasets = results.map((r) => ({
    label: r.server.label,
    data: r.pings.map((p) => (p.success ? p.rtt_ms : null)),
    borderColor: r.server.color,
    backgroundColor: `${r.server.color}20`,
    pointRadius: 3,
    pointHoverRadius: 5,
    tension: 0.3,
    fill: false,
    spanGaps: false,
  }));

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 150 },
    scales: {
      x: {
        grid: { color: "rgba(255,255,255,0.06)" },
        ticks: { color: "#94a3b8", font: { family: "JetBrains Mono", size: 11 } },
      },
      y: {
        grid: { color: "rgba(255,255,255,0.06)" },
        ticks: {
          color: "#94a3b8",
          font: { family: "JetBrains Mono", size: 11 },
          callback: (v: number | string) => `${v} ms`,
        },
        title: {
          display: true,
          text: "RTT (ms)",
          color: "#64748b",
        },
      },
    },
    plugins: {
      legend: {
        labels: { color: "#cbd5e1", font: { family: "Inter", size: 13 } },
      },
      tooltip: {
        callbacks: {
          label: (ctx: { dataset: { label?: string }; parsed: { y: number | null } }) =>
            ctx.parsed.y !== null
              ? `${ctx.dataset.label}: ${ctx.parsed.y.toFixed(1)} ms`
              : `${ctx.dataset.label}: failed`,
        },
      },
    },
  };

  return (
    <div style={{ height: 280 }}>
      <Line data={{ labels, datasets }} options={options as never} />
    </div>
  );
}
