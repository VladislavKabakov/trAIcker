import React from "react";
import {
  ArrowRight,
  Printer,
  ShieldCheck,
  GraduationCap,
  Scale,
} from "lucide-react";
import { grade } from "./people";
import { rub } from "./pricing";

const steps = (p) => [...p].map((x) => "АБ"[+x]).join(" · ");
const amount = (kopecks) =>
  (kopecks / 100).toLocaleString("ru-RU", { minimumFractionDigits: 2 }) + " ₽";
export function Pairs({ d, person }) {
  return (
    <div className="twins assignment pairOptions">
      {d.pairs.map((o) => {
        const owner = d.people[o.owner],
          reviewer = d.people[o.reviewer];
        return (
          <div key={o.key}>
            <small>
              {"АБ"[o.key]} · {grade(o.owner)} + ИИ-разработчик
            </small>
            {person(o.owner)}
            <p>
              {o.mentor
                ? "Осваивает расчёт скидок. Сначала решает сам, затем сверяется с ИИ."
                : "Знает правила возвратов. Сразу получает формулу ИИ и проверяет её сам."}
            </p>
            <small>
              Проверяет {reviewer.name}
              {o.mentor ? " · наставник" : ""}
            </small>
            <b className="pairMetric">{o.hours} ч на этап</b>
            <small>
              Занято у исполнителя {o.ownerHours} из {owner.capacity} ч, у
              проверяющего {o.reviewHours} из {reviewer.capacity} ч.
            </small>
            {!o.available && <b className="red">Не хватает времени на этап</b>}
          </div>
        );
      })}
    </div>
  );
}

export function SkillsReport({ r, d, choose, compare, Avatar }) {
  const a = r.result,
    p = r.path,
    alt = d.results[1 - Number(p[0]) + p.slice(1)];
  const evidence = r.events.at(-1)?.coaching || d.results[p].coaching;
  const { learned, assistedQA, assistedRefund, missed, rounding } = evidence;
  const [senior, junior] = learned ? [alt, a] : [a, alt];
  const pavel = d.people[5],
    nikita = d.people[6];
  const others = +assistedQA + +assistedRefund;
  const timeline = [
    [
      1,
      "Разработка",
      learned
        ? "Никита рассчитал доли до подсказки ИИ. Павел нашёл ошибку округления в формуле и принял исправление через 2 ч."
        : "Павел сверил предложенные ИИ доли с договором. Илья принял формулу без доработок.",
    ],
    [
      2,
      "Согласование",
      missed
        ? "В предложении координатора не было правила для каждой позиции. Павел сверил только итог. Расхождение в копейку обнаружил trAIcker."
        : p[1] === "1"
          ? "Координатор уточнил условия отмены доплаты. Павел проверил расчёт, Алина утвердила 50 ₽."
          : "Роман и Павел вместе сверили выплаты и возвраты. Решение о доплате осталось за Алиной.",
    ],
    [
      3,
      "Проверка",
      assistedQA
        ? "Никита подменил Тимура на 2 ч. Лена и Тимур проверили возвраты параллельно."
        : p[2] === "0"
          ? "Артём потратил 6 ч на подмену Тимура. Для Никиты такую подмену ещё не согласовали."
          : "Лена проверила оба возврата сама. Тимуру не понадобилась подмена.",
    ],
    [
      4,
      "Исправление",
      p[3] === "1"
        ? "Марк восстановил цену по архиву акции. Лена проверила обе позиции."
        : assistedRefund
          ? "Никита помог сверить цены с чеком. Павлу понадобилось 4 ч вместо 9 ч."
          : "Сверка с чеком заняла у Павла 9 ч. После практики Никиты ему потребовалось бы 4 ч.",
    ],
    [
      5,
      "Выпуск",
      a.ready
        ? "После повторной проверки за второй товар вернули 320 ₽ вместо 400 ₽. Илья разрешил выпуск."
        : "Илья остановил выпуск из-за ошибки при проверке.",
    ],
  ];
  const title = learned
    ? "Никита освоил расчёт доли продавца"
    : "Расчёт остался у Павла";
  const gap = senior.hours - junior.hours;
  return (
    <div className="skillsReport">
      <div className="spread skillHeading">
        <div>
          <small>BF-100 · Чёрная пятница · Решения жюри {steps(p)}</small>
          <h2>{title}</h2>
        </div>
        <button className="secondary" onClick={() => window.print()}>
          <Printer size={18} />
          Печать / PDF
        </button>
      </div>
      <div className="skillGrid">
        <section>
          <div className="kicker">
            <GraduationCap size={19} />
            Навык
          </div>
          <h3>
            {learned
              ? "Самостоятельный расчёт с проверкой"
              : "Практика ещё нужна"}
          </h3>
          <p>
            {learned
              ? "Раньше Никите нужен был разбор с наставником. Теперь он может сверять скидки по позициям. Утверждение остаётся за Павлом."
              : "Никита не выполнял расчёт сам. Для следующей такой задачи ему по-прежнему нужен наставник."}
          </p>
        </section>
        <section>
          <div className="kicker">
            <ShieldCheck size={18} />
            Контроль
          </div>
          <h3>
            {missed ? "Дополнительная сверка · 2 чел.-ч" : "Плановая проверка"}
          </h3>
          <p>
            {missed
              ? "Теперь Лена сверяет каждую строку до подсказки ИИ. Два дополнительных часа уже учтены в проверке."
              : "Лена проверяет пример агента по чеку. Обнаружив переплату в 80 ₽ при частичном возврате, она останавливает выпуск до исправления."}
          </p>
        </section>
        <section>
          <div className="kicker">
            <Scale size={18} />
            Нагрузка
          </div>
          <h3>
            {learned
              ? others === 2
                ? "Никита помог дважды"
                : others === 1
                  ? "Никита помог один раз"
                  : "Навык остался в резерве"
              : "Никиту не привлекали к сверке"}
          </h3>
          <p>
            {learned
              ? (assistedQA ? "Подмена Тимура заняла 2 ч. " : "") +
                (assistedRefund
                  ? "Павел потратил на сверку чека на 5 ч меньше."
                  : !assistedQA
                    ? "Для проверок выбрали Лену, а цену восстановили из архива."
                    : "Цену восстановил Марк по архиву акции.")
              : "Без практики по скидкам Никита не может подменить Тимура или помочь Павлу с проверкой чека."}
          </p>
        </section>
      </div>
      {missed && (
        <div className="skillAlert">
          <b>Почему изменился контроль</b>
          <span>
            Учебный заказ на {rounding.lines.map(amount).join(" + ")}. Скидка
            20% при округлении по товарам равна {amount(rounding.byLine)}, по
            заказу — {amount(rounding.byOrder)}. Разницу в{" "}
            {rounding.byOrder - rounding.byLine} коп. нужно распределить по
            строкам.
          </span>
        </div>
      )}
      <div className="skillBody">
        <section className="skillsTrail">
          <h3>Как менялись обязанности</h3>
          {timeline.map(([i, label, text]) => (
            <button key={i} onClick={() => choose(i)}>
              <span>{i}</span>
              <div>
                <b>{label}</b>
                <p>{text}</p>
              </div>
              <ArrowRight size={17} />
            </button>
          ))}
        </section>
        <section className="skillsComparison">
          <h3>Если поменять только разработчика</h3>
          <small>Остальные четыре решения одинаковы. В рамке выбор жюри.</small>
          <div className="matchRows">
            {[senior, junior].map((x, i) => (
              <div key={i} className={p[0] === String(i) ? "winner" : ""}>
                <div className="spread">
                  <span>
                    <Avatar i={5 + i} size={29} />
                    {d.people[5 + i].name}
                  </span>
                  <b>{x.hours} ч</b>
                </div>
                <div className="meter">
                  <div
                    style={{
                      width:
                        (100 * x.hours) /
                          Math.max(1, senior.hours, junior.hours) +
                        "%",
                    }}
                  />
                </div>
                <small>
                  {rub(x.cost)} · с первого раза {x.first}% · перегрузка{" "}
                  {x.over} ч
                </small>
              </div>
            ))}
          </div>
          <p>
            С Никитой запуск{" "}
            {gap === 0
              ? "занимает столько же времени"
              : (gap > 0 ? "быстрее" : "дольше") +
                " на " +
                Math.abs(gap) +
                " ч"}
            .{" "}
            {senior.cost === junior.cost
              ? "Затраты совпадают."
              : "По смете " +
                (senior.cost > junior.cost ? "дешевле" : "дороже") +
                " на " +
                rub(Math.abs(senior.cost - junior.cost)) +
                "."}{" "}
            {junior.first < senior.first
              ? "Приёмка с первого раза снижается на " +
                (senior.first - junior.first) +
                " п. п."
              : junior.first === senior.first
                ? "Приёмка с первого раза не меняется."
                : "Приёмка с первого раза выше на " +
                  (junior.first - senior.first) +
                  " п. п."}
          </p>
          <table>
            <thead>
              <tr>
                <th>Занято за проект</th>
                <th>С Павлом</th>
                <th>С Никитой</th>
              </tr>
            </thead>
            <tbody>
              {[pavel, nikita, d.people[15]].map((person) => (
                <tr key={person.id}>
                  <td>{person.name}</td>
                  {[senior, junior].map((x) => (
                    <td
                      key={x.path}
                      className={
                        x.loads[person.id] > person.capacity ? "red" : ""
                      }
                    >
                      {x.loads[person.id]} из {person.capacity} ч
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <button className="textbtn" onClick={() => compare(alt.path)}>
            Сравнить по этапам <ArrowRight size={18} />
          </button>
        </section>
      </div>
      <small className="skillNote">
        {!r.guidance &&
          "Для сохранённого прохождения показан разбор по сегодняшним правилам. "}
        Учебный кейс. Действия сотрудников и ошибки заданы сценарием. Сравнение
        учитывает все последствия первого выбора. При переигрывании профиль
        пересчитывается по новому пути.
      </small>
    </div>
  );
}
