import { useState } from "react";
import type { ServerConfig } from "../lib/types";

interface Props {
  servers: ServerConfig[];
  onSave: (updated: ServerConfig[]) => void;
  onClose: () => void;
}

export default function ServerConfigModal({ servers, onSave, onClose }: Props) {
  const [draft, setDraft] = useState<ServerConfig[]>(
    servers.map((s) => ({ ...s }))
  );

  const update = (id: string, field: keyof ServerConfig, value: string) => {
    setDraft((prev) =>
      prev.map((s) => (s.id === id ? { ...s, [field]: value } : s))
    );
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__header">
          <h2>Server Configuration</h2>
          <button className="modal__close" onClick={onClose}>✕</button>
        </div>

        <p className="modal__hint">
          Enter the base URLs of your benchmark service deployments. Each server
          should run the same Docker image with different <code>REGION</code> and{" "}
          <code>DEPLOYMENT_TIER</code> environment variables.
        </p>

        {draft.map((server) => (
          <div key={server.id} className="config-server">
            <div className="config-server__dot" style={{ background: server.color }} />
            <div className="config-server__fields">
              <label>
                Label
                <input
                  value={server.label}
                  onChange={(e) => update(server.id, "label", e.target.value)}
                  placeholder="EU — Frankfurt"
                />
              </label>
              <label>
                Server URL
                <input
                  value={server.url}
                  onChange={(e) => update(server.id, "url", e.target.value)}
                  placeholder="https://eu.yourdomain.com"
                />
              </label>
              <label>
                Color
                <input
                  type="color"
                  value={server.color}
                  onChange={(e) => update(server.id, "color", e.target.value)}
                  className="color-input"
                />
              </label>
            </div>
          </div>
        ))}

        <div className="modal__actions">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={() => onSave(draft)}>
            Save & Apply
          </button>
        </div>
      </div>
    </div>
  );
}
