import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
export function ConceptGallery({ concepts, selectedId, onSelect, }) {
    return (_jsxs("div", { children: [_jsx("h3", { style: { margin: "0 0 8px", color: "#CBD5E1" }, children: "2 \u00B7 Choose a concept" }), _jsx("div", { style: { display: "flex", gap: 12, flexWrap: "wrap" }, children: concepts.map((c) => (_jsxs("div", { onClick: () => onSelect(c.id), style: {
                        flex: 1,
                        minWidth: 160,
                        padding: 12,
                        borderRadius: 10,
                        cursor: "pointer",
                        border: c.id === selectedId ? "2px solid #60A5FA" : "1px solid #334155",
                        background: "#0F172A",
                    }, children: [_jsx("div", { style: { fontWeight: 600, color: "#E2E8F0" }, children: c.name }), _jsx("div", { style: { fontSize: 12, color: "#94A3B8", margin: "4px 0" }, children: c.mood }), _jsx("div", { style: { display: "flex", gap: 4 }, children: c.palette.map((p) => (_jsx("span", { style: { width: 16, height: 16, borderRadius: 4, background: p, border: "1px solid #1E293B" } }, p))) }), _jsxs("div", { style: { fontSize: 11, color: "#64748B", marginTop: 6 }, children: ["H ", c.heightM.toFixed(1), "m"] })] }, c.id))) })] }));
}
