import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import test from "node:test";
import { APIS, callRapidApi } from "../src/client.js";

test("callRapidApi returns helpful free subscription links when RAPIDAPI_KEY is missing", async () => {
  const res = await callRapidApi("steam", "/v1/steam/search", { query: "wukong" }, { env: {} });
  assert.equal(res.ok, false);
  assert.equal(res.error, "MISSING_RAPIDAPI_KEY");
  assert.equal(res.subscribeFreeUrl, APIS.steam.hubUrl);
  assert.equal(res.fullSnapshotDatasetUrl, APIS.steam.datasetUrl);
});

test("callRapidApi sends exact RapidAPI host and key headers", async () => {
  let seenUrl = "";
  let seenHeaders = {};
  const mockFetch = async (url, opts) => {
    seenUrl = url;
    seenHeaders = opts.headers;
    return new Response(JSON.stringify({ ok: true, count: 1 }), { status: 200 });
  };
  const res = await callRapidApi(
    "hongguo",
    "/v1/hongguo/ranks",
    { rankKey: "hot-ai-drama", limit: 3 },
    { fetchImpl: mockFetch, env: { RAPIDAPI_KEY: "test-key-abc" } }
  );
  assert.equal(res.ok, true);
  assert.equal(seenUrl, "https://china-short-drama-ai-micro-drama-api.p.rapidapi.com/v1/hongguo/ranks?rankKey=hot-ai-drama&limit=3");
  assert.equal(seenHeaders["X-RapidAPI-Key"], "test-key-abc");
  assert.equal(seenHeaders["X-RapidAPI-Host"], "china-short-drama-ai-micro-drama-api.p.rapidapi.com");
});

test("callRapidApi surfaces timeouts/network failures as structured errors", async () => {
  const res = await callRapidApi(
    "steam",
    "/v1/steam/search",
    { query: "x" },
    {
      fetchImpl: async () => {
        const err = new Error("timed out");
        err.name = "TimeoutError";
        throw err;
      },
      env: { RAPIDAPI_KEY: "test-key" },
      timeoutMs: 50,
    }
  );
  assert.equal(res.ok, false);
  assert.equal(res.error, "RAPIDAPI_TIMEOUT");
});

test("MCP stdio server initializes and exposes all 12 tools", async () => {
  const proc = spawn(process.execPath, ["./bin/server.js"], {
    cwd: new URL("..", import.meta.url),
    stdio: ["pipe", "pipe", "pipe"],
  });

  const responses = [];
  let buf = "";
  proc.stdout.on("data", (chunk) => {
    buf += chunk.toString("utf8");
    const lines = buf.split("\n");
    buf = lines.pop() || "";
    for (const line of lines) {
      if (line.trim()) responses.push(JSON.parse(line));
    }
  });

  const send = (msg) => proc.stdin.write(JSON.stringify(msg) + "\n");
  send({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "test", version: "1.0.0" } },
  });
  send({ jsonrpc: "2.0", method: "notifications/initialized" });
  send({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} });

  const deadline = Date.now() + 5000;
  while (responses.length < 2 && Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 50));
  }
  proc.kill();

  const listResp = responses.find((r) => r.id === 2);
  assert.ok(listResp, "Expected tools/list response");
  assert.equal(listResp.result.tools.length, 12);
  const names = listResp.result.tools.map((t) => t.name);
  assert.ok(names.includes("steam_get_app_details"));
  assert.ok(names.includes("nexus_get_mod_detail"));
  assert.ok(names.includes("hongguo_get_rankings"));
});
