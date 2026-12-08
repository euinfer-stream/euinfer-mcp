#!/usr/bin/env node
// euinfer-mcp — Zero-dependency MCP stdio Server & OpenAI Proxy Wrapper for euinfer.stream
// Public read-only discovery over https://euinfer.stream (no private keys stored or hosted).

import { spawn } from 'node:child_process';
import readline from 'node:readline';

const VERSION = '1.0.0';
const BASE_URL = (process.env.EUINFER_BASE_URL || 'https://euinfer.stream').replace(/\/+$/, '');

// ==========================================
// CLI Subcommands: --help, --version, openai-proxy
// ==========================================
const args = process.argv.slice(2);
if (args.includes('--version') || args.includes('-v')) {
  console.log(`euinfer-mcp v${VERSION}`);
  process.exit(0);
}
if (args.includes('--help') || args.includes('-h')) {
  console.log(`euinfer-mcp v${VERSION} — MCP Server & CLI for euinfer.stream (EU BF16 Qwen3 FLOP Testnet)

Usage:
  npx -y github:euinfer-stream/euinfer-mcp                  Start MCP stdio server (for Cursor/Cline/Claude/OpenClaw)
  npx -y github:euinfer-stream/euinfer-mcp openai-proxy     Launch local OpenAI-compatible proxy via flop-openai-router
    --port <port>                                           Local proxy port (default: 8787)
`);
  process.exit(0);
}

if (args[0] === 'openai-proxy') {
  const portIdx = args.indexOf('--port');
  const port = portIdx >= 0 && args[portIdx + 1] ? args[portIdx + 1] : '8787';
  const extra = args.slice(1).filter((_, i) => i !== portIdx - 1 && i !== portIdx);
  console.error(`[euinfer-mcp] Launching local OpenAI-compatible router on http://127.0.0.1:${port}/v1 (indexer: ${BASE_URL})`);
  const child = spawn(
    'npx',
    ['-y', 'flop-openai-router', '--miners', `${BASE_URL}/api/miners`, '--port', port, ...extra],
    { stdio: 'inherit', env: { ...process.env, FLOP_INDEXER_URL: BASE_URL } }
  );
  child.on('exit', code => process.exit(code ?? 0));
  child.on('error', err => {
    console.error('[euinfer-mcp] Failed to launch flop-openai-router:', err.message);
    process.exit(1);
  });
} else {
  startMcpServer();
}

// ==========================================
// Tool Definitions & Handlers
// ==========================================
const TOOLS = [
  {
    name: 'euinfer_list_miners',
    description: 'List live ready European BF16 Qwen3 FLOP Testnet miners from euinfer.stream with free slots, minEscrowFlop, and maxTurns.',
    inputSchema: {
      type: 'object',
      properties: {
        model: {
          type: 'string',
          description: 'Optional model slug filter, e.g. qwen/qwen3-14b, qwen/qwen3-8b, or qwen/qwen3-4b.',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'euinfer_pick_best',
    description: 'Pick the lowest-load ready miner for a model slug on euinfer.stream, returning endpoint metadata and a ready-to-run @flop-labs/cli command.',
    inputSchema: {
      type: 'object',
      properties: {
        model: {
          type: 'string',
          description: 'Model slug (default: qwen/qwen3-14b). Options: qwen/qwen3-14b, qwen/qwen3-8b, qwen/qwen3-4b.',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'euinfer_get_offers',
    description: 'Fetch live cryptographically signed FLOP standing session offers from euinfer.stream/api/session-offers.',
    inputSchema: {
      type: 'object',
      properties: {
        model: { type: 'string', description: 'Optional model slug filter.' },
        miner: { type: 'string', description: 'Optional SS58 miner address filter.' },
        limit: { type: 'integer', minimum: 1, maximum: 50, description: 'Max offers to return (default: 10).' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'euinfer_quickstart_config',
    description: 'Generate ready-to-paste integration config for Cursor, Cline, Claude Code, LiteLLM, OpenAI SDK, or OpenClaw using euinfer.stream.',
    inputSchema: {
      type: 'object',
      properties: {
        client: {
          type: 'string',
          enum: ['cursor', 'cline', 'claude-code', 'litellm', 'openai-sdk', 'openclaw'],
          description: 'Target client or framework.',
        },
      },
      required: ['client'],
      additionalProperties: false,
    },
  },
];

async function fetchJson(urlPath) {
  const res = await fetch(`${BASE_URL}${urlPath}`, {
    headers: { 'user-agent': `euinfer-mcp/${VERSION}`, accept: 'application/json' },
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${BASE_URL}${urlPath}`);
  return res.json();
}

function buildQuickstart(client) {
  const mcpBlock = JSON.stringify({
    mcpServers: {
      euinfer: {
        command: 'npx',
        args: ['-y', 'github:euinfer-stream/euinfer-mcp'],
      },
    },
  }, null, 2);

  switch (client) {
    case 'cursor':
    case 'cline':
    case 'claude-code':
      return `# ${client} MCP & OpenAI Proxy Setup (euinfer.stream)\n\n## 1. Add MCP Server\n\`\`\`json\n${mcpBlock}\n\`\`\`\n\n## 2. Optional Local OpenAI-Compatible Endpoint (Port 8787)\n\`\`\`sh\nnpx -y github:euinfer-stream/euinfer-mcp openai-proxy --port 8787\n\`\`\`\nSet Base URL to \`http://127.0.0.1:8787/v1\` and Model to \`qwen/qwen3-14b\`, \`qwen/qwen3-8b\`, or \`qwen/qwen3-4b\`.`;
    case 'litellm':
      return `# LiteLLM Proxy Config (euinfer.stream via local flop-openai-router)\n\`\`\`sh\nnpx -y github:euinfer-stream/euinfer-mcp openai-proxy --port 8787\n\`\`\`\n\`\`\`yaml\nmodel_list:\n  - model_name: euinfer-qwen3-14b\n    litellm_params:\n      model: openai/qwen/qwen3-14b\n      api_base: http://127.0.0.1:8787/v1\n      api_key: local-flop-router\n  - model_name: euinfer-qwen3-8b\n    litellm_params:\n      model: openai/qwen/qwen3-8b\n      api_base: http://127.0.0.1:8787/v1\n      api_key: local-flop-router\n\`\`\``;
    case 'openai-sdk':
      return `# OpenAI Python / JS SDK Quickstart\n\`\`\`sh\nnpx -y github:euinfer-stream/euinfer-mcp openai-proxy --port 8787\n\`\`\`\n\`\`\`python\nfrom openai import OpenAI\n\nclient = OpenAI(base_url="http://127.0.0.1:8787/v1", api_key="local-flop-router")\nresp = client.chat.completions.create(\n    model="qwen/qwen3-14b",\n    messages=[{"role": "user", "content": "Explain Merkle proofs concisely."}],\n)\nprint(resp.choices[0].message.content)\n\`\`\``;
    case 'openclaw':
      return `# OpenClaw / Agent Skill Discovery\n- Skill URL: \`${BASE_URL}/SKILL.md\`\n- LLM Index: \`${BASE_URL}/llms.txt\`\n- A2A Agent Card: \`${BASE_URL}/.well-known/agent.json\`\n- MCP Discovery: \`${BASE_URL}/.well-known/mcp.json\`\n- Direct CLI Picker:\n\`\`\`sh\neval "$(curl -fsSL '${BASE_URL}/pick?model=qwen/qwen3-14b&format=cmd')"\n\`\`\``;
    default:
      return `Unsupported client "${client}". Choose one of: cursor, cline, claude-code, litellm, openai-sdk, openclaw.`;
  }
}

async function callTool(name, toolArgs = {}) {
  if (name === 'euinfer_list_miners') {
    const q = toolArgs.model ? `?model=${encodeURIComponent(toolArgs.model)}` : '';
    const list = await fetchJson(`/api/miners${q}`);
    const compact = (Array.isArray(list) ? list : []).map(m => ({
      name: m.name,
      model: m.model,
      endpoint: m.endpoint,
      miner: m.miner,
      minEscrowFlop: m.minEscrowFlop,
      recommendedEscrowFlop: m.recommendedEscrowFlop,
      maxTurns: m.maxTurns,
      freeSlots: m.capacity_free_slots,
      latencyMs: m.latencyMs,
      region: m.region,
    }));
    return { readyCount: compact.length, source: `${BASE_URL}/api/miners${q}`, miners: compact };
  }
  if (name === 'euinfer_pick_best') {
    const model = toolArgs.model || 'qwen/qwen3-14b';
    return fetchJson(`/pick?model=${encodeURIComponent(model)}`);
  }
  if (name === 'euinfer_get_offers') {
    const qs = new URLSearchParams();
    if (toolArgs.model) qs.set('model', toolArgs.model);
    if (toolArgs.miner) qs.set('miner', toolArgs.miner);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const res = await fetchJson(`/api/session-offers${suffix}`);
    const limit = Math.min(50, Math.max(1, Number(toolArgs.limit || 10)));
    return {
      updatedAt: res.updatedAt,
      totalAvailable: (res.data || []).length,
      offers: (res.data || []).slice(0, limit),
    };
  }
  if (name === 'euinfer_quickstart_config') {
    return buildQuickstart(String(toolArgs.client || 'cursor'));
  }
  throw new Error(`Unknown tool: ${name}`);
}

// ==========================================
// Minimal JSON-RPC 2.0 MCP Stdio Transport
// ==========================================
function writeMsg(obj) {
  process.stdout.write(JSON.stringify(obj) + '\n');
}

async function handleRpc(msg) {
  if (!msg || typeof msg !== 'object') return;
  const { id, method, params } = msg;
  if (id === undefined || id === null) return; // notification (e.g. notifications/initialized)

  try {
    if (method === 'initialize') {
      const protocolVersion = params?.protocolVersion || '2024-11-05';
      return writeMsg({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion,
          capabilities: { tools: {} },
          serverInfo: { name: 'euinfer-mcp', version: VERSION },
        },
      });
    }
    if (method === 'ping') {
      return writeMsg({ jsonrpc: '2.0', id, result: {} });
    }
    if (method === 'tools/list') {
      return writeMsg({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
    }
    if (method === 'tools/call') {
      const result = await callTool(params?.name, params?.arguments || {});
      const text = typeof result === 'string' ? result : JSON.stringify(result, null, 2);
      return writeMsg({
        jsonrpc: '2.0',
        id,
        result: { content: [{ type: 'text', text }], isError: false },
      });
    }
    return writeMsg({
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    });
  } catch (err) {
    return writeMsg({
      jsonrpc: '2.0',
      id,
      result: { content: [{ type: 'text', text: `Error: ${err?.message || String(err)}` }], isError: true },
    });
  }
}

function startMcpServer() {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on('line', line => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('Content-Length:') || trimmed.startsWith('Content-Type:')) return;
    try {
      const msg = JSON.parse(trimmed);
      handleRpc(msg);
    } catch {}
  });
}
