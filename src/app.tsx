import { optimize, comparable, reason, type Outcome } from "./optimizer";
import { Pairs, SkillsReport } from "./coaching";
import { Sprint } from "./sprint";
import {
  aiName,
  busyText,
  DecisionOwner,
  Team,
  WorkTrace,
  Cost,
  grade,
  voters,
} from "./people";
import React, { useEffect, useState } from "react";
import { Heatmap, AgentsView, Payback, Figures, defaults } from "./insights";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowLeft,
  Check,
  ChevronRight,
  Clock3,
  History,
  Users,
  Play,
  Expand,
  Shrink,
  Settings2,
  ChartNoAxesColumn,
  Workflow,
  Bot,
  Layers,
  RotateCcw,
  CalendarDays,
  Loader2,
  X,
  ScanLine,
  ClipboardList,
  CheckCircle2,
  BookOpen,
  GitBranch,
  Scale,
  FlaskConical,
  ShieldCheck,
  ReceiptText,
  Info,
  GripVertical,
  ScanSearch,
} from "lucide-react";
import {
  rub as cash,
  smallRub,
  usage,
  readRate,
  CreditSetting,
  priceRun,
  priceResult,
  UsageLine,
  UsageTotal,
} from "./pricing";
const h = (n: number) => n + " ч";
const diff = (n: number, fmt = h) => (n > 0 ? "+" + fmt(n) : fmt(n));
const date = (r: any) =>
  new Date(r.created).toLocaleString("ru-RU", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
const letters = (p: string) =>
  [...p].map((x) => "АБ"[+x]).join(" · ") || "Старт";
const names = [
  "Расчёт скидки",
  "Доплата продавцу",
  "Проверка возвратов",
  "Возврат одного товара",
  "Запуск акции",
];
const choices = [
  [
    [
      "Поручить расчёт Павлу",
      "Павел (Senior) отложит возвраты и проверит формулу ИИ по договору. Илья примет расчёт.",
    ],
    [
      "Поручить расчёт Никите",
      "Никита (Junior) сам рассчитает скидку и сверится с ИИ. Павел проверит формулу как наставник.",
    ],
  ],
  [
    [
      "Проверить с аналитиком",
      "Аналитик и разработчик вместе сверят правила выплат и возвратов.",
    ],
    [
      "Подключить ИИ-координатора",
      "Координатор сравнит условия акции и договор. Павел проверит оба варианта, решение примет Алина.",
    ],
  ],
  [
    [
      "Подключить Тимура",
      "Лена и Тимур разделят проверки, если кто-то возьмёт на себя часть работы Тимура.",
    ],
    [
      "Оставить проверки Лене",
      "Лена проверит сначала полный возврат, затем частичный. Тимуру не придётся прерывать работу.",
    ],
  ],
  [
    [
      "Брать сумму из чека",
      "Сохранять в заказе цену каждого товара после скидки.",
    ],
    [
      "Пересчитывать скидку по дате",
      "Марк пересчитает цену по правилам на день покупки. Если архив неполный, сумму придётся сверять вручную.",
    ],
  ],
  [
    [
      "Открыть скидку сразу всем",
      "Ошибка в расчёте может затронуть все заказы, поэтому разработчик и поддержка останутся на дежурстве.",
    ],
    [
      "Начать с 10% покупателей",
      "Команда проверит первые заказы и обращения в поддержку, прежде чем открыть скидку остальным.",
    ],
  ],
];
const questions = [
  "Кто рассчитает долю продавца?",
  "Как проверить условия доплаты?",
  "Кому поручить проверку возвратов?",
  "Откуда взять цену товара?",
  "Как запустить акцию?",
];
const hues = [
  "#ffd2c5",
  "#c6ddfa",
  "#ffe29e",
  "#c7e9dc",
  "#e8d6ff",
  "#ffd9ad",
  "#c2d5ff",
];
function Avatar({ i, size = 40 }: { i: number; size?: number }) {
  const long = [0, 2, 4, 7, 10, 12, 15, 17].includes(i),
    skin = ["#f5ba88", "#d78f63", "#f6c1a7", "#e8a77c"][i % 4],
    hair = ["#512c2c", "#202533", "#282532", "#794638", "#a94e30", "#462719"][
      i % 6
    ];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      style={{ borderRadius: "50%", flexShrink: 0 }}
      aria-hidden
    >
      <rect width="48" height="48" fill={hues[i % 7]} />
      {long && <rect x="10" y="8" width="28" height="33" rx="13" fill={hair} />}
      <path
        d="M4 50Q6 35 24 35T44 50"
        fill={["#af2e41", "#22488b", "#206557", "#64389b", "#222733"][i % 5]}
      />
      <rect x="20" y="28" width="8" height="11" rx="4" fill={skin} />
      <rect x="13" y="9" width="22" height="24" rx="10" fill={skin} />
      <path
        d={
          i % 3 === 0
            ? "M11 22Q7 6 24 5Q38 5 36 23L28 14Q23 19 11 22"
            : i % 3 === 1
              ? "M12 23Q5 9 18 7L16 4Q38 2 36 22L31 15L15 14Z"
              : "M12 23Q8 5 23 5Q38 5 36 23L31 15L28 18L16 17Z"
        }
        fill={hair}
      />
      {[20, 28].map((x) => (
        <g key={x}>
          <circle cx={x} cy="22" r="1.25" fill="#222" />
          {i % 4 === 1 && (
            <circle cx={x} cy="22" r="4" stroke="#333" fill="none" />
          )}
        </g>
      ))}
      <path
        d="M21 27Q24 30 27 27"
        fill="none"
        stroke="#833f35"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
const columns = ["В очереди", "В работе", "На проверке", "Готово"];

const flows = [
  [
    "Сверить условия акции",
    2,
    0,
    "Проверить лимит продавца и цену для покупателя.",
    "Покупатель заплатит 800 ₽. Из 200 ₽ скидки продавец покроет только 150 ₽.",
    [],
  ],
  [
    "Обновить корзину",
    7,
    1,
    "Показать цену каждого товара со скидкой 20% до оплаты.",
    "В чеке две позиции на 480 ₽ и 320 ₽.",
    [0],
  ],
  [
    "Рассчитать доли скидки",
    5,
    1,
    "Рассчитать, сколько продавец покрывает по каждому товару.",
    "На первый товар приходится 90 ₽ скидки за счёт продавца, на второй — 60 ₽.",
    [0],
  ],
  [
    "Определить источник доплаты",
    0,
    2,
    "Проверить, можно ли взять оставшиеся 50 ₽ из бюджета площадки.",
    "Алина согласовала доплату в 50 ₽ из бюджета акции.",
    [2],
  ],
  [
    "Сверить выплаты продавцу",
    11,
    2,
    "Проверить, что продавец получит цену заказа за вычетом своей части скидки.",
    "Продавец получит 850 ₽, из которых 800 ₽ заплатит покупатель и 50 ₽ добавит площадка.",
    [3],
  ],
  [
    "Проверить возврат заказа",
    15,
    3,
    "Проверить, сколько получит покупатель при возврате всего заказа и каждого товара по отдельности.",
    "За весь заказ сервис вернул 800 ₽, а за второй товар предложил вернуть на 80 ₽ больше, чем покупатель заплатил.",
    [1, 4],
  ],
  [
    "Исправить частичный возврат",
    12,
    4,
    "Возвращать покупателю ровно столько, сколько он заплатил за конкретный товар.",
    "После исправления сервис возвращает 480 ₽ за первый товар и 320 ₽ за второй.",
    [5],
  ],
  [
    "Подготовить поддержку",
    17,
    5,
    "Объяснить, почему сумма возврата меньше цены до акции.",
    "Ася подготовила для поддержки пример чека с возвратом второго товара за 320 ₽.",
    [6],
  ],
  [
    "Открыть акцию",
    14,
    5,
    "Проверить готовность отката и получить разрешение техлида.",
    "Команда открыла акцию для покупателей.",
    [6, 7],
  ],
];
function tickets(run, plan) {
  const step = run ? run.path.length + 1 : 0,
    legacy = run && run.version !== 2;
  const core = flows.flatMap(
    ([title, owner, stage, desc, output, deps]: any, i) => {
      if (legacy && i === 6) return [];
      if (legacy && i === 5)
        output = "Сумма полного возврата совпадает с чеком.";
      if (legacy && stage === 5) {
        stage = 4;
        deps = i === 7 ? [5] : [5, 7];
      }
      const key = "BF-" + (101 + i);
      const status =
        run?.result || stage < step
          ? 3
          : stage === step
            ? i === 4
              ? 0
              : [3, 5, 6, 8].includes(i)
                ? 2
                : 1
            : 0;
      if (i === 2 || i === 6) owner = plan[stage].owner;
      if (i === 6 && step === 4)
        desc =
          "При возврате второго товара сервис предлагает 400 ₽ вместо 320 ₽. До запуска нужно устранить переплату в 80 ₽.";
      if (i === 8 && run?.result) output = run.result.rows[stage].reason;
      const edit = run?.cards?.[key];
      return [
        {
          title,
          desc,
          output,
          owner,
          key,
          stage,
          status,
          deps,
          note: edit?.note,
          log: edit?.log,
          statusNow: status,
        },
      ];
    },
  );
  return [
    ...core,
    ...Object.values(run?.cards || {})
      .filter((x: any) => x.key.startsWith("EXT-"))
      .map((x: any) => ({ ...x, statusNow: x.status, deps: [] })),
  ];
}
function ExtraCase({ t, person, run }) {
  const key = "trAIcker.estimate." + run.id + "." + t.key;
  const hours = t.hours || 8;
  const initial = {
    manual: hours,
    assisted: Math.ceil(hours / 2),
    review: Math.max(1, Math.floor(hours / 8)),
    input: 0,
    cached: 0,
    output: 0,
  };
  const [values, set] = useState(() => {
    try {
      return { ...initial, ...JSON.parse(localStorage.getItem(key)) };
    } catch {
      return initial;
    }
  });
  const [saved, ok] = useState(true);
  const usageEstimate = usage(
    {
      model: "gpt-6-luna",
      tokens: {
        input_tokens: +values.input,
        cached_input_tokens: Math.min(+values.cached, +values.input),
        output_tokens: +values.output,
      },
    },
    readRate(),
  );
  const manual = values.manual * person.rate,
    work = +values.assisted + +values.review,
    total = work * person.rate + usageEstimate.amount;
  return (
    <>
      <h3>Сколько стоит работа с ИИ и без него?</h3>
      <Figures
        value={values}
        change={(v) => {
          v.cached = Math.min(+v.input, +v.cached);
          set(v);
          try {
            localStorage.setItem(key, JSON.stringify(v));
            ok(true);
          } catch {
            ok(false);
          }
        }}
        fields={[
          ["manual", "Без ИИ, ч", 999],
          ["assisted", "Работа с ИИ, ч", 999],
          ["review", "Проверка результата ИИ, ч", 999],
          ["input", "Токенов на входе", 100000000],
          ["cached", "Из них в кэше", +values.input],
          ["output", "Токенов на выходе", 100000000],
        ]}
      />
      <div className="caseBox">
        <div className="spread">
          Без ИИ · {h(+values.manual)} <b>{cash(manual)}</b>
        </div>
        <div className="spread">
          С ИИ и проверкой · {h(work)} <b>{cash(total)}</b>
        </div>
        <div className="spread">
          <b>{manual >= total ? "Экономия" : "Дополнительные расходы"}</b>
          <b>{cash(Math.abs(manual - total))}</b>
        </div>
      </div>
      <small>
        Час работы стоит {cash(person.rate)}. GPT-6 Luna Standard по указанным
        токенам ≈ {smallRub(usageEstimate.amount)}. Подставьте свои оценки для
        одинакового объёма и качества работы.{" "}
        {saved
          ? "Эти значения хранятся только в браузере и не влияют на смету акции."
          : "Браузер не смог сохранить изменения."}
      </small>
    </>
  );
}

function CaseView({
  t,
  cards,
  run,
  d,
  res,
  plan,
  decide,
  act,
  detail,
  showReport,
}) {
  const i = t.stage;
  const n = run ? run.path.length : -1;
  const passed = !!run && (i <= n || !!run.result);
  const pivot = i > 0 && i <= (run?.version === 2 ? 5 : 3) ? i - 1 : -1;
  const ready = pivot >= 0 && n === pivot && !run?.result;
  const prior = pivot >= 0 && n > pivot;
  const links = cards.filter(
    (x) => t.deps.includes(Number(x.key.slice(3)) - 101) && x.stage != null,
  );
  const path = run?.path || "";
  const alternative = prior
    ? path.slice(0, pivot) + (1 - Number(path[pivot])) + path.slice(pivot + 1)
    : null;
  const alt = alternative && run?.result ? d.results[alternative] : null;
  const row = passed ? res.rows[i] : null;
  const base = d.results.manual.rows[i];
  return (
    <div className="caseBody">
      <div className="line">
        <Avatar i={t.owner} size={32} />
        <b>{d.people[t.owner].name}</b> · {columns[t.statusNow]}
      </div>
      {t.desc && <p>{t.desc}</p>}
      {t.note && <p>{t.note}</p>}
      {i == null ? (
        <ExtraCase t={t} person={d.people[t.owner]} run={run} />
      ) : (
        <>
          {links.length > 0 && (
            <div className="caseLinks">
              <small>Зависит от</small>
              {links.map((x) => (
                <span key={x.key}>
                  {x.statusNow === 3 ? "✓ " : ""}
                  {x.key} · {x.title}
                </span>
              ))}
            </div>
          )}
          {row ? (
            <div className="caseBox">
              <b>{t.output}</b>
              <small>
                Весь этап «{row.title}» · {h(row.hours)} · {cash(row.cost)}
              </small>
              <div className="spread">
                По сравнению с работой без ИИ
                <b>
                  {diff(row.cost - base.cost, cash)} ·{" "}
                  {diff(row.hours - base.hours)}
                </b>
              </div>
              {row.reason !== t.output && <p>{row.reason}</p>}
            </div>
          ) : (
            <div className="caseBox">
              <b>
                {plan[i].label} · {plan[i].title}
              </b>
              <span>{plan[i].rule}</span>
              {pivot >= 0 && (
                <>
                  <b>{questions[pivot]}</b>
                  {choices[pivot].map((c, j) => (
                    <span key={j}>
                      {"АБ"[j]} · {c[0]}
                    </span>
                  ))}
                </>
              )}
            </div>
          )}
          {prior && <p>Жюри выбрало «{choices[pivot][+path[pivot]][0]}».</p>}
          {alt && (
            <div className="caseAlt">
              <b>Если выбрать «{choices[pivot][+alternative[pivot]][0]}»</b>
              <div>
                Весь проект · {diff(alt.cost - res.cost, cash)} ·{" "}
                {diff(alt.hours - res.hours)} · приёмка {res.first}% →{" "}
                {alt.first}%
              </div>
            </div>
          )}
          {!passed && !ready && pivot >= 0 && (
            <small>Это решение жюри примет на шаге {pivot + 1}.</small>
          )}
          <div className="caseActions">
            {run && !passed && (
              <button className="primary" onClick={decide}>
                {ready ? "Принять решение" : "К текущему решению"}{" "}
                <ArrowRight size={17} />
              </button>
            )}
            {alt && (
              <button
                className="primary"
                onClick={() => showReport(alternative)}
              >
                Сравнить по этапам <ArrowRight size={17} />
              </button>
            )}
            {prior && (
              <button
                className="secondary"
                onClick={() => act("replay", pivot)}
              >
                <GitBranch size={16} />
                Переиграть с шага {pivot + 1}
              </button>
            )}
            <button className="textbtn" onClick={() => detail(i)}>
              Матрица этапа <Layers size={17} />
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function TaskForm({ t, run, d, save, showStage, all, inspect }) {
  const extra = t.stage == null;
  const [v, V] = useState({ ...t, note: t.note || "" }),
    [err, E] = useState("");
  const update = (patch) => V({ ...v, ...patch });
  return (
    <div className="editor">
      {t.key && (
        <button
          className="textbtn openCase"
          disabled={
            v.note !== (t.note || "") ||
            v.owner !== t.owner ||
            v.title !== t.title ||
            v.status !== t.status
          }
          onClick={() => inspect(t)}
        >
          <ScanSearch size={18} />
          Разбор задачи
        </button>
      )}
      {extra ? (
        <label>
          Задача
          <input
            maxLength={120}
            value={v.title}
            onChange={(e) => update({ title: e.target.value })}
          />
        </label>
      ) : (
        <>
          <p>{t.desc}</p>
          <small>
            {columns[t.statusNow]} · отвечает {d.people[t.owner].name}
          </small>
          {t.deps.length > 0 && (
            <div className="deps">
              {t.deps.map((i) => (
                <span key={i}>
                  {all.find((x) => x.key === "BF-" + (101 + i))?.title}
                </span>
              ))}
              <ArrowRight size={17} />
              <b>{t.key}</b>
            </div>
          )}
          {t.statusNow === 3 && <p className="outcome">{t.output}</p>}
          <button className="textbtn" onClick={() => showStage(t.stage)}>
            Открыть матрицу и результат этапа <ArrowRight size={16} />
          </button>
        </>
      )}
      {run && (
        <>
          {extra && (
            <div className="twins">
              <label>
                Исполнитель
                <select
                  value={v.owner}
                  onChange={(e) => update({ owner: +e.target.value })}
                >
                  {d.people.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} · {a.job}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Статус
                <select
                  value={v.status}
                  onChange={(e) => update({ status: +e.target.value })}
                >
                  {columns.map((s, i) => (
                    <option value={i} key={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
          <label>
            {extra ? "Описание" : "Комментарий к задаче"}
            <textarea
              value={v.note}
              maxLength={1500}
              onChange={(e) => update({ note: e.target.value })}
            />
          </label>
          {extra && (
            <small>
              Задача появится на доске, но её часы и стоимость не войдут в
              расчёт запуска.
            </small>
          )}
          <button
            className="primary"
            disabled={!v.title.trim()}
            onClick={async () => {
              try {
                await save(v);
              } catch (e) {
                E(e.message);
              }
            }}
          >
            Сохранить
          </button>
          {err && <p>{err}</p>}
          {!!t.log?.length && (
            <details>
              <summary>История изменений · {t.log.length}</summary>
              {[...t.log].reverse().map((x, i) => (
                <p key={i}>
                  {new Date(x.at).toLocaleTimeString("ru-RU")} ·{" "}
                  {d.people[x.owner].name} · {columns[x.status]}
                  <br />
                  {x.note}
                </p>
              ))}
            </details>
          )}
        </>
      )}
    </div>
  );
}
// Keep a draft in this tab only. A replay has its own id and a fresh choice.
const stepKey = (r) => "trAIcker.draft." + r.id + "." + r.path;
function Board({
  d,
  run,
  plan,
  res,
  act,
  detail,
  M,
  save,
  go,
  open,
  showReport,
}) {
  const [drag, dragging] = useState(""),
    [hover, hovering] = useState(false);
  const clearDrag = () => {
    dragging("");
    hovering(false);
  };
  const inspect = (t) =>
    M({
      title: "Разбор · " + t.key + " · " + t.title,
      body: (
        <CaseView
          key={t.key}
          {...{ t, cards, run, d, res, plan, detail, showReport }}
          decide={() => {
            M(null);
            decide();
          }}
          act={(op, val) => {
            M(null);
            act(op, val);
          }}
        />
      ),
    });
  function pick() {
    M({
      title: "Выберите задачу для разбора",
      body: (
        <div className="casePick">
          {visible.map((t) => (
            <button key={t.key} onClick={() => inspect(t)}>
              <small>{t.key}</small>
              <b>{t.title}</b>
              <ChevronRight size={17} />
            </button>
          ))}
          {!visible.length && <p>По вашему фильтру нет задач.</p>}
        </div>
      ),
    });
  }
  const [filter, F] = useState(""),
    [owner, O] = useState(-1),
    [decision, D] = useState(
      () => sessionStorage.getItem("trAIcker.board") !== stepKey(run),
    ),
    [selected, S] = useState(() => {
      const draft = sessionStorage.getItem(stepKey(run));
      return draft === "0" || draft === "1" ? +draft : -1;
    });
  const p = run?.path || "",
    n = p.length,
    done = !!run?.result,
    total = run?.version === 1 || (run && !run.version) ? 3 : 5;
  const cards = tickets(run, plan),
    visible = cards.filter(
      (t) =>
        (owner < 0 || t.owner === owner) &&
        (t.key + " " + t.title + " " + d.people[t.owner].name)
          .toLowerCase()
          .includes(filter.toLowerCase()),
    );
  const finished = cards.filter((t) => t.statusNow === 3).length,
    elapsed = run
      ? res.rows
          .slice(0, done ? res.rows.length : n + 1)
          .reduce((s, r) => s + r.hours, 0)
      : 0;
  const card = (t) =>
    M({
      title: t.key ? t.key + " · " + t.title : "Новая задача",
      body: (
        <TaskForm
          t={t}
          run={run}
          d={d}
          all={cards}
          save={save}
          showStage={detail}
          inspect={inspect}
        />
      ),
    });
  const step = "Жюри";
  const remaining = 80 - elapsed;
  const prompt = [
    "На запуск скидки 20% дали 10 рабочих дней. Павел уже занят возвратами. Никита свободен, но его расчёт должен проверить наставник.",
    "Чтобы согласовать доплату в 50 ₽ из бюджета площадки, Алине нужно знать, сколько получит продавец и как отменить выплату при возврате.",
    p.startsWith("11")
      ? "trAIcker нашёл расхождение в 1 копейку на контрольном заказе. Лене нужно " +
        h(res.queue) +
        " на возвраты, включая 2 ч на сверку по строкам. Тимур может взять половину."
      : "На проверку возвратов Лене нужно " +
        h(res.queue) +
        ". Тимур может взять половину, если кто-то подменит его на другой задаче.",
    "Когда покупатель возвращает только второй товар, сервис предлагает выплатить 400 ₽, хотя в чеке указано 320 ₽. До запуска нужно устранить переплату в 80 ₽.",
    (remaining > 0
      ? "До начала распродажи осталось " + h(remaining) + "."
      : remaining === 0
        ? "Распродажа уже начинается."
        : "Распродажа началась " + h(-remaining) + " назад.") +
      " На одновременный запуск нужно 8 ч, на поэтапный — " +
      (p[2] === "1" ? 15 : 13) +
      " ч.",
  ];
  const consequence = run && res.rows[n];
  const targets = [2, 3, 5, 6, 8];
  const actual = total === 3 && done ? 8 : targets[n];
  function decide() {
    sessionStorage.removeItem("trAIcker.board");
    D(true);
    window.scrollTo(0, 0);
  }
  const variants = (choices[n] || []).map(([title, text], option) => {
    if (n === 1 && option === 0)
      text =
        "Аналитик Роман и разработчик Павел смогут разобрать оба расчёта через " +
        (res.trained ? "2 часа." : "5 часов.");
    if (n === 2 && option === 0)
      text = res.trained
        ? "Никита уже разбирался в расчёте скидки и сможет взять на себя 2 ч работы Тимура."
        : "Чтобы освободить Тимура, Артёму придётся на 6 ч отложить работу над журналом операций.";
    if (n === 3 && option === 0)
      text =
        "Вера сохранит цену каждого товара после скидки. " +
        (res.trained
          ? "Никита поможет Павлу сверить суммы с чеком."
          : "Павлу придётся сверить обе суммы с чеком.");
    return [title, text];
  });
  if (decision && !done)
    return (
      <>
        <div className="boardhead">
          <button
            className="textbtn"
            onClick={() => {
              sessionStorage.setItem("trAIcker.board", stepKey(run));
              D(false);
              window.scrollTo(0, 0);
            }}
          >
            <ArrowLeft size={18} /> К доске
          </button>
          <b>
            BF-100 · Чёрная пятница · шаг {n + 1} из {total}
          </b>
          <button onClick={() => detail(n + 1)}>
            Матрица и роли <Layers size={18} />
          </button>
        </div>
        <div className="workspace">
          <section className="decision" data-step={n + 1}>
            <div className="kicker red">
              BF-{101 + actual} · {names[n]}
            </div>
            <h2 aria-live="polite">{questions[n]}</h2>
            <DecisionOwner d={d} index={n} Avatar={Avatar} />
            <p>{prompt[n]}</p>
            {variants.map(([a, b], i) => (
              <button
                key={i}
                className={"choice " + (selected === i ? "chosen" : "")}
                aria-pressed={selected === i}
                onClick={() => {
                  sessionStorage.setItem(stepKey(run), String(i));
                  S(i);
                }}
              >
                <span className="letter">{"АБ"[i]}</span>
                <span>
                  <b>{a}</b>
                  <small>{b}</small>
                </span>
                {selected === i ? <Check /> : <ArrowRight />}
              </button>
            ))}
            <div className="commit">
              <div
                className="voteStrip"
                aria-label={"Принятые решения жюри — " + letters(p)}
              >
                {Array.from({ length: total }, (_, i) => (
                  <span
                    key={i}
                    className={i < n ? "voted" : i === n ? "voting" : ""}
                  >
                    {i < n ? "АБ"[+p[i]] : i + 1}
                  </span>
                ))}
              </div>
              <button
                className="primary"
                disabled={selected < 0}
                onClick={() => act("step", selected)}
              >
                {n === total - 1
                  ? "Подтвердить выпуск"
                  : "Подтвердить и продолжить"}{" "}
                <ArrowRight size={18} />
              </button>
            </div>
          </section>
          <aside>
            <div className="spread">
              <b>Прошло {elapsed} из 80 ч</b>
              <span className="caseCaption">Учебный кейс</span>
            </div>
            <div className="meter">
              <div style={{ width: Math.min(100, elapsed * 1.25) + "%" }} />
            </div>
            {n > 0 && (
              <div className="lastChoice">
                <CheckCircle2 size={18} />
                <span>Прошлый шаг · {choices[n - 1][+p[n - 1]][0]}</span>
              </div>
            )}
            <button
              type="button"
              className="completedStage"
              onClick={() => detail(n)}
            >
              <span>
                <b>
                  {plan[n].label} · {h(consequence.hours)}
                </b>
                <small>
                  {Object.keys(consequence.staff).length} чел. ·{" "}
                  {consequence.work} чел.-ч
                </small>
              </span>
              <span>
                {cash(consequence.cost)} <ChevronRight size={17} />
              </span>
            </button>
            <WorkTrace stage={n} run={run} d={d} Avatar={Avatar} compact />
            {n === 4 && (
              <div className="receiptLine">
                <ReceiptText size={19} /> По чеку 480 ₽ + 320 ₽ = 800 ₽
              </div>
            )}
          </aside>
        </div>
      </>
    );
  return (
    <>
      <div className="heading boardtitle">
        <div>
          <div className="kicker">Маркетплейс / BF-100</div>
          <h1>Чёрная пятница</h1>
        </div>
        <div className="line">
          <button className="muted" onClick={() => go(1)}>
            <div className="stack">
              {[2, 5, 0].map((i) => (
                <Avatar key={i} i={i} size={34} />
              ))}
            </div>
            19 сотрудников
          </button>
          <button className="muted" onClick={() => go(2)}>
            <Bot />4 ИИ-агента
          </button>
          {run && (
            <button
              className="secondary"
              title="Вернуться к задачам спринта"
              onClick={() => open(null)}
            >
              <ArrowLeft size={18} /> К спринту
            </button>
          )}
        </div>
      </div>
      <div className="briefing">
        <div>
          <div className="kicker">
            {done
              ? "Итоги · " + letters(p)
              : step +
                " · " +
                (n + 1) +
                " / " +
                total +
                " · BF-" +
                (101 + actual)}
          </div>
          <h2>
            {done
              ? elapsed > 80
                ? "Опоздали на " + h(elapsed - 80)
                : "Акцию запустили за " + h(elapsed)
              : questions[n]}
          </h2>
          <p>
            {done
              ? "Команда завершила " +
                finished +
                " из " +
                cards.length +
                " задач. В аналитике можно сравнить решения жюри с планом trAIcker и работой без ИИ."
              : consequence.reason}
          </p>
        </div>
        <div className="next">
          {run && (
            <b>
              {elapsed} / 80 ч ·{" "}
              {cash(
                done
                  ? res.cost
                  : res.rows.slice(0, n + 1).reduce((s, x) => s + x.cost, 0),
              )}
            </b>
          )}
          <button className="primary" onClick={() => (done ? go(4) : decide())}>
            {done ? "Открыть аналитику" : "Продолжить разбор"}
            <ArrowRight size={19} />
          </button>
          <button
            className="darklink"
            onClick={() =>
              M({
                title: "Условия выпуска",
                body: (
                  <>
                    <p>
                      До начала распродажи нужно за 80 рабочих часов открыть
                      скидку 20% всем покупателям. В заказе на 1 000 ₽ два
                      товара. Вместо 600 и 400 ₽ покупатель заплатит 480 и 320
                      ₽.
                    </p>
                    <p>
                      Продавец покрывает 150 ₽ из 200 ₽ скидки. Команде нужно
                      согласовать оставшиеся 50 ₽, проверить выплаты и
                      убедиться, что за каждый товар вернут его цену со скидкой.
                    </p>
                    <p>
                      Жюри выбирает исполнителей, способ проверки, расчёт
                      возврата и порядок запуска. Срок и затраты зависят от этих
                      решений. Все оценки в кейсе условны.
                    </p>
                  </>
                ),
              })
            }
          >
            Условия выпуска <ArrowUpRight size={17} />
          </button>
        </div>
      </div>
      {run && !done && (
        <button className="handoff" onClick={() => detail(n)}>
          <CheckCircle2 size={20} />
          <b>
            {plan[n].label} · {h(consequence.hours)}
          </b>
          <span>
            {n === 4
              ? "При повторной проверке вернули 320 ₽. Ошибка в 80 ₽ устранена."
              : n === 2 && p[1] === "0"
                ? "Алина согласовала доплату из бюджета маркетплейса. Продавец получит 850 ₽."
                : aiName(run.events[n].role) + " · " + run.events[n].text}
          </span>
          <ChevronRight size={17} />
        </button>
      )}
      <div className="tools caseTools">
        <h3>Доска задач</h3>
        <span>
          Готово {finished} из {cards.length}
        </span>
        <button
          className={
            "dropCase" + (drag ? " isDragging" : "") + (hover ? " isOver" : "")
          }
          aria-label="Разбор задачи"
          title="Перетащите карточку сюда или выберите задачу из списка"
          onClick={pick}
          onDragOver={(e) => {
            if (!drag) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = "copy";
            hovering(true);
          }}
          onDragLeave={() => hovering(false)}
          onDrop={(e) => {
            e.preventDefault();
            const t = visible.find(
              (t) =>
                t.key === drag && e.dataTransfer.getData("text/plain") === drag,
            );
            clearDrag();
            if (t) inspect(t);
          }}
        >
          <ScanSearch size={20} />
          {hover
            ? "Отпустите для разбора"
            : drag
              ? "Перетащите сюда"
              : "Разбор задачи"}
        </button>
        <input
          type="search"
          placeholder="Поиск по задачам"
          value={filter}
          onChange={(e) => F(e.target.value)}
        />
        <select
          aria-label="Исполнитель"
          value={owner}
          onChange={(e) => O(+e.target.value)}
        >
          <option value="-1">Все исполнители</option>
          {d.people.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
        {run && (
          <button
            className="secondary"
            onClick={() => card({ title: "", owner: 0, status: 0 })}
          >
            + Задача
          </button>
        )}
      </div>
      <div
        className={
          "kanban" + (done && finished === cards.length ? " shipped" : "")
        }
      >
        {columns.map((name, i) => {
          const items = visible
            .filter((c) => c.statusNow === i)
            .sort((a, b) =>
              i === 3
                ? done && finished === cards.length
                  ? (a.stage ?? 99) - (b.stage ?? 99)
                  : b.stage - a.stage
                : Number(b.key === "BF-" + (101 + actual)) -
                  Number(a.key === "BF-" + (101 + actual)),
            );
          return (
            <div className={"lane lane" + i} key={i}>
              <div className="laneTitle">
                <i />
                {name} <span>{items.length}</span>
              </div>
              {items.map((c) => (
                <button
                  className={
                    "ticketcard " +
                    (!done && c.key === "BF-" + (101 + (run ? actual : 0))
                      ? "focuscard"
                      : "")
                  }
                  key={c.key}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = "copy";
                    e.dataTransfer.setData("text/plain", c.key);
                    dragging(c.key);
                  }}
                  onDragEnd={clearDrag}
                  onClick={() => card(c)}
                >
                  <div className="spread">
                    <small className="cardGrip">
                      <GripVertical size={16} />
                      {c.key}
                    </small>
                    {plan[c.stage]?.agent != null && (
                      <span>
                        <Bot size={16} /> {aiName(plan[c.stage].agent)}
                      </span>
                    )}
                  </div>
                  <b>{c.title}</b>
                  <div className="line">
                    <Avatar i={c.owner} size={28} />
                    {d.people[c.owner].name}
                  </div>
                  {c.note && <small className="note">{c.note}</small>}
                </button>
              ))}
              {!items.length && <div className="placeholder">Нет задач</div>}
            </div>
          );
        })}
      </div>
      {n > 0 && (
        <footer>
          <button onClick={() => act("replay", n - 1)}>
            <RotateCcw size={17} /> Переиграть последний шаг
          </button>
          <button onClick={() => go(3)}>
            История <ArrowRight size={16} />
          </button>
        </footer>
      )}
    </>
  );
}

const tones = [
  "#4a64bc",
  "#008275",
  "#c56a11",
  "#7754ae",
  "#c33c59",
  "#46566a",
];
function Charts({ cols, labels, choose }) {
  const [manual, a, c] = cols,
    peak = Math.max(80, ...cols.map((x) => x.hours));
  const [metric, H] = useState("hours");
  const bound = Math.max(
    ...cols.map((x) => x[metric]),
    metric === "hours" ? 80 : 0,
  );
  const fmt = metric === "cost" ? cash : h;
  return (
    <section className="chart">
      <div className="spread">
        <h3>
          {metric === "hours"
            ? "Срок до полного запуска"
            : metric === "cost"
              ? "Стоимость запуска"
              : "Трудозатраты команды"}
        </h3>
        <div className="switch">
          {["Срок", "Рубли", "Труд"].map((l, i) => (
            <button
              key={i}
              className={
                metric === ["hours", "cost", "work"][i] ? "picked" : ""
              }
              onClick={() => H(["hours", "cost", "work"][i])}
            >
              {l}
            </button>
          ))}
        </div>
      </div>
      {cols.map((x, j) => (
        <div className="timeline" key={j}>
          <b>{labels[j]}</b>
          <div className="track">
            {x.rows.map((v, i) => (
              <button
                aria-label={
                  labels[j] + " · " + v.title + " · " + fmt(v[metric])
                }
                key={i}
                title={v.title + " · " + fmt(v[metric])}
                onClick={() => choose(i)}
                style={{
                  width: (100 * v[metric]) / bound + "%",
                  background: tones[i],
                }}
              >
                {metric === "hours" && v.hours > 8 ? v.hours : ""}
              </button>
            ))}
            {metric === "hours" && <i style={{ left: 8000 / peak + "%" }} />}
          </div>
          <b>{fmt(x[metric])}</b>
        </div>
      ))}
      <div className="keys">
        {a.rows.map((v, i) => (
          <button key={i} onClick={() => choose(i)}>
            <i style={{ background: tones[i] }} />
            {v.title}
          </button>
        ))}
      </div>
      <small>
        {metric === "hours" ? "Пунктир — срок 80 ч. " : ""}Нажмите на этап,
        чтобы увидеть расчёт.
      </small>
    </section>
  );
}
function Explore({ a, b, c, people, titles, choose }) {
  const saved = a.rows.map((r, i) => b.rows[i].cost - r.cost),
    max = Math.max(...saved.map(Math.abs), 1);
  const peopleLoad = people
    .map((p, i) => ({ ...p, hours: a.loads[i], manual: b.loads[i] }))
    .sort((x, y) => y.hours / y.capacity - x.hours / x.capacity);
  const [all, F] = useState(false);
  const cap =
    100 / Math.max(1.15, ...peopleLoad.map((x) => x.hours / x.capacity));
  return (
    <>
      <div className="twins">
        <section>
          <h3>Экономия по этапам</h3>
          <small>
            Сравнение с работой без ИИ. Красным отмечены дополнительные расходы.
          </small>
          {a.rows.map((r, i) => (
            <button className="savings" key={i} onClick={() => choose(i)}>
              <span>{r.title}</span>
              <div>
                <i
                  style={{
                    width: (100 * Math.abs(saved[i])) / max + "%",
                    background: saved[i] < 0 ? "#d0002c" : "#008275",
                  }}
                />
              </div>
              <b>{cash(saved[i])}</b>
            </button>
          ))}
          <p>Итого {cash(b.cost - a.cost)} при том же объёме работ.</p>
        </section>
        <section>
          <h3>На что ушло время</h3>
          <small>Рабочие часы до полного запуска</small>
          {[b, a, c].map((x, i) => (
            <div className="timecost" key={i}>
              <div className="spread">
                <b>{titles[i]}</b>
                <span>{h(x.hours)}</span>
              </div>
              <div className="track">
                {[x.hours - x.wait - x.fix, x.wait, x.fix].map((v, j) => (
                  <span
                    key={j}
                    style={{
                      width:
                        (100 * v) / Math.max(a.hours, b.hours, c.hours) + "%",
                      background: ["#48586e", "#e29a37", "#b13d60"][j],
                    }}
                  >
                    {v}
                  </span>
                ))}
              </div>
            </div>
          ))}
          <div className="keys">
            {["Работа", "Ожидание", "Исправления"].map((s, i) => (
              <span key={i}>
                <i
                  style={{ background: ["#48586e", "#e29a37", "#b13d60"][i] }}
                />
                {s}
              </span>
            ))}
          </div>
        </section>
      </div>
      <section className="below">
        <h3>Нагрузка сотрудников</h3>
        <small>
          Пунктир — часы, выделенные на проект. Красный участок — перегрузка.
        </small>
        {peopleLoad.slice(0, all ? 19 : 5).map((x) => (
          <div className="loadline" key={x.id}>
            <Avatar i={x.id} size={30} />
            <span>{x.name}</span>
            <div className="track">
              <span
                style={{
                  width: Math.min(cap, (x.hours * cap) / x.capacity) + "%",
                  background: "#4963ab",
                }}
              />
              <span
                style={{
                  width: Math.max(0, (x.hours * cap) / x.capacity - cap) + "%",
                  background: "#dc0028",
                }}
              />
              <i style={{ left: cap + "%" }} />
            </div>
            <b>
              {x.hours} / {x.capacity} ч
            </b>
          </div>
        ))}
        <button className="textbtn" onClick={() => F(!all)}>
          {all ? "Свернуть" : "Все 19 сотрудников"} <ChevronRight size={16} />
        </button>
      </section>
      <section>
        <h3>Как решения меняют сроки и затраты</h3>
        <div className="chain">
          {a.rows.slice(1, 1 + a.path.length).map((r, i) => (
            <button key={i} onClick={() => choose(i + 1)}>
              <small>
                {i + 1} · {r.title}
              </small>
              <b>{choices[i][+a.path[i]][0]}</b>
              <span>
                {h(r.hours)} · {cash(r.cost)}
              </span>
              <ArrowRight size={17} />
            </button>
          ))}
        </div>
        <p>
          {a.rows[1].reason} {a.rows[3].reason}
        </p>
      </section>
    </>
  );
}

function App() {
  const [data, set] = useState<any>(),
    [rawRun, R] = useState<any>(null),
    [price, changePrice] = useState(readRate),
    [tab, T] = useState(0),
    [comparison, preselect] = useState<string | null>(null),
    [modal, M] = useState<any>(null),
    [busy, B] = useState(""),
    [error, E] = useState(""),
    [full, F] = useState(false);
  useEffect(() => {
    fetch("/api/state")
      .then((x) => x.json())
      .then((data) => {
        set(data);
        const last = data.history.find((r) => r.id === localStorage.active);
        if (last) {
          R(last);
          if (last.result) T(4);
        } else localStorage.removeItem("active");
      })
      .catch(() => E("Нет соединения с сервером. Обновите страницу."));
    const toggle = () => F(!!document.fullscreenElement),
      key = (e: KeyboardEvent) => {
        if (e.key === "Escape") M(null);
      };
    document.addEventListener("fullscreenchange", toggle);
    window.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("fullscreenchange", toggle);
      window.removeEventListener("keydown", key);
    };
  }, []);
  const run = React.useMemo(() => priceRun(rawRun, price), [rawRun, price]);
  const d = React.useMemo(() => {
    if (!data) return null;
    const source = run && run.version !== 2 ? data : { ...data, ...data.v2 };
    const history = data.history.map((r) => priceRun(r, price));
    const results = Object.fromEntries(
      Object.entries(source.results).map(([key, res]) => [
        key,
        priceResult(res, run?.events || [], price),
      ]),
    );
    return { ...source, history, results, price, changePrice };
  }, [data, run, price]);
  if (!data) return <main>{error || "Открываем trAIcker…"}</main>;
  const p = run?.path || "",
    n = run ? p.length : -1,
    done = !!run?.result,
    plan = d.plans[p],
    res =
      run?.result || d.results[p.padEnd(run && run.version !== 2 ? 3 : 5, "0")],
    pos = done ? plan.length : n + 1;
  function open(r: any) {
    sessionStorage.removeItem("trAIcker.board");
    preselect(null);
    R(r);
    localStorage.active = r?.id || "";
    T(r?.result ? 4 : 0);
    M(null);
    E("");
    window.scrollTo(0, 0);
  }
  function act(op: string, val?: any) {
    if (busy) return;
    E("");
    B(op === "start" ? "Разбираем условия акции" : "Сохраняем решение");
    const ws = new WebSocket("ws://" + location.host + "/api/session");
    let received = false;
    ws.onopen = () =>
      ws.send(
        JSON.stringify({
          op,
          id: run?.id,
          path: p,
          choice: String(val),
          index: val,
        }),
      );
    ws.onmessage = (e) => {
      let v = JSON.parse(e.data);
      if (v.busy != null) {
        B(busyText[v.busy]);
        return;
      }
      received = true;
      B("");
      ws.close();
      if (v.error) {
        E(v.error);
        return;
      }
      const r = v.run;
      set({
        ...data,
        history: [r, ...data.history.filter((a) => a.id !== r.id)],
      });
      if (op === "step") sessionStorage.removeItem(stepKey(run));
      open(r);
    };
    ws.onclose = () => {
      if (!received) {
        B("");
        E(
          "Соединение прервано. Обновите страницу, чтобы восстановить прохождение.",
        );
      }
    };
  }
  const stages = res.rows.slice(0, pos),
    spent = stages.reduce((s, r) => s + r.hours, 0);
  const pages = ["Трекер", "Команда", "Агенты", "История", "Аналитика"];
  const icons = [Workflow, Users, Settings2, History, ChartNoAxesColumn];
  const person = (i: number) => (
    <span className="person">
      <Avatar i={i} />
      <span>
        {d.people[i].name}
        <small>{d.people[i].job}</small>
      </span>
    </span>
  );
  const complete = done ? run : null;
  const go = (i: number) => {
    preselect(null);
    T(i);
    M(null);
    E("");
    window.scrollTo(0, 0);
  };
  const detail = (i: number) =>
    M({
      title: plan[i].title,
      body: (
        <Detail
          {...{
            d,
            task: plan[i],
            person,
            row: i < pos ? res.rows[i] : null,
            run,
            stage: i,
          }}
        />
      ),
    });
  function report(r: any) {
    return (
      <Report
        key={r.id}
        {...{ r, d, open, go, comparison }}
        replay={(i) => {
          if (r.id === run?.id) act("replay", i);
          else open(r);
        }}
        current={r.id === run?.id}
      />
    );
  }
  return (
    <>
      <header>
        <div className="nav">
          <button aria-label="На главную" onClick={() => open(null)}>
            <img className="logo" src="/static/logo.png" />
          </button>
          <nav>
            {pages.map((t, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={i}
                  className={tab === i ? "active" : ""}
                  onClick={() => {
                    go(i);
                  }}
                >
                  <Icon size={19} />
                  {t}
                </button>
              );
            })}
          </nav>
          <button
            className="icon"
            title="На весь экран"
            onClick={() =>
              document.fullscreenElement
                ? document.exitFullscreen()
                : document.documentElement
                    .requestFullscreen()
                    .catch(() => E("Используйте полноэкранный режим браузера"))
            }
          >
            {full ? <Shrink /> : <Expand />}
          </button>
        </div>
      </header>
      <main>
        {error && (
          <button className="error" onClick={() => E("")}>
            {error} ×
          </button>
        )}
        {tab === 0 && !run && (
          <Sprint
            {...{ d, go, M, Avatar, ExtraCase }}
            update={(sprint) => set((old) => ({ ...old, sprint }))}
            start={() => act("start")}
          />
        )}
        {tab === 0 && run && (
          <Board
            key={run.id + p}
            {...{ d, run, plan, res, act, detail, M, go, open }}
            showReport={(path) => {
              go(4);
              preselect(path);
            }}
            save={async (card) => {
              const response = await fetch("/api/card", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ card, id: run.id, path: p }),
              });
              const v = await response.json();
              if (!response.ok) throw Error(v.detail);
              R(v);
              set({
                ...data,
                history: [v, ...data.history.filter((t) => t.id !== v.id)],
              });
              M(null);
            }}
          />
        )}
        {tab === 1 && (
          <>
            <Title
              name="Команда"
              sub="19 сотрудников · 7 ролей · учебные профили"
            />
            <Team {...{ d, stages, run, person, cash }} />
          </>
        )}
        {tab === 2 && (
          <>
            <Settings d={data} set={set} />
            <section>
              <h3>Расчёт стоимости Codex</h3>
              <CreditSetting price={price} change={changePrice} />
            </section>
          </>
        )}
        {tab === 3 && (
          <>
            <Title name="История" sub="Решения жюри и ответы агентов" />
            {!d.history.length && <Empty start={() => open(null)} />}
            {d.history.map((r) => (
              <section className="history" key={r.id}>
                <div>
                  <b>
                    {date(r)} · {letters(r.path)}
                  </b>
                  <small>
                    {r.parent ? "Переигрывание" : "Чёрная пятница"} ·{" "}
                    {r.result
                      ? h(r.result.hours) + " / " + cash(r.result.cost)
                      : "Решений " +
                        r.path.length +
                        " из " +
                        (r.version === 2 ? 5 : 3)}
                  </small>
                </div>
                <div className="line">
                  <button
                    className="secondary"
                    onClick={() =>
                      M({
                        title: "Журнал агентов",
                        body: <Journal r={r} d={{ ...data, price }} />,
                      })
                    }
                  >
                    Журнал
                  </button>
                  <button className="secondary" onClick={() => open(r)}>
                    {r.result ? "Итоги" : "Продолжить"} <ArrowRight />
                  </button>
                </div>
              </section>
            ))}
            {d.history.length > 0 && <ModelStats d={d} />}
          </>
        )}
        {tab === 4 &&
          (complete ? (
            report(complete)
          ) : (
            <>
              <Title name="Аналитика проекта" sub="Чёрная пятница" />
              <section>
                <p>
                  {run
                    ? "Завершено этапов — " +
                      stages.length +
                      " из " +
                      plan.length +
                      ". Выберите этап, чтобы посмотреть расчёт."
                    : "Для полного разбора перетащите «Чёрную пятницу» из спринта в область «Интерактивный разбор»."}
                </p>
                {stages.map((s, i) => (
                  <button className="savings" key={i} onClick={() => detail(i)}>
                    {s.title}
                    <b>{h(s.hours)}</b>
                    {cash(s.cost)}
                  </button>
                ))}
                <button className="secondary" onClick={() => open(run)}>
                  {run ? "Продолжить разбор" : "К спринту"}
                </button>{" "}
                <button className="secondary" onClick={() => go(3)}>
                  История
                </button>
              </section>
            </>
          ))}
      </main>
      {modal && (
        <div className="veil" onClick={() => M(null)}>
          <section
            role="dialog"
            className="modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="spread">
              <h2>{modal.title}</h2>
              <button
                className="icon"
                aria-label="Закрыть"
                onClick={() => M(null)}
              >
                <X />
              </button>
            </div>
            {modal.body}
          </section>
        </div>
      )}
      {busy && (
        <div className="veil">
          <section className="loading" role="status">
            <Loader2 className="spin" />
            {busy}…
          </section>
        </div>
      )}
    </>
  );
}
function Title({ name, sub }) {
  return (
    <div className="heading">
      <div>
        <div className="kicker">{sub}</div>
        <h1>{name}</h1>
      </div>
    </div>
  );
}
function Empty({ start }) {
  return (
    <section>
      <h2>Здесь появятся итоги прохождения</h2>
      <button className="primary" onClick={start}>
        К спринту <ArrowRight />
      </button>
    </section>
  );
}

function ReviewLoad({ d, run, stage }) {
  if (!run || stage !== run.path.length + 1 || stage > 5) return null;
  const guards = [
    [1, 5],
    [5, 5],
    [15, 15],
    [15, 15],
    [1, 1],
  ][stage - 1];
  const gate = [
    "Сверить доли продавца по каждому товару до сохранения формулы.",
    "Проверить выплату продавцу и отмену доплаты при возврате.",
    run.path.startsWith("11")
      ? "Лена проверит округление на каждой позиции до подсказки ИИ. В план включены ещё 2 чел.-ч."
      : "Сверить полный и частичный возвраты с чеком. При расхождении остановить выпуск.",
    "Повторно проверить обе позиции по отдельности.",
    "Разрешить запуск только после всех обязательных проверок.",
  ][stage - 1];
  return (
    <div className="reviewLoad">
      <b>Проверка до передачи результата</b>
      <p>{gate}</p>
      {guards.map((id, j) => {
        const path = (run.path + j).padEnd(run.version === 2 ? 5 : 3, "0");
        if (!path) return null;
        const stages = d.results[path].rows.slice(0, stage + 1);
        const used = stages.reduce((s, x) => s + (x.staff[id] || 0), 0);
        const left = d.people[id].capacity - used;
        return (
          <div key={j} className="spread">
            <span>
              {"АБ"[j]} · {d.people[id].name}
            </span>
            <b className={left < 0 ? "red" : ""}>
              {left < 0 ? "Сверх лимита " + -left : "Останется " + left} ч
            </b>
          </div>
        );
      })}
      <small>
        Остаток личного лимита после этапа с учётом всех задач сотрудника по
        акции.
      </small>
    </div>
  );
}
function Detail({ d, task: t, person, row, run, stage }) {
  const vote = stage > 0 && stage <= (run?.version === 2 ? 5 : 3);
  const pending = !row && vote;
  return (
    <>
      {vote && <DecisionOwner d={d} index={stage - 1} Avatar={Avatar} />}
      {row && <Cost row={row} d={d} cash={cash} />}
      {pending && stage === 1 ? (
        <Pairs d={d} person={person} />
      ) : pending && stage === 4 ? (
        <div className="twins assignment">
          {[
            [12, 15],
            [8, 15],
          ].map(([owner, review], j) => (
            <div key={owner}>
              <small>
                {"АБ"[j]} · {choices[stage - 1][j][0]}
              </small>
              {person(owner)}
              <small>
                {grade(owner)} · Проверяет {d.people[review].name}
              </small>
            </div>
          ))}
        </div>
      ) : (
        <div className="twins">
          <div>
            <small>Ответственный</small>
            {person(t.owner)}
          </div>
          <div>
            <small>
              {stage === 3 && run?.path[2] === "1"
                ? "Проверяет другие функции"
                : "Участвует в приёмке"}
            </small>
            {person(t.review)}
          </div>
        </div>
      )}
      {pending && <ReviewLoad d={d} run={run} stage={stage} />}
      {row && <WorkTrace stage={stage} run={run} d={d} Avatar={Avatar} />}
      <p>{t.desc}</p>
      <h3>Матрица операции</h3>
      <p>{t.rule}</p>
      <p>
        {pending && stage === 2 ? (
          <>
            ИИ-координатор подключится только при выборе Б.
            <br />
          </>
        ) : (
          t.agent != null && (
            <>
              {aiName(t.agent)}
              <br />
            </>
          )
        )}
        <b>{t.mode}</b> ·{" "}
        {
          {
            HAM: "Человек ведёт работу и сам принимает решение.",
            HITP: "Человек задаёт критерий или выполняет часть работы до следующего шага ИИ.",
            HIC: "Окончательное решение принимает ответственный за этап.",
            HOTL: "Человек проверяет выборку результатов агента и вмешивается при ошибке.",
          }[t.mode]
        }
      </p>
      <details>
        <summary>
          Насколько задача подходит для ИИ · {Math.round(t.affinity * 100)}%
        </summary>
        <p>
          AI Affinity — среднее пяти оценок от 0 до 1. Чем чаще повторяется
          задача и чем глубже нужно анализировать данные, тем выше балл.
          Неоднозначные условия, творческая работа и переговоры снижают его.
        </p>
        <p>Это условная оценка пригодности задачи для ИИ.</p>
        <code>
          ({t.features.slice(0, 2).join(" + ")} +{" "}
          {t.features
            .slice(2)
            .map((v) => "(1 − " + v + ")")
            .join(" + ")}
          ) / 5
        </code>
        <p>
          Отдельно оцениваем сложность ({t.risks[0]}), нагрузку ({t.risks[1]}) и
          этический риск ({t.risks[2]}). Эти оценки в формулу не входят.
        </p>
      </details>
      {row && <p>{row.reason}</p>}
    </>
  );
}
function Settings({ d, set }) {
  const [cfg, C] = useState<any>(d.profiles["Текущий"]),
    [name, N] = useState(""),
    [msg, S] = useState("");
  if (d.codex === false)
    return (
      <>
        <Title name="Агенты" sub="Локальный режим" />
        <section>
          <h3>Работа без Codex</h3>
          <p>
            В кейсе «Чёрная пятница» у каждой роли есть готовый ответ. Срок и
            затраты зависят от ваших решений, поэтому разбор доступен и без
            подключения к модели.
          </p>
          {d.roles.map((t, i) => (
            <div className="quote" key={i}>
              <b>{aiName(i)}</b>
              <p>{d.defaults.agents[i].instruction}</p>
            </div>
          ))}
        </section>
      </>
    );
  function update(v: any) {
    C({ ...cfg, ...v });
    S("");
  }
  function edit(i, a) {
    update({
      agents: cfg.agents.map((t, j) => (i === j ? { ...t, ...a } : t)),
    });
  }
  async function submit() {
    try {
      const req = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, settings: cfg }),
      });
      const data = await req.json();
      if (!req.ok) throw Error(data.detail);
      set({ ...d, profiles: data });
      S("Сохранено для новых запусков");
      N("");
    } catch (e) {
      S(e.message);
    }
  }
  return (
    <>
      <Title name="Агенты" sub="Codex CLI · настройки для новых прохождений" />
      <section className="controls line">
        <label>
          Режим
          <select
            value={+cfg.live}
            onChange={(e) => update({ live: !!+e.target.value })}
          >
            <option value="1">Codex + резерв</option>
            <option value="0">Без сети</option>
          </select>
        </label>
        <label>
          Ожидание, сек
          <input
            type="number"
            min="1"
            max="60"
            value={cfg.timeout}
            onChange={(e) => update({ timeout: +e.target.value })}
          />
        </label>
        <label>
          Загрузить профиль
          <select
            value="--"
            onChange={(e) => {
              C(d.profiles[e.target.value] || d.defaults);
              S("");
            }}
          >
            <option value="--" disabled>
              Выбрать
            </option>
            <option value="">По умолчанию</option>
            {Object.keys(d.profiles).map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label>
          Новый профиль
          <input
            placeholder="Название"
            value={name}
            onChange={(e) => N(e.target.value)}
          />
        </label>
        <button className="primary" onClick={submit}>
          Сохранить
        </button>
      </section>
      {msg && <p role="status">{msg}</p>}
      <div className="twins">
        {cfg.agents.map((a, i) => (
          <section key={i}>
            <div className="line">
              <Bot color="#dc0027" />
              <b>{aiName(i)}</b>
              <small>{i === 2 ? "По запросу" : ""}</small>
            </div>
            <div className="twins">
              <label>
                Модель
                <select
                  value={a.model}
                  onChange={(e) =>
                    edit(i, {
                      model: e.target.value,
                      effort: d.models[e.target.value][0],
                    })
                  }
                >
                  {Object.keys(d.models).map((m) => (
                    <option key={m} value={m}>
                      {m
                        .replace("gpt-", "GPT-")
                        .replace(
                          /-(\w+)$/,
                          (s, x) => " " + x[0].toUpperCase() + x.slice(1),
                        )}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Глубина рассуждения
                <select
                  value={a.effort}
                  onChange={(e) => edit(i, { effort: e.target.value })}
                >
                  {d.models[a.model]?.map((m) => (
                    <option value={m} key={m}>
                      {m[0].toUpperCase() + m.slice(1)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Инструкция
              <textarea
                maxLength={700}
                value={a.instruction}
                onChange={(e) => edit(i, { instruction: e.target.value })}
              />
            </label>
          </section>
        ))}
      </div>
    </>
  );
}
function Journal({ r, d }) {
  const group = r.version === 2 ? d.v2 : d;
  return (
    <>
      <p>
        trAIcker формирует запросы автоматически. Действия сотрудников описаны в
        сценарии, а источник каждого ответа указан под ним.
      </p>
      <UsageTotal run={r} price={d.price} />
      {r.events.map((e, i) => (
        <div key={e.id || i} className="journalRow">
          <h3>{group.plans[r.path][i].label}</h3>
          {i > 0 && i <= r.path.length && (
            <small>
              Роль жюри — {d.people[voters[i - 1]].name} ·{" "}
              {choices[i - 1][+r.path[i - 1]][0]}
            </small>
          )}
          <WorkTrace stage={i} run={r} d={d} Avatar={Avatar} />
          {e.role >= 0 && (
            <small>
              {e.source === "codex" ? "Codex" : "Готовый ответ · " + e.reason}
              {e.model && " / " + e.model + " · " + e.effort} · {e.seconds} с
            </small>
          )}
          <UsageLine event={e} price={d.price} />
        </div>
      ))}
    </>
  );
}
function ModelStats({ d }) {
  const seen = new Set(),
    stats: any = {};
  for (const r of d.history)
    for (const e of r.events) {
      if (e.source !== "codex" || seen.has(e.id)) continue;
      seen.add(e.id);
      const key = aiName(e.role) + " / " + e.model + " / " + e.effort;
      const x = (stats[key] ??= { n: 0, sec: 0, output: 0 });
      x.n++;
      x.sec += e.seconds;
      x.output += e.tokens?.output_tokens || 0;
    }
  return (
    <section>
      <UsageTotal
        run={{ events: d.history.flatMap((r) => r.events) }}
        price={d.price}
        all
      />
      <h3>Ответы Codex по моделям</h3>
      <small>
        Среднее ожидание и сумма выходных токенов. Повторно открытые ответы не
        учитываются.
      </small>
      {Object.entries(stats).map(([k, x]: [string, any]) => (
        <p key={k}>
          {k} · {x.n} выз. · {(x.sec / x.n).toFixed(2)} с · {x.output} ток.
        </p>
      ))}
      {!seen.size && <p>Запросов к Codex пока нет.</p>}
    </section>
  );
}
function About() {
  return (
    <>
      <h3>Как читать сравнение</h3>
      <p>
        «Без ИИ» — базовая оценка той же задачи для команды из 19 человек.
        «Жюри» — результат ваших решений. В колонке «trAIcker» показан итог
        подбора после голосования. Если подходящего плана нет, для сравнения
        сохраняем ваш вариант.
      </p>
      <p>
        В примере используются условные часы, ставки и оценки качества. Они не
        основаны на данных MWS. Агенты готовят подсказки, а расчёт меняется от
        решений жюри.
      </p>
      <h3>Почему срок и трудозатраты отличаются</h3>
      <p>
        Если два сотрудника работают одновременно по часу, проходит час, а
        оплачиваются два человеко-часа. Время ожидания и исправлений уже входит
        в срок. «Перегрузка» суммирует часы сверх личного лимита каждого
        участника.
      </p>
      <p>
        Стоимость работы складывается из часов каждого сотрудника по его ставке
        и расчётного эквивалента токенов Codex. Подготовка, проверки и
        исправления входят в часы сотрудников. В альтернативных вариантах
        используем расход тех же ролей из этого прохождения. Если роль не
        вызывали, цену её запроса узнать нельзя. Такой запрос в смету не
        включаем.
      </p>
      <h3>Как оцениваем качество</h3>
      <p>
        Сервер проверяет, совпадают ли суммы с ожидаемыми после исправлений.
        Отдельно оцениваем, сколько работ приняли сразу. Для сравнения сценариев
        взяли 20 условных работ. Каждая отправленная на доработку снижает
        приёмку на 5 процентных пунктов.
      </p>
    </>
  );
}
const vs = (v: number, unit: string) =>
  Math.abs(v) < 1e-8
    ? "Без изменений"
    : (v > 0 ? "+" : "−") +
      Math.abs(v).toLocaleString("ru-RU", {
        maximumFractionDigits: unit === "₽" ? 2 : 3,
      }) +
      " " +
      unit;
function impactHeading(a: Outcome, x: Outcome) {
  if (x.path === a.path) return "Сейчас выбран вариант жюри";
  if (x.hours > 80) return "Опоздание на " + h(x.hours - 80);
  if (x.first < a.first) return "Больше возвратов на доработку";
  if (x.over > a.over) return "Растёт перегрузка команды";
  if (x.exposure !== a.exposure) return "Меняется охват первого запуска";
  if (x.cost < a.cost) return "Можно сэкономить " + cash(a.cost - x.cost);
  if (x.cost > a.cost) return "Нужна доплата " + cash(x.cost - a.cost);
  if (a.hours > 80) return "Можно успеть к запуску";
  if (x.hours < a.hours) return "Можно выиграть " + h(a.hours - x.hours);
  return x.cost === a.cost
    ? "Затраты совпадают"
    : "Дополнительные затраты " + cash(x.cost - a.cost);
}
const stepLabels = [
  "Исполнитель",
  "Согласование",
  "Проверка",
  "Возврат",
  "Запуск",
];
const toggles = [
  ["Павел", "Никита"],
  ["Роман и Павел", "Координатор"],
  ["Лена и Тимур", "Только Лена"],
  ["По чеку", "По дате заказа"],
  ["Все сразу", "Сначала 10%"],
];
function changeLabel(a: Outcome, x: Outcome) {
  const changes = Array.from(x.path).flatMap((b, i) =>
    b === a.path[i] ? [] : [choices[i][+b][0]],
  );
  return changes.join(" · ");
}
function impactText(a: Outcome, x: Outcome) {
  const parts = [];
  if (x.cost !== a.cost)
    parts.push(
      (x.cost < a.cost ? "Дешевле на " : "Дороже на ") +
        cash(Math.abs(x.cost - a.cost)),
    );
  if (x.hours !== a.hours)
    parts.push(
      (x.hours < a.hours ? "быстрее на " : "дольше на ") +
        h(Math.abs(x.hours - a.hours)),
    );
  if (x.first !== a.first)
    parts.push("приёмка " + a.first + "% → " + x.first + "%");
  if (x.over !== a.over)
    parts.push("перегрузка " + h(a.over) + " → " + h(x.over));
  if (x.exposure !== a.exposure)
    parts.push("охват на старте " + a.exposure + "% → " + x.exposure + "%");
  return parts.join(" · ");
}
function ExplainDelta({ r, a, x, people }) {
  const i = r.phase,
    from = a.rows[i];
  const who = people
    .map((person) => ({
      ...person,
      from: from.staff[person.id] || 0,
      to: r.staff[person.id] || 0,
    }))
    .filter((p) => p.from !== p.to);
  const staffCost = r.labor - from.labor,
    aiCost = r.ai - from.ai;
  const why = [
    "",
    x.trained
      ? "Пока Никита рассчитывает скидку, Павел продолжает работу над возвратами."
      : "Павел рассчитывает скидку и только потом возвращается к работе над возвратами.",
    x.path[1] === a.path[1]
      ? x.trained
        ? "Павел раньше освободится для согласования, потому что расчёт возьмёт Никита."
        : "Согласование начнётся позже, поскольку обе задачи возьмёт Павел."
      : x.path[1] === "1"
        ? "Координатор найдёт затронутые расчёты. Павлу понадобится час на сверку вместо четырёх, но исправление округления займёт ещё 2 ч."
        : "Павел потратит на сверку с Романом 4 ч вместо одного, зато время на исправления сократится с 2 ч до часа.",
    (a.queue === x.queue
      ? ""
      : "На проверку понадобится " +
        h(x.queue) +
        " вместо " +
        h(a.queue) +
        ". ") +
      (x.path[2] === "1"
        ? "Лена проверит всё сама."
        : "Лена и Тимур разделят проверки поровну. " +
          (x.trained
            ? "Никита возьмёт на себя 2 ч работы Тимура."
            : "Артём потратит 6 ч на подмену Тимура.")),
    r.reason,
    r.reason,
  ];
  return (
    <>
      <small>{x.path.length === 5 ? why[i] : r.reason}</small>
      <small>
        Срок {h(from.hours)} → {h(r.hours)}, ожидание {h(from.wait)} →{" "}
        {h(r.wait)}, исправления {h(from.fix)} → {h(r.fix)}.
      </small>
      <details className="bill">
        <summary>Из чего сложилась сумма</summary>
        {who.map((p) => (
          <div key={p.id}>
            <span>
              {p.name} · ({p.to} − {p.from}) ч × {cash(p.rate)}/ч
            </span>
            <b>{vs((p.to - p.from) * p.rate, "₽")}</b>
          </div>
        ))}
        <div>
          <span>Часы сотрудников по ставкам</span>
          <b>{vs(staffCost, "₽")}</b>
        </div>
        <div>
          <span>
            Codex · {from.calls} → {r.calls} ответов с данными о токенах
          </span>
          <b>{vs(aiCost, "₽")}</b>
        </div>
        <div>
          <span>Итого по этапу</span>
          <b>{vs(r.dc, "₽")}</b>
        </div>
      </details>
    </>
  );
}

function WhatIf({
  a,
  d,
  replay,
  initial,
}: {
  a: Outcome;
  d: any;
  replay: (i: number) => void;
  initial: string;
}) {
  const [candidate, select] = useState(initial);
  const x: Outcome = d.results[candidate],
    selection = optimize<Outcome>(a, d.results),
    target = selection.plan;
  const changes = Array.from(candidate)
    .map((bit, i) => (bit === a.path[i] ? -1 : i))
    .filter((i) => i >= 0);
  const rows = x.rows
    .map((r, i) => ({
      ...r,
      phase: i,
      dc: r.cost - a.rows[i].cost,
      dt: r.hours - a.rows[i].hours,
      dw: r.wait - a.rows[i].wait,
      df: r.fix - a.rows[i].fix,
    }))
    .filter((r) => r.dc || r.dt || r.dw || r.df);
  const peak = Math.max(1, ...rows.map((r) => Math.abs(r.dc)));
  const eligible = comparable(a, x) && x.cost <= a.cost;
  const metrics = [
    ["Затраты", cash(a.cost), cash(x.cost), vs(x.cost - a.cost, "₽")],
    ["Срок", h(a.hours), h(x.hours), vs(x.hours - a.hours, "ч")],
    [
      "Принято с первого раза",
      a.first + "%",
      x.first + "%",
      vs(x.first - a.first, "п. п."),
    ],
    ["Перегрузка", h(a.over), h(x.over), vs(x.over - a.over, "ч")],
    ["Ожидание", h(a.wait), h(x.wait), vs(x.wait - a.wait, "ч")],
    ["Доработка", h(a.fix), h(x.fix), vs(x.fix - a.fix, "ч")],
  ];
  if (a.exposure)
    metrics.push([
      "Охват при старте",
      a.exposure + "%",
      x.exposure + "%",
      vs(x.exposure - a.exposure, "п. п."),
    ]);
  return (
    <>
      <div className="lab">
        <section>
          <div className="spread">
            <h3>Что изменить</h3>
            <button className="textbtn" onClick={() => select(a.path)}>
              <RotateCcw size={15} /> Сбросить
            </button>
          </div>
          <small>
            Меняйте решения по одному или вместе. Исходный результат сохранится.
          </small>
          {Array.from(candidate).map((bit, i) => (
            <div className="questionrow" key={i}>
              <b>
                {i + 1}. {stepLabels[i]}
              </b>
              <div>
                {toggles[i].map((t, j) => (
                  <button
                    key={j}
                    className={+bit === j ? "checked" : ""}
                    aria-pressed={+bit === j}
                    onClick={() =>
                      select(candidate.slice(0, i) + j + candidate.slice(i + 1))
                    }
                  >
                    {t}
                    {+a.path[i] === j && <span title="Выбор жюри">●</span>}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <div className="spread">
            <small>● Выбор жюри</small>
            <button className="textbtn" onClick={() => select(target.path)}>
              {selection.feasible ? "План trAIcker" : "Выбор жюри"}{" "}
              <ArrowRight size={16} />
            </button>
          </div>
        </section>
        <section className="impactTable">
          <div className="kicker">
            {letters(candidate)} ·{" "}
            {selection.feasible && candidate === target.path
              ? "План trAIcker"
              : "Сравнение с жюри"}
          </div>
          <h3>{impactHeading(a, x)}</h3>
          <table>
            <thead>
              <tr>
                <th>Показатель</th>
                <th>Жюри</th>
                <th>Новый вариант</th>
                <th>Разница</th>
              </tr>
            </thead>
            <tbody>
              {metrics.map((line, i) => (
                <tr key={i}>
                  {line.map((v, j) => (
                    <td key={j}>{v}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <small>
            {eligible
              ? "Команда уложится в 80 ч при том же начальном охвате. Нагрузка сверх плана и число возвратов на доработку не увеличатся."
              : [
                  x.hours > 80
                    ? "Срок превышен на " + h(x.hours - 80) + "."
                    : "",
                  x.first < a.first ? "Понадобится больше доработок." : "",
                  x.over > a.over
                    ? "У сотрудников больше часов сверх плана."
                    : "",
                  x.exposure !== a.exposure
                    ? "Охват при старте изменился."
                    : "",
                  x.cost > a.cost ? "Расходы превышают смету жюри." : "",
                  !x.ready ? "Выпуск заблокирован." : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
          </small>
        </section>
      </div>
      {changes.length > 0 && (
        <section className="below effects">
          <div className="spread">
            <h3>Что изменится по этапам</h3>
            <button className="secondary" onClick={() => replay(changes[0])}>
              <GitBranch size={18} />
              Переиграть с шага {changes[0] + 1}
            </button>
          </div>
          <p className="explain">
            Все изменения показаны относительно выбора жюри. Сумма со знаком
            минус означает экономию.
          </p>
          {rows.map((r) => (
            <div key={r.title} className="effectrow">
              <div>
                <b>{r.title}</b>
                <ExplainDelta {...{ r, a, x, people: d.people }} />
              </div>
              <div className="effectbar">
                <i
                  style={{
                    width: (Math.abs(r.dc) * 50) / peak + "%",
                    left: (r.dc < 0 ? 50 + (r.dc * 50) / peak : 50) + "%",
                    background: r.dc < 0 ? "#008275" : "#c44c23",
                  }}
                />
              </div>
              <div>
                <b>{vs(r.dc, "₽")}</b>
                <small>{vs(r.dt, "ч")}</small>
              </div>
            </div>
          ))}
        </section>
      )}
    </>
  );
}

function planReason(c, i) {
  const alt = c.path[i] === "1";
  switch (i) {
    case 0:
      return alt
        ? "Никита рассчитывает скидку параллельно с работой Павла над возвратами. Павел проверяет формулу."
        : "Павел готовит расчёт, Илья проверяет формулу. Этот вариант не требует исправления округления на этапе разработки.";
    case 1:
      return alt
        ? "Координатор сокращает время Павла на сверку с 4 ч до 1 ч. В расчёт входят и дальнейшие проверки."
        : "Роман и Павел сверяют условия сами. На согласовании меньше исправлений.";
    case 2:
      return alt
        ? "Лена проверяет оба возврата за " +
            h(c.queue) +
            ". Тимуру не нужна подмена."
        : "Лена и Тимур проверяют возвраты параллельно. На подмену Тимура уходит " +
            (c.trained ? "2 ч работы Никиты." : "6 ч работы Артёма.");
    case 3:
      return alt
        ? "Марк берёт условия из архива на дату заказа. На исправление отведено " +
            h(c.rows[4].hours) +
            "."
        : "Вера сохраняет цену по чеку. На сверку Павлу нужно " +
            (c.trained ? "4 ч с помощью Никиты." : "9 ч.");
    case 4:
      return (
        "В момент запуска скидка доступна " +
        c.exposure +
        "% покупателей. На выпуск нужно " +
        h(c.rows[5].hours) +
        "."
      );
  }
}

function Report({ r, d, open, go, replay, current, comparison }) {
  const [v, V] = useState(defaults),
    [mode, setMode] = useState(0);
  const [page, P] = useState(comparison ? 7 : 0),
    [idx, I] = useState(0);
  useEffect(() => {
    document.documentElement.scrollTop = 0;
  }, [page]);
  const a = r.result,
    b = d.results.manual,
    p = r.path;
  const search = optimize<any>(a, d.results);
  const c = search.plan;
  const { feasible, matched } = search;
  const [alternate, A] = useState<string | null>(comparison || null);
  const alternative = alternate ?? c.path;
  function compare(path: string) {
    A(path);
    P(7);
  }
  const cols = [b, a, c],
    titles = ["Без ИИ", "Жюри", feasible ? "trAIcker" : "Без замены"];
  const steps = names.slice(0, p.length);
  const alts = steps.map(
    (_, i) => d.results[p.slice(0, i) + (1 - Number(p[i])) + p.slice(i + 1)],
  );
  const order = steps
    .map((_, i) => i)
    .sort(
      (x, y) =>
        Math.abs(a.cost - alts[y].cost) - Math.abs(a.cost - alts[x].cost),
    );
  const choose = (i) => {
    I(i);
    P(1);
  };
  const old = d.history.find((t) => t.id === r.parent)?.result;
  return (
    <>
      <div className="heading">
        <div>
          <div className="kicker">
            Решения жюри &nbsp; / &nbsp; {letters(p)}
          </div>
          <h1>
            {!a.ready
              ? "Выпуск заблокирован"
              : a.hours <= 80
                ? "Успели к распродаже"
                : "Задержка на " + h(a.hours - 80)}
          </h1>
        </div>
        <button className="secondary" onClick={() => go(0)}>
          К доске
        </button>
        <button className="secondary" onClick={() => open(null)}>
          <RotateCcw size={18} /> Начать заново
        </button>
      </div>
      {old && (
        <div className="banner">
          Разница с первым вариантом &nbsp; {diff(a.hours - old.hours)} ·{" "}
          {diff(a.cost - old.cost, cash)} · перегрузка {diff(a.over - old.over)}
        </div>
      )}
      <div className="reportNav">
        {[
          [0, 1, 2, 7, 5, 3],
          r.version === 2 ? [6, 8, 11, 9, 10, 4] : [6, 8, 9, 10, 4],
        ].map((group, j) => (
          <div className="tabs" key={j}>
            <span className="kicker">{j ? "Анализ" : "Проект"}</span>
            {group.map((i) => (
              <button
                key={i}
                className={page === i ? "sel" : ""}
                aria-pressed={page === i}
                onClick={() => P(i)}
              >
                {
                  [
                    "Сравнение",
                    "По этапам",
                    "Решения и причины",
                    "Приёмка",
                    "Методика",
                    "Все варианты",
                    "Графики",
                    "Что изменить",
                    "Загрузка",
                    "Вклад ИИ",
                    "Окупаемость",
                    "Навыки и контроль",
                  ][i]
                }
              </button>
            ))}
          </div>
        ))}
      </div>
      {page === 11 && <SkillsReport {...{ r, d, choose, compare, Avatar }} />}
      {page === 8 && (
        <Heatmap
          titles={titles}
          cols={cols}
          people={d.people}
          avatar={(i) => <Avatar i={i} size={27} />}
        />
      )}
      {page === 9 && <AgentsView {...{ r, d, choose, compare }} />}
      {page === 10 && <Payback {...{ cols, v, V, mode, setMode, titles }} />}
      {page === 7 && <WhatIf {...{ a, d, replay, initial: alternative }} />}
      {page === 0 && (
        <>
          <div className="compareIntro">
            Результат жюри по сравнению с работой без ИИ
          </div>
          <div className="stats">
            {[
              ["Экономия по смете", cash(b.cost - a.cost)],
              ["Сокращение срока", h(b.hours - a.hours)],
              ["Освободилось", b.work - a.work + " чел.-ч"],
              [
                "Обязательные проверки",
                a.tests.filter((t) => t.ok).length + " из " + a.tests.length,
              ],
            ].map(([label, v]) => (
              <section key={label}>
                <small>{label}</small>
                <strong>{v}</strong>
              </section>
            ))}
          </div>
          <div className="report heroStats">
            <Charts {...{ cols, labels: titles, choose }} />
            <section
              className="insight verdict"
              data-plan={feasible ? c.path : ""}
              data-reviewed={search.count}
              data-status={
                !feasible ? "blocked" : matched ? "match" : "different"
              }
            >
              <div className="kicker">
                trAIcker · проверено {search.count} вариантов
              </div>
              <h3>
                {!feasible
                  ? "Нет плана в пределах 80 ч"
                  : matched
                    ? "Жюри выбрало оптимальный план"
                    : "Запуск за " + h(c.hours) + " из 80"}
              </h3>
              {feasible && (
                <>
                  <b className="planLetters">{letters(c.path)}</b>
                  <p>
                    {matched
                      ? "Запуск за " + h(c.hours) + ". "
                      : a.cost > c.cost
                        ? "На " +
                          cash(a.cost - c.cost) +
                          " дешевле плана жюри. "
                        : a.cost < c.cost
                          ? "На " +
                            cash(c.cost - a.cost) +
                            " дороже плана жюри. "
                          : "Затраты совпали. "}
                    {c.over
                      ? "Перегрузка — " + h(c.over)
                      : a.over
                        ? "Перегрузка снизилась с " + h(a.over) + " до нуля"
                        : "Без перегрузки"}
                    . С первого раза принято {c.first}% работ.
                    {c.exposure !== a.exposure
                      ? " Охват на старте — " +
                        c.exposure +
                        "% вместо " +
                        a.exposure +
                        "%."
                      : ""}
                  </p>
                </>
              )}
              <button className="primary" onClick={() => P(2)}>
                Разобрать решения <ArrowRight size={18} />
              </button>
            </section>
          </div>
          <p className="planNote">
            {feasible ? (
              <>
                Из {search.count} вариантов {search.valid} проходят все проверки
                и укладываются в 80 ч. В приоритете минимальная перегрузка,
                затем доля работ, принятых с первого раза. Если эти показатели
                совпадают, trAIcker выбирает самый дешёвый план.
              </>
            ) : (
              "Ни один вариант не выполнил все условия. В таблице сохранён выбор жюри."
            )}
          </p>
          <button
            className="diagnosis"
            onClick={() => (matched || !feasible ? P(5) : compare(c.path))}
          >
            <div>
              <b>
                {matched || !feasible
                  ? "Как прошёл отбор"
                  : "Что поменять · " + changeLabel(a, c)}
              </b>
              <span>
                {matched || !feasible
                  ? "Сравните сроки, затраты и причины исключения каждого варианта."
                  : "План trAIcker по сравнению с жюри · " + impactText(a, c)}
              </span>
            </div>
            <strong>
              {matched || !feasible ? "Все варианты" : "Что изменить"}{" "}
              <ArrowRight size={19} />
            </strong>
          </button>
          <div className="report below">
            <section>
              <table>
                <thead>
                  <tr>
                    <th>Показатель</th>
                    {titles.map((t) => (
                      <th key={t}>{t}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    "Срок",
                    "Стоимость",
                    "Трудозатраты",
                    "Ожидание",
                    "Исправления",
                    "Перегрузка",
                    "С первого раза",
                    "Codex, оценка",
                  ].map((k, i) => {
                    const key = [
                      "hours",
                      "cost",
                      "work",
                      "wait",
                      "fix",
                      "over",
                      "first",
                      "ai",
                    ][i];
                    return (
                      <tr key={k}>
                        <td>{k}</td>
                        {cols.map((x, j) => (
                          <td key={j}>
                            {i === 7
                              ? x.unknown || x.unobserved
                                ? smallRub(x.ai) + " *"
                                : smallRub(x.ai)
                              : i === 1
                                ? cash(x[key])
                                : i === 6
                                  ? x[key] + "%"
                                  : [2, 5].includes(i)
                                    ? x[key] + " чел.-ч"
                                    : h(x[key])}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <small>
                Часы и ставки заданы в кейсе. Для Codex берём токены из журнала.{" "}
                {cols.some((x) => x.unknown || x.unobserved) &&
                  "* Запросы без данных о расходе исключены."}
              </small>
            </section>
            <section className="insight">
              <div className="kicker">
                Какое решение сильнее всего меняет смету
              </div>
              <h3>{names[order[0]]}</h3>
              <p>{a.rows[order[0] + 1].reason}</p>
              <small>
                Если выбрать «{choices[order[0]][1 - Number(p[order[0]])][0]}»
              </small>
              <h2>
                {diff(alts[order[0]].cost - a.cost, cash)} ·{" "}
                {diff(alts[order[0]].hours - a.hours)}
              </h2>
              <button className="primary" onClick={() => P(6)}>
                Графики <ArrowRight size={19} />
              </button>
            </section>
          </div>
          <footer>
            Сроки и затраты рассчитаны для учебного кейса.
            <button onClick={() => P(4)}>
              Как считаем <Info size={16} />
            </button>
          </footer>
        </>
      )}
      {page === 6 && (
        <Explore {...{ a, b, c, titles, people: d.people, choose }} />
      )}
      {page === 1 && (
        <>
          <section>
            <div className="legend">
              {titles.map((t, j) => (
                <span key={t} className={"series s" + j}>
                  {t}
                </span>
              ))}
            </div>
            {a.rows.map((row, i) => (
              <button
                className={"rowbar " + (idx === i ? "selected" : "")}
                key={i}
                onClick={() => I(i)}
              >
                <b>{row.title}</b>
                <div>
                  {cols.map((x, j) => (
                    <div
                      key={j}
                      className={"bar s" + j}
                      style={{ width: (100 * x.rows[i].hours) / 40 + "%" }}
                    />
                  ))}
                </div>
                <span>
                  {row.hours} ч · {cash(row.cost)}
                </span>
                <ChevronRight />
              </button>
            ))}
          </section>
          <section className="below">
            <h3>{a.rows[idx].title}</h3>
            <p>{a.rows[idx].reason}</p>
            <table>
              <thead>
                <tr>
                  <th>Вариант</th>
                  <th>Срок</th>
                  <th>Ожидание</th>
                  <th>Правки</th>
                  <th>Работа команды</th>
                  <th>ИИ</th>
                  <th>Всего</th>
                </tr>
              </thead>
              <tbody>
                {cols.map((x, j) => {
                  const y = x.rows[idx];
                  return (
                    <tr key={j}>
                      <td>{titles[j]}</td>
                      <td>{h(y.hours)}</td>
                      <td>{h(y.wait)}</td>
                      <td>{h(y.fix)}</td>
                      <td>{cash(y.labor)}</td>
                      <td>
                        {y.unknown || y.unobserved
                          ? "Нет данных"
                          : smallRub(y.ai)}
                      </td>
                      <td>{cash(y.cost)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p>
              Разница с работой без ИИ ·{" "}
              {diff(a.rows[idx].hours - b.rows[idx].hours)} и{" "}
              {diff(a.rows[idx].cost - b.rows[idx].cost, cash)}
            </p>
            <Cost row={a.rows[idx]} d={d} cash={cash} />
          </section>
          <section className="stagecard">
            <div className="phase-head">
              <Avatar i={d.plans[p][idx].owner} />
              <div>
                <h3>{d.plans[p][idx].title}</h3>
                <small>
                  {d.people[d.plans[p][idx].owner].name} ·{" "}
                  {d.plans[p][idx].mode} · AI Affinity{" "}
                  {Math.round(d.plans[p][idx].affinity * 100)}%
                </small>
              </div>
            </div>
            <p>{d.plans[p][idx].rule}</p>
            <WorkTrace stage={idx} run={r} d={d} Avatar={Avatar} />
          </section>
        </>
      )}
      {page === 2 && (
        <>
          <p>
            План trAIcker учитывает решения вместе. Внизу каждой карточки
            показан эффект от замены только одного решения жюри. Эти суммы
            нельзя складывать.
          </p>
          <div className="grid3">
            {steps.map((name, i) => {
              const alt = alts[i],
                rec = +c.path[i];
              return (
                <section key={i} className="reason">
                  <div className="kicker">
                    {i + 1} / {name}
                  </div>
                  <h3>{choices[i][+p[i]][0]}</h3>
                  <small>Роль жюри — {d.people[voters[i]].name}</small>
                  <p>{a.rows[i + 1].reason}</p>
                  <small>
                    {!feasible
                      ? "План в заданных пределах не найден"
                      : rec === +p[i]
                        ? "В плане trAIcker тот же выбор"
                        : "План trAIcker · " + choices[i][rec][0]}
                  </small>
                  {feasible && <p>{planReason(c, i)}</p>}
                  <div className="bottom">
                    <small>
                      Альтернатива · {choices[i][1 - Number(p[i])][0]}
                    </small>
                    <h3>
                      {diff(alt.hours - a.hours)} ·{" "}
                      {diff(alt.cost - a.cost, cash)}
                    </h3>
                    <small>
                      Приёмка {alt.first}% · перегрузка {h(alt.over)}
                    </small>
                    <button
                      className="textbtn inspect"
                      onClick={() => compare(alt.path)}
                    >
                      Сравнить по этапам <ArrowRight size={17} />
                    </button>
                    <button className="secondary" onClick={() => replay(i)}>
                      <GitBranch size={19} />
                      {current ? "Переиграть отсюда" : "Открыть прохождение"}
                    </button>
                  </div>
                </section>
              );
            })}
          </div>
        </>
      )}
      {page === 3 && (
        <>
          <div className="acceptIntro">
            <ShieldCheck size={26} />
            <div>
              <b>{a.ready ? "Илья разрешил запуск" : "Запуск приостановлен"}</b>
              <small>
                {a.ready
                  ? "После исправлений суммы совпали с чеком. Приёмка с первого раза показывает, как часто требовались доработки."
                  : "Команда должна исправить расхождения и повторить проверку."}
              </small>
            </div>
          </div>
          <div className="twins">
            <section>
              <h3>Обязательные проверки</h3>
              {a.tests.map((t) => (
                <p className="line" key={t.name}>
                  {t.ok ? <CheckCircle2 color="#168263" /> : <X />}
                  {t.name}
                </p>
              ))}
              <small>Эти суммы проверяет сервер на примерах из кейса.</small>
              <button className="secondary" onClick={() => P(8)}>
                Нагрузка команды <ArrowRight />
              </button>
            </section>
            <section>
              <h3>Приёмка с первого раза</h3>
              <div className="acceptCount">
                <strong>{a.first}%</strong> · {20 - a.failed} из 20 работ
              </div>
              <div className="acceptMarks" aria-hidden>
                {Array.from({ length: 20 }, (_, i) => (
                  <i key={i} className={i < 20 - a.failed ? "" : "revision"} />
                ))}
              </div>
              <small>
                Зелёным отмечены работы, принятые сразу, оранжевым — после
                исправлений. Для сравнения вариантов в кейсе задано 20 условных
                работ.
              </small>
              {a.failed > 0 && (
                <p>
                  На доработку вернулись работы на этапах{" "}
                  {a.rows
                    .filter((row) => row.failed)
                    .map((row) => "«" + row.title + "»")
                    .join(", ")}
                  .
                </p>
              )}
              {a.exposure && (
                <p>
                  При возврате второго товара сервис предлагал вернуть 400 ₽
                  вместо 320 ₽.{" "}
                  {p[3] === "0"
                    ? "Теперь он берёт цену из чека."
                    : "Теперь он пересчитывает цену по правилам на день покупки."}
                </p>
              )}
              <h3>Запуск</h3>
              <p>{a.rows.at(-1).reason}</p>
              <button className="secondary" onClick={() => go(3)}>
                Открыть историю
              </button>
            </section>
          </div>
        </>
      )}
      {page === 5 && (
        <section>
          <h3>Все варианты по возрастанию затрат</h3>
          <p className="explain">
            Нажмите на вариант для сравнения с жюри. В последней колонке указана
            первая причина исключения из отбора.
          </p>
          <table className="picklist">
            <thead>
              <tr>
                <th>Вариант</th>
                <th>Срок</th>
                <th>Стоимость</th>
                <th>Разница с жюри</th>
                <th>Перегрузка</th>
                <th>С первого раза</th>
                <th>Отбор</th>
              </tr>
            </thead>
            <tbody>
              {Object.values(d.results)
                .filter((x: any) => x.path !== "manual")
                .sort((x: any, y: any) => x.cost - y.cost)
                .map((x: any) => (
                  <tr key={x.path} className={p === x.path ? "mine" : ""}>
                    <td>
                      <button
                        className="textbtn"
                        onClick={() => compare(x.path)}
                      >
                        {letters(x.path)} <ArrowUpRight size={15} />
                      </button>{" "}
                      {p === x.path ? " · Жюри" : ""}
                      {feasible && x.path === c.path ? " · trAIcker" : ""}
                    </td>
                    <td>
                      {h(x.hours)}
                      {x.hours > 80 ? " (!)" : ""}
                    </td>
                    <td>{cash(x.cost)}</td>
                    <td>{diff(x.cost - a.cost, cash)}</td>
                    <td>{h(x.over)}</td>
                    <td>{x.first}%</td>
                    <td className="criterion">{reason(x, c)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
          {steps.map((name, i) => (
            <div className="explain" key={name}>
              {i + 1}. {name} · А — {choices[i][0][0]} · Б — {choices[i][1][0]}
            </div>
          ))}
        </section>
      )}
      {page === 4 && (
        <section>
          <About />
          <div className="workedExample">
            <b>Ваш пример · разработка</b>
            <p>
              {h(a.rows[1].hours)} по календарю, {a.rows[1].work} чел.-ч
              суммарно. По ставкам {Object.keys(a.rows[1].staff).length}{" "}
              сотрудников получается {cash(a.rows[1].labor)}. Ещё{" "}
              {smallRub(a.rows[1].ai)} приходится на Codex. Всего{" "}
              {cash(a.rows[1].cost)}.
            </p>
            <button className="textbtn" onClick={() => choose(1)}>
              Разобрать стоимость разработки <ArrowRight size={16} />
            </button>
          </div>
          <h3>Как trAIcker выбирает план после голосования</h3>
          <p>
            Из {search.count} вариантов {search.valid} проходят все обязательные
            проверки и укладываются в 80 ч. Критерии одинаковы для всех, в том
            числе для варианта жюри.
          </p>
          {feasible && (
            <>
              <p>
                Сначала оставляем варианты с минимальной перегрузкой (
                {h(c.over)}). Таких вариантов осталось {search.balanced}. Затем
                выбираем те, где с первого раза приняли больше всего работ (
                {c.first}%). В финале осталось {search.quality}.
              </p>
              <p>
                Из них выбираем самый дешёвый план. При равной стоимости
                выигрывает более быстрый.{" "}
                {c.exposure
                  ? "Охват на старте может отличаться от выбора жюри."
                  : ""}
              </p>
              <p>
                Итоговый план · {letters(c.path)} · {cash(c.cost)} ·{" "}
                {h(c.hours)}.
              </p>
            </>
          )}
          <h3>Как учтены запросы к Codex</h3>
          <UsageTotal run={r} price={d.price} />
          <CreditSetting price={d.price} change={d.changePrice} />
          {r.events.map((event, i) => (
            <UsageLine key={i} event={event} price={d.price} />
          ))}
          <button
            className="secondary"
            onClick={() => {
              setMode(0);
              P(10);
            }}
          >
            Прогноз для компании <ArrowRight size={18} />
          </button>
        </section>
      )}
    </>
  );
}
class SafeApp extends React.Component<
  React.PropsWithChildren,
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main>
        <section className="below">
          <h2>Не удалось открыть раздел</h2>
          <p>Сохранённые решения доступны в истории.</p>
          <button
            className="primary"
            onClick={() => {
              localStorage.removeItem("active");
              location.reload();
            }}
          >
            Вернуться к доске
          </button>
        </section>
      </main>
    );
  }
}
createRoot(document.getElementById("root")!).render(
  <SafeApp>
    <App />
  </SafeApp>,
);
