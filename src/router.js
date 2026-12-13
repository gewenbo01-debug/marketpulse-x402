/**
 * Unified HTTP router for local Node server and Vercel serverless deployment.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MARKETPULSE_GUIDES, PRICING, SERVICE_ID, SERVICE_VERSION } from "./config.js";
import {
  buildLlmsTxt,
  buildMcpDiscovery,
  buildOpenApiSpec,
  buildRobotsTxt,
  buildSitemapXml,
  buildX402Discovery,
} from "./discovery.js";
import {
  fetchBlockByTimestamp,
  fetchFxRates,
  fetchHistoricalPrices,
  fetchMarketPulse,
  fetchNewsSentiment,
  fetchProtocolTvl,
  normalizeCurrencyCode,
  normalizeLlamaChains,
  normalizeLlamaCoins,
  normalizeProtocolSlug,
  normalizeSymbols,
  normalizeTargets,
  normalizeUnixTimestamp,
} from "./marketEngine.js";
import { handleMcpRequest } from "./mcp.js";
import { renderBadgeSvg, renderGuidePage, renderHomePage, renderReportPage } from "./pages.js";
import {
  buildSampleZipBuffer,
  buildZipBuffer,
  getKitManifest,
  verifyKitToken,
  verifyOnChainStablecoinOrder,
} from "./txVerifier.js";
import {
  buildPaymentRequiredBody,
  encodeBase64Json,
  extractPaymentHeader,
  verifyAndSettleX402,
} from "./x402.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ICON_PATH = path.resolve(__dirname, "../public/icon.svg");
const OG_IMAGE_PATH = path.resolve(__dirname, "../public/og.png");

function getBaseUrl(req) {
  const proto = req.headers["x-forwarded-proto"] || "https";
  const host = req.headers["x-forwarded-host"] || req.headers.host || "market.psyverse.fun";
  return `${proto}://${host}`;
}

function send(res, status, contentType, body, extraHeaders = {}, isHead = false) {
  res.writeHead(status, {
    "Content-Type": contentType,
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS, HEAD",
    "Access-Control-Allow-Headers": "Content-Type, PAYMENT-SIGNATURE, X-PAYMENT, Authorization",
    "Access-Control-Expose-Headers": "PAYMENT-REQUIRED, PAYMENT-RESPONSE, X-PAYMENT-RESPONSE",
    ...extraHeaders,
  });
  res.end(isHead ? "" : body);
}

function sendJson(res, status, data, extraHeaders = {}, isHead = false) {
  send(res, status, "application/json; charset=utf-8", JSON.stringify(data, null, 2), extraHeaders, isHead);
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

async function handlePaidEndpoint({
  req,
  res,
  isHead,
  baseUrl,
  pathname,
  amountAtomic,
  description,
  bazaarMeta,
  validateAndRun,
}) {
  const resourceUrl = `${baseUrl}${pathname}`;
  let paymentPayload = null;
  try {
    paymentPayload = extractPaymentHeader(req.headers);
  } catch (err) {
    return sendJson(res, 400, { error: `Malformed payment header: ${err.message}` }, {}, isHead);
  }

  if (!paymentPayload) {
    const reqBody = buildPaymentRequiredBody({
      amountAtomic,
      resourceUrl,
      description,
      bazaarMeta,
    });
    return sendJson(
      res,
      402,
      reqBody,
      {
        "PAYMENT-REQUIRED": encodeBase64Json(reqBody),
        "X-PAYMENT-REQUIRED": encodeBase64Json(reqBody),
      },
      isHead
    );
  }

  const settled = await verifyAndSettleX402({
    paymentPayload,
    amountAtomic,
    resourceUrl,
    description,
    preVerifyFn: validateAndRun,
  });

  if (!settled.ok) {
    return sendJson(res, settled.status, { error: settled.reason }, {}, isHead);
  }

  const respMeta = encodeBase64Json({
    settled: true,
    payer: settled.payer,
    tx: settled.settlement?.transaction || null,
  });
  return sendJson(
    res,
    200,
    { ...settled.preResult, paidBy: settled.payer, settlement: settled.settlement },
    { "PAYMENT-RESPONSE": respMeta, "X-PAYMENT-RESPONSE": respMeta },
    isHead
  );
}

export async function routeRequest(req, res) {
  const rawMethod = (req.method || "GET").toUpperCase();
  const isHead = rawMethod === "HEAD";
  const method = isHead ? "GET" : rawMethod;

  if (rawMethod === "OPTIONS") {
    return send(res, 204, "text/plain", "");
  }

  const baseUrl = getBaseUrl(req);
  const parsedUrl = new URL(req.url || "/", baseUrl);
  const pathname = parsedUrl.pathname;
  const query = Object.fromEntries(parsedUrl.searchParams.entries());

  if (pathname === "/" && method === "GET") {
    return send(res, 200, "text/html; charset=utf-8", renderHomePage(baseUrl), {}, isHead);
  }

  if (pathname === "/icon.svg" && method === "GET") {
    const svg = fs.existsSync(ICON_PATH)
      ? fs.readFileSync(ICON_PATH, "utf8")
      : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="#10b981"/></svg>';
    return send(res, 200, "image/svg+xml; charset=utf-8", svg, {}, isHead);
  }

  if (pathname === "/og.png" && method === "GET" && fs.existsSync(OG_IMAGE_PATH)) {
    return send(res, 200, "image/png", fs.readFileSync(OG_IMAGE_PATH), {}, isHead);
  }

  if (pathname.startsWith("/guides/") && method === "GET") {
    const slug = pathname.replace("/guides/", "").replace(/\/+$/, "");
    const guide = MARKETPULSE_GUIDES.find((g) => g.slug === slug);
    if (!guide) {
      return sendJson(res, 404, { error: "Guide not found" }, {}, isHead);
    }
    return send(res, 200, "text/html; charset=utf-8", renderGuidePage(guide), {}, isHead);
  }

  if (pathname === "/api/health" && method === "GET") {
    return sendJson(
      res,
      200,
      { ok: true, service: SERVICE_ID, version: SERVICE_VERSION, timestamp: new Date().toISOString() },
      {},
      isHead
    );
  }

  if ((pathname === "/.well-known/x402.json" || pathname === "/.well-known/x402") && method === "GET") {
    return sendJson(res, 200, buildX402Discovery(baseUrl), {}, isHead);
  }

  if (pathname === "/.well-known/mcp.json" && method === "GET") {
    return sendJson(res, 200, buildMcpDiscovery(baseUrl), {}, isHead);
  }

  if (pathname === "/openapi.json" && method === "GET") {
    return sendJson(res, 200, buildOpenApiSpec(baseUrl), {}, isHead);
  }

  if (pathname === "/llms.txt" && method === "GET") {
    return send(res, 200, "text/plain; charset=utf-8", buildLlmsTxt(baseUrl), {}, isHead);
  }

  if (pathname === "/sitemap.xml" && method === "GET") {
    return send(res, 200, "application/xml; charset=utf-8", buildSitemapXml(baseUrl), {}, isHead);
  }

  if (pathname === "/robots.txt" && method === "GET") {
    return send(res, 200, "text/plain; charset=utf-8", buildRobotsTxt(baseUrl), {}, isHead);
  }

  if (pathname === "/badge.svg" && method === "GET") {
    try {
      const pulse = await fetchMarketPulse({ symbols: query.symbols || "BTC,ETH,SOL" });
      return send(
        res,
        200,
        "image/svg+xml; charset=utf-8",
        renderBadgeSvg({
          fngValue: pulse.fearAndGreed?.current?.value ?? 50,
          regime: pulse.regime?.regime || "NEUTRAL",
        }),
        { "Cache-Control": "public, max-age=180" },
        isHead
      );
    } catch {
      return send(res, 200, "image/svg+xml; charset=utf-8", renderBadgeSvg({ error: true }), {}, isHead);
    }
  }

  if (pathname === "/report" && method === "GET") {
    try {
      const symbols = query.symbols || "BTC,ETH,SOL,USDC";
      const [market, sentiment, fx] = await Promise.all([
        fetchMarketPulse({ symbols }),
        fetchNewsSentiment({ topic: query.topic || "crypto", limit: 6 }),
        fetchFxRates({ base: query.base || "USD", targets: "EUR,GBP,JPY,CNY,BTC,ETH", amount: 1000 }),
      ]);
      return send(res, 200, "text/html; charset=utf-8", renderReportPage({ market, sentiment, fx }, symbols), {}, isHead);
    } catch (err) {
      return sendJson(res, 400, { error: err.message }, {}, isHead);
    }
  }

  if (pathname === "/api/kit-manifest" && method === "GET") {
    return sendJson(res, 200, getKitManifest(), {}, isHead);
  }

  if (pathname === "/api/sample-kit" && method === "GET") {
    const zip = buildSampleZipBuffer();
    return send(
      res,
      200,
      "application/zip",
      zip,
      {
        "Content-Disposition": 'attachment; filename="marketpulse-sample-kit.zip"',
        "Content-Length": String(zip.length),
      },
      isHead
    );
  }

  if (pathname === "/api/sample/market" && method === "GET") {
    try {
      const out = await fetchMarketPulse({ symbols: query.symbols || "BTC,ETH,SOL,USDC" });
      return sendJson(res, 200, out, {}, isHead);
    } catch (err) {
      return sendJson(res, 400, { error: err.message }, {}, isHead);
    }
  }

  if (pathname === "/api/sample/sentiment" && method === "GET") {
    try {
      const out = await fetchNewsSentiment({ topic: query.topic || "crypto", limit: Number(query.limit || 8) });
      return sendJson(res, 200, out, {}, isHead);
    } catch (err) {
      return sendJson(res, 400, { error: err.message }, {}, isHead);
    }
  }

  if (pathname === "/api/sample/fx" && method === "GET") {
    try {
      const out = await fetchFxRates({
        base: query.base || "USD",
        targets: query.targets || "EUR,GBP,JPY,CNY,SGD,BTC,ETH,SOL",
        amount: query.amount || 1000,
      });
      return sendJson(res, 200, out, {}, isHead);
    } catch (err) {
      return sendJson(res, 400, { error: err.message }, {}, isHead);
    }
  }

  if (pathname === "/api/sample/historical" && method === "GET") {
    try {
      const out = await fetchHistoricalPrices({
        coins: query.coins || "BTC,ETH,SOL",
        timestamp: query.timestamp || null,
      });
      return sendJson(res, 200, out, {}, isHead);
    } catch (err) {
      return sendJson(res, 400, { error: err.message }, {}, isHead);
    }
  }

  if (pathname === "/api/sample/block" && method === "GET") {
    try {
      const out = await fetchBlockByTimestamp({
        chain: query.chain || "base,ethereum",
        timestamp: query.timestamp || null,
      });
      return sendJson(res, 200, out, {}, isHead);
    } catch (err) {
      return sendJson(res, 400, { error: err.message }, {}, isHead);
    }
  }

  if (pathname === "/api/sample/protocol" && method === "GET") {
    try {
      const out = await fetchProtocolTvl({
        protocol: query.protocol || "aave",
        days: Number(query.days || 30),
      });
      return sendJson(res, 200, out, {}, isHead);
    } catch (err) {
      return sendJson(res, 400, { error: err.message }, {}, isHead);
    }
  }

  if (pathname === "/api/market-pulse" && (method === "GET" || method === "POST")) {
    let input = { symbols: query.symbols || "BTC,ETH,SOL,USDC" };
    if (method === "POST") {
      try {
        const body = await readJsonBody(req);
        if (body?.symbols) input = { symbols: body.symbols };
      } catch {}
    }
    return handlePaidEndpoint({
      req,
      res,
      isHead,
      baseUrl,
      pathname,
      amountAtomic: PRICING.marketPulseAtomic,
      description: "Live multi-venue crypto spot prices + 7-day Fear & Greed Index + deterministic market regime ($0.005 Base USDC)",
      bazaarMeta: {
        queryParams: { symbols: "BTC,ETH,SOL,USDC" },
        querySchema: {
          type: "object",
          properties: {
            symbols: { type: "string", description: "Comma-separated crypto tickers (up to 15)" },
          },
        },
      },
      validateAndRun: async () => {
        normalizeSymbols(input.symbols);
        return await fetchMarketPulse({ symbols: input.symbols });
      },
    });
  }

  if (pathname === "/api/news-sentiment" && (method === "GET" || method === "POST")) {
    let input = { topic: query.topic || "crypto", limit: Number(query.limit || 12) };
    if (method === "POST") {
      try {
        const body = await readJsonBody(req);
        input = {
          topic: body?.topic || input.topic,
          limit: Number(body?.limit || input.limit),
          customHeadlines: Array.isArray(body?.headlines) ? body.headlines.map((h) => ({ title: String(h) })) : null,
        };
      } catch {}
    }
    return handlePaidEndpoint({
      req,
      res,
      isHead,
      baseUrl,
      pathname,
      amountAtomic: PRICING.newsSentimentAtomic,
      description: "Live CoinDesk RSS + HN Algolia crypto & AI news sentiment index + catalyst tags ($0.005 Base USDC)",
      bazaarMeta: {
        queryParams: { topic: "crypto", limit: "12" },
        querySchema: {
          type: "object",
          properties: {
            topic: { type: "string", description: "Topic keyword (default crypto)" },
            limit: { type: "integer", description: "Max headlines 1-25" },
          },
        },
        outputExample: {
          service: "marketpulse-x402",
          topic: "crypto",
          sentimentIndex: 62,
          overallLabel: "BULLISH",
          articleCount: 12,
        },
      },
      validateAndRun: async () => await fetchNewsSentiment(input),
    });
  }

  if (pathname === "/api/fx-rates" && (method === "GET" || method === "POST")) {
    let input = {
      base: query.base || "USD",
      targets: query.targets || "EUR,GBP,JPY,CNY,SGD,BTC,ETH,SOL",
      amount: query.amount || 1,
    };
    if (method === "POST") {
      try {
        const body = await readJsonBody(req);
        input = {
          base: body?.base || input.base,
          targets: body?.targets || input.targets,
          amount: body?.amount ?? input.amount,
        };
      } catch {}
    }
    return handlePaidEndpoint({
      req,
      res,
      isHead,
      baseUrl,
      pathname,
      amountAtomic: PRICING.fxRatesAtomic,
      description: "Live 160+ fiat currency & crypto parity FX conversion matrix ($0.003 Base USDC)",
      bazaarMeta: {
        queryParams: { base: "USD", targets: "EUR,GBP,JPY,CNY,BTC,ETH", amount: "1000" },
        querySchema: {
          type: "object",
          properties: {
            base: { type: "string", description: "Base currency code (default USD)" },
            targets: { type: "string", description: "Comma-separated target currency codes" },
            amount: { type: "number", description: "Amount in base currency" },
          },
        },
        outputExample: {
          service: "marketpulse-x402",
          base: "USD",
          amount: 1000,
          rates: { EUR: 0.918, GBP: 0.785, JPY: 151.4 },
        },
      },
      validateAndRun: async () => {
        normalizeCurrencyCode(input.base);
        normalizeTargets(input.targets);
        return await fetchFxRates(input);
      },
    });
  }

  if (pathname === "/api/historical-prices" && (method === "GET" || method === "POST")) {
    let input = {
      coins: query.coins || "BTC,ETH,SOL",
      timestamp: query.timestamp || null,
      includeCurrent: query.includeCurrent !== "false",
    };
    if (method === "POST") {
      try {
        const body = await readJsonBody(req);
        input = {
          coins: body?.coins || input.coins,
          timestamp: body?.timestamp ?? input.timestamp,
          includeCurrent: body?.includeCurrent ?? input.includeCurrent,
        };
      } catch {}
    }
    return handlePaidEndpoint({
      req,
      res,
      isHead,
      baseUrl,
      pathname,
      amountAtomic: PRICING.historicalPricesAtomic,
      description: "Batch historical token prices by ticker or chain:address at any timestamp via DefiLlama ($0.004 Base USDC)",
      bazaarMeta: {
        name: "MarketPulse Historical Token Prices",
        tags: ["crypto-prices", "historical-data", "backtesting", "x402"],
        outputExample: {
          service: "marketpulse-x402", endpoint: "/api/historical-prices",
          requestedTimestamp: 1733875200, source: "coins.llama.fi", count: 1,
          coins: [{ coin: "coingecko:bitcoin", symbol: "BTC", historicalUsd: 96643,
            confidence: 0.99, matchedTimestamp: 1733875198, timestampDeltaSec: -2,
            currentUsd: null, deltaUsd: null, deltaPct: null }],
        },
        queryParams: { coins: "BTC", timestamp: "1733875200", includeCurrent: "false" },
        querySchema: {
          type: "object",
          properties: {
            coins: { type: "string", description: "Tickers or chain:0x... token IDs (up to 15)" },
            timestamp: { type: "string", description: "Unix seconds or ISO-8601 date" },
            includeCurrent: { type: "string", enum: ["true", "false"], description: "Use false for historical-only lookups" },
          },
        },
      },
      validateAndRun: async () => {
        normalizeLlamaCoins(input.coins);
        normalizeUnixTimestamp(input.timestamp, 7);
        return await fetchHistoricalPrices(input);
      },
    });
  }

  if (pathname === "/api/block-timestamp" && (method === "GET" || method === "POST")) {
    let input = {
      chain: query.chain || "base",
      timestamp: query.timestamp || null,
    };
    if (method === "POST") {
      try {
        const body = await readJsonBody(req);
        input = {
          chain: body?.chain || input.chain,
          timestamp: body?.timestamp ?? input.timestamp,
        };
      } catch {}
    }
    return handlePaidEndpoint({
      req,
      res,
      isHead,
      baseUrl,
      pathname,
      amountAtomic: PRICING.blockTimestampAtomic,
      description: "Block height and returned timestamp offset for EVM/L2/Solana via DefiLlama ($0.003 Base USDC)",
      bazaarMeta: {
        name: "MarketPulse Block by Timestamp",
        tags: ["evm", "block-height", "historical-data", "x402"],
        outputExample: {
          service: "marketpulse-x402", endpoint: "/api/block-timestamp",
          requestedTimestamp: 1733875200, source: "coins.llama.fi",
          blocks: [{ chain: "base", height: 23542926,
            blockTimestamp: 1733875199, blockIsoUtc: "2024-12-10T23:59:59.000Z", deltaSec: -1 }],
        },
        queryParams: { chain: "base", timestamp: "1733875200" },
        querySchema: {
          type: "object",
          properties: {
            chain: { type: "string", description: "Chain or comma-separated chains (base,ethereum,arbitrum,optimism,polygon,bsc,avax,solana)" },
            timestamp: { type: "string", description: "Unix seconds or ISO-8601 date" },
          },
        },
      },
      validateAndRun: async () => {
        normalizeLlamaChains(input.chain);
        normalizeUnixTimestamp(input.timestamp, 7);
        return await fetchBlockByTimestamp(input);
      },
    });
  }

  if (pathname === "/api/protocol-tvl" && (method === "GET" || method === "POST")) {
    let input = {
      protocol: query.protocol || "aave",
      days: Number(query.days || 30),
    };
    if (method === "POST") {
      try {
        const body = await readJsonBody(req);
        input = {
          protocol: body?.protocol || input.protocol,
          days: Number(body?.days ?? input.days),
        };
      } catch {}
    }
    return handlePaidEndpoint({
      req,
      res,
      isHead,
      baseUrl,
      pathname,
      amountAtomic: PRICING.protocolTvlAtomic,
      description: "DeFi protocol historical TVL, 1d/7d/30d deltas, ATH drawdown, and per-chain breakdown via DefiLlama ($0.004 Base USDC)",
      bazaarMeta: {
        queryParams: { protocol: "aave", days: "30" },
        querySchema: {
          type: "object",
          properties: {
            protocol: { type: "string", description: "DefiLlama protocol slug (e.g. aave, lido, uniswap, pendle)" },
            days: { type: "integer", description: "Historical TVL window in days (7-90)" },
          },
        },
        outputExample: {
          service: "marketpulse-x402",
          protocol: "aave",
          currentTvlUsd: 13667453377,
          activeChainsCount: 15,
        },
      },
      validateAndRun: async () => {
        normalizeProtocolSlug(input.protocol);
        return await fetchProtocolTvl(input);
      },
    });
  }

  if (pathname === "/api/verify-tx" && method === "POST") {
    try {
      const body = await readJsonBody(req);
      const result = await verifyOnChainStablecoinOrder({ chain: body.chain, txHash: body.txHash });
      return sendJson(res, result.status, result, {}, isHead);
    } catch (err) {
      return sendJson(res, 400, { error: err.message }, {}, isHead);
    }
  }

  if (pathname === "/api/download-kit" && method === "GET") {
    const check = verifyKitToken(query.token);
    if (!check.valid) {
      return sendJson(res, 401, { error: `Unauthorized: ${check.reason}` }, {}, isHead);
    }
    const zip = buildZipBuffer();
    return send(
      res,
      200,
      "application/zip",
      zip,
      {
        "Content-Disposition": 'attachment; filename="marketpulse-quant-kit-v1.0.zip"',
        "Content-Length": String(zip.length),
      },
      isHead
    );
  }

  if (pathname === "/mcp") {
    if (method === "GET") {
      return sendJson(res, 200, buildMcpDiscovery(baseUrl), {}, isHead);
    }
    if (method === "POST") {
      try {
        const body = await readJsonBody(req);
        const mcpRes = await handleMcpRequest({ body, headers: req.headers, baseUrl });
        return sendJson(res, mcpRes.status, mcpRes.body, {}, isHead);
      } catch (err) {
        return sendJson(res, 400, { jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } }, {}, isHead);
      }
    }
  }

  return sendJson(res, 404, { error: "Not found", path: pathname }, {}, isHead);
}
