const { chromium } = require(process.env.PW || "playwright");
const assert = require("node:assert");
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  try {
    p.setDefaultTimeout(18000);
    await p.goto(process.env.TRACK_TEST_URL || "http://127.0.0.1:8766");
    const click = (s) => p.getByText(s, { exact: true }).first().click();
    if (process.env.TEST_AUTO_CODEX) {
      const initial = await p.evaluate(() =>
        fetch("/api/state").then((x) => x.json()),
      );
      assert(initial.codex && initial.profiles["Текущий"].live);
    } else {
      await click("Агенты");
      await p.locator(".controls select").first().selectOption("1");
      for (const select of await p
        .locator(".twins section label:first-child select")
        .all())
        await select.selectOption("gpt-6-luna");
      await click("Сохранить");
      await p.getByRole("status").waitFor();
      await click("Трекер");
    }
    await p.locator(".promoCard").dragTo(p.locator(".sprintDrop"));
    for (const [i, n] of [1, 1, 0, 0, 1].entries()) {
      await p.locator('.decision[data-step="' + (i + 1) + '"]').waitFor();
      await p.locator("button.choice").nth(n).click();
      await p.locator(".commit button.primary").click();
    }
    await p.locator(".stats").waitFor();
    const data = await p.evaluate(() =>
      fetch("/api/state").then((x) => x.json()),
    );
    const r = data.history[0];
    assert.equal(r.path, "11001");
    for (const e of r.events)
      console.log(e.role, e.model, e.effort, e.seconds, e.source, e.reason);
    await click("Приёмка");
    await p.screenshot({ path: "/private/tmp/trk-accept.png" });
    assert(r.events.slice(0, 4).every((ev) => ev.source === "codex"));
  } finally {
    await b.close();
  }
})();
