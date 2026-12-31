import { rename, writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';

const creators = new Set(['renyuzhuo', 'rwebrtc']);
const api = 'https://api.github.com/repos/renyuzhuo/Blog/issues';
const byNumber = new Map();
const headers = { Accept: 'application/vnd.github+json' };
if (process.env.GITHUB_ACTIONS && process.env.GITHUB_TOKEN) {
  headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
}

async function getPage(page) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(`${api}?state=all&sort=created&direction=desc&per_page=100&page=${page}`, {
        headers,
        signal: AbortSignal.timeout(20000)
      });
      if (!response.ok) throw Object.assign(new Error(`GitHub Issues: HTTP ${response.status}`), {
        status: response.status
      });
      const issues = await response.json();
      if (!Array.isArray(issues)) throw new Error('Unexpected GitHub response');
      return issues;
    } catch (error) {
      if (attempt === 3 || error.status < 500) throw error;
      await delay(attempt * 1500);
    }
  }
}

for (let page = 1; ; page++) {
  const issues = await getPage(page);
  for (const issue of issues) {
    const login = issue.user?.login;
    if (issue.pull_request || typeof login !== 'string' || !creators.has(login.toLowerCase())) continue;
    const { number, title, body, created_at, updated_at, state } = issue;
    const labels = issue.labels.map(label => label.name);
    const site = state === 'open' && labels.includes('Blog');
    const wechat = labels.includes('TextBlog');
    if (!site && !wechat) continue;
    if (!Number.isSafeInteger(number) || !title || !body?.trim() || !Date.parse(created_at)) {
      throw new Error(`Incomplete issue #${number}; keeping previous snapshot`);
    }
    byNumber.set(number, { number, author: login, title, created_at, updated_at, body, labels, site, wechat });
  }
  if (issues.length < 100) break;
}

const items = [...byNumber.values()];
const posts = items.filter(post => post.site);
const text = items.filter(post => post.wechat).map(({ number, title, created_at, body }) => ({
  number, title, created_at: created_at.slice(0, 19).replace('T', ' '), body
}));
if (!posts.length || !text.length) {
  throw new Error('Missing archive or WeChat feed; keeping previous snapshot');
}

async function save(path, data, indent) {
  const file = new URL(`../${path}`, import.meta.url);
  const temp = new URL(`${file.href}.${process.pid}.tmp`);
  await writeFile(temp, JSON.stringify(data, null, indent));
  await rename(temp, file);
}

if (!process.argv.includes('--wechat-only')) await save('scripts/posts.json', posts, 2);
await save('WeChatBlog/TextBlog.json', text);
console.log(`${posts.length} blog posts, ${text.length} WeChat posts`);
