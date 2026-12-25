#!/usr/bin/env node
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const kuromoji = require('kuromoji');
const packagePath = require.resolve('kuromoji/package.json');
const dicPath = join(dirname(packagePath), 'dict');

export function toHiragana(value) {
  return Array.from(value, (char) => {
    const code = char.codePointAt(0);
    return code >= 0x30a1 && code <= 0x30f6 ? String.fromCodePoint(code - 0x60) : char;
  }).join('');
}

function hasKanji(value) {
  return /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff々〆ヵヶ]/u.test(value);
}

function numberReading(value) {
  const n = Math.floor(Math.abs(value));
  if (!Number.isFinite(n)) return String(value);
  if (n === 0) return 'ゼロ';
  const one = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'];
  const thousands = ['', 'せん', 'にせん', 'さんぜん', 'よんせん', 'ごせん', 'ろくせん', 'ななせん', 'はっせん', 'きゅうせん'];
  const hundreds = ['', 'ひゃく', 'にひゃく', 'さんびゃく', 'よんひゃく', 'ごひゃく', 'ろっぴゃく', 'ななひゃく', 'はっぴゃく', 'きゅうひゃく'];
  const tens = ['', 'じゅう', 'にじゅう', 'さんじゅう', 'よんじゅう', 'ごじゅう', 'ろくじゅう', 'ななじゅう', 'はちじゅう', 'きゅうじゅう'];
  const under10000 = (number) => [
    thousands[Math.floor(number / 1000)],
    hundreds[Math.floor((number % 1000) / 100)],
    tens[Math.floor((number % 100) / 10)],
    one[number % 10],
  ].join('');
  if (n < 10000) return under10000(n);
  const man = Math.floor(n / 10000);
  const rest = n % 10000;
  return `${under10000(man)}まん${rest ? under10000(rest) : ''}`;
}

function yearReading(year) {
  if (year < 1000 || year > 9999) return String(year);
  const thousands = ['', 'せん', 'にせん', 'さんぜん', 'よんせん', 'ごせん', 'ろくせん', 'ななせん', 'はっせん', 'きゅうせん'];
  const hundreds = ['', 'ひゃく', 'にひゃく', 'さんびゃく', 'よんひゃく', 'ごひゃく', 'ろっぴゃく', 'ななひゃく', 'はっぴゃく', 'きゅうひゃく'];
  const tens = ['', 'じゅう', 'にじゅう', 'さんじゅう', 'よんじゅう', 'ごじゅう', 'ろくじゅう', 'ななじゅう', 'はちじゅう', 'きゅうじゅう'];
  const one = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'];
  return [thousands[Math.floor(year / 1000)], hundreds[Math.floor((year % 1000) / 100)], tens[Math.floor((year % 100) / 10)], one[year % 10]].join('');
}

function monthNumberReading(month) {
  const readings = ['', 'いち', 'に', 'さん', 'し', 'ご', 'ろく', 'しち', 'はち', 'く', 'じゅう', 'じゅういち', 'じゅうに'];
  return readings[month] || '';
}

function annotateToken(surface, rawReading, pos) {
  const reading = toHiragana(rawReading || '');
  const flags = [];
  const posText = Array.isArray(pos) ? pos.join('/') : '';
  if (/(人名|地名|組織|地域)/u.test(posText)) {
    flags.push({ type: 'proper-noun', surface, candidate: reading });
  }
  if (/^[0-9０-９]+$/u.test(surface) || /[0-9０-９]/u.test(surface)) {
    flags.push({ type: 'number-or-counter', surface, candidate: reading });
  }
  if (surface === '明後日') {
    flags.push({ type: 'context-reading-variant', surface, candidate: reading, alternatives: ['あさって', 'みょうごにち'] });
  }
  if (surface === '角') {
    flags.push({ type: 'context-reading-variant', surface, candidate: reading, alternatives: ['かど', 'つの', 'かく'] });
  }
  if (surface === '縁') {
    flags.push({ type: 'context-reading-variant', surface, candidate: reading, alternatives: ['ふち', 'えん', 'ゆかり'] });
  }
  if (!hasKanji(surface)) return { segments: [{ text: surface }], flags };
  if (!reading || hasKanji(reading)) {
    flags.push({ type: 'missing-reading', surface, candidate: reading || null });
    return { segments: [{ text: surface }], flags };
  }

  const segments = [];
  let textCursor = 0;
  let readingCursor = 0;
  const kanaRuns = Array.from(surface.matchAll(/[\p{Script=Hiragana}\p{Script=Katakana}ー]+/gu));
  for (const match of kanaRuns) {
    const start = match.index;
    const kanaText = match[0];
    const kana = toHiragana(kanaText);
    const before = surface.slice(textCursor, start);
    const isSuffix = start + kanaText.length === surface.length;
    let readingAt = isSuffix ? reading.lastIndexOf(kana) : reading.indexOf(kana, readingCursor);
    if (hasKanji(before) && readingAt === readingCursor) {
      readingAt = reading.indexOf(kana, readingCursor + 1);
    }
    if (readingAt < readingCursor || readingAt < 0) {
      flags.push({ type: 'boundary-needs-review', surface, candidate: reading });
      return { segments: [{ text: surface, reading }], flags };
    }
    if (before) {
      const beforeReading = reading.slice(readingCursor, readingAt);
      if (hasKanji(before) && beforeReading) segments.push({ text: before, reading: beforeReading });
      else if (hasKanji(before)) {
        flags.push({ type: 'boundary-needs-review', surface, candidate: reading });
        return { segments: [{ text: surface, reading }], flags };
      } else segments.push({ text: before });
    }
    segments.push({ text: kanaText });
    textCursor = start + kanaText.length;
    readingCursor = readingAt + kana.length;
  }

  const remainder = surface.slice(textCursor);
  if (remainder) {
    const remainderReading = reading.slice(readingCursor);
    if (hasKanji(remainder) && remainderReading) segments.push({ text: remainder, reading: remainderReading });
    else if (hasKanji(remainder)) {
      flags.push({ type: 'boundary-needs-review', surface, candidate: reading });
      return { segments: [{ text: surface, reading }], flags };
    } else segments.push({ text: remainder });
  }
  if (!segments.length || segments.map((segment) => segment.text).join('') !== surface) {
    flags.push({ type: 'boundary-needs-review', surface, candidate: reading });
    return { segments: [{ text: surface, reading }], flags };
  }
  return { segments, flags };
}

export function tokenizeLine(tokenizer, line) {
  if (!line) return { segments: [], tokens: [], flags: [] };
  const tokens = tokenizer.tokenize(line);
  const joined = tokens.map((token) => token.surface_form).join('');
  if (joined !== line) {
    throw new Error(`Tokenizer did not preserve source text: ${JSON.stringify(line)} -> ${JSON.stringify(joined)}`);
  }

  const segments = [];
  const trace = [];
  const flags = [];
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    const surface = token.surface_form;
    const previous = tokens[index - 1]?.surface_form || '';
    const next = tokens[index + 1]?.surface_form || '';
    const pos = [token.pos, token.pos_detail_1, token.pos_detail_2, token.pos_detail_3].filter(Boolean);
    let rawReading = token.reading || surface;
    if (surface === '宝物') rawReading = 'たからもの';
    if (surface === '形' && new Set(['辞書', 'ます', 'て', 'ない', 'た', '可能', '意志']).has(previous)) {
      rawReading = 'けい';
    }
    if (/^\\d{4}$/u.test(surface)) {
      rawReading = yearReading(Number(surface));
    } else if (/^[0-9０-９]+$/u.test(surface)) {
      const normalized = surface.replace(/[０-９]/gu, (char) => String.fromCharCode(char.charCodeAt(0) - 0xfee0));
      const number = Number(normalized);
      rawReading = numberReading(number);
      if (next === '月') rawReading = monthNumberReading(number) || rawReading;
    } else if (surface === '月' && /^[0-9０-９]+$/u.test(previous)) {
      rawReading = 'がつ';
    }
    const result = annotateToken(surface, rawReading, pos);
    segments.push(...result.segments);
    flags.push(...result.flags);
    trace.push({
      surface,
      candidate_reading: toHiragana(rawReading),
      pos,
      segments: result.segments,
      review_flags: result.flags.map((flag) => flag.type),
    });
  }
  return { segments, tokens: trace, flags };
}

function readInput() {
  const args = process.argv.slice(2);
  if (args[0] === '--text' && args.length >= 2) return args.slice(1).join(' ');
  if (args.length) {
    throw new Error('Usage: node scripts/generate_furigana.mjs [--text Japanese text] < input.txt');
  }
  return new Promise((resolve, reject) => {
    let input = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => { input += chunk; });
    process.stdin.on('end', () => resolve(input));
    process.stdin.on('error', reject);
  });
}

export function buildTokenizer() {
  return new Promise((resolvePromise, reject) => {
    kuromoji.builder({ dicPath: `${dicPath}/` }).build((error, built) => {
      if (error) reject(error);
      else resolvePromise(built);
    });
  });
}

async function main() {
  const input = await readInput();
  if (!input) throw new Error('Provide Japanese text with --text or stdin.');
  const tokenizer = await buildTokenizer();
  const lines = input.split(/(?<=\n)/u);
  const result = lines.map((line) => {
    if (line.endsWith('\n')) {
      const body = line.slice(0, -1);
      const parsed = tokenizeLine(tokenizer, body);
      parsed.segments.push({ text: '\n' });
      return parsed;
    }
    return tokenizeLine(tokenizer, line);
  });
  const allFlags = result.flatMap((line) => line.flags);
  const output = {
    tool: 'kuromoji@0.1.2',
    source: input,
    segments: result.flatMap((line) => line.segments),
    token_review: result.flatMap((line) => line.tokens),
    review_required: allFlags.length > 0 || result.some((line) => line.tokens.length > 0),
    review_flags: allFlags,
    note: 'Dictionary output is a draft. Confirm each reading, token boundary, proper noun, number, inflection, and context before adding it to an article.',
  };
  if (output.segments.map((segment) => segment.text).join('') !== input) {
    throw new Error('Generated segments do not preserve the exact source text.');
  }
  process.stdout.write(`${JSON.stringify(output, null, 2)}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  });
}
