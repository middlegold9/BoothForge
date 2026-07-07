import { useState } from "react";
import type { OrchestrateResult } from "../agent/orchestrator.js";

/** Designer-grade CAD delivery: download DXF/GLB/pack, import existing DXF. */
export function CadPanel({ result }: { result: OrchestrateResult }) {
  const [importInfo, setImportInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const body = () => ({
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ text: `Booth at ${result.brief.showName}`, conceptId: result.selected.id }),
  });

  async function download(kind: "dxf" | "glb" | "pack") {
    setBusy(kind);
    try {
      if (kind === "dxf") {
        const res = await fetch("/api/dxf", body());
        const text = await res.text();
        triggerDownload(text, "boothforge.dxf", "application/dxf");
      } else if (kind === "glb") {
        const res = await fetch("/api/glb", body());
        const json = await res.json();
        triggerDownload(JSON.stringify(json, null, 2), "boothforge.gltf", "model/gltf+json");
      } else {
        const res = await fetch("/api/pack", body());
        const pack = await res.json();
        triggerDownload(
          `=== DXF ===\n${pack.dxf}\n\n=== NOTES ===\n${pack.notes}`,
          "boothforge-manufacturing-pack.txt",
          "text/plain",
        );
      }
    } finally {
      setBusy(null);
    }
  }

  async function onImport(file: File) {
    setBusy("import");
    try {
      const dxf = await file.text();
      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ dxf }),
      });
      const cad = await res.json();
      if (cad.error) {
        setImportInfo(`⚠ ${cad.error}`);
      } else {
        const zones = cad.polylines.length;
        setImportInfo(
          `✓ Imported ${zones} polyline(s). Bounding box: ${(cad.bbox.w * 1000).toFixed(0)} × ${(cad.bbox.d * 1000).toFixed(0)} mm. Place your concept on this shell and re-export.`,
        );
      }
    } catch (e) {
      setImportInfo(`⚠ ${(e as Error).message}`);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div style={box}>
      <h3 style={{ margin: "0 0 8px", color: "#CBD5E1" }}>6 · CAD Delivery (designer-grade)</h3>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button style={btn} disabled={!!busy} onClick={() => download("dxf")}>
          {busy === "dxf" ? "…" : "⬇ DXF (AutoCAD/中望)"}
        </button>
        <button style={btn} disabled={!!busy} onClick={() => download("glb")}>
          {busy === "glb" ? "…" : "⬇ glTF 3D"}
        </button>
        <button style={{ ...btn, ...primary }} disabled={!!busy} onClick={() => download("pack")}>
          {busy === "pack" ? "…" : "⬇ Manufacturing Pack"}
        </button>
      </div>
      <div style={{ marginTop: 10 }}>
        <label style={{ ...btn, display: "inline-block", cursor: "pointer" }}>
          ⬆ Import DXF (venue shell)
          <input
            type="file"
            accept=".dxf"
            style={{ display: "none" }}
            onChange={(e) => e.target.files?.[0] && onImport(e.target.files[0])}
          />
        </label>
      </div>
      {importInfo && <div style={{ marginTop: 8, fontSize: 12, color: "#94A3B8" }}>{importInfo}</div>}
    </div>
  );
}

function triggerDownload(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const box: React.CSSProperties = { background: "#0F172A", borderRadius: 10, padding: 14, border: "1px solid #334155" };
const btn: React.CSSProperties = { padding: "8px 12px", borderRadius: 6, border: "1px solid #334155", background: "#1E293B", color: "#E2E8F0", cursor: "pointer", fontSize: 13 };
const primary: React.CSSProperties = { background: "#2563EB", borderColor: "#2563EB" };
