// Reads the published price and sample response. Never constructs or sends a payment.
const origin = new URL(process.argv[2] || "http://127.0.0.1:3000");
const timestamp = process.argv[3] || "1733875200";
for (const [path, query] of [
  ["/api/historical-prices", { coins: "BTC", timestamp, includeCurrent: "false" }],
  ["/api/block-timestamp", { chain: "base", timestamp }],
]) {
  const url = new URL(path, origin);
  url.search = new URLSearchParams(query);
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(8000) });
  if (response.status !== 402) throw new Error(`${path}: expected 402, got ${response.status}`);
  const { accepts, extensions } = await response.json();
  const terms = accepts?.find((a) => a.scheme === "exact" && a.network === "eip155:8453");
  const example = extensions?.bazaar?.info?.output?.example;
  if (!terms || example?.endpoint !== path) throw new Error(`${path}: incorrect price or catalog example`);
  console.log(JSON.stringify({ path, amountAtomic: terms.amount, network: terms.network, example }, null, 2));
}
