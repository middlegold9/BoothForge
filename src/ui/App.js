import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { BriefForm } from "./BriefForm.js";
import { ConceptGallery } from "./ConceptGallery.js";
import { Preview3D } from "./Preview3D.js";
import { CompliancePanel } from "./CompliancePanel.js";
import { BomTable } from "./BomTable.js";
import { CadPanel } from "./CadPanel.js";
export function App() {
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [revision, setRevision] = useState("");
    const [shareUrl, setShareUrl] = useState(null);
    async function runDesign(text, refs, conceptId, rev) {
        setLoading(true);
        setError(null);
        try {
            const res = await fetch("/api/design", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ text, refs, conceptId, revision: rev }),
            });
            if (!res.ok)
                throw new Error((await res.json()).error ?? "design failed");
            setResult(await res.json());
        }
        catch (e) {
            setError(e.message);
        }
        finally {
            setLoading(false);
        }
    }
    async function onShare() {
        if (!result)
            return;
        const res = await fetch("/api/share", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ text: `Booth at ${result.brief.showName}`, refs: result.brief.refs }),
        });
        const { shareId } = await res.json();
        setShareUrl(`${location.origin}/api/share/${shareId}`);
    }
    return (_jsxs("div", { style: styles.app, children: [_jsxs("header", { style: styles.header, children: [_jsx("h1", { style: styles.logo, children: "\u26A1 BoothForge" }), _jsx("span", { style: styles.tagline, children: "AI-native studio for trade-show booths & overseas storefronts" })] }), _jsx(BriefForm, { loading: loading, onSubmit: (text, refs) => {
                    setShareUrl(null);
                    runDesign(text, refs);
                } }), error && _jsxs("div", { style: styles.error, children: ["\u26A0 ", error] }), result && (_jsxs("main", { style: styles.main, children: [_jsxs("section", { style: styles.col, children: [_jsx(ConceptGallery, { concepts: result.concepts, selectedId: result.selected.id, onSelect: (id) => runDesign("", result.brief.refs, id) }), _jsxs("div", { style: styles.revise, children: [_jsx("input", { style: styles.input, placeholder: 'Revise e.g. "make it more open, use blue"', value: revision, onChange: (e) => setRevision(e.target.value) }), _jsx("button", { style: styles.btn, onClick: () => runDesign("", result.brief.refs, result.selected.id, revision), children: "Apply revision" })] }), _jsx(CompliancePanel, { violations: result.compliance }), _jsx(BomTable, { bom: result.bom, budget: result.brief.budgetUsd }), _jsx(CadPanel, { result: result }), _jsx("button", { style: { ...styles.btn, ...styles.primary }, onClick: onShare, children: "\uD83D\uDD17 Generate shareable link" }), shareUrl && (_jsx("a", { href: shareUrl, target: "_blank", rel: "noreferrer", style: styles.share, children: shareUrl }))] }), _jsxs("section", { style: styles.col, children: [_jsxs("h3", { style: styles.h3, children: ["3D Preview \u2014 ", result.selected.name] }), _jsx(Preview3D, { sceneSpec: result.sceneSpec }), _jsx("h3", { style: styles.h3, children: "2D Floor Plan" }), _jsx("div", { style: styles.svgBox, dangerouslySetInnerHTML: { __html: result.svg } })] })] }))] }));
}
const styles = {
    app: { fontFamily: "system-ui, sans-serif", margin: 0, background: "#0B1120", color: "#E2E8F0", minHeight: "100vh" },
    header: { display: "flex", alignItems: "baseline", gap: 12, padding: "18px 28px", borderBottom: "1px solid #1E293B" },
    logo: { margin: 0, fontSize: 22, color: "#60A5FA" },
    tagline: { color: "#94A3B8", fontSize: 13 },
    main: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, padding: 24 },
    col: { display: "flex", flexDirection: "column", gap: 16 },
    h3: { margin: "4px 0", color: "#CBD5E1" },
    revise: { display: "flex", gap: 8 },
    input: { flex: 1, padding: 8, borderRadius: 6, border: "1px solid #334155", background: "#0F172A", color: "#E2E8F0" },
    btn: { padding: "8px 14px", borderRadius: 6, border: "1px solid #334155", background: "#1E293B", color: "#E2E8F0", cursor: "pointer" },
    primary: { background: "#2563EB", borderColor: "#2563EB" },
    error: { margin: 12, padding: 10, background: "#7F1D1D", borderRadius: 6 },
    svgBox: { background: "#F8FAFC", borderRadius: 8, padding: 8 },
    share: { color: "#60A5FA", fontSize: 13, wordBreak: "break-all" },
};
