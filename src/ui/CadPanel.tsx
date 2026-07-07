import { useState } from "react";
import type { OrchestrateResult } from "../agent/orchestrator.js";

/** Designer-grade CAD delivery: download DXF/DWG/GLB/pack, import existing DXF. */
export function CadPanel({ result }: { result: OrchestrateResult }) {
  const [importInfo, setImportInfo] = useState<string | null>(null);
  const [dimInfo, setDimInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [lastDxf, setLastDxf] = useState<string | null>(null);

  const body = () => ({
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ text: `Booth at ${result.brief.showName}`, conceptId: result.selected.id }),
  });

  async function download(kind: "dxf" | "dwg" | "glb" | "pack") {
    setBusy(kind);
    try {
      if (kind === "dxf") {
        const res = await fetch("/api/dxf", body());
        const text = await res.text();
        setLastDxf(text);
        triggerDownload(text, "boothforge.dxf", "application/dxf");
      } else if (kind === "dwg") {
        const res = await fetch("/api/dwg", body());
        const buf = await res.arrayBuffer();
        triggerDownload(new Blob([buf], { type: "application/acad" }), "boothforge.dwg", "application/acad");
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
      setLastDxf(dxf);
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

  async function runAutoDimension() {
    setBusy("dim");
    try {
      const dxf = lastDxf ?? (await (await fetch("/api/dxf", body())).text());
      const res = await fetch("/api/auto-dimension", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ dxf }),
      });
      const data = await res.json();
      if (data.error) {
        setDimInfo(`⚠ ${data.error}`);
      } else {
        const lines = data.dimensions.map((d: any) => `  ${d.label} (${d.layer}/${d.kind})`).join("\n");
        setDimInfo(`✓ Auto-dimensioned ${data.count} annotation(s):\n${lines}`);
      }
    } catch (e) {
      setDimInfo(`⚠ ${(e as Error).message}`);
    } finally {
      setBusy(null);
    }
  }

  async function applyConstraint(type: "align-left" | "align-front" | "equal-spacing" | "min-gap") {
    setBusy(`c-${type}`);
    try {
      const res = await fetch("/api/constraints", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ concept: result.selected, constraints: [{ type, value: [300] }] }),
      });
      const data = await res.json();
      if (data.error) setDimInfo(`⚠ ${data.error}`);
      else setDimInfo(`✓ Applied constraint "${type}". Rationale: ${data.rationale}`);
    } catch (e) {
      setDimInfo(`⚠ ${(e as Error).message}`);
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
        <button style={btn} disabled={!!busy} onClick={() => download("dwg")}>
          {busy === "dwg" ? "…" : "⬇ DWG (binary)"}
        </button>
        <button style={btn} disabled={!!busy} onClick={() => download("glb")}>
          {busy === "glb" ? "…" : "⬇ glTF 3D"}
        </button>
        <button style={{ ...btn, ...primary }} disabled={!!busy} onClick={() => download("pack")}>
          {busy === "pack" ? "…" : "⬇ Manufacturing Pack"}
        </button>
      </div>
      <div style={{ marginTop: 10, display: "flex", gap: 8, flexWrap: "wrap" }}>
        <label style={{ ...btn, display: "inline-block", cursor: "pointer" }}>
          ⬆ Import DXF (venue shell)
          <input
            type="file"
            accept=".dxf"
            style={{ display: "none" }}
            onChange={(e) => e.target.files?.[0] && onImport(e.target.files[0])}
          />
        </label>
        <button style={btn} disabled={!!busy} onClick={runAutoDimension}>
          {busy === "dim" ? "…" : "📐 Auto-Dimension"}
        </button>
      </div>
      <div style={{ marginTop: 8, display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button style={btn} disabled={!!busy} onClick={() => applyConstraint("align-left")}>
          {busy === "c-align-left" ? "…" : "⇤ Align Left"}
        </button>
        <button style={btn} disabled={!!busy} onClick={() => applyConstraint("align-front")}>
          {busy === "c-align-front" ? "…" : "⇥ Align Front"}
        </button>
        <button style={btn} disabled={!!busy} onClick={() => applyConstraint("equal-spacing")}>
          {busy === "c-equal-spacing" ? "…" : "↔ Equal Spacing"}
        </button>
        <button style={btn} disabled={!!busy} onClick={() => applyConstraint("min-gap")}>
          {busy === "c-min-gap" ? "…" : "␣ Min Gap"}
        </button>
      </div>
      {importInfo && <div style={{ marginTop: 8, fontSize: 12, color: "#94A3B8", whiteSpace: "pre-wrap" }}>{importInfo}</div>}
      {dimInfo && <div style={{ marginTop: 8, fontSize: 12, color: "#94A3B8", whiteSpace: "pre-wrap" }}>{dimInfo}</div>}
    </div>
  );
}

function triggerDownload(content: Blob | string, filename: string, mime: string) {
  const blob = typeof content === "string" ? new Blob([content], { type: mime }) : content;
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
