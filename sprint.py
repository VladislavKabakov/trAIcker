"""Sprint items are independent of the immutable scenario estimates."""

import json
import uuid

# id, lane, owner, priority, estimate, title, acceptance criteria
seed = [
    (
        "BF-100",
        0,
        0,
        0,
        80,
        "Чёрная пятница",
        "Запустить скидку 20% за 10 рабочих дней. Для заказа на 1 000 ₽ покупатель платит 800 ₽, продавец покрывает 150 ₽. Согласовать оставшиеся 50 ₽ и проверить возврат каждой позиции.",
    ),
    (
        "PAY-421",
        0,
        11,
        0,
        12,
        "Исключить повторное списание",
        "Если платёжный сервис присылает одно подтверждение дважды, в выписке покупателя должна остаться одна операция.",
    ),
    (
        "CAT-308",
        0,
        9,
        1,
        8,
        "Фильтр по сроку доставки",
        "Добавить в каталог варианты «Сегодня» и «Завтра». Учитывать адрес и остаток на ближайшем складе.",
    ),
    (
        "RET-119",
        0,
        4,
        1,
        6,
        "Возврат товара без упаковки",
        "Собрать исключения по категориям и передать поддержке таблицу с примерами допустимых возвратов.",
    ),
    (
        "ORD-266",
        0,
        12,
        2,
        4,
        "Скачать чек из истории заказов",
        "Добавить ссылку на чек к каждому оплаченному заказу. При отмене показывать и исходный чек, и чек возврата.",
    ),
    (
        "SUP-152",
        0,
        18,
        2,
        5,
        "Сгруппировать жалобы на доставку",
        "Разделить обращения за неделю по причинам и городам. Выделить три самых частых сбоя и приложить примеры.",
    ),
    (
        "CART-87",
        1,
        7,
        0,
        16,
        "Сохранить корзину после входа",
        "Объединить гостевую корзину с сохранённой. Совпадающие позиции суммировать до доступного остатка.",
    ),
    (
        "PRC-174",
        1,
        8,
        1,
        10,
        "Цена товара с бонусами",
        "Рассчитать цену после списания баллов. Цена в карточке, корзине и на экране оплаты должна совпадать.",
    ),
    (
        "DEL-205",
        1,
        6,
        1,
        12,
        "Смена пункта выдачи",
        "Разрешить смену пункта до передачи посылки курьеру. После подтверждения обновить срок доставки в заказе.",
    ),
    (
        "OPS-43",
        1,
        14,
        0,
        16,
        "Подготовить витрину к пику заказов",
        "Проверить витрину при тройной нагрузке. Зафиксировать время ответа и условия возврата к предыдущей версии.",
    ),
    (
        "RET-117",
        1,
        5,
        1,
        14,
        "Вернуть оплату за доставку",
        "При отмене всего заказа до отправки вернуть и стоимость товаров, и стоимость доставки. Проверить баланс операции.",
    ),
    (
        "PAY-418",
        2,
        15,
        0,
        6,
        "Оплата двумя картами",
        "Сверить итоговую сумму по двум списаниям. Проверить отмену первой операции при отказе второго банка.",
    ),
    (
        "PROMO-62",
        2,
        10,
        1,
        5,
        "Срок действия промокода",
        "Проверить применение кода за минуту до и после полуночи в трёх часовых поясах.",
    ),
    (
        "ORD-258",
        2,
        16,
        1,
        8,
        "Разделение заказа по складам",
        "Проверить, что для двух посылок видны отдельные статусы и один общий итог без повторной оплаты.",
    ),
    (
        "SEL-92",
        2,
        3,
        2,
        4,
        "Сверить отчёт о комиссиях",
        "Сравнить комиссию в отчёте продавца и журнале выплат на заказах со скидкой и частичным возвратом.",
    ),
    (
        "CAT-301",
        3,
        2,
        1,
        6,
        "Правила сортировки выдачи",
        "Зафиксировать порядок при одинаковой цене. Доступные товары должны идти выше позиций без остатка.",
    ),
    (
        "SUP-148",
        3,
        17,
        2,
        3,
        "Шаблоны ответов по возвратам",
        "Подготовить примеры для полного и частичного возврата. Указать сроки зачисления и канал обращения.",
    ),
    (
        "OPS-39",
        3,
        1,
        0,
        8,
        "План отката сервиса цен",
        "Определить дежурного, пороги ошибок и порядок отката. Проверить восстановление последней корректной цены.",
    ),
    (
        "PAY-409",
        3,
        13,
        1,
        7,
        "Журнал изменений платежа",
        "Сохранить время, статус и источник каждого изменения. Исключить из журнала данные банковской карты.",
    ),
    (
        "ORD-251",
        3,
        12,
        2,
        4,
        "Повторить прошлый заказ",
        "Добавить в корзину доступные позиции прошлого заказа по актуальной цене и показать список недоступных товаров.",
    ),
]
SCENARIO = "BF-100"


def init(conn):
    conn.execute(
        "CREATE TABLE IF NOT EXISTS sprint (id TEXT PRIMARY KEY, body TEXT NOT NULL, revision INTEGER NOT NULL)"
    )
    for key, status, owner, priority, hours, title, description in seed:
        item = dict(
            key=key,
            status=status,
            owner=owner,
            priority=priority,
            hours=hours,
            title=title,
            description=description,
            note="",
            archived=False,
        )
        conn.execute(
            "INSERT OR IGNORE INTO sprint VALUES(?,?,0)",
            (key, json.dumps(item, ensure_ascii=False)),
        )


def items(conn):
    return [
        dict(json.loads(body), revision=revision)
        for body, revision in conn.execute(
            "SELECT body,revision FROM sprint ORDER BY rowid"
        )
    ]


class Conflict(Exception):
    pass


def save(conn, data, staff_count):
    if not isinstance(data, dict):
        raise ValueError
    item = {}
    for field, limit in (("title", 110), ("description", 1600), ("note", 1200)):
        v = data.get(field)
        if not isinstance(v, str) or len(v) > limit:
            raise ValueError
        item[field] = v.strip()
    if not item["title"]:
        raise ValueError
    for field, bounds in (
        ("status", range(4)),
        ("priority", range(3)),
        ("owner", range(staff_count)),
        ("hours", range(1, 801)),
    ):
        v = data.get(field)
        if type(v) is not int or v not in bounds:
            raise ValueError
        item[field] = v
    if type(data.get("archived")) is not bool:
        raise ValueError
    item["archived"] = data["archived"]
    key = data.get("key")
    if not isinstance(key, str):
        raise ValueError
    if not key:
        if item["archived"]:
            raise ValueError
        item["key"] = "MP-" + uuid.uuid4().hex[:6].upper()
        conn.execute(
            "INSERT INTO sprint VALUES(?,?,0)",
            (item["key"], json.dumps(item, ensure_ascii=False)),
        )
        return
    revision = data.get("revision")
    if type(revision) is not int or not 0 <= revision < 2**53:
        raise ValueError
    item["key"] = key
    if key == SCENARIO:
        _, _, _, _, hours, title, description = seed[0]
        if item["archived"] or (item["title"], item["description"], item["hours"]) != (
            title,
            description,
            hours,
        ):
            raise ValueError
    changed = conn.execute(
        "UPDATE sprint SET body=?, revision=revision+1 WHERE id=? AND revision=?",
        (json.dumps(item, ensure_ascii=False), key, revision),
    )
    if not changed.rowcount:
        raise Conflict
