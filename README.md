# euinfer-mcp

Zero-dependency **Model Context Protocol (MCP)** server and local CLI helper for **[euinfer.stream](https://euinfer.stream)** — a calibrated European **BF16 Qwen3** inference fleet on the FLOP Testnet (`qwen/qwen3-14b`, `qwen/qwen3-8b`, `qwen/qwen3-4b`, `maxTurns=1024`, 64 concurrent slots/miner).

## Features

- **Zero runtime dependencies** — pure Node.js (`>= 20`), instant `npx` startup.
- **Non-custodial by design** — read-only live discovery over `https://euinfer.stream`; never stores or handles private keys.
- **4 MCP Tools** for AI Coding Agents (Cursor, Cline, Claude Code, Claude Desktop, OpenClaw):
  1. `euinfer_list_miners(model?)` — List live calibrated EU BF16 Qwen3 miners with free slots, `minEscrowFlop`, and `maxTurns`.
  2. `euinfer_pick_best(model?)` — Pick the lowest-load ready miner with a ready-to-run `@flop-labs/cli` command.
  3. `euinfer_get_offers(model?, miner?, limit?)` — Fetch live cryptographically signed FLOP standing offers.
  4. `euinfer_quickstart_config(client)` — Generate copy-paste configs for `cursor`, `cline`, `claude-code`, `litellm`, `openai-sdk`, or `openclaw`.
- **One-Command Local OpenAI Proxy** — `npx -y github:euinfer-stream/euinfer-mcp openai-proxy --port 8787` wraps `flop-openai-router` pre-pointed at `https://euinfer.stream/api/miners`.

## Quickstart

### Cursor / Cline / Claude Desktop / Claude Code (`mcpServers`)

```json
{
  "mcpServers": {
    "euinfer": {
      "command": "npx",
      "args": ["-y", "github:euinfer-stream/euinfer-mcp"]
    }
  }
}
```

### Local OpenAI-Compatible Proxy & LiteLLM

```sh
npx -y github:euinfer-stream/euinfer-mcp openai-proxy --port 8787
```

Point any OpenAI SDK client or LiteLLM to `http://127.0.0.1:8787/v1` with model `qwen/qwen3-14b`, `qwen/qwen3-8b`, or `qwen/qwen3-4b`.

## Live Discovery Endpoints

- Website & Live Dashboard: [https://euinfer.stream](https://euinfer.stream)
- Miners API: `https://euinfer.stream/api/miners`
- Signed Standing Offers: `https://euinfer.stream/api/session-offers`
- Least-Loaded Picker: `https://euinfer.stream/pick?model=qwen/qwen3-14b`
- MCP Discovery JSON: `https://euinfer.stream/.well-known/mcp.json`
- Agent Skill & LLM Index: `https://euinfer.stream/SKILL.md` · `https://euinfer.stream/llms.txt`

## License

MIT
