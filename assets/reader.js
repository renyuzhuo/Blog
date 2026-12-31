import { copy } from './site.js';

const article = document.querySelector('article');
const prose = article.querySelector('.prose');
const canonical = document.querySelector('link[rel="canonical"]').href;
const title = article.querySelector('h1').textContent;
const summary = document.querySelector('meta[name="description"]').content;
const referrer = document.referrer && new URL(document.referrer);
if (referrer && referrer.origin === location.origin && referrer.pathname === '/') {
  article.querySelector('[data-return]').href = referrer.pathname + referrer.search;
}

for (const caption of prose.querySelectorAll('figure:has(pre code) figcaption')) {
  caption.append(document.querySelector('#copy-code').content.cloneNode(true));
  caption.querySelector('[data-code]').onclick = () => copy(caption.parentElement.querySelector('pre').textContent);
}

const contents = document.querySelector('.compact-toc');
const sections = [...prose.querySelectorAll('[id^="section-"]')];
const links = [...document.querySelectorAll('.toc nav a')];
let active = -1;
function syncContents() {
  const index = Math.max(0, sections.findLastIndex(heading => heading.getBoundingClientRect().top <= 92));
  if (active === index) return;
  if (links[active]) links[active].removeAttribute('aria-current');
  active = index;
  const link = links[index];
  link.setAttribute('aria-current', 'location');
  const nav = link.parentElement;
  if (link.offsetTop < nav.scrollTop || link.offsetTop + link.offsetHeight > nav.scrollTop + nav.clientHeight) {
    nav.scrollTop = link.offsetTop - nav.clientHeight / 3;
  }
}
if (contents) {
  contents.querySelector('nav').onclick = () => { contents.open = false; };
  document.addEventListener('scroll', syncContents, { passive: true });
  syncContents();
}

const key = `reading:${article.dataset.number}`;
const resume = article.querySelector('.resume');
function saveProgress() {
  if (scrollY < 240) return;
  const fraction = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight);
  try {
    if (fraction >= 0.98) localStorage.removeItem(key);
    else localStorage.setItem(key, String(fraction));
  } catch {}
}
let saved;
try { saved = Number(localStorage.getItem(key)); } catch {}
if (saved > 0 && saved < 1 && !location.hash) {
  resume.hidden = false;
  resume.querySelector('span').textContent = `${Math.round(saved * 100)}%`;
  resume.onclick = () => {
    resume.hidden = true;
    window.scrollTo(0, saved * (document.documentElement.scrollHeight - innerHeight));
  };
}
window.addEventListener('pagehide', saveProgress);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) saveProgress();
});

const gallery = document.querySelector('#gallery');
const images = [...prose.querySelectorAll('img')];
const stage = gallery.querySelector('.image-stage');
const viewer = stage.querySelector('img');
const failure = gallery.querySelector('.image-error');
const prev = gallery.querySelector('[data-prev]');
const next = gallery.querySelector('[data-next]');
let current = 0;
let scale = 1;
function zoom(value) {
  const before = scale;
  scale = Math.max(1, Math.min(value, 5));
  const left = (stage.scrollLeft + stage.clientWidth / 2) * scale / before;
  const top = (stage.scrollTop + stage.clientHeight / 2) * scale / before;
  viewer.style.width = viewer.style.height = `${scale * 100}%`;
  stage.scrollTo(left - stage.clientWidth / 2, top - stage.clientHeight / 2);
  gallery.querySelector('[data-out]').disabled = scale === 1;
  gallery.querySelector('[data-in]').disabled = scale === 5;
}
function showImage(index) {
  current = index;
  if (!gallery.open) gallery.showModal();
  prev.disabled = current === 0;
  next.disabled = current === images.length - 1;
  gallery.querySelector('span').textContent = `${current + 1} / ${images.length}`;
  failure.hidden = true;
  viewer.hidden = false;
  viewer.alt = images[current].alt;
  viewer.src = images[current].src;
  zoom(1);
}
images.forEach((img, index) => {
  if (img.closest('a')) return;
  img.tabIndex = 0;
  img.setAttribute('role', 'button');
  img.setAttribute('aria-label', `查看图片：${img.alt || index + 1}`);
  img.onclick = () => showImage(index);
  img.onkeydown = event => {
    if (['Enter', ' '].includes(event.key)) {
      event.preventDefault();
      showImage(index);
    }
  };
});
viewer.onerror = () => { failure.hidden = false; viewer.hidden = true; };
failure.querySelector('button').onclick = () => showImage(current);
prev.onclick = () => showImage(current - 1);
next.onclick = () => showImage(current + 1);
gallery.querySelector('[data-in]').onclick = () => zoom(scale + 0.5);
gallery.querySelector('[data-out]').onclick = () => zoom(scale - 0.5);
gallery.querySelector('[data-fit]').onclick = () => zoom(1);
viewer.ondblclick = () => zoom(scale === 1 ? 2 : 1);
gallery.onkeydown = event => {
  if (event.key === 'ArrowLeft') prev.click();
  if (event.key === 'ArrowRight') next.click();
};

const share = document.querySelector('#share');
share.querySelector('p').textContent = summary;
share.onclose = () => { share.querySelector('small').textContent = ''; };
document.querySelectorAll('[data-link]').forEach(button => { button.onclick = () => copy(canonical); });
share.querySelector('[data-summary]').onclick = () => copy(`${title}\n${summary}\n${canonical}`);
share.querySelector('[data-poster]').onclick = async () => {
  const canvas = share.querySelector('canvas');
  const link = share.querySelector('a');
  const qr = new Image();
  qr.src = new URL(canonical).pathname + 'qr.png';
  const ctx = canvas.getContext('2d');
  const status = share.querySelector('small');
  status.textContent = '';
  try {
    await Promise.all([document.fonts.ready, qr.decode()]);
  } catch {
    status.textContent = '二维码加载失败，请刷新后重试';
    return;
  }
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#161918';
  ctx.font = '900 48px Chivo, sans-serif';
  ctx.fillText('RenYuZhuo', 68, 112);
  ctx.fillStyle = '#bd3928';
  ctx.fillRect(68, 174, 60, 8);

  function drawLines(text, y, spacing, limit) {
    let line = '';
    const words = new Intl.Segmenter('zh-CN', { granularity: 'word' });
    for (const { segment } of words.segment(text)) {
      if (line && ctx.measureText(line + segment).width > 754) {
        if (--limit === 0) {
          ctx.fillText(line + '…', 68, y, 760);
          return;
        }
        ctx.fillText(line, 68, y, 760);
        line = '';
        y += spacing;
      }
      if (line || segment.trim()) line += segment;
    }
    ctx.fillText(line, 68, y, 760);
  }
  ctx.fillStyle = '#161918';
  ctx.font = 'bold 54px sans-serif';
  drawLines(title, 280, 76, 4);
  ctx.font = '32px sans-serif';
  ctx.fillStyle = '#505957';
  drawLines(summary, 610, 52, 5);
  ctx.fillText(article.querySelector('time').dateTime, 68, 998);
  ctx.fillText(new URL(canonical).hostname, 68, 1050);
  ctx.drawImage(qr, 600, 880, 230, 230);
  link.href = canvas.toDataURL('image/png');
  canvas.hidden = link.hidden = false;
  link.scrollIntoView({ block: 'nearest' });
};
