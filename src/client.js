export const APIS = {
  steam: {
    host: "steam-store-intelligence-api.p.rapidapi.com",
    hubUrl: "https://rapidapi.com/lan-Xl1BrWRlT/api/steam-store-intelligence-api",
    datasetUrl: "https://ylanspark40.gumroad.com/l/steam-games-ai-pricing-2026",
    apifyActor: "leisurely_hailstorm/steam-all-in-one-scraper",
  },
  nexus: {
    host: "nexus-mods-data-api.p.rapidapi.com",
    hubUrl: "https://rapidapi.com/lan-Xl1BrWRlT/api/nexus-mods-data-api",
    datasetUrl: "https://ylanspark40.gumroad.com/l/nexus-mods-ecosystem-2026",
    apifyActor: "leisurely_hailstorm/nexusmods-graphql-scraper",
  },
  hongguo: {
    host: "china-short-drama-ai-micro-drama-api.p.rapidapi.com",
    hubUrl: "https://rapidapi.com/lan-Xl1BrWRlT/api/china-short-drama-ai-micro-drama-api",
    datasetUrl: "https://ylanspark40.gumroad.com/l/china-short-drama-ai-2026",
    apifyActor: "leisurely_hailstorm/hongguo-short-drama-scraper",
  },
};

export function getApiKey(env = process.env) {
  return (env.RAPIDAPI_KEY || env.X_RAPIDAPI_KEY || "").trim();
}

export function buildMissingKeyMessage(apiKeyName) {
  const meta = APIS[apiKeyName];
  return {
    ok: false,
    error: "MISSING_RAPIDAPI_KEY",
    message:
      "RAPIDAPI_KEY environment variable is not set. Subscribe to the FREE Basic tier (100 requests/month) on RapidAPI to get your instant API key, then set RAPIDAPI_KEY in your MCP client config.",
    subscribeFreeUrl: meta.hubUrl,
    fullSnapshotDatasetUrl: meta.datasetUrl,
    bulkApifyActor: meta.apifyActor,
  };
}

export async function callRapidApi(
  apiName,
  path,
  query = {},
  { fetchImpl = fetch, env = process.env, timeoutMs = 30000 } = {}
) {
  const meta = APIS[apiName];
  if (!meta) throw new Error(`Unknown API: ${apiName}`);

  const apiKey = getApiKey(env);
  if (!apiKey) {
    return buildMissingKeyMessage(apiName);
  }

  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== "") {
      sp.set(k, String(v));
    }
  }
  const qs = sp.toString();
  const url = `https://${meta.host}${path}${qs ? `?${qs}` : ""}`;

  let resp;
  try {
    resp = await fetchImpl(url, {
      method: "GET",
      headers: {
        "X-RapidAPI-Key": apiKey,
        "X-RapidAPI-Host": meta.host,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout ? AbortSignal.timeout(timeoutMs) : undefined,
    });
  } catch (err) {
    const timedOut = err?.name === "TimeoutError" || err?.name === "AbortError";
    return {
      ok: false,
      error: timedOut ? "RAPIDAPI_TIMEOUT" : "RAPIDAPI_NETWORK_ERROR",
      message: timedOut
        ? `RapidAPI request timed out after ${Math.round(timeoutMs / 1000)}s.`
        : `Could not reach RapidAPI: ${err?.message || String(err)}`,
    };
  }

  const text = await resp.text();
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = { raw: text.slice(0, 1000) };
  }

  if (!resp.ok) {
    return {
      ok: false,
      status: resp.status,
      error: parsed?.message || parsed?.error || `HTTP ${resp.status}`,
      hint:
        resp.status === 401 || resp.status === 403
          ? `Make sure your RAPIDAPI_KEY is subscribed to ${meta.hubUrl} (Free Basic tier available).`
          : undefined,
      details: parsed,
    };
  }

  return parsed;
}
