/* Zitong Jiang — portfolio.
   All content lives in the JSON block <script id="content"> inside index.html.
   The owner can switch on "Edit site" to change text, images, videos, sections and collections,
   then "Publish" writes a new index.html (every earlier version stays in the artifact's history). */
(() => {
'use strict';
const SRC = document.getElementById('content');
const ORIG = SRC.textContent;
let C = JSON.parse(ORIG);
const Q = new URLSearchParams(location.search);
const LOCAL_EDIT = false; // static export: editing happens on the Claude version
const app = document.getElementById('app');
const nav = document.getElementById('nav');
const LANGS = C.langs.map(l => l[0]);
const DKEY = 'zj-draft-v2';
let lang = 'en', cleanup = [], editing = false, canEdit = LOCAL_EDIT, dirtyFlag = false;
const caps = { artifact: null, assets: null, downloads: null };

/* ---------- helpers ---------- */
const t = v => v == null ? '' : (typeof v === 'string' ? v : (v[lang] || v.en || ''));
const ui = k => t(C.ui[k]);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isUrl = k => typeof k === 'string' && /[/:]/.test(k);
const big = k => !k ? '' : (isUrl(k) ? k : (C.remote && C.remote[k]) || `media/${k}.webp`);
const thumb = big;
/* small images come from sprite sheets (C.atlas); anything not in a sheet, such as an upload, uses its own file */
function sprite(k, alt = '') {
  const A = C.atlas, m = A && A.map && A.map[k];
  if (!m) return `<img src="${esc(big(k))}" alt="${esc(alt)}" loading="lazy">`;
  const [f, x, y, w, h] = m, [AW, AH] = A.files[f];
  const bs = `${(AW / w * 100).toFixed(3)}% ${(AH / h * 100).toFixed(3)}%`;
  const bp = `${(AW > w ? x / (AW - w) * 100 : 0).toFixed(3)}% ${(AH > h ? y / (AH - h) * 100 : 0).toFixed(3)}%`;
  return `<span class="sprite" role="img" aria-label="${esc(alt)}" style="aspect-ratio:${w}/${h};background-image:url(media/${f}.webp);background-size:${bs};background-position:${bp}"></span>`;
}
const vsrc = k => isUrl(k) ? k : `media/${k}.mp4`;
const vposter = b => b.poster ? big(b.poster) : (isUrl(b.src) ? '' : `media/${b.src}-poster.jpg`);
const dims = () => C.dims || (C.dims = {});
const ratio = k => { const d = dims()[k]; return d ? d[0] / d[1] : 0.75; };
const ik = it => Array.isArray(it) ? it[0] : it;
const byId = id => C.series.find(s => s.id === id);
const sp = s => 'series.' + C.series.indexOf(s);
const collections = () => C.series.filter(s => s.kind === 'collection').sort((a, b) => b.sort - a.sort);
const extras = () => C.series.filter(s => s.kind !== 'collection').sort((a, b) => b.sort - a.sort);
const resumeHref = () => (C.resume && (C.resume[lang] || C.resume.en)) || '';
const link = r => {
  const name = !r ? 'home' : (r.startsWith('c/') ? r.slice(2) : r);
  if (lang === 'en') return name === 'home' ? '#' : '#' + name;
  return '#' + name + '-' + lang;
};
function parse() {
  const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
  const m = h.match(/^(.*?)(?:-(en|zh|es|fr|it))?$/);
  const name = (m && m[1]) || 'home', lg = m && m[2] ? m[2] : null;
  let parts = [];
  if (name === 'collections' || name === 'about') parts = [name];
  else if (byId(name)) parts = ['c', name];
  return { name, parts, lang: lg };
}
const P = p => p === '' ? [] : String(p).split('.');
function getP(p) { let o = C; for (const k of P(p)) { if (o == null) return undefined; o = o[k]; } return o; }
function setP(p, v) {
  const ks = P(p); let o = C;
  for (let i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null) o[ks[i]] = /^\d+$/.test(ks[i + 1]) ? [] : {}; o = o[ks[i]]; }
  o[ks[ks.length - 1]] = v;
}
const EL = {
  en: { heroAlt: 'Second header image (optional)', edit: 'Edit site', editing: 'Editing', typing: 'Text you type goes into', preview: 'Preview', back: 'Back to editing', undo: 'Undo', discard: 'Discard', publish: 'Publish', exit: 'Exit', saved: 'All changes published', unsaved: 'Unpublished changes (saved on this device)', publishing: 'Publishing…', addImg: '+ Add images', addSec: '+ Add section', grid: 'Image grid', text: 'Text', video: 'Video', wide: 'Wide image', del: 'Delete', up: 'Move up', down: 'Move down', left: 'Move left', right: 'Move right', rep: 'Replace', cols: 'Columns', cover: 'Cover on the Collections page', hero: 'Opening image', theme: 'Colours', bg: 'Background', fg: 'Text', accent: 'Accent', delSeries: 'Delete this collection', newSeries: '+ New collection', newExtra: '+ New page', open: 'Open', sure: 'Click again to confirm', gallery: 'Images floating around the name', frames: 'Rotating dress — front, right, back, left', sphere: 'Sphere images', cv: 'Replace résumé (PDF)', addRow: '+ Add', uploading: 'Uploading…', noUpload: 'Uploading works on the published page in Claude.', heic: 'This photo format cannot be read here. Export it as JPG and try again.', tooBig: 'File is over 20 MB. Compress it and try again.', conflict: 'A newer version was published elsewhere; the page reloaded to it.', failed: 'Could not publish: ', name: 'Name of the new collection', ok: 'Create', cancel: 'Cancel', local: 'Local preview: Publish downloads a new index.html to replace the one in the site folder.', caption: 'caption', title: 'Title', body: 'Text', kindExtra: 'Show under “Also in the portfolio”', sphereTitle: 'Sphere title', email: 'Email', drag: 'Drag to reorder' },
  zh: { heroAlt: '开篇第二张图（可选）', edit: '编辑网站', editing: '编辑中', typing: '现在输入的文字写入', preview: '预览', back: '返回编辑', undo: '撤销', discard: '放弃修改', publish: '发布', exit: '退出', saved: '所有修改已发布', unsaved: '有未发布的修改（已暂存在本设备）', publishing: '正在发布…', addImg: '+ 添加图片', addSec: '+ 添加板块', grid: '图片网格', text: '文字', video: '视频', wide: '大图', del: '删除', up: '上移', down: '下移', left: '左移', right: '右移', rep: '替换', cols: '列数', cover: 'Collections 页面封面', hero: '开篇大图', theme: '配色', bg: '背景', fg: '文字', accent: '强调色', delSeries: '删除这个系列', newSeries: '+ 新建系列', newExtra: '+ 新建页面', open: '打开', sure: '再点一次确认', gallery: '名字周围漂浮的图片', frames: '旋转裙子 — 正面、右侧、背面、左侧', sphere: '过程球图片', cv: '替换简历（PDF）', addRow: '+ 添加', uploading: '上传中…', noUpload: '上传功能需在 Claude 中打开已发布的页面使用。', heic: '这种照片格式在这里无法读取，请导出为 JPG 后再试。', tooBig: '文件超过 20 MB，请压缩后再试。', conflict: '别处发布了更新的版本，页面已刷新到该版本。', failed: '发布失败：', name: '新系列名称', ok: '创建', cancel: '取消', local: '本地预览：点“发布”会下载新的 index.html，用它替换网站文件夹里的同名文件。', caption: '图注', title: '标题', body: '正文', kindExtra: '放在“作品集其他内容”中', sphereTitle: '球体标题', email: '邮箱', drag: '拖动可调整顺序' }
};
const E = k => (EL[lang] || EL.en)[k] || EL.en[k];

function setTheme(th) {
  const r = document.documentElement.style;
  const def = { bg: '#f4ece8', fg: '#221a1c', muted: '#7a6a6d', accent: '#783f4d', panel: '#ebe1dd' };
  const x = Object.assign({}, def, th || {});
  r.setProperty('--bg', x.bg); r.setProperty('--fg', x.fg); r.setProperty('--muted', x.muted);
  r.setProperty('--accent', x.accent); r.setProperty('--panel', x.panel);
  document.body.style.background = x.bg; document.body.style.color = x.fg;
}

/* ---------- editable text ---------- */
function tx(p, tag = 'span', cls = '', ph = '') {
  const s = t(getP(p));
  if (!editing) return s ? `<${tag}${cls ? ` class="${cls}"` : ''}>${esc(s)}</${tag}>` : '';
  return `<${tag} class="${cls} ed" data-p="${p}" data-ph="${esc(ph || '…')}" contenteditable="plaintext-only" spellcheck="false">${esc(s)}</${tag}>`;
}

/* ---------- nav ---------- */
function renderNav(route) {
  const cur = route.parts[0] || '', curId = route.parts[1];
  const on = c => c ? ' class="on"' : '';
  const ex = extras();
  nav.innerHTML = `
    <a class="brand" href="${link('')}">${esc(C.name)}</a>
    <button class="menu-btn" aria-expanded="false">${esc(ui('menu'))}</button>
    <div class="links">
      <a href="${link('collections')}"${on(cur === 'collections' || (cur === 'c' && byId(curId) && byId(curId).kind === 'collection'))}>${esc(ui('collections'))}</a>
      ${ex.map(s => `<a href="${link('c/' + s.id)}"${on(curId === s.id)}>${esc(t(s.title))}</a>`).join('')}
      <a href="${link('about')}"${on(cur === 'about')}>${esc(ui('about'))}</a>
      <a class="cv" href="${esc(resumeHref())}" data-cv target="_blank" rel="noopener">${esc(ui('resumeShort'))} ↓</a>
      <div class="langs" role="group" aria-label="Language">${C.langs.map(([k, n]) => `<button data-lang="${k}" class="${k === lang ? 'on' : ''}" lang="${k}">${n}</button>`).join('')}</div>
    </div>`;
  const mb = nav.querySelector('.menu-btn');
  mb.onclick = () => { const o = nav.classList.toggle('open'); mb.setAttribute('aria-expanded', o); };
  nav.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => switchLang(b.dataset.lang));
  nav.querySelectorAll('.links a').forEach(a => a.addEventListener('click', () => nav.classList.remove('open')));
}
let keepScroll = null;
function switchLang(l) {
  if (l === lang) return;
  try { localStorage.setItem('zj-lang', l); } catch (e) {}
  const H = document.documentElement.scrollHeight;
  keepScroll = H ? scrollY / H : 0;
  const r = parse();
  const nh = l === 'en' ? (r.name === 'home' ? '#' : '#' + r.name) : '#' + r.name + '-' + l;
  if (location.hash === nh || (nh === '#' && location.hash === '')) route(); else location.hash = nh;
}

/* résumé download: artifact frames block <a download>, so use the downloads capability when present */
document.addEventListener('click', async e => {
  const a = e.target.closest('[data-cv]'); if (!a || editing && e.target.closest('.ed')) return;
  const href = resumeHref(); if (!href) return;
  if (!caps.downloads) return; // falls back to opening the PDF in a new tab
  e.preventDefault();
  try {
    const blob = await (await fetch(href)).blob();
    await caps.downloads.save({ filename: 'Zitong_Jiang_Resume.pdf', data: blob });
  } catch (err) { if (!err || err.code !== 'declined') window.open(href, '_blank', 'noopener'); }
});

function foot() {
  return `<footer class="foot">
    <a class="mail" href="mailto:${esc(C.email)}">${esc(C.email)}</a>
    ${(C.links || []).map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join('')}
    <a href="${esc(resumeHref())}" data-cv target="_blank" rel="noopener">${esc(ui('resume'))} ↓</a>
    <span class="sp">© 2026 ${esc(C.name)} · ${esc(ui('based'))}</span>
  </footer>`;
}

/* ---------- lightbox ---------- */
const lb = document.getElementById('lb');
const lbImg = lb.querySelector('img');
let lbList = [], lbI = 0;
function openLB(list, i) { if (editing) return; lbList = list; lbI = i; showLB(); lb.classList.add('on'); document.body.classList.add('lb-open'); }
function closeLB() { lb.classList.remove('on'); document.body.classList.remove('lb-open'); }
function showLB() {
  const it = lbList[lbI]; if (!it) return;
  lbImg.classList.remove('show');
  const im = new Image(); im.src = big(it[0]);
  const done = () => { lbImg.src = im.src; requestAnimationFrame(() => lbImg.classList.add('show')); };
  if (im.complete) done(); else { im.onload = done; im.onerror = done; }
  lbImg.alt = t(it[1]) || '';
  lb.querySelector('.cap').textContent = t(it[1]) || '';
  lb.querySelector('.count').textContent = lbList.length > 1 ? `${lbI + 1} / ${lbList.length}` : '';
  lb.querySelector('.p').style.display = lb.querySelector('.n').style.display = lbList.length > 1 ? '' : 'none';
  const nx = lbList[(lbI + 1) % lbList.length]; if (nx) (new Image()).src = big(nx[0]);
}
const step = d => { lbI = (lbI + d + lbList.length) % lbList.length; showLB(); };
lb.querySelector('.x').onclick = closeLB;
lb.querySelector('.p').onclick = e => { e.stopPropagation(); step(-1); };
lb.querySelector('.n').onclick = e => { e.stopPropagation(); step(1); };
lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('stagebox')) closeLB(); });
let sw = null;
lb.addEventListener('pointerdown', e => { sw = e.clientX; });
lb.addEventListener('pointerup', e => { if (sw != null && Math.abs(e.clientX - sw) > 60 && lbList.length > 1) step(e.clientX < sw ? 1 : -1); sw = null; });
document.addEventListener('keydown', e => {
  if (!lb.classList.contains('on')) return;
  if (e.key === 'Escape') closeLB();
  if (e.key === 'ArrowLeft') step(-1);
  if (e.key === 'ArrowRight') step(1);
});
function lbLabels() {
  lb.querySelector('.x').textContent = ui('close');
  lb.querySelector('.p').setAttribute('aria-label', ui('prev'));
  lb.querySelector('.n').setAttribute('aria-label', ui('next'));
}

/* ---------- figures ---------- */
let groups = [];
function group(items) { groups.push(items); return groups.length - 1; }
function fig(k, cap, gi, idx, opts = {}) {
  const r = ratio(k), d = dims()[k] || [3, 4];
  const src = opts.big ? big(k) : (r > 1.4 || opts.wide ? big(k) : thumb(k));
  return `<figure class="fig rv" data-g="${gi}" data-i="${idx}">
      <div class="ph"><img src="${esc(src)}" alt="${esc(t(cap) || '')}" loading="lazy" width="${d[0]}" height="${d[1]}"></div>
      ${cap && t(cap) ? `<figcaption>${esc(t(cap))}</figcaption>` : ''}
    </figure>`;
}
/* "01 — Title" → small numeral label above the title */
function hnum(str) { const m = /^(\d{1,2})\s*[—–-]\s*(.+)$/.exec(str || ''); return m ? `<span class="num">${esc(m[1].padStart(2, '0'))}</span>${esc(m[2])}` : esc(str || ''); }
function head(b, bp) {
  if (editing) return `<div class="blk-head">${tx(bp + '.h', 'h2', '', E('title'))}${tx(bp + '.p', 'p', '', E('body'))}</div>`;
  if (!t(b.h) && !t(b.p)) return '';
  return `<div class="blk-head rv"><h2>${hnum(t(b.h))}</h2>${t(b.p) ? `<p>${esc(t(b.p))}</p>` : '<p></p>'}</div>`;
}

/* edit-mode media */
function tb(btns) { return `<div class="etb">${btns.join('')}</div>`; }
const B = (a, label, extra = '') => `<button type="button" data-a="${a}" title="${esc(label)}" ${extra}>${label.length > 2 ? esc(label) : label}</button>`;
function efig(lp, i, it, fields) {
  const k = ik(it), d = dims()[k] || [3, 4];
  const capHtml = (fields || []).map(f => tx(`${lp}.${i}.${f}`, 'div', 'ecap', E('caption'))).join('');
  return `<figure class="efig" data-lp="${lp}" data-i="${i}">
    ${tb([B('l', '←', `aria-label="${E('left')}"`), B('r', '→', `aria-label="${E('right')}"`), B('rep', '⟳', `aria-label="${E('rep')}"`), B('del', '✕', `aria-label="${E('del')}"`)])}
    <div class="ph" draggable="true" title="${esc(E('drag'))}">${k ? `<img src="${esc(thumb(k))}" alt="" width="${d[0]}" height="${d[1]}" loading="lazy" draggable="false">` : ''}</div>${capHtml}</figure>`;
}
function elist(lp, kind, fields, cls = '') {
  const list = getP(lp) || [];
  return `<div class="egrid ${cls}">${list.map((it, i) => efig(lp, i, it, fields)).join('')}
    <button type="button" class="eadd" data-a="add" data-lp="${lp}" data-kind="${kind}">${E('addImg')}</button></div>`;
}
function eimg(p, label, cls = '') {
  const k = getP(p);
  return `<figure class="efig single ${cls}" data-fp="${p}">${tb([B('rep', '⟳ ' + E('rep'))])}
    <div class="ph" draggable="true" title="${esc(E('drag'))}">${k ? `<img src="${esc(big(k))}" alt="" draggable="false">` : '<div class="empty">+</div>'}</div><div class="elabel">${esc(label)}</div></figure>`;
}

/* ---------- HOME ---------- */
function renderHome() {
  setTheme({ bg: '#1c0b11', fg: '#f4ece8', muted: '#b8a3a8', accent: '#c9a77e', panel: '#2b1219' });
  nav.style.setProperty('--navfg', '#f4ece8'); nav.classList.remove('solid');
  const H = C.home || {}, frames = H.frames || [];
  const name = C.name.split(' ');
  app.innerHTML = `
  <section class="home">
    <div class="void" id="void" aria-label="${esc(ui('galleryHint'))}"></div>
    <h1 class="home-name" aria-label="${esc(C.name)}">${name.map((w, wi) => `<span class="w">${[...w].map((ch, ci) => `<i style="--d:${(wi * 6 + ci) * 45}ms">${esc(ch)}</i>`).join('')}</span>`).join('')}<small>${esc(ui('role'))}</small></h1>
    <div class="turn" id="turn" role="img" aria-label="${esc(ui('dressCap'))}">
      <div class="floor"></div>
      <div class="stage">${frames.map((k, i) => `<img src="${esc(big(k))}" alt="" ${i ? '' : 'fetchpriority="high"'} crossorigin="anonymous">`).join('')}<canvas class="gl" aria-hidden="true"></canvas></div>
      <a class="angle" href="${link('c/' + (H.link || 'solstiss'))}"><b></b><span>${esc(ui('dressCap'))}</span></a>
    </div>
    <div class="hints"><span>↔ ${esc(ui('dressHint'))}</span><span>✥ ${esc(ui('galleryHint'))}</span></div>
    <div class="home-left">
      ${tx('ui.role', 'div', 'role')}
      ${tx('ui.tagline', 'div', 'tag')}
    </div>
    <div class="home-right">
      <a class="btn fill" href="${link('collections')}">${esc(ui('viewAll'))} →</a>
      <a class="btn" href="${link('about')}">${esc(ui('about'))} · ${esc(ui('resumeShort'))}</a>
    </div>
  </section>
  ${editing ? `<section class="blk epanel"><h3>${E('frames')}</h3><div class="egrid frames">${frames.map((k, i) => eimg('home.frames.' + i, ['Front', 'Right', 'Back', 'Left'][i] || '')).join('')}</div>
    <h3>${E('gallery')}</h3>${elist('gallery', 'gal', [])}</section>` : ''}`;
  startVoid(document.getElementById('void'));
  if (frames.length) startTurn(document.getElementById('turn'), C.ui.angles || []);
}

function startVoid(el) {
  const items = (C.gallery || []).map(([k, sid], i) => {
    const s = byId(sid);
    const a = document.createElement('a');
    a.className = 'vcard'; a.href = s ? link('c/' + sid) : link('collections');
    a.innerHTML = `${sprite(k, s ? t(s.title) : '')}<span>${esc(s ? t(s.title) : '')}</span>`;
    el.appendChild(a);
    const yaw = (i * 137.508) % 360, pitch = (((i * 0.618034) % 1) - 0.5) * 56, dist = 0.78 + ((i * 0.381966) % 1) * 0.5;
    return { a, yaw: yaw * Math.PI / 180, pitch: pitch * Math.PI / 180, dist, r: ratio(k) };
  });
  let cy = 0.4, cp = 0, vy = 0, vp = 0, drag = null, moved = 0, last = performance.now(), mx = 0, my = 0;
  const compactGallery = matchMedia("(max-width:760px)");
  function frame(now) {
    if (compactGallery.matches) { last = now; raf = requestAnimationFrame(frame); return; }
    const dt = Math.min(50, now - last); last = now;
    if (!drag) { cy += (vy + 0.00011 * dt); vy *= 0.94; cp += vp + (my * 0.04 - cp) * 0.02; vp *= 0.9; }
    cp = Math.max(-0.35, Math.min(0.35, cp));
    const w = el.clientWidth, h = el.clientHeight, base = Math.min(w, h) * 0.165;
    for (const it of items) {
      const x = Math.cos(it.pitch) * Math.sin(it.yaw), y = Math.sin(it.pitch), z = Math.cos(it.pitch) * Math.cos(it.yaw);
      const x1 = x * Math.cos(cy) - z * Math.sin(cy), z1 = x * Math.sin(cy) + z * Math.cos(cy);
      const y2 = y * Math.cos(cp) - z1 * Math.sin(cp), z2 = y * Math.sin(cp) + z1 * Math.cos(cp);
      const ax = Math.atan2(x1, z2), ay = Math.atan2(y2, Math.hypot(x1, z2));
      if (Math.abs(ax) >= 1.75) { it.a.style.opacity = 0; it.a.style.visibility = 'hidden'; continue; }
      it.a.style.visibility = 'visible';
      const sx = w / 2 + ax * w * 0.36 / it.dist + mx * 14 / it.dist, sy = h * 0.47 - ay * h * 0.95 / it.dist;
      const sc = (0.5 + 0.5 * Math.cos(ax)) / it.dist;
      const bw = base * (it.r >= 1 ? 1.25 : 0.85), bh = bw / it.r;
      const edge = Math.max(0, Math.min(1, (sy - 90) / 120, (h - sy - 60) / 140));
      const fade = Math.max(0, Math.min(1, (1.75 - Math.abs(ax)) / 0.6)) * (0.35 + 0.65 * Math.min(1, 1 / it.dist)) * (0.25 + 0.75 * edge);
      it.a.style.width = bw + 'px'; it.a.style.height = bh + 'px';
      it.a.style.opacity = fade.toFixed(3);
      it.a.style.zIndex = Math.round(100 - it.dist * 50);
      it.a.style.transform = `translate(${sx - bw / 2}px,${sy - bh / 2}px) perspective(900px) rotateY(${(-ax * 38).toFixed(2)}deg) scale(${sc.toFixed(3)})`;
    }
    raf = requestAnimationFrame(frame);
  }
  let raf = requestAnimationFrame(frame);
  const down = e => { drag = { x: e.clientX, y: e.clientY }; moved = 0; el.classList.add('drag'); };
  const move = e => {
    mx = (e.clientX / innerWidth - 0.5); my = (e.clientY / innerHeight - 0.5);
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; moved += Math.abs(dx) + Math.abs(dy);
    drag = { x: e.clientX, y: e.clientY };
    vy = dx * 0.0032; vp = -dy * 0.0016; cy += vy; cp += vp;
  };
  const up = () => { drag = null; el.classList.remove('drag'); };
  el.addEventListener('pointerdown', down);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  el.addEventListener('click', e => { if (moved > 8) { e.preventDefault(); e.stopPropagation(); } }, true);
  el.addEventListener('dragstart', e => e.preventDefault());
  el.addEventListener('wheel', e => { if (!compactGallery.matches && Math.abs(e.deltaX) > Math.abs(e.deltaY)) { vy += e.deltaX * 0.0004; e.preventDefault(); } }, { passive: false });
  cleanup.push(() => { cancelAnimationFrame(raf); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); });
}

/* 360° turn. Four photographed views are re-projected onto a rotating cylinder in a
   WebGL shader, so every in-between angle is synthesised and the dress turns continuously.
   Falls back to a cross-fade if WebGL or the image data is unavailable. */
function turnSpans(img) {
  const W = img.naturalWidth, H = img.naturalHeight, cv = document.createElement('canvas');
  cv.width = W; cv.height = H; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0);
  const d = cx.getImageData(0, 0, W, H).data;
  let L = new Float32Array(H).fill(NaN), R = new Float32Array(H).fill(NaN);
  const solid = new Int32Array(W + 1);
  const sol = new Float32Array(H), op = new Uint8Array(W);
  for (let y = 0; y < H; y++) {
    let n = 0; const row = y * W * 4;
    for (let x = 0; x < W; x++) { const v = d[row + x * 4 + 3] > 89; op[x] = v; n += v; solid[x + 1] = solid[x] + (d[row + x * 4 + 3] > 204 ? 1 : 0); }
    if (n > 2) {
      const lo = Math.max(1, Math.round(n * 0.005)), hi = Math.max(1, Math.round(n * 0.995));
      let c = 0, l = -1, r = -1;
      for (let x = 0; x < W; x++) if (op[x]) { c++; if (l < 0 && c >= lo) l = x; if (c >= hi) { r = x; break; } }
      L[y] = l; R[y] = r;
    }
    sol[y] = 0; L[y] = L[y]; // filled later
    op.fill(0);
    if (n > 2) sol[y] = (solid[R[y] + 1] - solid[L[y]]) / Math.max(1, R[y] - L[y] + 1);
  }
  const ys = []; for (let y = 0; y < H; y++) if (!isNaN(L[y])) ys.push(y);
  if (!ys.length) return null;
  const fill = A => { let k = 0; for (let y = 0; y < H; y++) { while (k < ys.length - 1 && ys[k + 1] <= y) k++; const y0 = ys[k], y1 = ys[Math.min(k + 1, ys.length - 1)]; if (y <= ys[0]) A[y] = A[ys[0]]; else if (y >= ys[ys.length - 1]) A[y] = A[ys[ys.length - 1]]; else if (y1 === y0) A[y] = A[y0]; else A[y] = A[y0] + (A[y1] - A[y0]) * (y - y0) / (y1 - y0); } };
  fill(L); fill(R);
  const med = (A, w) => { const o = new Float32Array(H), h = w >> 1, buf = []; for (let y = 0; y < H; y++) { buf.length = 0; for (let k = Math.max(0, y - h); k <= Math.min(H - 1, y + h); k++) buf.push(A[k]); buf.sort((p, q) => p - q); o[y] = buf[buf.length >> 1]; } return o; };
  const gau = (A, sg) => { const r = Math.ceil(sg * 3), k = []; let ks = 0; for (let i = -r; i <= r; i++) { const v = Math.exp(-i * i / (2 * sg * sg)); k.push(v); ks += v; } const o = new Float32Array(H); for (let y = 0; y < H; y++) { let a = 0; for (let i = -r; i <= r; i++) a += A[Math.min(H - 1, Math.max(0, y + i))] * k[i + r]; o[y] = a / ks; } return o; };
  L = gau(med(L, 61), 10); R = gau(med(R, 61), 10);
  const sm = med(sol, 25); let hem = H - 1;
  for (let y = Math.floor(H * 0.55); y < H; y++) if (sm[y] < 0.55) { hem = y; break; }
  for (let y = 0; y < H; y++) {
    if (y >= hem) { L[y] = L[hem]; R[y] = R[hem]; }
    const f = 1 - 0.7 * Math.min(1, Math.max(0, (y - hem) / Math.max(H - hem, 1) * 1.8)), c = (L[y] + R[y]) / 2, r = (R[y] - L[y]) / 2;
    L[y] = c - r * f; R[y] = c + r * f;
  }
  return { L, R, W, H, hem };
}
function turnGL(canvas, imgs) {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) return null;
  const n = imgs.length, W = imgs[0].naturalWidth, H = imgs[0].naturalHeight;
  if (imgs.some(im => im.naturalWidth !== W || im.naturalHeight !== H)) return null;
  const spans = imgs.map(turnSpans); if (spans.some(s => !s)) return null;
  const vs = 'attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const fs = `precision highp float;varying vec2 uv;uniform sampler2D tA,tB,sp;uniform float t,rA,rB,W,hA,hB,swing;
  const float PI=3.14159265;
  vec2 span(float row,float y){vec4 v=texture2D(sp,vec2((y+.5)/${H}.0,(row+.5)/${n}.0));return vec2(v.r*255.*256.+v.g*255.,v.b*255.*256.+v.a*255.)/16.;}
  void main(){float y=uv.y*${H}.0,x=uv.x*W;
   vec2 a=span(rA,y),b=span(rB,y);float e=.5-.5*cos(PI*t);
   float Lo=mix(a.x,b.x,e),Ro=mix(a.y,b.y,e),co=(Lo+Ro)*.5,ro=max((Ro-Lo)*.5,1.);
   float cA=(a.x+a.y)*.5,ra=max((a.y-a.x)*.5,1.),cB=(b.x+b.y)*.5,rb=max((b.y-b.x)*.5,1.);
   float s=(x-co)/ro,sc=clamp(s,-1.,1.),res=(s-sc)*ro;bool o=abs(res)>.001;
   float uo=asin(sc),th=uo-t*PI*.5,uA=th,uB=th+PI*.5;
   float xA=o?cA+ra*sign(res)+res*ra/ro:cA+ra*sin(clamp(uA,-PI*.5,PI*.5));
   float xB=o?cB+rb*sign(res)+res*rb/ro:cB+rb*sin(clamp(uB,-PI*.5,PI*.5));
   float wA=(o?.3:(abs(uA)<=PI*.5+.001?cos(uA)*cos(uA)+1e-4:0.))*(1.-t);
   float wB=(o?.3:(abs(uB)<=PI*.5+.001?cos(uB)*cos(uB)+1e-4:0.))*t;
   vec4 A=texture2D(tA,vec2(xA/W,uv.y)),B=texture2D(tB,vec2(xB/W,uv.y));
   float den=wA*A.a+wB*B.a,al=den/max(wA+wB,1e-6);
   vec3 c=(wA*A.rgb*A.a+wB*B.rgb*B.a)/max(den,1e-6);
   vec4 cyl=vec4(c*al,al);
   /* below the hem (wax drips, stand base) the cylinder model breaks down: blend to a plain dissolve of the two photos */
   float hem=mix(hA,hB,t),k=smoothstep(hem-70.,hem+10.,y);
   if(k>0.){float sf=smoothstep(.22,.78,t);
    // Pin the fringe at its seam. The centre stays rigid around the stand.
    float lengthWeight=smoothstep(hem,hem+.15*${H}.0,y);
    float outsideStand=smoothstep(.07,.19,abs(x-co)/W);
    x-=swing*lengthWeight*outsideStand*(.8+.2*sin(x*.055));
    vec4 FA=texture2D(tA,vec2((x-co+cA)/W,uv.y)),FB=texture2D(tB,vec2((x-co+cB)/W,uv.y));
    vec4 fl=vec4(FA.rgb*FA.a,FA.a)*(1.-sf)+vec4(FB.rgb*FB.a,FB.a)*sf;
    // Preserve the coverage of isolated threads between the two real views.
    float coverage = max(FA.a*(1.-smoothstep(.35,.85,t)), FB.a*smoothstep(.15,.65,t));
    float threadAlpha = max(fl.a,coverage);
    fl.rgb *= threadAlpha/max(fl.a,.0001);
    fl.a = threadAlpha;
    cyl=mix(cyl,fl,k);}
   gl_FragColor=cyl;}`;
  const sh = (ty, src) => { const o = gl.createShader(ty); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const tex = (src, w, h, data) => { const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, data ? gl.NEAREST : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, data ? gl.NEAREST : gl.LINEAR);
    if (data) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); return tx; };
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  const texs = imgs.map(im => tex(im));
  const sd = new Uint8Array(H * n * 4);
  spans.forEach((s, r) => { for (let y = 0; y < H; y++) { const l = Math.min(65535, Math.max(0, Math.round(s.L[y] * 16))), rr = Math.min(65535, Math.max(0, Math.round(s.R[y] * 16))), o = (r * H + y) * 4; sd[o] = l >> 8; sd[o + 1] = l & 255; sd[o + 2] = rr >> 8; sd[o + 3] = rr & 255; } });
  const spT = tex(null, H, n, sd);
  const U = k => gl.getUniformLocation(pr, k);
  gl.uniform1i(U('tA'), 0); gl.uniform1i(U('tB'), 1); gl.uniform1i(U('sp'), 2); gl.uniform1f(U('W'), W);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, spT);
  const size = () => { const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2); const h = Math.min(H, Math.round(r.height * dpr)); const w = Math.round(h * W / H); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } gl.viewport(0, 0, canvas.width, canvas.height); };
  return (f, sway = 0) => {
    size(); const ff = ((f % n) + n) % n, i0 = Math.floor(ff) % n, i1 = (i0 + 1) % n, fr = ff - Math.floor(ff);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texs[i0]);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texs[i1]);
    gl.uniform1f(U('swing'), sway); gl.uniform1f(U('t'), fr); gl.uniform1f(U('rA'), i0); gl.uniform1f(U('rB'), i1); gl.uniform1f(U('hA'), spans[i0].hem); gl.uniform1f(U('hB'), spans[i1].hem);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
}
function startTurn(el, angles) {
  const imgs = [...el.querySelectorAll('.stage img')], n = imgs.length, label = el.querySelector('.angle b');
  const canvas = el.querySelector('canvas.gl');
  let a = 0, drag = null, idle = 2, raf, vel = 0, lastLab = '', gl = null, last = performance.now();
  const studio = el.classList.contains('tailoring-turn');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const SPEED = studio ? 0 : 0.18;
  let previousAngle = a, sway = 0, swayVelocity = 0; // quarter-turns per second (≈17 s for a full turn)
  function fade() {
    const f = ((a % n) + n) % n, i0 = Math.floor(f), i1 = (i0 + 1) % n, m = f - i0;
    imgs.forEach((im, i) => { im.style.opacity = (i === i0 ? 1 - m : i === i1 ? m : 0).toFixed(3); im.style.transform = `scaleX(${(i === i0 ? 1 - 0.12 * m : i === i1 ? 0.88 + 0.12 * m : 1).toFixed(3)})`; });
  }
  function draw() {
    if (gl) gl(a, studio || reduced.matches ? 0 : sway); else fade();
    const f = ((a % n) + n) % n, lab = t(angles[Math.round(f) % n]);
    if (lab !== lastLab) { label.textContent = lab; lastLab = lab; }
  }
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!drag) {
      idle += dt;
      const speed = reduced.matches ? 0 : SPEED * Math.min(1, Math.max(0, idle - 1) / 1.2);
      a += (speed + vel) * dt;
      vel *= Math.exp(-5 * dt);
    }
    const angularSpeed = (a - previousAngle) / Math.max(dt, .001);
    previousAngle = a;
    const target = Math.max(-12, Math.min(12, -angularSpeed * 7));
    swayVelocity += ((target - sway) * 45 - swayVelocity * 8) * dt;
    sway += swayVelocity * dt;
    draw(); raf = requestAnimationFrame(loop);
  }
  const ready = () => Promise.all(imgs.map(im => im.complete && im.naturalWidth ? Promise.resolve() : new Promise(r => { im.onload = r; im.onerror = r; }))) ;
  if (canvas && n >= 2) ready().then(() => {
    if (!el.isConnected) return;
    try { gl = turnGL(canvas, imgs); } catch (e) { gl = null; }
    if (gl) { el.classList.add('gl-on'); draw(); }
  });
  el.addEventListener('pointerdown', e => { if (e.target.closest('a, button')) return; e.stopPropagation(); drag = { x: e.clientX, a, lx: e.clientX, time: performance.now() }; idle = 0; vel = 0; el.setPointerCapture(e.pointerId); el.classList.add('drag'); });
  el.addEventListener('pointermove', e => { if (!drag) return; a = drag.a - (e.clientX - drag.x) / 160; const now = performance.now();
    vel = Math.max(-3, Math.min(3, -(e.clientX - drag.lx) / 160 / Math.max(.012, (now - drag.time) / 1000)));
    drag.time = now; drag.lx = e.clientX; });
  const end = () => { drag = null; idle = 0; el.classList.remove('drag'); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  el.setAngle = v => { a = v; vel = 0; idle = -1e9; draw(); };
  el.getAngle = () => ((a % n) + n) % n;
  raf = requestAnimationFrame(loop);
  cleanup.push(() => cancelAnimationFrame(raf));
}

/* ---------- COLLECTIONS ---------- */
function renderIndex() {
  setTheme({ bg: '#74434f', fg: '#f4ece8', muted: '#d9c3c8', accent: '#c9a77e', panel: '#5c3543' });
  nav.style.setProperty('--navfg', '#f4ece8');
  groups = [];
  const cols = collections();
  const rows = cols.map((s, i) => {
    const p = sp(s);
    const inner = `
      <div class="tl"><span>${esc(t(s.season))}</span></div>
      <div class="pic">${s.cover ? `<img src="${esc(big(s.cover))}" alt="${esc(t(s.title))}" loading="lazy">` : '<div class="empty"></div>'}</div>
      <div class="meta">
        <div class="kick">${esc(t(s.season))}${s.badge ? `<span class="badge">${esc(ui('candidate'))}</span>` : ''}</div>
        <h2>${esc(t(s.title))}</h2>
        ${s.sub ? `<div class="sub">${esc(t(s.sub))}</div>` : ''}
        <p>${esc(t(s.intro))}</p>
        ${t(s.materials) ? `<dl><dt>${esc(ui('materials'))}</dt><dd>${esc(t(s.materials))}</dd></dl>` : ''}
        <span class="go">${esc(ui('view'))} <em>→</em></span>
      </div>`;
    if (!editing) return `<a class="row rv" href="${link('c/' + s.id)}">${inner}</a>`;
    return `<div class="row erow" data-sp="${p}">${tb([`<a href="${link('c/' + s.id)}">${E('open')} ↗</a>`, B('sup', '↑', `aria-label="${E('up')}"`), B('sdn', '↓', `aria-label="${E('down')}"`)])}${inner}
      <div class="ecover">${eimg(p + '.cover', E('cover'))}</div></div>`;
  }).join('');
  const minis = extras().map(s => `
    <a href="${link('c/' + s.id)}" class="rv">${s.cover ? `<img src="${esc(thumb(s.cover))}" alt="" loading="lazy">` : '<span class="empty"></span>'}
      <div><div class="kick">${esc(t(s.season))}</div><h4>${esc(t(s.title))}</h4><p>${esc(t(s.intro))}</p></div></a>`).join('');
  app.innerHTML = `<section class="index">
    ${tx('ui.collections', 'h1', 'rv')}
    ${tx('ui.indexLead', 'p', 'lead rv')}
    <div class="rows">${rows}</div>
    ${editing ? `<div class="enew"><button type="button" class="eadd" data-a="snew" data-kind="collection">${E('newSeries')}</button><button type="button" class="eadd" data-a="snew" data-kind="extra">${E('newExtra')}</button></div>` : ''}
    <div class="also"><h3>${esc(ui('also'))}</h3><div class="mini">${minis}</div></div>
    <div style="margin-top:8vh" class="rv"><a class="btn fill" href="${esc(resumeHref())}" data-cv target="_blank" rel="noopener">${esc(ui('resume'))} ↓</a></div>
    ${foot()}
  </section>`;
  bindFigures();
}

/* ---------- SERIES ---------- */
const viewText = {
  title: {en:'Tailoring in the round',zh:'环看成衣',es:'Sastrería en 360°',fr:'Tailleur à 360°',it:'Sartoria a 360°'},
  hint: {en:'Drag to rotate the jacket and skirt. Select a photograph to inspect the details.',zh:'左右拖动，环看西装与裙装。点开实拍照片，查看剪裁细节。',es:'Arrastra para girar el conjunto. Abre la fotografía para ver los detalles.',fr:'Faites glisser pour tourner le tailleur. Ouvrez la photo pour voir les détails.',it:'Trascina per ruotare il completo. Apri la foto per vedere i dettagli.'},
  photo: {en:'View photograph',zh:'查看实拍大图',es:'Ver fotografía',fr:'Voir la photo',it:'Apri la foto'},
  previous:{en:'Previous',zh:'上一张',es:'Anterior',fr:'Précédent',it:'Precedente'},
  next:{en:'Next',zh:'下一张',es:'Siguiente',fr:'Suivant',it:'Successiva'}
};
const tailoringAngles = [
  {en:'Front',zh:'正面',es:'Frente',fr:'Face',it:'Davanti'},
  {en:'Side I',zh:'侧面一',es:'Perfil I',fr:'Profil I',it:'Lato I'},
  {en:'Back',zh:'背面',es:'Espalda',fr:'Dos',it:'Dietro'},
  {en:'Side II',zh:'侧面二',es:'Perfil II',fr:'Profil II',it:'Lato II'}
];
function tailoringSection() {
  const frames = tailoringAngles.map((angle,i) => `<img src="media/tailoring-view-${i}.webp" alt="${esc(t(angle))}" style="opacity:${i === 0 ? 1 : 0}">`).join('');
  return `<section class="blk tailoring"><div class="blk-head"><h2>${t(viewText.title)}</h2><p>${t(viewText.hint)}</p></div>
    <div class="tailoring-panel"><div class="turn tailoring-turn"><div class="stage">${frames}</div><canvas class="gl" aria-hidden="true"></canvas><div class="angle"><b></b></div></div></div>
    <div class="turn-controls"><button type="button" data-step="-1" aria-label="${t(viewText.previous)}">‹</button><button type="button" data-photo>${t(viewText.photo)}</button><button type="button" data-step="1" aria-label="${t(viewText.next)}">›</button></div></section>`;
}
function bindTailoring() {
  const el = app.querySelector('.tailoring-turn');
  startTurn(el,tailoringAngles);
  for (const btn of app.querySelectorAll('[data-step]')) btn.onclick = () => el.setAngle(Math.round(el.getAngle()) + Number(btn.dataset.step));
  app.querySelector('[data-photo]').onclick = () => openLB(tailoringAngles.map((angle,i) => ['tailoring-detail-'+i,angle]),Math.round(el.getAngle()) % 4);
}
function bindDrapingRail() {
  const rail = app.querySelector('.drape-rail');
  if (!rail) return;
  const [prev,next] = rail.nextElementSibling.querySelectorAll('button');
  const counter = rail.nextElementSibling.querySelector('output');
  const step = () => rail.children[1].offsetLeft - rail.children[0].offsetLeft;
  const move = direction => rail.scrollBy({left:direction*step(),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  prev.onclick = () => move(-1);
  next.onclick = () => move(1);
  const update = () => {
    prev.disabled = rail.scrollLeft < 2;
    next.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2;
    const first = 1 + Math.round(rail.scrollLeft / step());
    const last = Math.min(rail.children.length,first + Math.max(1,Math.floor((rail.clientWidth+8)/step())) - 1);
    counter.textContent = (first === last ? first : first+'–'+last)+' / '+rail.children.length;
  };
  rail.addEventListener('scroll',update,{passive:true});
  const observer = new ResizeObserver(update); observer.observe(rail); cleanup.push(() => observer.disconnect());
  update();
}
function renderSeries(id) {
  const s = byId(id); if (!s) return renderIndex();
  const p = sp(s);
  setTheme(s.theme);
  nav.style.removeProperty('--navfg');
  groups = [];
  const heroWide = ratio(s.hero) > 1.15;
  const heroPic = editing ? eimg(p + '.hero', E('hero'), 'heroed') : (s.hero ? `<img src="${esc(big(s.hero))}" alt="${esc(t(s.title))}" fetchpriority="high">` : '') + (!editing && s.heroAlt ? `<figure class="hero-alt" data-g="${group([[s.heroAlt, null]])}" data-i="0"><img src="${esc(big(s.heroAlt))}" alt=""></figure>` : '');
  let html = `<div class="progress" id="progress"></div><article class="page">
    <section class="s-hero ${!s.hero && !editing ? 'nopic' : ''} ${heroWide ? 'wide' : ''} ${s.heroFit === 'contain' ? 'contain' : ''} ${s.heroClear ? 'clear' : ''} ${s.heroAlt ? 'has-alt' : ''}">
      ${s.hero || editing ? `<div class="pic"${s.heroBg ? ` style="background:${esc(s.heroBg)}"` : ''}>${heroPic}</div>` : ''}
      <div class="txt">
        <div>
          ${tx(p + '.season', 'div', 'kick', 'Season')}
          ${tx(p + '.title', 'h1', '', E('title'))}
          ${tx(p + '.sub', 'div', 'sub', editing ? 'Subtitle' : '')}
          ${s.badge ? `<div class="hero-badge">✦ ${esc(ui('candidate'))}</div>` : ''}
        </div>
        <div>
          ${tx(p + '.intro', 'p', 'intro', E('body'))}
          ${t(s.materials) || editing ? `<div class="mat"><b>${esc(ui('materials'))}</b>${tx(p + '.materials', 'span', '', ui('materials'))}</div>` : ''}
          ${s.facts ? `<dl class="facts">${s.facts.map((f, i) => `<div>${tx(`${p}.facts.${i}.0`, 'dt')}${tx(`${p}.facts.${i}.1`, 'dd')}</div>`).join('')}</dl>` : ''}
        </div>
      </div>
    </section>`;
  if (editing) html += seriesPanel(s, p);
  s.blocks.forEach((b, j) => {
    if (editing) html += addSecBtn(p, j);
    html += block(b, s, `${p}.blocks.${j}`);
  });
  if (id === 'studio' && !editing) html += tailoringSection();
  if (editing) html += addSecBtn(p, s.blocks.length);
  const sphTitle = s.sphereTitle ? p + '.sphereTitle' : 'ui.process';
  if (editing) html += `<section class="blk"><div class="blk-head">${tx(p + '.sphereTitle', 'h2', '', t(C.ui.process))}<p>${E('sphere')}</p></div>${elist(p + '.sphere', 'key', [], 'small')}</section>`;
  else if (s.sphere && s.sphere.length) html += `<section class="sphere-wrap"><div class="blk-head rv"><h2>${esc(t(getP(sphTitle)))}</h2><p>${esc(ui('processHint'))}</p></div><div class="sphere" id="sphere"><div class="hint">${esc(ui('processHint'))}</div></div></section>`;
  html += notesBlock(s, p);
  if (editing || (s.credits && s.credits.length)) html += `<section class="blk"><div class="blk-head rv"><h2>${esc(ui('credits'))}</h2><p></p></div>${credits(p + '.credits')}</section>`;
  const order = [...collections(), ...extras()];
  const nx = order[(order.indexOf(s) + 1) % order.length];
  html += `<section class="end">
      <a class="nextlink" href="${link('c/' + nx.id)}"><span>${esc(ui('nextCollection'))} →</span><b>${esc(t(nx.title))}</b></a>
      <div class="cta"><p>${esc(ui('lookingFor'))}</p><a class="btn fill" href="${esc(resumeHref())}" data-cv target="_blank" rel="noopener">${esc(ui('resume'))} ↓</a><a class="btn" href="${link('collections')}">← ${esc(ui('back'))}</a></div>
    </section>${foot()}</article>`;
  app.innerHTML = html;
  bindFigures();
  if (!editing) {
    if (s.sphere && s.sphere.length) startSphere(document.getElementById('sphere'), s.sphere);
    app.querySelectorAll('.seq').forEach(startSeq);
    if (id === 'studio') bindTailoring();
    if (id === 'halston') bindDrapingRail();
  }
  if (s.theme && s.theme.gradient && !editing) startGradient(s.theme);
  startProgress();
}

function seriesPanel(s, p) {
  const th = s.theme || {};
  const col = (k, label) => `<label>${label}<input type="color" data-theme="${p}.theme.${k}" value="${esc(th[k] || '#000000')}"></label>`;
  return `<section class="blk epanel"><div class="epanel-row">
    <div class="ecol">${eimg(p + '.cover', E('cover'), 'cover')}${eimg(p + '.heroAlt', E('heroAlt'), 'cover')}</div>
    <div class="ecol"><h3>${E('theme')}</h3><div class="ecolors">${col('bg', E('bg'))}${col('fg', E('fg'))}${col('accent', E('accent'))}${col('muted', 'Muted')}${col('panel', 'Panel')}</div>
    <label class="echeck"><input type="checkbox" data-kind="${p}" ${s.kind !== 'collection' ? 'checked' : ''}> ${E('kindExtra')}</label>
    <button type="button" class="ebtn danger" data-a="sdel" data-sp="${p}">${E('delSeries')}</button></div></div></section>`;
}
function addSecBtn(p, j) {
  return `<div class="eaddsec"><button type="button" data-a="secmenu">${E('addSec')}</button>
    <div class="emenu" hidden>${['grid', 'text', 'video', 'wide'].map(k => `<button type="button" data-a="nb" data-type="${k}" data-sp="${p}" data-j="${j}">${E(k)}</button>`).join('')}</div></div>`;
}
function credits(cp) {
  const list = getP(cp) || [];
  if (!editing) return `<dl class="credits rv">${list.map(c => `<div><dt>${esc(t(c[0]))}</dt><dd>${esc(t(c[1]))}</dd></div>`).join('')}</dl>`;
  return `<dl class="credits">${list.map((c, i) => `<div class="erowtxt">${tx(`${cp}.${i}.0`, 'dt', '', 'Role')}${tx(`${cp}.${i}.1`, 'dd', '', 'Name')}${B('rowdel', '✕', `data-lp="${cp}" data-i="${i}"`)}</div>`).join('')}
    <div>${B('rowadd', E('addRow'), `data-lp="${cp}" data-tpl="credit"`)}</div></dl>`;
}

function block(b, s, bp) {
  const wrap = inner => {
    if (!editing) return `<section class="blk">${inner}</section>`;
    const colsCtl = ['grid', 'mood'].includes(b.t) ? `<span class="ecols">${E('cols')} ${B('cols-', '−')}<b>${b.cols || 3}</b>${B('cols+', '+')}</span>` : '';
    return `<section class="blk eblk" data-bp="${bp}"><div class="ebar">${colsCtl}${B('bup', '↑', `aria-label="${E('up')}"`)}${B('bdn', '↓', `aria-label="${E('down')}"`)}${B('bdel', '✕ ' + E('del'))}</div>${inner}</section>`;
  };
  if (editing) {
    switch (b.t) {
      case 'feature': return wrap(`<div class="feature">${eimg(bp + '.img', '')}<div class="note">${tx(bp + '.h', 'h2', '', E('title'))}${tx(bp + '.p', 'p', '', E('body'))}</div></div>`);
      case 'video': return wrap(head(b, bp) + `<div class="evid"><video src="${esc(vsrc(b.src))}" poster="${esc(vposter(b))}" muted playsinline preload="metadata"></video>${B('vrep', '⟳ ' + E('rep'), `data-p="${bp}.src"`)}</div>` + elist(bp + '.side', 'pair', [1]));
      case 'journey': return wrap(head(b, bp) + elist(bp + '.items', 'triple', [1, 2]) + tx(bp + '.turnNote', 'p', 'turnnote', 'Note'));
      case 'sequence': return wrap(head(b, bp) + elist(bp + '.steps', 'triple', [1, 2]));
      case 'strip': case 'drape': return wrap(head(b, bp) + elist(bp + '.items', 'key', []));
      case 'credits-inline': return wrap(credits(bp + '.items'));
      case 'text': return wrap(head(b, bp));
      case 'lace': return wrap(head(b, bp) + elist(bp + '.imgs', 'pair', [1]));
      default: return wrap(head(b, bp) + elist(bp + '.items', 'pair', [1], `c${Math.min(b.cols || 3, 6)}`));
    }
  }
  switch (b.t) {
    case 'text': return wrap(head(b, bp));
    case 'feature': {
      if (!b.img) return wrap(head(b, bp));
      const g = group([[b.img, b.h]]);
      return wrap(`<div class="feature">${fig(b.img, null, g, 0, { big: true })}<div class="note rv"><h2>${hnum(t(b.h))}</h2><p>${esc(t(b.p))}</p></div></div>`);
    }
    case 'grid': case 'mood': {
      const items = (b.items || []).map(i => Array.isArray(i) ? [i[0], i[1] || null] : [i, null]);
      if (!items.length) return b.h || b.p ? wrap(head(b, bp)) : '';
      const g = group(items);
      const cls = b.t === 'mood' ? 'mood' : 'grid';
      return wrap(head(b, bp) + `<div class="${cls} ${b.small ? 'small' : ''}" style="--cols:${b.cols || 3}">${items.map((it, i) => fig(it[0], it[1], g, i, { wide: (b.cols || 3) <= 2 })).join('')}</div>`);
    }
    case 'lace': {
      const items = b.imgs || []; const g = group(items);
      return wrap(head(b, bp) + `<div class="grid" style="--cols:3">${items.map((it, i) => fig(it[0], it[1], g, i)).join('')}</div>`);
    }
    case 'video': {
      const side = b.side || []; const g = group(side);
      const audio = !!b.audio || b.src === 'nm-film';
      const auto = !audio || b.autoplay;
      const v = `<video class="rv" src="${esc(vsrc(b.src))}" ${vposter(b) ? `poster="${esc(vposter(b))}"` : ''} playsinline preload="metadata" muted ${audio ? 'controls' : 'loop'} ${auto ? 'data-auto' : ''}></video>${audio && auto ? `<button type="button" class="snd" aria-pressed="false"><span class="ic"></span><span class="lb">${esc(ui('soundOn') || 'Sound on')}</span></button>` : ''}`;
      const wide = b.wide || !side.length;
      return wrap(head(b, bp) + `<div class="vid ${wide && !b.portrait ? 'wide' : ''} ${b.portrait ? 'portrait' : ''} ${!side.length ? 'solo' : ''}"><div class="main">${v}</div>${side.length ? `<div class="side">${side.map((it, i) => fig(it[0], it[1], g, i)).join('')}</div>` : ''}</div>`);
    }
    case 'strip': {
      const items = b.items.map(k => [k, null]); const g = group(items);
      return wrap(head(b, bp) + `<div class="strip">${items.map((it, i) => fig(it[0], null, g, i, { big: true })).join('')}</div>`);
    }
    case 'drape': {
      const items = b.items.map(k => [k, null]); const g = group(items);
      if (s.id === 'halston') {
        const cards = items.map((it,i) => fig(it[0],null,g,i,{big:true})).join('');
        return wrap(head(b,bp) + `<div class="drape-rail" tabindex="0" role="region" aria-label="${esc(t(b.h))}">${cards}</div>
          <div class="rail-controls"><button type="button" aria-label="${esc(t(viewText.previous))}">‹</button><output>1 / ${items.length}</output><button type="button" aria-label="${esc(t(viewText.next))}">›</button></div>`);
      }
      return wrap(head(b, bp) + `<div class="drape">${items.map((it, i) => fig(it[0], null, g, i)).join('')}</div>`);
    }
    case 'journey': {
      const items = b.items.map(i => [i[0], i[1]]); const g = group(items);
      return wrap(head(b, bp) + `<div class="journey">${b.items.map((it, i) => `
          <figure class="fig rv ${i === b.turn ? 'turnpt' : ''}" data-g="${g}" data-i="${i}">
            ${i === b.turn ? `<span class="turnlabel">${esc(t(b.turnLabel))}</span>` : ''}
            <div class="ph"><img src="${esc(big(it[0]))}" alt="${esc(t(it[1]))}" loading="lazy"></div>
            <div class="stage">${esc(t(it[1]))}</div><figcaption>${esc(t(it[2]))}</figcaption>
          </figure>`).join('')}</div>${t(b.turnNote) ? `<p class="turnnote rv">${esc(t(b.turnNote))}</p>` : ''}`);
    }
    case 'compare': case 'award': {
      const items = b.items; const g = group(items);
      return wrap(head(b, bp) + `<div class="${b.t}">${items.map((it, i) => fig(it[0], it[1], g, i, { big: true })).join('')}</div>`);
    }
    case 'sequence': {
      const g = group(b.steps.map(st => [st[0], st[1]]));
      return wrap(head(b, bp) + `<div class="seq rv" data-g="${g}">
        <div class="view">${b.steps.map((st, i) => `<img src="${esc(big(st[0]))}" alt="${esc(t(st[1]))}" class="${i ? '' : 'on'}" loading="lazy">`).join('')}</div>
        <div><ol>${b.steps.map((st, i) => `<li class="${i ? '' : 'on'}" data-i="${i}"><b>${esc(t(st[1]))}</b><span>${esc(t(st[2]))}</span></li>`).join('')}</ol>
        <div class="ctrl"><button class="btn" data-d="-1" aria-label="${esc(ui('prev'))}">←</button><button class="btn" data-d="1" aria-label="${esc(ui('next'))}">→</button></div></div></div>`);
    }
    case 'credits-inline': return wrap(credits(bp + '.items'));
  }
  return '';
}

function bindFigures() {
  app.querySelectorAll('.fig[data-g], .hero-alt[data-g]').forEach(f => f.addEventListener('click', () => openLB(groups[+f.dataset.g], +f.dataset.i)));
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
  app.querySelectorAll('.rv').forEach(el => io.observe(el));
  app.querySelectorAll('.fig img').forEach(im => { if (im.complete) im.classList.add('ld'); else im.addEventListener('load', () => im.classList.add('ld'), { once: true }); });
  const vio = new IntersectionObserver(es => es.forEach(e => { const v = e.target; if (e.isIntersecting && e.intersectionRatio >= 0.35) { v.play().catch(() => { v.muted = true; v.play().catch(() => {}); }); } else v.pause(); }), { threshold: [0, 0.35, 0.6] });
  app.querySelectorAll('video[data-auto]').forEach(v => vio.observe(v));
  app.querySelectorAll('.snd').forEach(btn => {
    const v = btn.parentElement.querySelector('video');
    const sync = () => { btn.setAttribute('aria-pressed', String(!v.muted)); btn.classList.toggle('on', !v.muted); btn.querySelector('.lb').textContent = v.muted ? (ui('soundOn') || 'Sound on') : (ui('soundOff') || 'Sound off'); };
    btn.addEventListener('click', e => { e.stopPropagation(); v.muted = !v.muted; if (!v.muted) v.play().catch(() => {}); sync(); });
    v.addEventListener('volumechange', sync);
  });
  cleanup.push(() => { io.disconnect(); vio.disconnect(); });
}
function startProgress() {
  const bar = document.getElementById('progress'); if (!bar) return;
  const on = () => { const m = document.documentElement.scrollHeight - innerHeight; bar.style.transform = `scaleX(${m > 0 ? Math.min(1, scrollY / m) : 0})`; };
  addEventListener('scroll', on, { passive: true }); on();
  cleanup.push(() => removeEventListener('scroll', on));
}
function startSeq(el) {
  const imgs = el.querySelectorAll('.view img'), lis = el.querySelectorAll('li'); let i = 0;
  const go = n => { i = (n + imgs.length) % imgs.length; imgs.forEach((m, j) => m.classList.toggle('on', j === i)); lis.forEach((m, j) => m.classList.toggle('on', j === i)); };
  lis.forEach(li => li.onclick = () => go(+li.dataset.i));
  el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => go(i + (+b.dataset.d)));
  el.querySelector('.view').onclick = () => openLB(groups[+el.dataset.g], i);
}

function startSphere(el, keys) {
  const n = keys.length, items = [];
  const list = keys.map(k => [k, null]); const g = group(list);
  const scale = Math.max(0.55, Math.min(1, Math.sqrt(36 / n)));
  keys.forEach((k, i) => {
    const d = document.createElement('div'); d.className = 'it';
    d.innerHTML = sprite(k);
    el.appendChild(d);
    const y = 1 - (i + 0.5) / n * 2, rad = Math.sqrt(1 - y * y), th = i * 2.399963;
    items.push({ d, x: Math.cos(th) * rad, y, z: Math.sin(th) * rad, r: ratio(k) });
    d.addEventListener('click', () => { if (moved < 6) openLB(list, i); });
  });
  let ry = 0, rx = -0.25, vy = 0.004, vx = 0, drag = null, moved = 0, raf, visible = true;
  const vis = new IntersectionObserver(es => { visible = es[0].isIntersecting; }); vis.observe(el);
  function frame() {
    if (visible) {
      if (!drag) { ry += vy; rx += vx; vy += (0.0028 - vy) * 0.02; vx *= 0.92; }
      rx = Math.max(-1.1, Math.min(1.1, rx));
      const w = el.clientWidth, h = el.clientHeight, R = Math.min(w, h) * 0.38, Dd = 2.6;
      const cY = Math.cos(ry), sY = Math.sin(ry), cX = Math.cos(rx), sX = Math.sin(rx);
      for (const it of items) {
        const x1 = it.x * cY + it.z * sY, z1 = -it.x * sY + it.z * cY;
        const y2 = it.y * cX - z1 * sX, z2 = it.y * sX + z1 * cX;
        const p = Dd / (Dd - z2);
        const bw = Math.min(w, h) * (it.r > 1 ? 0.17 : 0.12) * scale;
        const sx = w / 2 + x1 * R * p - bw / 2, sy = h / 2 - y2 * R * p - bw / it.r / 2;
        it.d.style.width = bw + 'px';
        it.d.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) scale(${(p * 0.8).toFixed(3)})`;
        it.d.style.opacity = (0.14 + 0.86 * (z2 + 1) / 2).toFixed(3);
        it.d.style.zIndex = Math.round((z2 + 1) * 100);
        it.d.classList.toggle('back', z2 < -0.2);
      }
    }
    raf = requestAnimationFrame(frame);
  }
  el.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; moved = 0; el.classList.add('drag'); });
  const mv = e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; moved += Math.abs(dx) + Math.abs(dy); drag = { x: e.clientX, y: e.clientY }; vy = dx * 0.006; vx = dy * 0.004; ry += vy; rx += vx; };
  const up = () => { drag = null; el.classList.remove('drag'); };
  window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  raf = requestAnimationFrame(frame);
  cleanup.push(() => { cancelAnimationFrame(raf); vis.disconnect(); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); });
}

function startGradient(th) {
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const cs = th.gradient.map(hex);
  const mix = (a, b, f) => a.map((v, i) => Math.round(v + (b[i] - v) * f));
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    const seg = p < 0.5 ? [cs[0], cs[1], p / 0.5] : [cs[1], cs[2], (p - 0.5) / 0.5];
    const c = mix(seg[0], seg[1], seg[2]);
    const col = `rgb(${c.join(',')})`;
    const lum = (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
    const r = document.documentElement.style;
    r.setProperty('--bg', col); document.body.style.background = col;
    const fg = lum > 0.55 ? (th.fgLight || '#222') : th.fg;
    r.setProperty('--fg', fg); document.body.style.color = fg;
    r.setProperty('--muted', lum > 0.55 ? '#5d5566' : th.muted);
    r.setProperty('--panel', lum > 0.55 ? '#ddd6e0' : th.panel);
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  cleanup.push(() => removeEventListener('scroll', onScroll));
}

function notesBlock(s, p) {
  if (s.kind !== 'collection') return '';
  const n = s.notes || {};
  const has = ['q1', 'q2', 'q3'].some(q => t(n[q]));
  if (!editing && !has) return '';
  if (editing) return `<section class="blk"><div class="blk-head"><h2>${esc(ui('designNotes'))}</h2><p></p></div>
    <div class="notes">${['q1', 'q2', 'q3'].map(q => `<div><h3>${esc(ui(q))}</h3>${tx(`${p}.notes.${q}`, 'p', '', '…')}</div>`).join('')}</div></section>`;
  return `<section class="blk"><div class="blk-head rv"><h2>${esc(ui('designNotes'))}</h2><p></p></div>
    <div class="notes">${['q1', 'q2', 'q3'].filter(q => t(n[q])).map(q => `<div class="rv"><h3>${esc(ui(q))}</h3><p>${esc(t(n[q]))}</p></div>`).join('')}</div></section>`;
}

/* ---------- ABOUT ---------- */
function renderAbout() {
  setTheme({ bg: '#f4ece8', fg: '#221a1c', muted: '#7a6a6d', accent: '#783f4d', panel: '#ebe1dd' });
  nav.style.removeProperty('--navfg');
  const A = C.about; groups = [];
  const rows = (lp, tpl, fields, cls) => {
    const list = getP(lp) || [];
    return list.map((e, i) => `<div class="item ${cls || ''}">${fields.map(f => tx(`${lp}.${i}${f.k === '' ? '' : '.' + f.k}`, f.tag, f.cls || '', f.ph)).join('')}${editing ? B('rowdel', '✕', `data-lp="${lp}" data-i="${i}"`) : ''}</div>`).join('')
      + (editing ? B('rowadd', E('addRow'), `data-lp="${lp}" data-tpl="${tpl}"`) : '');
  };
  app.innerHTML = `<article class="page">
    <section class="about-top ${!A.image && !editing ? 'nopic' : ''}">
      <div class="txt">
        <div class="role">${esc(ui('role'))} · ${esc(ui('based'))}</div>
        <h1>${esc(C.name.split(' ')[0])}<br>${esc(C.name.split(' ').slice(1).join(' '))}</h1>
        ${tx('about.intro', 'p', 'bio', E('body'))}
        <div class="acts">
          <a class="btn fill" href="${esc(resumeHref())}" data-cv target="_blank" rel="noopener">${esc(ui('resume'))} ↓</a>
          ${editing ? `${B('cv', E('cv'))}${tx('email', 'span', 'btn', E('email'))}` : `<a class="btn" href="mailto:${esc(C.email)}">${esc(C.email)}</a>`}
        </div>
        ${tx('ui.lookingFor', 'p', 'mat look')}
      </div>
      ${editing || A.image ? `<div class="pic">${editing ? eimg('about.image', '') : `<img src="${esc(big(A.image))}" alt="${esc(C.name)}">`}</div>` : ''}
    </section>
    <section class="blk"><div class="cv-grid">
      <div class="rv"><h2>${esc(ui('education'))}</h2>${rows('about.education', 'edu', [{ k: 0, tag: 'b' }, { k: 1, tag: 'i' }])}
        <h2 style="margin-top:5vh">${esc(ui('recognition'))}</h2>${rows('about.recognition', 'rec', [{ k: '', tag: 'p' }])}</div>
      <div class="rv"><h2>${esc(ui('experience'))}</h2>${rows('about.experience', 'exp', [{ k: 0, tag: 'b' }, { k: 1, tag: 'i' }, { k: 2, tag: 'p' }])}</div>
      <div class="rv"><h2>${esc(ui('skills'))}</h2>${tx('about.skills', 'p')}</div>
      <div class="rv"><h2>${esc(ui('software'))}</h2>${tx('about.software', 'p')}<h2 style="margin-top:4vh">${esc(ui('languages'))}</h2>${tx('about.langs', 'p')}</div>
    </div></section>
    <section class="end"><div><span class="kick" style="color:var(--muted)">${esc(ui('contact'))}</span><a class="nextlink" href="mailto:${esc(C.email)}"><b style="font-size:clamp(26px,3.4vw,52px)">${esc(C.email)}</b></a></div>
      <div class="cta"><a class="btn fill" href="${esc(resumeHref())}" data-cv target="_blank" rel="noopener">${esc(ui('resume'))} ↓</a><a class="btn" href="${link('collections')}">${esc(ui('viewAll'))} →</a></div></section>
    ${foot()}</article>`;
  bindFigures();
}

/* ---------- router ---------- */
let routeInit = false;
function route() {
  cleanup.forEach(f => f()); cleanup = [];
  const r = parse();
  let stored = null; try { stored = localStorage.getItem('zj-lang'); } catch (e) {}
  if (LANGS.includes(r.lang)) { lang = r.lang; try { localStorage.setItem('zj-lang', lang); } catch (e) {} }
  else if (!routeInit && stored && stored !== 'en' && LANGS.includes(stored)) { routeInit = true; location.replace('#' + r.name + '-' + stored); return; }
  else { lang = 'en'; try { localStorage.setItem('zj-lang', 'en'); } catch (e) {} }
  routeInit = true;
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
  renderNav(r); lbLabels();
  const [p0, p1] = r.parts;
  app.classList.remove('enter'); void app.offsetWidth; app.classList.add('enter');
  if (!p0) renderHome();
  else if (p0 === 'collections') renderIndex();
  else if (p0 === 'c') renderSeries(p1);
  else if (p0 === 'about') renderAbout();
  else renderHome();
  document.title = `${C.name} — ${p0 === 'c' && byId(p1) ? t(byId(p1).title) : (p0 === 'collections' ? ui('collections') : p0 === 'about' ? ui('about') : ui('role'))}`;
  if (editing) bindEditor();
  renderBar();
  if (keepScroll != null) { const k = keepScroll; keepScroll = null; requestAnimationFrame(() => requestAnimationFrame(() => scrollTo(0, k > 1 ? k : k * document.documentElement.scrollHeight))); }
  else scrollTo(0, 0);
  onScrollNav();
}
function onScrollNav() { const home = !parse().parts[0]; nav.classList.toggle('solid', !home && scrollY > 30); }
addEventListener('scroll', onScrollNav, { passive: true });
addEventListener('hashchange', route);

/* =====================================================================
   EDITOR — visible only to people who can edit this artifact (the owner),
   or locally with ?edit in the address.
   ===================================================================== */
const hist = [];
let pendingSnap = null;
const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return String(h); };
const BASE = hash(ORIG);
function snapshot() { hist.push(JSON.stringify(C)); if (hist.length > 60) hist.shift(); }
let saveT = 0;
function dirty() {
  dirtyFlag = true;
  clearTimeout(saveT);
  saveT = setTimeout(() => { try { localStorage.setItem(DKEY, JSON.stringify({ base: BASE, data: JSON.stringify(C) })); } catch (e) {} }, 400);
  renderBar(true);
}
function rerender() { keepScroll = Math.max(scrollY, 1.0001); route(); }
function mutate(fn) { snapshot(); fn(); dirty(); rerender(); }

let toastT = 0;
function toast(msg, ms = 4200) {
  let el = document.getElementById('toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = msg; el.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), ms);
}

function renderBar(onlyStatus) {
  let bar = document.getElementById('ebar');
  if (!canEdit) { if (bar) bar.remove(); return; }
  if (!bar) { bar = document.createElement('div'); bar.id = 'ebar'; document.body.appendChild(bar); }
  const status = dirtyFlag ? E('unsaved') : E('saved');
  if (onlyStatus && bar.querySelector('.st')) { bar.querySelector('.st').textContent = status; bar.classList.toggle('dirty', dirtyFlag); return; }
  bar.classList.toggle('dirty', dirtyFlag);
  bar.classList.toggle('open', editing);
  if (!editing) { bar.innerHTML = `<button type="button" class="ebtn main" data-e="on">✎ ${E('edit')}</button>${dirtyFlag ? `<span class="st">${E('unsaved')}</span>` : ''}`; }
  else {
    const ln = (C.langs.find(l => l[0] === lang) || ['', lang])[1];
    bar.innerHTML = `<span class="who">✎ ${E('editing')} · ${E('typing')} <b>${esc(ln)}</b></span><span class="st">${status}</span>
      <span class="sp"></span>
      <button type="button" class="ebtn" data-e="undo" ${hist.length ? '' : 'disabled'}>${E('undo')}</button>
      <button type="button" class="ebtn" data-e="discard" ${dirtyFlag ? '' : 'disabled'}>${E('discard')}</button>
      <button type="button" class="ebtn" data-e="preview">${E('preview')}</button>
      <button type="button" class="ebtn main" data-e="publish">${E('publish')}</button>
      <button type="button" class="ebtn" data-e="off">${E('exit')}</button>`;
  }
  bar.onclick = onBar;
}
let confirmT = null;
function twice(btn, fn) {
  if (btn.dataset.armed) { delete btn.dataset.armed; fn(); return; }
  btn.dataset.armed = '1'; const old = btn.textContent; btn.textContent = E('sure');
  clearTimeout(confirmT); confirmT = setTimeout(() => { delete btn.dataset.armed; btn.textContent = old; }, 3200);
}
async function onBar(e) {
  const b = e.target.closest('[data-e]'); if (!b) return;
  const a = b.dataset.e;
  if (a === 'on') { startEditing(); }
  else if (a === 'off') { try { sessionStorage.removeItem('zj-editing'); } catch (x) {} editing = false; document.body.classList.remove('editing'); rerender(); }
  else if (a === 'preview') { editing = false; document.body.classList.remove('editing'); previewMode = true; rerender(); }
  else if (a === 'undo') { if (!hist.length) return; C = JSON.parse(hist.pop()); dirty(); rerender(); }
  else if (a === 'discard') { twice(b, () => { C = JSON.parse(ORIG); hist.length = 0; dirtyFlag = false; try { localStorage.removeItem(DKEY); } catch (x) {} rerender(); }); }
  else if (a === 'publish') publish(b);
}
let previewMode = false;
function startEditing() {
  try { sessionStorage.setItem('zj-editing', '1'); } catch (x) {}
  editing = true; previewMode = false; document.body.classList.add('editing');
  if (!dirtyFlag) {
    try {
      const d = JSON.parse(localStorage.getItem(DKEY) || 'null');
      if (d && d.base === BASE && d.data !== JSON.stringify(C)) { C = JSON.parse(d.data); dirtyFlag = true; }
      else if (d && d.base !== BASE) localStorage.removeItem(DKEY);
    } catch (x) {}
  }
  if (LOCAL_EDIT && !caps.artifact) toast(E('local'), 7000);
  rerender();
}

function buildHtml() {
  const json = JSON.stringify(C).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(C.name)} — Fashion Designer</title>
<meta name="description" content="${esc(C.name)} — fashion designer. Womenswear, menswear, pattern making, illustration and draping.">
<meta name="theme-color" content="#2b1219">
<link rel="stylesheet" href="css/site.css">
</head>
<body>
<nav class="nav" id="nav" aria-label="Main"></nav>
<main id="app"></main>
<div class="lb" id="lb" role="dialog" aria-modal="true" aria-label="Image viewer">
  <div class="stagebox"><img alt=""></div>
  <div class="cap"></div><div class="count"></div>
  <button class="x" type="button">Close</button>
  <button class="p" type="button" aria-label="Previous">←</button>
  <button class="n" type="button" aria-label="Next">→</button>
</div>
<script id="content" type="application/json">${json}</script>
<script src="js/app.js"></script>
</body>
</html>
`;
}
async function publish(btn) {
  const html = buildHtml();
  if (!caps.artifact) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' })); a.download = 'index.html'; document.body.appendChild(a); a.click(); a.remove();
    return;
  }
  btn.disabled = true; btn.textContent = E('publishing');
  try {
    try { localStorage.removeItem(DKEY); } catch (x) {}
    await caps.artifact.publish(html);
    dirtyFlag = false; renderBar();
  } catch (err) {
    try { localStorage.setItem(DKEY, JSON.stringify({ base: BASE, data: JSON.stringify(C) })); } catch (x) {}
    if (err && err.code === 'conflict') toast(E('conflict'));
    else toast(E('failed') + ((err && (err.code || err.message)) || ''));
    btn.disabled = false; btn.textContent = E('publish');
  }
}

/* uploads */
function pick(accept, multiple) {
  return new Promise(res => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.multiple = !!multiple;
    i.style.display = 'none'; document.body.appendChild(i);
    i.onchange = () => { res([...i.files]); i.remove(); };
    i.click();
  });
}
async function prepImage(file) {
  if (/svg|gif/.test(file.type)) return { blob: file };
  let bmp;
  try { bmp = await createImageBitmap(file); } catch (e) { throw new Error('heic'); }
  const max = 2200, s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * s), h = Math.round(bmp.height * s);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  cv.getContext('2d').drawImage(bmp, 0, 0, w, h);
  const blob = await new Promise(r => cv.toBlob(r, 'image/webp', 0.88));
  return { blob: blob || file, w, h };
}
async function upload(file) {
  if (!caps.assets) { toast(E('noUpload')); throw new Error('noassets'); }
  let blob = file, w = 0, h = 0;
  if (file.type.startsWith('image/')) { try { ({ blob, w, h } = await prepImage(file)); } catch (e) { toast(E('heic')); throw e; } }
  if (blob.size > 20 * 1024 * 1024) { toast(E('tooBig')); throw new Error('big'); }
  const r = await caps.assets.upload(blob);
  if (w) dims()[r.url] = [w, h];
  return r.url;
}
async function uploadMany(files) {
  const out = [];
  for (const f of files) { toast(`${E('uploading')} ${out.length + 1}/${files.length}`, 60000); try { out.push(await upload(f)); } catch (e) { if (e.message === 'noassets') break; } }
  document.getElementById('toast') && document.getElementById('toast').classList.remove('on');
  return out;
}

const TPL = {
  credit: () => [{ en: 'Role' }, 'Name'],
  edu: () => [{ en: 'School' }, { en: 'Programme · dates' }],
  rec: () => ({ en: 'New recognition' }),
  exp: () => [{ en: 'Role' }, { en: 'Where · when' }, { en: 'What you did' }]
};
const NEWBLK = {
  grid: () => ({ t: 'grid', cols: 3, h: { en: 'New section' }, p: { en: '' }, items: [] }),
  text: () => ({ t: 'text', h: { en: 'New section' }, p: { en: '' } }),
  wide: () => ({ t: 'grid', cols: 1, wide: true, h: { en: '' }, items: [] })
};

function bindEditor() {
  app.querySelectorAll('[contenteditable]').forEach(el => {
    if (el.contentEditable !== 'plaintext-only') el.setAttribute('contenteditable', 'true');
    el.addEventListener('focus', () => { pendingSnap = JSON.stringify(C); });
    el.addEventListener('input', () => { if (pendingSnap) { hist.push(pendingSnap); pendingSnap = null; } commitText(el); });
    el.addEventListener('keydown', e => { if (e.key === 'Enter' && /^(H1|H2|H3|B|I|DT|DD|DIV|SPAN)$/.test(el.tagName) && !el.classList.contains('bio')) { e.preventDefault(); el.blur(); } });
    el.addEventListener('paste', e => { e.preventDefault(); const txt = (e.clipboardData || window.clipboardData).getData('text'); document.execCommand('insertText', false, txt); });
    el.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); }, true);
  });
  app.querySelectorAll('[data-theme]').forEach(inp => inp.addEventListener('change', () => { snapshot(); setP(inp.dataset.theme, inp.value); const s = getP(inp.dataset.theme.split('.').slice(0, 2).join('.')); if (s.theme.gradient) delete s.theme.gradient; dirty(); setTheme(s.theme); }));
  app.querySelectorAll('[data-kind]').forEach(cb => { if (cb.type === 'checkbox') cb.addEventListener('change', () => mutate(() => { getP(cb.dataset.kind).kind = cb.checked ? 'extra' : 'collection'; })); });
  app.onclick = onEditClick;
}
function commitText(el) {
  const p = el.dataset.p;
  const txt = el.innerText.replace(/\n+$/, '');
  const cur = getP(p);
  if (typeof cur === 'string' || p === 'email' || p === 'about.software') setP(p, txt);
  else {
    const o = cur && typeof cur === 'object' && !Array.isArray(cur) ? Object.assign({}, cur) : {};
    if (txt) o[lang] = txt; else delete o[lang];
    if (!o.en && txt) o.en = txt;
    setP(p, o);
  }
  dirty();
}
/* drag to reorder: any editor image can be dragged within its list or into another image list */
let dragSrc = null;
function clearDrop() { document.querySelectorAll('.drop-before,.drop-after,.drop-into').forEach(x => x.classList.remove('drop-before', 'drop-after', 'drop-into')); }
function dropTarget(e) {
  const f = e.target.closest && e.target.closest('.efig'), grid = e.target.closest && e.target.closest('.egrid');
  if (!dragSrc) return null;
  if (dragSrc.fp) return f && f.dataset.fp && f.dataset.fp !== dragSrc.fp ? { fp: f.dataset.fp, el: f } : null;
  if (f && f.dataset.lp) { const r = f.getBoundingClientRect(), after = (e.clientX - r.left) > r.width / 2; return { lp: f.dataset.lp, i: +f.dataset.i + (after ? 1 : 0), el: f, cls: after ? 'drop-after' : 'drop-before' }; }
  const add = grid && grid.querySelector(':scope > .eadd');
  if (add) return { lp: add.dataset.lp, i: (getP(add.dataset.lp) || []).length, el: add, cls: 'drop-before' };
  return null;
}
document.addEventListener('dragstart', e => {
  if (!editing) return;
  const ph = e.target.closest && e.target.closest('.efig .ph'); if (!ph) return;
  const f = ph.closest('.efig');
  dragSrc = f.dataset.fp ? { fp: f.dataset.fp } : { lp: f.dataset.lp, i: +f.dataset.i };
  f.classList.add('dragging'); document.body.classList.add('dnd');
  e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'zj-image');
  const im = ph.querySelector('img'); if (im) try { e.dataTransfer.setDragImage(im, im.width / 2, im.height / 2); } catch (x) {}
});
document.addEventListener('dragover', e => {
  if (!dragSrc) return; const tg = dropTarget(e); clearDrop(); if (!tg) return;
  e.preventDefault(); e.dataTransfer.dropEffect = 'move';
  tg.el.classList.add(tg.fp ? 'drop-into' : tg.cls);
  const m = 90; if (e.clientY < m) scrollBy(0, -14); else if (e.clientY > innerHeight - m) scrollBy(0, 14);
});
document.addEventListener('drop', e => {
  if (!dragSrc) return; const tg = dropTarget(e), src = dragSrc; dragSrc = null; clearDrop(); if (!tg) return; e.preventDefault();
  if (src.fp) { mutate(() => { const a = getP(src.fp), b = getP(tg.fp); setP(src.fp, b); setP(tg.fp, a); }); return; }
  if (tg.lp === src.lp && (tg.i === src.i || tg.i === src.i + 1)) return;
  mutate(() => {
    const S = getP(src.lp); if (!getP(tg.lp)) setP(tg.lp, []); const T = getP(tg.lp);
    const [it] = S.splice(src.i, 1); let ti = tg.i, x = it;
    if (tg.lp === src.lp) { if (ti > src.i) ti--; }
    else {
      const kind = (document.querySelector(`.eadd[data-lp="${CSS.escape(tg.lp)}"]`) || {}).dataset?.kind, k = ik(it);
      const cap = Array.isArray(it) && it[1] && typeof it[1] === 'object' ? it[1] : null;
      x = kind === 'key' ? k : kind === 'gal' ? [k, parse().parts[1] || ''] : cap ? [k, cap] : [k];
    }
    T.splice(Math.max(0, Math.min(ti, T.length)), 0, x);
  });
});
document.addEventListener('dragend', () => { dragSrc = null; clearDrop(); document.body.classList.remove('dnd'); document.querySelectorAll('.efig.dragging').forEach(x => x.classList.remove('dragging')); });

async function onEditClick(e) {
  if (!editing) return;
  const btn = e.target.closest('[data-a]');
  const inLink = e.target.closest('a');
  if (!btn) { if (inLink && e.target.closest('.erow,.efig')) e.preventDefault(); return; }
  e.preventDefault(); e.stopPropagation();
  const a = btn.dataset.a;
  const fg = btn.closest('.efig');
  const lp = btn.dataset.lp || (fg && fg.dataset.lp);
  const i = +(btn.dataset.i != null ? btn.dataset.i : fg && fg.dataset.i);
  const blkEl = btn.closest('[data-bp]'), bp = blkEl && blkEl.dataset.bp;
  const move = (arr, from, to) => { if (to < 0 || to >= arr.length) return; const [x] = arr.splice(from, 1); arr.splice(to, 0, x); };
  switch (a) {
    case 'l': case 'r': mutate(() => move(getP(lp), i, i + (a === 'l' ? -1 : 1))); break;
    case 'del': mutate(() => getP(lp).splice(i, 1)); break;
    case 'rep': {
      const [f] = await pick('image/*'); if (!f) return;
      let url; try { url = await upload(f); } catch (x) { return; }
      document.getElementById('toast') && document.getElementById('toast').classList.remove('on');
      if (fg && fg.dataset.fp) mutate(() => setP(fg.dataset.fp, url));
      else mutate(() => { const L = getP(lp); L[i] = Array.isArray(L[i]) ? [url, ...L[i].slice(1)] : url; });
      break;
    }
    case 'add': {
      const files = await pick('image/*', true); if (!files.length) return;
      const urls = await uploadMany(files); if (!urls.length) return;
      const kind = btn.dataset.kind;
      mutate(() => {
        if (!getP(lp)) setP(lp, []);
        const L = getP(lp);
        const cur = parse();
        for (const u of urls) L.push(kind === 'key' ? u : kind === 'gal' ? [u, cur.parts[1] || ''] : [u]);
      });
      break;
    }
    case 'vrep': {
      const [f] = await pick('video/mp4,video/webm,video/quicktime'); if (!f) return;
      if (f.size > 20 * 1024 * 1024) { toast(E('tooBig')); return; }
      toast(E('uploading'), 60000);
      let url; try { url = await upload(f); } catch (x) { return; }
      mutate(() => { setP(btn.dataset.p, url); const b = getP(btn.dataset.p.replace(/\.src$/, '')); delete b.poster; });
      toast('✓', 800);
      break;
    }
    case 'bup': case 'bdn': { const ks = P(bp), j = +ks.pop(); mutate(() => move(getP(ks.join('.')), j, j + (a === 'bup' ? -1 : 1))); break; }
    case 'bdel': twice(btn, () => { const ks = P(bp), j = +ks.pop(); mutate(() => getP(ks.join('.')).splice(j, 1)); }); break;
    case 'cols+': case 'cols-': mutate(() => { const b = getP(bp); b.cols = Math.max(1, Math.min(6, (b.cols || 3) + (a === 'cols+' ? 1 : -1))); }); break;
    case 'secmenu': { const m = btn.nextElementSibling; m.hidden = !m.hidden; break; }
    case 'nb': {
      const type = btn.dataset.type, list = getP(btn.dataset.sp + '.blocks'), j = +btn.dataset.j;
      if (type === 'video') {
        const [f] = await pick('video/mp4,video/webm,video/quicktime'); if (!f) return;
        if (f.size > 20 * 1024 * 1024) { toast(E('tooBig')); return; }
        toast(E('uploading'), 60000);
        let url; try { url = await upload(f); } catch (x) { return; }
        toast('✓', 800);
        mutate(() => list.splice(j, 0, { t: 'video', src: url, h: { en: 'New video' }, p: { en: '' }, side: [] }));
      } else mutate(() => list.splice(j, 0, NEWBLK[type]()));
      break;
    }
    case 'rowadd': mutate(() => { if (!getP(lp)) setP(lp, []); getP(lp).push(TPL[btn.dataset.tpl]()); }); break;
    case 'rowdel': mutate(() => getP(lp).splice(i, 1)); break;
    case 'sup': case 'sdn': {
      const s = getP(btn.closest('[data-sp]').dataset.sp), list = collections(), k = list.indexOf(s), o = list[k + (a === 'sup' ? -1 : 1)];
      if (!o) return; mutate(() => { const x = s.sort; s.sort = o.sort; o.sort = x; if (s.sort === o.sort) s.sort += a === 'sup' ? 1 : -1; });
      break;
    }
    case 'sdel': twice(btn, () => { const s = getP(btn.dataset.sp); snapshot(); C.series.splice(C.series.indexOf(s), 1); C.gallery = (C.gallery || []).filter(g => g[1] !== s.id); dirty(); location.hash = link('collections'); }); break;
    case 'snew': {
      const kind = btn.dataset.kind;
      const name = await ask(E('name'));
      if (!name) return;
      let id = name.toLowerCase().normalize('NFKD').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '') || 'collection';
      if (/-(en|zh|es|fr|it)$/.test(id) || ['home', 'collections', 'about'].includes(id)) id += '-x';
      while (byId(id)) id += '-2';
      const sorts = C.series.map(s => s.sort || 0);
      snapshot();
      C.series.push({ id, kind, sort: Math.max(0, ...sorts) + 1, title: { en: name, [lang]: name }, season: { en: '' }, theme: { bg: '#f4ece8', fg: '#221a1c', muted: '#7a6a6d', accent: '#783f4d', panel: '#ebe1dd' }, cover: '', hero: '', intro: { en: '' }, materials: { en: '' }, blocks: [NEWBLK.grid()], sphere: [], credits: [] });
      dirty(); location.hash = link('c/' + id);
      break;
    }
    case 'cv': {
      const [f] = await pick('application/pdf'); if (!f) return;
      toast(E('uploading'), 60000);
      let url; try { url = await upload(f); } catch (x) { return; }
      toast('✓', 800);
      mutate(() => { C.resume = { en: url }; });
      break;
    }
  }
}
function ask(label) {
  return new Promise(res => {
    const d = document.createElement('div'); d.className = 'eask';
    d.innerHTML = `<form><label>${esc(label)}<input required maxlength="80"></label><div><button type="button" class="ebtn">${E('cancel')}</button><button class="ebtn main">${E('ok')}</button></div></form>`;
    document.body.appendChild(d);
    const inp = d.querySelector('input'); inp.focus();
    d.querySelector('button[type=button]').onclick = () => { d.remove(); res(''); };
    d.querySelector('form').onsubmit = ev => { ev.preventDefault(); const v = inp.value.trim(); d.remove(); res(v); };
  });
}

/* ---------- start ---------- */
if (LOCAL_EDIT) canEdit = true;
route();
(async () => {
  for (let k = 0; k < 50 && !(window.claude && window.claude.use); k++) await new Promise(r => setTimeout(r, 100));
  if (!window.claude || !window.claude.use) return;
  try {
    const [user, dl] = await Promise.all([window.claude.use('user'), window.claude.use('downloads')]);
    caps.downloads = dl;
    const ok = user ? !!(await user.canEdit()) : false;
    if (ok) {
      const [art, as] = await Promise.all([window.claude.use('artifact'), window.claude.use('assets')]);
      caps.artifact = art; caps.assets = as;
      canEdit = !!art;
      try { const d = JSON.parse(localStorage.getItem(DKEY) || 'null'); if (d && d.base === BASE && d.data !== ORIG) dirtyFlag = true; } catch (x) {}
      renderBar();
      let again = false; try { again = sessionStorage.getItem('zj-editing') === '1'; } catch (x) {}
      if (again && canEdit) startEditing();
    }
  } catch (e) { /* read-only view */ }
})();
})();
