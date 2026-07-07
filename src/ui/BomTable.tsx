import type { Bom } from "../core/types.js";

export function BomTable({ bom, budget }: { bom: Bom; budget: number }) {
  return (
    <div style={{ background: "#0F172A", borderRadius: 10, padding: 14, border: "1px solid #334155" }}>
      <h3 style={{ margin: "0 0 8px", color: "#CBD5E1" }}>5 · Bill of Materials</h3>
      <table style={{ width: "100%", fontSize: 13, borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ color: "#94A3B8", textAlign: "left" }}>
            <th style={th}>Item</th>
            <th style={th}>Qty</th>
            <th style={th}>Unit $</th>
            <th style={th}>Total $</th>
          </tr>
        </thead>
        <tbody>
          {bom.items.map((it, i) => (
            <tr key={i} style={{ color: "#E2E8F0" }}>
              <td style={td}>{it.name}</td>
              <td style={td}>{it.qty}</td>
              <td style={td}>{it.unitCostUsd}</td>
              <td style={td}>{it.totalUsd}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div style={{ marginTop: 10, fontSize: 14, color: bom.withinBudget ? "#4ADE80" : "#F87171" }}>
        Total: ${bom.totalUsd} / budget ${budget} — {bom.withinBudget ? "✓ within budget" : "✗ over budget"}
      </div>
    </div>
  );
}

const th: React.CSSProperties = { padding: "6px 8px", borderBottom: "1px solid #334155" };
const td: React.CSSProperties = { padding: "6px 8px", borderBottom: "1px solid #1E293B" };
