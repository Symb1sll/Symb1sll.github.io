(() => {
  'use strict';

  const dialog = document.getElementById('blog-search');
  if (typeof dialog?.showModal !== 'function') return;

  const input = dialog.querySelector('input');
  const status = dialog.querySelector('[data-search-status]');
  const results = dialog.querySelector('[data-search-results]');
  const retry = dialog.querySelector('[data-search-retry]');
  let index;
  let searchRun = 0;
  let opener;

  const normalize = value => value.normalize('NFKC').toLowerCase();

  function loadIndex() {
    if (!index) {
      index = fetch(dialog.dataset.index).then(response => {
        if (!response.ok) throw new Error('Search request failed');
        return response.json();
      }).then(posts => posts.map(post => ({
        ...post,
        url: new URL(post.path, location.href),
        titleSearch: normalize(post.title),
        metaSearch: normalize([post.summary, ...post.categories, ...post.tags].join(' ')),
        bodySearch: normalize(post.content)
      })).filter(post => post.url.origin === location.origin && ['http:', 'https:'].includes(post.url.protocol)))
        .catch(error => {
          index = undefined;
          throw error;
        });
    }
    return index;
  }

  function matchScore(post, terms, query) {
    let score = post.titleSearch === query ? 30 : post.titleSearch.includes(query) ? 15 : 0;
    for (const term of terms) {
      if (post.titleSearch.includes(term)) score += 8;
      else if (post.metaSearch.includes(term)) score += 4;
      else if (post.bodySearch.includes(term)) score += 1;
      else return 0;
    }
    return score;
  }

  function matchSnippet(post, terms) {
    const summary = normalize(post.summary);
    if (post.summary && terms.some(term => post.titleSearch.includes(term) || summary.includes(term))) {
      return post.summary;
    }
    const hits = terms.map(term => post.bodySearch.indexOf(term)).filter(position => position >= 0);
    if (!hits.length) return post.summary;

    const first = Math.min(...hits);
    const start = Math.max(0, first - 28);
    const end = start + 120;
    return `${start ? '…' : ''}${post.content.slice(start, end).trim()}${end < post.content.length ? '…' : ''}`;
  }

  function highlight(element, value, pattern) {
    let cursor = 0;
    for (const match of value.matchAll(pattern)) {
      element.append(value.slice(cursor, match.index));
      const mark = document.createElement('mark');
      mark.textContent = match[0];
      element.append(mark);
      cursor = match.index + match[0].length;
    }
    element.append(value.slice(cursor));
  }

  function renderResults(posts, terms) {
    const pattern = new RegExp(terms.slice().sort((a, b) => b.length - a.length)
      .map(term => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'giu');
    const fragment = document.createDocumentFragment();
    for (const { post } of posts.slice(0, 30)) {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = post.url.href;
      const title = document.createElement('strong');
      highlight(title, post.title, pattern);
      link.append(title);
      const metadata = document.createElement('small');
      metadata.textContent = [post.date, post.categories.join('、')].filter(Boolean).join(' / ');
      link.append(metadata);
      const snippet = matchSnippet(post, terms);
      if (snippet) {
        const description = document.createElement('p');
        highlight(description, snippet, pattern);
        link.append(description);
      }
      item.append(link);
      fragment.append(item);
    }
    results.replaceChildren(fragment);
  }

  async function search() {
    const run = ++searchRun;
    const query = normalize(input.value).trim().replace(/\s+/g, ' ');
    retry.hidden = true;
    results.replaceChildren();
    if (!query) {
      status.textContent = '输入关键字开始搜索。';
      return;
    }

    status.textContent = '正在搜索…';
    const terms = [...new Set(query.split(' '))];
    try {
      const posts = await loadIndex();
      if (run !== searchRun) return;
      const matches = posts.map(post => ({ post, score: matchScore(post, terms, query) }))
        .filter(item => item.score > 0).sort((a, b) => b.score - a.score);
      if (!matches.length) {
        status.textContent = '没有找到相关文章，请试试其他关键字。';
        return;
      }
      status.textContent = matches.length > 30
        ? `找到 ${matches.length} 篇文章，显示前 30 篇。`
        : `找到 ${matches.length} 篇文章。`;
      renderResults(matches, terms);
    } catch {
      if (run !== searchRun) return;
      status.textContent = '搜索暂时不可用，请重新加载。';
      retry.hidden = false;
    }
  }

  function openSearch() {
    if (dialog.open) return;
    opener = document.activeElement;
    dialog.showModal();
    input.focus();
    input.select();
  }

  const shortcut = document.querySelector('[data-shortcut]');
  if (/Mac|iPad|iPhone/.test(navigator.userAgentData?.platform || navigator.platform)) shortcut.textContent = '⌘ K';
  for (const button of document.querySelectorAll('[data-open-search]')) {
    button.hidden = false;
    button.addEventListener('click', openSearch);
  }
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      openSearch();
    }
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => opener?.focus());
  input.addEventListener('input', event => {
    if (!event.isComposing) search();
  });
  input.addEventListener('compositionend', search);
  input.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if (event.key === 'Enter') results.querySelector('a')?.click();
    if (event.key === 'Escape') {
      event.preventDefault();
      dialog.close();
    }
  });
  retry.addEventListener('click', () => {
    input.focus();
    search();
  });
})();
