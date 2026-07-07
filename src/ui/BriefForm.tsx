import { useState } from "react";

export function BriefForm({
  loading,
  onSubmit,
}: {
  loading: boolean;
  onSubmit: (text: string, refs: { name: string }[]) => void;
}) {
  const [text, setText] = useState(
    "We need a 3x3m booth at Canton Fair, budget $6000, modern minimal style, goal: lead generation and brand awareness.",
  );

  return (
    <div style={form}>
      <h3 style={{ margin: "0 0 8px", color: "#CBD5E1" }}>1 · Describe your booth brief</h3>
      <textarea
        style={ta}
        rows={4}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="e.g. 3x3m booth at Canton Fair, budget $6000, modern, goal leads"
      />
      <button style={{ ...btn, ...primary }} disabled={loading} onClick={() => onSubmit(text, [])}>
        {loading ? "Generating…" : "⚡ Generate concepts"}
      </button>
    </div>
  );
}

const form: React.CSSProperties = { padding: 24, maxWidth: 900 };
const ta: React.CSSProperties = {
  width: "100%",
  padding: 10,
  borderRadius: 8,
  border: "1px solid #334155",
  background: "#0F172A",
  color: "#E2E8F0",
  fontSize: 14,
  boxSizing: "border-box",
};
const btn: React.CSSProperties = { marginTop: 10, padding: "10px 16px", borderRadius: 8, border: "1px solid #334155", background: "#1E293B", color: "#E2E8F0", cursor: "pointer" };
const primary: React.CSSProperties = { background: "#2563EB", borderColor: "#2563EB" };
