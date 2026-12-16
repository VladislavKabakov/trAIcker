const { chromium } = require(process.env.PW || "playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  try {
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(4500);
    const url = process.env.TRACK_TEST_URL;
    const state = async () =>
      await (await p.request.get(url + "/api/state")).json();
    const data = await state();
    assert(
      !data.codex && !data.history.length && data.sprint.length === 20,
      "Use an empty offline database",
    );
    const button = (name) => p.getByRole("button", { name, exact: true });
    const ticket = (key) => p.locator('[data-key="' + key + '"]');
    const modal = p.locator(".modal");
    const close = async () => {
      await p.keyboard.press("Escape");
      await modal.waitFor({ state: "detached" });
    };
    const action = async (name) => {
      await button(name).click();
      await modal.waitFor({ state: "detached" });
    };
    const search = p.locator(".workSearch input");
    await p.goto(url);
    await p.locator(".promoCard").waitFor();
    for (const [width, height] of [
      [1440, 900],
      [1100, 760],
      [1024, 768],
      [820, 798],
      [390, 844],
      [1280, 720],
    ]) {
      await p.setViewportSize({ width, height });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
        "overflow " + width,
      );
      await p.screenshot({ path: "/private/tmp/trk2-width" + width + ".png" });
    }
    assert.equal(await p.locator(".sprintLane").count(), 4);
    await search.fill("черная пятница");
    assert.equal(await p.locator(".sprintCard").count(), 1);
    await p.getByLabel("Приоритет", { exact: true }).selectOption("2");
    assert.equal(await p.locator(".sprintCard").count(), 0);
    await button("Сбросить фильтры").click();
    await p.getByLabel("Ответственный", { exact: true }).selectOption("0");
    assert.equal(await p.locator(".sprintCard").count(), 1);
    await button("Сбросить фильтры").click();
    await ticket("BF-100").click();
    await p.screenshot({ path: "/private/tmp/trk2-bfeditor.png" });
    await close();
    await ticket("CART-87").dragTo(p.locator(".sprintLane.lane3 .laneTitle"));
    await p.locator(".lane3 [data-key=CART-87]").waitFor();
    await p.reload();
    await p.locator(".lane3 [data-key=CART-87]").waitFor();
    await button("Добавить в «В работе»").click();
    await modal.getByLabel("Название").fill("Уточнить адрес доставки");
    await modal.getByLabel("Что нужно сделать").fill("Уточнить номер подъезда");
    await modal.getByLabel("Ответственный").selectOption("2");
    await modal.getByLabel("Приоритет").selectOption("0");
    await modal.getByLabel("Оценка без ИИ, ч").fill("12");
    await action("Сохранить");
    const created = (await state()).sprint.find(
      (t) => t.title === "Уточнить адрес доставки",
    );
    assert.equal(created.status, 1);
    await ticket(created.key).click();
    await modal.getByLabel("Статус").selectOption("2");
    await modal.getByLabel("Комментарий").fill("Добавить поле для домофона");
    await action("Сохранить");
    await search.fill("домофона");
    assert.equal(await p.locator(".sprintLane.lane2 .sprintCard").count(), 1);
    await ticket(created.key).click();
    await action("В архив");
    await button("Архив задач").click();
    await ticket(created.key).click();
    await action("Восстановить");
    await p.reload();
    await ticket(created.key).waitFor();
    const saved = (await state()).sprint;
    assert.equal(saved.length, 21);
    for (const t of saved.filter((t) => t.key !== "BF-100")) {
      await search.fill(t.key);
      await ticket(t.key).dragTo(p.locator(".sprintDrop"));
      await modal.locator(".caseBox").waitFor();
      assert((await modal.innerText()).includes(t.key));
      assert.equal(
        +(await modal.locator("input").first().inputValue()),
        t.hours,
      );
      await close();
    }
    assert.equal((await state()).history.length, 0);
    await search.fill("");
    await button("Интерактивный разбор").click();
    await p.locator(".casePick button").filter({ hasText: "BF-100" }).click();
    await p.locator(".decision").waitFor();
    await button("К доске").click();
    await button("К спринту").click();
    await ticket(created.key).waitFor();
    assert.equal((await state()).history.length, 1);
    assert.deepEqual(errors, []);
    console.log(
      "6 sizes, filters, move, create, edit, archive, restore, 20 estimates, sprint return OK",
    );
  } catch (e) {
    await p.screenshot({ path: "/private/tmp/trk2-sprinterror.png" });
    throw e;
  } finally {
    await b.close();
  }
})();
