const app = document.querySelector('#app');
const storageKey = 'japanese-daily-reading:favorites';
let articles = [];
let favorites = new Set();
let filter = 'all';
let language = 'zh-Hans';
let category = 'all';
const categories = { diary: '日记', science: '科普', fiction: '小说', story: '故事', essay: '散文', 'fairy-tale': '童话', conversation: '对话' };
const categoryName = value => categories[value] || '未分类';
try { const saved = JSON.parse(localStorage.getItem(storageKey) || '[]'); if (Array.isArray(saved)) favorites = new Set(saved); } catch (_) { /* Reading remains available without storage. */ }
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const text = value => escapeHTML(value);
const segments = items => (items || []).map(s => s.reading ? `<ruby>${text(s.text)}<rt>${text(s.reading)}</rt></ruby>` : text(s.text)).join('');
const translated = object => text(object?.[language] || '');
const favButton = article => `<button class="favorite ${favorites.has(article.id) ? 'active' : ''}" data-favorite="${text(article.id)}" aria-pressed="${favorites.has(article.id)}" aria-label="${favorites.has(article.id) ? '取消收藏' : '收藏'}">${favorites.has(article.id) ? '♥' : '♡'} <span>${favorites.has(article.id) ? '已收藏' : '收藏'}</span></button>`;
const date = value => text(value.replaceAll('-', '.'));

function list() {
  const visible = articles.filter(a => (filter !== 'favorites' || favorites.has(a.id)) && (category === 'all' || (category === 'uncategorized' ? !categories[a.category] : a.category === category)));
  app.innerHTML = `<section class="intro"><div><p class="eyebrow">A LITTLE JAPANESE, EVERY DAY</p><h1>把日语，读进日常。</h1><p class="intro-copy">每天留一点时间，读一篇短文。<br>在真实的表达里，慢慢积累语言的感觉。</p></div><div class="intro-art" aria-hidden="true"><span>読む</span><small>ことばを、ひとつずつ。</small></div></section>
  <section class="collection"><div class="section-heading"><div><p class="eyebrow">THE READING LIST</p><h2>文章一覧 <span>阅读列表</span></h2></div><div class="filters" aria-label="文章筛选"><button data-filter="all" class="${filter === 'all' ? 'selected' : ''}">全部 <span>${articles.length}</span></button><button data-filter="favorites" class="${filter === 'favorites' ? 'selected' : ''}">收藏 <span>${articles.filter(a => favorites.has(a.id)).length}</span></button></div></div>
  <div class="category-filters" aria-label="文章分类">${[['all', '全部分类'], ...Object.entries(categories), ['uncategorized', '未分类']].map(([key, label]) => `<button data-category="${key}" class="${category === key ? 'selected' : ''}" aria-pressed="${category === key}">${label}</button>`).join('')}</div><div class="article-list">${visible.length ? visible.map(a => `<article class="list-card"><a href="#/article/${encodeURIComponent(a.id)}" class="card-main"><div class="card-meta"><span>${date(a.date)}</span><span class="level">${text(a.level)}</span><span>${categoryName(a.category)}</span></div><h3 lang="ja">${segments(a.title.segments)}</h3><p>${text(a.summary['zh-Hans'])}</p><span class="read-more">阅读文章 <span>↗</span></span></a>${favButton(a)}</article>`).join('') : '<p class="empty">这里还没有文章。喜欢的文章可以收藏在这里。</p>'}</div></section>`;
}
function examples(items) { return (items || []).map(e => `<div class="example"><div lang="ja">${segments(e.segments)}</div><p>${translated(e.translations)}</p></div>`).join(''); }
function detail(a) {
  app.innerHTML = `<article class="reader"><a class="back" href="#/">← 返回文章列表</a><header class="reader-header"><div class="card-meta"><span>${date(a.date)}</span><span class="level">${text(a.level)}</span><span>${categoryName(a.category)} · READING NOTE</span></div><h1 lang="ja">${segments(a.title.segments)}</h1><p>${translated(a.title.translations)}</p>${favButton(a)}</header>
  <div class="reader-layout"><div><section class="paper"><div class="content-label"><span>01 / 本文</span><span>JAPANESE</span></div><div class="passage" lang="ja">${a.paragraphs.map(p => `<p>${p.sentences.map(s => segments(s.segments)).join('')}</p>`).join('')}</div></section>
  <section class="translation"><div class="content-label"><span>02 / 翻译</span><div class="languages" aria-label="翻译语言"><button data-language="zh-Hans" class="${language === 'zh-Hans' ? 'selected' : ''}">中文</button><button data-language="en" class="${language === 'en' ? 'selected' : ''}">EN</button></div></div><p>${translated(a.translations)}</p></section></div>
  <aside class="sidebar"><div class="aside-heading"><span>READING NOTES</span><span>✳</span></div><p>读完文章后，<br>再来看看这些表达。</p><a href="#vocabulary">词汇 <span>↘</span></a><a href="#grammar">语法 <span>↘</span></a></aside></div>
  <section class="notes" id="vocabulary"><div class="notes-heading"><div><p class="eyebrow">WORDS & EXPRESSIONS</p><h2>词汇 <span>ことば</span></h2></div><span>${String(a.vocabulary.length).padStart(2, '0')}</span></div><div class="vocab-grid">${a.vocabulary.map(v => `<div class="note-card"><div class="word-title"><h3 lang="ja">${text(v.expression)}</h3><span>${text(v.reading)}</span></div><p class="word-type">${text(v.part_of_speech.join(' / '))}</p><p>${translated(v.meanings)}</p>${v.usage_notes ? `<p class="muted">${translated(v.usage_notes)}</p>` : ''}${v.loanword ? `<div class="origin"><strong>外来语 · ${text(v.loanword.japanese_reading)}</strong><p>${translated(v.loanword.explanation)}</p><small>${[v.loanword.source_language, v.loanword.source_word, v.loanword.source_pronunciation_ipa ? `/${v.loanword.source_pronunciation_ipa}/` : '', v.loanword.origin_status === 'unknown' ? '来源未知' : v.loanword.origin_status === 'uncertain' ? '来源未确定' : ''].filter(Boolean).map(text).join(' · ')}</small></div>` : ''}${examples(v.examples)}${v.related?.length ? `<p class="muted">相关：${v.related.map(text).join('、')}</p>` : ''}</div>`).join('') || '<p class="empty">暂无词汇笔记。</p>'}</div></section>
  <section class="notes" id="grammar"><div class="notes-heading"><div><p class="eyebrow">GRAMMAR NOTES</p><h2>语法 <span>文法</span></h2></div><span>${String(a.grammar.length).padStart(2, '0')}</span></div><div class="grammar-list">${a.grammar.map(g => `<div class="note-card"><h3 lang="ja">${text(g.pattern)}</h3><p>${translated(g.explanation)}</p><p class="formation"><strong>接续</strong> ${translated(g.formation)}</p>${examples(g.examples)}</div>`).join('') || '<p class="empty">暂无语法笔记。</p>'}</div></section></article>`;
}
function render() {
  const match = location.hash.match(/^#\/article\/([^/]+)$/);
  if (!match) { list(); return; }
  let id; try { id = decodeURIComponent(match[1]); } catch (_) { id = ''; }
  const article = articles.find(a => a.id === id);
  if (article) detail(article); else app.innerHTML = '<p class="notice">找不到这篇文章。 <a href="#/">返回列表</a></p>';
}
app.addEventListener('click', event => {
  const favorite = event.target.closest('[data-favorite]');
  if (favorite) { const id = favorite.dataset.favorite; favorites.has(id) ? favorites.delete(id) : favorites.add(id); try { localStorage.setItem(storageKey, JSON.stringify([...favorites])); } catch (_) { alert('无法保存收藏，请检查浏览器的本地存储设置。'); } render(); return; }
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
    const response = await fetch('articles/index.json');
    if (!response.ok) throw new Error('无法读取文章索引');
    const paths = await response.json();
    if (!Array.isArray(paths) || paths.some(path => typeof path !== 'string')) throw new Error('文章索引格式有误');
    const results = await Promise.all(paths.map(async path => { const response = await fetch(path); if (!response.ok) throw new Error(`无法读取文章：${path}`); return response.json(); }));
    articles = results.sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
    render();
  } catch (error) { app.innerHTML = `<p class="notice">加载失败：${text(error.message)}。请通过 HTTP 服务打开网站后重试。</p>`; }
}
load();
