const { chromium } = require(process.env.PW || "playwright");
const assert = require("node:assert");
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  try {
    p.setDefaultTimeout(4500);
    let errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e);
    });
    const click = (s) => p.getByText(s, { exact: true }).first().click();
    const button = (s) =>
      p.getByRole("button", { name: s, exact: true }).first().click();
    const shot = (name) =>
      p.screenshot({ path: "/private/tmp/trk2-" + name + ".png" });
    await p.goto(process.env.TRACK_TEST_URL || "http://127.0.0.1:8767");
    await p.locator(".promoCard").waitFor();
    const data = await p.evaluate(() =>
      fetch("/api/state").then((x) => x.json()),
    );
    assert(!data.codex, "Use the test server without Codex");
    const drag = async (label) => {
      const t = p.locator(".ticketcard").filter({ hasText: label }).first();
      await t.dragTo(p.locator(".dropCase"));
      await p.locator(".modal .caseBody").waitFor();
      assert((await p.locator(".modal").innerText()).includes(label));
    };
    const close = async () => {
      await p.keyboard.press("Escape");
      await p.locator(".modal").waitFor({ state: "detached" });
    };
    const num = (str) => Number(str.split("−")[0].replace(/[^0-9-]/g, ""));
    const plain = async (loc) => (await loc.innerText()).replace(/\s/g, " ");
    await shot("home");
    assert.equal(await p.locator(".ticketcard").count(), 0);
    assert.equal(await p.locator(".promoCard").count(), 1);
    assert.equal(await p.locator(".sprintCard").count(), 20);
    await click("История");
    await p.getByText("Здесь появятся итоги прохождения").waitFor();
    await click("Аналитика");
    assert.equal(await p.locator(".stats").count(), 0);
    await click("Команда");
    assert.equal(await p.locator(".grid3 section").count(), 19);
    await click("Агенты");
    await p.getByText("Работа без Codex").waitFor();
    await click("Трекер");
    const next = async (i, v, first) => {
      await p.locator('.decision[data-step="' + (i + 1) + '"]').waitFor();
      assert.equal(await p.locator(".kanban").count(), 0);
      assert.equal(await p.locator(".choice.chosen").count(), 0);
      assert.equal(await p.locator(".lastChoice").count(), i ? 1 : 0);
      assert(await p.locator(".commit button").isDisabled());
      if (first) await shot("choice" + i);
      const option = p.locator("button.choice").nth(Number(v));
      await option.click();
      const commit = p.locator(".commit button");
      const box = await commit.boundingBox();
      assert(box.y + box.height < 720, "option clipped " + JSON.stringify(box));
      await commit.click();
      await p
        .locator(i === 4 ? ".stats" : '.decision[data-step="' + (i + 2) + '"]')
        .waitFor();
    };
    const runs = Number(process.env.RUNS || 32);
    for (let n = 0; n < runs; n++) {
      const path = ((n + 28) % 32).toString(2).padStart(5, "0");
      if (n % 2 === 0)
        await p.locator(".promoCard").dragTo(p.locator(".sprintDrop"));
      else {
        await p.locator(".promoCard").click();
        await button("Начать разбор");
      }
      await p.locator(".decision").waitFor();
      assert.equal(
        await p.locator("button.choice[aria-pressed=true]").count(),
        0,
      );
      if (!n) await shot("fresh");
      if (!n) {
        await button("К доске");
        await p.locator(".handoff").waitFor();
        await shot("board");
        await drag("BF-103");
        await shot("drop");
        await p.locator(".caseActions .primary").click();
        await p.locator(".decision").waitFor();
        await button("К доске");
        await drag("BF-107");
        await p
          .locator(".caseActions")
          .getByText("К текущему решению")
          .waitFor();
        await close();
        await button("+ Задача");
        await p.locator(".modal input").fill("Сверить тестовый чек");
        await p.locator(".modal select").first().selectOption("4");
        await p.locator(".modal textarea").fill("Проверить копейки");
        await button("Сохранить");
        await click("Сверить тестовый чек");
        await p.locator(".modal select").last().selectOption("3");
        await button("Сохранить");
        await p.locator(".lane3").getByText("Сверить тестовый чек").waitFor();
        await drag("Сверить тестовый чек");
        await p.locator(".caseBody input").first().fill("11");
        assert.equal(
          num(await p.locator(".caseBox b").last().innerText()),
          6 * 1900 - 180,
        );
        await close();
        await p.reload();
        await p.locator(".kanban").waitFor();
        await drag("Сверить тестовый чек");
        assert.equal(
          await p.locator(".caseBody input").first().inputValue(),
          "11",
        );
        await close();
        await p.locator(".lane3").getByText("Сверить тестовый чек").waitFor();
        await p.locator("input[type=search]").fill("BF-101");
        assert.equal(await p.locator(".ticketcard").count(), 1);
        await p.locator(".ticketcard").first().click();
        await click("Открыть матрицу и результат этапа");
        await p.getByText("Матрица операции").waitFor();
        await p.keyboard.press("Escape");
        await p.locator("input[type=search]").fill("");
        await button("Продолжить разбор");
      }
      for (let i = 0; i < 5; i++) await next(i, path[i], !n);
      if (!n) await shot("summary");
      const s = await p.evaluate(() =>
        fetch("/api/state").then((x) => x.json()),
      );
      const r = s.history[0];
      assert.equal(r.path, path);
      assert.deepStrictEqual(r.result, data.v2.results[path]);
      assert.equal(
        await p.locator("tbody tr:first-child td").nth(2).innerText(),
        r.result.hours + " ч",
      );
      assert(r.events.every((ev) => ev.source !== "codex"));
      await button("Загрузка");
      const heat = async (a) => {
        const rows = await p
          .locator(".heat tbody tr")
          .evaluateAll((rows) =>
            rows.map((tr) => Array.from(tr.cells, (td) => td.innerText)),
          );
        assert.equal(rows.length, 19);
        for (const [name, ...vals] of rows) {
          const q = data.people.find((v) => v.name === name);
          assert(q, name);
          assert.deepEqual(
            vals.slice(0, 6).map(num),
            a.rows.map((s) => s.staff[q.id] || 0),
          );
          assert.equal(vals[6], a.loads[q.id] + " / " + q.capacity);
          assert.equal(num(vals[7]), Math.max(a.loads[q.id] - q.capacity, 0));
        }
      };
      await heat(r.result);
      if (!n) {
        await shot("heat");
        await p.locator(".heat tbody button").nth(2).click();
        assert.equal(
          await p
            .locator(".heat tbody button")
            .nth(2)
            .getAttribute("aria-pressed"),
          "true",
        );
        await button("Без ИИ");
        await heat(data.v2.results.manual);
        await button("trAIcker");
        await heat(data.v2.results[data.v2.best]);
      }
      await button("Вклад ИИ");
      const base = data.v2.results.manual;
      for (let j = 0; j < 4; j++) {
        const tile = p.locator(".agentTile").nth(j);
        const saved = await tile.locator("strong").innerText();
        if (j === 2 && path[1] === "0") assert.equal(saved, "Без вызова");
        else
          assert.equal(num(saved), base.rows[j].cost - r.result.rows[j].cost);
        await tile.click();
        assert.equal(
          num(await p.locator(".agentMath b").nth(3).innerText()),
          base.rows[j].cost - r.result.rows[j].cost,
        );
        if (!n && j === 2) await shot("roles");
      }
      await button("Окупаемость");
      const verifyPayback = async (a) => {
        const cost = 100000 + a.calls * 60 * 3;
        const net = Math.round((base.labor - a.labor) * 3 * 0.4) - cost;
        const result = (
          await p.locator(".analysis .stats strong").allTextContents()
        ).map(num);
        assert.deepEqual(result, [
          net * 12 - 600000,
          net,
          Math.ceil(600000 / net),
          Math.round(((net * 12 - 600000) * 100) / (600000 + 12 * cost)),
        ]);
      };
      await verifyPayback(r.result);
      if (!n) {
        await shot("roi");
        await button("trAIcker");
        await verifyPayback(data.v2.results[data.v2.best]);
        await p.getByLabel("Команд", { exact: true }).fill("0");
        await p.getByText("Не окупается", { exact: true }).waitFor();
        assert.equal(
          num(await p.locator(".analysis .stats strong").first().innerText()),
          -1800000,
        );
        await p.getByLabel("Поддержка в месяц, ₽").fill("0");
        await p.getByLabel("Внедрение, ₽").fill("0");
        await p.getByText("Нет затрат", { exact: true }).waitFor();
        await p.getByLabel("Доля времени для других задач, %").fill("120");
        assert.equal(
          await p.getByLabel("Доля времени для других задач, %").inputValue(),
          "100",
        );
        await button("По умолчанию");
        await button("Жюри");
        await verifyPayback(r.result);
        await button("К доске");
        await drag("BF-104");
        await shot("case");
        const box = await p.locator(".caseActions .primary").boundingBox();
        assert(box.y + box.height < 690);

        await button("Сравнить по этапам");
      }
      await button("Что изменить");
      const readDifference = async (alt) => {
        const ledger = await p
          .locator(".bill")
          .evaluateAll((bs) =>
            bs.map((b) =>
              [...b.querySelectorAll("div b")].map((e) =>
                Number(
                  e.textContent.replace(/−/g, "-").replace(/[^0-9-]/g, ""),
                ),
              ),
            ),
          );
        for (const row of ledger) {
          assert.equal(
            row.slice(0, -3).reduce((a, v) => a + v, 0),
            row.at(-3),
          );
          assert.equal(row.at(-1), row.at(-3) + row.at(-2));
        }
        assert.equal(
          ledger.reduce((a, v) => a + v.at(-1), 0),
          alt.cost - r.result.cost,
        );

        const cells = await p
          .locator(".impactTable tbody tr")
          .evaluateAll((rows) =>
            rows.map((r) =>
              Array.from(r.cells, (td) =>
                td.textContent.replace(/−/g, "-").replace(/[^0-9-]/g, ""),
              ),
            ),
          );
        for (const [j, key] of [
          "cost",
          "hours",
          "first",
          "over",
          "wait",
          "fix",
          "exposure",
        ].entries()) {
          assert.equal(+cells[j][1], r.result[key]);
          assert.equal(+cells[j][2], alt[key]);
          assert.equal(+cells[j][3], alt[key] - r.result[key]);
        }
      };
      const suggested = await p
        .locator(".questionrow button[aria-pressed=true]")
        .evaluateAll((bs) =>
          bs
            .map((b) => (b.parentNode.lastElementChild === b ? "1" : "0"))
            .join(""),
        );
      const picked = data.v2.results[suggested];
      await readDifference(picked);
      assert.equal(picked.exposure, r.result.exposure);
      const candidates = Object.values(data.v2.results).filter(
        (o) =>
          o.path !== "manual" &&
          o.ready &&
          o.hours <= 80 &&
          o.over <= r.result.over &&
          o.exposure === r.result.exposure &&
          o.first >= r.result.first &&
          o.cost < r.result.cost,
      );
      if (candidates.length)
        assert.equal(picked.cost, Math.min(...candidates.map((o) => o.cost)));
      if (!n) {
        await shot("better");
        await p.locator(".effectrow").first().scrollIntoViewIfNeeded();
        await p.locator(".bill summary").first().click();
        await p.locator(".bill[open]").first().scrollIntoViewIfNeeded();
        await shot("effects");
      }
      if (!n)
        await readDifference(
          data.v2.results[path[0] + (1 - Number(path[1])) + path.slice(2)],
        );
      await button("Сбросить");
      await readDifference(r.result);
      for (let j = 0; j < 5; j++) {
        const alt =
          path.slice(0, j) + (1 - Number(path[j])) + path.slice(j + 1);
        await p
          .locator(".questionrow")
          .nth(j)
          .locator("button")
          .nth(+alt[j])
          .click();
        await readDifference(data.v2.results[alt]);
        await button("Сбросить");
      }
      await p
        .locator(".questionrow")
        .first()
        .locator("button")
        .nth(1 - Number(path[0]))
        .click();
      await p
        .locator(".questionrow")
        .last()
        .locator("button")
        .nth(1 - Number(path[4]))
        .click();
      await readDifference(
        data.v2.results[
          String(1 - Number(path[0])) + path.slice(1, 4) + (1 - Number(path[4]))
        ],
      );
      await button("Сравнение");
      await button("Разобрать решения");
      assert.equal(await p.locator(".reason").count(), 5);
      await p.locator("button.inspect").first().click();
      await readDifference(
        data.v2.results[String(1 - Number(path[0])) + path.slice(1)],
      );
      await button("Графики");
      assert.equal(await p.locator(".savings").count(), 6);
      await button("Все 19 сотрудников");
      assert.equal(await p.locator(".loadline").count(), 19);
      if (!n) await shot("graphs");
      await p.locator(".savings").nth(4).click();
      assert.equal(await p.locator(".rowbar").count(), 6);
      await click("Вклад сотрудников");
      await click("Приёмка");
      await p.getByText("Обязательные проверки").waitFor();
      await click("Методика");
      await p.locator("input").last().fill("100000");
      await p.getByText("При этой ставке", { exact: false }).waitFor();
      await click("Все варианты");
      assert.equal(await p.locator(".picklist tbody tr").count(), 32);
      await click("Сравнение");
      await click("Рубли");
      await click("Труд");
      await click("Срок");
      await click("К доске");
      await p.locator(".kanban").waitFor();
      await click("Открыть аналитику");
      await click("Решения и причины");
      if (n === runs - 1) {
        await p.getByText("Переиграть отсюда").nth(3).click();
        await p.locator('.decision[data-step="4"]').waitFor();
        await next(3, "0", false);
        await next(4, "0", false);
        await p.locator(".banner").waitFor();
        await click("История");
        await p.getByText("Журнал", { exact: true }).first().click();
        await p.locator(".modal summary").first().click();
        await p.keyboard.press("Escape");
        await click("Итоги");
        await p.locator(".stats").waitFor();
      } else await button("Начать заново");
      console.log(path, r.result.hours, r.result.cost);
    }
    assert.deepEqual(errors, []);
  } catch (e) {
    console.error((await p.locator("body").innerText()).slice(0, 800));
    await p.screenshot({ path: "/private/tmp/trk2-error.png" });
    throw e;
  } finally {
    await b.close();
  }
})();
