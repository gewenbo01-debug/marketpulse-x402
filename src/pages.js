/**
 * Server-rendered MarketPulse x402 UI, shareable reports, SVG badges, and SEO guide pages.
 */

import {
  CANONICAL_URL,
  EVM_PAYMENT_CHAINS,
  GITHUB_REPO_URL,
  GLAMA_BADGE_URL,
  GLAMA_CONNECTOR_URL,
  HUB_URL,
  MARKETPULSE_GUIDES,
  PAYMENT_PORTAL,
  PAYPAL_URL,
  PAY_TO_ADDRESS,
  PRICING,
  SERVICE_NAME,
} from "./config.js";
import { getKitManifest } from "./txVerifier.js";

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function layoutHtml({ title, description, canonicalUrl, extraHead = "", bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="author" content="Gewenbo" />
  <link rel="canonical" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="en" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(canonicalUrl)}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonicalUrl)}" />
  <meta property="og:site_name" content="Psyverse" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="${CANONICAL_URL}/og.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${CANONICAL_URL}/og.png" />
  <meta name="theme-color" content="#090d16" />
  <link rel="icon" href="/icon.svg" type="image/svg+xml" />
  <script defer src="https://dashboard.psyverse.fun/tracker.js"></script>
  ${extraHead}
  <style>
    :root { --bg: #090d16; --card: #101727; --bd: #1e2e46; --ink: #f8fafc; --muted: #94a3b8; --accent: #10b981; --accent2: #fbbf24; --good: #34d399; --warn: #fbbf24; --bad: #fb7185; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: radial-gradient(circle at top right, #0b2922 0%, var(--bg) 54%); color: var(--ink); line-height: 1.6; }
    a { color: #6ee7b7; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 1040px; margin: 0 auto; padding: 60px 20px 64px; }
    .nav { display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--bd); padding-bottom: 16px; margin-bottom: 26px; }
    .brand { font-weight: 800; font-size: 1.15rem; color: #fff; display: flex; align-items: center; gap: 8px; }
    .nav-links { display: flex; flex-wrap: wrap; gap: 14px; font-size: 0.9rem; }
    .card { background: var(--card); border: 1px solid var(--bd); border-radius: 14px; padding: 22px; margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; }
    h1 { font-size: 2.0rem; line-height: 1.22; margin: 0 0 12px; }
    h2 { font-size: 1.26rem; margin: 0 0 12px; }
    p { color: var(--muted); margin: 0 0 12px; }
    input, select, textarea { width: 100%; padding: 11px 14px; border-radius: 10px; border: 1px solid #2b4258; background: #050811; color: #fff; font-size: 0.94rem; }
    button, .btn { display: inline-block; cursor: pointer; background: var(--accent); color: #042f2e; font-weight: 800; border: none; border-radius: 10px; padding: 11px 18px; font-size: 0.94rem; }
    .btn-ghost { background: transparent; border: 1px solid #2d4b5e; color: #e2e8f0; }
    .pill { display: inline-block; font-size: 0.78rem; padding: 3px 10px; border-radius: 999px; border: 1px solid #275148; color: #a7f3d0; margin-right: 6px; margin-bottom: 6px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.84rem; }
    pre { background: #050811; border: 1px solid var(--bd); border-radius: 10px; padding: 14px; overflow-x: auto; font-size: 0.82rem; color: #e2e8f0; white-space: pre-wrap; word-break: break-word; }
    .score-big { font-size: 2.2rem; font-weight: 800; }
    .pos { color: var(--good); font-weight: 700; }
    .neg { color: var(--bad); font-weight: 700; }
    .neu { color: var(--warn); font-weight: 700; }
    table { width: 100%; border-collapse: collapse; font-size: 0.88rem; margin-top: 10px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--bd); }
    footer { border-top: 1px solid var(--bd); margin-top: 40px; padding-top: 20px; font-size: 0.86rem; color: var(--muted); display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; align-items: center; }
  </style>
</head>
<body>
  <div class="wrap">
    <nav class="nav">
      <a href="/" class="brand">📈 ${esc(SERVICE_NAME)}</a>
      <div class="nav-links">
        <a href="/guides/crypto-fear-greed-x402-api">Guides</a>
        <a href="/openapi.json">OpenAPI</a>
        <a href="/llms.txt">llms.txt</a>
        <a href="${esc(HUB_URL)}" target="_blank" rel="noopener">$59 Bundle</a>
        <a href="${esc(GITHUB_REPO_URL)}" target="_blank" rel="noopener">GitHub</a>
      </div>
    </nav>
    ${bodyHtml}
    <footer>
      <div>
        Built by <a href="https://github.com/gewenbo01-debug" target="_blank" rel="noopener">gewenbo.eth</a> ·
        <a href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">Payment Portal</a> ·
        <a href="${esc(GLAMA_CONNECTOR_URL)}" target="_blank" rel="noopener">Glama MCP Connector</a>
      </div>
      <a href="${esc(GLAMA_CONNECTOR_URL)}" target="_blank" rel="noopener">
        <img src="${esc(GLAMA_BADGE_URL)}" alt="MarketPulse x402 MCP connector" height="24" />
      </a>
    </footer>
  </div>
</body>
</html>`;
}

export function renderHomePage(baseUrl = CANONICAL_URL) {
  const manifest = getKitManifest();
  const chainOptions = Object.entries(EVM_PAYMENT_CHAINS)
    .map(([k, v]) => `<option value="${k}">${esc(v.name)} (${Object.keys(v.tokens).join(" / ")})</option>`)
    .join("");

  const jsonLd = `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SERVICE_NAME,
    applicationCategory: "FinanceApplication",
    operatingSystem: "Any",
    url: `${CANONICAL_URL}/`,
    description:
      "Zero-API-key Crypto Spot, 7-Day Fear & Greed Regime, Multi-Source News Sentiment & 160+ FX Conversion Oracle for autonomous agents.",
    offers: { "@type": "Offer", price: String(PRICING.quantKitUsd), priceCurrency: "USD" },
  })}</script>`;

  const bodyHtml = `
    <section class="card">
      <h1>Stop Losing $199/mo to CoinGecko 429s: Live Fear &amp; Greed, News Sentiment &amp; 160+ FX Rates</h1>
      <div>
        <span class="pill">Zero API Keys</span>
        <span class="pill">7d Fear &amp; Greed + Spot Regime</span>
        <span class="pill">Historical Prices &amp; Block-by-TS</span>
        <span class="pill">160+ Fiat &amp; Crypto FX</span>
        <span class="pill">x402 Base USDC ($0.003–$0.005)</span>
      </div>
      <p>
        Single-vendor market APIs cost <strong>$49–$299/month</strong> and fail with HTTP 429 during sharp BTC volatility.
        After <strong>78 tests</strong> across CoinGecko, Coinbase fallback, Fear &amp; Greed, CoinTelegraph/CoinDesk RSS, HN Algolia, and ExchangeRate feeds, we wired a multi-venue fallback + deterministic catalyst scorer — <strong>so</strong> your agents read live spot regimes, news sentiment, and FX parity in one 40ms call.
      </p>
      <p>
        Run the live market probe free below, download the <strong>free 2-file sample starter ZIP</strong>, wire <code class="mono">${esc(baseUrl)}/mcp</code>, or unlock the <strong>$19 ${manifest.totalFiles}-file Quant Feed Kit ZIP</strong> (included inside the <a href="${esc(HUB_URL)}" target="_blank" rel="noopener"><strong>$59 Sovereign AI All-35-Kit Bundle</strong></a>).
      </p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px;">
        <a class="btn" href="#probe">Run Live Feed Probe</a>
        <a class="btn btn-ghost" href="/api/sample-kit">Download Free Sample Kit ZIP</a>
        <a class="btn btn-ghost" href="/report?symbols=BTC,ETH,SOL,USDC">Open Shareable Report</a>
      </div>
    </section>

    <section class="card" id="probe">
      <h2>1. Live Multi-Venue Spot, Fear &amp; Greed, Sentiment &amp; FX Probe (Free Preview)</h2>
      <p>Fetch live CoinGecko + Coinbase spot prices, 7-day Fear &amp; Greed history, CoinDesk/HN catalyst sentiment, or 160+ FX conversions right now:</p>
      <div class="grid" style="margin-bottom:12px;">
        <div>
          <label for="symInput" class="mono">Crypto Symbols (Spot + Regime)</label>
          <input id="symInput" value="BTC,ETH,SOL,USDC" />
        </div>
        <div>
          <label for="topicInput" class="mono">News Sentiment Topic</label>
          <input id="topicInput" value="crypto" />
        </div>
        <div>
          <label for="fxInput" class="mono">FX Base &amp; Amount (to EUR,GBP,JPY,CNY,BTC,ETH)</label>
          <input id="fxInput" value="USD:1000" />
        </div>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;">
        <button id="runMarketBtn" type="button">Fetch Spot + Fear &amp; Greed</button>
        <button id="runSentBtn" type="button" class="btn-ghost">Fetch News Sentiment</button>
        <button id="runFxBtn" type="button" class="btn-ghost">Fetch FX Parity</button>
        <button id="runHistBtn" type="button" class="btn-ghost">Fetch Historical Prices</button>
        <button id="runBlockBtn" type="button" class="btn-ghost">Fetch Block at Timestamp</button>
        <button id="runProtoBtn" type="button" class="btn-ghost">Fetch Protocol TVL</button>
      </div>
      <div id="probeResult" style="margin-top:16px;">
        <p class="mono">Click any feed button above to inspect live zero-key JSON output and SHA-256 auditReceipt.</p>
      </div>
    </section>

    <section class="grid">
      <div class="card">
        <h2>2. Six Machine-Payable x402 Endpoints</h2>
        <table>
          <thead><tr><th>Endpoint</th><th>Output</th><th>Price</th></tr></thead>
          <tbody>
            <tr><td class="mono">/api/market-pulse</td><td>Spot + 7d F&amp;G + Regime</td><td>$0.005</td></tr>
            <tr><td class="mono">/api/news-sentiment</td><td>RSS/HN Catalyst Index</td><td>$0.005</td></tr>
            <tr><td class="mono">/api/fx-rates</td><td>160+ Fiat &amp; Crypto FX</td><td>$0.003</td></tr>
            <tr><td class="mono">/api/historical-prices</td><td>DefiLlama Batch History</td><td>$0.004</td></tr>
            <tr><td class="mono">/api/block-timestamp</td><td>EVM/L2 Block by Time</td><td>$0.003</td></tr>
            <tr><td class="mono">/api/protocol-tvl</td><td>Protocol TVL &amp; Chains</td><td>$0.004</td></tr>
          </tbody>
        </table>
        <pre class="mono">npx -y github:gewenbo01-debug/marketpulse-x402 --market --symbols BTC,ETH,SOL</pre>
      </div>

      <div class="card">
        <h2>3. Remote MCP &amp; Local stdio CLI</h2>
        <p>Wire 8 read-only annotated tools (<code class="mono">get_market_pulse</code>, <code class="mono">get_defi_protocol_tvl</code>, <code class="mono">get_historical_token_prices</code>, <code class="mono">get_block_by_timestamp</code>, <code class="mono">score_news_headlines</code>, <code class="mono">get_fx_parity</code>, plus x402 paid tools) into Claude or Cursor:</p>
        <pre class="mono">{
  "mcpServers": {
    "marketpulse": {
      "url": "${esc(baseUrl)}/mcp"
    }
  }
}</pre>
      </div>
    </section>

    <section class="card" id="kit">
      <h2>4. Download the $19 MarketPulse Quant Feed Kit ZIP (${manifest.totalFiles} Files, 0 npm Deps)</h2>
      <p>Ships multi-venue CoinGecko + Coinbase fallback, 7d Fear &amp; Greed regime classifier, RSS/HN sentiment scorer, 160+ FX converter, x402 paywall, stdio MCP server, and GitHub Actions hourly digest.</p>
      <details style="margin:12px 0;">
        <summary class="mono" style="cursor:pointer;color:#6ee7b7;">Inspect all ${manifest.totalFiles} files (${manifest.totalBytes} bytes) inside marketpulse-quant-kit-v1.0.zip</summary>
        <table>
          <thead><tr><th>File</th><th>Lines</th><th>Bytes</th></tr></thead>
          <tbody>
            ${manifest.files.map((f) => `<tr><td class="mono">${esc(f.path)}</td><td>${f.lines}</td><td>${f.bytes}</td></tr>`).join("")}
          </tbody>
        </table>
      </details>
      <div class="grid">
        <div>
          <label for="chainSel" class="mono">EVM Chain (USDC / USDT &ge; $19)</label>
          <select id="chainSel">${chainOptions}</select>
        </div>
        <div>
          <label for="txInput" class="mono">Transaction Hash (to ${esc(PAY_TO_ADDRESS)})</label>
          <input id="txInput" placeholder="0x..." />
        </div>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px;align-items:center;">
        <button id="verifyTxBtn" type="button">Verify On-Chain &amp; Unlock ZIP</button>
        <a class="btn btn-ghost" href="${esc(PAYPAL_URL)}" target="_blank" rel="noopener">Pay $19 via PayPal</a>
        <a class="btn btn-ghost" href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">WeChat / Alipay / ENS</a>
        <a class="btn btn-ghost" href="${esc(HUB_URL)}" target="_blank" rel="noopener">$59 All-35-Kit Bundle (Save $806)</a>
      </div>
      <div id="verifyOut" style="margin-top:12px;"></div>
    </section>

    <section class="card">
      <h2>5. Quant Feed &amp; Integration Guides</h2>
      <div class="grid">
        ${MARKETPULSE_GUIDES.map(
          (g) => `<div style="border:1px solid var(--bd);border-radius:10px;padding:14px;">
            <a href="/guides/${esc(g.slug)}"><strong>${esc(g.title)}</strong></a>
            <p style="font-size:0.86rem;margin-top:6px;">${esc(g.description)}</p>
          </div>`
        ).join("")}
      </div>
    </section>

    <script>
      async function runProbe(url) {
        const out = document.getElementById("probeResult");
        out.innerHTML = '<p class="mono">Fetching live feed...</p>';
        try {
          const res = await fetch(url);
          const d = await res.json();
          out.innerHTML = '<pre>' + JSON.stringify(d, null, 2).replace(/</g, "&lt;") + '</pre>';
        } catch (err) {
          out.innerHTML = '<p class="neg">' + err.message + '</p>';
        }
      }
      document.getElementById("runMarketBtn").addEventListener("click", () => {
        const syms = document.getElementById("symInput").value.trim() || "BTC,ETH,SOL,USDC";
        runProbe("/api/sample/market?symbols=" + encodeURIComponent(syms));
      });
      document.getElementById("runSentBtn").addEventListener("click", () => {
        const topic = document.getElementById("topicInput").value.trim() || "crypto";
        runProbe("/api/sample/sentiment?topic=" + encodeURIComponent(topic));
      });
      document.getElementById("runFxBtn").addEventListener("click", () => {
        const parts = (document.getElementById("fxInput").value.trim() || "USD:1000").split(":");
        const base = (parts[0] || "USD").trim();
        const amt = Number(parts[1] || 1000) || 1000;
        runProbe("/api/sample/fx?base=" + encodeURIComponent(base) + "&amount=" + encodeURIComponent(amt));
      });
      document.getElementById("runHistBtn").addEventListener("click", () => {
        const syms = document.getElementById("symInput").value.trim() || "BTC,ETH,SOL";
        runProbe("/api/sample/historical?coins=" + encodeURIComponent(syms));
      });
      document.getElementById("runBlockBtn").addEventListener("click", () => {
        runProbe("/api/sample/block?chain=base,ethereum,arbitrum");
      });
      document.getElementById("runProtoBtn").addEventListener("click", () => {
        runProbe("/api/sample/protocol?protocol=aave&days=30");
      });
      document.getElementById("verifyTxBtn").addEventListener("click", async () => {
        const out = document.getElementById("verifyOut");
        out.innerHTML = '<p class="mono">Verifying ERC-20 transfer receipt on-chain...</p>';
        const res = await fetch("/api/verify-tx", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chain: document.getElementById("chainSel").value,
            txHash: document.getElementById("txInput").value.trim(),
          }),
        });
        const data = await res.json();
        if (data.ok) {
          out.innerHTML = '<p class="pos">Verified! <a class="btn" href="' + data.downloadPath + '">Download marketpulse-quant-kit-v1.0.zip</a></p>';
        } else {
          out.innerHTML = '<p class="neg">' + (data.error || "Verification failed") + '</p>';
        }
      });
    </script>
  `;

  return layoutHtml({
    title: `Stop Losing $199/mo to CoinGecko 429s — ${SERVICE_NAME} Fear & Greed, News Sentiment & FX`,
    description:
      "Live multi-venue crypto spot prices, 7-day Fear & Greed Index, CoinTelegraph/HN news sentiment, and 160+ FX conversion rates over MCP and x402 Base USDC.",
    canonicalUrl: `${CANONICAL_URL}/`,
    extraHead: jsonLd,
    bodyHtml,
  });
}

export function renderReportPage(data, symbols = "BTC,ETH,SOL,USDC") {
  const fng = data.market?.fearAndGreed?.current || {};
  const regime = data.market?.regime || {};
  const assets = Object.values(data.market?.assets || {});
  const bodyHtml = `
    <section class="card">
      <span class="pill">Live Market Snapshot</span>
      <h1>MarketPulse Report: ${esc(symbols)}</h1>
      <div class="grid">
        <div>
          <div class="score-big">${esc(fng.value ?? 50)} / 100</div>
          <p>Fear &amp; Greed: <strong>${esc(fng.classification || "Neutral")}</strong> · Regime: <strong>${esc(regime.regime)}</strong></p>
        </div>
        <div>
          <div class="score-big">${esc(data.sentiment?.sentimentIndex ?? 50)} / 100</div>
          <p>News Sentiment: <strong>${esc(data.sentiment?.overallLabel || "MIXED")}</strong> (${esc(data.sentiment?.articleCount || 0)} headlines)</p>
        </div>
      </div>
      <table>
        <thead><tr><th>Asset</th><th>Price (USD)</th><th>24h %</th><th>Source</th></tr></thead>
        <tbody>
          ${assets.map((a) => `<tr><td class="mono">${esc(a.symbol)}</td><td>$${esc(a.usd)}</td><td class="${(a.change24h ?? 0) >= 0 ? "pos" : "neg"}">${a.change24h ?? "n/a"}%</td><td class="mono">${esc(a.source)}</td></tr>`).join("")}
        </tbody>
      </table>
      <p style="margin-top:14px;">Embed live badge: <code class="mono">![MarketPulse](${CANONICAL_URL}/badge.svg?symbols=${esc(symbols)})</code></p>
    </section>
  `;
  return layoutHtml({
    title: `MarketPulse Live Report (${symbols}) | ${SERVICE_NAME}`,
    description: `Live spot prices, Fear & Greed index (${fng.value}/100), and news sentiment snapshot.`,
    canonicalUrl: `${CANONICAL_URL}/report?symbols=${encodeURIComponent(symbols)}`,
    bodyHtml,
  });
}

export function renderBadgeSvg({ fngValue = 50, regime = "NEUTRAL", error = false } = {}) {
  const text = error ? "unavailable" : `F&G ${fngValue} · ${regime}`;
  const color = error ? "#64748b" : fngValue <= 25 ? "#ef4444" : fngValue >= 70 ? "#f59e0b" : "#10b981";
  const rightW = Math.max(96, text.length * 6.8 + 16);
  const leftW = 86;
  const totalW = leftW + rightW;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="20" role="img" aria-label="marketpulse: ${esc(text)}">
  <rect width="${leftW}" height="20" rx="3" fill="#0f172a"/>
  <rect x="${leftW}" width="${rightW}" height="20" rx="3" fill="${color}"/>
  <text x="${leftW / 2}" y="14" fill="#fff" font-family="Verdana,sans-serif" font-size="11" text-anchor="middle">marketpulse</text>
  <text x="${leftW + rightW / 2}" y="14" fill="#fff" font-family="Verdana,sans-serif" font-size="11" font-weight="bold" text-anchor="middle">${esc(text)}</text>
</svg>`;
}

export function renderGuidePage(guide) {
  const faqJsonLd = `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: guide.faqQ,
        acceptedAnswer: { "@type": "Answer", text: guide.faqA },
      },
    ],
  })}</script>`;

  const bodyHtml = `
    <article class="card">
      <span class="pill">${esc(guide.keyword)}</span>
      <h1>${esc(guide.title)}</h1>
      <p>${esc(guide.description)}</p>
      ${guide.bodyParagraphs.map((p) => `<p>${esc(p)}</p>`).join("")}
      <h2>FAQ: ${esc(guide.faqQ)}</h2>
      <p>${esc(guide.faqA)}</p>
      <div style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap;">
        <a class="btn" href="/">Try MarketPulse Live</a>
        <a class="btn btn-ghost" href="/api/sample-kit">Download Free Sample ZIP</a>
      </div>
    </article>
  `;

  return layoutHtml({
    title: `${guide.title} | ${SERVICE_NAME}`,
    description: guide.description,
    canonicalUrl: `${CANONICAL_URL}/guides/${guide.slug}`,
    extraHead: faqJsonLd,
    bodyHtml,
  });
}
