import type { Violation } from "../core/types.js";

export function CompliancePanel({ violations }: { violations: Violation[] }) {
  const errors = violations.filter((v) => v.severity === "error").length;
  return (
    <div style={{ background: "#0F172A", borderRadius: 10, padding: 14, border: "1px solid #334155" }}>
      <h3 style={{ margin: "0 0 8px", color: "#CBD5E1" }}>4 · Compliance & venue rules</h3>
      {errors === 0 ? (
        <div style={{ color: "#4ADE80", fontSize: 13 }}>✓ No blocking violations</div>
      ) : (
        <div style={{ color: "#F87171", fontSize: 13 }}>✗ {errors} blocking violation(s)</div>
      )}
      <ul style={{ margin: "8px 0 0", paddingLeft: 18, fontSize: 13, color: "#CBD5E1" }}>
        {violations.map((v, i) => (
          <li key={i} style={{ color: v.severity === "error" ? "#F87171" : v.severity === "warning" ? "#FBBF24" : "#94A3B8" }}>
            <b>{v.rule}</b>: {v.message}
            {v.fixHint && <span style={{ color: "#64748B" }}> — {v.fixHint}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
