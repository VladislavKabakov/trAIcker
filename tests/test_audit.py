"""Independent checks for replay, arithmetic and failure recovery. Temporary DB only."""

import asyncio
import json
import os
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch, AsyncMock

tmp = tempfile.TemporaryDirectory()
os.environ["TRACKER_DB"] = str(Path(tmp.name) / "initial.db")
import server
import simulation as sim
import agents


class Audit(unittest.TestCase):
    def setUp(self):
        self.home = tempfile.TemporaryDirectory()
        self.addCleanup(self.home.cleanup)
        for obj, key, value in [
            (server, "DB", Path(self.home.name) / "run.db"),
            (agents, "available", lambda: False),
        ]:
            p = patch.object(obj, key, value)
            p.start()
            self.addCleanup(p.stop)
        server.init()
        self.ws = AsyncMock()

    async def finish(self, run, path):
        for v in path[len(run["path"]) :]:
            run = await server.advance(
                dict(op="step", id=run["id"], path=run["path"], choice=v), self.ws
            )
            self.assertEqual(len(run["events"]), 1 + len(run["path"]))
            self.assertEqual("result" in run, len(run["path"]) == 5)
        return run

    def test_160_forks(self):
        async def replay():
            for path in sim.routes:
                root = await self.finish(
                    await server.advance(dict(op="start"), self.ws), path
                )
                original = server.load(root["id"])
                for i in range(5):
                    other = path[:i] + str(1 - int(path[i])) + path[i + 1 :]
                    fork = await server.advance(
                        dict(op="replay", index=i, id=root["id"]), self.ws
                    )
                    self.assertEqual(fork["events"], original["events"][: i + 1])
                    fork = await self.finish(fork, other)
                    self.assertEqual(fork["result"], sim.extended(other))
                    self.assertEqual(
                        fork["result"]["rows"][: i + 1], root["result"]["rows"][: i + 1]
                    )
                    self.assertEqual(server.load(root["id"]), original)
                    self.assertEqual(fork["parent"], root["id"])
                    self.assertNotEqual(fork["id"], root["id"])
                    self.assertEqual(
                        fork["events"][2]["role"], 2 if other[1] == "1" else -1
                    )

        asyncio.run(replay())

    def test_independent_accounting(self):
        # Compare the public payload against the per-person ledger. No total from simulate().
        snapshot = json.loads(json.dumps(server.state()))
        for group in [snapshot, snapshot["v2"]]:
            for path, r in group["results"].items():
                gross, elapsed, headroom = (
                    0,
                    0,
                    [p["capacity"] for p in snapshot["people"]],
                )
                for row in r["rows"]:
                    labor = 0
                    for employee, work in row["staff"].items():
                        self.assertGreater(work, 0)
                        headroom[int(employee)] -= work
                        labor += snapshot["people"][int(employee)]["rate"] * work
                    self.assertEqual((row["calls"],row["ai"]), (0,0))
                    total = labor
                    self.assertEqual(total, row["cost"])
                    gross += total
                    elapsed += row["hours"]
                self.assertEqual(
                    (r["hours"], r["cost"], r["over"]),
                    (elapsed, gross, -sum(min(h, 0) for h in headroom)),
                )
                if path != "manual":
                    for task in group["plans"][path]:
                        repeat, depth, creative, ambiguity, social = task["features"]
                        self.assertAlmostEqual(
                            task["affinity"],
                            (
                                repeat
                                + depth
                                + (1 - creative)
                                + (1 - ambiguity)
                                + (1 - social)
                            )
                            / 5,
                            places=2,
                        )
                else:
                    self.assertEqual(r["ai"], 0)

    def test_stale_step_and_restart(self):
        r = asyncio.run(server.advance(dict(op="start"), self.ws))
        step = dict(op="step", path="", choice="1", id=r["id"])
        r = asyncio.run(server.advance(step, self.ws))
        server.init()
        with self.assertRaises(ValueError):
            asyncio.run(server.advance(step, self.ws))
        self.assertEqual(server.load(r["id"]), r)
        self.assertTrue(asyncio.run(self.finish(r, "10011"))["result"]["ready"])

    def test_timeout_and_recovery(self):
        calls = [
            subprocess.TimeoutExpired("codex", 8),
            OSError("offline"),
            subprocess.CompletedProcess([], 1, "error"),
            subprocess.CompletedProcess(
                [],
                0,
                json.dumps(
                    dict(
                        type="item.completed",
                        item=dict(
                            type="agent_message",
                            text="Полный возврат по чеку составляет 800 ₽.",
                        ),
                    )
                ),
            ),
        ]
        with (
            patch.object(agents, "available", return_value=True),
            patch.object(agents.subprocess, "run", side_effect=calls) as mock,
        ):
            with server.db() as c:
                c.execute(
                    "UPDATE profiles SET body=?", (json.dumps(agents.defaults()),)
                )
            r = asyncio.run(
                self.finish(
                    asyncio.run(server.advance(dict(op="start"), self.ws)), "11001"
                )
            )
            self.assertEqual(mock.call_count, 4)
            self.assertEqual(
                [x["source"] for x in r["events"][:4]], ["record"] * 3 + ["codex"]
            )
            self.assertTrue(r["result"]["ready"])

    def test_usage_includes_rejected_output_and_all_turns(self):
        lines = [
            json.dumps(dict(type="turn.completed",usage=dict(input_tokens=20,cached_input_tokens=5,output_tokens=2))),
            json.dumps(dict(type="turn.completed",usage=dict(input_tokens=8,cached_input_tokens=0,output_tokens=1)))
        ]
        with patch.object(agents,"available",lambda:True), patch.object(
            agents.subprocess,"run",return_value=subprocess.CompletedProcess([],0,"\n".join(lines))
        ):
            e=agents.call(0,"",agents.defaults(),"")
        self.assertEqual(e["source"],"record")
        self.assertEqual(e["turns"],2)
        self.assertEqual(e["tokens"],dict(input_tokens=28,cached_input_tokens=5,output_tokens=3))

    def test_legacy_flat_charges_do_not_reappear(self):
        snapshot = sim.extended("11100")
        snapshot["cost"]+=660
        snapshot["rows"][1].update(ai=660,calls=11,cost=snapshot["rows"][1]["labor"]+660)
        r=server.read_run(json.dumps(dict(result=snapshot)))["result"]
        self.assertEqual(r["cost"],r["labor"])
        self.assertEqual(r["rows"][1]["ai"],0)
        self.assertEqual(r["rows"][1]["cost"],r["rows"][1]["labor"])
