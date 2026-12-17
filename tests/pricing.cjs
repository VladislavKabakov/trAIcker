// Bundle the same TypeScript functions as the browser. No network, DB or API key.
const assert = require("node:assert/strict");
const esbuild = require("esbuild");
const m = { exports: {} };
const code = esbuild.buildSync({
  stdin: {
    contents:
      'export * from "./src/pricing"; export {optimize} from "./src/optimizer"; export {forecast} from "./src/insights";',
    resolveDir: process.cwd(),
  },
  bundle: true,
  platform: "node",
  format: "cjs",
  write: false,
}).outputFiles[0].text;
new Function("module", "exports", "require", code)(m, m.exports, require);
const { usage, priceResult, forecast } = m.exports;
const t = {
  model: "gpt-6-luna",
  role: 0,
  source: "codex",
  tokens: {
    input_tokens: 10000,
    cached_input_tokens: 4000,
    output_tokens: 1000,
  },
};
const close = (a, b) => assert(Math.abs(a - b) < 1e-8, a + " vs " + b);
close(usage(t, 4).credits, 0.0285);
close(usage({ ...t, model: "gpt-6.3-astra" }, 2).amount, 4.48);
assert(usage({ ...t, model: "auto" }, 4).unknown);
assert(usage({ ...t, tokens: null }, 4).unknown);
assert(
  usage(
    {
      ...t,
      tokens: { input_tokens: 10, cached_input_tokens: 20, output_tokens: 100 },
    },
    4,
  ).unknown,
);
assert(!usage({ source: "record", role: 2, reason: "Офлайн" }, 4).unknown);
const base = {
  path: "11001",
  labor: 600,
  rows: Array.from({ length: 6 }, () => ({ labor: 100, cost: 760, ai: 660 })),
};
const events = [0, 1, 2, 3].map((role) => ({ ...t, role }));
const a = priceResult(base, events, 4);
close(a.cost, 600.456);
close(priceResult({ ...base, path: "10001" }, events, 4).cost, 600.342);
close(priceResult({ ...base, path: "manual" }, events, 4).cost, 600);
close(priceResult(base, [], 4).cost, 600);
assert(priceResult(base, events.slice(0, 2), 4).unobserved);
const v = { teams: 1, runs: 2, savings: 0, margin: 0, one: 1000, fixed: 100 };
const manual = { labor: 1000 };
assert.equal(forecast(a, manual, v).months, null);
close(forecast(a, manual, { ...v, margin: 500, savings: 100 }).net, 1099.088);
close(
  forecast(a, manual, { ...v, margin: 500, savings: 100, included: true }).net,
  1100,
);
console.log(
  "Codex, cached input, missing data, alternatives, free allowance and cash flow OK",
);

// Verify plan selection independently of the Black Friday numbers.
const { optimize } = m.exports;
const plan = {
  path: "01",
  ready: true,
  hours: 80,
  over: 0,
  first: 90,
  cost: 101,
};
const choices = [
  plan,
  { ...plan, path: "00", hours: 81, first: 100, cost: 1 },
  { ...plan, path: "10", ready: false, cost: 1 },
  { ...plan, path: "11", over: 1, cost: 1 },
  { ...plan, path: "12", first: 85, cost: 1 },
  { ...plan, path: "13", hours: 70, cost: 102 },
  { ...plan, path: "manual", cost: 0 },
];
for (const jury of choices.slice(0, -1)) {
  const s = optimize(jury, choices);
  assert.equal(s.plan.path, plan.path);
  assert.deepEqual([s.count, s.valid, s.balanced, s.quality], [6, 4, 3, 2]);
  assert.equal(s.matched, jury.path === plan.path);
}
assert.equal(
  optimize(plan, [plan, { ...plan, path: "11", hours: 78 }]).plan.path,
  "11",
);
assert.equal(
  optimize(plan, [plan, { ...plan, path: "11", cost: 100 }]).plan.path,
  "11",
);
assert.equal(optimize(choices[1], choices.slice(1, 3)).feasible, false);
console.log(
  "Deadline, release checks, load, quality, cost, duration and ties OK",
);
