/**
 * Zero-API-key MarketPulse Engine:
 * - Multi-venue crypto spot prices (CoinGecko + Coinbase fallback)
 * - 7-day Crypto Fear & Greed Index (alternative.me) & deterministic regime classification
 * - Multi-source Crypto & AI News Feed (CoinDesk RSS + HN Algolia) + deterministic catalyst sentiment scorer
 * - 160+ Fiat & Crypto FX Rates Oracle (open.er-api.com + crypto parity)
 */

import crypto from "node:crypto";

export const SYMBOL_TO_COINGECKO = {
  BTC: "bitcoin",
  ETH: "ethereum",
  SOL: "solana",
  USDC: "usd-coin",
  USDT: "tether",
  ARB: "arbitrum",
  OP: "optimism",
  POL: "matic-network",
  MATIC: "matic-network",
  AVAX: "avalanche-2",
  LINK: "chainlink",
  UNI: "uniswap",
  AAVE: "aave",
  DOGE: "dogecoin",
  XRP: "ripple",
  BNB: "binancecoin",
  SUI: "sui",
  ADA: "cardano",
};

const COINBASE_SPOT_PAIRS = {
  BTC: "BTC-USD",
  ETH: "ETH-USD",
  SOL: "SOL-USD",
  AVAX: "AVAX-USD",
  LINK: "LINK-USD",
  UNI: "UNI-USD",
  AAVE: "AAVE-USD",
  DOGE: "DOGE-USD",
  XRP: "XRP-USD",
  ADA: "ADA-USD",
  SUI: "SUI-USD",
};

const BULLISH_WEIGHTS = {
  surge: 2,
  surges: 2,
  rally: 2,
  rallies: 2,
  breakout: 2,
  approval: 2,
  approved: 2,
  etf: 1.5,
  inflow: 2,
  inflows: 2,
  adoption: 1.5,
  launch: 1,
  launched: 1,
  upgrade: 1.2,
  growth: 1.2,
  profit: 1.5,
  bullish: 2.5,
  milestone: 1.5,
  partnership: 1.3,
  record: 1.2,
  alltime: 1.5,
  recovery: 1.5,
  rebound: 1.5,
  accumulate: 1.5,
  accumulation: 1.5,
  cut: 1.0,
  easing: 1.5,
  open: 0.6,
  fast: 0.5,
  win: 1.2,
  wins: 1.2,
};

const BEARISH_WEIGHTS = {
  hack: -3,
  hacked: -3,
  exploit: -3,
  exploited: -3,
  drain: -2.5,
  drained: -2.5,
  rug: -3,
  scam: -3,
  fraud: -2.8,
  bankruptcy: -3,
  insolvent: -3,
  crash: -2.5,
  crashes: -2.5,
  plunge: -2.2,
  plunges: -2.2,
  slump: -2,
  dump: -2,
  outflow: -1.8,
  outflows: -1.8,
  lawsuit: -2,
  sec: -1.2,
  ban: -2.2,
  banned: -2.2,
  crackdown: -2.2,
  hike: -1.5,
  hikes: -1.5,
  bearish: -2.5,
  fear: -1.4,
  vulnerability: -2,
  injection: -1.8,
  breach: -2.5,
  drop: -1.3,
  drops: -1.3,
  decline: -1.3,
  risk: -0.8,
  liquidated: -2.2,
  liquidation: -2.0,
  shed: -1.8,
  sheds: -1.8,
  flaw: -2.0,
  flaws: -2.0,
  warn: -1.2,
  warns: -1.2,
  warning: -1.4,
  loss: -1.5,
  losses: -1.5,
};

const CATALYST_PATTERNS = [
  { tag: "ETF_FLOW", re: /\b(etf|blackrock|fidelity|spot fund|inflow|outflow)\b/i },
  { tag: "SECURITY_INCIDENT", re: /\b(hack|exploit|breach|drain|vulnerability|prompt injection)\b/i },
  { tag: "REGULATION_POLICY", re: /\b(sec|cftc|treasury|fed|fomc|senate|lawsuit|regulation|tariff|sanction)\b/i },
  { tag: "MACRO_RATES", re: /\b(rate cut|rate hike|cpi|inflation|yield|liquidity|ecb|boj)\b/i },
  { tag: "AI_INFRA_SHIFT", re: /\b(ai|llm|agent|deepseek|openai|anthropic|claude|gemini|gpu|price hike)\b/i },
  { tag: "L2_DEFI_PROTOCOL", re: /\b(ethereum|base|solana|hyperliquid|defi|staking|l2|rollup|usdc|stablecoin)\b/i },
];

const FALLBACK_SPOTS = {
  BTC: { usd: 46285, change24h: -4.63, volume24h: 30806008976, source: "calibrated-snapshot" },
  ETH: { usd: 1431.96, change24h: -5.12, volume24h: 15240000000, source: "calibrated-snapshot" },
  SOL: { usd: 92.4, change24h: -3.85, volume24h: 3180000000, source: "calibrated-snapshot" },
  USDC: { usd: 1.0, change24h: 0.0, volume24h: 6420000000, source: "calibrated-snapshot" },
};

const FALLBACK_FX = {
  USD: 1,
  EUR: 0.918,
  GBP: 0.785,
  JPY: 151.4,
  CNY: 7.24,
  CHF: 0.882,
  CAD: 1.38,
  AUD: 1.52,
  SGD: 1.34,
  HKD: 7.78,
  KRW: 1385,
  INR: 84.4,
  BRL: 5.75,
  MXN: 19.8,
};

export const MARKET_PRESETS = {
  "extreme-fear-btc": {
    label: "Extreme Fear Capitulation (F&G 5)",
    fngValue: 5,
    btcChange24h: -4.63,
    symbols: ["BTC", "ETH", "SOL", "USDC"],
  },
  "bull-catalyst-news": {
    label: "ETF Inflow + AI Agent Adoption Corpus",
    headlines: [
      { title: "Spot Bitcoin ETF records $640M net inflow as institutional adoption accelerates", source: "CoinDesk", publishedAt: "2026-12-11T06:15:00Z" },
      { title: "Base USDC autonomous agent settlement hits record daily volume milestone", source: "HN Algolia", publishedAt: "2026-12-11T05:40:00Z" },
      { title: "DeepSeek price hike pushes AI builders toward multi-provider failover routing", source: "HN Algolia", publishedAt: "2026-12-11T04:10:00Z" },
      { title: "DeFi protocol patches minor oracle risk before exploit window opens", source: "CoinDesk", publishedAt: "2026-12-11T03:05:00Z" },
    ],
  },
  "usd-global-fx": {
    label: "Global Treasury Basket (USD -> EUR, GBP, JPY, CNY, BTC, ETH)",
    base: "USD",
    amount: 1000,
    targets: ["EUR", "GBP", "JPY", "CNY", "SGD", "BTC", "ETH", "SOL"],
  },
};

const cacheStore = new Map();

function getCached(key) {
  const hit = cacheStore.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    cacheStore.delete(key);
    return null;
  }
  return hit.value;
}

function setCached(key, value, ttlMs) {
  cacheStore.set(key, { value, expiresAt: Date.now() + ttlMs });
}

async function fetchJsonWithTimeout(url, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": "MarketPulse-x402/1.0 (+https://market.psyverse.fun)" },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${new URL(url).hostname}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchTextWithTimeout(url, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": "MarketPulse-x402/1.0 (+https://market.psyverse.fun)" },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${new URL(url).hostname}`);
    }
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

export function normalizeSymbols(rawSymbols) {
  const list = Array.isArray(rawSymbols)
    ? rawSymbols
    : String(rawSymbols || "BTC,ETH,SOL,USDC")
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean);

  if (list.length === 0) return ["BTC", "ETH", "SOL", "USDC"];
  if (list.length > 15) {
    throw new Error("Maximum 15 symbols per request");
  }
  const normalized = [];
  for (const sym of list) {
    const clean = sym.toUpperCase();
    if (!/^[A-Z0-9]{2,10}$/.test(clean) || !SYMBOL_TO_COINGECKO[clean]) {
      throw new Error(`Unsupported symbol: ${sym}. Supported: ${Object.keys(SYMBOL_TO_COINGECKO).join(", ")}`);
    }
    if (!normalized.includes(clean)) normalized.push(clean);
  }
  return normalized;
}

export function normalizeCurrencyCode(raw, fallback = "USD") {
  const clean = String(raw || fallback).trim().toUpperCase();
  if (!/^[A-Z]{3,5}$/.test(clean)) {
    throw new Error(`Invalid currency code: ${raw}`);
  }
  return clean;
}

export function normalizeTargets(rawTargets) {
  const list = Array.isArray(rawTargets)
    ? rawTargets
    : String(rawTargets || "EUR,GBP,JPY,CNY,SGD,BTC,ETH,SOL")
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean);
  if (list.length === 0) return ["EUR", "GBP", "JPY", "CNY", "BTC", "ETH"];
  if (list.length > 25) {
    throw new Error("Maximum 25 target currencies per request");
  }
  return [...new Set(list.map((t) => normalizeCurrencyCode(t)))];
}

export function classifyMarketRegime(fngValue, btcChange24h = 0) {
  const fng = Number(fngValue ?? 50);
  const chg = Number(btcChange24h ?? 0);

  let regime = "NEUTRAL_RANGE";
  let agentBias = "HOLD_OR_RANGE_GRID";
  if (fng <= 20) {
    regime = chg <= -3 ? "EXTREME_FEAR_CAPITULATION" : "EXTREME_FEAR_ACCUMULATION";
    agentBias = "CONTRARIAN_DCA_OR_HEDGE_WAIT";
  } else if (fng <= 40) {
    regime = "FEAR_PULLBACK";
    agentBias = "SELECTIVE_ACCUMULATION";
  } else if (fng <= 60) {
    regime = "NEUTRAL_TRANSITION";
    agentBias = "TREND_CONFIRMATION";
  } else if (fng <= 80) {
    regime = "GREED_MOMENTUM";
    agentBias = "MOMENTUM_WITH_TRAILING_STOP";
  } else {
    regime = "EUPHORIA_OVERHEATED";
    agentBias = "TRIM_RISK_TAKE_PROFIT";
  }

  const momentumScore = Math.max(0, Math.min(100, Math.round(fng * 0.7 + (50 + chg * 4) * 0.3)));
  return {
    regime,
    agentBias,
    momentumScore,
    volatilityAlert: Math.abs(chg) >= 4.5,
  };
}

export function buildReceipt(payload) {
  return crypto.createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

export async function fetchFearAndGreed(limit = 7) {
  const safeLimit = Math.max(1, Math.min(30, Number(limit || 7)));
  const cacheKey = `fng:${safeLimit}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  try {
    const json = await fetchJsonWithTimeout(`https://api.alternative.me/fng/?limit=${safeLimit}`, 6000);
    const rows = Array.isArray(json?.data) ? json.data : [];
    if (rows.length > 0) {
      const history = rows.map((r) => ({
        value: Number(r.value),
        classification: r.value_classification,
        timestampUtc: new Date(Number(r.timestamp) * 1000).toISOString(),
      }));
      const current = history[0];
      const avg7d = Number((history.reduce((acc, x) => acc + x.value, 0) / history.length).toFixed(2));
      const result = {
        source: "alternative.me",
        live: true,
        current,
        avg7d,
        deltaFrom7dAvg: Number((current.value - avg7d).toFixed(2)),
        history,
      };
      setCached(cacheKey, result, 180_000);
      return result;
    }
  } catch {
    // Fallback below
  }

  return {
    source: "calibrated-snapshot",
    live: false,
    current: { value: 18, classification: "Extreme Fear", timestampUtc: new Date().toISOString() },
    avg7d: 21.5,
    deltaFrom7dAvg: -3.5,
    history: [{ value: 18, classification: "Extreme Fear", timestampUtc: new Date().toISOString() }],
  };
}

export async function fetchSpotPrices(rawSymbols = "BTC,ETH,SOL,USDC") {
  const symbols = normalizeSymbols(rawSymbols);
  const cacheKey = `spot:${symbols.join(",")}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const ids = [...new Set(symbols.map((s) => SYMBOL_TO_COINGECKO[s]))].join(",");
  const prices = {};
  let primarySource = "coingecko";
  let live = false;

  try {
    const url = `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(ids)}&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true`;
    const data = await fetchJsonWithTimeout(url, 6000);
    for (const sym of symbols) {
      const cgId = SYMBOL_TO_COINGECKO[sym];
      const row = data?.[cgId];
      if (row && typeof row.usd === "number") {
        prices[sym] = {
          symbol: sym,
          usd: Number(row.usd),
          change24h: typeof row.usd_24h_change === "number" ? Number(row.usd_24h_change.toFixed(2)) : null,
          volume24hUsd: typeof row.usd_24h_vol === "number" ? Math.round(row.usd_24h_vol) : null,
          source: "coingecko",
        };
        live = true;
      }
    }
  } catch {
    primarySource = "coinbase-fallback";
  }

  // Fill any missing symbols via Coinbase spot API (never 451 US-blocked)
  const missing = symbols.filter((s) => !prices[s]);
  if (missing.length > 0) {
    await Promise.all(
      missing.map(async (sym) => {
        const pair = COINBASE_SPOT_PAIRS[sym];
        if (sym === "USDC" || sym === "USDT") {
          prices[sym] = { symbol: sym, usd: 1.0, change24h: 0.0, volume24hUsd: null, source: "stable-peg" };
          return;
        }
        if (pair) {
          try {
            const cb = await fetchJsonWithTimeout(`https://api.coinbase.com/v2/prices/${pair}/spot`, 5000);
            const amt = Number(cb?.data?.amount);
            if (Number.isFinite(amt) && amt > 0) {
              prices[sym] = { symbol: sym, usd: amt, change24h: null, volume24hUsd: null, source: "coinbase" };
              live = true;
              return;
            }
          } catch {
            // Fall through to calibrated snapshot
          }
        }
        const fb = FALLBACK_SPOTS[sym];
        if (fb) {
          prices[sym] = { symbol: sym, usd: fb.usd, change24h: fb.change24h, volume24hUsd: fb.volume24h, source: fb.source };
        }
      })
    );
  }

  const out = { source: live ? primarySource : "calibrated-snapshot", live, prices };
  if (live) setCached(cacheKey, out, 60_000);
  return out;
}

export async function fetchMarketPulse({ symbols = "BTC,ETH,SOL,USDC" } = {}) {
  const normalized = normalizeSymbols(symbols);
  const [spot, fearGreed] = await Promise.all([fetchSpotPrices(normalized), fetchFearAndGreed(7)]);
  const btcChg = spot.prices?.BTC?.change24h ?? Object.values(spot.prices)[0]?.change24h ?? 0;
  const regime = classifyMarketRegime(fearGreed.current?.value, btcChg);

  const btcUsd = spot.prices?.BTC?.usd || null;
  const ethUsd = spot.prices?.ETH?.usd || null;
  const ethBtcRatio = btcUsd && ethUsd ? Number((ethUsd / btcUsd).toFixed(5)) : null;

  const result = {
    service: "marketpulse-x402",
    endpoint: "/api/market-pulse",
    fetchedAtUtc: new Date().toISOString(),
    symbols: normalized,
    spotSource: spot.source,
    live: Boolean(spot.live || fearGreed.live),
    assets: spot.prices,
    ethBtcRatio,
    fearAndGreed: fearGreed,
    regime,
  };
  result.auditReceipt = buildReceipt({
    ts: result.fetchedAtUtc,
    assets: result.assets,
    fng: fearGreed.current,
    regime: regime.regime,
  });
  return result;
}

export function scoreHeadline(title) {
  const text = String(title || "").trim();
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  let rawScore = 0;
  const matchedSignals = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    const prev = i > 0 ? tokens[i - 1] : "";
    const negated = prev === "no" || prev === "not" || prev === "without" || prev === "avoid" || prev === "avoids";
    const factor = negated ? -0.5 : 1;

    if (Object.prototype.hasOwnProperty.call(BULLISH_WEIGHTS, tok)) {
      const delta = BULLISH_WEIGHTS[tok] * factor;
      rawScore += delta;
      matchedSignals.push({ term: tok, weight: Number(delta.toFixed(2)) });
    } else if (Object.prototype.hasOwnProperty.call(BEARISH_WEIGHTS, tok)) {
      const delta = BEARISH_WEIGHTS[tok] * factor;
      rawScore += delta;
      matchedSignals.push({ term: tok, weight: Number(delta.toFixed(2)) });
    }
  }

  const catalysts = CATALYST_PATTERNS.filter((p) => p.re.test(text)).map((p) => p.tag);
  const polarity = Number(Math.max(-1, Math.min(1, rawScore / 4)).toFixed(3));
  const label = polarity >= 0.18 ? "BULLISH" : polarity <= -0.18 ? "BEARISH" : "NEUTRAL";
  return {
    polarity,
    label,
    catalysts,
    matchedSignals,
  };
}

function parseRssItems(xml, sourceName, maxItems = 10) {
  const items = [];
  const itemMatches = String(xml || "").matchAll(/<item>([\s\S]*?)<\/item>/gi);
  for (const m of itemMatches) {
    if (items.length >= maxItems) break;
    const block = m[1];
    const titleMatch = block.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/i);
    const linkMatch = block.match(/<link>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/link>/i);
    const pubMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
    const title = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, "").trim() : "";
    const url = linkMatch ? linkMatch[1].trim() : "";
    const publishedAt = pubMatch ? pubMatch[1].trim() : null;
    if (title) {
      items.push({ title, url, source: sourceName, publishedAt });
    }
  }
  return items;
}

export function analyzeSentimentCorpus(items, topic = "crypto") {
  const scored = items.map((item) => {
    const analysis = scoreHeadline(item.title);
    return {
      title: item.title,
      source: item.source || "feed",
      url: item.url || null,
      publishedAt: item.publishedAt || null,
      ...analysis,
    };
  });

  const count = scored.length;
  const avgPolarity =
    count > 0 ? Number((scored.reduce((sum, x) => sum + x.polarity, 0) / count).toFixed(3)) : 0;
  const sentimentIndex = Math.max(0, Math.min(100, Math.round((avgPolarity + 1) * 50)));
  const overallLabel = sentimentIndex >= 58 ? "BULLISH" : sentimentIndex <= 42 ? "BEARISH" : "MIXED";

  const breakdown = {
    bullish: scored.filter((x) => x.label === "BULLISH").length,
    neutral: scored.filter((x) => x.label === "NEUTRAL").length,
    bearish: scored.filter((x) => x.label === "BEARISH").length,
  };

  const catalystCounts = {};
  for (const row of scored) {
    for (const tag of row.catalysts) {
      catalystCounts[tag] = (catalystCounts[tag] || 0) + 1;
    }
  }

  const out = {
    service: "marketpulse-x402",
    endpoint: "/api/news-sentiment",
    topic,
    fetchedAtUtc: new Date().toISOString(),
    articleCount: count,
    sentimentIndex,
    avgPolarity,
    overallLabel,
    breakdown,
    catalystCounts,
    articles: scored,
  };
  out.auditReceipt = buildReceipt({
    topic,
    sentimentIndex,
    count,
    titles: scored.map((s) => s.title),
  });
  return out;
}

export async function fetchNewsSentiment({ topic = "crypto", limit = 12, customHeadlines = null } = {}) {
  const safeTopic = String(topic || "crypto").trim().slice(0, 60);
  if (!safeTopic) throw new Error("Topic cannot be empty");
  const safeLimit = Math.max(1, Math.min(25, Number(limit || 12)));

  if (Array.isArray(customHeadlines) && customHeadlines.length > 0) {
    const analyzed = analyzeSentimentCorpus(customHeadlines.slice(0, safeLimit), safeTopic);
    return { ...analyzed, live: false, sources: ["inline-headlines"] };
  }

  const cacheKey = `news:${safeTopic.toLowerCase()}:${safeLimit}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const collected = [];
  const sourcesUsed = [];

  const tasks = [
    fetchTextWithTimeout("https://cointelegraph.com/rss", 6000)
      .then((xml) => {
        const parsed = parseRssItems(xml, "CoinTelegraph RSS", Math.ceil(safeLimit * 0.6));
        if (parsed.length > 0) {
          collected.push(...parsed);
          sourcesUsed.push("CoinTelegraph RSS");
        }
      })
      .catch(() => {}),
    fetchTextWithTimeout("https://www.coindesk.com/arc/outboundfeeds/rss/", 6000)
      .then((xml) => {
        const parsed = parseRssItems(xml, "CoinDesk RSS", Math.ceil(safeLimit * 0.5));
        if (parsed.length > 0) {
          collected.push(...parsed);
          sourcesUsed.push("CoinDesk RSS");
        }
      })
      .catch(() => {}),
    fetchJsonWithTimeout(
      `https://hn.algolia.com/api/v1/search_by_date?query=${encodeURIComponent(
        safeTopic.toLowerCase() === "crypto" ? "bitcoin OR ethereum OR defi OR stablecoin OR crypto" : safeTopic
      )}&tags=story&hitsPerPage=${Math.min(8, safeLimit)}`,
      6000
    )
      .then((json) => {
        const hits = Array.isArray(json?.hits) ? json.hits : [];
        const mapped = hits
          .filter((h) => h.title)
          .map((h) => ({
            title: h.title,
            url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
            source: "HN Algolia",
            publishedAt: h.created_at || null,
          }));
        if (mapped.length > 0) {
          collected.push(...mapped);
          sourcesUsed.push("HN Algolia");
        }
      })
      .catch(() => {}),
  ];

  await Promise.all(tasks);

  if (collected.length > 0) {
    const seen = new Set();
    const deduped = [];
    for (const item of collected) {
      const k = item.title.toLowerCase();
      if (!seen.has(k)) {
        seen.add(k);
        deduped.push(item);
      }
      if (deduped.length >= safeLimit) break;
    }
    const result = {
      ...analyzeSentimentCorpus(deduped, safeTopic),
      live: true,
      sources: sourcesUsed,
    };
    setCached(cacheKey, result, 180_000);
    return result;
  }

  return {
    ...analyzeSentimentCorpus(MARKET_PRESETS["bull-catalyst-news"].headlines.slice(0, safeLimit), safeTopic),
    live: false,
    sources: ["calibrated-corpus"],
  };
}

export async function fetchFxRates({ base = "USD", targets = "EUR,GBP,JPY,CNY,SGD,BTC,ETH,SOL", amount = 1 } = {}) {
  const baseCode = normalizeCurrencyCode(base, "USD");
  const targetList = normalizeTargets(targets);
  const numAmount = Number(amount ?? 1);
  if (!Number.isFinite(numAmount) || numAmount <= 0 || numAmount > 1e12) {
    throw new Error("Amount must be a positive finite number <= 1e12");
  }

  const cacheKey = `fx:${baseCode}`;
  let fiatData = getCached(cacheKey);
  if (!fiatData) {
    try {
      const lookupBase = SYMBOL_TO_COINGECKO[baseCode] && baseCode !== "USD" ? "USD" : baseCode;
      const json = await fetchJsonWithTimeout(`https://open.er-api.com/v6/latest/${encodeURIComponent(lookupBase)}`, 6000);
      if (json?.result === "success" && json?.rates) {
        fiatData = {
          live: true,
          source: "open.er-api.com",
          timeLastUpdateUtc: json.time_last_update_utc || new Date().toISOString(),
          lookupBase,
          rates: json.rates,
        };
        setCached(cacheKey, fiatData, 300_000);
      }
    } catch {
      // Fallback below
    }
  }

  if (!fiatData) {
    fiatData = {
      live: false,
      source: "calibrated-fx",
      timeLastUpdateUtc: new Date().toISOString(),
      lookupBase: "USD",
      rates: FALLBACK_FX,
    };
  }

  const cryptoTargets = targetList.filter((t) => SYMBOL_TO_COINGECKO[t]);
  if (SYMBOL_TO_COINGECKO[baseCode] && !cryptoTargets.includes(baseCode)) {
    cryptoTargets.push(baseCode);
  }
  const spotInfo = cryptoTargets.length > 0 ? await fetchSpotPrices(cryptoTargets) : { prices: {}, live: false };

  // Compute USD value of 1 unit of baseCode
  let baseInUsd = 1;
  if (baseCode === "USD") {
    baseInUsd = 1;
  } else if (SYMBOL_TO_COINGECKO[baseCode] && spotInfo.prices?.[baseCode]?.usd) {
    baseInUsd = spotInfo.prices[baseCode].usd;
  } else if (fiatData.lookupBase === "USD" && fiatData.rates[baseCode]) {
    baseInUsd = 1 / fiatData.rates[baseCode];
  } else if (fiatData.lookupBase === baseCode && fiatData.rates.USD) {
    baseInUsd = fiatData.rates.USD;
  } else {
    throw new Error(`Unsupported base currency: ${baseCode}`);
  }

  const rates = {};
  const converted = {};
  for (const tgt of targetList) {
    let rate = null;
    if (tgt === baseCode) {
      rate = 1;
    } else if (SYMBOL_TO_COINGECKO[tgt] && spotInfo.prices?.[tgt]?.usd) {
      rate = Number((baseInUsd / spotInfo.prices[tgt].usd).toFixed(8));
    } else if (fiatData.lookupBase === baseCode && typeof fiatData.rates[tgt] === "number") {
      rate = Number(fiatData.rates[tgt].toFixed(6));
    } else if (fiatData.lookupBase === "USD" && typeof fiatData.rates[tgt] === "number") {
      rate = Number((baseInUsd * fiatData.rates[tgt]).toFixed(6));
    } else if (tgt === "USD") {
      rate = Number(baseInUsd.toFixed(6));
    }
    if (rate !== null) {
      rates[tgt] = rate;
      converted[tgt] = Number((rate * numAmount).toFixed(tgt.length <= 4 && SYMBOL_TO_COINGECKO[tgt] ? 8 : 4));
    }
  }

  const out = {
    service: "marketpulse-x402",
    endpoint: "/api/fx-rates",
    fetchedAtUtc: new Date().toISOString(),
    base: baseCode,
    amount: numAmount,
    live: Boolean(fiatData.live || spotInfo.live),
    fiatSource: fiatData.source,
    fiatUpdatedUtc: fiatData.timeLastUpdateUtc,
    rates,
    converted,
  };
  out.auditReceipt = buildReceipt({
    base: baseCode,
    amount: numAmount,
    rates,
    ts: out.fiatUpdatedUtc,
  });
  return out;
}

export const LLAMA_CHAINS = new Set([
  "ethereum",
  "base",
  "arbitrum",
  "optimism",
  "polygon",
  "bsc",
  "avax",
  "solana",
]);

export function normalizeUnixTimestamp(rawTs, defaultDaysAgo = 7) {
  if (rawTs === undefined || rawTs === null || String(rawTs).trim() === "") {
    return Math.floor(Date.now() / 1000) - defaultDaysAgo * 86400;
  }
  const s = String(rawTs).trim();
  let ts;
  if (/^\d+$/.test(s)) {
    ts = Number(s);
    if (ts > 1e12) ts = Math.floor(ts / 1000);
  } else {
    const parsed = Date.parse(s);
    if (!Number.isFinite(parsed)) {
      throw new Error(`Invalid timestamp: ${rawTs}. Pass Unix seconds or ISO-8601 UTC date.`);
    }
    ts = Math.floor(parsed / 1000);
  }
  const maxAllowed = Math.floor(Date.now() / 1000) + 300;
  if (!Number.isFinite(ts) || ts < 1388534400 || ts > maxAllowed) {
    throw new Error("Timestamp must be between 2014-01-01 and current UTC time");
  }
  return ts;
}

export function normalizeLlamaCoins(rawCoins) {
  const rawList = Array.isArray(rawCoins)
    ? rawCoins
    : String(rawCoins || "BTC,ETH,SOL")
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean);

  if (rawList.length === 0) return ["coingecko:bitcoin", "coingecko:ethereum", "coingecko:solana"];
  if (rawList.length > 15) {
    throw new Error("Maximum 15 coins per historical batch request");
  }

  const normalized = [];
  for (const item of rawList) {
    const upper = item.toUpperCase();
    if (SYMBOL_TO_COINGECKO[upper]) {
      const id = `coingecko:${SYMBOL_TO_COINGECKO[upper]}`;
      if (!normalized.includes(id)) normalized.push(id);
      continue;
    }
    const clean = item.trim();
    if (/^coingecko:[a-z0-9-]{2,64}$/i.test(clean)) {
      const id = clean.toLowerCase();
      if (!normalized.includes(id)) normalized.push(id);
      continue;
    }
    if (/^(ethereum|base|arbitrum|optimism|polygon|bsc|avax):0x[a-fA-F0-9]{40}$/i.test(clean)) {
      const [ch, addr] = clean.split(":");
      const id = `${ch.toLowerCase()}:${addr.toLowerCase()}`;
      if (!normalized.includes(id)) normalized.push(id);
      continue;
    }
    if (/^solana:[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(clean)) {
      if (!normalized.includes(clean)) normalized.push(clean);
      continue;
    }
    throw new Error(
      `Unsupported coin identifier: ${item}. Use ticker (BTC,ETH,SOL), coingecko:<id>, or <chain>:0x<address>.`
    );
  }
  return normalized;
}

export function normalizeLlamaChains(rawChains) {
  const list = Array.isArray(rawChains)
    ? rawChains
    : String(rawChains || "base")
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
  if (list.length === 0) return ["base"];
  if (list.length > 6) {
    throw new Error("Maximum 6 chains per block-timestamp request");
  }
  const out = [];
  for (const c of list) {
    if (!LLAMA_CHAINS.has(c)) {
      throw new Error(`Unsupported chain: ${c}. Supported: ${[...LLAMA_CHAINS].join(", ")}`);
    }
    if (!out.includes(c)) out.push(c);
  }
  return out;
}

export async function fetchHistoricalPrices({ coins = "BTC,ETH,SOL", timestamp = null, includeCurrent = true } = {}) {
  const coinIds = normalizeLlamaCoins(coins);
  const ts = normalizeUnixTimestamp(timestamp, 7);
  const joined = coinIds.join(",");
  const cacheKey = `hist:${ts}:${joined}:${includeCurrent ? 1 : 0}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const histUrl = `https://coins.llama.fi/prices/historical/${ts}/${encodeURIComponent(joined)}`;
  const currUrl = `https://coins.llama.fi/prices/current/${encodeURIComponent(joined)}`;

  const [histJson, currJson] = await Promise.all([
    fetchJsonWithTimeout(histUrl, 6000),
    includeCurrent ? fetchJsonWithTimeout(currUrl, 6000).catch(() => null) : Promise.resolve(null),
  ]);

  const histCoins = histJson?.coins || {};
  const currCoins = currJson?.coins || {};
  const items = [];
  for (const id of coinIds) {
    const h = histCoins[id];
    if (!h || typeof h.price !== "number") continue;
    const c = currCoins[id];
    const currentUsd = typeof c?.price === "number" ? c.price : null;
    const deltaUsd = currentUsd !== null ? Number((currentUsd - h.price).toFixed(6)) : null;
    const deltaPct =
      currentUsd !== null && h.price > 0 ? Number((((currentUsd - h.price) / h.price) * 100).toFixed(4)) : null;
    items.push({
      coin: id,
      symbol: h.symbol || id.split(":")[1]?.toUpperCase(),
      historicalUsd: h.price,
      confidence: h.confidence ?? null,
      matchedTimestamp: h.timestamp ?? ts,
      timestampDeltaSec: typeof h.timestamp === "number" ? h.timestamp - ts : 0,
      currentUsd,
      deltaUsd,
      deltaPct,
    });
  }

  if (items.length === 0) {
    throw new Error("No historical prices returned for requested coins and timestamp");
  }

  const out = {
    service: "marketpulse-x402",
    endpoint: "/api/historical-prices",
    fetchedAtUtc: new Date().toISOString(),
    requestedTimestamp: ts,
    requestedIsoUtc: new Date(ts * 1000).toISOString(),
    source: "coins.llama.fi",
    count: items.length,
    coins: items,
  };
  out.auditReceipt = buildReceipt({ ts, items });
  setCached(cacheKey, out, 120_000);
  return out;
}

export async function fetchBlockByTimestamp({ chain = "base", timestamp = null } = {}) {
  const chains = normalizeLlamaChains(chain);
  const ts = normalizeUnixTimestamp(timestamp, 7);
  const cacheKey = `block:${ts}:${chains.join(",")}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const blocks = await Promise.all(
    chains.map(async (ch) => {
      const json = await fetchJsonWithTimeout(`https://coins.llama.fi/block/${ch}/${ts}`, 6000);
      if (typeof json?.height !== "number") {
        throw new Error(`No block height returned for ${ch} at ${ts}`);
      }
      const blockTs = Number(json.timestamp || ts);
      return {
        chain: ch,
        height: json.height,
        blockTimestamp: blockTs,
        blockIsoUtc: new Date(blockTs * 1000).toISOString(),
        deltaSec: blockTs - ts,
      };
    })
  );

  const out = {
    service: "marketpulse-x402",
    endpoint: "/api/block-timestamp",
    fetchedAtUtc: new Date().toISOString(),
    requestedTimestamp: ts,
    requestedIsoUtc: new Date(ts * 1000).toISOString(),
    source: "coins.llama.fi",
    blocks,
  };
  out.auditReceipt = buildReceipt({ ts, blocks });
  setCached(cacheKey, out, 300_000);
  return out;
}

const AUX_TVL_SUFFIXES = ["-borrowed", "-staking", "-pool2", "-vesting", "-offers"];
const AUX_TVL_KEYS = new Set(["borrowed", "staking", "pool2", "vesting", "offers", "Treasury", "treasury"]);

export function normalizeProtocolSlug(rawSlug) {
  const clean = String(rawSlug || "aave")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/^\/+|\/+$/g, "");
  if (!/^[a-z0-9-]{2,64}$/.test(clean)) {
    throw new Error(
      `Invalid protocol slug: ${rawSlug}. Use a DefiLlama slug like aave, lido, uniswap, eigenlayer, pendle, or hyperliquid.`
    );
  }
  return clean;
}

function findClosestTvlPoint(series, targetTs) {
  if (!Array.isArray(series) || series.length === 0) return null;
  let best = null;
  let bestDiff = Infinity;
  for (const pt of series) {
    if (typeof pt?.date !== "number" || typeof pt?.totalLiquidityUSD !== "number") continue;
    const diff = Math.abs(pt.date - targetTs);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = pt;
    }
  }
  return best;
}

export function summarizeProtocolTvlPayload(rawJson, slug, days = 30) {
  if (!rawJson || typeof rawJson !== "object" || (!rawJson.name && !rawJson.tvl && !rawJson.currentChainTvls)) {
    throw new Error(`Protocol not found on DefiLlama: ${slug}`);
  }

  const safeDays = Math.max(7, Math.min(90, Number(days || 30)));
  const rawSeries = Array.isArray(rawJson.tvl)
    ? rawJson.tvl.filter((p) => typeof p?.date === "number" && typeof p?.totalLiquidityUSD === "number")
    : [];

  const chainMap = rawJson.currentChainTvls && typeof rawJson.currentChainTvls === "object" ? rawJson.currentChainTvls : {};
  const pureChains = [];
  const auxiliaryTotals = {};

  for (const [key, val] of Object.entries(chainMap)) {
    if (typeof val !== "number" || !Number.isFinite(val)) continue;
    if (AUX_TVL_KEYS.has(key)) {
      auxiliaryTotals[key.toLowerCase()] = Number(val.toFixed(2));
      continue;
    }
    if (AUX_TVL_SUFFIXES.some((sfx) => key.endsWith(sfx))) continue;
    if (val > 0) {
      pureChains.push({ chain: key, tvlUsd: Number(val.toFixed(2)) });
    }
  }

  pureChains.sort((a, b) => b.tvlUsd - a.tvlUsd);
  const totalChainSum = pureChains.reduce((acc, c) => acc + c.tvlUsd, 0);

  const latestPoint = rawSeries.length > 0 ? rawSeries[rawSeries.length - 1] : null;
  const currentTvlUsd = Number((latestPoint?.totalLiquidityUSD ?? totalChainSum).toFixed(2));
  const latestTs = latestPoint?.date ?? Math.floor(Date.now() / 1000);

  const chainBreakdown = pureChains.slice(0, 12).map((c) => ({
    chain: c.chain,
    tvlUsd: c.tvlUsd,
    sharePct: totalChainSum > 0 ? Number(((c.tvlUsd / totalChainSum) * 100).toFixed(2)) : 0,
  }));

  const calcDeltaPct = (daysBack) => {
    const pt = findClosestTvlPoint(rawSeries, latestTs - daysBack * 86400);
    if (!pt || pt.totalLiquidityUSD <= 0) return null;
    return Number((((currentTvlUsd - pt.totalLiquidityUSD) / pt.totalLiquidityUSD) * 100).toFixed(2));
  };

  let athPoint = latestPoint;
  for (const pt of rawSeries) {
    if (!athPoint || pt.totalLiquidityUSD > athPoint.totalLiquidityUSD) athPoint = pt;
  }
  const athTvlUsd = athPoint ? Number(athPoint.totalLiquidityUSD.toFixed(2)) : currentTvlUsd;
  const drawdownFromAthPct =
    athTvlUsd > 0 ? Number((((currentTvlUsd - athTvlUsd) / athTvlUsd) * 100).toFixed(2)) : 0;

  const mcap = typeof rawJson.mcap === "number" && rawJson.mcap > 0 ? Number(rawJson.mcap.toFixed(2)) : null;
  const mcapToTvl = mcap && currentTvlUsd > 0 ? Number((mcap / currentTvlUsd).toFixed(4)) : null;

  const cutoffTs = latestTs - safeDays * 86400;
  const windowPts = rawSeries.filter((p) => p.date >= cutoffTs);
  const stride = windowPts.length > 45 ? Math.ceil(windowPts.length / 45) : 1;
  const historicalSeries = windowPts
    .filter((_, idx) => idx % stride === 0 || idx === windowPts.length - 1)
    .map((p) => ({
      date: p.date,
      isoDate: new Date(p.date * 1000).toISOString().slice(0, 10),
      tvlUsd: Number(p.totalLiquidityUSD.toFixed(2)),
    }));

  const out = {
    service: "marketpulse-x402",
    endpoint: "/api/protocol-tvl",
    fetchedAtUtc: new Date().toISOString(),
    source: "api.llama.fi",
    protocol: slug,
    name: rawJson.name || slug,
    symbol: rawJson.symbol || null,
    category: rawJson.category || null,
    url: rawJson.url || null,
    twitter: rawJson.twitter || null,
    geckoId: rawJson.gecko_id || null,
    currentTvlUsd,
    change1dPct: calcDeltaPct(1),
    change7dPct: calcDeltaPct(7),
    change30dPct: calcDeltaPct(30),
    athTvlUsd,
    athIsoUtc: athPoint ? new Date(athPoint.date * 1000).toISOString() : null,
    drawdownFromAthPct,
    mcap,
    mcapToTvl,
    activeChainsCount: pureChains.length,
    chainBreakdown,
    auxiliaryTotals,
    historyDaysRequested: safeDays,
    historyPointsTotal: rawSeries.length,
    historicalSeries,
  };
  out.auditReceipt = buildReceipt({
    slug,
    currentTvlUsd,
    latestTs,
    chainBreakdown: chainBreakdown.slice(0, 5),
  });
  return out;
}

export async function fetchProtocolTvl({ protocol = "aave", days = 30 } = {}) {
  const slug = normalizeProtocolSlug(protocol);
  const safeDays = Math.max(7, Math.min(90, Number(days || 30)));
  const cacheKey = `protocol-tvl:${slug}:${safeDays}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const raw = await fetchJsonWithTimeout(`https://api.llama.fi/protocol/${encodeURIComponent(slug)}`, 8000);
  const out = summarizeProtocolTvlPayload(raw, slug, safeDays);
  setCached(cacheKey, out, 120_000);
  return out;
}
