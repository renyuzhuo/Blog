import { copyFile, cp, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import QRCode from 'qrcode';
import { collectSeries, describe, escape as e, origin, renderMarkdown } from './content.js';
import { about, archive, article, collections, layout, work } from './pages.js';

const snapshot = JSON.parse(await readFile('scripts/posts.json', 'utf8'));
const wechat = JSON.parse(await readFile('WeChatBlog/TextBlog.json', 'utf8'));
// The historical series is a fixed local archive, separate from synced Issues and feeds.
const history = JSON.parse(await readFile('scripts/webrtc.json', 'utf8'));
const archived = history.map(describe).filter(post => post.seriesName === 'WebRTC');
const entries = [...snapshot.filter(post => post.site).map(describe), ...archived]
  .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.number - a.number);
const posts = entries.filter(post => post.site);
const series = collectSeries(entries);
if (!posts.length || !wechat.length || new Set(entries.map(p => p.number)).size !== entries.length) {
  throw new Error('Empty or duplicate entries; run npm run sync');
}
for (const post of entries) {
  if (!Number.isSafeInteger(post.number) || !post.title || !post.body) throw new Error('Invalid post');
  Object.assign(post, renderMarkdown(post));
}

const output = await mkdtemp('.site-');
const urls = [];
async function write(file, data) {
  const target = join(output, file);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, data);
}

async function page(path, title, body, options) {
  urls.push(origin + path);
  await write(`${path}index.html`, layout({ path, title, body, ...options }));
}

async function build() {
  for (const file of [
    '404.html', 'CNAME', 'PrivacyPolicy.html', 'favicon.ico', 'googleb03552cd7a070a3d.html',
    '.well-known/assetlinks.json', 'WeChatBlog/TextBlog.json', 'zzuhtzy/index.html',
    'zzuhtzy/mail.html', 'zzuhtzy/fonts/fonts.woff2'
  ]) {
    const path = join(output, file);
    await mkdir(dirname(path), { recursive: true });
    await copyFile(file, path);
  }
  await cp('assets', join(output, 'assets'), { recursive: true });
  const excludedImages = new Set(['.DS_Store', 'loading.gif', 'donate_wechat.png', 'donate_alipay.png']);
  await cp('zzuhtzy/images', join(output, 'zzuhtzy/images'), {
    recursive: true, filter: file => !excludedImages.has(basename(file))
  });
  await page('/', '文章归档', archive(posts, series));
  await page('/series/', '系列阅读', collections(series));
  await page('/projects/', '个人作品', work(posts, series));
  await page('/about/', '关于我', about(series));
  for (const post of entries) {
    await page(post.path, post.title, article(post, posts, series), { article: true, description: post.summary });
    await write(post.path + 'qr.png', await QRCode.toBuffer(origin + post.path, { width: 240 }));
  }
  const license = renderMarkdown({ body: await readFile('scripts/mit.md', 'utf8') });
  await page('/MIT/', 'LICENSE', `<article class="standalone"><h1>LICENSE</h1><div class="prose">${license.html}</div></article>`);
  await write('search.json', JSON.stringify(posts.map(({ title, text, path, date, topic }) =>
    ({ title, text, path, date, topic }))));
  await write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(url => `  <url><loc>${e(url)}</loc></url>`).join('\n')}
</urlset>`);
  await write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
  await write('feed.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>RenYuZhuo</title><link>${origin}/</link><language>zh-CN</language>
<description>RenYuZhuo 的个人博客</description>
<atom:link href="${origin}/feed.xml" rel="self" type="application/rss+xml"/>
${posts.map(post => `<item>
  <title>${e(post.title)}</title><link>${origin}${post.path}</link><guid>${origin}${post.path}</guid>
  <pubDate>${new Date(post.created_at).toUTCString()}</pubDate>
  <description>${e(post.summary)}</description>
</item>`).join('\n')}
</channel></rss>`);
}

try {
  await build();
  await rm('dist', { force: true, recursive: true });
  await rename(output, 'dist');
  console.log(`dist: ${urls.length} pages, ${posts.length} articles, ${archived.length} archived, ${wechat.length} WeChat posts`);
} catch (error) {
  await rm(output, { force: true, recursive: true });
  throw error;
}
