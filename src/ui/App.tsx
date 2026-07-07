import { useState } from "react";
import { BriefForm } from "./BriefForm.js";
import { ConceptGallery } from "./ConceptGallery.js";
import { Preview3D } from "./Preview3D.js";
import { CompliancePanel } from "./CompliancePanel.js";
import { BomTable } from "./BomTable.js";
import { CadPanel } from "./CadPanel.js";
import type { OrchestrateResult } from "../agent/orchestrator.js";

export function App() {
  const [result, setResult] = useState<OrchestrateResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState("");
  const [shareUrl, setShareUrl] = useState<string | null>(null);

  async function runDesign(text: string, refs: { name: string }[], conceptId?: string, rev?: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/design", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text, refs, conceptId, revision: rev }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "design failed");
      setResult(await res.json());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function onShare() {
    if (!result) return;
    const res = await fetch("/api/share", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: `Booth at ${result.brief.showName}`, refs: result.brief.refs }),
    });
    const { shareId } = await res.json();
    setShareUrl(`${location.origin}/api/share/${shareId}`);
  }

  return (
    <div style={styles.app}>
      <header style={styles.header}>
        <h1 style={styles.logo}>⚡ BoothForge</h1>
        <span style={styles.tagline}>AI-native studio for trade-show booths & overseas storefronts</span>
      </header>

      <BriefForm
        loading={loading}
        onSubmit={(text, refs) => {
          setShareUrl(null);
          runDesign(text, refs);
        }}
      />

      {error && <div style={styles.error}>⚠ {error}</div>}

      {result && (
        <main style={styles.main}>
          <section style={styles.col}>
            <ConceptGallery
              concepts={result.concepts}
              selectedId={result.selected.id}
              onSelect={(id) => runDesign("", result.brief.refs, id)}
            />
            <div style={styles.revise}>
              <input
                style={styles.input}
                placeholder='Revise e.g. "make it more open, use blue"'
                value={revision}
                onChange={(e) => setRevision(e.target.value)}
              />
              <button style={styles.btn} onClick={() => runDesign("", result.brief.refs, result.selected.id, revision)}>
                Apply revision
              </button>
            </div>
            <CompliancePanel violations={result.compliance} />
            <BomTable bom={result.bom} budget={result.brief.budgetUsd} />
            <CadPanel result={result} />
            <button style={{ ...styles.btn, ...styles.primary }} onClick={onShare}>
              🔗 Generate shareable link
            </button>
            {shareUrl && (
              <a href={shareUrl} target="_blank" rel="noreferrer" style={styles.share}>
                {shareUrl}
              </a>
            )}
          </section>

          <section style={styles.col}>
            <h3 style={styles.h3}>3D Preview — {result.selected.name}</h3>
            <Preview3D sceneSpec={result.sceneSpec} />
            <h3 style={styles.h3}>2D Floor Plan</h3>
            <div style={styles.svgBox} dangerouslySetInnerHTML={{ __html: result.svg }} />
          </section>
        </main>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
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
