#!/usr/bin/env python3
"""Heuristic public-content guard. This supplements, never replaces, human review."""
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PATTERNS = {
    'private key': re.compile(r'-----BEGIN (?:[A-Z ]* )?PRIVATE KEY-----'),
    'GitHub token': re.compile(r'\b(?:gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,})\b'),
    'provider key': re.compile(r'\b(?:sk-[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16})\b'),
    'email address': re.compile(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b'),
    'payment card candidate': re.compile(r'(?<!\d)(?:\d[ -]?){13,19}(?!\d)'),
    'secret assignment': re.compile(r'(?i)\b(?:api[_-]?key|access[_-]?token|password|secret)\s*[:=]\s*["\']?[A-Za-z0-9_./+\-=]{12,}'),
}

def luhn(value):
    digits = [int(c) for c in value if c.isdigit()]
    if not 13 <= len(digits) <= 19:
        return False
    total = 0
    for index, digit in enumerate(reversed(digits)):
        if index % 2:
            digit *= 2
            if digit > 9:
                digit -= 9
        total += digit
    return total % 10 == 0

# Only published content, never print a matching value.
files = list((ROOT / 'articles').rglob('*.json'))
issues = []
for path in files:
    data = path.read_text(encoding='utf-8')
    for label, pattern in PATTERNS.items():
        for match in pattern.finditer(data):
            if label == 'payment card candidate' and not luhn(match.group()):
                continue
            issues.append(f'{path.relative_to(ROOT)}:{data.count(chr(10), 0, match.start()) + 1}: possible {label}')
if issues:
    print('\n'.join(issues), file=sys.stderr)
    sys.exit(1)
print(f'Privacy heuristics passed for {len(files)} article file(s); manual review remains required.')
