/**
 * Machine-readable discovery documents for MarketPulse x402.
 */

import { MARKETPULSE_GUIDES, PAY_TO_ADDRESS, PRICING, SERVICE_ID, SERVICE_NAME, SERVICE_VERSION } from "./config.js";

export function buildX402Discovery(baseUrl) {
  return {
    version: 2,
    service: SERVICE_ID,
    name: SERVICE_NAME,
    network: "eip155:8453",
    payTo: PAY_TO_ADDRESS,
    resources: [
      `${baseUrl}/api/market-pulse`,
      `${baseUrl}/api/news-sentiment`,
      `${baseUrl}/api/fx-rates`,
      `${baseUrl}/api/historical-prices`,
      `${baseUrl}/api/block-timestamp`,
      `${baseUrl}/api/protocol-tvl`,
    ],
    endpoints: [
      {
        path: "/api/market-pulse",
        method: "GET",
        priceUsd: "0.005",
        amountAtomic: PRICING.marketPulseAtomic,
        description:
          "Live multi-venue crypto spot prices (BTC, ETH, SOL, USDC) + 7-day Fear & Greed Index + deterministic market regime ($0.005 Base USDC).",
      },
      {
        path: "/api/news-sentiment",
        method: "GET",
        priceUsd: "0.005",
        amountAtomic: PRICING.newsSentimentAtomic,
        description:
          "Live CoinDesk RSS & HN Algolia crypto/AI news feed with deterministic catalyst tags and polarity index ($0.005 Base USDC).",
      },
      {
        path: "/api/fx-rates",
        method: "GET",
        priceUsd: "0.003",
        amountAtomic: PRICING.fxRatesAtomic,
        description:
          "Live 160+ fiat currency and crypto parity FX conversion matrix ($0.003 Base USDC).",
      },
      {
        path: "/api/historical-prices",
        method: "GET",
        priceUsd: "0.004",
        amountAtomic: PRICING.historicalPricesAtomic,
        description:
          "Batch historical token prices at any Unix/ISO timestamp + live delta % via DefiLlama ($0.004 Base USDC).",
      },
      {
        path: "/api/block-timestamp",
        method: "GET",
        priceUsd: "0.003",
        amountAtomic: PRICING.blockTimestampAtomic,
        description:
          "Block height and returned timestamp offset across Base, Ethereum, Arbitrum, Polygon, Optimism and other supported chains ($0.003 Base USDC).",
      },
      {
        path: "/api/protocol-tvl",
        method: "GET",
        priceUsd: "0.004",
        amountAtomic: PRICING.protocolTvlAtomic,
        description:
          "DeFi protocol historical TVL, 1d/7d/30d deltas, ATH drawdown, MCAP/TVL ratio, and clean per-chain breakdown via DefiLlama ($0.004 Base USDC).",
      },
    ],
    freeEndpoints: [
      "/api/health",
      "/api/sample/market",
      "/api/sample/sentiment",
      "/api/sample/fx",
      "/api/sample/historical",
      "/api/sample/block",
      "/api/sample/protocol",
      "/api/sample-kit",
      "/api/kit-manifest",
      "/mcp",
    ],
  };
}

export function buildOpenApiSpec(baseUrl) {
  return {
    openapi: "3.1.0",
    info: {
      title: SERVICE_NAME,
      version: SERVICE_VERSION,
      description:
        "Zero-API-key Crypto Spot, 7-Day Fear & Greed Regime, Multi-Source News Sentiment & 160+ FX Conversion Oracle for autonomous agents and trading bots.",
      "x-guidance":
        "Use FREE /api/sample/market, /api/sample/sentiment, /api/sample/fx for previews. Use PAID /api/market-pulse ($0.005), /api/news-sentiment ($0.005), or /api/fx-rates ($0.003) via Base USDC x402 for custom symbols, topics, and amounts.",
      contact: {
        name: "GeWenbo (gewenbo.eth)",
        url: "https://psyverse.fun/payment",
      },
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/health": {
        get: { operationId: "healthCheck", summary: "Service health", security: [], responses: { 200: { description: "OK" } } },
      },
      "/api/sample/market": {
        get: {
          operationId: "sampleMarketPulse",
          summary: "Free live BTC/ETH/SOL spot + 7-day Fear & Greed regime preview",
          security: [],
          responses: { 200: { description: "Live spot + Fear & Greed regime snapshot" } },
        },
      },
      "/api/sample/sentiment": {
        get: {
          operationId: "sampleNewsSentiment",
          summary: "Free live crypto & AI news sentiment preview",
          security: [],
          responses: { 200: { description: "Headline sentiment breakdown" } },
        },
      },
      "/api/sample/fx": {
        get: {
          operationId: "sampleFxRates",
          summary: "Free live USD fiat & crypto FX parity preview",
          security: [],
          responses: { 200: { description: "FX conversion matrix" } },
        },
      },
      "/api/market-pulse": {
        get: {
          operationId: "getMarketPulseX402",
          summary: "Live multi-venue crypto spot + 7d Fear & Greed regime ($0.005 Base USDC via x402)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.005", currency: "USD" },
          },
          parameters: [
            { name: "symbols", in: "query", required: false, schema: { type: "string", default: "BTC,ETH,SOL,USDC" } },
          ],
          responses: {
            200: { description: "Spot prices, Fear & Greed history, regime, SHA-256 auditReceipt" },
            402: { description: "x402 Payment Required" },
          },
        },
      },
      "/api/news-sentiment": {
        get: {
          operationId: "getNewsSentimentX402",
          summary: "Live crypto/AI news feed + deterministic catalyst sentiment index ($0.005 Base USDC via x402)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.005", currency: "USD" },
          },
          parameters: [
            { name: "topic", in: "query", required: false, schema: { type: "string", default: "crypto" } },
            { name: "limit", in: "query", required: false, schema: { type: "integer", default: 12 } },
          ],
          responses: {
            200: { description: "Scored headlines + aggregate sentimentIndex" },
            402: { description: "x402 Payment Required" },
          },
        },
      },
      "/api/fx-rates": {
        get: {
          operationId: "getFxRatesX402",
          summary: "Live 160+ fiat & crypto FX conversion oracle ($0.003 Base USDC via x402)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.003", currency: "USD" },
          },
          parameters: [
            { name: "base", in: "query", required: false, schema: { type: "string", default: "USD" } },
            { name: "targets", in: "query", required: false, schema: { type: "string", default: "EUR,GBP,JPY,CNY,SGD,BTC,ETH,SOL" } },
            { name: "amount", in: "query", required: false, schema: { type: "number", default: 1 } },
          ],
          responses: {
            200: { description: "Cross-rates & converted amounts" },
            402: { description: "x402 Payment Required" },
          },
        },
      },
      "/api/historical-prices": {
        get: {
          operationId: "getHistoricalPricesX402",
          summary: "Batch historical token prices & delta % at timestamp via DefiLlama ($0.004 Base USDC via x402)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.004", currency: "USD" },
          },
          parameters: [
            { name: "coins", in: "query", required: false, schema: { type: "string", default: "BTC,ETH,SOL" } },
            { name: "includeCurrent", in: "query", required: false, schema: { type: "boolean", default: true } },
            { name: "timestamp", in: "query", required: false, schema: { type: "string", description: "Unix seconds or ISO-8601 date" } },
          ],
          responses: {
            200: { description: "Historical USD prices, confidence, and delta vs spot" },
            402: { description: "x402 Payment Required" },
          },
        },
      },
      "/api/block-timestamp": {
        get: {
          operationId: "getBlockByTimestampX402",
          summary: "EVM/L2/Solana block height and returned timestamp offset via DefiLlama ($0.003 Base USDC via x402)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.003", currency: "USD" },
          },
          parameters: [
            { name: "chain", in: "query", required: false, schema: { type: "string", default: "base" } },
            { name: "timestamp", in: "query", required: false, schema: { type: "string", description: "Unix seconds or ISO-8601 date" } },
          ],
          responses: {
            200: { description: "Block heights and timestamp deltas across requested chains" },
            402: { description: "x402 Payment Required" },
          },
        },
      },
      "/api/protocol-tvl": {
        get: {
          operationId: "getProtocolTvlX402",
          summary: "DeFi protocol historical TVL, 1d/7d/30d deltas & per-chain breakdown via DefiLlama ($0.004 Base USDC via x402)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.004", currency: "USD" },
          },
          parameters: [
            { name: "protocol", in: "query", required: false, schema: { type: "string", default: "aave" } },
            { name: "days", in: "query", required: false, schema: { type: "integer", default: 30 } },
          ],
          responses: {
            200: { description: "Protocol TVL summary, chain breakdown, ATH drawdown, and historical series" },
            402: { description: "x402 Payment Required" },
          },
        },
      },
      "/api/verify-tx": {
        post: {
          operationId: "verifyKitOrder",
          summary: "Verify 5-chain USDC/USDT txHash ($19+) and issue MarketPulse Quant Kit ZIP token",
          security: [],
          responses: { 200: { description: "Kit token issued" } },
        },
      },
    },
  };
}

export function buildMcpDiscovery(baseUrl) {
  return {
    mcpVersion: "2024-11-05",
    name: SERVICE_NAME,
    serverId: SERVICE_ID,
    version: SERVICE_VERSION,
    transport: "streamable-http",
    endpoint: `${baseUrl}/mcp`,
    openapi: `${baseUrl}/openapi.json`,
    x402: `${baseUrl}/.well-known/x402.json`,
    tools: [
      "get_market_pulse",
      "score_news_headlines",
      "get_fx_parity",
      "get_historical_token_prices",
      "get_block_by_timestamp",
      "get_defi_protocol_tvl",
      "get_market_pulse_paid",
      "get_news_sentiment_paid",
    ],
  };
}

export function buildLlmsTxt(baseUrl) {
  return [
    `# ${SERVICE_NAME}`,
    "",
    "> Zero-API-key Crypto Spot, 7-Day Fear & Greed Regime, Multi-Source News Sentiment & 160+ FX Conversion Oracle for autonomous agents and trading systems.",
    "",
    "## Free Endpoints",
    `- Web Dashboard UI: ${baseUrl}/`,
    `- Shareable Market Pulse Report: ${baseUrl}/report?symbols=BTC,ETH,SOL`,
    `- Embeddable Regime Badge (SVG): ${baseUrl}/badge.svg?symbols=BTC,ETH,SOL`,
    `- Live Market Regime Preview: ${baseUrl}/api/sample/market`,
    `- Live News Sentiment Preview: ${baseUrl}/api/sample/sentiment`,
    `- Live FX Parity Preview: ${baseUrl}/api/sample/fx`,
    `- Live Historical Token Prices Preview: ${baseUrl}/api/sample/historical`,
    `- Live Block-by-Timestamp Preview: ${baseUrl}/api/sample/block`,
    `- Live DeFi Protocol TVL Preview: ${baseUrl}/api/sample/protocol`,
    `- Free 2-File Sample Kit ZIP: ${baseUrl}/api/sample-kit`,
    `- Remote MCP (Streamable HTTP): ${baseUrl}/mcp`,
    `- MCP Discovery: ${baseUrl}/.well-known/mcp.json`,
    `- OpenAPI Spec: ${baseUrl}/openapi.json`,
    "",
    "## Paid Endpoints (x402 Base USDC)",
    `- Crypto Spot + 7d Fear & Greed Regime ($0.005 USDC): ${baseUrl}/api/market-pulse?symbols=BTC,ETH,SOL,USDC`,
    `- Crypto/AI News Sentiment ($0.005 USDC): ${baseUrl}/api/news-sentiment?topic=crypto&limit=12`,
    `- 160+ Fiat & Crypto FX Oracle ($0.003 USDC): ${baseUrl}/api/fx-rates?base=USD&targets=EUR,GBP,JPY,CNY,BTC,ETH&amount=1000`,
    `- Batch Historical Token Prices ($0.004 USDC): ${baseUrl}/api/historical-prices?coins=BTC,ETH,SOL&timestamp=1733875200`,
    `- Multi-Chain Block by Timestamp ($0.003 USDC): ${baseUrl}/api/block-timestamp?chain=base,ethereum&timestamp=1733875200`,
    `- DeFi Protocol Historical TVL & Chain Breakdown ($0.004 USDC): ${baseUrl}/api/protocol-tvl?protocol=aave&days=30`,
    "",
    "## MarketPulse Quant Feed Kit ($19 USDC/USDT on 5 chains or PayPal)",
    `- Bundle Manifest: ${baseUrl}/api/kit-manifest`,
    `- On-Chain Verify: POST ${baseUrl}/api/verify-tx`,
    `- Sovereign Payment Portal: https://psyverse.fun/payment`,
    "",
    "## Quant & Feed Guides",
    ...MARKETPULSE_GUIDES.map((g) => `- ${g.title}: ${baseUrl}/guides/${g.slug}`),
    "",
  ].join("\n");
}

export function buildSitemapXml(baseUrl) {
  const urls = [`${baseUrl}/`, `${baseUrl}/report`, ...MARKETPULSE_GUIDES.map((g) => `${baseUrl}/guides/${g.slug}`)];
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((u) => `  <url><loc>${u}</loc><changefreq>weekly</changefreq></url>`),
    "</urlset>",
  ].join("\n");
}

export function buildRobotsTxt(baseUrl) {
  return [
    "User-agent: *",
    "Allow: /",
    "User-agent: GPTBot",
    "Allow: /",
    "User-agent: ClaudeBot",
    "Allow: /",
    "User-agent: PerplexityBot",
    "Allow: /",
    `Sitemap: ${baseUrl}/sitemap.xml`,
    "",
  ].join("\n");
}
