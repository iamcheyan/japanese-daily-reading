#!/usr/bin/env python3
"""Validate public article files, including cross references and ruby coverage."""
import json
import re
import sys
from pathlib import Path

try:
    import jsonschema
except ImportError:
    sys.exit('Install the validator first: python3 -m pip install jsonschema')

ROOT = Path(__file__).resolve().parent.parent
schema = json.loads((ROOT / 'schema/article.schema.json').read_text(encoding='utf-8'))
jsonschema.Draft202012Validator.check_schema(schema)
validator = jsonschema.Draft202012Validator(schema, format_checker=jsonschema.FormatChecker())
errors = []


def check_segments(node, where, vocab_ids):
    if isinstance(node, dict):
        if 'segments' in node:
            for segment in node['segments']:
                if re.search(r'[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff々]', segment['text']) and not segment.get('reading'):
                    errors.append(f'{where}: missing reading for {segment["text"]!r}')
                for ref in segment.get('vocabulary_ids', []):
                    if ref not in vocab_ids:
                        errors.append(f'{where}: unknown vocabulary ID {ref}')
        for value in node.values():
            check_segments(value, where, vocab_ids)
    elif isinstance(node, list):
        for value in node:
            check_segments(value, where, vocab_ids)


files = sorted(path for path in (ROOT / 'articles').glob('*.json') if path.name != 'index.json')
if not files:
    errors.append('No articles found')
for path in files:
    try:
        article = json.loads(path.read_text(encoding='utf-8'))
    except (ValueError, OSError) as exc:
        errors.append(f'{path.name}: {exc}')
        continue
    schema_errors = list(validator.iter_errors(article))
    for error in schema_errors:
        errors.append(f'{path.name}: {"/".join(map(str, error.absolute_path))}: {error.message}')
    if schema_errors:
        continue
    if path.stem != article['id'] or not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', path.stem):
        errors.append(f'{path.name}: filename must be a slug matching id')
    for group in ('vocabulary', 'grammar'):
        ids = [item['id'] for item in article[group]]
        if len(ids) != len(set(ids)):
            errors.append(f'{path.name}: duplicate {group} ID')
    vocab_ids = {item['id'] for item in article['vocabulary']}
    grammar_ids = {item['id'] for item in article['grammar']}
    for kind, items in [('paragraph', article['paragraphs']), ('sentence', [s for p in article['paragraphs'] for s in p['sentences']])]:
        ids = [item['id'] for item in items]
        if len(ids) != len(set(ids)):
            errors.append(f'{path.name}: duplicate {kind} ID')
    for paragraph in article['paragraphs']:
        for sentence in paragraph['sentences']:
            for ref in sentence.get('grammar_ids', []):
                if ref not in grammar_ids:
                    errors.append(f'{path.name}: unknown grammar ID {ref}')
    check_segments(article, path.name, vocab_ids)
if errors:
    print('\n'.join(errors), file=sys.stderr)
    sys.exit(1)
print(f'Validated {len(files)} article(s).')
