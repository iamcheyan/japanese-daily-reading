"""Smoke checks for the published search data and Anki command."""
import csv
import io
import json
import subprocess
import sys
import unittest

from build_index import ROOT, article_paths, plain, sentences
from export_anki import vocabulary_example


def export(*args):
    output = subprocess.check_output(
        [sys.executable, ROOT / 'scripts/export_anki.py', *args], encoding='utf-8')
    return list(csv.reader(io.StringIO(output), delimiter='\t'))


class StudyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.articles = [json.loads(p.read_text(encoding='utf-8')) for p in article_paths()]

    def test_search_fields(self):
        index = json.loads((ROOT / 'articles/search/index.json').read_text(encoding='utf-8'))
        manifest = json.loads((ROOT / 'articles/index.json').read_text(encoding='utf-8'))
        self.assertCountEqual([f"articles/{entry['id']}.json" for entry in index], manifest)
        entries = {entry['id']: entry for entry in index}
        for article in self.articles:
            entry = entries[article['id']]
            self.assertIn(plain(article['title']), entry['keywords'])
            self.assertIn(plain(next(sentences(article))), entry['keywords'])
            for word in article['vocabulary']:
                for key in ('expression', 'reading'):
                    self.assertIn(word[key], entry['keywords'])
            self.assertEqual(entry['patterns'], [g['pattern'] for g in article['grammar']])
            for key in ('category', 'level'):
                self.assertEqual(entry[key], article[key])

    def test_tsv_and_inclusive_date(self):
        rows = export()
        self.assertEqual(len(rows), sum(len(a['vocabulary']) for a in self.articles))
        for front, back in rows:
            self.assertTrue(front.endswith('）'))
            self.assertIn(' / ', back)
        latest = max(a['date'] for a in self.articles)
        recent = [a for a in self.articles if a['date'] == latest]
        rows = export('--since', latest, '--include-grammar')
        self.assertEqual(len(rows), sum(len(a['vocabulary']) + len(a['grammar']) for a in recent))
        for article in recent:
            for point in article['grammar']:
                self.assertTrue(any(front == point['pattern'] and plain(point['examples'][0]) in back
                                    for front, back in rows))

    def test_example_priority(self):
        word = {'id': 'read', 'expression': '読む'}
        body = [{'segments': [{'text': '読む。'}]},
                {'segments': [{'text': '読んだ。', 'vocabulary_ids': ['read']}]}]
        self.assertEqual(vocabulary_example(word, body, ''), '読んだ。')
        word['examples'] = [{'segments': [{'text': '本を'}, {'text': '読む。'}]}]
        self.assertEqual(vocabulary_example(word, body, ''), '本を読む。')


if __name__ == '__main__':
    unittest.main()
