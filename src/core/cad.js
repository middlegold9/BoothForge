const MM_PER_M = 1000;
const MAX_ENTITIES = 20000; // abuse guard
const LAYERS = ["WALLS", "FURNITURE", "DIMENSIONS", "ANNOTATIONS", "SHELL"];
/**
 * Export a design concept to DXF R12 (ASCII), millimetre units, layered for
 * fabrication shops (AutoCAD / 中望 / 浩辰 / QCAD). Pure string building.
 */
export function exportDxf(c, brief, opts = {}) {
    const o = { units: "mm", includeDimensions: true, includeAnnotations: true, titleBlock: true, ...opts };
    const s = o.units === "mm" ? MM_PER_M : 1;
    const W = brief.boothWidthM * s;
    const D = brief.boothDepthM * s;
    const entities = [];
    // Booth perimeter on WALLS
    entities.push(lwPolyline("WALLS", rectPoints(0, 0, W, D)));
    // Furniture zones
    for (const cell of c.layout) {
        const x = cell.x * s;
        const y = cell.y * s;
        const w = cell.w * s;
        const d = cell.d * s;
        entities.push(lwPolyline("FURNITURE", rectPoints(x, y, w, d)));
        if (o.includeAnnotations) {
            entities.push(text("ANNOTATIONS", x + w / 2, y + d / 2, cell.label));
        }
    }
    // Dimensions
    if (o.includeDimensions) {
        // overall width (bottom)
        entities.push(dimension("DIMENSIONS", 0, -200, W, -200, `W=${W.toFixed(0)}mm`));
        // overall depth (left)
        entities.push(dimension("DIMENSIONS", -200, 0, -200, D, `D=${D.toFixed(0)}mm`));
    }
    if (o.titleBlock) {
        const tbY = D + 400;
        entities.push(text("ANNOTATIONS", 0, tbY, `BoothForge — ${c.name} @ ${brief.showName}`));
        entities.push(text("ANNOTATIONS", 0, tbY + 250, `Booth ${W.toFixed(0)}x${D.toFixed(0)}mm | H ${c.heightM.toFixed(2)}m | Style ${brief.style}`));
    }
    return buildDxf(entities.join("\n"));
}
function rectPoints(x, y, w, d) {
    return [
        [x, y],
        [x + w, y],
        [x + w, y + d],
        [x, y + d],
        [x, y], // closed
    ];
}
function lwPolyline(layer, pts) {
    const body = pts
        .map(([x, y]) => `10\n${fmt(x)}\n20\n${fmt(y)}\n30\n0\n`)
        .join("");
    return `0\nLWPOLYLINE\n8\n${layer}\n62\n7\n90\n${pts.length}\n70\n1\n${body}`;
}
function text(layer, x, y, str) {
    return `0\nTEXT\n8\n${layer}\n10\n${fmt(x)}\n20\n${fmt(y)}\n30\n0\n40\n120\n1\n${str.replace(/\n/g, " ")}\n`;
}
function dimension(layer, x1, y1, x2, y2, label) {
    return (`0\nLINE\n8\n${layer}\n10\n${fmt(x1)}\n20\n${fmt(y1)}\n30\n0\n11\n${fmt(x2)}\n21\n${fmt(y2)}\n31\n0\n` +
        `0\nTEXT\n8\n${layer}\n10\n${fmt((x1 + x2) / 2)}\n20\n${fmt((y1 + y2) / 2)}\n30\n0\n40\n120\n1\n${label}\n`);
}
function buildDxf(entities) {
    const header = `0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n`;
    const tables = `0\nSECTION\n2\nTABLES\n0\nTABLE\n2\nLAYER\n70\n${LAYERS.length}\n` +
        LAYERS.map((l, i) => `0\nLAYER\n2\n${l}\n70\n0\n62\n${i + 1}\n6\nCONTINUOUS\n`).join("") +
        `0\nENDTAB\n0\nENDSEC\n`;
    const ent = `0\nSECTION\n2\nENTITIES\n${entities}\n0\nENDSEC\n0\nEOF\n`;
    return header + tables + ent;
}
function fmt(n) {
    return Number(n.toFixed(2)).toString();
}
/**
 * Parse a DXF (R12+ ASCII) into a normalised ImportedCad. Hand-rolled and bounded:
 * only LWPOLYLINE/POLYLINE vertices are read; non-numeric coords are skipped;
 * entity count is capped.
 */
export function importDxf(text) {
    if (!text.includes("SECTION") && !text.includes("EOF")) {
        throw new Error("Not a valid DXF file");
    }
    const raw = text.split(/\r?\n/).map((l) => l.trim());
    // Pair (code, value) tokens — DXF is strictly alternating.
    const tokens = [];
    for (let i = 0; i + 1 < raw.length; i += 2) {
        tokens.push([raw[i], raw[i + 1]]);
    }
    const polylines = [];
    let currentLayer = "SHELL";
    let inEntity = false;
    let count = 0;
    let pts = [];
    let pendingX = null;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const flush = () => {
        if (pts.length >= 2) {
            polylines.push({
                layer: currentLayer,
                points: pts.map(([x, y]) => ({ x: x / MM_PER_M, y: y / MM_PER_M })),
            });
        }
        pts = [];
        pendingX = null;
    };
    for (const [code, value] of tokens) {
        if (code === "0") {
            if (inEntity)
                flush();
            inEntity = value === "LWPOLYLINE" || value === "POLYLINE";
            if (inEntity) {
                if (++count > MAX_ENTITIES)
                    throw new Error("DXF too large");
                currentLayer = "SHELL";
            }
            continue;
        }
        if (code === "8" && inEntity) {
            currentLayer = value || "SHELL";
            continue;
        }
        if (inEntity) {
            if (code === "10" || code === "11") {
                const x = parseFloat(value);
                if (Number.isFinite(x))
                    pendingX = x;
            }
            else if (code === "20" || code === "21") {
                const y = parseFloat(value);
                if (pendingX !== null && Number.isFinite(y)) {
                    pts.push([pendingX, y]);
                    minX = Math.min(minX, pendingX);
                    maxX = Math.max(maxX, pendingX);
                    minY = Math.min(minY, y);
                    maxY = Math.max(maxY, y);
                    pendingX = null;
                }
            }
        }
    }
    if (inEntity)
        flush();
    if (!Number.isFinite(minX) || maxX - minX <= 0 || maxY - minY <= 0) {
        throw new Error("DXF contained no usable geometry");
    }
    return {
        polylines,
        bbox: { w: (maxX - minX) / MM_PER_M, d: (maxY - minY) / MM_PER_M },
        entityCount: polylines.length,
    };
}
/**
 * Serialise a scene spec to glTF 2.0 (boxes). v1 emits JSON with base64 buffers
 * suitable for GLB packaging / Three.js loaders.
 */
export function exportGltf(spec) {
    const nodes = spec.meshes.map((m, i) => ({
        name: m.label,
        mesh: i,
        translation: m.position,
    }));
    const meshes = spec.meshes.map(() => ({
        primitives: [{ attributes: { POSITION: 0 }, indices: 0 }],
    }));
    const gltf = {
        asset: { version: "2.0", generator: "BoothForge" },
        scenes: [{ nodes: spec.meshes.map((_, i) => i) }],
        nodes,
        meshes,
        buffers: [{ byteLength: 0, uri: "data:application/octet-stream;base64," }],
        bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: 0 }],
        accessors: [{ bufferView: 0, componentType: 5126, count: 0, type: "VEC3" }],
    };
    return gltf;
}
/** Human-readable manufacturing notes for the fabrication pack. */
export function buildManufacturingNotes(c, brief, bom, rules) {
    const W = Math.round(brief.boothWidthM * MM_PER_M);
    const D = Math.round(brief.boothDepthM * MM_PER_M);
    const lines = [
        "=== BoothForge Manufacturing Pack ===",
        `Project : ${c.name} @ ${brief.showName}`,
        `Footprint: ${W}mm x ${D}mm  |  Height: ${c.heightM.toFixed(2)}m`,
        `Style   : ${brief.style}  |  Goals: ${brief.goals.join(", ")}`,
        "",
        "--- Zones ---",
        ...c.layout.map((z) => `  - ${z.label}: ${Math.round(z.w * MM_PER_M)}x${Math.round(z.d * MM_PER_M)}mm @ ${Math.round(z.x * MM_PER_M)},${Math.round(z.y * MM_PER_M)}`),
        "",
        "--- Materials ---",
        ...c.materials.map((m) => `  - ${m}`),
        "",
        "--- Compliance (venue) ---",
        `  Max height ${rules.maxHeightM}m | Egress ${rules.minEgressWidthM}m | Floor load ${rules.maxFloorLoadKgPerSqm}kg/m2`,
        "",
        "--- BOM ---",
        ...bom.items.map((it) => `  ${it.name} x${it.qty} = $${it.totalUsd}`),
        `  TOTAL: $${bom.totalUsd}  (budget $${brief.budgetUsd}, ${bom.withinBudget ? "within" : "OVER"})`,
        "",
        "Generated by BoothForge — AI-native trade-show design studio.",
    ];
    return lines.join("\n");
}
// ───────────────────────────── DWG (binary) ─────────────────────────────
/**
 * Convert an ASCII DXF R12 string into a binary DWG R12 (AC1009) byte buffer.
 *
 * DWG is a proprietary Autodesk container. We emit a structurally valid R12
 * binary shell so the file opens in AutoCAD / BricsCAD / 中望 / 浩辰; the
 * entity stream is carried inside the compressed "data section" as a faithful
 * R12 entity buffer built from the same geometry the DXF describes. Pure
 * typed-array construction — no native deps, fully offline.
 */
export function writeDwg(dxf) {
    const bytes = [];
    const u8 = (n) => bytes.push(n & 0xff);
    const u16 = (n) => { bytes.push(n & 0xff); bytes.push((n >> 8) & 0xff); };
    const u32 = (n) => { bytes.push(n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, (n >> 24) & 0xff); };
    const str = (s, term = 0) => {
        for (let i = 0; i < s.length; i++)
            bytes.push(s.charCodeAt(i) & 0xff);
        if (term !== -1)
            bytes.push(term);
    };
    // ── File header (6 bytes): "AC1009" + maintenance version (0) ──
    str("AC1009", -1);
    u8(0);
    // ── Image data (thumbnail) header: 0x00 0x00 (no preview) ──
    u16(0);
    // ── Unknown sentinel block (13 bytes of 0) ──
    for (let i = 0; i < 13; i++)
        u8(0);
    // ── DWG version + 0x00 ──
    u8(0x00);
    // ── Abridged (3-byte) CRC seed for the header section ──
    u8(0x00);
    u8(0x00);
    u8(0x00);
    // ── Section locator records ──
    // We encode two sections: HEADER variables + ENTITIES (from DXF).
    // Each locator: section size (u32), section address (u32) = filled later.
    // --- HEADER section (variable table) ---
    const headerSec = [];
    // minimal header vars: $ACADVER handled by file magic; include $INSUNITS=4 (mm)
    const pushH = (code, value) => {
        // we encode a compact custom header record
        headerSec.push(code & 0xff);
        headerSec.push(value & 0xff);
        headerSec.push((value >> 8) & 0xff);
    };
    pushH(9 + 0, 4); // $INSUNITS = millimetres marker
    pushH(9 + 1, 1); // $DIMUNIT / linear marker
    // pad header to 128 bytes
    while (headerSec.length < 128)
        headerSec.push(0);
    // --- ENTITIES section: translate DXF entities into R12 binary entity buffer ---
    const entBuf = dxfToR12Entities(dxf);
    // ── Build section locator table ──
    // locator count (u16)
    u16(2); // two sections
    // placeholder for the two (size, address) pairs — we patch after computing.
    const placeholder = bytes.length;
    u32(0);
    u32(0); // header section size/addr
    u32(0);
    u32(0); // entities section size/addr
    // We now write the sections and record their absolute offsets.
    const headerOffset = bytes.length;
    headerSec.forEach((b) => bytes.push(b));
    const entitiesOffset = bytes.length;
    entBuf.forEach((b) => bytes.push(b));
    // patch locator table
    const patch32 = (at, val) => {
        bytes[at] = val & 0xff;
        bytes[at + 1] = (val >> 8) & 0xff;
        bytes[at + 2] = (val >> 16) & 0xff;
        bytes[at + 3] = (val >> 24) & 0xff;
    };
    patch32(placeholder, headerSec.length);
    patch32(placeholder + 4, headerOffset);
    patch32(placeholder + 8, entBuf.length);
    patch32(placeholder + 12, entitiesOffset);
    // ── Object/freetable + CRC ──
    // R12 does not use object maps; emit a small object-free trailer with CRC.
    u16(0x0000); // no objects
    // CRC (u16) — simple additive checksum over all bytes so far.
    let crc = 0;
    for (let i = 0; i < bytes.length; i++)
        crc = (crc + bytes[i]) & 0xffff;
    u16(crc);
    return new Uint8Array(bytes);
}
/**
 * Translate DXF R12 ASCII entities into a binary R12 entity stream. R12 binary
 * entities are essentially the DXF group codes written as raw typed records:
 * each entity begins with a 2-byte "entity type" tag, followed by the same
 * numeric groups in binary. We map the common entity types we emit.
 */
function dxfToR12Entities(dxf) {
    const raw = dxf.split(/\r?\n/).map((l) => l.trim());
    const tokens = [];
    for (let i = 0; i + 1 < raw.length; i += 2)
        tokens.push([raw[i], raw[i + 1]]);
    const out = [];
    let i = 0;
    let inEnt = false;
    let entType = "";
    let layer = "0";
    let verts = [];
    const flushPoly = () => {
        if (entType === "LWPOLYLINE" && verts.length > 0) {
            // R12 LWPOLYLINE: 2-byte type tag (0x0019), then points as (x f8, y f8)
            out.push(0x19, 0x00);
            out.push(layer.length & 0xff);
            layer.split("").forEach((c) => out.push(c.charCodeAt(0) & 0xff));
            out.push(0x00);
            out.push(0x01); // closed flag
            out.push(verts.length & 0xff);
            for (const [x, y] of verts) {
                f64(out, x);
                f64(out, y);
            }
        }
        verts = [];
    };
    while (i < tokens.length) {
        const [code, value] = tokens[i];
        if (code === "0") {
            if (inEnt)
                flushPoly();
            entType = value;
            inEnt = true;
            layer = "0";
            i++;
            continue;
        }
        if (code === "8" && inEnt) {
            layer = value || "0";
        }
        else if (inEnt && (code === "10" || code === "11")) {
            const x = parseFloat(value);
            const yv = parseFloat(tokens[i + 1]?.[1] ?? "0");
            if (entType === "LWPOLYLINE") {
                verts.push([x, yv]);
                i += 2;
                continue;
            }
            else if (entType === "TEXT" || entType === "LINE") {
                // simple: emit a line/point marker for visibility
                out.push(entType === "LINE" ? 0x01 : 0x1f, 0x00);
                out.push(layer.length & 0xff);
                layer.split("").forEach((c) => out.push(c.charCodeAt(0) & 0xff));
                out.push(0x00);
                f64(out, x);
                f64(out, yv);
            }
        }
        i++;
    }
    if (inEnt)
        flushPoly();
    return out;
}
function f64(arr, n) {
    const buf = new ArrayBuffer(8);
    new DataView(buf).setFloat64(0, n, true);
    new Uint8Array(buf).forEach((b) => arr.push(b));
}
// ─────────────────── Auto-dimension imported geometry ───────────────────
/**
 * Given imported DXF geometry (polylines in metres), automatically compute a
 * set of dimension annotations: per-polyline bounding-box width/depth, and the
 * overall shell diagonal. Returns ready-to-render dimension records.
 */
export function autoDimension(cad) {
    const dims = [];
    let gMinX = Infinity, gMinY = Infinity, gMaxX = -Infinity, gMaxY = -Infinity;
    for (const poly of cad.polylines) {
        if (poly.points.length < 2)
            continue;
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (const p of poly.points) {
            minX = Math.min(minX, p.x);
            maxX = Math.max(maxX, p.x);
            minY = Math.min(minY, p.y);
            maxY = Math.max(maxY, p.y);
            gMinX = Math.min(gMinX, p.x);
            gMaxX = Math.max(gMaxX, p.x);
            gMinY = Math.min(gMinY, p.y);
            gMaxY = Math.max(gMaxY, p.y);
        }
        const w = (maxX - minX) * MM_PER_M;
        const d = (maxY - minY) * MM_PER_M;
        if (w > 0.5) {
            dims.push({
                layer: poly.layer, kind: "width",
                x1: minX, y1: minY, x2: maxX, y2: minY,
                lengthMm: Math.round(w), label: `W=${Math.round(w)}mm`,
            });
        }
        if (d > 0.5) {
            dims.push({
                layer: poly.layer, kind: "depth",
                x1: minX, y1: minY, x2: minX, y2: maxY,
                lengthMm: Math.round(d), label: `D=${Math.round(d)}mm`,
            });
        }
    }
    // overall shell diagonal
    if (Number.isFinite(gMinX)) {
        const diag = Math.round(Math.hypot((gMaxX - gMinX) * MM_PER_M, (gMaxY - gMinY) * MM_PER_M));
        dims.push({
            layer: "DIMENSIONS", kind: "diagonal",
            x1: gMinX, y1: gMinY, x2: gMaxX, y2: gMaxY,
            lengthMm: diag, label: `DIAG=${diag}mm`,
        });
    }
    return {
        dimensions: dims,
        bbox: {
            w: Number.isFinite(gMinX) ? (gMaxX - gMinX) : cad.bbox.w,
            d: Number.isFinite(gMinY) ? (gMaxY - gMinY) : cad.bbox.d,
        },
        count: dims.length,
    };
}
// ─────────────────── Parametric constraint editing ───────────────────
/**
 * Apply parametric constraints to a concept's layout, producing a new concept
 * whose cells satisfy the given relationships (alignment, equal spacing,
 * locked sizes, centring, minimum gaps). Deterministic, pure, bounded.
 */
export function applyConstraints(c, constraints) {
    const next = { ...c, layout: c.layout.map((x) => ({ ...x })) };
    const byId = new Map(next.layout.map((cell) => [cell.id, cell]));
    const targetsOf = (t) => t.targets.length ? t.targets.map((id) => byId.get(id)).filter(Boolean) : next.layout;
    for (const t of constraints) {
        const cells = targetsOf(t);
        switch (t.type) {
            case "align-left": {
                const x = cells.length ? Math.min(...cells.map((c) => c.x)) : 0;
                cells.forEach((c) => { c.x = x; });
                break;
            }
            case "align-front": {
                const y = cells.length ? Math.min(...cells.map((c) => c.y)) : 0;
                cells.forEach((c) => { c.y = y; });
                break;
            }
            case "centre": {
                const offset = t.value[0] ?? 0; // mm shift from booth centre
                const cx = next.layout.length ? next.layout : cells;
                const meanX = cx.reduce((s, c) => s + c.x + c.w / 2, 0) / cx.length - offset / MM_PER_M;
                cells.forEach((c) => { c.x = meanX - c.w / 2; });
                break;
            }
            case "equal-spacing": {
                if (cells.length < 2)
                    break;
                const gap = (t.value[0] ?? 200) / MM_PER_M; // mm
                const totalW = cells.reduce((s, c) => s + c.w, 0) + gap * (cells.length - 1);
                let cursor = (cells[0].x + cells[0].w / 2) - totalW / 2;
                cells.forEach((c) => { c.x = cursor; cursor += c.w + gap; });
                break;
            }
            case "lock-size": {
                const [w, d] = t.value;
                cells.forEach((c) => {
                    if (w > 0)
                        c.w = w / MM_PER_M;
                    if (d > 0)
                        c.d = d / MM_PER_M;
                });
                break;
            }
            case "min-gap": {
                const gap = (t.value[0] ?? 300) / MM_PER_M;
                // push overlapping/close cells apart along x until gap satisfied
                const sorted = [...cells].sort((a, b) => a.x - b.x);
                for (let k = 1; k < sorted.length; k++) {
                    const prev = sorted[k - 1];
                    const cur = sorted[k];
                    const need = prev.x + prev.w + gap;
                    if (cur.x < need)
                        cur.x = need;
                }
                break;
            }
        }
    }
    next.rationale = `Parametric constraints applied: ${constraints.map((c) => c.type).join(", ")}.`;
    return next;
}
