import sqlite3
import unittest

import sprint


class SprintTests(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.addCleanup(self.db.close)
        sprint.init(self.db)
        self.cards = sprint.items(self.db)

    def test_seed_and_restart(self):
        self.assertEqual(len(self.cards), 20)
        self.assertEqual({t["owner"] for t in self.cards}, set(range(19)))
        self.assertEqual({t["status"] for t in self.cards}, set(range(4)))
        sprint.save(self.db, dict(self.cards[0], status=2), 19)
        sprint.init(self.db)
        cards = sprint.items(self.db)
        self.assertEqual(len(cards), 20)
        self.assertEqual(cards[0]["status"], 2)
        self.assertEqual(cards[0]["revision"], 1)

    def test_concurrent_edit(self):
        sprint.save(self.db, dict(self.cards[2], note="первая версия"), 19)
        with self.assertRaises(sprint.Conflict):
            sprint.save(self.db, dict(self.cards[2], status=1), 19)
        self.assertEqual(sprint.items(self.db)[2]["note"], "первая версия")

    def test_validation(self):
        for patch in (
            dict(archived=True),
            dict(title="другое"),
            dict(hours=70),
            dict(note="x" * 1201),
            dict(owner=19),
            dict(status=-1),
            dict(priority=3),
        ):
            with self.assertRaises(ValueError):
                sprint.save(self.db, dict(self.cards[0], **patch), 19)
        self.assertEqual(self.cards, sprint.items(self.db))

    def test_create_archive_restore(self):
        sprint.save(
            self.db, dict(self.cards[1], key="", title="Дополнительная задача"), 19
        )
        new = sprint.items(self.db)[-1]
        self.assertTrue(new["key"].startswith("MP-"))
        for archived in [True, False]:
            sprint.save(self.db, dict(new, archived=archived), 19)
            new = sprint.items(self.db)[-1]
            self.assertEqual(new["archived"], archived)
