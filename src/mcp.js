/**
 * Streamable HTTP & stdio MCP Server for MarketPulse x402.
 */

import { PRICING, SERVICE_ID, SERVICE_NAME, SERVICE_VERSION } from "./config.js";
import {
  analyzeSentimentCorpus,
  fetchBlockByTimestamp,
  fetchFxRates,
  fetchHistoricalPrices,
  fetchMarketPulse,
  fetchNewsSentiment,
  fetchProtocolTvl,
} from "./marketEngine.js";
import { buildPaymentRequiredBody, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

const TOOL_LIST = [
  {
    name: "get_market_pulse",
    description:
      "Fetch live multi-venue crypto spot prices (CoinGecko + Coinbase fallback), 7-day Crypto Fear & Greed Index, ETH/BTC ratio, and deterministic market regime classification.",
    annotations: {
      title: "Live Crypto Spot & Fear & Greed Regime",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        symbols: { type: "string", maxLength: 120, description: "Comma-separated symbols (default BTC,ETH,SOL,USDC)" },
      },
    },
  },
  {
    name: "score_news_headlines",
    description:
      "Deterministically score a list of news headlines or fetch live CoinDesk/HN headlines for polarity (-1 to +1), aggregate sentimentIndex (0-100), and catalyst tags without LLM calls.",
    annotations: {
      title: "Deterministic Financial News Sentiment Scorer",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        topic: { type: "string", maxLength: 60, description: "Search topic if headlines are omitted (default crypto)" },
        limit: { type: "integer", minimum: 1, maximum: 25, description: "Max headlines (default 10)" },
        headlines: {
          type: "array",
          maxItems: 25,
          items: { type: "string", maxLength: 300 },
          description: "Optional offline array of headline strings to score deterministically",
        },
      },
    },
  },
  {
    name: "get_fx_parity",
    description:
      "Convert an amount across 160+ fiat currencies (USD, EUR, GBP, JPY, CNY, SGD) and crypto assets (BTC, ETH, SOL, USDC) using zero-key live FX feeds.",
    annotations: {
      title: "Multi-Currency Fiat & Crypto FX Oracle",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        base: { type: "string", maxLength: 6, description: "Base currency code (default USD)" },
        targets: { type: "string", maxLength: 180, description: "Comma-separated target currencies (default EUR,GBP,JPY,CNY,BTC,ETH)" },
        amount: { type: "number", minimum: 0.0001, maximum: 1000000000, description: "Amount to convert (default 1)" },
      },
    },
  },
  {
    name: "get_historical_token_prices",
    description:
      "Fetch batch historical USD token prices at any Unix/ISO timestamp via zero-key DefiLlama Coins API, plus % change vs live spot.",
    annotations: {
      title: "Batch Historical Token Prices (DefiLlama)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        coins: { type: "string", maxLength: 240, description: "Comma-separated tickers (BTC,ETH,SOL) or chain:0x... pairs" },
        timestamp: { type: "string", maxLength: 40, description: "Unix seconds or ISO-8601 UTC timestamp (default 7d ago)" },
      },
    },
  },
  {
    name: "get_block_by_timestamp",
    description:
      "Resolve exact block heights for a Unix/ISO timestamp across Base, Ethereum, Arbitrum, Optimism, Polygon, BSC, Avax, or Solana.",
    annotations: {
      title: "Multi-Chain Block Height by Timestamp",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        chain: { type: "string", maxLength: 100, description: "Chain or comma-separated chains (default base)" },
        timestamp: { type: "string", maxLength: 40, description: "Unix seconds or ISO-8601 UTC timestamp (default 7d ago)" },
      },
    },
  },
  {
    name: "get_defi_protocol_tvl",
    description:
      "Fetch DeFi protocol historical TVL, 1d/7d/30d TVL change %, ATH drawdown, MCAP/TVL ratio, and clean per-chain TVL breakdown via zero-key DefiLlama API.",
    annotations: {
      title: "DeFi Protocol Historical TVL & Chain Breakdown",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        protocol: { type: "string", maxLength: 64, description: "DefiLlama protocol slug (e.g. aave, lido, uniswap, pendle)" },
        days: { type: "integer", minimum: 7, maximum: 90, description: "Historical window in days (default 30)" },
      },
    },
  },
  {
    name: "get_market_pulse_paid",
    description:
      "Paid x402 endpoint ($0.005 Base USDC): live multi-venue crypto spot prices, 7-day Fear & Greed Index, regime classification, and SHA-256 auditReceipt.",
    annotations: {
      title: "Paid MarketPulse Spot & Fear & Greed Feed (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        symbols: { type: "string", maxLength: 120, description: "Comma-separated crypto symbols (e.g. BTC,ETH,SOL,USDC)" },
      },
    },
  },
  {
    name: "get_news_sentiment_paid",
    description:
      "Paid x402 endpoint ($0.005 Base USDC): live CoinDesk RSS + HN Algolia news sentiment index, catalyst tag distribution, and SHA-256 auditReceipt.",
    annotations: {
      title: "Paid News Sentiment Feed (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        topic: { type: "string", maxLength: 60, description: "News topic query (default crypto)" },
        limit: { type: "integer", minimum: 1, maximum: 25, description: "Max articles (default 12)" },
      },
    },
  },
];

function jsonRpcResult(id, result) {
  return { jsonrpc: "2.0", id: id ?? null, result };
}

function jsonRpcError(id, code, message, data = undefined) {
  const error = { code, message };
  if (data !== undefined) error.data = data;
  return { jsonrpc: "2.0", id: id ?? null, error };
}

export async function handleMcpRequest({ body, headers = {}, baseUrl }) {
  if (!body || typeof body !== "object") {
    return { status: 400, body: jsonRpcError(null, -32600, "Invalid JSON-RPC request") };
  }

  const { id, method, params = {} } = body;

  if (method === "initialize") {
    return {
      status: 200,
      body: jsonRpcResult(id, {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: SERVICE_ID, title: SERVICE_NAME, version: SERVICE_VERSION },
      }),
    };
  }

  if (method === "notifications/initialized" || method === "ping") {
    return { status: 200, body: jsonRpcResult(id, {}) };
  }

  if (method === "tools/list") {
    return { status: 200, body: jsonRpcResult(id, { tools: TOOL_LIST }) };
  }

  if (method === "tools/call") {
    const toolName = params.name;
    const args = params.arguments || {};

    if (toolName === "get_market_pulse") {
      try {
        const report = await fetchMarketPulse({ symbols: args.symbols || "BTC,ETH,SOL,USDC" });
        return {
          status: 200,
          body: jsonRpcResult(id, {
            content: [{ type: "text", text: JSON.stringify(report, null, 2) }],
            structuredContent: report,
          }),
        };
      } catch (err) {
        return {
          status: 200,
          body: jsonRpcResult(id, { isError: true, content: [{ type: "text", text: err.message }] }),
        };
      }
    }

    if (toolName === "score_news_headlines") {
      try {
        const customHeadlines = Array.isArray(args.headlines)
          ? args.headlines.map((h) => ({ title: String(h), source: "mcp-inline" }))
          : null;
        const report = customHeadlines
          ? analyzeSentimentCorpus(customHeadlines, args.topic || "inline")
          : await fetchNewsSentiment({ topic: args.topic || "crypto", limit: args.limit || 10 });
        return {
          status: 200,
          body: jsonRpcResult(id, {
            content: [{ type: "text", text: JSON.stringify(report, null, 2) }],
            structuredContent: report,
          }),
        };
      } catch (err) {
        return {
          status: 200,
          body: jsonRpcResult(id, { isError: true, content: [{ type: "text", text: err.message }] }),
        };
      }
    }

    if (toolName === "get_fx_parity") {
      try {
        const report = await fetchFxRates({
          base: args.base || "USD",
          targets: args.targets || "EUR,GBP,JPY,CNY,BTC,ETH",
          amount: args.amount || 1,
        });
        return {
          status: 200,
          body: jsonRpcResult(id, {
            content: [{ type: "text", text: JSON.stringify(report, null, 2) }],
            structuredContent: report,
          }),
        };
      } catch (err) {
        return {
          status: 200,
          body: jsonRpcResult(id, { isError: true, content: [{ type: "text", text: err.message }] }),
        };
      }
    }

    if (toolName === "get_historical_token_prices") {
      try {
        const report = await fetchHistoricalPrices({
          coins: args.coins || "BTC,ETH,SOL",
          timestamp: args.timestamp || null,
        });
        return {
          status: 200,
          body: jsonRpcResult(id, {
            content: [{ type: "text", text: JSON.stringify(report, null, 2) }],
            structuredContent: report,
          }),
        };
      } catch (err) {
        return {
          status: 200,
          body: jsonRpcResult(id, { isError: true, content: [{ type: "text", text: err.message }] }),
        };
      }
    }

    if (toolName === "get_block_by_timestamp") {
      try {
        const report = await fetchBlockByTimestamp({
          chain: args.chain || "base",
          timestamp: args.timestamp || null,
        });
        return {
          status: 200,
          body: jsonRpcResult(id, {
            content: [{ type: "text", text: JSON.stringify(report, null, 2) }],
            structuredContent: report,
          }),
        };
      } catch (err) {
        return {
          status: 200,
          body: jsonRpcResult(id, { isError: true, content: [{ type: "text", text: err.message }] }),
        };
      }
    }

    if (toolName === "get_defi_protocol_tvl") {
      try {
        const report = await fetchProtocolTvl({
          protocol: args.protocol || "aave",
          days: args.days || 30,
        });
        return {
          status: 200,
          body: jsonRpcResult(id, {
            content: [{ type: "text", text: JSON.stringify(report, null, 2) }],
            structuredContent: report,
          }),
        };
      } catch (err) {
        return {
          status: 200,
          body: jsonRpcResult(id, { isError: true, content: [{ type: "text", text: err.message }] }),
        };
      }
    }

    if (toolName === "get_market_pulse_paid" || toolName === "get_news_sentiment_paid") {
      const isSentiment = toolName === "get_news_sentiment_paid";
      const resourceUrl = `${baseUrl}${isSentiment ? "/api/news-sentiment" : "/api/market-pulse"}`;
      const amountAtomic = isSentiment ? PRICING.newsSentimentAtomic : PRICING.marketPulseAtomic;
      const description = isSentiment
        ? "Live crypto & AI news sentiment feed ($0.005 Base USDC)"
        : "Live multi-venue crypto spot + 7d Fear & Greed regime ($0.005 Base USDC)";

      const paymentPayload = extractPaymentHeader(headers, params._meta);
      if (!paymentPayload) {
        return {
          status: 200,
          body: jsonRpcResult(id, {
            isError: true,
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  {
                    error: "402 Payment Required",
                    x402: buildPaymentRequiredBody({ amountAtomic, resourceUrl, description }),
                  },
                  null,
                  2
                ),
              },
            ],
          }),
        };
      }

      const settled = await verifyAndSettleX402({
        paymentPayload,
        amountAtomic,
        resourceUrl,
        description,
        preVerifyFn: async () => {
          return isSentiment
            ? await fetchNewsSentiment({ topic: args.topic || "crypto", limit: args.limit || 12 })
            : await fetchMarketPulse({ symbols: args.symbols || "BTC,ETH,SOL,USDC" });
        },
      });

      if (!settled.ok) {
        return {
          status: 200,
          body: jsonRpcResult(id, { isError: true, content: [{ type: "text", text: settled.reason }] }),
        };
      }

      const report = settled.preResult;
      return {
        status: 200,
        body: jsonRpcResult(id, {
          content: [{ type: "text", text: JSON.stringify({ ...report, paidBy: settled.payer }, null, 2) }],
          structuredContent: { ...report, paidBy: settled.payer },
        }),
      };
    }

    return { status: 200, body: jsonRpcError(id, -32601, `Unknown tool: ${toolName}`) };
  }

  return { status: 200, body: jsonRpcError(id, -32601, `Method not found: ${method}`) };
}
