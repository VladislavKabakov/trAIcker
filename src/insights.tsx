import React, { useState } from "react";
import { ArrowRight, Bot, RotateCcw } from "lucide-react";

const money = (x: number) => Math.round(x).toLocaleString("ru-RU") + " ₽";
const delta = (x: number, unit = " ч") =>
  (x > 0 ? "+" : "") + x.toLocaleString("ru-RU") + unit;
const names = ["Без ИИ", "Жюри", "trAIcker"];
function Mode({ value, change, options = names }) {
  return (
    <div className="viewtoggle">
      {options.map((name, i) => (
        <button key={i} aria-pressed={i === value} onClick={() => change(i)}>
          {name}
        </button>
      ))}
    </div>
  );
}

export function Heatmap({ cols, people, avatar }) {
  const [mode, setMode] = useState(1),
    [focus, select] = useState<number | null>(null);
  const x = cols[mode];
  const staff = people
    .map((p) => ({
      ...p,
      used: x.loads[p.id],
      extra: Math.max(0, x.loads[p.id] - p.capacity),
    }))
    .sort(
      (a, b) => b.extra - a.extra || b.used / b.capacity - a.used / a.capacity,
    );
  const p = staff.find((q) => q.id === focus) || staff[0];
  const peak = x.rows.reduce((a, b) =>
    (a.staff[p.id] || 0) >= (b.staff[p.id] || 0) ? a : b,
  );
  const count = staff.filter((q) => q.extra).length;
  return (
    <section className="heat analysis">
      <div className="spread">
        <h3>
          {count
            ? "Сверх лимита · " + x.over + " чел.-ч"
            : "Никто не превышает свой лимит"}
        </h3>
        <Mode value={mode} change={setMode} />
      </div>
      <div className="staffFocus">
        {avatar(p.id)}
        <div>
          <b>
            {p.name} · {p.job}
          </b>
          <br />
          На проект нужно {p.used} ч при лимите {p.capacity} ч.{" "}
          {p.extra
            ? "Не хватает " + p.extra + " ч."
            : p.used < p.capacity
              ? "В запасе " + (p.capacity - p.used) + " ч."
              : "Свободных часов нет."}{" "}
          Больше всего времени уходит на этап «{peak.title}» ({peak.staff[p.id]}{" "}
          ч).
        </div>
        <div className="miniLoads">
          {cols.map((c, i) => (
            <div key={i}>
              <small>{names[i]}</small>
              <b>{c.loads[p.id]} ч</b>
            </div>
          ))}
        </div>
      </div>
      <div className="heatkey">
        <span>Часы за этап</span>
        {["1–4", "5–8", "9–12", "13+"].map((s, i) => (
          <b className={"temp" + (i + 1)} key={s}>
            {s}
          </b>
        ))}
        <span>Выберите сотрудника для сравнения</span>
      </div>
      <div className="slideTable">
        <table>
          <thead>
            <tr>
              <th>Сотрудник</th>
              {x.rows.map((r) => (
                <th key={r.title}>{r.title}</th>
              ))}
              <th>Часы / лимит</th>
              <th>Сверх</th>
            </tr>
          </thead>
          <tbody>
            {staff.map((q) => (
              <tr
                key={q.id}
                className={p.id === q.id ? "heatChosen" : ""}
                onClick={() => select(q.id)}
              >
                <td>
                  <button aria-pressed={p.id === q.id}>
                    {avatar(q.id)}
                    {q.name}
                  </button>
                </td>
                {x.rows.map((r) => {
                  const t = r.staff[q.id] || 0;
                  return (
                    <td
                      key={r.title}
                      title={q.name + " · " + r.title + " · " + t + " ч"}
                      className={"temp" + Math.min(4, Math.ceil(t / 4))}
                    >
                      {t || "·"}
                    </td>
                  );
                })}
                <td>
                  {q.used} / {q.capacity}
                </td>
                <td className={q.extra ? "loss" : ""}>
                  {q.extra ? "+" + q.extra : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <small>
        Перегрузка — сумма часов сверх личных лимитов. Если у одного сотрудника
        свободны 3 ч, а другому не хватает 2 ч, перегрузка команды составляет 2
        ч.
      </small>
    </section>
  );
}

export function AgentsView({ r, d, choose, compare }) {
  const [selected, S] = useState(0);
  const a = r.result,
    b = d.results.manual;
  const roles = d.roles.map((name, i) => {
    const event = r.events.find((e) => e.role === i);
    const row = a.rows[i],
      base = b.rows[i];
    return { name, event, row, base, saved: event ? base.cost - row.cost : 0 };
  });
  const active = roles.filter((t) => t.event);
  const rest = a.rows.filter((_, i) => !roles[i]?.event);
  const saving = active.reduce((s, t) => s + t.saved, 0);
  const { name, event, row, base } = roles[selected];
  const opposite =
    d.results[a.path[0] + (1 - Number(a.path[1])) + a.path.slice(2)];
  return (
    <div className="analysis">
      <section>
        <div className="spread">
          <h3>Затраты на этапах с агентами</h3>
          <b className="profit">На {money(saving)} меньше</b>
        </div>
        <small>
          Сравниваем каждый этап с работой без ИИ. На разницу влияют и выбор
          исполнителей, и способ проверки, поэтому выделить экономию от одного
          агента по этим данным нельзя.
        </small>
        <div className="rolegrid">
          {roles.map((t, i) => (
            <button
              key={i}
              className="agentTile"
              aria-pressed={selected === i}
              onClick={() => S(i)}
            >
              <b>
                <Bot size={19} />
                {t.name}
              </b>
              <small>{t.row.title}</small>
              {t.event ? (
                <>
                  <strong>
                    {money(t.saved)}{" "}
                    <em>−{Math.round((100 * t.saved) / t.base.cost)}%</em>
                  </strong>
                  <span>На {t.base.work - t.row.work} чел.-ч меньше</span>
                </>
              ) : (
                <>
                  <strong>Без вызова</strong>
                  <span>Работали специалисты</span>
                </>
              )}
              <div className="roleBar">
                <i
                  style={{
                    width:
                      (100 * Math.max(0, t.saved)) / Math.max(1, t.base.cost) +
                      "%",
                  }}
                />
              </div>
            </button>
          ))}
        </div>
        <div className="agentExplain">
          <div>
            <div className="kicker">
              {name} · {row.title}
            </div>
            <p>{event?.text || row.reason}</p>
            {event?.decision && <small>{event.decision}</small>}
            {event?.source === "codex" && (
              <small>
                {event.model} · ответ за {event.seconds} с{" "}
                {event.tokens?.output_tokens != null
                  ? " · " + event.tokens.output_tokens + " токенов на выходе"
                  : ""}
              </small>
            )}
            <button className="textbtn" onClick={() => choose(selected)}>
              Открыть этап <ArrowRight size={17} />
            </button>
          </div>
          <div className="agentMath">
            {[
              ["Труд без ИИ", money(base.labor)],
              ["Труд по плану жюри", money(row.labor)],
              ["Операции ИИ · " + row.calls + " × 60 ₽", money(row.ai)],
              ["Сокращение затрат на этапе", money(base.cost - row.cost)],
              ["Доработка", base.fix + " → " + row.fix + " ч"],
              ["Возвраты на доработку", base.failed + " → " + row.failed],
            ].map(([k, v]) => (
              <div className="spread" key={k}>
                <span>{k}</span>
                <b>{v}</b>
              </div>
            ))}
          </div>
        </div>
        {selected === 2 && (
          <button className="diagnosis" onClick={() => compare(opposite.path)}>
            <div>
              <b>
                {event
                  ? "Если Роман и Павел проверят выплаты вместе"
                  : "Если подключить координатора"}
              </b>
              <br />
              Разница по всему проекту · {delta(
                opposite.cost - a.cost,
                " ₽",
              )} · {delta(opposite.hours - a.hours)} · приёмка {a.first}% →{" "}
              {opposite.first}%
            </div>
            Сравнить <ArrowRight size={18} />
          </button>
        )}
      </section>
      <section className="reconcile">
        <h3>Общая экономия по проекту</h3>
        <p>
          Из {money(b.cost - a.cost)} расчётной экономии на этапы с ответами
          агентов приходится {money(saving)}, на остальные этапы —{" "}
          {money(b.cost - a.cost - saving)}.
        </p>
        <small>
          Этапы без отдельного ответа агента —{" "}
          {rest.map((x) => "«" + x.title + "»").join(", ")}.{" "}
          {rest.some((x) => x.ai > 0) && (
            <>
              В их смете заложено {money(rest.reduce((s, x) => s + x.ai, 0))} на
              операции ИИ. Это условная статья расходов, которую сценарий
              учитывает даже без запросов к Codex.
            </>
          )}
        </small>
      </section>
    </div>
  );
}

export const defaults = {
  teams: 3,
  runs: 1,
  use: 40,
  fixed: 100000,
  one: 600000,
  rate: 60,
};
export function Figures({ value, change, fields }) {
  return (
    <div className="numberFields">
      {fields.map(([id, label, max]) => (
        <label key={id}>
          {label}
          <input
            type="number"
            min="0"
            max={max}
            step="1"
            value={value[id]}
            onChange={(e) => {
              const v = e.currentTarget.value;
              change({
                ...value,
                [id]:
                  v === ""
                    ? ""
                    : Math.min(max, Math.max(0, Math.round(Number(v)))),
              });
            }}
            onBlur={() => {
              if (value[id] === "") change({ ...value, [id]: 0 });
            }}
          />
        </label>
      ))}
    </div>
  );
}

export function forecast(a, b, v) {
  const volume = v.teams * v.runs;
  const labor = (b.labor - a.labor) * volume;
  const ai = a.calls * v.rate * volume;
  const benefit = Math.round((labor * v.use) / 100);
  const costs = ai + Number(v.fixed);
  const net = benefit - costs;
  const annual = net * 12 - Number(v.one);
  const investment = costs * 12 + Number(v.one);
  return {
    volume,
    labor,
    ai,
    benefit,
    costs,
    net,
    annual,
    roi: investment ? Math.round((100 * annual) / investment) : null,
    months: net > 0 ? Math.ceil(v.one / net) : null,
  };
}
export function Payback({ cols, v, V, mode, setMode }) {
  const x = cols[mode + 1],
    b = cols[0];
  const f = forecast(x, b, v);
  const [month, m] = useState(12);
  const values = Array.from({ length: 13 }, (_, i) => f.net * i - v.one);
  const hi = Math.max(0, ...values),
    lo = Math.min(0, ...values);
  const y = (n) => 14 + ((hi - n) / Math.max(1, hi - lo)) * 132;
  const color = f.annual >= 0 ? "#007d70" : "#bd2741";
  return (
    <div className="analysis">
      <div className="spread roiTitle">
        <h3>Прогноз на 12 месяцев</h3>
        <Mode value={mode} change={setMode} options={["Жюри", "trAIcker"]} />
      </div>
      <small className="forecastNote">
        Сколько стоит время, которое команда сможет потратить на другие задачи,
        за вычетом расходов на ИИ, внедрение и поддержку.{" "}
        {x.hours > 80 && (
          <>
            В этом варианте запуск опаздывает на {x.hours - 80} ч. Возможные
            потери в расчёт не входят.
          </>
        )}
      </small>
      <div className="stats">
        {[
          ["Эффект за год", money(f.annual)],
          ["В месяц после запуска", money(f.net)],
          [
            "Окупаемость",
            f.months === null
              ? "Не окупается"
              : f.months === 0
                ? "Сразу"
                : f.months + " мес.",
          ],
          [
            "ROI за год",
            f.roi === null ? "Нет затрат" : f.roi.toLocaleString("ru-RU") + "%",
          ],
        ].map(([label, n]) => (
          <section key={label}>
            <small>{label}</small>
            <strong>{n}</strong>
          </section>
        ))}
      </div>
      <div className="roiLayout">
        <section>
          <div className="spread">
            <h3>Условия внедрения</h3>
            <button
              className="textbtn"
              onClick={() => {
                V(defaults);
                m(12);
              }}
            >
              <RotateCcw size={16} />
              По умолчанию
            </button>
          </div>
          <Figures
            value={v}
            change={V}
            fields={[
              ["teams", "Команд", 1000],
              ["runs", "Запусков на команду в месяц", 100],
              ["use", "Доля времени для других задач, %", 100],
              ["rate", "Операция ИИ, ₽", 1000000],
              ["one", "Внедрение, ₽", 1000000000],
              ["fixed", "Поддержка в месяц, ₽", 100000000],
            ]}
          />
          <small>
            Укажите, сколько времени команда действительно сможет использовать
            для других задач. Например, 40% означают, что из каждых 10 свободных
            часов 4 пойдут на новую работу.
          </small>
        </section>
        <section className="curve">
          <h3>Накопленный эффект</h3>
          <div className="spread">
            <small>{month ? "Месяц " + month : "Внедрение"}</small>
            <b>{money(values[month])}</b>
          </div>
          <svg
            viewBox="0 0 540 164"
            role="img"
            aria-label={
              "От " + money(values[0]) + " до " + money(f.annual) + " за год"
            }
          >
            <path
              d={"M12 " + y(0) + "H528"}
              stroke="#777e90"
              strokeDasharray="5 5"
            />
            <path
              d={
                "M12 " +
                y(0) +
                " L12 " +
                y(values[0]) +
                " L528 " +
                y(f.annual) +
                " V" +
                y(0) +
                " Z"
              }
              fill={color}
              opacity=".10"
            />
            <path
              d={"M12 " + y(values[0]) + " L528 " + y(f.annual)}
              stroke={color}
              strokeWidth="3"
            />
            {values.map((n, i) => (
              <circle
                cx={12 + i * 43}
                cy={y(n)}
                r={i === month ? 7 : 4}
                key={i}
                fill={color}
                stroke="white"
                strokeWidth="1.5"
              />
            ))}
          </svg>
          <input
            aria-label="Месяц прогноза"
            type="range"
            min="0"
            max="12"
            value={month}
            onChange={(e) => m(+e.target.value)}
          />
          <div className="spread">
            <small>Старт</small>
            <small>6 мес.</small>
            <small>12 мес.</small>
          </div>
          <p>
            Запусков в месяц — {f.volume}. Команда сэкономит{" "}
            {(b.work - x.work) * f.volume} чел.-ч стоимостью {money(f.labor)}.
            На другие задачи пойдёт {+v.use}% этого времени ({money(f.benefit)}
            ). Из этой суммы вычитаем {money(f.ai)} за ИИ и {money(+v.fixed)} за
            поддержку.
          </p>
        </section>
      </div>
      <section className="reconcile">
        <h3>На чём основан прогноз</h3>
        <p>
          Расчёт предполагает, что каждый месяц команды выполняют одинаковый
          объём работы. Зарплаты могут остаться прежними. Денежная экономия
          появится, например, если команда возьмёт на себя часть работы
          подрядчиков и сократит расходы на их услуги.
        </p>
        <small>
          Чтобы получить годовой ROI, делим эффект за год после всех расходов на
          общие затраты на внедрение, поддержку и ИИ. Все исходные значения в
          примере условны.
        </small>
      </section>
    </div>
  );
}
