import { smallRub } from "./pricing";
import React, { useState } from "react";
import { Bot, Users } from "lucide-react";

// Demo profiles use the same stable employee IDs as the scenario and its ledger.
const profiles: Record<number, [string, string, string]> = {
  0: [
    "Senior",
    "Утверждает условия акции и решает, сколько площадка доплатит продавцу.",
    "Сверяет предложение координатора с бюджетом и договором.",
  ],
  1: [
    "Lead",
    "Распределяет разработку, выбирает способ исправления и разрешает запуск.",
    "Проверяет расчёты на контрольных заказах. Финальное решение оставляет за собой.",
  ],
  2: [
    "Middle",
    "Сопоставляет обещанную скидку с лимитом продавца и передаёт расхождения Алине.",
    "Поручает ИИ-аналитику найти расхождение, затем сверяет суммы с договором.",
  ],
  3: [
    "Senior",
    "Проверяет, как доплата меняет выплату продавцу и расчёт при отмене заказа.",
    "Может проверить правила без агента и разобрать спорную рекомендацию.",
  ],
  4: [
    "Middle",
    "Описывает, что происходит с деньгами при возврате одного товара из заказа.",
    "Проверяет предложенные примеры на полных и частичных возвратах.",
  ],
  5: [
    "Senior",
    "Наставник Никиты. Проверяет его формулу скидки и отвечает за расчёт возвратов.",
    "Находит ошибки округления в ответах ИИ и объясняет, как их проверить.",
  ],
  6: [
    "Junior",
    "Работает с Павлом. Рассчитывает доли скидки и передаёт формулу наставнику.",
    "Сначала решает пример сам, затем сверяется с ИИ. Для передачи в работу нужна проверка Павла.",
  ],
  7: [
    "Middle",
    "Отвечает за цены в корзине до и после применения скидки.",
    "Сверяет предложенные формулы с ценой каждой позиции в чеке.",
  ],
  8: [
    "Senior",
    "Восстанавливает цену по версии акции, действовавшей в день заказа.",
    "Проверяет подсказки по архиву правил и разбирает расхождения в копейках.",
  ],
  9: [
    "Middle",
    "Показывает в личном кабинете сумму оплаты и доступный возврат.",
    "Сравнивает примеры ИИ с данными заказа и чека.",
  ],
  10: [
    "Middle",
    "Проверяет, как скидка сочетается с промокодами.",
    "Ищет с ИИ спорные сочетания и проверяет их по правилам акции.",
  ],
  11: [
    "Senior",
    "Сверяет выплату продавцу с оплатой покупателя и доплатой площадки.",
    "Пересчитывает контрольные суммы независимо от ответа агента.",
  ],
  12: [
    "Middle",
    "Сохраняет цену каждого товара после скидки для возврата по чеку.",
    "Проверяет предложенные изменения на заказе с несколькими товарами.",
  ],
  13: [
    "Senior",
    "Ведёт журнал платежей и помогает команде при сбоях.",
    "Сверяет выводы ИИ с записями операций и ищет причину расхождений.",
  ],
  14: [
    "Senior",
    "Включает акцию по решению Ильи и готовит отмену изменений на случай сбоя.",
    "Проверяет предложенный порядок действий до запуска.",
  ],
  15: [
    "Senior",
    "Распределяет проверки между собой и Тимуром. При ошибке останавливает выпуск.",
    "Проверяет примеры ИИ по чеку и решает, когда повторить проверку.",
  ],
  16: [
    "Middle",
    "Проверяет, что изменения не сломали другие функции. Может помочь Лене с возвратами.",
    "Дополняет примеры агента случаями, которые тот пропустил.",
  ],
  17: [
    "Middle",
    "Готовит для поддержки объяснение суммы возврата на примере чека.",
    "Сверяет цифры в черновике ответа с суммами в заказе.",
  ],
  18: [
    "Junior",
    "Собирает вопросы покупателей и передаёт спорные случаи Асе.",
    "Группирует обращения с помощью ИИ и уточняет выводы у коллег.",
  ],
};
export const grade = (i: number) => profiles[i][0];
export const aiName = (role: number) =>
  ["ИИ-аналитик", "ИИ-разработчик", "ИИ-координатор", "ИИ-тестировщик"][role];
export const busyText = [
  "ИИ-аналитик сверяет условия скидки",
  "ИИ-разработчик рассчитывает доли по товарам",
  "ИИ-координатор проверяет доплату и возврат",
  "ИИ-тестировщик разбирает отмену заказа",
];
export const voters = [1, 0, 15, 1, 1];
const powers = [
  "выбирает разработчика и проверяющего",
  "утверждает доплату из бюджета площадки",
  "распределяет проверки возвратов",
  "выбирает способ исправления",
  "разрешает запуск после проверок",
];
export function DecisionOwner({ d, index, Avatar }) {
  const who = d.people[voters[index]];
  return (
    <div className="decisionOwner">
      <Avatar i={who.id} size={38} />
      <div>
        <b>Роль жюри — {who.name}</b>
        <small>
          {who.job} · {powers[index]}
        </small>
      </div>
    </div>
  );
}
export function Team({ d, stages, run, person, cash }) {
  const [filter, setFilter] = useState("Все");
  const [query, setQuery] = useState("");
  const focus = [1, 5, 6, 2, 0, 15, 3, 16, 8, 12, 14];
  const order = [
    ...focus,
    ...d.people.map((p) => p.id).filter((i) => !focus.includes(i)),
  ];
  const shown = order
    .map((i) => d.people[i])
    .filter(
      (p) =>
        (filter === "Все" || grade(p.id) === filter) &&
        [p.name, p.job, p.area, ...profiles[p.id]]
          .join(" ")
          .toLowerCase()
          .replaceAll("ё", "е")
          .includes(query.trim().toLowerCase().replaceAll("ё", "е")),
    );
  return (
    <>
      <div className="teamFilters">
        <div className="viewtoggle">
          {["Все", "Lead", "Senior", "Middle", "Junior"].map((k) => (
            <button
              key={k}
              aria-pressed={filter === k}
              onClick={() => setFilter(k)}
            >
              {k}
            </button>
          ))}
        </div>
        <input
          type="search"
          aria-label="Поиск по команде"
          placeholder="Имя, роль или навык"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <div className="grid3 staffCards">
        {shown.map((p) => {
          const i = p.id,
            [level, duty, skill] = profiles[i];
          const hours = stages.reduce((s, r) => s + (r.staff[i] || 0), 0);
          const c = run?.events.at(-1)?.coaching;
          const learned = i === 6 && (c?.learned ?? run?.path.startsWith("1"));
          return (
            <section key={i} data-person={i}>
              <div className="staffTop">
                {person(i)}
                <b className={"grade " + level}>{level}</b>
              </div>
              <p>{duty}</p>
              <div className="skillLine">
                <Bot size={19} />
                <span>{skill}</span>
              </div>
              {learned && (
                <small className="learned">
                  Освоил расчёт доли продавца под руководством Павла.{" "}
                  {c?.assistedQA
                    ? "Подменил Тимура на 2 ч. "
                    : "Может подменить Тимура. "}
                  {c?.assistedRefund ? "Помог сверить чек." : ""}
                </small>
              )}
              {c?.missed && (i === 15 || i === 5) && (
                <small className="learned">
                  {i === 5
                    ? "После согласования доплаты нужна дополнительная сверка по строкам чека."
                    : c.reviewed
                      ? "Проверила округление по каждой позиции."
                      : "До ответа ИИ проверит округление по каждой позиции."}
                </small>
              )}
              <div className="staffFoot">
                <div className="spread">
                  <b>{cash(p.rate)}/ч</b>
                  <span>
                    {run
                      ? hours + " из " + p.capacity + " ч"
                      : "Доступно " + p.capacity + " ч"}
                  </span>
                </div>
                {run && (
                  <>
                    <div className="meter">
                      <div
                        style={{
                          width:
                            Math.min(100, (100 * hours) / p.capacity) + "%",
                          background:
                            hours > p.capacity ? "var(--red)" : "#007d70",
                        }}
                      />
                    </div>
                    {hours > p.capacity && (
                      <small className="red">
                        Сверх лимита {hours - p.capacity} ч
                      </small>
                    )}
                  </>
                )}
              </div>
            </section>
          );
        })}
      </div>
      {!shown.length && (
        <p>
          По этим условиям никого не нашли.{" "}
          <button
            className="textbtn"
            onClick={() => {
              setFilter("Все");
              setQuery("");
            }}
          >
            Сбросить фильтры
          </button>
        </p>
      )}
    </>
  );
}

type Action = [number, string];
function actions(
  stage: number,
  path: string,
  event: any,
  legacy: boolean,
): Action[] {
  const junior = path[0] === "1",
    split = path[2] === "0";
  const answer: Action = [-1, event.text];
  switch (stage) {
    case 0:
      return [
        [
          2,
          "Сверила условия акции с договором и попросила ИИ проверить скидку на примере заказа.",
        ],
        answer,
        [
          2,
          "Подтвердила, что покупатель заплатит 800 ₽. Передала Алине вопрос о доплате в 50 ₽.",
        ],
      ];
    case 1:
      return junior
        ? [
            [
              6,
              "До подсказки ИИ рассчитал доли продавца вручную. Получилось 90 ₽ и 60 ₽.",
            ],
            answer,
            [
              5,
              "Нашёл ошибку в округлении. Через 2 ч принял исправление и разрешил Никите сверять скидки.",
            ],
          ]
        : [
            [
              5,
              "Отложил возвраты и попросил ИИ предложить формулу для двух товаров.",
            ],
            answer,
            [1, "После сверки с договором принял расчёт Павла без доработок."],
          ];
    case 2:
      return event.role < 0
        ? [
            [
              3,
              "Вместе с Павлом сверил правила выплат и отмены заказа без координатора.",
            ],
            [5, "Проверил, что при возврате заказа площадка отменит доплату."],
            [0, "Утвердила 50 ₽ из бюджета акции. Продавец получит 850 ₽."],
          ]
        : [
            [
              0,
              "Попросила координатора сопоставить лимит продавца с обещанной скидкой.",
            ],
            answer,
            [
              5,
              event.coaching?.missed
                ? "Проверил общую выплату, но не заметил, что в правиле нет сверки по строкам."
                : "За час проверил расчёт. На исправление округления ушло ещё 2 ч.",
            ],
            [0, "Утвердила доплату в 50 ₽. Продавец получит 850 ₽."],
          ];
    case 3:
      return [
        [
          15,
          event.coaching?.missed
            ? "До ответа ИИ пересчитала скидку по каждой строке и задала критерий проверки."
            : split
              ? "Разделила проверки с Тимуром и запросила пример полной отмены."
              : "Взяла обе проверки на себя и запросила пример полной отмены.",
        ],
        answer,
        [
          15,
          legacy
            ? "Сверила полный возврат с чеком."
            : "При возврате одного товара обнаружила переплату в 80 ₽ и остановила выпуск.",
        ],
      ];
    case 4:
      if (!legacy)
        return [
          path[3] === "0"
            ? [12, "Настроила возврат по цене из чека."]
            : [8, "Восстановил цену по условиям акции на день покупки."],
          [
            15,
            "Повторно проверила обе позиции. За второй товар сервис вернул 320 ₽.",
          ],
        ];
  }
  return [
    [1, "Проверил результаты приёмки и разрешил запуск."],
    [
      14,
      path[4] === "1"
        ? `Включил скидку для 10% покупателей. Через ${path[2] === "1" ? 7 : 5} ч наблюдения за заказами открыл акцию для всех.`
        : "Включил скидку для всех покупателей.",
    ],
  ];
}

export function Prompt({ event }) {
  if (!event?.prompt) return null;
  return (
    <details className="promptDetails">
      <summary>Запрос trAIcker → {aiName(event.role)}</summary>
      <small>
        Трекер собрал текст из условий заказа, инструкции роли и доступных к
        этому шагу ответов.
      </small>
      <p>{event.prompt}</p>
    </details>
  );
}

export function WorkTrace({ run, stage, d, Avatar, compact = false }) {
  const event = run.events[stage];
  if (!event) return null;
  const steps: Action[] =
    run.result?.ready === false &&
    stage === run.events.length - 1 &&
    run.version === 2
      ? [[1, "Остановил выпуск. Команда не прошла обязательные проверки."]]
      : actions(stage, run.path, event, run.version !== 2);
  return (
    <div
      className={"workTrace" + (compact ? " compact" : "")}
      data-stage={stage}
    >
      {steps.map(([i, text], index) => (
        <div
          className={i === -1 ? "traceItem agentStep" : "traceItem"}
          key={index}
        >
          {i === -1 ? (
            <span className="botDot">
              <Bot size={18} />
            </span>
          ) : (
            <Avatar i={i} size={30} />
          )}
          <div>
            <b>{i === -1 ? aiName(event.role) : d.people[i].name}</b>
            {i >= 0 && (
              <span className="traceRole">
                {" "}
                ·{" "}
                {i === 5 && stage === 1 && run.path[0] === "1"
                  ? "Наставник"
                  : d.people[i].job}
              </span>
            )}
            <p>{text}</p>
          </div>
        </div>
      ))}
      {event.role < 0 && (
        <small className="noAgent">
          <Users size={16} /> На этом этапе trAIcker не отправлял запрос агенту.
        </small>
      )}
      {event.role >= 0 && <Prompt event={event} />}
    </div>
  );
}

export function Cost({ row, d, cash }) {
  const staff = Object.entries(row.staff) as [string, number][];
  return (
    <div className="stageCost">
      <h3>Как получилась сумма {cash(row.cost)}</h3>
      <p>
        Этап занял {row.hours} ч. Поскольку сотрудники работали параллельно, их
        суммарные трудозатраты составили {row.work} чел.-ч.
      </p>
      <div className="spread">
        <span>По ставкам сотрудников ({staff.length} чел.)</span>
        <b>{cash(row.labor)}</b>
      </div>
      <div className="spread">
        <span>Codex · оценка по токенам</span>
        <b>{row.unknown ? "Нет данных" : smallRub(row.ai)}</b>
      </div>
      <small>
        {row.unknown
          ? "Стоимость запроса не вошла в сумму."
          : row.calls
            ? "Кредиты × " +
              d.price +
              " ₽. Расчёт по модели и токенам есть в журнале."
            : "На этом этапе нет зарегистрированного расхода токенов."}
      </small>
      <details>
        <summary>Вклад сотрудников</summary>
        {staff.map(([k, v]) => (
          <div key={k} className="costPerson">
            <span>{d.people[k].name}</span>
            <span>
              {v} ч × {cash(d.people[k].rate)}/ч
            </span>
            <b>{cash(v * d.people[k].rate)}</b>
          </div>
        ))}
      </details>
    </div>
  );
}
