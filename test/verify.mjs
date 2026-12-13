import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { EVM_PAYMENT_CHAINS, PAY_TO_ADDRESS } from "../src/config.js";
import {
  analyzeSentimentCorpus,
  classifyMarketRegime,
  normalizeCurrencyCode,
  normalizeLlamaChains,
  normalizeLlamaCoins,
  normalizeProtocolSlug,
  normalizeSymbols,
  normalizeUnixTimestamp,
  scoreHeadline,
  summarizeProtocolTvlPayload,
} from "../src/marketEngine.js";
import { routeRequest } from "../src/router.js";
import {
  buildSampleZipBuffer,
  buildZipBuffer,
  getKitManifest,
  issueKitToken,
  matchStablecoinTransferFromReceipt,
  verifyKitToken,
} from "../src/txVerifier.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function testSentimentAndRegime() {
  const bull = scoreHeadline("Spot Bitcoin ETF records surge in institutional inflow");
  assert.equal(bull.label, "BULLISH");
  assert.ok(bull.catalysts.includes("ETF_FLOW"));
  assert.ok(bull.polarity > 0);

  const bear = scoreHeadline("Major DeFi bridge exploit triggers $50M drain and crash");
  assert.equal(bear.label, "BEARISH");
  assert.ok(bear.catalysts.includes("SECURITY_INCIDENT"));
  assert.ok(bear.polarity < 0);

  const corpus = analyzeSentimentCorpus(
    [
      { title: "Spot Bitcoin ETF inflow milestone", source: "Test" },
      { title: "DeepSeek price hike pushes developers to multi-model routing", source: "Test" },
    ],
    "crypto"
  );
  assert.equal(corpus.articleCount, 2);
  assert.ok(corpus.auditReceipt.length === 64);

  const fear = classifyMarketRegime(12, -5.2);
  assert.equal(fear.regime, "EXTREME_FEAR_CAPITULATION");
  assert.equal(fear.volatilityAlert, true);

  assert.deepEqual(normalizeSymbols("btc, eth ,sol"), ["BTC", "ETH", "SOL"]);
  assert.throws(() => normalizeSymbols("INVALIDCOIN999"), /Unsupported symbol/);
  assert.equal(normalizeCurrencyCode("eur"), "EUR");
  assert.throws(() => normalizeCurrencyCode("X"), /Invalid currency code/);

  assert.deepEqual(normalizeLlamaCoins("BTC,base:0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913"), [
    "coingecko:bitcoin",
    "base:0x833589fcd6edb6e08f4c7c32d4f71b54bda02913",
  ]);
  assert.throws(() => normalizeLlamaCoins("badchain:0x123"), /Unsupported coin/);
  assert.deepEqual(normalizeLlamaChains("base,Ethereum"), ["base", "ethereum"]);
  assert.throws(() => normalizeLlamaChains("unknownchain"), /Unsupported chain/);
  assert.equal(normalizeUnixTimestamp("1733875200"), 1733875200);
  assert.equal(normalizeUnixTimestamp("2024-12-11T00:00:00Z"), 1733875200);
  assert.throws(() => normalizeUnixTimestamp("not-a-date"), /Invalid timestamp/);

  assert.equal(normalizeProtocolSlug("  Aave "), "aave");
  assert.throws(() => normalizeProtocolSlug("../etc"), /Invalid protocol slug/);
  const baseTs = 1733875200;
  const tvlSummary = summarizeProtocolTvlPayload(
    {
      name: "Aave",
      symbol: "AAVE",
      category: "Lending",
      mcap: 4_000_000_000,
      currentChainTvls: {
        Ethereum: 8_000_000_000,
        "Ethereum-borrowed": 5_000_000_000,
        Arbitrum: 2_000_000_000,
        borrowed: 6_000_000_000,
        staking: 200_000_000,
      },
      tvl: [
        { date: baseTs - 30 * 86400, totalLiquidityUSD: 8_000_000_000 },
        { date: baseTs - 7 * 86400, totalLiquidityUSD: 12_000_000_000 },
        { date: baseTs - 86400, totalLiquidityUSD: 9_500_000_000 },
        { date: baseTs, totalLiquidityUSD: 10_000_000_000 },
      ],
    },
    "aave",
    30
  );
  assert.equal(tvlSummary.currentTvlUsd, 10_000_000_000);
  assert.equal(tvlSummary.activeChainsCount, 2);
  assert.equal(tvlSummary.chainBreakdown[0].chain, "Ethereum");
  assert.equal(tvlSummary.chainBreakdown[0].sharePct, 80);
  assert.equal(tvlSummary.athTvlUsd, 12_000_000_000);
  assert.equal(tvlSummary.change30dPct, 25);
  assert.equal(tvlSummary.auxiliaryTotals.borrowed, 6_000_000_000);
  assert.equal(tvlSummary.mcapToTvl, 0.4);
  console.log("PASS testSentimentAndRegime");
}

function testZipAndMultiChainVerifier() {
  const manifest = getKitManifest();
  assert.equal(manifest.totalFiles, 10);
  const proZip = buildZipBuffer();
  assert.equal(proZip.subarray(0, 2).toString("utf8"), "PK");
  assert.ok(proZip.toString("utf8").includes("multi-venue-spot.mjs"));
  assert.ok(proZip.toString("utf8").includes("defillama-historical-oracle.mjs"));
  assert.ok(proZip.toString("utf8").includes("defillama-protocol-tvl.mjs"));

  const sampleZip = buildSampleZipBuffer();
  assert.equal(sampleZip.subarray(0, 2).toString("utf8"), "PK");
  assert.ok(sampleZip.toString("utf8").includes("market-feed-client.mjs"));

  const transferTopic = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
  const paddedTo = `0x000000000000000000000000${PAY_TO_ADDRESS.slice(2).toLowerCase()}`;
  const paddedFrom = "0x0000000000000000000000001111111111111111111111111111111111111111";
  const receipt = {
    status: "0x1",
    logs: [
      {
        address: EVM_PAYMENT_CHAINS.arbitrum.tokens.USDT.address,
        topics: [transferTopic, paddedFrom, paddedTo],
        data: `0x${(19_000_000n).toString(16).padStart(64, "0")}`,
      },
    ],
  };
  const match = matchStablecoinTransferFromReceipt(receipt, EVM_PAYMENT_CHAINS.arbitrum, 19);
  assert.ok(match);
  assert.equal(match.tokenSymbol, "USDT");
  assert.equal(match.amountUsd, 19);

  const tok = issueKitToken({ payer: match.from, chain: "arbitrum", tokenSymbol: "USDT", txHash: "0x" + "a".repeat(64), amountUsd: 19 });
  const verified = verifyKitToken(tok);
  assert.equal(verified.valid, true);
  assert.equal(verified.payload.tokenSymbol, "USDT");
  console.log("PASS testZipAndMultiChainVerifier");
}

async function testHttpRouter() {
  const server = http.createServer((req, res) => {
    routeRequest(req, res).catch((err) => {
      res.writeHead(500);
      res.end(err.message);
    });
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  const base = `http://127.0.0.1:${port}`;

  try {
    const home = await fetch(`${base}/`);
    assert.equal(home.status, 200);
    const html = await home.text();
    assert.ok(html.includes("dashboard.psyverse.fun/tracker.js"));
    assert.ok(html.includes("https://market.psyverse.fun/"));

    const headHome = await fetch(`${base}/`, { method: "HEAD" });
    assert.equal(headHome.status, 200);

    const headSitemap = await fetch(`${base}/sitemap.xml`, { method: "HEAD" });
    assert.equal(headSitemap.status, 200);

    const sampleZip = await fetch(`${base}/api/sample-kit`);
    assert.equal(sampleZip.status, 200);
    const zipBuf = Buffer.from(await sampleZip.arrayBuffer());
    assert.equal(zipBuf.subarray(0, 2).toString("utf8"), "PK");

    for (const ep of [
      "/api/market-pulse",
      "/api/news-sentiment",
      "/api/fx-rates",
      "/api/historical-prices",
      "/api/block-timestamp",
      "/api/protocol-tvl",
    ]) {
      const r402 = await fetch(`${base}${ep}`, { headers: { "x-forwarded-proto": "http" } });
      assert.equal(r402.status, 402);
      assert.ok(r402.headers.get("payment-required"));
      const body402 = await r402.json();
      assert.equal(body402.x402Version, 2);
      assert.equal(body402.accepts[0].payTo, PAY_TO_ADDRESS);
      const header402 = JSON.parse(Buffer.from(r402.headers.get("payment-required"), "base64").toString("utf8"));
      assert.deepEqual(header402, body402);
      const metadata = body402.extensions.bazaar;
      if (ep === "/api/historical-prices" || ep === "/api/block-timestamp") {
        const example = metadata.info.output.example;
        const historical = ep === "/api/historical-prices";
        assert.equal(example.endpoint, ep);
        assert.equal(body402.resource.url, base + ep);
        assert.equal(body402.accepts[0].amount, historical ? "4000" : "3000");
        assert.equal(body402.accepts[0].network, "eip155:8453");
        assert.equal(Number(metadata.info.input.queryParams.timestamp), example.requestedTimestamp);
        assert.ok(!metadata.tags.includes("fear-and-greed"));
        assert.ok(!("fearAndGreed" in example));
        if (historical) {
          assert.equal(example.coins[0].symbol, metadata.info.input.queryParams.coins);
          assert.equal(example.count, example.coins.length);
          assert.equal(example.coins[0].currentUsd, null);
          assert.equal(metadata.info.input.queryParams.includeCurrent, "false");
          assert.equal(example.coins[0].matchedTimestamp - example.requestedTimestamp, example.coins[0].timestampDeltaSec);
        } else {
          assert.equal(example.blocks[0].chain, metadata.info.input.queryParams.chain);
          assert.equal(example.blocks[0].blockTimestamp - example.requestedTimestamp, example.blocks[0].deltaSec);
        }
      }
    }

    const x402Doc = await (await fetch(`${base}/.well-known/x402.json`)).json();
    assert.equal(x402Doc.resources.length, 6);

    const mcpList = await fetch(`${base}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    });
    const listJson = await mcpList.json();
    assert.equal(listJson.result.tools.length, 8);
    assert.ok(listJson.result.tools.every((t) => t.annotations?.readOnlyHint === true));

    const mcpCall = await fetch(`${base}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 2,
        method: "tools/call",
        params: {
          name: "score_news_headlines",
          arguments: { headlines: ["Bitcoin ETF inflow surge", "DeFi exploit crash"] },
        },
      }),
    });
    const callJson = await mcpCall.json();
    assert.equal(callJson.result.structuredContent.articleCount, 2);

    const paidTool = await fetch(`${base}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: { name: "get_market_pulse_paid", arguments: { symbols: "BTC,ETH" } },
      }),
    });
    const paidJson = await paidTool.json();
    assert.equal(paidJson.result.isError, true);
    assert.ok(paidJson.result.content[0].text.includes("402 Payment Required"));

    console.log("PASS testHttpRouter");
  } finally {
    server.close();
  }
}

function testCliAndStdio() {
  const presetRun = spawnSync("node", ["bin/cli.mjs", "--preset", "bull-catalyst-news"], {
    cwd: ROOT,
    encoding: "utf8",
  });
  assert.equal(presetRun.status, 0);
  const parsed = JSON.parse(presetRun.stdout);
  assert.equal(parsed.articleCount, 4);

  const stdioRun = spawnSync(
    "node",
    ["bin/cli.mjs", "--stdio"],
    {
      cwd: ROOT,
      input:
        JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize" }) +
        "\n" +
        JSON.stringify({
          jsonrpc: "2.0",
          id: 2,
          method: "tools/call",
          params: { name: "score_news_headlines", arguments: { headlines: ["Base USDC volume hits record milestone"] } },
        }) +
        "\n",
      encoding: "utf8",
    }
  );
  assert.equal(stdioRun.status, 0);
  const lines = stdioRun.stdout.trim().split("\n").map((l) => JSON.parse(l));
  assert.equal(lines.length, 2);
  assert.equal(lines[1].result.structuredContent.overallLabel, "BULLISH");
  console.log("PASS testCliAndStdio");
}

testSentimentAndRegime();
testZipAndMultiChainVerifier();
await testHttpRouter();
testCliAndStdio();
console.log("ALL MARKETPULSE TESTS PASSED");
