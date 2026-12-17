"""Sprint items are independent of the immutable scenario estimates."""

from hashlib import sha256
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
        "За 10 рабочих дней запустить скидку 20% для всех покупателей. В заказе на 1 000 ₽ продавец покрывает 150 ₽ из 200 ₽ скидки. Нужно согласовать доплату в 50 ₽ и проверить, сколько покупатель получит при возврате каждого товара.",
    ),
    (
        "PAY-421",
        0,
        11,
        0,
        12,
        "Исключить повторное списание",
        "При повторном подтверждении одного платежа банк должен списать деньги только один раз.",
    ),
    (
        "CAT-308",
        0,
        9,
        1,
        8,
        "Фильтр по сроку доставки",
        "Показывать в фильтрах «Сегодня» и «Завтра» только те товары, которые есть на складе и можно вовремя доставить по адресу покупателя.",
    ),
    (
        "RET-119",
        0,
        4,
        1,
        6,
        "Возврат товара без упаковки",
        "Подготовить для поддержки список товаров, которые можно принять без упаковки, и привести примеры спорных случаев.",
    ),
    (
        "ORD-266",
        0,
        12,
        2,
        4,
        "Скачать чек из истории заказов",
        "Покупатель должен иметь возможность скачать чек из заказа. После возврата ему нужны оба чека — покупки и возврата.",
    ),
    (
        "SUP-152",
        0,
        18,
        2,
        5,
        "Сгруппировать жалобы на доставку",
        "Сгруппировать обращения за неделю по городам и причинам, затем привести примеры трёх самых частых проблем.",
    ),
    (
        "CART-87",
        1,
        7,
        0,
        16,
        "Сохранить корзину после входа",
        "После входа объединить обе корзины. Если один товар есть в каждой из них, сложить количество в пределах остатка на складе.",
    ),
    (
        "PRC-174",
        1,
        8,
        1,
        10,
        "Цена товара с бонусами",
        "После списания баллов покупатель должен видеть одну и ту же цену в карточке товара, корзине и на экране оплаты.",
    ),
    (
        "DEL-205",
        1,
        6,
        1,
        12,
        "Смена пункта выдачи",
        "До передачи заказа курьеру покупатель может выбрать другой пункт выдачи. При смене пункта нужно обновить дату доставки.",
    ),
    (
        "OPS-43",
        1,
        14,
        0,
        16,
        "Подготовить витрину к пику заказов",
        "Измерить время ответа витрины при тройной нагрузке и определить, когда возвращаться к предыдущей версии.",
    ),
    (
        "RET-117",
        1,
        5,
        1,
        14,
        "Вернуть оплату за доставку",
        "Если заказ отменили до отправки, покупателю должна вернуться вся сумма, включая доставку.",
    ),
    (
        "PAY-418",
        2,
        15,
        0,
        6,
        "Оплата двумя картами",
        "Сумма списаний с двух карт должна совпадать с ценой заказа. Если второй банк отклонил платёж, первое списание нужно отменить.",
    ),
    (
        "PROMO-62",
        2,
        10,
        1,
        5,
        "Срок действия промокода",
        "Проверить в трёх часовых поясах, что промокод действует за минуту до местной полуночи и перестаёт действовать через минуту после неё.",
    ),
    (
        "ORD-258",
        2,
        16,
        1,
        8,
        "Разделение заказа по складам",
        "Если товары едут с разных складов, покупатель должен видеть статус каждой посылки и общую сумму заказа без повторного списания.",
    ),
    (
        "SEL-92",
        2,
        3,
        2,
        4,
        "Сверить отчёт о комиссиях",
        "На заказах со скидкой и частичным возвратом сверить комиссию в отчёте продавца с журналом выплат.",
    ),
    (
        "CAT-301",
        3,
        2,
        1,
        6,
        "Правила сортировки выдачи",
        "При равной цене сначала показывать товары в наличии, затем те, что закончились.",
    ),
    (
        "SUP-148",
        3,
        17,
        2,
        3,
        "Шаблоны ответов по возвратам",
        "На примерах полного и частичного возврата объяснить покупателю, когда вернутся деньги и куда обращаться при задержке.",
    ),
    (
        "OPS-39",
        3,
        1,
        0,
        8,
        "План отката сервиса цен",
        "Указать, кто и при какой частоте ошибок вернёт предыдущую версию сервиса. Проверить, что после отката восстановилась верная цена.",
    ),
    (
        "PAY-409",
        3,
        13,
        1,
        7,
        "Журнал изменений платежа",
        "Для каждого изменения платежа записывать время, новый статус и источник изменения без реквизитов карты.",
    ),
    (
        "ORD-251",
        3,
        12,
        2,
        4,
        "Повторить прошлый заказ",
        "Добавить в корзину товары из прошлого заказа по текущим ценам и отдельно показать, чего уже нет в наличии.",
    ),
]
SCENARIO = "BF-100"


# Update only the original demo descriptions, including cards moved by the user.
OLD_COPY = {
    "BF-100": "1ea4b73f9785d363",
    "PAY-421": "ed1b1839180807a9",
    "CAT-308": "758b8ebe602f535c",
    "RET-119": "bd61430e3111eac1",
    "ORD-266": "03c62ddfc2ca43e7",
    "SUP-152": "5e1663845c42319b",
    "CART-87": "aa42f945e2f655b5",
    "PRC-174": "974610f7dd33a3b3",
    "DEL-205": "ae46a942ce848c6f",
    "OPS-43": "0da45bbf516617fd",
    "RET-117": "5e091aa7ef782888",
    "PAY-418": "3f20fe9d13b46613",
    "PROMO-62": "1c763da80286af8e",
    "ORD-258": "b14fa74a3bcb257f",
    "SEL-92": "2f9869d3668629d6",
    "CAT-301": "4ad86b1db5e2c4bf",
    "SUP-148": "eced79b2430cf07b",
    "OPS-39": "2f7c669199e72965",
    "PAY-409": "ba9363f39e711e3d",
    "ORD-251": "cb30a7765b8d5810",
}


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
        saved = conn.execute("SELECT body FROM sprint WHERE id=?", (key,)).fetchone()
        if saved:
            existing = json.loads(saved[0])
            digest = sha256(existing["description"].encode()).hexdigest()[:16]
            if digest == OLD_COPY.get(key):
                existing["description"] = description
                conn.execute(
                    "UPDATE sprint SET body=?, revision=revision+1 WHERE id=?",
                    (json.dumps(existing, ensure_ascii=False), key),
                )
            continue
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
