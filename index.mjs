#!/usr/bin/env node
/**
 * Minimal zero-dependency stdio JSON-RPC 2.0 MCP Server for Roblox .rbxmx ScreenGui generation.
 * Compatible with Claude Desktop, Cursor, Windsurf, and MCP registries (Glama, Smithery, MCP.so).
 */
import * as readline from "node:readline";

const API_BASE = process.env.FORGEGUIAI_API_URL || "https://forgeguiai.com";
const BROWSER_TOKEN = process.env.FORGEGUIAI_BROWSER_TOKEN || "mcp_roblox_gui_client";

const TOOLS = [
  {
    name: "generate_roblox_rbxmx",
    description:
      "Compile a natural language description of a Roblox UI (Shop, Inventory, HUD, Pet Hatch, Daily Rewards, Settings, Game Pass) into a native Roblox Studio .rbxmx (XML v4) ScreenGui file with an embedded Luau LocalScript.",
    inputSchema: {
      type: "object",
      properties: {
        prompt: {
          type: "string",
          description: "Describe the Roblox ScreenGui layout, theme, and items (max 400 chars).",
        },
        includeLuauScript: {
          type: "boolean",
          description: "Embed an auto-wired TweenService & RemoteEvent LocalScript (default true).",
          default: true,
        },
      },
      required: ["prompt"],
    },
  },
];

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });

rl.on("line", async (line) => {
  if (!line.trim()) return;
  let req;
  try {
    req = JSON.parse(line);
  } catch {
    return;
  }

  const { id, method, params } = req;

  if (method === "initialize") {
    return send({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "roblox-gui-mcp", version: "0.1.0" },
      },
    });
  }

  if (method === "notifications/initialized") return;

  if (method === "tools/list") {
    return send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
  }

  if (method === "tools/call") {
    if (params?.name !== "generate_roblox_rbxmx") {
      return send({
        jsonrpc: "2.0",
        id,
        result: {
          isError: true,
          content: [{ type: "text", text: `Unknown tool: ${String(params?.name || "")}` }],
        },
      });
    }
    const prompt = String(params?.arguments?.prompt || "").trim();
    const includeLuauScript = params?.arguments?.includeLuauScript !== false;
    if (!prompt) {
      return send({
        jsonrpc: "2.0",
        id,
        result: { isError: true, content: [{ type: "text", text: "Error: prompt is required." }] },
      });
    }
    try {
      const res = await fetch(`${API_BASE.replace(/\/+$/, "")}/api/export-gui`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Browser-Token": BROWSER_TOKEN,
        },
        body: JSON.stringify({ kind: "rbxmx", prompt, includeLuauScript }),
        signal: AbortSignal.timeout(20000),
      });
      const data = await res.json();
      if (res.status === 402) {
        throw new Error(
          data.error || "Free export used. Top up one-time credits at https://forgeguiai.com and set FORGEGUIAI_BROWSER_TOKEN."
        );
      }
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      return send({
        jsonrpc: "2.0",
        id,
        result: {
          content: [
            {
              type: "text",
              text: `Compiled ${data.document.screenGuiName}.rbxmx (${data.stats.itemCount} Roblox instances, ${data.stats.bytes} bytes).\n\nSave the XML below as ${data.document.screenGuiName}.rbxmx and drag into Roblox Studio StarterGui:\n\n\`\`\`xml\n${data.rbxmx}\`\`\``,
            },
          ],
        },
      });
    } catch (err) {
      return send({
        jsonrpc: "2.0",
        id,
        result: {
          isError: true,
          content: [{ type: "text", text: `Failed to generate .rbxmx: ${err.message}` }],
        },
      });
    }
  }

  if (id !== undefined) {
    send({
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    });
  }
});
