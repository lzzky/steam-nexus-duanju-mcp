import { z } from "zod";
import { callRapidApi } from "./client.js";

function asTextResult(data) {
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(data, null, 2),
      },
    ],
    isError: data && data.ok === false ? true : undefined,
  };
}

export function registerTools(server, deps = {}) {
  // ===== STEAM STORE INTELLIGENCE TOOLS =====
  server.tool(
    "steam_search_games",
    "Search Steam Store games by keyword or tag ID and return normalized pricing, review scores, Steam Deck compatibility, and Steamworks AI Content Disclosures.",
    {
      query: z.string().optional().describe("Search keyword, e.g. 'roguelike' or 'black myth'"),
      tagId: z.string().optional().describe("Optional Steam Tag ID, e.g. '1716' for Roguelike"),
      sortBy: z.enum(["_ASC", "Reviews_DESC", "Released_DESC", "Price_ASC", "Price_DESC"]).optional(),
      cc: z.string().default("US").describe("2-letter ISO country code for pricing (US, CN, GB, JP, DE, BR)"),
      limit: z.number().int().min(1).max(50).default(10),
    },
    async (args) => asTextResult(await callRapidApi("steam", "/v1/steam/search", args, deps))
  );

  server.tool(
    "steam_get_charts",
    "Fetch live official Steam Store charts: most_played, by_concurrent, or top_releases.",
    {
      chartType: z.enum(["most_played", "by_concurrent", "top_releases"]).default("most_played"),
      limit: z.number().int().min(1).max(50).default(15),
      cc: z.string().default("US"),
    },
    async (args) => asTextResult(await callRapidApi("steam", "/v1/steam/charts", args, deps))
  );

  server.tool(
    "steam_get_app_details",
    "Get full Steam game metadata including Steamworks AI Content Disclosures, Early Access disclosures, Boxleiter owner estimates, live concurrent players (CCU), and optional multi-region pricing.",
    {
      appid: z.number().int().positive().describe("Steam AppID, e.g. 2358720 for Black Myth: Wukong"),
      cc: z.string().default("US"),
      includePlayers: z.boolean().default(true),
      countries: z.string().optional().describe("Comma-separated ISO country codes for regional price matrix, e.g. 'US,CN,GB,JP,DE,BR'"),
    },
    async ({ appid, ...q }) => asTextResult(await callRapidApi("steam", `/v1/steam/app/${appid}`, q, deps))
  );

  server.tool(
    "steam_get_reviews",
    "Fetch Steam user reviews using Valve's updated 2026 IUserReviewsService/GetAppReviews/v1 API including playtime, Steam Deck flag, refunded flag, and hardware specs.",
    {
      appid: z.number().int().positive().describe("Steam AppID"),
      limit: z.number().int().min(1).max(100).default(20),
      lang: z.string().default("all").describe("Language code or 'all'"),
      filter: z.enum(["recent", "all", "updated"]).default("recent"),
    },
    async ({ appid, ...q }) => asTextResult(await callRapidApi("steam", `/v1/steam/app/${appid}/reviews`, q, deps))
  );

  server.tool(
    "steam_compare_regional_prices",
    "Compare live Steam Store pricing and discount percentages across up to 12 regions in one call.",
    {
      appid: z.number().int().positive().describe("Steam AppID"),
      countries: z.string().default("US,CN,GB,JP,DE,BR").describe("Comma-separated 2-letter ISO country codes"),
    },
    async ({ appid, countries }) =>
      asTextResult(await callRapidApi("steam", `/v1/steam/app/${appid}/prices`, { countries }, deps))
  );

  // ===== NEXUS MODS TOOLS =====
  server.tool(
    "nexus_search_games",
    "List and search modded games on Nexus Mods sorted by total downloads (no Nexus API key required).",
    {
      query: z.string().optional().describe("Optional game name filter, e.g. 'Skyrim' or 'Cyberpunk'"),
      limit: z.number().int().min(1).max(80).default(20),
      offset: z.number().int().min(0).default(0),
    },
    async (args) => asTextResult(await callRapidApi("nexus", "/v1/nexus/games", args, deps))
  );

  server.tool(
    "nexus_search_mods",
    "Search and filter PC game mods on Nexus Mods by game domain, keyword, and sort order.",
    {
      gameDomain: z.string().default("skyrimspecialedition").describe("Game domain slug, e.g. skyrimspecialedition, cyberpunk2077, baldursgate3"),
      query: z.string().optional(),
      sortBy: z.enum(["endorsements", "downloads", "updatedAt", "createdAt"]).default("endorsements"),
      includeAdult: z.boolean().default(false),
      limit: z.number().int().min(1).max(80).default(20),
    },
    async (args) => asTextResult(await callRapidApi("nexus", "/v1/nexus/mods", args, deps))
  );

  server.tool(
    "nexus_get_mod_detail",
    "Get full Nexus Mods detail including required mod/DLC dependencies, downloadable file changelogs with virus scan status, and optional author profile.",
    {
      gameDomain: z.string().describe("Game domain slug, e.g. 'skyrimspecialedition'"),
      modId: z.number().int().positive().describe("Numeric Mod ID, e.g. 12604 for SkyUI"),
      includeFiles: z.boolean().default(true),
      includeAuthor: z.boolean().default(false),
    },
    async ({ gameDomain, modId, includeFiles, includeAuthor }) =>
      asTextResult(
        await callRapidApi(
          "nexus",
          `/v1/nexus/mods/${encodeURIComponent(gameDomain)}/${modId}`,
          { includeFiles, includeAuthor },
          deps
        )
      )
  );

  server.tool(
    "nexus_get_author_links",
    "Get privacy-sanitized Nexus Mods author stats and extracted public creator links (Patreon, Ko-fi, Discord, GitHub, YouTube, X).",
    {
      username: z.string().describe("Nexus Mods author username"),
    },
    async ({ username }) =>
      asTextResult(await callRapidApi("nexus", `/v1/nexus/authors/${encodeURIComponent(username)}`, {}, deps))
  );

  // ===== CHINA SHORT DRAMA / HONGGUO TOOLS =====
  server.tool(
    "hongguo_get_rankings",
    "Fetch live official Hongguo Short Drama (ByteDance / Fanqie Duanju) trending rankings, including AI micro-dramas (hot-ai-drama), live-action short dramas, and comic dramas.",
    {
      rankKey: z.enum(["hot-ai-drama", "hot-drama", "hot-real-drama", "hot-comic-drama"]).default("hot-ai-drama"),
      page: z.number().int().min(1).max(10).default(1),
      limit: z.number().int().min(1).max(20).default(15),
      enrichDetails: z.boolean().default(false).describe("Enrich top 10 items with full /detail heat score, likes, rating, and cast"),
    },
    async (args) => asTextResult(await callRapidApi("hongguo", "/v1/hongguo/ranks", args, deps))
  );

  server.tool(
    "hongguo_browse_category",
    "Browse Hongguo Short Drama catalog by category (ai-drama, real-drama, comic-drama, comic) and optional genre slug.",
    {
      categorySlug: z.enum(["ai-drama", "real-drama", "comic-drama", "comic"]).default("ai-drama"),
      genreSlug: z.string().optional().describe("Optional genre slug, e.g. fantasy, romance, urban, suspense"),
      page: z.number().int().min(1).max(35).default(1),
      limit: z.number().int().min(1).max(24).default(20),
    },
    async (args) => asTextResult(await callRapidApi("hongguo", "/v1/hongguo/category", args, deps))
  );

  server.tool(
    "hongguo_get_drama_detail",
    "Get full Hongguo short drama metadata: synopsis, genre tags, total episodes, official heat score, rating, likes, favorites, review count, and cast.",
    {
      seriesId: z.string().describe("Numeric Hongguo series ID, e.g. '7720137581140118552'"),
    },
    async ({ seriesId }) =>
      asTextResult(await callRapidApi("hongguo", `/v1/hongguo/detail/${encodeURIComponent(seriesId)}`, {}, deps))
  );
}
