import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
export function BriefForm({ loading, onSubmit, }) {
    const [text, setText] = useState("We need a 3x3m booth at Canton Fair, budget $6000, modern minimal style, goal: lead generation and brand awareness.");
    return (_jsxs("div", { style: form, children: [_jsx("h3", { style: { margin: "0 0 8px", color: "#CBD5E1" }, children: "1 \u00B7 Describe your booth brief" }), _jsx("textarea", { style: ta, rows: 4, value: text, onChange: (e) => setText(e.target.value), placeholder: "e.g. 3x3m booth at Canton Fair, budget $6000, modern, goal leads" }), _jsx("button", { style: { ...btn, ...primary }, disabled: loading, onClick: () => onSubmit(text, []), children: loading ? "Generating…" : "⚡ Generate concepts" })] }));
}
const form = { padding: 24, maxWidth: 900 };
const ta = {
    width: "100%",
    padding: 10,
    borderRadius: 8,
    border: "1px solid #334155",
    background: "#0F172A",
    color: "#E2E8F0",
    fontSize: 14,
    boxSizing: "border-box",
};
const btn = { marginTop: 10, padding: "10px 16px", borderRadius: 8, border: "1px solid #334155", background: "#1E293B", color: "#E2E8F0", cursor: "pointer" };
const primary = { background: "#2563EB", borderColor: "#2563EB" };
