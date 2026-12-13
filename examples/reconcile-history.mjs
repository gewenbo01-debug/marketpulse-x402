// Demonstrates a buyer workflow with shipped fixture data. No network or credentials.
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

export function reconcile({ requests, prices, blocks, maxOffsetSec = 60 }) {
  if (!Number.isSafeInteger(maxOffsetSec) || maxOffsetSec < 0) {
    throw new Error("maxOffsetSec must be a nonnegative integer");
  }
  return requests.map(({ timestamp, coin, chain }) => {
    const price = prices?.[timestamp]?.find((row) => row.coin === coin);
    const block = blocks?.[timestamp]?.find((row) => row.chain === chain);
    const priceOffset = Number.isSafeInteger(price?.matchedTimestamp) ? price.matchedTimestamp - timestamp : null;
    const blockOffset = Number.isSafeInteger(block?.blockTimestamp) ? block.blockTimestamp - timestamp : null;
    const validPrice = Number.isFinite(price?.historicalUsd) && priceOffset !== null;
    const validBlock = Number.isSafeInteger(block?.height) && blockOffset !== null;
    const issues = [
      !validPrice ? "missing_price" : Math.abs(priceOffset) > maxOffsetSec ? "stale_price" : null,
      !validBlock ? "missing_block" : Math.abs(blockOffset) > maxOffsetSec ? "stale_block" : null,
    ].filter(Boolean);
    return {
      timestamp, coin, chain, status: issues.length ? "review" : "matched", issues,
      historicalUsd: validPrice ? price.historicalUsd : null,
      blockHeight: validBlock ? block.height : null,
      priceOffsetSec: validPrice ? priceOffset : null,
      blockOffsetSec: validBlock ? blockOffset : null,
    };
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv[2] || new URL("./reconcile-history.fixture.json", import.meta.url);
  const input = JSON.parse(await readFile(file, "utf8"));
  console.log(JSON.stringify({ mode: "local-reconciliation", rows: reconcile(input) }, null, 2));
}
