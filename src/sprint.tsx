import React, { useState } from "react";
import {
  Archive,
  ArrowRight,
  Bot,
  Check,
  ChevronRight,
  Clock3,
  GripVertical,
  Plus,
  RotateCcw,
  ScanSearch,
  Search,
  X,
  Play,
  Workflow,
  ChevronsUp,
  ChevronUp,
  ChevronDown,
} from "lucide-react";

type Ticket = {
  key: string;
  status: number;
  owner: number;
  priority: number;
  hours: number;
  title: string;
  description: string;
  note: string;
  archived: boolean;
  revision?: number;
};
const bf = "BF-100";
const dragType = "application/x-traicker-sprint";
const lanes = ["К работе", "В работе", "На проверке", "Готово"];
const priorities = ["Высокий", "Средний", "Низкий"];
const priorityIcons = [ChevronsUp, ChevronUp, ChevronDown];
const blank = (status: number): Ticket => ({
  key: "",
  title: "",
  description: "",
  owner: 0,
  status,
  hours: 8,
  priority: 1,
  note: "",
  archived: false,
});
const clean = (v: string) => v.trim().toLowerCase().replace(/ё/g, "е");

function SprintEditor({ item, d, save, review }) {
  const [v, set] = useState<Ticket>(item),
    [err, error] = useState(""),
    [pending, wait] = useState(false);
  const edit = (patch: Partial<Ticket>) => set({ ...v, ...patch });
  const fixed = v.key === bf;
  const changed = JSON.stringify(v) !== JSON.stringify(item);
  async function submit(card) {
    if (pending) return;
    error("");
    wait(true);
    try {
      await save(card);
    } catch (e) {
      error(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <form
      className="workEditor"
      onSubmit={(e) => {
        e.preventDefault();
        submit(v);
      }}
    >
      {fixed ? (
        <>
          <p>{v.description}</p>
          <small>
            Жюри принимает пять решений за команду. ИИ помогает с расчётами, а
            сотрудники проверяют их и разрешают выпуск.
          </small>
        </>
      ) : (
        <>
          <label>
            Название
            <input
              autoFocus
              maxLength={110}
              required
              value={v.title}
              onChange={(e) => edit({ title: e.target.value })}
            />
          </label>
          <label>
            Что нужно сделать
            <textarea
              rows={3}
              value={v.description}
              maxLength={1600}
              onChange={(e) => edit({ description: e.target.value })}
            />
          </label>
        </>
      )}
      <div className="workFields">
        <label>
          Ответственный
          <select
            value={v.owner}
            onChange={(e) => edit({ owner: +e.target.value })}
          >
            {d.people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {p.job}
              </option>
            ))}
          </select>
        </label>
        <label>
          Статус
          <select
            value={v.status}
            onChange={(e) => edit({ status: +e.target.value })}
          >
            {lanes.map((t, i) => (
              <option key={t} value={i}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label>
          Приоритет
          <select
            value={v.priority}
            onChange={(e) => edit({ priority: +e.target.value })}
          >
            {priorities.map((t, i) => (
              <option key={t} value={i}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label>
          {fixed ? "Срок, ч" : "Оценка без ИИ, ч"}
          <input
            type="number"
            min={1}
            max={800}
            required
            readOnly={fixed}
            value={v.hours || ""}
            onChange={(e) => edit({ hours: +e.target.value })}
          />
        </label>
      </div>
      <label>
        Комментарий
        <textarea
          rows={2}
          maxLength={1200}
          value={v.note}
          onChange={(e) => edit({ note: e.target.value })}
        />
      </label>
      {err && (
        <p role="alert" className="red">
          {err}
        </p>
      )}
      <div className="workActions">
        <button
          className={changed || !v.key ? "primary" : "secondary"}
          disabled={pending || !changed || !v.title.trim()}
          type="submit"
        >
          <Check size={18} />
          Сохранить
        </button>
        {v.key && !v.archived && !changed && (
          <button
            type="button"
            className="primary"
            onClick={() => review(item)}
          >
            {fixed ? <Play size={16} /> : <ScanSearch size={18} />}
            {fixed ? "Начать разбор" : "Сравнить затраты"}
          </button>
        )}
        {v.key && !fixed && !changed && (
          <button
            disabled={pending}
            className="textbtn"
            type="button"
            onClick={() => submit({ ...v, archived: !v.archived })}
          >
            {v.archived ? <RotateCcw size={17} /> : <Archive size={17} />}
            {v.archived ? "Восстановить" : "В архив"}
          </button>
        )}
      </div>
    </form>
  );
}

export function Sprint({ d, go, start, M, update, Avatar, ExtraCase }) {
  const cards: Ticket[] = d.sprint;
  const [query, Q] = useState(""),
    [person, P] = useState(-1),
    [priority, F] = useState(-1),
    [archive, A] = useState(false);
  const [drag, D] = useState(""),
    [over, O] = useState(-1),
    [err, E] = useState(""),
    [pending, wait] = useState(false);
  const archived = cards.filter((t) => t.archived).length;
  const active = cards.filter((t) => !t.archived);
  const finished = active.filter((t) => t.status === 3).length;
  const filtering = !!query || person >= 0 || priority >= 0;
  const visible = cards.filter(
    (t) =>
      t.archived === archive &&
      (person < 0 || t.owner === person) &&
      (priority < 0 || t.priority === priority) &&
      clean(
        [t.key, t.title, t.description, t.note, d.people[t.owner].name].join(
          " ",
        ),
      ).includes(clean(query)),
  );
  function clear() {
    Q("");
    P(-1);
    F(-1);
  }
  async function save(item: Ticket) {
    E("");
    wait(true);
    try {
      const response = await fetch("/api/sprint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item),
      });
      const result = await response.json();
      if (!response.ok) throw Error(result.detail);
      update(result);
      M(null);
      if (
        !item.key ||
        (archive && !item.archived) ||
        (archive && archived === 1)
      ) {
        clear();
        A(false);
      }
    } finally {
      wait(false);
    }
  }
  function editor(t: Ticket) {
    M({
      title: t.key ? t.key + " · " + t.title : "Новая задача спринта",
      body: <SprintEditor key={t.key} {...{ d, save, review }} item={t} />,
    });
  }
  function review(t: Ticket) {
    if (t.key === bf) {
      M(null);
      start();
      return;
    }
    const person = d.people[t.owner];
    M({
      title: t.key + " · " + t.title,
      body: (
        <div className="caseBody">
          <div className="line">
            <Avatar i={t.owner} size={32} />
            <b>{person.name}</b> · {lanes[t.status]}
          </div>
          <p>{t.description}</p>
          {t.note && <small>{t.note}</small>}
          <ExtraCase
            key={t.key}
            t={t}
            person={person}
            run={{ id: "sprint-" + t.hours }}
          />
          <button className="textbtn" onClick={() => editor(t)}>
            К карточке <ArrowRight size={17} />
          </button>
        </div>
      ),
    });
  }
  function choose() {
    M({
      title: "Выберите задачу",
      body: (
        <div className="casePick">
          {visible.map((t) => (
            <button key={t.key} onClick={() => review(t)}>
              <small>{t.key}</small>
              <b>
                {t.title}
                <small>
                  {t.key === bf ? "5 решений жюри" : "Оценка трудозатрат"}
                </small>
              </b>
              <ChevronRight size={16} />
            </button>
          ))}
        </div>
      ),
    });
  }
  function reset() {
    D("");
    O(-1);
  }
  function target(index: number) {
    return {
      onDragOver: (e: React.DragEvent) => {
        if (!drag || !e.dataTransfer.types.includes(dragType)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = index === 4 ? "copy" : "move";
        O(index);
      },
      onDragLeave: (e: React.DragEvent) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) O(-1);
      },
      onDrop: (e: React.DragEvent) => {
        e.preventDefault();
        const key = e.dataTransfer.getData(dragType);
        const t = visible.find((t) => t.key === key && key === drag);
        reset();
        if (!t || pending || archive) return;
        if (index === 4) review(t);
        else if (index !== t.status)
          save({ ...t, status: index }).catch((e) => E(e.message));
      },
    };
  }
  const isCase = drag === bf;
  return (
    <div className="sprint">
      <div className="heading">
        <div>
          <div className="kicker">Маркетплейс / Спринт 24</div>
          <h1>{archive ? "Архив задач" : "Доска спринта"}</h1>
        </div>
        <div className="sprintMeta">
          <button className="muted" onClick={() => go(1)}>
            <div className="stack">
              {[2, 5, 0].map((i) => (
                <Avatar key={i} i={i} size={33} />
              ))}
            </div>
            19 сотрудников
          </button>
          <button className="muted" onClick={() => go(2)}>
            <Bot size={21} />4 ИИ-агента
          </button>
          <button
            className="primary"
            onClick={() => (archive ? A(false) : editor(blank(0)))}
          >
            {archive ? <RotateCcw size={17} /> : <Plus size={19} />}
            {archive ? "К спринту" : "Задача"}
          </button>
        </div>
      </div>
      <div className="sprintControls">
        <div className="workSearch">
          <Search size={18} />
          <input
            aria-label="Поиск по спринту"
            type="search"
            value={query}
            placeholder="Поиск задач"
            onChange={(e) => Q(e.target.value)}
          />
        </div>
        <select
          aria-label="Ответственный"
          value={person}
          onChange={(e) => P(+e.target.value)}
        >
          <option value="-1">Все сотрудники</option>
          {d.people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Приоритет"
          value={priority}
          onChange={(e) => F(+e.target.value)}
        >
          <option value="-1">Все приоритеты</option>
          {priorities.map((t, i) => (
            <option key={t} value={i}>
              {t}
            </option>
          ))}
        </select>
        {filtering && (
          <button
            className="icon"
            aria-label="Сбросить фильтры"
            title="Сбросить фильтры"
            onClick={clear}
          >
            <X size={18} />
          </button>
        )}
        {archived > 0 && !archive && (
          <button
            className="archiveLink"
            aria-label="Архив задач"
            title="Архив задач"
            onClick={() => {
              clear();
              A(true);
            }}
          >
            <Archive size={19} />
            {archived}
          </button>
        )}
        {!archive && (
          <button
            className={
              "sprintDrop" +
              (drag ? " ready" : "") +
              (over === 4 ? " over" : "")
            }
            disabled={!visible.length}
            aria-label="Интерактивный разбор"
            {...target(4)}
            onClick={choose}
          >
            <ScanSearch size={26} />
            <span>
              <b>Интерактивный разбор</b>
              <small>
                {over === 4
                  ? isCase
                    ? "Отпустите, чтобы начать разбор"
                    : "Отпустите, чтобы сравнить затраты"
                  : drag
                    ? "Перетащите сюда · " + drag
                    : "Перетащите сюда задачу или выберите её из списка"}
              </small>
            </span>
            <ChevronRight size={19} />
          </button>
        )}
      </div>
      {err && (
        <p role="alert" className="red">
          {err}
        </p>
      )}
      <div className="sprintSummary">
        <span>
          {filtering
            ? "Найдено " +
              visible.length +
              " из " +
              (archive ? archived : active.length)
            : archive
              ? "В архиве · " + archived
              : "Задач в спринте · " + active.length}
        </span>
        {!archive && (
          <>
            <progress max={active.length} value={finished} />
            <span>
              Готово {finished} из {active.length}
            </span>
          </>
        )}
      </div>
      <div className="sprintGrid">
        {lanes.map((lane, i) => {
          const list = visible
            .filter((t) => t.status === i)
            .sort(
              (a, b) =>
                Number(b.key === bf) - Number(a.key === bf) ||
                Number(b.key.startsWith("MP-")) -
                  Number(a.key.startsWith("MP-")) ||
                b.revision - a.revision,
            );
          return (
            <div
              key={i}
              className={
                "sprintLane lane" + i + (over === i ? " targetLane" : "")
              }
              aria-label={lane}
              {...target(i)}
            >
              <div className="laneTitle">
                <i />
                {lane}
                <span>{list.length}</span>
                {!archive && (
                  <button
                    aria-label={"Добавить в «" + lane + "»"}
                    onClick={() => editor(blank(i))}
                  >
                    <Plus size={18} />
                  </button>
                )}
              </div>
              {list.map((t) => {
                const scenario = t.key === bf;
                const Priority = priorityIcons[t.priority];
                return (
                  <button
                    type="button"
                    key={t.key}
                    className={
                      "sprintCard" +
                      (scenario ? " promoCard" : "") +
                      (drag === t.key ? " lifted" : "")
                    }
                    data-key={t.key}
                    disabled={pending}
                    draggable={!archive}
                    onClick={() => editor(t)}
                    onDragStart={(e) => {
                      e.dataTransfer.effectAllowed = "copyMove";
                      e.dataTransfer.setData(dragType, t.key);
                      e.dataTransfer.setData("text/plain", t.key);
                      D(t.key);
                    }}
                    onDragEnd={reset}
                  >
                    <span className="spread">
                      <span className="workKey">
                        {!archive && <GripVertical size={16} />}
                        {t.key}
                      </span>
                      <span
                        className={"workRank rank" + t.priority}
                        title="Приоритет"
                      >
                        <Priority size={16} />
                        {priorities[t.priority]}
                      </span>
                    </span>
                    <b>{t.title}</b>
                    {scenario && (
                      <span className="promoDetail">
                        Настроить скидку 20% и возвраты за 10 рабочих дней
                      </span>
                    )}
                    {scenario && (
                      <span className="caseHint">
                        <Workflow size={16} />5 решений жюри
                      </span>
                    )}
                    <span className="spread">
                      <span className="workName">
                        <Avatar i={t.owner} size={28} />
                        {d.people[t.owner].name}
                      </span>
                      <span className="workTime">
                        <Clock3 size={15} />
                        {t.hours} ч
                      </span>
                    </span>
                  </button>
                );
              })}
              {!list.length && (
                <div className="placeholder">
                  {filtering ? "Нет совпадений" : "Нет задач"}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
