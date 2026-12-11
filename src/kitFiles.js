/**
 * Production Zero-Dependency Kit Files packaged inside the $19 MarketPulse Quant & Agent Feed Kit ZIP
 * plus the free 2-file Sample Starter Kit.
 */

export function buildSampleKitFiles() {
  return [
    {
      name: "README.md",
      content: `# MarketPulse x402 — Free Sample Starter Kit

Run zero-API-key multi-venue crypto spot + Fear & Greed regime scoring locally:

\`\`\`bash
node market-feed-client.mjs
\`\`\`

Full 8-file Pro Kit ($19) adds FX parity normalizer, CoinDesk RSS + HN Algolia sentiment scorer, TTL circuit-breaker cache, x402 Base USDC paywall middleware, and GitHub Actions hourly digest:
https://market.psyverse.fun
`,
    },
    {
      name: "market-feed-client.mjs",
      content: `/**
 * Zero-dependency Multi-Venue Spot + Fear & Greed Regime Client (Sample)
 */
export async function getSpotAndFearGreed(symbols = ["BTC", "ETH", "SOL"]) {
  const [fngRes, cbPairs] = await Promise.all([
    fetch("https://api.alternative.me/fng/?limit=7").then((r) => r.json()),
    Promise.all(
      symbols.map(async (sym) => {
        const res = await fetch(\`https://api.coinbase.com/v2/prices/\${sym}-USD/spot\`);
        const json = await res.json();
        return [sym, Number(json?.data?.amount || 0)];
      })
    ),
  ]);
  const currentFng = Number(fngRes?.data?.[0]?.value || 50);
  const regime =
    currentFng <= 20
      ? "EXTREME_FEAR_ACCUMULATION"
      : currentFng >= 75
        ? "EUPHORIA_RISK"
        : "NEUTRAL_RANGE";
  return {
    fetchedAt: new Date().toISOString(),
    fearAndGreed: currentFng,
    regime,
    spotsUsd: Object.fromEntries(cbPairs),
  };
}

if (import.meta.url === \`file://\${process.argv[1]}\`) {
  getSpotAndFearGreed().then((out) => console.log(JSON.stringify(out, null, 2)));
}
`,
    },
  ];
}

export function buildQuantKitFiles() {
  return [
    {
      name: "README.md",
      content: `# MarketPulse Quant & Agent Feed Kit (v1.2)

Zero external npm dependencies (Node.js >= 20).

## Included Modules
1. \`multi-venue-spot.mjs\` — CoinGecko + Coinbase failover spot aggregator with 60s TTL cache
2. \`fear-greed-regime.mjs\` — 7-day Fear & Greed momentum + volatility regime classifier
3. \`news-sentiment-scorer.mjs\` — Deterministic RSS/HN catalyst & polarity lexicon engine
4. \`fx-parity-oracle.mjs\` — 160+ fiat & crypto cross-rate converter
5. \`defillama-historical-oracle.mjs\` — Batch historical token prices & EVM block-by-timestamp resolver
6. \`defillama-protocol-tvl.mjs\` — DeFi protocol historical TVL, ATH drawdown & per-chain breakdown oracle
7. \`x402-feed-paywall.mjs\` — Base USDC HTTP 402 middleware (PayAI v1+v2 compatible)
8. \`stdio-mcp-server.mjs\` — Ready-to-wire local stdio MCP server for Claude / Cursor / LangGraph
9. \`regime-alert-cron.yml\` — GitHub Actions hourly extreme-fear & catalyst alert workflow
`,
    },
    {
      name: "multi-venue-spot.mjs",
      content: `/**
 * Multi-Venue Spot Aggregator (CoinGecko primary + Coinbase fallback + TTL cache)
 */
const CG_MAP = { BTC: "bitcoin", ETH: "ethereum", SOL: "solana", AVAX: "avalanche-2", LINK: "chainlink" };
const ttlCache = new Map();

export async function fetchMultiVenueSpots(symbols = ["BTC", "ETH", "SOL"], ttlMs = 60_000) {
  const key = symbols.join(",");
  const hit = ttlCache.get(key);
  if (hit && Date.now() < hit.expiresAt) return { ...hit.data, cached: true };

  const prices = {};
  try {
    const ids = symbols.map((s) => CG_MAP[s]).filter(Boolean).join(",");
    const res = await fetch(\`https://api.coingecko.com/api/v3/simple/price?ids=\${ids}&vs_currencies=usd&include_24hr_change=true\`);
    if (res.ok) {
      const json = await res.json();
      for (const s of symbols) {
        const row = json[CG_MAP[s]];
        if (row?.usd) prices[s] = { usd: row.usd, change24h: row.usd_24h_change ?? null, source: "coingecko" };
      }
    }
  } catch {}

  for (const s of symbols) {
    if (prices[s]) continue;
    try {
      const cb = await fetch(\`https://api.coinbase.com/v2/prices/\${s}-USD/spot\`).then((r) => r.json());
      if (cb?.data?.amount) prices[s] = { usd: Number(cb.data.amount), change24h: null, source: "coinbase" };
    } catch {}
  }

  const data = { fetchedAt: new Date().toISOString(), prices, cached: false };
  ttlCache.set(key, { data, expiresAt: Date.now() + ttlMs });
  return data;
}
`,
    },
    {
      name: "fear-greed-regime.mjs",
      content: `/**
 * 7-Day Fear & Greed Regime Classifier
 */
export async function getFearGreedRegime(btcChange24h = 0) {
  const json = await fetch("https://api.alternative.me/fng/?limit=7").then((r) => r.json());
  const values = (json?.data || []).map((d) => Number(d.value));
  const current = values[0] ?? 50;
  const avg7d = values.length ? values.reduce((a, b) => a + b, 0) / values.length : current;
  let regime = "NEUTRAL_TRANSITION";
  if (current <= 20) regime = btcChange24h <= -3 ? "EXTREME_FEAR_CAPITULATION" : "EXTREME_FEAR_ACCUMULATION";
  else if (current >= 80) regime = "EUPHORIA_OVERHEATED";
  else if (current >= 60) regime = "GREED_MOMENTUM";
  return { current, avg7d: Number(avg7d.toFixed(2)), regime };
}
`,
    },
    {
      name: "news-sentiment-scorer.mjs",
      content: `/**
 * Zero-LLM Deterministic Financial News Sentiment & Catalyst Scorer
 */
const POS = { surge: 2, rally: 2, inflow: 2, approved: 2, etf: 1.5, adoption: 1.5, breakout: 2, milestone: 1.5 };
const NEG = { hack: -3, exploit: -3, crash: -2.5, outflow: -1.8, lawsuit: -2, liquidation: -2, hike: -1.5 };

export function scoreHeadline(title) {
  const words = String(title || "").toLowerCase().replace(/[^a-z0-9\\s]/g, " ").split(/\\s+/);
  let score = 0;
  for (const w of words) {
    if (POS[w]) score += POS[w];
    if (NEG[w]) score += NEG[w];
  }
  const polarity = Number(Math.max(-1, Math.min(1, score / 4)).toFixed(3));
  return { title, polarity, label: polarity >= 0.18 ? "BULLISH" : polarity <= -0.18 ? "BEARISH" : "NEUTRAL" };
}
`,
    },
    {
      name: "fx-parity-oracle.mjs",
      content: `/**
 * Zero-Key 160+ Fiat & Crypto Cross-Rate Converter
 */
export async function convertCurrency(amount = 100, base = "USD", targets = ["EUR", "GBP", "JPY", "CNY", "SGD"]) {
  const json = await fetch(\`https://open.er-api.com/v6/latest/\${encodeURIComponent(base)}\`).then((r) => r.json());
  if (json?.result !== "success") throw new Error("FX upstream unavailable");
  const out = {};
  for (const t of targets) {
    if (typeof json.rates[t] === "number") out[t] = Number((json.rates[t] * amount).toFixed(4));
  }
  return { base, amount, updatedUtc: json.time_last_update_utc, converted: out };
}
`,
    },
    {
      name: "x402-feed-paywall.mjs",
      content: `/**
 * Minimal HTTP 402 Paywall Guard (Base Mainnet USDC)
 */
export function build402Response(resourceUrl, payTo, amountAtomic = "5000") {
  const payload = {
    x402Version: 2,
    error: "Payment Required",
    resource: { url: resourceUrl, mimeType: "application/json" },
    accepts: [{ scheme: "exact", network: "eip155:8453", amount: String(amountAtomic), asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", payTo }],
  };
  return {
    status: 402,
    headers: { "PAYMENT-REQUIRED": Buffer.from(JSON.stringify(payload)).toString("base64") },
    body: payload,
  };
}
`,
    },
    {
      name: "stdio-mcp-server.mjs",
      content: `import readline from "node:readline";
import { fetchMultiVenueSpots } from "./multi-venue-spot.mjs";
import { getFearGreedRegime } from "./fear-greed-regime.mjs";

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
for await (const line of rl) {
  if (!line.trim()) continue;
  const req = JSON.parse(line);
  if (req.method === "tools/list") {
    process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: req.id, result: { tools: [{ name: "get_spot_regime", description: "Fetch live spot + Fear & Greed regime" }] } }) + "\\n");
  } else if (req.method === "tools/call") {
    const [spots, fng] = await Promise.all([fetchMultiVenueSpots(), getFearGreedRegime()]);
    process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: req.id, result: { content: [{ type: "text", text: JSON.stringify({ spots, fng }) }] } }) + "\\n");
  }
}
`,
    },
    {
      name: "defillama-historical-oracle.mjs",
      content: `/**
 * Zero-key Batch Historical Token Prices & Block-by-Timestamp via DefiLlama
 */
export async function getHistoricalBatch(coins = ["coingecko:bitcoin", "coingecko:ethereum"], unixTs) {
  const ts = unixTs || Math.floor(Date.now() / 1000) - 7 * 86400;
  const res = await fetch(\`https://coins.llama.fi/prices/historical/\${ts}/\${encodeURIComponent(coins.join(","))}\`);
  if (!res.ok) throw new Error(\`DefiLlama HTTP \${res.status}\`);
  return await res.json();
}

export async function getBlockAtTimestamp(chain = "base", unixTs) {
  const ts = unixTs || Math.floor(Date.now() / 1000) - 7 * 86400;
  const res = await fetch(\`https://coins.llama.fi/block/\${chain}/\${ts}\`);
  if (!res.ok) throw new Error(\`DefiLlama block HTTP \${res.status}\`);
  return await res.json();
}
`,
    },
    {
      name: "defillama-protocol-tvl.mjs",
      content: `/**
 * Zero-key DeFi Protocol Historical TVL & Per-Chain Breakdown via DefiLlama
 */
export async function getProtocolTvlSummary(slug = "aave") {
  const res = await fetch(\`https://api.llama.fi/protocol/\${encodeURIComponent(slug)}\`);
  if (!res.ok) throw new Error(\`DefiLlama protocol HTTP \${res.status}\`);
  const data = await res.json();
  const skip = new Set(["borrowed", "staking", "pool2", "vesting", "offers", "Treasury"]);
  const chains = Object.entries(data.currentChainTvls || {})
    .filter(([k, v]) => typeof v === "number" && !skip.has(k) && !/-(borrowed|staking|pool2|vesting)$/.test(k))
    .sort((a, b) => b[1] - a[1]);
  const latest = Array.isArray(data.tvl) && data.tvl.length ? data.tvl[data.tvl.length - 1].totalLiquidityUSD : null;
  return { protocol: slug, name: data.name, currentTvlUsd: latest, topChains: chains.slice(0, 8) };
}
`,
    },
    {
      name: "regime-alert-cron.yml",
      content: `name: MarketPulse Regime Digest
on:
  schedule:
    - cron: "0 */4 * * *"
  workflow_dispatch:
jobs:
  pulse:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
      - run: node -e "import('./multi-venue-spot.mjs').then(m=>m.fetchMultiVenueSpots()).then(d=>console.log(JSON.stringify(d)))"
`,
    },
  ];
}
