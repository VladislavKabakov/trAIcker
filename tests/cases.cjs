const { chromium } = require(process.env.PW || "playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME });
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const url = process.env.TRACK_TEST_URL;
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(4000);
    await p.goto(url);
    const state = async () =>
      await (await p.request.get(url + "/api/state")).json();
    const d = await state();
    assert(!d.codex && !d.history.length, "Use an empty offline database");
    const btn = (name) => p.getByRole("button", { name, exact: true }).first();
    const drag = async (id) => {
      const card = p.locator(".ticketcard").filter({ hasText: id });
      await card.scrollIntoViewIfNeeded();
      const box = await card.boundingBox();
      await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await p.mouse.down();
      await p.mouse.move(box.x + box.width / 2 + 12, box.y + box.height / 2, {
        steps: 4,
      });
      const drop = await p.locator(".dropCase.isDragging").boundingBox();
      await p.mouse.move(drop.x + drop.width / 2, drop.y + drop.height / 2, {
        steps: 12,
      });
      await p.mouse.up();
      await p.locator(".modal .caseBody").waitFor();
      const heading = await p.locator(".modal h2").innerText();
      if (!heading.includes(id))
        await p.screenshot({ path: "/private/tmp/trk2-dragerror.png" });
      assert(heading.includes(id), id + " got " + heading);
    };
    await p.locator(".promoCard").waitFor();
    const card = await p.locator(".promoCard").boundingBox(),
      area = await p.locator(".sprintDrop").boundingBox();
    const grab = async () => {
      await p.mouse.move(card.x + 80, card.y + 50);
      await p.mouse.down();
      await p.mouse.move(card.x + 125, card.y + 65, { steps: 5 });
    };
    await grab();
    await p.mouse.up();
    assert.equal((await state()).history.length, 0);
    await grab();
    await p.mouse.move(area.x + area.width / 2, area.y + area.height / 2, {
      steps: 14,
    });
    await p.locator(".sprintDrop.over").waitFor();
    await p.screenshot({ path: "/private/tmp/trk2-dragging.png" });
    await p.mouse.up();
    await p.locator(".decision").waitFor();
    const started = await state();
    assert.equal(started.history.length, 1);
    assert.equal(started.history[0].path, "");
    assert.equal(started.history[0].events.length, 1);
    await btn("К доске").click();
    await p.locator(".handoff").waitFor();
    for (const [i, id] of [
      "BF-102",
      "BF-105",
      "BF-106",
      "BF-107",
      "BF-109",
    ].entries()) {
      if (i > 0) {
        await p.locator('.decision[data-step="' + (i + 1) + '"]').waitFor();
        await btn("К доске").click();
      }
      await p.locator(".kanban").waitFor();
      await drag(id);
      await p.locator(".caseActions .primary").click();
      await p
        .locator(".choice")
        .nth(i % 2)
        .click();
      await p.locator(".commit button.primary").click();
    }
    await p.locator(".stats").waitFor();
    await btn("К доске").click();
    assert.equal(await p.locator(".lane3 .ticketcard").count(), 9);
    await p.screenshot({ path: "/private/tmp/trk2-shipped.png" });
    for (let i = 101; i <= 109; i++) {
      await drag("BF-" + i);
      assert.equal(await p.locator(".caseAlt").count(), i === 101 ? 0 : 1);
      await p.keyboard.press("Escape");
      await p.locator(".modal").waitFor({ state: "detached" });
    }
    await drag("BF-107");
    await btn("Переиграть с шага 4").click();
    const step4 = p.locator('.decision[data-step="4"]');
    await step4.waitFor();
    await p.locator(".choice").last().click();
    const draft = async () => {
      await step4.waitFor();
      assert.equal(
        await p.locator(".choice").last().getAttribute("aria-pressed"),
        "true",
      );
      assert(await p.locator(".commit button.primary").isEnabled());
    };
    await btn("К доске").click();
    await btn("Продолжить разбор").click();
    await draft();
    await p.reload();
    await draft();
    await btn("Команда").click();
    await btn("Трекер").click();
    await draft();
    await btn("Аналитика").click();
    await btn("Продолжить разбор").click();
    await draft();
    await btn("К доске").click();
    await btn("История").click();
    await btn("Продолжить").click();
    await draft();
    await p.locator(".completedStage").click();
    await p.locator(".modal").waitFor();
    await p.keyboard.press("Escape");
    await draft();
    const after = await state();
    assert.equal(after.history.length, 2);
    assert.equal(after.history[0].path, "010");
    assert.equal(after.history[1].path, "01010");
    assert.equal(after.history[0].parent, after.history[1].id);

    // Archived runs have a final release row after their last recorded choice.
    const legacy = {
      ...after.history[1],
      version: 1,
      path: "111",
      result: d.results["111"],
      events: after.history[1].events.slice(0, 4),
    };
    await p.route("**/api/state", (route) =>
      route.fulfill({ json: { ...d, history: [legacy] } }),
    );
    await p.reload();
    await btn("История").click();
    await btn("Итоги").click();
    await btn("К доске").click();
    assert.equal(await p.locator(".lane3 .ticketcard").count(), 8);
    assert(
      (await p.locator(".next b").innerText())
        .replace(/\s/g, "")
        .includes(legacy.result.cost + "₽"),
    );
    await drag("BF-109");
    await p.keyboard.press("Escape");
    await btn("Открыть аналитику").click();
    await btn("Загрузка").click();
    assert.equal(await p.locator(".heat tbody tr").count(), 19);
    await btn("Вклад ИИ").click();
    assert.equal(await p.locator(".agentTile").count(), 4);
    await btn("Окупаемость").click();
    assert.equal(await p.locator(".curve svg").count(), 1);
    assert.deepEqual(errors, []);
    console.log("9 cards, 5 decisions by drag, replay OK");
  } finally {
    await browser.close();
  }
})();
