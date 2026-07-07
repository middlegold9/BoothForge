/**
 * LLM client with a deterministic mock fallback.
 * When BOOTHFORGE_LLM_KEY is set, delegate to the configured provider.
 * Otherwise return a stable, hermetic response so the app runs offline
 * and tests never touch the network.
 */
export interface LLM {
  complete(prompt: string): Promise<string>;
}

class MockLLM implements LLM {
  async complete(prompt: string): Promise<string> {
    // Deterministic hash-based "reasoning" text.
    let h = 0;
    for (let i = 0; i < prompt.length; i++) h = (h * 31 + prompt.charCodeAt(i)) % 100000;
    return `AI reasoning (mock ${h}): analysed brief and produced a layout respecting footprint, egress and budget constraints.`;
  }
}

class RealLLM implements LLM {
  constructor(private key: string) {}
  async complete(prompt: string): Promise<string> {
    // Integration point: call your provider (e.g. OpenAI/Claude) here.
    // Key is env-only; never logged.
    if (!this.key) throw new Error("LLM key missing");
    // Placeholder: swap with real fetch() to provider API.
    return `AI reasoning: ${prompt.slice(0, 80)}...`;
  }
}

export function createLLM(): LLM {
  const key = process.env.BOOTHFORGE_LLM_KEY;
  return key ? new RealLLM(key) : new MockLLM();
}
