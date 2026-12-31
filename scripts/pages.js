import * as icons from 'lucide';
import { categories, escape as e, origin, projects, series } from './content.js';

export function icon(name, size = 18) {
  const nodes = icons[name].map(([tag, attrs]) =>
    `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${e(v)}"`).join(' ')}/>`).join('');
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${nodes}</svg>`;
}

export function tool(name, label, attrs) {
  return `<button type="button" class="tool" title="${label}" aria-label="${label}" ${attrs}>${icon(name)}</button>`;
}

const email = 'renyuzhuo@foxmail.com';
const close = tool('X', '关闭', 'data-close');
const links = [['/', '文章'], ['/series/', '系列'], ['/about/', '关于']];
const contacts = `<section class="contacts"><h2>联系与订阅</h2>
  <a href="/zzuhtzy/mail.html">${icon('Mail')}邮箱</a>
  <button data-open="wechat">${icon('MessagesSquare')}微信公众号</button>
  <a href="/feed.xml">${icon('Rss')}RSS 订阅</a></section>`;

function navigation(path) {
  return `<header class="mast">
    <a class="brand" href="/">RenYuZhuo</a>
    <nav aria-label="主导航">
      ${links.map(([url, text]) => `<a href="${url}"${url === path ? ' aria-current="page"' : ''}>${text}</a>`).join('')}
      ${tool('Search', '搜索文章', 'data-open="search"')}
      <details class="appearance"><summary class="tool" aria-label="外观" title="外观">
        ${icon('Monitor')}${icon('Sun')}${icon('Moon')}</summary>
        <div>${[['system', 'Monitor', '跟随系统'], ['light', 'Sun', '浅色'], ['dark', 'Moon', '深色']].map(
          ([key, glyph, title]) => `<button data-mode="${key}">${icon(glyph, 16)}${title}${icon('Check', 16)}</button>`
        ).join('')}</div>
      </details>
    </nav>
  </header>`;
}

const dialogs = `<dialog id="search" aria-label="搜索文章">
    <div class="dialog-head">${icon('Search', 20)}
      <input autofocus type="search" placeholder="搜索标题或正文" aria-label="搜索标题或正文" maxlength="100">${close}
    </div>
    <p class="search-status" role="status"></p><div class="results"></div>
  </dialog>
  <dialog id="wechat" aria-label="微信公众号"><div class="dialog-head">微信公众号${close}</div>
    <img loading="lazy" src="/zzuhtzy/images/qrcode_renyuzhuo.jpg" width="220" height="220" alt="RenYuZhuo 微信公众号二维码">
  </dialog>
  <div class="notice" role="status" hidden></div>`;

export function layout({ title, path, body, article = false, description = 'RenYuZhuo 的个人博客，记录开发实践、个人作品和生活随笔。' }) {
  const pageTitle = `${title} · RenYuZhuo`;
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${e(pageTitle)}</title>
  <meta name="description" content="${e(description)}">
  <link rel="canonical" href="${origin}${path}">
  <meta property="og:type" content="${article ? 'article' : 'website'}">
  <meta property="og:title" content="${e(pageTitle)}">
  <meta property="og:description" content="${e(description)}">
  <meta property="og:url" content="${origin}${path}">
  <link rel="alternate" type="application/rss+xml" title="RenYuZhuo" href="/feed.xml">
  <link rel="icon" href="/favicon.ico">
  <script>
    try { document.documentElement.dataset.theme = localStorage.getItem('theme') || 'system'; } catch {}
  </script>
  ${path === '/' ? '<script src="/assets/legacy.js"></script>' : ''}
  <link rel="stylesheet" href="/assets/style.css">
  <script type="module" src="/assets/site.js"></script>
  ${article ? '<script type="module" src="/assets/reader.js"></script>' : ''}
</head>
<body>
  <a class="skip" href="#main">跳到正文</a>
  ${navigation(path)}
  <main id="main">${body}</main>
  <footer class="foot"><a href="https://github.com/renyuzhuo">RenYuZhuo</a>
    <a href="/zzuhtzy/mail.html">邮箱</a><button data-open="wechat">公众号</button>
    <a href="/feed.xml">RSS</a><a class="record" href="https://beian.miit.gov.cn/">京ICP备2024053830号-3</a></footer>
  ${dialogs}
</body>
</html>`;
}

function sidebar(posts) {
  return `<aside class="rail"><section><h2>系列阅读</h2>
    ${series.map(group => {
      const count = posts.filter(post => post.group === group).length;
      return count ? `<a class="series-link" href="/series/#${group.id}"><span>${group.name}
        <small>${count} 篇文章</small></span>${icon('ArrowUpRight')}</a>` : '';
    }).join('')}</section>${contacts}</aside>`;
}

function row(post, fullDate = false) {
  const { path, title, date, category, topic, number } = post;
  return `<li data-category="${category}" data-number="${number}"><a class="post" href="${path}">
    <time datetime="${date}">${fullDate ? date : date.slice(5).replace('-', '.')}</time>
    <span>${e(title)}</span><small>${e(topic)}</small>
  </a></li>`;
}

export function archive(posts) {
  const years = [...new Set(posts.map(post => post.year))];
  const tabs = ['全部', ...categories.filter(category => category !== '作品')];
  return `<div class="columns"><div id="archive">
    <div class="row"><h1>文章归档<small aria-live="polite">${posts.length} 篇</small></h1>
      <label class="years"><select aria-label="筛选年份"><option value="">全部年份</option>
        ${years.map(year => `<option>${year}</option>`).join('')}</select>${icon('ChevronDown', 16)}</label>
    </div>
    <nav class="tabs" aria-label="文章分类">
      ${tabs.map((item, i) => `<button aria-pressed="${!i}">${item}</button>`).join('')}
    </nav>
    ${years.map(year => `<section data-year="${year}"><h2 class="year">${year}</h2>
      <ul>${posts.filter(post => post.year === year).map(post => row(post)).join('')}</ul></section>`).join('')}
    <div id="no-posts" hidden><p>这个年份下暂无该分类的文章。</p><button class="action">清除筛选</button></div>
  </div>${sidebar(posts)}</div>`;
}

export function inOrder(posts, group) {
  return group.order.map(number => posts.find(post => post.number === number)).filter(Boolean);
}

export function collections(posts) {
  return `<div class="columns"><div class="collection"><h1>系列阅读</h1>
    ${series.map(group => {
      const items = inOrder(posts, group);
      return items.length ? `<section id="${group.id}"><h2 class="year">${group.name}</h2>
        <ul>${items.map(post => row(post, true)).join('')}</ul></section>` : '';
    }).join('')}</div><aside class="rail">${contacts}</aside></div>`;
}

export function work(posts) {
  return `<div class="columns"><div><h1>个人作品</h1>
    ${projects.map(project => {
      const post = posts.find(item => item.number === project.number);
      if (!post) return '';
      return `<section class="project"><h2><a href="${post.path}">${e(post.title)}${icon('ArrowUpRight', 21)}</a></h2>
        <p>${e(post.summary)}</p><div class="actions">
        <a href="${post.path}">项目介绍 ${icon('ArrowRight', 16)}</a>
        ${project.url ? `<a href="${project.url}">访问作品 ${icon('ExternalLink', 16)}</a>` : ''}
        </div></section>`;
    }).join('')}</div>${sidebar(posts)}</div>`;
}

export function about(posts) {
  return `<div class="columns"><div class="about"><h1>关于我</h1>
    <p>RenYuZhuo</p>
    <p>感谢我的父母，感谢所有爱过我和帮助过我的人。</p>
    <div class="actions"><a href="/projects/">个人作品 ${icon('ArrowRight', 16)}</a>
      <a href="https://github.com/renyuzhuo">GitHub ${icon('ArrowUpRight', 16)}</a></div>
    <h2>联系我</h2>
    <div class="actions"><a href="mailto:${email}">${email}</a>${tool('Copy', '复制邮箱', `data-copy="${email}"`)}</div>
    <button class="action" data-open="wechat">${icon('MessagesSquare')}微信公众号</button>
    <h2>本站</h2>
    <div class="actions"><a href="/MIT/">MIT License</a><a href="/donate/">赞赏</a><a href="/PrivacyPolicy.html">Privacy Policy</a></div>
  </div>${sidebar(posts)}</div>`;
}

function tableOfContents(headings) {
  return `<nav aria-label="本篇目录">${headings.map(item =>
    `<a href="#${item.id}" data-depth="${item.depth}">${e(item.text)}</a>`).join('')}</nav>`;
}

function readerDialogs() {
  return `<template id="copy-code">${tool('Copy', '复制代码', 'data-code')}</template>
    <dialog id="gallery" aria-label="查看图片">
      <div class="dialog-head"><span role="status"></span>
        ${tool('ChevronLeft', '上一张', 'data-prev')}${tool('ChevronRight', '下一张', 'data-next')}
        ${tool('ZoomOut', '缩小', 'data-out')}${tool('ZoomIn', '放大', 'data-in')}
        ${tool('Maximize', '适应窗口', 'data-fit')}${close}
      </div>
      <div class="image-stage"><img alt=""></div>
      <div class="image-error" hidden>图片加载失败 <button class="action">重试</button></div>
    </dialog>
    <dialog id="share" aria-label="分享文章">
      <div class="dialog-head">分享文章${close}</div>
      <div class="share-body">
        <p></p>
        <div class="actions">
          <button data-link>${icon('Link2')}复制链接</button>
          <button data-summary>${icon('Copy')}复制摘要</button>
          <button data-poster>${icon('ImageDown')}分享海报</button>
        </div>
        <canvas width="900" height="1160" hidden></canvas>
        <a download="RenYuZhuo.png" hidden>${icon('Download')}下载海报</a>
        <small role="status"></small>
      </div>
    </dialog>`;
}

export function article(post, posts) {
  const { group, title, date, headings, number, blocks } = post;
  const ordered = group ? inOrder(posts, group) : [...posts].reverse();
  const i = ordered.indexOf(post);
  const previous = ordered[i - 1];
  const next = ordered[i + 1];
  const toc = headings.length >= 3 ? tableOfContents(headings) : '';
  return `<div class="columns reading">
    <article data-number="${number}">
      <div class="crumb"><a data-return href="/">${icon('ArrowLeft', 16)}文章归档</a>
        ${group ? `${icon('ChevronRight', 14)}<a href="/series/#${group.id}">${group.name}</a>` : ''}</div>
      <h1>${e(title)}</h1>
      <div class="meta"><a href="/about/">RenYuZhuo</a><time datetime="${date}">${date}</time>
        ${blocks ? `<span>${blocks} 个代码块</span>` : ''}
        ${tool('Link2', '复制文章链接', 'data-link')}${tool('Share2', '分享文章', 'data-open="share"')}
      </div>
      <button class="resume" hidden>${icon('BookMarked', 16)}继续阅读 <span></span></button>
      ${toc ? `<details class="compact-toc"><summary>${icon('ListTree')}本篇目录${icon('ChevronDown', 16)}</summary>${toc}</details>` : ''}
      <div class="prose">${post.html}</div>
      <div class="discussion"><a href="https://github.com/renyuzhuo/Blog/issues/${number}">
        ${icon('MessagesSquare')}在 GitHub 讨论${icon('ArrowUpRight', 16)}</a>
        <button data-open="share">${icon('Share2')}分享</button>
      </div>
      <nav class="adjacent" aria-label="相邻文章">
        ${previous ? `<a href="${previous.path}"><small>${icon('ArrowLeft', 15)}上一篇</small>${e(previous.title)}</a>` : ''}
        ${next ? `<a rel="next" href="${next.path}"><small>下一篇${icon('ArrowRight', 15)}</small>${e(next.title)}</a>` : ''}
      </nav>
    </article>
    <aside class="toc">
      ${toc ? `<h2>本篇目录</h2>${toc}` : ''}
      ${group ? `<a href="/series/#${group.id}">${icon('BookOpen', 16)}${group.name} · ${i + 1}/${ordered.length}</a>` : ''}
      ${next ? `<a href="${next.path}">下一篇 · ${e(next.title)} ${icon('ArrowRight', 16)}</a>` : ''}
    </aside></div>
    ${readerDialogs()}`;
}
