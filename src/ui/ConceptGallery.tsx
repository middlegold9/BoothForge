import type { DesignConcept } from "../core/types.js";

export function ConceptGallery({
  concepts,
  selectedId,
  onSelect,
}: {
  concepts: DesignConcept[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div>
      <h3 style={{ margin: "0 0 8px", color: "#CBD5E1" }}>2 · Choose a concept</h3>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        {concepts.map((c) => (
          <div
            key={c.id}
            onClick={() => onSelect(c.id)}
            style={{
              flex: 1,
              minWidth: 160,
              padding: 12,
              borderRadius: 10,
              cursor: "pointer",
              border: c.id === selectedId ? "2px solid #60A5FA" : "1px solid #334155",
              background: "#0F172A",
            }}
          >
            <div style={{ fontWeight: 600, color: "#E2E8F0" }}>{c.name}</div>
            <div style={{ fontSize: 12, color: "#94A3B8", margin: "4px 0" }}>{c.mood}</div>
            <div style={{ display: "flex", gap: 4 }}>
              {c.palette.map((p) => (
                <span key={p} style={{ width: 16, height: 16, borderRadius: 4, background: p, border: "1px solid #1E293B" }} />
              ))}
            </div>
            <div style={{ fontSize: 11, color: "#64748B", marginTop: 6 }}>H {c.heightM.toFixed(1)}m</div>
          </div>
        ))}
      </div>
    </div>
  );
}
