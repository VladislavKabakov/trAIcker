from pathlib import Path
import asyncio, json, os, sqlite3, sys, time, uuid
from contextlib import contextmanager

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / "vendor"))
from fastapi import FastAPI, WebSocket, HTTPException, Request
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from starlette.middleware.trustedhost import TrustedHostMiddleware
import uvicorn
import agents as ag
import sprint
from simulation import (
    extended,
    extended_matrix,
    routes,
    pair_options,
    coaching,
    people,
    matrix,
    simulate,
    paths,
)

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost"])
DB = Path(os.environ.get("TRACKER_DB", ROOT / "tracker.sqlite3"))
PORT = int(os.environ.get("TRACKER_PORT", 8765))
origins = {f"http://{h}:{PORT}" for h in ("127.0.0.1", "localhost")}


@contextmanager
def db():
    con = sqlite3.connect(DB, timeout=5)
    try:
        with con:
            yield con
    finally:
        con.close()


def init():
    with db() as c:
        c.executescript("""CREATE TABLE IF NOT EXISTS profiles(name TEXT PRIMARY KEY, body TEXT);
        CREATE TABLE IF NOT EXISTS runs(id TEXT PRIMARY KEY, body TEXT, updated REAL);""")
        sprint.init(c)
        c.execute(
            "INSERT OR IGNORE INTO profiles VALUES(?,?)",
            ("Текущий", json.dumps(ag.defaults())),
        )


init()


def profiles():
    with db() as c:
        result = {k: json.loads(v) for k, v in c.execute("select * from profiles")}
    for profile in result.values():
        ag.refresh_instructions(profile)
    # Older Docker volumes always defaulted to offline, with no switch in the UI.
    if ag.docker_mode() and not result["Текущий"].get("manual_mode"):
        current = result["Текущий"]
        default = ag.defaults()
        current["live"] = default["live"]
        for item, template in zip(current["agents"], default["agents"]):
            item.update(model=template["model"], effort=template["effort"])
    return result


def read_run(body):
    run = json.loads(body)
    # Older snapshots priced fictional operations at a flat rate. Keep their
    # actual hours, wages, events and decisions. The UI prices measured usage.
    result = run.get("result")
    if result and "rows" in result:
        for record in [result, *result["rows"]]:
            record.update(ai=0, calls=0, cost=record["labor"])
    return run


def history():
    with db() as c:
        return [
            read_run(row[0])
            for row in c.execute("select body from runs order by updated desc limit 80")
        ]


def load(key):
    with db() as c:
        row = c.execute("select body from runs where id=?", (key,)).fetchone()
    if not row:
        raise ValueError("Прохождение не найдено")
    return read_run(row[0])


def save(run):
    with db() as c:
        c.execute(
            "insert or replace into runs values(?,?,?)",
            (run["id"], json.dumps(run), time.time()),
        )


def validate(s):
    if (
        not isinstance(s, dict)
        or not isinstance(s.get("live"), bool)
        or type(s.get("timeout")) != int
        or not 1 <= s["timeout"] <= 60
    ):
        raise ValueError("Укажите время ожидания от 1 до 60 секунд.")
    allowed = ag.models()
    if len(s["agents"]) != 4:
        raise ValueError("Нужно четыре роли")
    for a in s["agents"]:
        if (
            a["effort"] not in allowed.get(a["model"], [])
            or not isinstance(a["instruction"], str)
            or not 1 <= len(a["instruction"].strip()) <= 700
        ):
            raise ValueError("Проверьте модель, режим и инструкцию")
    return dict(
        live=s["live"],
        timeout=s["timeout"],
        agents=[
            {k: a[k] for k in ("instruction", "model", "effort")} for a in s["agents"]
        ],
    )


@app.get("/api/state")
def state():
    with db() as c:
        board = sprint.items(c)
    prefixes = [""] + list(dict.fromkeys(p[:n] for n in (1, 2, 3) for p in paths))
    return dict(
        codex=ag.available(),
        sprint=board,
        pairs=pair_options(),
        v2=dict(
            results={p: extended(p) for p in routes + ["manual"]},
            plans={
                p: extended_matrix(p)
                for n in range(6)
                for p in sorted({s[:n] for s in routes})
            },
        ),
        models=ag.models(),
        roles=ag.ROLES,
        people=people,
        profiles=profiles(),
        history=history(),
        defaults=ag.defaults(),
        plans={p: matrix(p) for p in prefixes},
        results={p: simulate(p) for p in paths + ["manual"]},
    )


@app.post("/api/sprint")
async def update_sprint(request: Request):
    if request.headers.get("origin") not in origins:
        raise HTTPException(403)
    try:
        item = await request.json()
        with db() as c:
            sprint.save(c, item, len(people))
            return sprint.items(c)
    except sprint.Conflict:
        raise HTTPException(409, "Задача изменена в другом окне. Обновите страницу.")
    except ValueError:
        raise HTTPException(400, "Проверьте название, исполнителя, оценку и статус.")


@app.post("/api/settings")
async def config(request: Request):
    if request.headers.get("origin") not in origins:
        raise HTTPException(403)
    try:
        data = await request.json()
        s = validate(data["settings"])
        if ag.docker_mode():
            s["manual_mode"] = True
        name = data.get("name", "").strip()[:40]
        with db() as c:
            for n in set(["Текущий", name]) - {""}:
                c.execute(
                    "insert or replace into profiles values(?,?)", (n, json.dumps(s))
                )
        return profiles()
    except (ValueError, TypeError, KeyError, AttributeError) as e:
        raise HTTPException(400, str(e))


def restore_cards(run, n):
    result = {}
    for key, card in run.get("cards", {}).items():
        log = [entry for entry in card.get("log", []) if entry["step"] <= n]
        if log:
            result[key] = {**log[-1], "log": log}
    return result


def prepare(data):
    op = data["op"]
    cfg = profiles()["Текущий"]
    if op == "start":
        run = dict(
            id=uuid.uuid4().hex,
            version=2,
            guidance=True,
            cards={},
            path="",
            events=[],
            config=cfg,
            created=int(time.time() * 1000),
        )
        return run, 0
    run = load(data["id"])
    if op == "replay":
        n = data["index"]
        if type(n) != int or not 0 <= n < len(run["path"]):
            raise ValueError("Неверный шаг")
        return dict(
            id=uuid.uuid4().hex,
            parent=run["id"],
            inherited=n + 1,
            guidance=run.get("guidance",False),
            version=run.get("version", 1),
            cards=restore_cards(run, n),
            path=run["path"][:n],
            events=run["events"][: n + 1],
            config=run["config"],
            created=int(time.time() * 1000),
        ), None
    if (
        op != "step"
        or data["choice"] not in ("0", "1")
        or data["path"] != run["path"]
        or len(run["path"]) >= (5 if run.get("version") == 2 else 3)
    ):
        raise ValueError("Этот шаг уже пройден. Обновите страницу.")
    run["path"] += data["choice"]
    return run, len(run["path"])


async def advance(data, ws):
    run, role = prepare(data)
    if role is not None:
        if role >= 4:
            # Previously completed rows are independent of later choices.
            outcome = extended(run["path"].ljust(5, "0"))["rows"][role]
            event = dict(role=-1, source="human", text=outcome["reason"], seconds=0)
        elif role == 2 and run["path"][1] == "0":
            event = dict(
                role=-1,
                source="human",
                text="Алина согласовала доплату из бюджета акции. Продавец получит 850 ₽, из них 800 ₽ заплатит покупатель и 50 ₽ добавит площадка.",
                seconds=0,
            )
        else:
            await ws.send_json(dict(busy=role))
            previous = " / ".join(e["text"] for e in run["events"][-2:])
            event = await asyncio.to_thread(
                ag.call, role, run["path"], run["config"], previous
            )
        if role == 2 and event["role"] == 2:
            event["decision"] = (
                "Алина согласовала доплату в 50 ₽. Продавец получит 850 ₽."
            )
        if run.get("guidance"):
            event["coaching"] = coaching(run["path"])
        event["id"] = uuid.uuid4().hex
        run["events"].append(event)
    if run.get("version") == 2:
        if len(run["path"]) == 5:
            run["result"] = extended(run["path"])
    elif len(run["path"]) == 3:
        run["result"] = simulate(run["path"])
    save(run)
    return run


lock = asyncio.Lock()


@app.post("/api/card")
async def update_card(request: Request):
    if request.headers.get("origin") not in origins:
        raise HTTPException(403)
    data = await request.json()
    async with lock:
        run = load(data["id"])
        if run["path"] != data["path"]:
            raise HTTPException(409, "Этап изменился. Обновите страницу.")
        c = data["card"]
        if not (
            isinstance(c["title"], str)
            and c["title"].strip()
            and len(c["title"]) <= 120
            and type(c["owner"]) is int
            and c["owner"] in range(19)
            and c["status"] in range(4)
            and isinstance(c["note"], str)
            and len(c["note"]) <= 1500
        ):
            raise HTTPException(400, "Проверьте поля карточки")
        k = c.get("key") or "EXT-" + uuid.uuid4().hex[:6]
        cards = run.setdefault("cards", {})
        if not (k.startswith("EXT-") or k.startswith("BF-")):
            raise HTTPException(400)
        item = dict(
            key=k,
            owner=c["owner"],
            title=c["title"].strip(),
            note=c["note"],
            status=c["status"],
            step=len(run["path"]),
        )
        log = cards.get(k, {}).get("log", [])
        item["log"] = log + [{**item, "at": int(time.time() * 1000)}]
        cards[k] = item
        save(run)
        return run


@app.websocket("/api/session")
async def session(ws: WebSocket):
    if ws.headers.get("origin") not in origins:
        return await ws.close(code=1008)
    await ws.accept()
    try:
        data = await asyncio.wait_for(ws.receive_json(), 5)
        if lock.locked():
            raise ValueError("Сейчас выполняется другой запрос")
        async with lock:
            result = await advance(data, ws)
        await ws.send_json(dict(run=result))
    except (ValueError, TypeError, KeyError, TimeoutError) as e:
        await ws.send_json(dict(error=str(e) or "Неверный запрос"))
    except Exception:
        import traceback

        traceback.print_exc()
        try:
            await ws.send_json(
                dict(error="Не удалось подтвердить шаг. Проверьте историю.")
            )
        except Exception:
            pass


@app.get("/api/health")
def health():
    return {"app": "traicker-black-friday"}


@app.get("/")
def index():
    return FileResponse(
        ROOT / "public/index.html", headers={"Cache-Control": "no-store"}
    )


app.mount("/static", StaticFiles(directory=ROOT / "public"))
if __name__ == "__main__":
    import webbrowser, urllib.request, threading

    address = f"http://127.0.0.1:{PORT}"
    if "--open" in sys.argv:
        try:
            if (
                json.load(urllib.request.urlopen(address + "/api/health", timeout=1))[
                    "app"
                ]
                == "traicker-black-friday"
            ):
                webbrowser.open(address)
                sys.exit(0)
        except Exception:
            pass
        threading.Timer(1, lambda: webbrowser.open(address)).start()
    print("trAIcker ·", address)
    uvicorn.run(
        app,
        host=os.getenv("TRACKER_BIND", "127.0.0.1"),
        port=PORT,
        ws_max_size=65536,
        access_log=False,
    )
