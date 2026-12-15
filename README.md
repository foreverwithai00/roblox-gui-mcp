# `roblox-gui-mcp`

Open-source, zero-dependency **Model Context Protocol (MCP)** stdio server for generating native, editable **Roblox Studio `.rbxmx` ScreenGui** files + Luau `LocalScript` controllers directly from **Cursor**, **Claude Desktop**, or any MCP-compatible IDE.

- **Website**: [ForgeGUI AI](https://forgeguiai.com) — independent AI Game UI & `.rbxmx` Generator (not affiliated with ForgeGUI or Roblox Corporation)
- **Repository**: [github.com/foreverwithai00/roblox-gui-mcp](https://github.com/foreverwithai00/roblox-gui-mcp)

## Quick Setup (Claude Desktop / Cursor)

Clone this repository or run directly with Node.js 20+:

```bash
git clone https://github.com/foreverwithai00/roblox-gui-mcp.git
cd roblox-gui-mcp
node --test ./test.mjs
```

Add the following entry to your `claude_desktop_config.json` or `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "roblox-gui-mcp": {
      "command": "node",
      "args": ["/path/to/roblox-gui-mcp/index.mjs"]
    }
  }
}
```

### Run Locally Against a Dev Server

Requires Node.js 20+. No API keys or secrets are stored in this package.

```bash
# Point to a local ForgeGUI AI instance (defaults to https://forgeguiai.com)
FORGEGUIAI_API_URL=http://localhost:3099 node ./index.mjs
```

### Run Package Tests

```bash
node --test ./test.mjs
```

## Available Tool

- `generate_roblox_rbxmx`: Takes a natural-language UI prompt (Shop, RPG Inventory, Simulator HUD, Pet Hatch, Daily Rewards, Settings, Game Pass Store) and optional `includeLuauScript` flag, returning valid Roblox XML v4 (`.rbxmx`) ready to drag into `StarterGui`.

## Glama MCP Server Listing

<a href="https://glama.ai/mcp/servers/foreverwithai00/roblox-gui-mcp">
  <img width="380" height="200" src="https://glama.ai/mcp/servers/foreverwithai00/roblox-gui-mcp/badge" alt="roblox-gui-mcp MCP server" />
</a>

Visit the [Glama MCP server listing](https://glama.ai/mcp/servers/foreverwithai00/roblox-gui-mcp) to:

- browse the server's tools and check its quality score
- test the server online using [MCP Inspector](https://glama.ai/mcp/inspector)

## License

MIT
