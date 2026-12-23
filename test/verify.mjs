import { createServer as createHttpServer } from "node:http";
import fs from "node:fs";
import path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { handleFetch } from "../src/handler.mjs";
import { states, calculateStatutoryCost, DATASET_SHA256 } from "../src/data.mjs";

const checks = [];
function check(name, pass, detail = "") {
  checks.push({ name, pass: Boolean(pass), detail });
  if (!pass) console.error("FAIL:", name, detail);
}

const httpServer = createHttpServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const body = chunks.length ? Buffer.concat(chunks) : undefined;
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) if (v !== undefined) headers.set(k, Array.isArray(v) ? v.join(", ") : v);
  const request = new Request("http://127.0.0.1" + req.url, { method: req.method, headers, body: ["GET", "HEAD"].includes(req.method) ? undefined : body });
  const response = await handleFetch(request);
  res.writeHead(response.status, Object.fromEntries(response.headers.entries()));
  res.end(Buffer.from(await response.arrayBuffer()));
});

await new Promise((r) => httpServer.listen(0, "127.0.0.1", r));
const port = httpServer.address().port;
const baseUrl = "http://127.0.0.1:" + port;

try {
  const hRes = await fetch(baseUrl + "/health");
  const hJson = await hRes.json();
  check("health status 200", hRes.status === 200);
  check("health auth none", hJson.auth === "none");
  check("health dataset sha256", hJson.dataset?.sha256 === DATASET_SHA256);

  const client = new Client({ name: "verify", version: "0.1.0" });
  const transport = new StreamableHTTPClientTransport(new URL(baseUrl + "/mcp"));
  await client.connect(transport);
  const tools = await client.listTools();
  check("5 tools registered", tools.tools.length === 5, "got " + tools.tools.length);
  for (const t of tools.tools) check("tool readOnlyHint: " + t.name, t.annotations?.readOnlyHint === true);

  async function call(name, args = {}) {
    const res = await client.callTool({ name, arguments: args });
    return { raw: res, text: res.content?.[0]?.text || "", s: res.structuredContent || {}, isError: Boolean(res.isError) };
  }

  function hasRequired(label, r) {
    check(label + ": not error", !r.isError);
    check(label + ": has disclaimer", Boolean(r.s.disclaimer) && /not legal|informational/i.test(r.text));
    check(label + ": has verification date", Boolean(r.s.lastVerifiedDate));
    check(label + ": has sources", Array.isArray(r.s.sources) && r.s.sources.length > 0);
    check(label + ": has UTM calculator link", typeof r.s.calculatorUrl === "string" && r.s.calculatorUrl.includes("utm_source=mcp"));
    check(label + ": labels figure type", Boolean(r.s.figureType));
  }

  let r = await call("list_coverage");
  hasRequired("list_coverage", r);
  check("list_coverage: 18 states", r.s.stateCount === 18);

  // Test lookup + 5-yr domestic & foreign across ALL 18 states
  for (const st of states) {
    r = await call("lookup_state_llc_fees", { state: st.code });
    hasRequired("lookup " + st.code, r);
    check("lookup " + st.code + ": domestic fee matches", r.s.figures?.domesticFormationFeeUsd?.value === st.domesticFormationFee);
    check("lookup " + st.code + ": foreign fee matches", r.s.figures?.foreignQualificationFeeUsd?.value === st.foreignQualificationFee);

    const expDom = calculateStatutoryCost(st, { mode: "domestic", years: 5 });
    r = await call("calculate_llc_total_cost", { state: st.name, mode: "domestic", years: 5 });
    hasRequired("calc5 dom " + st.code, r);
    check("calc5 dom " + st.code + ": statutoryTotal matches", r.s.figures?.statutoryTotalUsd?.value === expDom.statutoryTotal);
  }

  // Test foreign + RA illustrative
  r = await call("calculate_llc_total_cost", { state: "CA", mode: "foreign", years: 3, ra_annual_cost: 125, ra_first_year_free: true });
  hasRequired("calc foreign CA + RA", r);
  check("calc foreign CA + RA: raTotal = 250", r.s.figures?.raTotalUsd?.value === 250);
  check("calc foreign CA + RA: labels illustrative", /illustrative/i.test(r.s.figureType));

  // Compare states
  r = await call("compare_states", { states: ["WY", "DE", "TX", "CA"], mode: "domestic", years: 5 });
  hasRequired("compare_states", r);
  check("compare_states: 4 rows sorted", r.s.comparisons?.length === 4 && r.s.comparisons[0].statutoryTotalUsd <= r.s.comparisons[3].statutoryTotalUsd);

  // Calculator URL
  r = await call("get_calculator_url", { state: "DE" });
  hasRequired("get_calculator_url DE", r);
  check("get_calculator_url DE path", r.s.calculatorUrl.includes("/delaware-llc-cost-calculator/"));

  // Negative check
  r = await call("lookup_state_llc_fees", { state: "Montana" });
  check("uncovered state returns isError", r.isError === true);

  // Live URL checks
  const liveUrls = [
    "https://entityfeeindex.com/data/llc-fee-dataset.json",
    "https://entityfeeindex.com/california-llc-cost-calculator/",
    "https://entityfeeindex.com/delaware-llc-cost-calculator/",
    "https://entityfeeindex.com/foreign-llc-qualification-cost-calculator/",
    "https://entityfeeindex.com/llc-vs-s-corp-cost-calculator/",
    "https://entityfeeindex.com/icons/icon-512.png",
  ];
  for (const u of liveUrls) {
    try {
      const resp = await fetch(u, { method: "HEAD" });
      check("live URL 200: " + u, resp.status === 200, "status " + resp.status);
    } catch (e) {
      check("live URL 200: " + u, false, String(e));
    }
  }

  await client.close();
} finally {
  httpServer.close();
}

const passed = checks.filter((c) => c.pass).length;
const failed = checks.length - passed;
const out = { plugin: "entityfeeindex", timestamp: new Date().toISOString(), passed, failed, total: checks.length, checks };
fs.writeFileSync(path.resolve(import.meta.dirname, "results.json"), JSON.stringify(out, null, 2) + "\n");
console.log("EntityFeeIndex verify: " + passed + "/" + checks.length + " passed (" + failed + " failed)");
if (failed > 0) process.exit(1);
