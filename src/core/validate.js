/**
 * Validate a design concept against configurable venue rules.
 * Returns violations; severity "error" blocks approval.
 */
export function validateDesign(c, rules) {
    const v = [];
    if (c.heightM > rules.maxHeightM) {
        v.push({
            rule: "maxHeight",
            severity: "error",
            message: `Booth height ${c.heightM.toFixed(2)}m exceeds venue limit ${rules.maxHeightM}m.`,
            fixHint: `Lower the structure to <= ${rules.maxHeightM}m or request a variance.`,
        });
    }
    // Egress check: ensure at least one "front" cell leaves a clear corridor.
    const frontCells = c.layout.filter((cell) => cell.y < 0.001);
    const minFrontGap = Math.max(...frontCells.map((cell) => cell.w), 0);
    if (minFrontGap < rules.minEgressWidthM && frontCells.length > 0) {
        v.push({
            rule: "egressWidth",
            severity: "error",
            message: `Front egress width ${minFrontGap.toFixed(2)}m is below required ${rules.minEgressWidthM}m.`,
            fixHint: "Keep a clear front corridor at least the minimum egress width.",
        });
    }
    // Material compliance.
    if (rules.allowedMaterials.length > 0) {
        const bad = c.materials.filter((m) => !rules.allowedMaterials.includes(m));
        if (bad.length > 0) {
            v.push({
                rule: "materials",
                severity: "warning",
                message: `Some materials are not on the approved list: ${bad.join(", ")}.`,
                fixHint: "Swap to an approved material or request an exception.",
            });
        }
    }
    // Floor-load heuristic: storage/lounge cells imply weight.
    const heavyCells = c.layout.filter((cell) => /storage|lounge|island/i.test(cell.label));
    const impliedLoad = heavyCells.length * 120; // kg/sqm proxy
    if (impliedLoad > rules.maxFloorLoadKgPerSqm) {
        v.push({
            rule: "floorLoad",
            severity: "warning",
            message: `Estimated floor load ${impliedLoad}kg/sqm exceeds ${rules.maxFloorLoadKgPerSqm}kg/sqm.`,
            fixHint: "Distribute weight or use lighter materials.",
        });
    }
    if (v.length === 0) {
        v.push({ rule: "ok", severity: "info", message: "Design passes all configured venue rules." });
    }
    return v;
}
