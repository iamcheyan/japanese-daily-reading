#!/usr/bin/env python3
"""Build or verify the site's path manifest and searchable article list."""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def article_paths():
    return sorted(p for p in (ROOT / 'articles').glob('*.json') if p.name != 'index.json')


def plain(item):
    return ''.join(segment['text'] for segment in item['segments'])


def sentences(article):
    for paragraph in article['paragraphs']:
        yield from paragraph['sentences']


def search_entry(path):
    article = json.loads(path.read_text(encoding='utf-8'))
    title = article['title']
    fields = [plain(title), *title['translations'].values()]
    fields.extend(plain(sentence) for sentence in sentences(article))
    for word in article['vocabulary']:
        fields.extend([word['expression'], word['reading'], *word['meanings'].values()])
    return {
        'id': article['id'],
        'date': article['date'],
        'category': article['category'],
        'level': article['level'],
        'title': [{'text': s['text'], 'reading': s.get('reading')} for s in title['segments']],
        'summary': article['summary']['ja'],
        'patterns': [item['pattern'] for item in article['grammar']],
        'keywords': '\n'.join(fields),
    }


def main():
    paths = article_paths()
    indexes = {
        'articles/index.json': [path.relative_to(ROOT).as_posix() for path in paths],
        'articles/search/index.json': [search_entry(path) for path in paths],
    }
    for name, data in indexes.items():
        index = ROOT / name
        expected = json.dumps(data, ensure_ascii=False, indent=2) + '\n'
        if '--check' in sys.argv:
            if not index.exists() or index.read_text(encoding='utf-8') != expected:
                sys.exit(f'{name} is stale; run python3 scripts/build_index.py')
        else:
            index.parent.mkdir(exist_ok=True)
            index.write_text(expected, encoding='utf-8')
    print('Article indexes are up to date.' if '--check' in sys.argv else f'Indexed {len(paths)} articles.')


if __name__ == '__main__':
    main()
