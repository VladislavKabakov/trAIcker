import os
import tempfile
import unittest
from unittest.mock import patch
import subprocess
import itertools

storage = tempfile.TemporaryDirectory()
os.environ["TRACKER_DB"] = storage.name + "/test.sqlite3"
import server
import simulation as sim
import agents


class Tests(unittest.TestCase):
    def test_routes(self):
        for p in sim.paths + ["manual"]:
            s = sim.simulate(p)
            self.assertTrue(s["ready"])
            self.assertTrue(all(h > 0 for h in s["loads"]))
            self.assertEqual(len(s["loads"]), 19)
            self.assertEqual(s["work"], sum(s["loads"]))
            self.assertEqual(
                s["labor"], sum(v * rate for v, rate in zip(s["loads"], sim.rates))
            )
            self.assertEqual(s["cost"], s["labor"] + s["ai"])
            self.assertEqual(s["hours"], sum(row["hours"] for row in s["rows"]))
            for r in s["rows"]:
                self.assertLessEqual(max(r["staff"].values()), r["hours"])
            self.assertEqual(s, sim.simulate(p))

    def test_prefix_independence(self):
        for p, q in itertools.product(sim.paths, repeat=2):
            for i in range(3):
                if p[:i] == q[:i]:
                    self.assertEqual(
                        sim.simulate(p)["rows"][: i + 1],
                        sim.simulate(q)["rows"][: i + 1],
                    )

    def test_no_release_on_failure(self):
        with patch.object(sim, "checks", return_value=[dict(name="Ошибка", ok=False)]):
            for p in sim.paths:
                s = sim.simulate(p)
                self.assertFalse(s["ready"])
                self.assertEqual(s["rows"][-1]["work"], 0)

    def test_matrix(self):
        for p in sim.paths:
            for t in sim.matrix(p):
                self.assertNotEqual(t["owner"], t["review"])
                self.assertTrue(0 <= t["affinity"] <= 1)

    def test_fallback(self):
        for p in sim.paths:
            for i in range(4):
                if i == 2 and p[1] == "0":
                    continue
                with patch(
                    "agents.subprocess.run",
                    side_effect=subprocess.TimeoutExpired("codex", 8),
                ) as call:
                    e = agents.call(i, p[:i], agents.defaults(), "")
                    self.assertEqual(e["reason"], "Таймаут")
                    self.assertEqual(e["text"], agents.prepared(i, p[:i]))
                    call.assert_called_once()

    def test_offline(self):
        with patch("agents.subprocess.run") as call:
            agents.call(0, "", dict(agents.defaults(), live=False), "")
            call.assert_not_called()

    def test_malformed(self):
        with patch(
            "agents.subprocess.run",
            return_value=subprocess.CompletedProcess([], 0, "broken json"),
        ):
            self.assertEqual(
                agents.call(1, "0", agents.defaults(), "")["source"], "record"
            )

    def test_invalid_settings(self):
        s = agents.defaults()
        s["agents"][0]["effort"] = "invalid"
        self.assertRaises(ValueError, server.validate, s)

    def test_neutral_state(self):
        data = server.state()
        for state in (data, data["v2"]):
            self.assertNotIn("advice", state)
            self.assertNotIn("best", state)
        self.assertEqual(len(data["v2"]["results"]), 33)

    def test_fork(self):
        r, _ = server.prepare(dict(op="start"))
        r.update(path="111", events=[1, 2, 3, 4])
        server.save(r)
        child, _ = server.prepare(dict(op="replay", index=1, id=r["id"]))
        self.assertEqual(child["events"], [1, 2])
        self.assertEqual(child["path"], "1")
        self.assertEqual(server.load(r["id"]), r)
        self.assertRaises(
            ValueError,
            server.prepare,
            dict(op="step", choice="1", path="11", id=r["id"]),
        )


class LaunchTests(unittest.TestCase):
    def test_all_paths(self):
        self.assertEqual(len(sim.routes), 32)
        for path in sim.routes + ["manual"]:
            s = sim.extended(path)
            self.assertEqual(len(s["rows"]), 6)
            self.assertEqual(len(s["tests"]), 5)
            self.assertTrue(s["ready"])
            self.assertEqual(
                s["cost"],
                sum(sim.rates[i] * v for i, v in enumerate(s["loads"])) + s["ai"],
            )
            self.assertEqual(s["work"], sum(s["loads"]))
            self.assertEqual(s["hours"], sum(x["hours"] for x in s["rows"]))
            for r in s["rows"]:
                self.assertGreaterEqual(r["hours"], max(r["staff"].values()))
                self.assertGreaterEqual(r["hours"], r["fix"] + r["wait"])
            if path != "manual":
                for i in range(5):
                    pref = path[:i]
                    other = sim.extended(pref.ljust(5, "0"))
                    self.assertEqual(s["rows"][: i + 1], other["rows"][: i + 1])
                    self.assertEqual(
                        sim.extended_matrix(pref)[i]["owner"],
                        sim.extended_matrix(path)[i]["owner"],
                    )
            self.assertEqual(s["first"], 100 - 5 * sum(r["failed"] for r in s["rows"]))

    def test_legacy_and_decision_cost(self):
        self.assertEqual(sim.simulate("111")["cost"], 444200)
        self.assertGreater(sim.extended("11111")["hours"], 80)
        self.assertLess(sim.extended("10100")["hours"], 80)

    def test_new_release_gate(self):
        with patch.object(sim, "partial_check", return_value=False):
            for path in sim.routes:
                self.assertFalse(sim.extended(path)["ready"])
                self.assertEqual(sim.extended(path)["rows"][-1]["work"], 0)

    def test_no_codex(self):
        with (
            patch.object(agents, "BINARY", "/nonexistent"),
            patch("agents.subprocess.run") as call,
        ):
            self.assertFalse(agents.defaults()["live"])
            for path in sim.routes:
                for i in range(4):
                    self.assertTrue(
                        agents.call(
                            i, path[:i], dict(agents.defaults(), live=True), ""
                        )["text"]
                    )
            call.assert_not_called()

    def test_card_snapshot(self):
        log = [dict(step=0, title="a"), dict(step=2, title="b")]
        cards = server.restore_cards(dict(cards={"EXT-123": dict(log=log)}), 1)
        self.assertEqual(cards["EXT-123"]["title"], "a")

    def test_release_and_acceptance(self):
        for path in sim.routes:
            run = sim.extended(path)
            self.assertEqual(len([s for s in run["rows"] if s["failed"]]), run["failed"])
            self.assertEqual(run["rows"][-1]["hours"], 8 if path[4]=="0" else (15 if path[2]=="1" else 13))
            self.assertEqual(sim.extended_matrix(path)[2]["agent"], 2 if path[1]=="1" else None)

    def test_custom_instruction_unchanged(self):
        conf = agents.defaults()
        conf["agents"][2]["instruction"] = "Проверь доплату."
        agents.refresh_instructions(conf)
        self.assertEqual(conf["agents"][2]["instruction"], "Проверь доплату.")

    def test_refund_copy(self):
        for role in range(4):
            self.assertTrue(agents.matches_case(role, agents.prepared(role, "110"[:role])))
        self.assertFalse(agents.matches_case(3, "Верните 800 ₽. Продавцу вернутся 150 ₽, площадке 50 ₽."))
        self.assertFalse(agents.matches_case(3, "Покупателю причитается 1 000 ₽."))
        self.assertTrue(agents.matches_case(3, "Покупателю возвращаем 800 ₽, а 150 ₽ и 50 ₽ аннулируем."))

    def test_pair_capacity(self):
        pair=sim.pair_options()
        self.assertEqual([(o["hours"],o["owner"],o["reviewer"]) for o in pair],[(29,5,1),(23,6,5)])
        self.assertTrue(all(o["available"] for o in pair))
        small=sim.capacity.copy()
        small[6]=10
        with patch.object(sim,"capacity",small):
            self.assertFalse(sim.pair_options()[1]["available"])
            self.assertTrue(sim.pair_options()[0]["available"])

    def test_skill_outcomes(self):
        for path in sim.routes:
            r=sim.extended(path)
            c=r["coaching"]
            self.assertEqual(c["learned"],path[0]=="1")
            self.assertEqual(c["assistedQA"],path[0]+path[2]=="10")
            self.assertEqual(c["assistedRefund"],path[0]+path[3]=="10")
            self.assertEqual(c["missed"],path.startswith("11"))
            self.assertEqual(c["reviewed"],c["missed"])
            if c["missed"]:
                self.assertEqual(c["rounding"]["byLine"],20000)
                self.assertEqual(c["rounding"]["byOrder"],20001)
                self.assertEqual(r["queue"],12)
                self.assertEqual(sim.matrix(path)[3]["mode"],"HITP")
        self.assertFalse(sim.coaching("11")["reviewed"])
        self.assertFalse(sim.coaching("")["learned"])
