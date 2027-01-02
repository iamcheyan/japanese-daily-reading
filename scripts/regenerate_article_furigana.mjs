#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { buildTokenizer, tokenizeLine } from './generate_furigana.mjs';

const file = process.argv[2];
if (!file) {
  process.stderr.write('Usage: node scripts/regenerate_article_furigana.mjs articles/<article>.json > /path/to/candidate.json\n');
  process.exit(2);
}

const article = JSON.parse(await readFile(file, 'utf8'));
const tokenizer = await buildTokenizer();
const reports = [];
let segmentArrays = 0;

function regenerate(oldSegments, location) {
  const source = oldSegments.map((segment) => segment.text).join('');
  const parsed = tokenizeLine(tokenizer, source);
  if (parsed.segments.map((segment) => segment.text).join('') !== source) {
    throw new Error(`${location}: generated segment text changed`);
  }
  const spans = [];
  let cursor = 0;
  for (const segment of oldSegments) {
    const end = cursor + segment.text.length;
    spans.push({ start: cursor, end, ids: segment.vocabulary_ids || [] });
    cursor = end;
  }
  cursor = 0;
  const candidate = parsed.segments.map((segment) => {
    const start = cursor;
    const end = start + segment.text.length;
    cursor = end;
    const ids = [...new Set(spans
      .filter((span) => span.ids.length && span.start < end && span.end > start)
      .flatMap((span) => span.ids))];
    return ids.length ? { ...segment, vocabulary_ids: ids } : segment;
  });
  if (cursor !== source.length) throw new Error(`${location}: generated offsets did not cover source text`);
  segmentArrays += 1;
  if (parsed.flags.length) reports.push({ location, flags: parsed.flags });
  return candidate;
}

function walk(value, location = '$') {
  if (Array.isArray(value)) return value.map((item, index) => walk(item, `${location}[${index}]`));
  if (!value || typeof value !== 'object') return value;
  const output = {};
  for (const [key, child] of Object.entries(value)) {
    if (key === 'segments' && Array.isArray(child) && child.every((segment) => segment && typeof segment.text === 'string')) {
      output[key] = regenerate(child, `${location}.segments`);
    } else {
      output[key] = walk(child, `${location}.${key}`);
    }
  }
  return output;
}

const candidate = walk(article);
for (const item of article.vocabulary || []) {
  if (!/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff々〆ヵヶ]/u.test(item.expression || '')) continue;
  const parsed = tokenizeLine(tokenizer, item.expression);
  const candidateReading = parsed.tokens.map((token) => token.candidate_reading).join('');
  reports.push({
    location: `$.vocabulary[${item.id}]`,
    message: `expression=${item.expression}; saved=${item.reading}; generated=${candidateReading}`,
    flags: parsed.flags,
  });
}
if (candidate.metadata?.furigana_review) delete candidate.metadata.furigana_review;
process.stderr.write(`Generated candidates for ${segmentArrays} Japanese segment groups. The review record was removed and must be completed after human review.\n`);
for (const report of reports) {
  const flags = report.flags.map((flag) => `${flag.type}(${flag.surface}: ${flag.candidate || 'no reading'})`).join(', ');
  process.stderr.write(`${report.location}: ${report.message || flags}${report.message && flags ? `; flags=${flags}` : ''}\n`);
}
process.stdout.write(`${JSON.stringify(candidate, null, 2)}\n`);
