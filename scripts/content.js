import { decodeHTML } from 'entities';
import hljs from 'highlight.js';
import { Marked } from 'marked';
import sanitize from 'sanitize-html';

export const origin = 'https://renyuzhuo.cn';
const kotlin = '用 Kotlin 写 Android';
const legacyKotlin = new Set([24, 26, 27, 29, 31, 32]);
const knownSeries = new Map([
  [kotlin, { id: 'kotlin', name: kotlin, topic: 'Kotlin' }],
  ['WebRTC', { id: 'webrtc', name: 'WebRTC 学习笔记', topic: 'WebRTC' }]
]);
export const projects = [
  { number: 58, url: 'https://travel.g.renyuzhuo.cn/' },
  { number: 21 },
  { number: 11 }
];
const topics = {
  'AI 工具': [59, 61], 'Mac': [28, 39], 'Unity': [37], '设计模式': [15],
  '随笔': [22, 45, 50, 51, 55, 57], '理财': [53], '作品': projects.map(item => item.number),
  'Android': [3, 8, 10, 17, 20, 25, 30], '技术': [33]
};
export const categories = ['随笔', '技术', '作品', '理财'];

export function describe(post) {
  const seriesName = post.labels.find(label => label.startsWith('系列:'))?.slice(3).trim()
    || (legacyKotlin.has(post.number) ? kotlin : '');
  const assigned = post.labels.find(label => categories.includes(label));
  const topic = post.labels.find(label => label.startsWith('主题:'))?.slice(3).trim()
    || knownSeries.get(seriesName)?.topic
    || Object.keys(topics).find(key => topics[key].includes(post.number)) || assigned || '技术';
  const category = assigned || (categories.includes(topic) ? topic : '技术');
  const date = post.created_at.slice(0, 10);
  const path = `/posts/${post.number}/`;
  return { ...post, topic, seriesName, category, date, year: date.slice(0, 4), path };
}

export function collectSeries(posts) {
  // Newest first determines series order; read each series from its oldest post.
  const series = new Map();
  for (const [name, items] of Map.groupBy(posts, post => post.seriesName)) {
    if (!name) continue;
    const info = knownSeries.get(name) || { id: `series-${Buffer.from(name).toString('base64url')}`, name };
    series.set(name, { ...info, items: items.reverse() });
  }
  return series;
}

export function escape(text) {
  return String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

function plain(html) {
  return decodeHTML(sanitize(html, { allowedTags: [], allowedAttributes: {} }))
    .replace(/\s+/g, ' ').trim();
}

const languageHints = { 3: 'java', 4: 'java', 9: 'java', 26: 'kotlin', 27: 'kotlin', 29: 'kotlin', 32: 'kotlin' };
const markdownTags = ['p', 'br', 'hr', 'a', 'img', 'strong', 'b', 'i', 'em', 'del', 's', 'sub', 'sup',
  'ul', 'ol', 'li', 'blockquote', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'pre', 'code',
  'span', 'kbd', 'h2', 'h3', 'h4', 'h5', 'h6', 'figure', 'figcaption', 'details', 'summary'];

export function renderMarkdown(post) {
  const headings = [];
  const summaries = [];
  let blocks = 0;
  const md = new Marked({ renderer: {
    heading({ tokens, depth }) {
      const label = this.parser.parseInline(tokens);
      const id = `section-${headings.length + 1}`;
      headings.push({ id, text: plain(label), depth });
      const level = Math.min(6, Math.max(2, depth));
      return `<h${level} id="${id}">${label}</h${level}>\n`;
    },
    paragraph({ tokens }) {
      const body = this.parser.parseInline(tokens);
      if (summaries.length < 3) {
        const text = plain(body);
        if (text) summaries.push(text);
      }
      return `<p>${body}</p>\n`;
    },
    code({ text, lang }) {
      blocks++;
      const hint = lang?.split(/\s/)[0]?.toLowerCase() || languageHints[post.number];
      const language = hint && hljs.getLanguage(hint) ? hint : 'plaintext';
      const content = hljs.highlight(text, { language }).value;
      const name = hljs.getLanguage(language).name || language;
      return `<figure><figcaption>${escape(name)}</figcaption><pre><code>${content}</code></pre></figure>\n`;
    }
  } });
  const html = sanitize(md.parse(post.body), {
    allowedTags: markdownTags,
    allowedAttributes: {
      img: ['src', 'alt', 'title', 'width', 'height', 'decoding', 'loading'],
      a: ['href', 'title'], ol: ['start'], span: ['class'],
      h2: ['id'], h3: ['id'], h4: ['id'], h5: ['id'], h6: ['id']
    },
    allowedClasses: { span: ['hljs-*'] },
    allowedSchemes: ['https', 'http', 'mailto'],
    allowedSchemesByTag: { img: ['https', 'http'] },
    transformTags: {
      img: sanitize.simpleTransform('img', { loading: 'lazy', decoding: 'async' })
    }
  });
  const text = plain(html);
  const summary = summaries.join(' ') || text || post.title;
  const excerpt = Array.from(summary).slice(0, 110).join('');
  return { html, text, blocks, headings, summary: excerpt + (excerpt.length < summary.length ? '…' : '') };
}
