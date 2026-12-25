#!/usr/bin/env python3
"""Require an explicit human furigana review record for changed articles."""
import argparse
import json
import subprocess
import sys
from pathlib import Path

REQUIRED_CHECKS = {
    'readings',
    'word-boundaries',
    'okurigana-and-particles',
    'names-and-numbers',
    'context-and-inflection',
}


def main(paths):
    errors = []
    if not paths:
        print('No changed article paths supplied; nothing to gate.')
        return 0
    for raw_path in paths:
        path = Path(raw_path)
        if path.name == 'index.json':
            continue
        try:
            article = json.loads(path.read_text(encoding='utf-8'))
        except (OSError, ValueError) as exc:
            errors.append(f'{path}: cannot read article: {exc}')
            continue
        review = article.get('metadata', {}).get('furigana_review')
        if not isinstance(review, dict):
            errors.append(f'{path}: missing metadata.furigana_review human review record')
            continue
        if review.get('tool') != 'kuromoji@0.1.2':
            errors.append(f'{path}: furigana_review.tool must be kuromoji@0.1.2')
        if review.get('human_reviewed') is not True:
            errors.append(f'{path}: furigana_review.human_reviewed must be true')
        if not isinstance(review.get('reviewed_at'), str) or len(review['reviewed_at']) != 10:
            errors.append(f'{path}: furigana_review.reviewed_at must be an ISO date (YYYY-MM-DD)')
        checks = review.get('checks')
        if not isinstance(checks, list):
            errors.append(f'{path}: furigana_review.checks must list every completed review')
        else:
            missing = sorted(REQUIRED_CHECKS - set(checks))
            if missing:
                errors.append(f'{path}: furigana review is incomplete; missing {", ".join(missing)}')
    if errors:
        print('\n'.join(errors), file=sys.stderr)
        return 1
    print(f'Human furigana review recorded for {len([p for p in paths if Path(p).name != "index.json"])} changed article(s).')
    return 0


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('paths', nargs='*')
    parser.add_argument('--changed-since', help='Git revision to compare with HEAD')
    args = parser.parse_args()
    paths = args.paths
    if args.changed_since:
        committed = subprocess.run(
            ['git', 'diff', '--name-only', args.changed_since, 'HEAD', '--', 'articles'],
            check=True, capture_output=True, text=True,
        )
        working = subprocess.run(
            ['git', 'diff', '--name-only', 'HEAD', '--', 'articles'],
            check=True, capture_output=True, text=True,
        )
        untracked = subprocess.run(
            ['git', 'ls-files', '--others', '--exclude-standard', '--', 'articles'],
            check=True, capture_output=True, text=True,
        )
        changed = set(committed.stdout.splitlines())
        changed.update(working.stdout.splitlines())
        changed.update(untracked.stdout.splitlines())
        paths = sorted(path for path in changed if path.endswith('.json') and Path(path).name != 'index.json')
    raise SystemExit(main(paths))
