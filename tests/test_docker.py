"""No Docker daemon, account or model required for these checks."""

import os
import unittest
from unittest.mock import patch

import agents
import docker_start as launcher


class DockerTests(unittest.TestCase):
    def setUp(self):
        env = patch.dict(os.environ, {"TRACKER_DOCKER": "1", "TRACKER_OFFLINE": ""})
        env.start()
        self.addCleanup(env.stop)
        self.catalog = {agents.MODEL: ["low"]}
        self.cfg = dict(model=agents.MODEL, effort="low", instruction="Сверь цену")
        self.job = dict(agent=self.cfg, timeout=8, role=0, path="", previous="")

    def test_disconnect(self):
        with (
            patch("docker_start.request", side_effect=ConnectionRefusedError),
            patch("agents.subprocess.run") as run,
        ):
            self.assertFalse(agents.available())
            self.assertEqual(
                agents.call(0, "", dict(agents=[self.cfg], live=True, timeout=8), "")[
                    "source"
                ],
                "record",
            )
            run.assert_not_called()

    def test_timeout_after_connect(self):
        with patch("docker_start.request", side_effect=[self.catalog, TimeoutError]):
            answer = agents.call(
                0, "", dict(agents=[self.cfg], live=True, timeout=8), ""
            )
            self.assertEqual(answer["reason"], "Таймаут")
            self.assertEqual(answer["source"], "record")

    def test_explicit_offline(self):
        with patch("docker_start.request") as request:
            agents.call(0, "", dict(agents=[self.cfg], live=False, timeout=8), "")
            request.assert_not_called()

    def test_reject_invalid_job(self):
        with patch("agents.call") as call:
            for delta in [
                dict(timeout=0),
                dict(role=4),
                dict(path="1"),
                dict(role=2, path="10"),
                dict(agent=dict(self.cfg, model="other")),
                dict(agent=dict(self.cfg, effort="unknown")),
                dict(previous="a" * 451),
            ]:
                with self.assertRaises(ValueError):
                    launcher.execute(dict(self.job, **delta), self.catalog)
            call.assert_not_called()

    def test_only_fixed_request_fields(self):
        with patch("agents.call") as call:
            launcher.execute(dict(self.job, command="ignored"), self.catalog)
            call.assert_called_once_with(
                0, "", dict(agents=[self.cfg] * 4, live=True, timeout=8), ""
            )

    def test_not_signed_in(self):
        with (
            patch("agents.available", return_value=True),
            patch("docker_start.subprocess.run") as run,
        ):
            run.return_value.returncode = 1
            self.assertFalse(launcher.logged_in())
            self.assertEqual(run.call_args.args[0], [agents.BINARY, "login", "status"])

    def test_automatic_model(self):
        with (
            patch("agents.models", return_value={"auto": ["default"]}),
            patch("agents.available", return_value=True),
        ):
            self.assertEqual(agents.defaults()["agents"][0]["model"], "auto")
