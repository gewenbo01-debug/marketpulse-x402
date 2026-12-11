# MarketPulse x402 · Crypto Fear & Greed, Spot, News Sentiment & FX Oracle

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-gewenbo01-debug-marketpulse-x402-41951353/badge.svg)](https://www.tensorblock.co/mcp/servers/github-gewenbo01-debug-marketpulse-x402-41951353)

Zero-API-key multi-venue crypto spot prices (CoinGecko + Coinbase fallback), 7-day Fear & Greed market regime classification, deterministic CoinDesk/HN news catalyst sentiment scoring, and 160+ fiat & crypto FX parity rates — exposed over REST, x402 (Base USDC), Streamable HTTP MCP, and local `stdio` CLI.

## Links

- **Live:** [market.psyverse.fun](https://market.psyverse.fun)
- **Remote MCP:** `https://market.psyverse.fun/mcp`
- **Glama MCP Connector:** [glama.ai/mcp/connectors/io.github.gewenbo01-debug/marketpulse-x402](https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/marketpulse-x402)
- **GitHub:** [github.com/gewenbo01-debug/marketpulse-x402](https://github.com/gewenbo01-debug/marketpulse-x402)
- **Sovereign AI Hub:** [sovereign-ai.psyverse.fun](https://sovereign-ai.psyverse.fun)

## Paid x402 Endpoints (Base USDC `eip155:8453`)

| Endpoint | Price | Output |
| :--- | :--- | :--- |
| `GET/POST /api/market-pulse` | `$0.005` | Multi-venue spot + 7d Fear & Greed + regime + SHA-256 receipt |
| `GET/POST /api/news-sentiment` | `$0.005` | CoinDesk RSS + HN Algolia headlines + polarity & catalyst tags |
| `GET/POST /api/fx-rates` | `$0.003` | 160+ fiat & crypto FX conversion matrix |

## Local CLI & stdio MCP

```bash
npx -y github:gewenbo01-debug/marketpulse-x402 --market --symbols BTC,ETH,SOL
npx -y github:gewenbo01-debug/marketpulse-x402 --sentiment --topic crypto
npx -y github:gewenbo01-debug/marketpulse-x402 --fx --base USD --targets EUR,GBP,JPY,BTC --amount 1000
npx -y github:gewenbo01-debug/marketpulse-x402 --stdio
```

## MarketPulse Quant Feed Kit ($19)

Includes all 8 zero-dependency Node.js ES modules (`multi-venue-spot.mjs`, `fear-greed-regime.mjs`, `news-sentiment-scorer.mjs`, `fx-parity-oracle.mjs`, `x402-feed-paywall.mjs`, `stdio-mcp-server.mjs`, `regime-alert-cron.yml`, `README.md`) — verifiable on-chain across 5 EVM chains (USDC/USDT) or included in the **$59 Sovereign AI All-35-Kit Bundle**.
