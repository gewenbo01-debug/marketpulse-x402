#!/usr/bin/env node
/**
 * MarketPulse x402 CLI & local stdio MCP server.
 * Usage:
 *   marketpulse-x402 --stdio
 *   marketpulse-x402 --market [--symbols BTC,ETH,SOL]
 *   marketpulse-x402 --sentiment [--topic crypto]
 *   marketpulse-x402 --fx [--base USD --targets EUR,GBP,JPY,BTC --amount 1000]
 *   marketpulse-x402 --preset bull-catalyst-news
 */

import readline from "node:readline";
import { CANONICAL_URL } from "../src/config.js";
import {
  analyzeSentimentCorpus,
  classifyMarketRegime,
  fetchBlockByTimestamp,
  fetchFxRates,
  fetchHistoricalPrices,
  fetchMarketPulse,
  fetchNewsSentiment,
  fetchProtocolTvl,
  MARKET_PRESETS,
} from "../src/marketEngine.js";
import { handleMcpRequest } from "../src/mcp.js";

function parseArgs(argv) {
  const opts = { stdio: false, mode: null };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--stdio") opts.stdio = true;
    else if (a === "--market") opts.mode = "market";
    else if (a === "--sentiment") opts.mode = "sentiment";
    else if (a === "--fx") opts.mode = "fx";
    else if (a === "--historical") opts.mode = "historical";
    else if (a === "--block") opts.mode = "block";
    else if (a === "--protocol") {
      opts.mode = "protocol";
      if (argv[i + 1] && !argv[i + 1].startsWith("--")) opts.protocol = argv[++i];
    }
    else if (a === "--preset" && argv[i + 1]) {
      opts.mode = "preset";
      opts.preset = argv[++i];
    } else if (a === "--symbols" && argv[i + 1]) opts.symbols = argv[++i];
    else if (a === "--coins" && argv[i + 1]) opts.coins = argv[++i];
    else if (a === "--days" && argv[i + 1]) opts.days = Number(argv[++i]);
    else if (a === "--ts" && argv[i + 1]) opts.ts = argv[++i];
    else if (a === "--chain" && argv[i + 1]) opts.chain = argv[++i];
    else if (a === "--topic" && argv[i + 1]) opts.topic = argv[++i];
    else if (a === "--base" && argv[i + 1]) opts.base = argv[++i];
    else if (a === "--targets" && argv[i + 1]) opts.targets = argv[++i];
    else if (a === "--amount" && argv[i + 1]) opts.amount = Number(argv[++i]);
    else if (a === "--help" || a === "-h") opts.help = true;
  }
  return opts;
}

async function runStdio() {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  for await (const line of rl) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const req = JSON.parse(trimmed);
      const res = await handleMcpRequest({ body: req, headers: {}, baseUrl: CANONICAL_URL });
      if (req.id !== undefined && req.id !== null) {
        process.stdout.write(`${JSON.stringify(res.body)}\n`);
      }
    } catch (err) {
      process.stdout.write(
        `${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } })}\n`
      );
    }
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(
      [
        "MarketPulse x402 — Crypto Spot, Fear & Greed, News Sentiment & FX CLI + stdio MCP",
        "",
        "Options:",
        "  --stdio                  Run local stdio MCP server",
        "  --market                 Fetch live spot prices + 7d Fear & Greed regime",
        "  --sentiment              Fetch live CoinDesk/HN news sentiment & catalyst tags",
        "  --fx                     Fetch live 160+ fiat & crypto FX parity rates",
        "  --historical             Fetch batch historical token prices via DefiLlama",
        "  --block                  Resolve EVM/L2/Solana block height for a timestamp",
        "  --protocol [slug]        Fetch DeFi protocol historical TVL & per-chain breakdown",
        "  --preset <name>          Offline deterministic preset (extreme-fear-btc | bull-catalyst-news | usd-global-fx)",
        "  --symbols <list>         Crypto tickers (default BTC,ETH,SOL,USDC)",
        "  --coins <list>           Historical coins (BTC,ETH or base:0x...)",
        "  --chain <list>           Block lookup chains (default base,ethereum)",
        "  --ts <unix|iso>          Unix seconds or ISO-8601 UTC timestamp",
        "  --topic <kw>             News topic (default crypto)",
        "  --base <code>            FX base currency (default USD)",
        "  --targets <list>         FX target currencies",
        "  --amount <num>           FX conversion amount (default 1000)",
      ].join("\n")
    );
    return;
  }

  if (opts.stdio) {
    await runStdio();
    return;
  }

  let output;
  if (opts.mode === "preset") {
    const p = MARKET_PRESETS[opts.preset || "bull-catalyst-news"];
    if (!p) throw new Error(`Unknown preset: ${opts.preset}`);
    if (p.headlines) output = analyzeSentimentCorpus(p.headlines, "preset");
    else if (p.fngValue !== undefined) output = { preset: opts.preset, ...classifyMarketRegime(p.fngValue, p.btcChange24h) };
    else output = p;
  } else if (opts.mode === "sentiment") {
    output = await fetchNewsSentiment({ topic: opts.topic || "crypto", limit: 10 });
  } else if (opts.mode === "fx") {
    output = await fetchFxRates({
      base: opts.base || "USD",
      targets: opts.targets || "EUR,GBP,JPY,CNY,BTC,ETH",
      amount: opts.amount || 1000,
    });
  } else if (opts.mode === "historical") {
    output = await fetchHistoricalPrices({
      coins: opts.coins || opts.symbols || "BTC,ETH,SOL",
      timestamp: opts.ts || null,
    });
  } else if (opts.mode === "block") {
    output = await fetchBlockByTimestamp({
      chain: opts.chain || "base,ethereum",
      timestamp: opts.ts || null,
    });
  } else if (opts.mode === "protocol") {
    output = await fetchProtocolTvl({
      protocol: opts.protocol || "aave",
      days: opts.days || 30,
    });
  } else {
    output = await fetchMarketPulse({ symbols: opts.symbols || "BTC,ETH,SOL,USDC" });
  }

  console.log(JSON.stringify(output, null, 2));
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
