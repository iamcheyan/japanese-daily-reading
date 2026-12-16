#!/usr/bin/env python3
"""Build or verify the static site's deterministic article manifest."""
import json
import sys
from pathlib import Path

root = Path(__file__).resolve().parent.parent
index = root / 'articles/index.json'
paths = [f'articles/{p.name}' for p in sorted((root / 'articles').glob('*.json')) if p.name != 'index.json']
expected = json.dumps(paths, ensure_ascii=False, indent=2) + '\n'
if '--check' in sys.argv:
    if not index.exists() or index.read_text(encoding='utf-8') != expected:
        sys.exit('Article index is stale; run python3 scripts/build_index.py')
    print('Article index is up to date.')
else:
    index.write_text(expected, encoding='utf-8')
    print(f'Indexed {len(paths)} articles.')
