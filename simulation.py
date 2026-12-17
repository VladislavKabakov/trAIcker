"""Deterministic pilot. All rates, calendars and work estimates are synthetic."""

from itertools import product

names = "Алина Волкова,Илья Левин,Софья Ким,Роман Лапин,Мария Боброва,Павел Орлов,Никита Рощин,Кира Соколова,Марк Ли,Денис Котов,Яна Фролова,Максим Белов,Вера Лукина,Артём Горин,Олег Зорин,Лена Романова,Тимур Юдин,Ася Миронова,Лев Серов".split(
    ","
)
jobs = (
    ["Владелец продукта", "Техлид"]
    + ["Аналитик"] * 3
    + ["Разработчик"] * 9
    + ["DevOps", "Инженер по тестированию", "Инженер по тестированию", "Поддержка", "Поддержка"]
)
areas = "Условия акции,Допуск к выпуску,Правила скидки,Доля продавца,Сценарии отмены,Расчёт возвратов,Распределение скидки,Корзина,Расчёт цены,Личный кабинет,Промокоды,Выплаты,История заказа,Журнал операций,Выкладка и откат,Финансовые проверки,Повторные проверки,Запросы покупателей,Обратная связь".split(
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
        "Сравнить скидку для покупателя с суммой, которую готов оплатить продавец.",
        2,
        0,
        0,
        "HITP",
        [0.7, 0.6, 0.4, 0.7, 0.8],
        [0.7, 0.6, 0.5],
        "Софья сверяет условия акции с договором продавца.",
    ),
    (
        "Разработка",
        "Рассчитать долю продавца",
        "Рассчитать долю продавца и сохранить её в заказе на случай возврата.",
        5,
        1,
        1,
        "HITP",
        [0.8, 0.9, 0.3, 0.3, 0.2],
        [0.6, 0.8, 0.6],
        "Илья проверяет формулу Павла на заказах с разными скидками.",
    ),
    (
        "Согласование",
        "Согласовать доплату в 50 ₽",
        "Решить, может ли площадка доплатить продавцу 50 ₽ из бюджета акции.",
        0,
        3,
        2,
        "HIC",
        [0.2, 0.5, 0.7, 0.9, 1],
        [0.9, 0.8, 0.8],
        "Алина утверждает доплату после сверки выплат и возвратов.",
    ),
    (
        "Проверка",
        "Проверить полный возврат",
        "При отмене всего заказа вернуть покупателю 800 ₽ и отменить обе части скидки.",
        15,
        16,
        3,
        "HOTL",
        [0.95, 0.8, 0.1, 0.1, 0.1],
        [0.4, 0.6, 0.3],
        "Если сумма возврата расходится с чеком, Лена приостанавливает выпуск до повторной проверки.",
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
            rule = "Никита рассчитывает скидку самостоятельно, затем сверяет ответ с ИИ и показывает расчёт Павлу."
        if i == 1 and path.startswith("0"):
            mode = "HIC"
            rule = "ИИ предлагает формулу. Павел сверяет обе суммы с договором, Илья утверждает расчёт."
        if i == 3 and path.startswith("11"):
            mode = "HITP"
            rule = "Лена сначала рассчитывает скидку на заказе с копейками. После ответа агента она сверяет с чеком каждую строку."
        if i == 2 and len(path) > 1 and path[1] == "0":
            agent = None
            mode = "HAM"
        if i == 4:
            mode = "HAM"
        if i == 1 and not path:
            owner = 1
            review = 5
            rule = "Расчёт и проверку должны выполнить разные люди."
        if i == 2 and len(path) < 2:
            agent = None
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
            "При полном возврате покупатель получает 800 ₽, обе части скидки отменяются",
            refund(*amounts(100000, 20, 15)) == (80000, -15000, -5000),
        ),
        ("Из 1 000 ₽ покупатель платит 800 ₽, продавец покрывает 150 ₽, площадка добавляет 50 ₽", amounts(100000, 20, 15) == (80000, 15000, 5000)),
        ("При скидке 10% продавец покрывает все 100 ₽", amounts(100000, 10, 15) == (90000, 10000, 0)),
        ("Для заказа на 999,99 ₽ сумма платежа и обеих частей скидки совпадает с ценой до акции", sum(amounts(99999, 20, 15)) == 99999),
    ]
    return [dict(name=n, ok=ok) for n, ok in cases]


def coaching(prefix):
    """Case facts known at this point, never inferred from live model prose."""
    learner = prefix.startswith("1")
    # Extra exercise: application of the same 20% discount to each line vs
    # to the whole receipt, in kopecks, with commercial rounding.
    lines = (60002, 40002)
    def discount(price):
        return (price * 20 + 50) // 100
    by_line = sum(discount(v) for v in lines)
    by_order = discount(sum(lines))
    # In this branch the simulated review accepted the coordinator's
    # whole-order rule without specifying line-level allocation.
    missed = prefix.startswith("11") and by_order != by_line
    split = len(prefix) >= 3 and prefix[2] == "0"
    receipt = len(prefix) >= 4 and prefix[3] == "0"
    return dict(
        learned=learner,
        assistedQA=learner and split,
        assistedRefund=learner and receipt,
        missed=missed,
        extraQA=2 if missed else 0,
        rounding=dict(lines=list(lines), byLine=by_line, byOrder=by_order) if missed else None,
        # The control activates before the next agent call.
        reviewed=missed and len(prefix)>=3,
    )


def simulate(path):
    if path != "manual" and (len(path) != 3 or set(path) - set("01")):
        raise ValueError("Ожидаются три решения")
    ai = path != "manual"
    junior, coord, serial = map(int, path if ai else "000")
    training = coaching(path if ai else "")
    rows = []
    loads = [0] * 19

    def add(hours, staff, wait, fix, reason, failed=0):
        for i, h in staff.items():
            loads[i] += h
        labor = sum(rates[i] * h for i, h in staff.items())
        rows.append(
            dict(
                title=tasks[len(rows)][0],
                hours=hours,
                work=sum(staff.values()),
                labor=labor,
                cost=labor,
                ai=0,
                calls=0,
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
            "При скидке 20% покупатель заплатит 800 ₽ за заказ на 1 000 ₽. По договору продавец покроет только 150 ₽ из 200 ₽ скидки.",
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
            "Никита рассчитал доли скидки, пока Павел занимался возвратами. Ошибку в округлении исправили за 2 ч."
            if junior
            else "Павел вернулся к работе над возвратами после того, как Илья принял его формулу без правок.",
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
            (
                f"Координатор указал, где учесть доплату при возврате. Павел проверил расчёт за час, ещё {fix} ч ушло на исправление округления."
                if coord
                else f"Роман и Павел смогли встретиться через {wait} ч. Они сверили выплаты и уточнили, как отменять доплату при возврате."
            ),
            coord,
        )
        # A coordinator can localize changes when the expert has no time to brief QA.
        # With a trained partner the extra rounding rule must also be checked.
        queue = 10 + 4 * (1 - junior) * (1 - coord) + training["extraQA"]
        wait = max(0, queue - (9 if serial else 12))
        if serial:
            fix = 1 + coord
            hours = queue + 5 + fix
            staff = {1: 2, 5: 1, 15: queue, 16: 6, 8: fix, 11: 2}
            reason = (
                f"Лена одна проверила возвраты за {queue} ч. Ещё {wait} ч команда ждала, пока она освободится."
                if wait else f"Лена проверила возвраты за {queue} ч без дополнительного ожидания."
            )
        else:
            switch = 2 if training["assistedQA"] else 6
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
                f"Лена и Тимур работали параллельно, по {queue // 2} ч каждый. "
                + ("Никита потратил 2 ч на задачи Тимура." if junior
                   else "Чтобы освободить Тимура, Артём на 6 ч отложил работу над журналом операций.")
            )
        if training["missed"]:
            reason += " В эти часы входят 2 чел.-ч на проверку округления по строкам чека."
        add(hours + wait, staff, wait, fix, reason, 1 if fix > 2 else 0)
    else:
        add(
            15,
            {0: 3, 2: 13, 3: 9, 4: 8, 17: 5, 18: 5},
            2,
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
            "Павел сначала рассчитывает скидку, затем настраивает возвраты.",
            1,
        )
        add(
            13,
            {0: 3, 1: 3, 3: 7, 4: 4, 5: 5, 11: 3, 12: 3},
            4,
            3,
            "Алина согласует доплату с аналитиком и разработчиком.",
            1,
        )
        add(
            24,
            {1: 4, 5: 3, 15: 19, 16: 17, 8: 5, 11: 3},
            4,
            5,
            "Лена и Тимур вручную готовят примеры, а Марк исправляет расчёт.",
            1,
        )
    tests = checks()
    ready = all(t["ok"] for t in tests)
    add(
        8 if ready else 0,
        {0: 2, 1: 3, 14: 7, 15: 2, 16: 2, 17: 2, 18: 2} if ready else {},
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
        trained=training["learned"],
        coaching=training,
        tests=tests,
        ready=ready,
        first=100 - totals["failed"] * 5,
    )


paths = ["".join(p) for p in product("01", repeat=3)]


def pair_options():
    # Only use the initial and development stages. No look-ahead to later votes.
    options = []
    for key, owner, reviewer, mentor in (("0",5,1,False),("1",6,5,True)):
        rows = simulate(key+"00")["rows"][:2]
        load = lambda i: sum(row["staff"].get(i,0) for row in rows)
        options.append(dict(
            key=key, owner=owner, reviewer=reviewer, mentor=mentor,
            ownerHours=load(owner), reviewHours=load(reviewer),
            available=load(owner)<=capacity[owner] and load(reviewer)<=capacity[reviewer],
            hours=rows[1]["hours"], labor=rows[1]["labor"],
        ))
    return options


# The original three choices remain readable for saved projects.
routes = ["".join(p) for p in product("01", repeat=5)]


def correction(path):
    trained = coaching(path)["assistedRefund"]
    if path[3] == "0":
        hours = 7 if trained else 12
        return (
            hours,
            {5: 4 if trained else 9, 6: 5, 12: 4, 15: 3, 4: 2},
            1,
            2,
            "Вера настроила возврат по чеку с учётом скидки. "
            + ("Никита помог Павлу сверить суммы с чеком."
               if trained else "На сверку обеих сумм Павел потратил 9 ч."),
        )
    if path[:3] == "011":
        return (
            6,
            {8: 5, 3: 3, 15: 4, 16: 3, 11: 5, 1: 2},
            0,
            2,
            "Марк взял правила из архива акции. Координатор уже нашёл нужные условия выплат, а Лена проверила обе позиции, поэтому повторное согласование не понадобилось.",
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
            else "Правила округления Роман и Павел уже сверили при согласовании выплат."
        ),
    )


def extended_matrix(path):
    result = matrix(path[:3])
    result.insert(
        4,
        dict(
            label="Возврат",
            title="Исправить возврат одной позиции",
            desc="При возврате одного товара сервис должен вернуть его цену после скидки.",
            owner=8 if path[3:4] == "1" else 12,
            review=15,
            agent=None,
            mode="HAM",
            features=[0.6, 0.9, 0.3, 0.5, 0.5],
            risks=[0.8, 0.7, 0.9],
            affinity=0.64,
            rule="Лена сверяет оба товара с чеком и останавливает выпуск при любом расхождении.",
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

    def build(title, hours, staff, wait, fix, reason, failed):
        labor = sum(rates[i] * h for i, h in staff.items())
        return dict(
            title=title,
            hours=hours,
            work=sum(staff.values()),
            labor=labor,
            cost=labor,
            ai=0,
            calls=0,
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
        4, build("Возврат", hours, staff, wait, fix, why, 1)
    )
    r["tests"].append(
        dict(
            name="За второй товар покупателю возвращают 320 ₽ из 800 ₽",
            ok=partial_check(manual or path[3] == "0"),
        )
    )
    r["ready"] = all(t["ok"] for t in r["tests"])
    wave = not manual and path[4] == "1"
    if not r["ready"]:
        rows[-1] = build(
            "Выпуск", 0, {}, 0, 0, "Проверки не пройдены. Выпуск остановлен.", 0
        )
    elif wave:
        extra = 7 if path[2] == "1" else 5
        rows[-1] = build(
            "Выпуск",
            8 + extra,
            {0: 2, 1: 4, 14: 10, 15: 4, 16: 4, 17: 4, 18: 3},
            extra,
            0,
            f"Сначала скидку получили 10% покупателей. Команда следила за заказами и обращениями {extra} ч, затем открыла акцию для всех.",
            0,
        )
    else:
        rows[-1] = build(
            "Выпуск",
            8,
            {0: 2, 1: 4, 14: 7, 15: 2, 16: 2, 17: 5, 18: 5, 13: 4},
            0,
            0,
            "Скидку сразу получили все покупатели. На случай сбоя Артём и сотрудники поддержки остались на дежурстве.",
            0,
        )
    r.update(path=path, exposure=10 if wave else 100, coaching=coaching("" if manual else path))
    for k in ("hours", "cost", "work", "ai", "labor", "wait", "fix", "failed", "calls"):
        r[k] = sum(row[k] for row in rows)
    r["loads"] = [sum(row["staff"].get(i, 0) for row in rows) for i in range(19)]
    r["over"] = sum(max(h - capacity[i], 0) for i, h in enumerate(r["loads"]))
    r["first"] = 100 - 5 * r["failed"]
    return r
