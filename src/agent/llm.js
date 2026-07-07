class MockLLM {
    async complete(prompt) {
        // Deterministic hash-based "reasoning" text.
        let h = 0;
        for (let i = 0; i < prompt.length; i++)
            h = (h * 31 + prompt.charCodeAt(i)) % 100000;
        return `AI reasoning (mock ${h}): analysed brief and produced a layout respecting footprint, egress and budget constraints.`;
    }
}
class RealLLM {
    key;
    constructor(key) {
        this.key = key;
    }
    async complete(prompt) {
        // Integration point: call your provider (e.g. OpenAI/Claude) here.
        // Key is env-only; never logged.
        if (!this.key)
            throw new Error("LLM key missing");
        // Placeholder: swap with real fetch() to provider API.
        return `AI reasoning: ${prompt.slice(0, 80)}...`;
    }
}
export function createLLM() {
    const key = process.env.BOOTHFORGE_LLM_KEY;
    return key ? new RealLLM(key) : new MockLLM();
}
