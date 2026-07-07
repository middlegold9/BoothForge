import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
/** Designer-grade CAD delivery: download DXF/DWG/GLB/pack, import existing DXF. */
export function CadPanel({ result }) {
    const [importInfo, setImportInfo] = useState(null);
    const [dimInfo, setDimInfo] = useState(null);
    const [busy, setBusy] = useState(null);
    const [lastDxf, setLastDxf] = useState(null);
    const body = () => ({
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: `Booth at ${result.brief.showName}`, conceptId: result.selected.id }),
    });
    async function download(kind) {
        setBusy(kind);
        try {
            if (kind === "dxf") {
                const res = await fetch("/api/dxf", body());
                const text = await res.text();
                setLastDxf(text);
                triggerDownload(text, "boothforge.dxf", "application/dxf");
            }
            else if (kind === "dwg") {
                const res = await fetch("/api/dwg", body());
                const buf = await res.arrayBuffer();
                triggerDownload(new Blob([buf], { type: "application/acad" }), "boothforge.dwg", "application/acad");
            }
            else if (kind === "glb") {
                const res = await fetch("/api/glb", body());
                const json = await res.json();
                triggerDownload(JSON.stringify(json, null, 2), "boothforge.gltf", "model/gltf+json");
            }
            else {
                const res = await fetch("/api/pack", body());
                const pack = await res.json();
                triggerDownload(`=== DXF ===\n${pack.dxf}\n\n=== NOTES ===\n${pack.notes}`, "boothforge-manufacturing-pack.txt", "text/plain");
            }
        }
        finally {
            setBusy(null);
        }
    }
    async function onImport(file) {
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
            }
            else {
                const zones = cad.polylines.length;
                setImportInfo(`✓ Imported ${zones} polyline(s). Bounding box: ${(cad.bbox.w * 1000).toFixed(0)} × ${(cad.bbox.d * 1000).toFixed(0)} mm. Place your concept on this shell and re-export.`);
            }
        }
        catch (e) {
            setImportInfo(`⚠ ${e.message}`);
        }
        finally {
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
            }
            else {
                const lines = data.dimensions.map((d) => `  ${d.label} (${d.layer}/${d.kind})`).join("\n");
                setDimInfo(`✓ Auto-dimensioned ${data.count} annotation(s):\n${lines}`);
            }
        }
        catch (e) {
            setDimInfo(`⚠ ${e.message}`);
        }
        finally {
            setBusy(null);
        }
    }
    async function applyConstraint(type) {
        setBusy(`c-${type}`);
        try {
            const res = await fetch("/api/constraints", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ concept: result.selected, constraints: [{ type, value: [300] }] }),
            });
            const data = await res.json();
            if (data.error)
                setDimInfo(`⚠ ${data.error}`);
            else
                setDimInfo(`✓ Applied constraint "${type}". Rationale: ${data.rationale}`);
        }
        catch (e) {
            setDimInfo(`⚠ ${e.message}`);
        }
        finally {
            setBusy(null);
        }
    }
    return (_jsxs("div", { style: box, children: [_jsx("h3", { style: { margin: "0 0 8px", color: "#CBD5E1" }, children: "6 \u00B7 CAD Delivery (designer-grade)" }), _jsxs("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: [_jsx("button", { style: btn, disabled: !!busy, onClick: () => download("dxf"), children: busy === "dxf" ? "…" : "⬇ DXF (AutoCAD/中望)" }), _jsx("button", { style: btn, disabled: !!busy, onClick: () => download("dwg"), children: busy === "dwg" ? "…" : "⬇ DWG (binary)" }), _jsx("button", { style: btn, disabled: !!busy, onClick: () => download("glb"), children: busy === "glb" ? "…" : "⬇ glTF 3D" }), _jsx("button", { style: { ...btn, ...primary }, disabled: !!busy, onClick: () => download("pack"), children: busy === "pack" ? "…" : "⬇ Manufacturing Pack" })] }), _jsxs("div", { style: { marginTop: 10, display: "flex", gap: 8, flexWrap: "wrap" }, children: [_jsxs("label", { style: { ...btn, display: "inline-block", cursor: "pointer" }, children: ["\u2B06 Import DXF (venue shell)", _jsx("input", { type: "file", accept: ".dxf", style: { display: "none" }, onChange: (e) => e.target.files?.[0] && onImport(e.target.files[0]) })] }), _jsx("button", { style: btn, disabled: !!busy, onClick: runAutoDimension, children: busy === "dim" ? "…" : "📐 Auto-Dimension" })] }), _jsxs("div", { style: { marginTop: 8, display: "flex", gap: 8, flexWrap: "wrap" }, children: [_jsx("button", { style: btn, disabled: !!busy, onClick: () => applyConstraint("align-left"), children: busy === "c-align-left" ? "…" : "⇤ Align Left" }), _jsx("button", { style: btn, disabled: !!busy, onClick: () => applyConstraint("align-front"), children: busy === "c-align-front" ? "…" : "⇥ Align Front" }), _jsx("button", { style: btn, disabled: !!busy, onClick: () => applyConstraint("equal-spacing"), children: busy === "c-equal-spacing" ? "…" : "↔ Equal Spacing" }), _jsx("button", { style: btn, disabled: !!busy, onClick: () => applyConstraint("min-gap"), children: busy === "c-min-gap" ? "…" : "␣ Min Gap" })] }), importInfo && _jsx("div", { style: { marginTop: 8, fontSize: 12, color: "#94A3B8", whiteSpace: "pre-wrap" }, children: importInfo }), dimInfo && _jsx("div", { style: { marginTop: 8, fontSize: 12, color: "#94A3B8", whiteSpace: "pre-wrap" }, children: dimInfo })] }));
}
function triggerDownload(content, filename, mime) {
    const blob = typeof content === "string" ? new Blob([content], { type: mime }) : content;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}
const box = { background: "#0F172A", borderRadius: 10, padding: 14, border: "1px solid #334155" };
const btn = { padding: "8px 12px", borderRadius: 6, border: "1px solid #334155", background: "#1E293B", color: "#E2E8F0", cursor: "pointer", fontSize: 13 };
const primary = { background: "#2563EB", borderColor: "#2563EB" };
