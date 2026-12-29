# steam-nexus-duanju-mcp

Node.js stdio MCP server (12 tools) that queries three REST APIs hosted on RapidAPI: Steam Store metadata and reviews, Nexus Mods catalog and author links, and China short drama / AI micro-drama charts from ByteDance's Hongguo catalog.

No local database or scraping browser is required. The server reads `RAPIDAPI_KEY` from the environment and forwards calls to the upstream endpoints.

## Setup

Subscribe to the free Basic plan (100 requests/month per API) or a higher tier on whichever APIs you plan to use:

1. Steam Store Intelligence API: https://rapidapi.com/lan-Xl1BrWRlT/api/steam-store-intelligence-api
2. Nexus Mods Data API: https://rapidapi.com/lan-Xl1BrWRlT/api/nexus-mods-data-api
3. China Short Drama & AI Micro-Drama API: https://rapidapi.com/lan-Xl1BrWRlT/api/china-short-drama-ai-micro-drama-api

Add the server to Claude Desktop, Cursor, or another MCP client:

```json
{
  "mcpServers": {
    "steam-nexus-duanju": {
      "command": "npx",
      "args": ["-y", "github:lzzky/steam-nexus-duanju-mcp"],
      "env": {
        "RAPIDAPI_KEY": "YOUR_RAPIDAPI_KEY"
      }
    }
  }
}
```

Run tests locally (Node 20+):

```bash
npm test
```

## Tool reference

### Steam (5 tools)

| Tool | What it returns |
| --- | --- |
| `steam_search_games` | Keyword or tag search across the Steam store catalog |
| `steam_get_charts` | Current `most_played`, `by_concurrent`, and `top_releases` lists |
| `steam_get_app_details` | App metadata, official Steamworks AI disclosure text, Early Access note, live CCU, Boxleiter owner estimate, optional regional prices |
| `steam_get_reviews` | Reviews and hardware fields from Valve's `IUserReviewsService/GetAppReviews/v1` endpoint |
| `steam_compare_regional_prices` | Side-by-side price and discount lookup across up to 12 store countries |

### Nexus Mods (4 tools)

| Tool | What it returns |
| --- | --- |
| `nexus_search_games` | Modded game list ordered by total downloads |
| `nexus_search_mods` | Mod search filtered by game domain, keyword, and sort field |
| `nexus_get_mod_detail` | Mod metadata, required mod/DLC dependencies, file changelog entries, virus scan flag |
| `nexus_get_author_links` | Author profile with public Patreon, Ko-fi, Discord, and GitHub links (emails and private fields stripped) |

### Hongguo Short Drama (3 tools)

| Tool | What it returns |
| --- | --- |
| `hongguo_get_rankings` | Current `hot-ai-drama`, `hot-drama`, `hot-real-drama`, and `hot-comic-drama` rankings |
| `hongguo_browse_category` | Paginated browsing over `ai-drama`, `real-drama`, `comic-drama`, and `comic` |
| `hongguo_get_drama_detail` | Series metadata, heat score, episode count, rating, likes, favorites, tags, and synopsis |

## Offline snapshots and bulk runs

If you prefer static files over live API calls, 2026 sample slices are hosted on Hugging Face (`lanyu0704/steam-games-ai-pricing-2026-sample`, `lanyu0704/nexus-mods-ecosystem-2026-sample`, `lanyu0704/china-short-drama-ai-microdrama-2026-sample`), with full Parquet/CSV/JSONL archives on Gumroad ([Steam](https://ylanspark40.gumroad.com/l/steam-games-ai-pricing-2026), [Nexus Mods](https://ylanspark40.gumroad.com/l/nexus-mods-ecosystem-2026), [Short Drama](https://ylanspark40.gumroad.com/l/china-short-drama-ai-2026)). Scheduled batch runs are also published on Apify under `leisurely_hailstorm`.

## License

MIT (`LICENSE`).
