import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import http from "node:http";
import path from "node:path";
import readline from "node:readline";
import test from "node:test";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BIN_PATH = path.join(__dirname, "index.mjs");

test("roblox-gui-mcp handles initialize, tools/list, and tools/call end-to-end over stdio", async () => {
  const sampleXml = [
    `<roblox version="4">`,
    `  <Item class="ScreenGui" referent="RBX0001">`,
    `    <Properties><string name="Name">SciFiShopGui</string></Properties>`,
    `  </Item>`,
    `</roblox>`,
  ].join("\n");

  const server = http.createServer(async (req, res) => {
    if (req.method === "POST" && req.url === "/api/export-gui") {
      let body = "";
      for await (const chunk of req) body += chunk;
      const parsed = JSON.parse(body);
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          ok: true,
          document: { screenGuiName: "SciFiShopGui", prompt: parsed.prompt },
          rbxmx: sampleXml,
          stats: { itemCount: 1, bytes: Buffer.byteLength(sampleXml, "utf8") },
        })
      );
      return;
    }
    res.writeHead(404);
    res.end();
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const child = spawn(process.execPath, [BIN_PATH], {
    env: { ...process.env, FORGEGUIAI_API_URL: baseUrl },
    stdio: ["pipe", "pipe", "pipe"],
  });

  const rl = readline.createInterface({ input: child.stdout });
  const nextMessage = () =>
    new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("MCP stdio timeout")), 5000);
      rl.once("line", (line) => {
        clearTimeout(timer);
        resolve(JSON.parse(line));
      });
    });

  try {
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }) + "\n");
    const initRes = await nextMessage();
    assert.equal(initRes.id, 1);
    assert.equal(initRes.result.serverInfo.name, "roblox-gui-mcp");

    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }) + "\n");
    const listRes = await nextMessage();
    assert.equal(listRes.id, 2);
    assert.equal(listRes.result.tools[0].name, "generate_roblox_rbxmx");

    child.stdin.write(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: {
          name: "generate_roblox_rbxmx",
          arguments: { prompt: "Sci-fi shop GUI with buy buttons", includeLuauScript: true },
        },
      }) + "\n"
    );
    const callRes = await nextMessage();
    assert.equal(callRes.id, 3);
    assert.notEqual(callRes.result.isError, true);
    const text = callRes.result.content[0].text;
    assert.match(text, /SciFiShopGui\.rbxmx/);
    assert.match(text, /<roblox version="4">/);
  } finally {
    rl.close();
    child.kill();
    await new Promise((resolve) => server.close(resolve));
  }
});
