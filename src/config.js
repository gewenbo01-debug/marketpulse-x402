/**
 * Core configuration for MarketPulse x402.
 */

export const SERVICE_ID = "marketpulse-x402";
export const SERVICE_NAME = "MarketPulse x402";
export const SERVICE_VERSION = "1.2.0";
export const CANONICAL_URL = "https://market.psyverse.fun";
export const GITHUB_REPO_URL = "https://github.com/gewenbo01-debug/marketpulse-x402";
export const GLAMA_CONNECTOR_URL = "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/marketpulse-x402";
export const GLAMA_BADGE_URL = "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/marketpulse-x402/badges/score.svg";
export const HUB_URL = "https://sovereign-ai.psyverse.fun";

export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FACILITATOR_URL = process.env.X402_FACILITATOR_URL || "https://facilitator.payai.network";
export const PAYMENT_PORTAL = "https://psyverse.fun/payment";
export const PAYPAL_URL = "https://paypal.me/gewenbo888/19";

export const LICENSE_SIGNING_SECRET =
  process.env.MARKETPULSE_LICENSE_SECRET || "marketpulse-x402-quant-feed-secret-2026";

export const PRICING = {
  marketPulseAtomic: "5000", // $0.005 USDC on Base
  newsSentimentAtomic: "5000", // $0.005 USDC on Base
  fxRatesAtomic: "3000", // $0.003 USDC on Base
  historicalPricesAtomic: "4000", // $0.004 USDC on Base
  blockTimestampAtomic: "3000", // $0.003 USDC on Base
  protocolTvlAtomic: "4000", // $0.004 USDC on Base
  quantKitUsd: 19,
  quantKitAtomic: 19_000_000,
};

export const EVM_PAYMENT_CHAINS = {
  base: {
    name: "Base Mainnet",
    chainId: 8453,
    rpcUrl: "https://mainnet.base.org",
    tokens: {
      USDC: { address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6 },
    },
    explorer: "https://basescan.org/tx/",
  },
  arbitrum: {
    name: "Arbitrum One",
    chainId: 42161,
    rpcUrl: "https://arb1.arbitrum.io/rpc",
    tokens: {
      USDC: { address: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", decimals: 6 },
      USDT: { address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9", decimals: 6 },
    },
    explorer: "https://arbiscan.io/tx/",
  },
  polygon: {
    name: "Polygon PoS",
    chainId: 137,
    rpcUrl: "https://polygon-bor-rpc.publicnode.com",
    tokens: {
      USDC: { address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", decimals: 6 },
      USDT: { address: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F", decimals: 6 },
    },
    explorer: "https://polygonscan.com/tx/",
  },
  ethereum: {
    name: "Ethereum Mainnet",
    chainId: 1,
    rpcUrl: "https://ethereum-rpc.publicnode.com",
    tokens: {
      USDC: { address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6 },
      USDT: { address: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6 },
    },
    explorer: "https://etherscan.io/tx/",
  },
  optimism: {
    name: "Optimism",
    chainId: 10,
    rpcUrl: "https://mainnet.optimism.io",
    tokens: {
      USDC: { address: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85", decimals: 6 },
      USDT: { address: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58", decimals: 6 },
    },
    explorer: "https://optimistic.etherscan.io/tx/",
  },
};

export const MARKETPULSE_GUIDES = [
  {
    slug: "crypto-fear-greed-x402-api",
    title: "Live Crypto Fear & Greed Index + Spot Regime API (Zero API Keys)",
    description:
      "Combine 7-day Crypto Fear & Greed momentum with CoinGecko and Coinbase spot prices into deterministic agent-ready market regimes over x402 Base USDC.",
    keyword: "crypto fear and greed index api",
    faqQ: "How can AI trading agents read the Crypto Fear & Greed Index without API keys?",
    faqA: "Query /api/market-pulse ($0.005 Base USDC) or /mcp tool get_market_pulse to receive normalized BTC/ETH/SOL spot prices, 24h changes, 7-day Fear & Greed history, and a deterministic regime classification.",
    bodyParagraphs: [
      "Trading bots that only track raw spot prices miss macro sentiment extremes—buying into euphoria or panicking during single-digit Fear & Greed capitulation.",
      "MarketPulse x402 merges multi-venue spot prices with 7-day Fear & Greed momentum and outputs an actionable regime label plus SHA-256 auditReceipt in a single call.",
    ],
  },
  {
    slug: "zero-key-fx-rates-api",
    title: "160+ Fiat & Crypto FX Conversion Oracle for Autonomous Billing",
    description:
      "Convert USD, EUR, GBP, JPY, CNY, BTC, ETH, and SOL with zero API keys, live cross-rate matrices, and Base USDC x402 billing.",
    keyword: "free fx currency rates api for agents",
    faqQ: "Why bundle fiat FX rates with crypto spot prices in one oracle?",
    faqA: "Global SaaS billing, cross-border treasury bots, and multi-currency e-commerce agents frequently convert between fiat invoices and stablecoin or BTC settlement values.",
    bodyParagraphs: [
      "Traditional FX APIs charge $49–$199/month just to read EUR, GBP, JPY, or CNY cross-rates after free tier limits expire.",
      "MarketPulse /api/fx-rates ($0.003 Base USDC) fetches live 160+ fiat FX rates alongside BTC, ETH, SOL, and USDC parity without any vendor lock-in.",
    ],
  },
  {
    slug: "crypto-news-sentiment-scoring",
    title: "Deterministic Crypto & AI News Sentiment Feed Without LLM Burn",
    description:
      "Score live CoinDesk RSS and Hacker News headlines with deterministic catalyst tags (ETF, hack, regulation, price hike) in under 50ms.",
    keyword: "crypto news sentiment api",
    faqQ: "How does MarketPulse score crypto and AI news sentiment without calling an LLM?",
    faqA: "It runs a weighted financial catalyst lexicon and negator-aware headline scorer across live RSS and Algolia JSON feeds, returning polarity (-1 to +1), catalyst tags, and an aggregate 0-100 index.",
    bodyParagraphs: [
      "Sending 25 raw headlines through a frontier LLM every five minutes wastes tokens and introduces non-deterministic rating drift.",
      "Our deterministic lexicon scorer runs in sub-millisecond compute time after fetching live headlines, keeping per-call pricing at $0.005 Base USDC.",
    ],
  },
  {
    slug: "coingecko-free-rate-limit-fallback",
    title: "Eliminating CoinGecko 429 Rate Limits with Multi-Venue Fallback",
    description:
      "Protect trading agents and portfolio dashboards from single-upstream 429 failures using CoinGecko + Coinbase multi-venue fallback and stale-while-revalidate caching.",
    keyword: "coingecko 429 rate limit fallback",
    faqQ: "What happens if CoinGecko returns HTTP 429 during high volatility?",
    faqA: "MarketPulse automatically falls back to Coinbase public spot feeds and attaches source provenance metadata so downstream agents know exact feed freshness.",
    bodyParagraphs: [
      "During sharp BTC or ETH moves, public unauthenticated CoinGecko endpoints frequently throttle serverless IP ranges with HTTP 429.",
      "The $19 MarketPulse Quant Feed Kit ships the exact multi-venue fallback adapter, TTL cache, and circuit breaker used in production.",
    ],
  },
  {
    slug: "mcp-trading-agent-data-feed",
    title: "Connecting Claude, Cursor & LangGraph Trading Agents via Streamable HTTP MCP",
    description:
      "Wire 5 read-only annotated MCP tools for live spot prices, Fear & Greed history, news sentiment, and FX conversions in one config block.",
    keyword: "mcp crypto market data server",
    faqQ: "Can I run MarketPulse locally via stdio MCP without paying per call?",
    faqA: "Yes. Run npx -y github:gewenbo01-debug/marketpulse-x402 --stdio for zero-cost local MCP tools, or connect directly to https://market.psyverse.fun/mcp.",
    bodyParagraphs: [
      "Autonomous finance agents need structured JSON schemas, explicit tool annotations, and verifiable receipts before making rebalance decisions.",
      "MarketPulse exposes 7 read-only annotated MCP tools both remotely via Streamable HTTP and locally via stdio.",
    ],
  },
  {
    slug: "defillama-historical-prices-and-block-timestamp-api",
    title: "Batch Historical Token Prices & EVM Block-by-Timestamp API (No Keys)",
    description:
      "Resolve exact historical USD token prices by contract or ticker plus EVM/L2 block heights for any Unix timestamp across Base, Ethereum, Arbitrum, and Polygon.",
    keyword: "historical crypto token price by timestamp api",
    faqQ: "How can AI agents query historical token prices and block numbers at a specific timestamp?",
    faqA: "Call /api/historical-prices ($0.004 Base USDC) with comma-separated CoinGecko IDs or chain:address pairs and a Unix/ISO timestamp, or /api/block-timestamp ($0.003 Base USDC) for multi-chain block heights.",
    bodyParagraphs: [
      "Portfolio backtesters, tax accounting bots, and on-chain forensic agents routinely fail when archive RPC binary searches hit rate limits or missing-key walls.",
      "MarketPulse wraps zero-key DefiLlama pricing and block-height endpoints with normalized ticker aliases, percentage-change calculation against live spot, and SHA-256 audit receipts.",
    ],
  },
  {
    slug: "defillama-protocol-tvl-and-chain-breakdown-api",
    title: "DeFi Protocol Historical TVL & Per-Chain Breakdown API (Zero Keys)",
    description:
      "Pull current TVL, 1d/7d/30d TVL deltas, ATH drawdown, MCAP/TVL ratio, and clean per-chain TVL shares for any DeFi protocol over x402 Base USDC.",
    keyword: "defillama protocol historical tvl api",
    faqQ: "How does MarketPulse clean DefiLlama protocol TVL breakdowns for AI agents?",
    faqA: "DefiLlama currentChainTvls mixes raw chain TVL with -borrowed, -staking, and -pool2 keys. /api/protocol-tvl ($0.004 Base USDC) separates pure chain TVL shares from borrowed/staking totals and returns 1d/7d/30d deltas plus SHA-256 auditReceipt.",
    bodyParagraphs: [
      "Risk underwriting bots, yield allocators, and DeFi research agents need clean per-chain TVL dominance and historical drawdown without parsing multi-megabyte raw DefiLlama JSON payloads.",
      "MarketPulse /api/protocol-tvl ($0.004 Base USDC) or MCP tool get_defi_protocol_tvl distills the full historical curve into normalized chain shares, ATH drawdown, and compact time-series snapshots.",
    ],
  },
];
