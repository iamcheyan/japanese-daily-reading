const app = document.querySelector('#app');
const storageKey = 'japanese-daily-reading:favorites';
let articles = [];
let favorites = new Set();
let filter = 'all';
let language = 'zh-Hans';
let category = 'all';
const categories = { diary: '日記', science: '科学', fiction: '小説', story: '物語', essay: '随筆', 'fairy-tale': '童話', conversation: '会話' };
const categoryName = value => categories[value] || '未分類';
const partOfSpeech = value => ({noun: '名詞', verb: '動詞', adjective: '形容詞', adverb: '副詞', expression: '表現'}[value] || value);
try { const saved = JSON.parse(localStorage.getItem(storageKey) || '[]'); if (Array.isArray(saved)) favorites = new Set(saved); } catch (_) { /* Reading remains available without storage. */ }
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const text = value => escapeHTML(value);
const segments = items => (items || []).map(s => s.reading ? `<ruby>${text(s.text)}<rt>${text(s.reading)}</rt></ruby>` : text(s.text)).join('');
const translated = object => text(object?.[language] || '');
const favButton = article => `<button class="favorite ${favorites.has(article.id) ? 'active' : ''}" data-favorite="${text(article.id)}" aria-pressed="${favorites.has(article.id)}" aria-label="${favorites.has(article.id) ? 'お気に入りを解除' : 'お気に入り'}">${favorites.has(article.id) ? '♥' : '♡'} <span>${favorites.has(article.id) ? '登録済み' : 'お気に入り'}</span></button>`;
const date = value => text(value.replaceAll('-', '.'));

const normalize = value => value.normalize('NFKC').toLowerCase();
let keyword = '';
let pattern = '';
let level = '';

function options(values, selected) {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b, 'ja'))
    .map(value => `<option value="${text(value)}" ${value === selected ? 'selected' : ''}>${text(value === 'mixed' ? '複合' : value)}</option>`).join('');
}

function showResults() {
  const query = normalize(keyword).trim();
  const visible = articles.filter(a =>
    (filter !== 'favorites' || favorites.has(a.id)) &&
    (category === 'all' || (category === 'uncategorized' ? !categories[a.category] : a.category === category)) &&
    (!level || a.level === level) &&
    (!pattern || a.patterns.includes(pattern)) &&
    a.keywords.includes(query)
  );
  app.querySelector('.result-count').textContent = `${visible.length}件`;
  app.querySelector('.article-list').innerHTML = visible.length ? visible.map(a => `<article class="list-card"><a href="#/article/${encodeURIComponent(a.id)}" class="card-main"><div class="card-meta"><span>${date(a.date)}</span><span class="level">${text(a.level)}</span><span>${categoryName(a.category)}</span></div><h3 lang="ja">${segments(a.title)}</h3><p>${text(a.summary)}</p><span class="read-more">記事を読む <span>↗</span></span></a>${favButton(a)}</article>`).join('')
    : '<p class="empty">条件に合う記事がありません。</p>';
}

function list() {
  app.innerHTML = `<section class="intro"><div><p class="eyebrow">一日一篇の日本語</p><h1>日本語を、日々の暮らしに。</h1><p class="intro-copy">毎日少しの時間を、読書に。<br>さまざまな文章を通して、日本語の表現に親しみましょう。</p></div><div class="intro-art" aria-hidden="true"><span>読む</span><small>ことばを、ひとつずつ。</small></div></section>
  <section class="collection"><div class="section-heading"><div><p class="eyebrow">読みもの</p><h2>記事一覧</h2></div><div class="filters" aria-label="記事の絞り込み"><button data-filter="all" class="${filter === 'all' ? 'selected' : ''}">すべて <span>${articles.length}</span></button><button data-filter="favorites" class="${filter === 'favorites' ? 'selected' : ''}">お気に入り <span>${articles.filter(a => favorites.has(a.id)).length}</span></button></div></div>
  <div class="category-filters" aria-label="記事の分類">${[['all', 'すべての分類'], ...Object.entries(categories), ['uncategorized', '未分類']].map(([key, label]) => `<button data-category="${key}" class="${category === key ? 'selected' : ''}" aria-pressed="${category === key}">${label}</button>`).join('')}</div>
  <div class="search" role="search">
    <input type="search" aria-label="記事を検索" placeholder="タイトル・本文・語彙を検索" value="${text(keyword)}">
    <select aria-label="文法"><option value="">すべての文法</option>${options(articles.flatMap(a => a.patterns), pattern)}</select>
    <select aria-label="レベル"><option value="">全レベル</option>${options(articles.map(a => a.level), level)}</select>
    <span class="result-count"></span>
  </div>
  <div class="article-list"></div></section>`;
  const [grammarSelect, levelSelect] = app.querySelectorAll('.search select');
  app.querySelector('.search input').oninput = event => {
    keyword = event.target.value;
    showResults();
  };
  grammarSelect.onchange = levelSelect.onchange = () => {
    pattern = grammarSelect.value;
    level = levelSelect.value;
    showResults();
  };
  showResults();
}
function examples(items) { return (items || []).map(e => `<div class="example"><div lang="ja">${segments(e.segments)}</div><p>${translated(e.translations)}</p></div>`).join(''); }
function detail(a) {
  app.innerHTML = `<article class="reader"><a class="back" href="#/">← 記事一覧へ戻る</a><header class="reader-header"><div class="card-meta"><span>${date(a.date)}</span><span class="level">${text(a.level)}</span><span>${categoryName(a.category)} · 読書ノート</span></div><h1 lang="ja">${segments(a.title.segments)}</h1><p>${translated(a.title.translations)}</p>${favButton(a)}</header>
  <div class="reader-layout"><div><section class="paper"><div class="content-label"><span>01 / 本文</span><span>日本語</span></div><div class="passage" lang="ja">${a.paragraphs.map(p => `<p>${p.sentences.map(s => segments(s.segments)).join('')}</p>`).join('')}</div></section>
  <section class="translation"><div class="content-label"><span>02 / 翻訳</span><div class="languages" aria-label="翻訳言語"><button data-language="zh-Hans" class="${language === 'zh-Hans' ? 'selected' : ''}">中国語</button><button data-language="en" class="${language === 'en' ? 'selected' : ''}">英語</button></div></div><p>${translated(a.translations)}</p></section></div>
  <aside class="sidebar"><div class="aside-heading"><span>読書ノート</span><span>✳</span></div><p>文章を読んだ後に、<br>表現を確認しましょう。</p><a href="#vocabulary">語彙 <span>↘</span></a><a href="#grammar">文法 <span>↘</span></a></aside></div>
  <section class="notes" id="vocabulary"><div class="notes-heading"><div><p class="eyebrow">ことばと表現</p><h2>語彙 <span>ことば</span></h2></div><span>${String(a.vocabulary.length).padStart(2, '0')}</span></div><div class="vocab-grid">${a.vocabulary.map(v => `<div class="note-card"><div class="word-title"><h3 lang="ja">${text(v.expression)}</h3><span>${text(v.reading)}</span></div><p class="word-type">${text(v.part_of_speech.map(partOfSpeech).join(' / '))}</p><p>${translated(v.meanings)}</p>${v.usage_notes ? `<p class="muted">${translated(v.usage_notes)}</p>` : ''}${v.loanword ? `<div class="origin"><strong>外来語 · ${text(v.loanword.japanese_reading)}</strong><p>${translated(v.loanword.explanation)}</p><small>${[v.loanword.source_language, v.loanword.source_word, v.loanword.source_pronunciation_ipa ? `/${v.loanword.source_pronunciation_ipa}/` : '', v.loanword.origin_status === 'unknown' ? '語源は不明' : v.loanword.origin_status === 'uncertain' ? '語源は未確定' : ''].filter(Boolean).map(text).join(' · ')}</small></div>` : ''}${examples(v.examples)}${v.related?.length ? `<p class="muted">関連：${v.related.map(text).join('、')}</p>` : ''}</div>`).join('') || '<p class="empty">語彙の解説はまだありません。</p>'}</div></section>
  <section class="notes" id="grammar"><div class="notes-heading"><div><p class="eyebrow">文法のポイント</p><h2>文法</h2></div><span>${String(a.grammar.length).padStart(2, '0')}</span></div><div class="grammar-list">${a.grammar.map(g => `<div class="note-card"><h3 lang="ja">${text(g.pattern)}</h3><p>${translated(g.explanation)}</p><p class="formation"><strong>接続</strong> ${translated(g.formation)}</p>${examples(g.examples)}</div>`).join('') || '<p class="empty">文法の解説はまだありません。</p>'}</div></section></article>`;
}
const details = new Map();
async function render() {
  const match = location.hash.match(/^#\/article\/([^/]+)$/);
  if (!match) { list(); return; }
  let id; try { id = decodeURIComponent(match[1]); } catch (_) { id = ''; }
  const article = articles.find(a => a.id === id);
  if (!article) {
    app.innerHTML = '<p class="notice">記事が見つかりません。 <a href="#/">一覧へ戻る</a></p>';
    return;
  }
  const route = location.hash;
  try {
    if (!details.has(id)) {
      app.innerHTML = '<p class="notice">記事を読み込んでいます…</p>';
      const response = await fetch(`articles/${encodeURIComponent(id)}.json`);
      if (!response.ok) throw new Error();
      details.set(id, await response.json());
    }
    if (location.hash === route) detail(details.get(id));
  } catch {
    if (location.hash === route) app.innerHTML = '<p class="notice">記事を読み込めません。 <a href="#/">一覧へ戻る</a></p>';
  }
}
app.addEventListener('click', event => {
  const favorite = event.target.closest('[data-favorite]');
  if (favorite) { const id = favorite.dataset.favorite; favorites.has(id) ? favorites.delete(id) : favorites.add(id); try { localStorage.setItem(storageKey, JSON.stringify([...favorites])); } catch (_) { alert('お気に入りを保存できません。ブラウザの保存設定を確認してください。'); } render(); return; }
  const filterButton = event.target.closest('[data-filter]');
  if (filterButton) { filter = filterButton.dataset.filter; render(); return; }
  const categoryButton = event.target.closest('[data-category]');
  if (categoryButton) { category = categoryButton.dataset.category; render(); return; }
  const languageButton = event.target.closest('[data-language]');
  if (languageButton) { language = languageButton.dataset.language; render(); }
});
window.addEventListener('hashchange', () => { if (!location.hash || location.hash.startsWith('#/')) { render(); window.scrollTo(0, 0); } });
async function load() {
  try {
    const response = await fetch('articles/search/index.json');
    if (!response.ok) throw new Error('記事の索引を読み込めません');
    const results = await response.json();
    for (const article of results) article.keywords = normalize(article.keywords);
    articles = results.sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
    render();
  } catch (error) { app.innerHTML = `<p class="notice">読み込みに失敗しました：${text(error.message)}。HTTP サーバー経由で開き、もう一度お試しください。</p>`; }
}
load();
