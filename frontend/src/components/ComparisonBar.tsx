interface Value {
  label: string;
  value: number;
  color: string;
}

interface Props {
  label: string;
  values: Value[];
  format: (v: number) => string;
  unit: string;
  higherIsBetter?: boolean;
}

export default function ComparisonBar({ label, values, format, higherIsBetter = false }: Props) {
  const max = Math.max(...values.map((v) => v.value), 0.001);
  const best = higherIsBetter
    ? Math.max(...values.map((v) => v.value))
    : Math.min(...values.map((v) => v.value));

  return (
    <div className="comparison-row">
      <div className="comparison-row__label">{label}</div>
      <div className="comparison-row__bars">
        {values.map((v) => {
          const isBest = v.value === best && v.value > 0;
          return (
            <div key={v.label} className="comparison-item">
              <div className="comparison-item__header">
                <span className="comparison-item__region">{v.label}</span>
                <span
                  className={`comparison-item__value ${isBest ? "comparison-item__value--best" : ""}`}
                >
                  {v.value > 0 ? format(v.value) : "—"}
                  {isBest && <span className="best-badge">best</span>}
                </span>
              </div>
              <div className="comparison-item__track">
                <div
                  className="comparison-item__fill"
                  style={{
                    width: `${(v.value / max) * 100}%`,
                    background: v.color,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
