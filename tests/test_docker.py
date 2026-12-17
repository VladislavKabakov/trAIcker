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


class ComposeEnvironmentTests(unittest.TestCase):
    def setUp(self):
        for item in (
            patch.dict(os.environ, {}, clear=True),
            patch.object(launcher.sys, "platform", "darwin"),
            patch.object(launcher.Path, "home", return_value=launcher.Path("/example")),
            patch.object(launcher.Path, "exists", return_value=False),
            patch.object(launcher.Path, "is_socket", return_value=True),
            patch.object(launcher.shutil, "which", return_value="docker"),
        ):
            item.start()
            self.addCleanup(item.stop)

    def test_colima_only_for_compose(self):
        with patch("docker_start.subprocess.run") as run:
            run.return_value.returncode = 0
            run.return_value.stdout = "default\n"
            env = launcher.compose_environment()
            self.assertEqual(env["DOCKER_HOST"], "unix:///example/.colima/default/docker.sock")
            self.assertNotIn("DOCKER_HOST", os.environ)

    def test_preserve_selected_context(self):
        with patch("docker_start.subprocess.run") as run:
            run.return_value.returncode = 0
            run.return_value.stdout = "desktop-linux\n"
            self.assertNotIn("DOCKER_HOST", launcher.compose_environment())

    def test_preserve_environment_and_default_socket(self):
        with patch("docker_start.subprocess.run") as run:
            for name in ("DOCKER_HOST", "DOCKER_CONTEXT"):
                with patch.dict(os.environ, {name: "configured"}):
                    self.assertEqual(launcher.compose_environment(), dict(os.environ))
            with patch.object(launcher.Path, "exists", return_value=True):
                self.assertNotIn("DOCKER_HOST", launcher.compose_environment())
            with patch.object(launcher.Path, "is_socket", return_value=False):
                self.assertNotIn("DOCKER_HOST", launcher.compose_environment())
            run.assert_not_called()
