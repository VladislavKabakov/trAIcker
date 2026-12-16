"""Deterministic pilot. All rates, calendars and work estimates are synthetic."""

from itertools import product

names = "Алина Волкова,Илья Левин,Софья Ким,Роман Лапин,Мария Боброва,Павел Орлов,Никита Рощин,Кира Соколова,Марк Ли,Денис Котов,Яна Фролова,Максим Белов,Вера Лукина,Артём Горин,Олег Зорин,Лена Романова,Тимур Юдин,Ася Миронова,Лев Серов".split(
    ","
)
jobs = (
    ["Владелец продукта", "Техлид"]
    + ["Аналитик"] * 3
    + ["Разработчик"] * 9
    + ["DevOps", "QA Auto", "QA Auto", "Поддержка", "Поддержка"]
)
areas = "Условия акции,Допуск к выпуску,Правила скидки,Субсидия продавца,Сценарии отмены,Расчёт возвратов,Доли сторон,Корзина,Расчёт цены,Личный кабинет,Промокоды,Выплаты,История заказа,Журнал операций,Выкладка и откат,Финансовые проверки,Регрессия,Запросы покупателей,Обратная связь".split(
    ","
)
rates = [
    3200,
    3500,
    2000,
    2100,
    1900,
    3000,
    1600,
    2300,
    2600,
    2100,
    2200,
    2400,
    2200,
    2500,
    2700,
    2200,
    2000,
    1400,
    1400,
]
capacity = [16, 22, 18, 15, 12, 24, 24, 18, 18, 16, 14, 16, 16, 16, 14, 18, 16, 10, 10]
people = [
    dict(name=n, id=i, job=jobs[i], area=areas[i], rate=rates[i], capacity=capacity[i])
    for i, n in enumerate(names)
]
tasks = [
    (
        "Условия акции",
        "Сверить правила скидки",
        "Сопоставить обещание покупателю и лимит продавца. Передать расхождение владельцу продукта.",
        2,
        0,
        0,
        "HITP",
        [0.7, 0.6, 0.4, 0.7, 0.8],
        [0.7, 0.6, 0.5],
        "Аналитик сверяет два источника до передачи.",
    ),
    (
        "Разработка",
        "Рассчитать долю продавца",
        "Разделить скидку между продавцом и площадкой. Сохранить доли для возврата.",
        5,
        1,
        1,
        "HITP",
        [0.8, 0.9, 0.3, 0.3, 0.2],
        [0.6, 0.8, 0.6],
        "Ревью расчёта обязательно. Автор не проверяет свою правку.",
    ),
    (
        "Согласование",
        "Закрыть разницу в 50 ₽",
        "Утвердить источник доплаты и обновить только затронутые правила.",
        0,
        3,
        2,
        "HIC",
        [0.2, 0.5, 0.7, 0.9, 1],
        [0.9, 0.8, 0.8],
        "Агент объясняет конфликт. Решение принимает владелец продукта.",
    ),
    (
        "Проверка",
        "Проверить полный возврат",
        "Покупателю возвращается уплаченная сумма. Обе доли скидки должны обнулиться.",
        15,
        16,
        3,
        "HOTL",
        [0.95, 0.8, 0.1, 0.1, 0.1],
        [0.4, 0.6, 0.3],
        "Автозапуск допустим. Любое расхождение блокирует релиз до повторной проверки.",
    ),
    (
        "Выпуск",
        "Открыть акцию покупателям",
        "Подтвердить готовность, согласовать откат и передать правила поддержке.",
        1,
        14,
        None,
        "HIC",
        [0.3, 0.7, 0.5, 0.5, 0.9],
        [0.7, 0.7, 0.8],
        "Техлид разрешает выпуск только после всех обязательных проверок.",
    ),
]


def matrix(path):
    result = []
    for i, (label, title, desc, owner, review, agent, mode, f, r, rule) in enumerate(
        tasks
    ):
        if i == 1 and path.startswith("1"):
            owner, review = 6, 5
            rule = "Никита сначала решает пример без подсказки. Павел проверяет и подтверждает навык."
        if i == 2 and len(path) > 1 and path[1] == "0":
            agent = None
        if i == 1 and not path:
            owner = 1
            review = 5
            rule = "Техлид подбирает исполнителя. Проверка обязательна для обеих пар."
        result.append(
            dict(
                label=label,
                title=title,
                desc=desc,
                owner=owner,
                review=review,
                agent=agent,
                mode=mode,
                features=f,
                risks=r,
                rule=rule,
                affinity=round((f[0] + f[1] + 3 - sum(f[2:])) / 5, 2),
            )
        )
    return result


def checks():
    # In kopecks, with the seller share rounded down and the platform covering the balance.
    def amounts(price, sale, cap):
        discount = price * sale // 100
        seller = min(discount, price * cap // 100)
        return price - discount, seller, discount - seller

    def refund(paid, seller, platform):
        return (paid, -seller, -platform)

    cases = [
        (
            "Полный возврат и отмена долей",
            refund(*amounts(100000, 20, 15)) == (80000, -15000, -5000),
        ),
        ("Цена и доли", amounts(100000, 20, 15) == (80000, 15000, 5000)),
        ("Скидка ниже лимита", amounts(100000, 10, 15) == (90000, 10000, 0)),
        ("Баланс копеек", sum(amounts(99999, 20, 15)) == 99999),
    ]
    return [dict(name=n, ok=ok) for n, ok in cases]


def simulate(path):
    if path != "manual" and (len(path) != 3 or set(path) - set("01")):
        raise ValueError("Ожидаются три решения")
    ai = path != "manual"
    junior, coord, serial = map(int, path if ai else "000")
    rows = []
    loads = [0] * 19

    def add(hours, staff, wait, fix, calls, reason, failed=0):
        for i, h in staff.items():
            loads[i] += h
        labor = sum(rates[i] * h for i, h in staff.items())
        units = calls if ai else 0
        rows.append(
            dict(
                title=tasks[len(rows)][0],
                hours=hours,
                work=sum(staff.values()),
                labor=labor,
                cost=labor + units * 60,
                ai=units * 60,
                calls=units,
                staff=staff,
                wait=wait,
                fix=fix,
                reason=reason,
                failed=failed,
            )
        )

    if ai:
        add(
            9,
            {0: 2, 2: 7, 3: 4, 4: 4, 17: 3, 18: 3},
            1,
            0,
            3,
            "Аналитик сверяет условия, поддержка собирает исключения. На подтверждение источника уходит час.",
        )
        # Two parallel streams, time determined by the longer branch.
        staff = {
            1: 4,
            5: 14 if junior else 21,
            6: 15 if junior else 5,
            7: 12,
            8: 13,
            9: 8,
            10: 9,
            11: 11,
            12: 10,
            13: 9,
            15: 3,
        }
        add(
            max(staff.values()) + 8,
            staff,
            1 if junior else 4,
            2 if junior else 0,
            10 + junior,
            "Павел ведёт возвраты, а Никита под наблюдением исправляет округление и подтверждает навык на втором примере."
            if junior
            else "Павел переключается с возвратов на расчёт. Переделок меньше, но обе задачи эксперта идут последовательно.",
            junior,
        )
        wait = (1 if junior else 3) if coord else (2 if junior else 5)
        fix = 2 if coord else 1
        add(
            5 + wait + fix,
            {
                0: 2,
                1: 2,
                3: 3 if coord else 5,
                4: 2,
                5: 1 if coord else 4,
                11: fix,
                12: 2,
            },
            wait,
            fix,
            3 if coord else 0,
            (
                "Координатор связал выплаты и возвраты. На сверку округления потребовалась дополнительная правка."
                if coord
                else "Специалисты разобрали исключение вместе. Пришлось ждать общего окна в календаре."
            )
            + " PO утвердила 50 ₽ за счёт площадки.",
            coord,
        )
        # A coordinator can localize changes when the expert has no time to brief QA.
        # With a trained partner the extra rounding rule must also be checked.
        queue = 10 + 4 * (1 - junior) + (2 if junior else -4) * coord
        wait = max(0, queue - (9 if serial else 12))
        if serial:
            fix = 1 + coord
            hours = queue + 5 + fix
            staff = {1: 2, 5: 1, 15: queue, 16: 6, 8: fix, 11: 2}
            reason = "Лена проверяет изменения по очереди. Смежная ветка продолжает работу, но выпуск ждёт последней проверки."
        else:
            switch = 2 if junior else 6
            fix = 2 if junior else 4
            hours = (queue + 1) // 2 + switch + 5 + fix
            staff = {
                1: 4,
                5: 2,
                15: (queue + 1) // 2,
                16: queue // 2 + 5,
                8: fix,
                11: 2,
                6 if junior else 13: switch,
            }
            reason = (
                "Никита берёт знакомую операцию и освобождает второго проверяющего."
                if junior
                else "Для второго проверяющего пришлось отвлечь Артёма от журнала операций."
            ) + f" Переключение заняло {switch} ч."
        add(hours + wait, staff, wait, fix, 6 + fix, reason, 1 if fix > 2 else 0)
    else:
        add(
            15,
            {0: 3, 2: 13, 3: 9, 4: 8, 17: 5, 18: 5},
            2,
            0,
            0,
            "Аналитики вручную сверяют акции и обращения.",
        )
        add(
            39,
            {
                1: 7,
                5: 28,
                6: 13,
                7: 18,
                8: 21,
                9: 13,
                10: 16,
                11: 19,
                12: 15,
                13: 17,
                15: 6,
            },
            6,
            4,
            0,
            "Эксперт последовательно готовит расчёт и возврат.",
            1,
        )
        add(
            13,
            {0: 3, 1: 3, 3: 7, 4: 4, 5: 5, 11: 3, 12: 3},
            4,
            3,
            0,
            "Совместное согласование с владельцем продукта.",
            1,
        )
        add(
            24,
            {1: 4, 5: 3, 15: 19, 16: 17, 8: 5, 11: 3},
            4,
            5,
            0,
            "Ручная подготовка примеров и исправление расчёта.",
            1,
        )
    tests = checks()
    ready = all(t["ok"] for t in tests)
    add(
        8 if ready else 0,
        {0: 2, 1: 3, 14: 7, 15: 2, 16: 2, 17: 2, 18: 2} if ready else {},
        0,
        0,
        0,
        "Техлид принимает результат. DevOps готовит откат, поддержка получает правило возврата."
        if ready
        else "Выпуск заблокирован.",
    )
    totals = {
        k: sum(r[k] for r in rows)
        for k in (
            "hours",
            "cost",
            "work",
            "ai",
            "labor",
            "wait",
            "fix",
            "failed",
            "calls",
        )
    }
    return dict(
        **totals,
        path=path,
        rows=rows,
        loads=loads,
        over=sum(max(h - capacity[i], 0) for i, h in enumerate(loads)),
        queue=queue if ai else 19,
        trained=bool(junior),
        tests=tests,
        ready=ready,
        first=100 - totals["failed"] * 5,
    )


paths = ["".join(p) for p in product("01", repeat=3)]


# Rules use what is known before each choice, not a search over outcomes.
def recommend(prefix):
    if not prefix:
        return "1"  # expert already has returns
    if len(prefix) == 1:
        return "1" if prefix == "0" else "0"  # request help only if expert busy
    return "0" if prefix[0] == "1" or prefix == "00" else "1"


def complete(prefix):
    while len(prefix) < 3:
        prefix += recommend(prefix)
    return prefix


# The original three choices remain readable for saved projects.
routes = ["".join(p) for p in product("01", repeat=5)]


def rollout_advice(prefix):
    base = complete(prefix[:3])
    if len(prefix) < 4:
        # Prefer saving the original line amounts when a trained developer is available.
        prefix = base + ("0" if base[0] == "1" else "1")
    if len(prefix) < 5:
        slack = 80 - simulate(base)["hours"] - correction(prefix)[0]
        prefix += "1" if slack >= 7 else "0"
    return prefix


def correction(path):
    trained = path[0] == "1"
    if path[3] == "0":
        hours = 7 if trained else 12
        return (
            hours,
            {5: 4 if trained else 9, 6: 5, 12: 4, 15: 3, 4: 2},
            1,
            2,
            "Вера сохранила цену каждой позиции в заказе. При возврате сервис читает сумму из чека. "
            + (
                "Никита сам проверил вторую позицию."
                if trained
                else "Павлу пришлось сверить обе позиции после работы над возвратами."
            ),
        )
    if path[:3] == "011":
        return (
            6,
            {8: 5, 3: 3, 15: 4, 16: 3, 11: 5, 1: 2},
            0,
            2,
            "Павел сохранил версию акции. Координатор связал её с выплатами, а Лена проверила обе позиции без переключений.",
        )
    hours = 11 if path[1] == "1" else 8
    return (
        hours,
        {8: 6, 3: 4, 15: 5, 16: 4, 11: 5, 1: 2},
        3 if hours > 8 else 1,
        3,
        "Марк восстановил скидку по версии акции на дату заказа. "
        + (
            "Из-за расхождения в округлении команда повторно сверила доли."
            if hours > 8
            else "Аналитик передал проверенное правило округления из предыдущего разбора."
        ),
    )


def extended_matrix(path):
    result = matrix(path[:3])
    result.insert(
        4,
        dict(
            label="Возврат",
            title="Исправить возврат одной позиции",
            desc="Из заказа на 1 000 ₽ вернули товар с витрины за 400 ₽. В чеке за него заплатили 320 ₽. Исключить переплату 80 ₽.",
            owner=8 if path[3:4] == "1" else 12,
            review=15,
            agent=None,
            mode="HITP",
            features=[0.6, 0.9, 0.3, 0.5, 0.5],
            risks=[0.8, 0.7, 0.9],
            affinity=0.64,
            rule="QA сверяет обе позиции с чеком. Переплата блокирует выпуск.",
        ),
    )
    return result


def partial_check(use_receipt):
    items = [60000, 40000]
    paid = [x - x * 20 // 100 for x in items]

    def refund(i):
        if use_receipt:
            return paid[i]
        # Reconstruct the vintage rule in kopecks, including the seller cap.
        gross = items[i]
        seller = gross * 15 // 100
        return gross - seller - (gross * 20 // 100 - seller)

    return (
        refund(1) == 32000
        and refund(0) == 48000
        and sum(map(refund, [0, 1])) == sum(paid)
    )


def extended(path):
    manual = path == "manual"
    if not manual and path not in routes:
        raise ValueError("Ожидаются пять решений")
    r = simulate(path if manual else path[:3])
    rows = r["rows"]

    def build(title, hours, staff, wait, fix, calls, reason, failed):
        labor = sum(rates[i] * h for i, h in staff.items())
        return dict(
            title=title,
            hours=hours,
            work=sum(staff.values()),
            labor=labor,
            cost=labor + calls * 60,
            ai=calls * 60,
            calls=calls,
            staff=staff,
            wait=wait,
            fix=fix,
            reason=reason,
            failed=failed,
        )

    if manual:
        hours, staff, wait, fix, why = (
            16,
            {5: 11, 12: 8, 4: 6, 15: 7, 16: 5},
            3,
            4,
            "Разработчики сверили чек и журнал выплат по каждой позиции вручную.",
        )
    else:
        hours, staff, wait, fix, why = correction(path)
    rows.insert(
        4, build("Возврат", hours, staff, wait, fix, 0 if manual else 3, why, 1)
    )
    r["tests"].append(
        dict(
            name="Частичный возврат · 320 ₽ из 800 ₽",
            ok=partial_check(manual or path[3] == "0"),
        )
    )
    r["ready"] = all(t["ok"] for t in r["tests"])
    wave = not manual and path[4] == "1"
    if not r["ready"]:
        rows[-1] = build(
            "Выпуск", 0, {}, 0, 0, 0, "Проверки не пройдены. Выпуск остановлен.", 0
        )
    elif wave:
        extra = 7 if path[2] == "1" else 5
        rows[-1] = build(
            "Выпуск",
            8 + extra,
            {0: 2, 1: 4, 14: 10, 15: 4, 16: 4, 17: 4, 18: 3},
            extra,
            0,
            2,
            "Первые 10% покупателей получили акцию раньше остальных. Поддержка сверила обращения до расширения на всех. "
            + (
                "Лена завершала очередь, поэтому наблюдение заняло 7 ч."
                if extra == 7
                else "Два проверяющих закрыли наблюдение за 5 ч."
            ),
            0,
        )
    else:
        rows[-1] = build(
            "Выпуск",
            8,
            {0: 2, 1: 4, 14: 7, 15: 2, 16: 2, 17: 5, 18: 5, 13: 4},
            0,
            0,
            0,
            "Акция открылась одновременно для всех. Поддержка и инженер журнала выплат дежурили на случай отката.",
            0,
        )
    r.update(path=path, exposure=10 if wave else 100)
    for k in ("hours", "cost", "work", "ai", "labor", "wait", "fix", "failed", "calls"):
        r[k] = sum(row[k] for row in rows)
    r["loads"] = [sum(row["staff"].get(i, 0) for row in rows) for i in range(19)]
    r["over"] = sum(max(h - capacity[i], 0) for i, h in enumerate(r["loads"]))
    r["first"] = 100 - 5 * r["failed"]
    return r
