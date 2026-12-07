#!/usr/bin/env node
const { createRequire } = require("node:module");
const fs = require("node:fs/promises");
const path = require("node:path");
const { parseArgs } = require("node:util");
const { performance } = require("node:perf_hooks");

(async () => {
  const { values: args, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      "require-from": { type: "string" },
      "output-dir": { type: "string" },
    },
  });
  if (positionals.length !== 1 || !args["output-dir"])
    throw new Error(
      "Usage: verify_compare.cjs HTML --output-dir DIR [--require-from /path/package.json]",
    );
  const req = args["require-from"] ? createRequire(path.resolve(args["require-from"])) : require;
  const { chromium } = req("playwright-core");
  const output = path.resolve(args["output-dir"]);
  await fs.mkdir(output, { recursive: true });
  const source = await fs.readFile(positionals[0], "utf8");
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const errors = [],
    results = [];
  const timings = {};
  const started = performance.now();
  try {
    const page = await browser.newPage({ viewport: { width: 760, height: 740 } });
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("https://t3-embed.invalid/**", (route) =>
      route.request().url().endsWith("/widget")
        ? route.fulfill({
            contentType: "text/html",
            headers: {
              "Content-Security-Policy":
                "sandbox allow-scripts allow-forms allow-popups allow-downloads",
            },
            body: source,
          })
        : route.fulfill({
            contentType: "text/html",
            body: '<html><body style="margin:0;background:#171717"><iframe id="viewer" src="/widget" sandbox="allow-scripts allow-forms" style="width:728px;height:680px;border:0"></iframe></body></html>',
          }),
    );
    await page.goto("https://t3-embed.invalid/");
    const frame = page.frames().find((f) => f.parentFrame());
    await frame.waitForFunction(
      () => window.__BYGONE_EXPORT_READY__ === true,
      {},
      { timeout: 15000 },
    );
    timings.startupMs = performance.now() - started;
    for (const width of [728, 390]) {
      const interactionStarted = performance.now();
      await page.locator("#viewer").evaluate((el, w) => {
        el.style.width = w + "px";
      }, width);
      await frame.waitForFunction(
        (w) =>
          innerWidth === w &&
          [...document.querySelectorAll(".monaco-editor")]
            .filter((e) => e.getBoundingClientRect().width > 0)
            .every((e) => e.getBoundingClientRect().right <= innerWidth),
        width,
      );
      const state = await frame.evaluate(() => ({
        width: innerWidth,
        editors: [...document.querySelectorAll(".monaco-editor")]
          .filter((e) => e.getBoundingClientRect().width > 0)
          .map((e) => ({ x: e.getBoundingClientRect().x, width: e.getBoundingClientRect().width })),
        models: window.monaco.editor.getModels().map((m) => m.getValue()),
        buttons: [...document.querySelectorAll("button")]
          .filter((e) => e.getClientRects().length)
          .map((e) => e.textContent.trim()),
      }));
      if (state.editors.length !== 2)
        throw new Error("Expected exactly two visible editors at " + width);
      await frame.locator("#wrap-toggle").click();
      await frame.waitForFunction(() =>
        window.monaco.editor.getEditors().every((e) => e.getRawOptions().wordWrap === "on"),
      );
      state.wrapOn = true;
      await page.screenshot({ path: path.join(output, "compare-" + width + "-wrapped.png") });
      await frame.locator("#wrap-toggle").click();
      await frame.waitForFunction(() =>
        window.monaco.editor.getEditors().every((e) => e.getRawOptions().wordWrap === "off"),
      );
      state.wrapOff = true;
      await page.screenshot({ path: path.join(output, "compare-" + width + ".png") });
      state.interactionMs = performance.now() - interactionStarted;
      results.push(state);
    }
    if (errors.length) throw new Error("Page errors: " + errors.join("; "));
  } finally {
    timings.totalMs = performance.now() - started;
    await fs.writeFile(
      path.join(output, "verification.json"),
      JSON.stringify(
        {
          timings,
          capturedAt: new Date().toISOString(),
          artifact: path.resolve(positionals[0]),
          errors,
          results,
        },
        null,
        2,
      ),
    );
    await browser.close();
  }
  console.log(JSON.stringify({ output, timings, widths: results.map((r) => r.width), errors }));
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
