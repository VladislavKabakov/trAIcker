import React from "react";

// Standard, ChatGPT Plus / Pro / Business. Credits per million tokens.
export const rates: Record<string, [number, number, number]> = {
  "gpt-6.3-astra": [200, 10, 1000],
  "gpt-6.2-astra": [200, 10, 1000],
  "gpt-6.2-sol": [50, 2.5, 250],
  "gpt-6.1-sol": [50, 2.5, 250],
  "gpt-6.1-terra": [25, 1.25, 125],
  "gpt-6-astra": [250, 25, 1250],
  "gpt-6-sol": [50, 5, 250],
  "gpt-6-luna": [2.5, 0.25, 12.5],
  "gpt-5.6-sol": [125, 12.5, 750],
  "gpt-5.6-terra": [50, 5, 300],
  "gpt-5.6-luna": [5, 0.5, 30],
  "gpt-5.3-codex": [43.75, 4.375, 350],
  "gpt-5.2": [43.75, 4.375, 350],
};
export const defaultRate = 4;
const storage = "trAIcker.rubPerCredit";
export function readRate() {
  const price = Number(localStorage.getItem(storage));
  return price > 0 && price <= 10000 ? price : defaultRate;
}
export const rub = (x: number) =>
  x.toLocaleString("ru-RU", { maximumFractionDigits: 2 }) + " ₽";
const fmt = (x: number) =>
  x.toLocaleString("ru-RU", { maximumFractionDigits: 9 });
export const smallRub = (x: number) =>
  x > 0 && x < 1 ? fmt(x * 100) + " коп." : rub(x);
export function usage(event, price) {
  const t = event?.tokens;
  const model = event?.model;
  const tariff = rates[model];
  const input = t?.input_tokens,
    cached = t?.cached_input_tokens ?? 0,
    output = t?.output_tokens;
  const attempted =
    event?.role >= 0 &&
    (!!t ||
      event.source === "codex" ||
      (!!event.reason && event.reason !== "Офлайн"));
  const valid =
    Array.isArray(tariff) &&
    [input, cached, output].every((x) => Number.isSafeInteger(x) && x >= 0) &&
    cached <= input;
  const credits = valid
    ? ((input - cached) * tariff[0] + cached * tariff[1] + output * tariff[2]) /
      1e6
    : 0;
  return {
    valid,
    unknown: attempted && !valid,
    credits,
    amount: credits * price,
    model,
    tariff,
    input,
    cached,
    output,
    turns: valid ? event.turns || 1 : 0,
  };
}
// Price the same observed role once per scenario. No invented requests for
// unseen branches. Replays inherit the prefix for full-task comparisons.
export function priceResult(result, events, price) {
  if (!result) return result;
  const rows = result.rows.map((row, i) => {
    const active =
      result.path !== "manual" && i < 4 && (i !== 2 || result.path[1] === "1");
    const e = active ? events.find((x) => x.role === i) : null;
    const u = usage(e, price);
    const ai = u.amount;
    return {
      ...row,
      ai,
      credits: u.credits,
      calls: u.turns,
      cost: row.labor + ai,
      unknown: u.unknown,
      unobserved: active && !e,
    };
  });
  const sum = (key) => rows.reduce((s, t) => s + t[key], 0);
  const ai = sum("ai");
  return {
    ...result,
    rows,
    ai,
    credits: sum("credits"),
    calls: sum("calls"),
    cost: result.labor + ai,
    unknown: rows.some((t) => t.unknown),
    unobserved: rows.some((t) => t.unobserved),
  };
}
export function priceRun(run, price) {
  if (!run?.result) return run;
  return { ...run, result: priceResult(run.result, run.events, price) };
}
export function CreditSetting({ price, change }) {
  const [value, set] = React.useState(String(price));
  const valid = +value > 0 && +value <= 10000;
  return (
    <div className="creditSetting">
      <label>
        Рублей за кредит
        <input
          type="number"
          step="any"
          min="0.0001"
          max="10000"
          value={value}
          onChange={(e) => {
            set(e.target.value);
            const p = +e.target.value;
            if (p > 0 && p <= 10000) {
              localStorage.setItem(storage, String(p));
              change(p);
            }
          }}
          onBlur={() => {
            if (!valid) set(String(price));
          }}
        />
      </label>
      <small>
        Для примера взяли 4 ₽ за кредит. Разделите цену своего пакета в рублях
        на число кредитов. Изменение пересчитает все отчёты в этом браузере. В
        пределах подписки отдельной оплаты может не быть.
      </small>
    </div>
  );
}
export function UsageLine({ event, price }) {
  const u = usage(event, price);
  if (!u.valid)
    return u.unknown ? (
      <small>
        Расход неизвестен.{" "}
        {u.tariff
          ? "Codex не передал полные данные о токенах."
          : "Для этой модели нет ставки."}{" "}
        В итог не включён.
      </small>
    ) : null;
  return (
    <details className="usageLine">
      <summary>
        {u.model} · {fmt(u.credits)} кр. ≈ {smallRub(u.amount)}
      </summary>
      <small>
        Вход без кэша {fmt(u.input - u.cached)} × {fmt(u.tariff[0])}, из кэша{" "}
        {fmt(u.cached)} × {fmt(u.tariff[1])}, выход {fmt(u.output)} ×{" "}
        {fmt(u.tariff[2])}. Сумму делим на миллион и умножаем на {fmt(price)} ₽
        за кредит. Ответов с данными о расходе — {u.turns}.
      </small>
    </details>
  );
}
export function UsageTotal({ run, price, all = false }) {
  const seen = new Set();
  const events = run.events.filter((e) => {
    if (e.id && seen.has(e.id)) return false;
    if (e.id) seen.add(e.id);
    return e.role >= 0;
  });
  const us = events.map((e) => usage(e, price));
  const total = us.reduce((s, x) => s + x.credits, 0);
  const fresh = events.reduce(
    (s, e, i) =>
      s + (run.events.indexOf(e) >= (run.inherited || 0) ? us[i].credits : 0),
    0,
  );
  const known = us.filter((x) => x.valid);
  const missing = us.filter((x) => x.unknown).length;
  return (
    <div className="usageTotal">
      <b>
        {all ? "Codex за всю историю" : "Codex за прохождение"} ·{" "}
        {known.length
          ? fmt(total) + " кр. ≈ " + smallRub(total * price)
          : missing
            ? "нет полной оценки"
            : "0 ₽"}
      </b>
      <small>
        {known.length
          ? "Вход " +
            fmt(known.reduce((s, x) => s + x.input, 0)) +
            " токенов, из них из кэша " +
            fmt(known.reduce((s, x) => s + x.cached, 0)) +
            ". Выход " +
            fmt(known.reduce((s, x) => s + x.output, 0)) +
            "."
          : "Нет зарегистрированного расхода токенов."}{" "}
        {missing > 0 &&
          "Без оценки — " + missing + ". Их стоимость неизвестна."}{" "}
        {run.inherited > 0 &&
          "Новые запросы при переигрывании — " +
            fmt(fresh) +
            " кр. Повторно показанные ответы входят только в стоимость полного пути."}{" "}
        {all && "Каждый ответ учтён один раз."}
      </small>
      <small>
        Оценка по{" "}
        <a
          href="https://help.openai.com/en/articles/12642688"
          target="_blank"
          rel="noreferrer"
        >
          тарифу OpenAI Standard
        </a>{" "}
        для Plus, Pro и Business. Курс для расчёта — {fmt(price)} ₽ за кредит.
        Списание со счёта может отличаться.
      </small>
    </div>
  );
}
