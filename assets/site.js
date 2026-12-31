const root = document.documentElement;
const appearance = document.querySelector('.appearance');
const search = document.querySelector('#search');
const archive = document.querySelector('#archive');
const params = new URLSearchParams(location.search);
let timer;

export function notify(message) {
  const notice = document.querySelector('.notice');
  notice.textContent = message;
  notice.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => { notice.hidden = true; }, 2200);
}

export async function copy(text) {
  let message;
  try {
    await navigator.clipboard.writeText(text);
    message = '已复制';
  } catch {
    message = '无法访问剪贴板，请手动复制';
  }
  const feedback = document.querySelector('#share[open] small');
  if (feedback) feedback.textContent = message;
  else notify(message);
}

function theme(mode) {
  root.dataset.theme = mode;
  document.querySelectorAll('[data-mode]').forEach(item => {
    item.setAttribute('aria-pressed', item.dataset.mode === mode);
  });
}

try { theme(localStorage.getItem('theme') || 'system'); } catch { theme('system'); }
window.addEventListener('storage', event => {
  if (event.key === 'theme') theme(event.newValue || 'system');
});

document.addEventListener('click', event => {
  const target = event.target.closest('button,dialog');
  if (appearance && !appearance.contains(event.target)) appearance.open = false;
  if (!target) return;
  if (target.dataset.mode) {
    theme(target.dataset.mode);
    try { localStorage.setItem('theme', target.dataset.mode); } catch {}
    appearance.open = false;
    appearance.querySelector('summary').focus();
  }
  if (target.dataset.open) {
    const dialog = document.getElementById(target.dataset.open);
    dialog.showModal();
    if (dialog === search) loadSearch();
  }
  if (target.hasAttribute('data-close')) target.closest('dialog').close();
  if (target.dataset.copy) copy(target.dataset.copy);
  if (target === event.target && target.tagName === 'DIALOG') {
    const rect = target.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) target.close();
  }
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && appearance?.open) {
    appearance.open = false;
    appearance.querySelector('summary').focus();
  }
});

if (archive) {
  const years = archive.querySelector('select');
  const tabs = [...archive.querySelectorAll('.tabs button')];
  const empty = archive.querySelector('#no-posts');
  let category = tabs.find(tab => tab.textContent === params.get('category')) || tabs[0];
  years.value = params.get('year') || '';
  if (years.selectedIndex < 0) years.selectedIndex = 0;

  function filter() {
    let count = 0;
    tabs.forEach(tab => tab.setAttribute('aria-pressed', tab === category));
    archive.querySelectorAll('[data-year]').forEach(group => {
      const before = count;
      group.querySelectorAll('li').forEach(item => {
        item.hidden = (years.value && years.value !== group.dataset.year)
          || (category !== tabs[0] && item.dataset.category !== category.textContent);
        if (!item.hidden) count++;
      });
      group.hidden = count === before;
    });
    empty.hidden = count > 0;
    archive.querySelector('h1 small').textContent = `${count} 篇`;
    const url = new URL(location.href);
    for (const [key, value] of [['year', years.value], ['category', category !== tabs[0] && category.textContent]]) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    history.replaceState(history.state, '', url);
  }
  years.addEventListener('change', filter);
  tabs.forEach(tab => tab.addEventListener('click', () => { category = tab; filter(); }));
  empty.querySelector('button').onclick = () => {
    years.value = '';
    category = tabs[0];
    filter();
    category.focus();
  };
  filter();
}

let index;
let loading = false;
async function loadSearch() {
  if (index || loading) return;
  const status = search.querySelector('.search-status');
  status.textContent = '正在加载…';
  loading = true;
  try {
    const response = await fetch('/search.json', { signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error();
    index = await response.json();
    renderResults();
  } catch {
    index = null;
    status.textContent = '搜索索引加载失败。';
    const retry = document.createElement('button');
    retry.textContent = '重试';
    retry.onclick = loadSearch;
    status.append(retry);
  } finally {
    loading = false;
  }
}

function highlighted(text, term) {
  const fragment = document.createDocumentFragment();
  const pos = text.toLowerCase().indexOf(term);
  if (!term || pos < 0) fragment.append(text);
  else {
    const mark = document.createElement('mark');
    mark.textContent = text.slice(pos, pos + term.length);
    fragment.append(text.slice(0, pos), mark, text.slice(pos + term.length));
  }
  return fragment;
}

function renderResults() {
  if (!index) return;
  const term = search.querySelector('input').value.trim().toLowerCase();
  const results = search.querySelector('.results');
  results.replaceChildren();
  const matches = index.map(post => ({
    ...post, priority: [post.title, post.topic, post.text].findIndex(value => value.toLowerCase().includes(term))
  })).filter(post => post.priority !== -1).sort((a, b) => a.priority - b.priority);
  search.querySelector('.search-status').textContent = !term ? '近期文章'
    : matches.length ? `找到 ${matches.length} 篇文章` : '没有找到相关文章';
  for (const post of term ? matches : matches.slice(0, 6)) {
    const link = document.createElement('a');
    link.href = post.path;
    const title = document.createElement('strong');
    title.append(highlighted(post.title, term));
    const detail = document.createElement('small');
    if (term) {
      const start = Math.max(0, post.text.toLowerCase().indexOf(term) - 26);
      const snippet = (start ? '…' : '') + post.text.slice(start, start + 120 + term.length);
      detail.append(highlighted(`${post.topic} · ${snippet}`, term));
    } else detail.textContent = `${post.date} · ${post.topic}`;
    link.append(title, detail);
    link.onclick = () => search.close();
    results.append(link);
  }
  results.scrollTop = 0;
}

if (search) {
  const input = search.querySelector('input');
  input.addEventListener('input', renderResults);
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing) search.querySelector('.results a')?.click();
  });
  if (params.has('search')) {
    input.value = params.get('search');
    search.showModal();
    loadSearch();
    const url = new URL(location.href);
    url.searchParams.delete('search');
    history.replaceState(history.state, '', url);
  }
}
