#!/usr/bin/env python3
"""Export Japanese reading notes as two-column UTF-8 TSV for Anki."""
import argparse
import csv
import json
import sys
from datetime import date

from build_index import article_paths, plain, sentences


def vocabulary_example(word, body, summary):
    if word.get('examples'):
        return plain(word['examples'][0])
    for sentence in body:
        if any(word['id'] in s.get('vocabulary_ids', []) for s in sentence['segments']):
            return plain(sentence)

    expression = word['expression']
    lines = [plain(sentence) for sentence in body]
    for line in lines:
        if expression in line:
            return line
    if expression in summary:
        return summary

    # Some articles use an inflected form without a vocabulary ID.
    if expression.endswith('する'):
        stem = expression[:-2] + 'し'
    elif expression.endswith(tuple('うくぐすつぬぶむるい')):
        stem = expression[:-1]
    else:
        return ''
    return next((line for line in lines if stem and stem in line), '')


def back(meanings, examples):
    return ' / '.join([meanings['zh-Hans'], meanings['en'], *examples])


def cards(article, include_grammar):
    body = list(sentences(article))
    for word in article['vocabulary']:
        front = f"{word['expression']}（{word['reading']}）"
        example = vocabulary_example(word, body, article['summary']['ja'])
        yield front, back(word['meanings'], [example] if example else [])
    if include_grammar:
        for point in article['grammar']:
            examples = [plain(item) for item in point['examples']]
            yield point['pattern'], back(point['explanation'], examples)


def parse_date(value):
    parsed = date.fromisoformat(value)
    if parsed.isoformat() != value:
        raise argparse.ArgumentTypeError('Expected YYYY-MM-DD')
    return parsed


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--since', type=parse_date, metavar='YYYY-MM-DD',
                        help='Include articles on or after this date')
    parser.add_argument('--include-grammar', action='store_true',
                        help='Also export grammar patterns with their examples')
    args = parser.parse_args()
    sys.stdout.reconfigure(encoding='utf-8', newline='')
    writer = csv.writer(sys.stdout, delimiter='\t', lineterminator='\n')
    for path in article_paths():
        article = json.loads(path.read_text(encoding='utf-8'))
        if args.since and date.fromisoformat(article['date']) < args.since:
            continue
        for row in cards(article, args.include_grammar):
            writer.writerow(' '.join(field.split()) for field in row)


if __name__ == '__main__':
    main()
