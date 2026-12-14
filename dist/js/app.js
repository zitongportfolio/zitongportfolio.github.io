/* Zitong Jiang — portfolio.
   All content lives in the JSON block <script id="content"> inside index.html.
   The owner can switch on "Edit site" to change text, images, videos, sections and collections,
   then "Publish" writes a new index.html (every earlier version stays in the artifact's history). */
(() => {
'use strict';
const SRC = document.getElementById('content');
let ORIG = SRC.textContent;
let C = JSON.parse(ORIG);
const Q = new URLSearchParams(location.search);
const LOCAL_EDIT = false; // static export: editing happens on the Claude version
const app = document.getElementById('app');
const nav = document.getElementById('nav');
const LANGS = C.langs.map(l => l[0]);
const DKEY = 'zj-draft-v2';
let lang = 'en', cleanup = [], editing = false, canEdit = LOCAL_EDIT, dirtyFlag = false;
const caps = { artifact: null, assets: null, downloads: null, github: null };
const blobUrls = {}; // files uploaded in this visit, shown from memory until the site republishes

/* ---------- helpers ---------- */
const t = v => v == null ? '' : (typeof v === 'string' ? v : (v[lang] || v.en || ''));
const ui = k => t(C.ui[k]);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isUrl = k => typeof k === 'string' && /[/:]/.test(k);
const big = k => !k ? '' : blobUrls[k] || (isUrl(k) ? k : (C.remote && C.remote[k]) || `media/${k}.webp`);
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
const vsrc = k => blobUrls[k] || (isUrl(k) ? k : `media/${k}.mp4`);
const vposter = b => b.poster ? big(b.poster) : (isUrl(b.src) ? '' : `media/${b.src}-poster.jpg`);
const dims = () => C.dims || (C.dims = {});
const ratio = k => { const d = dims()[k]; return d ? d[0] / d[1] : 0.75; };
const ik = it => Array.isArray(it) ? it[0] : it;
const byId = id => C.series.find(s => s.id === id);
const sp = s => 'series.' + C.series.indexOf(s);
const collections = () => C.series.filter(s => s.kind === 'collection').sort((a, b) => b.sort - a.sort);
const extras = () => C.series.filter(s => s.kind !== 'collection').sort((a, b) => b.sort - a.sort);
const resumeHref = () => (C.resume && (C.resume[lang] || C.resume.en)) || '';
// GitHub Pages serves an entry document for each portfolio route.
const pathRoutes = location.hostname === 'zitongportfolio.github.io' || document.querySelector('base[data-portfolio-routes]') !== null;
const entryPath = location.pathname;
function link(r, locale = lang) {
  const name = r ? r.replace(/^c\//, '') : 'home';
  const slug = locale === 'en' ? (name === 'home' ? '' : name) : name + '-' + locale;
  if (pathRoutes) return slug ? '/' + encodeURIComponent(slug) + '/' : '/';
  return entryPath + (slug ? '?page=' + encodeURIComponent(slug) : '');
}
function parse() {
  let slug = new URLSearchParams(location.search).get('page') || '';
  try {
    if (location.hash) slug = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    else if (pathRoutes) slug = decodeURIComponent(location.pathname.replace(/^\/+|\/+$/g, ''));
  } catch {}
  const m = slug.replace(/^c\//, '').match(/^(.*?)(?:-(en|zh|es|fr|it))?$/);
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
  en: { dup: 'Duplicate', ghTitle: 'Edit the site', ghText: 'Paste a GitHub access token. You only do this once on each device; it stays in this browser.', ghToken: 'Access token', ghSteps: '<li><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Create a fine-grained token on GitHub</a></li><li>Repository access → Only select repositories → zitongportfolio.github.io</li><li>Permissions → Contents → Read and write</li><li>Generate, copy and paste it here</li>', ghEnter: 'Start editing', ghChecking: 'Checking…', ghBad: 'GitHub did not accept this token: ', ghNoWrite: 'This token cannot write to the site. Give it Contents: Read and write.', ghSignout: 'Sign out', ghLive: 'Published. The site updates in about a minute (refresh to see it).', ghClash: 'These parts were also changed on the site since you opened it: {x}. Press Publish again within 8 seconds to keep your version of them.', ghNothing: 'Nothing new to publish.', heroAlt: 'Second header image (optional)', edit: 'Edit site', editing: 'Editing', typing: 'Text you type goes into', preview: 'Preview', back: 'Back to editing', undo: 'Undo', discard: 'Discard', publish: 'Publish', exit: 'Exit', saved: 'All changes published', unsaved: 'Unpublished changes (saved on this device)', publishing: 'Publishing…', addImg: '+ Add images', addSec: '+ Add section', grid: 'Image grid', text: 'Text', video: 'Video', wide: 'Wide image', del: 'Delete', up: 'Move up', down: 'Move down', left: 'Move left', right: 'Move right', rep: 'Replace', cols: 'Columns', cover: 'Cover on the Collections page', hero: 'Opening image', theme: 'Colors', bg: 'Background', fg: 'Text', accent: 'Accent', delSeries: 'Delete this collection', newSeries: '+ New collection', newExtra: '+ New page', open: 'Open', sure: 'Click again to confirm', gallery: 'Images floating around the name', frames: 'Rotating dress — front, right, back, left', sphere: 'Sphere images', cv: 'Replace résumé (PDF)', addRow: '+ Add', uploading: 'Uploading…', noUpload: 'Uploading works on the published page in Claude.', heic: 'This photo format cannot be read here. Export it as JPG and try again.', tooBig: 'File is over 20 MB. Compress it and try again.', conflict: 'A newer version was published elsewhere; the page reloaded to it.', failed: 'Could not publish: ', name: 'Name of the new collection', ok: 'Create', cancel: 'Cancel', local: 'Local preview: Publish downloads a new index.html to replace the one in the site folder.', caption: 'caption', title: 'Title', body: 'Text', kindExtra: 'Show under “Also in the portfolio”', sphereTitle: 'Sphere title', email: 'Email', drag: 'Drag to reorder' },
  zh: { dup: '复制', ghTitle: '进入修改端', ghText: '粘贴一个 GitHub 访问令牌。每台设备只需要做一次，令牌只保存在这个浏览器里。', ghToken: '访问令牌', ghSteps: '<li><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">在 GitHub 创建 fine-grained 令牌</a></li><li>Repository access → Only select repositories → 选 zitongportfolio.github.io</li><li>Permissions → Contents → Read and write</li><li>点 Generate，复制后粘贴到这里</li>', ghEnter: '开始编辑', ghChecking: '正在验证…', ghBad: 'GitHub 没有接受这个令牌：', ghNoWrite: '这个令牌不能写入网站，请把 Contents 设为 Read and write。', ghSignout: '退出登录', ghLive: '已发布，网站大约一分钟后更新（刷新即可看到）。', ghClash: '你打开页面之后，网站上这些部分也被改过：{x}。8 秒内再点一次“发布”会用你的版本覆盖它们。', ghNothing: '没有新的修改需要发布。', heroAlt: '开篇第二张图（可选）', edit: '编辑网站', editing: '编辑中', typing: '现在输入的文字写入', preview: '预览', back: '返回编辑', undo: '撤销', discard: '放弃修改', publish: '发布', exit: '退出', saved: '所有修改已发布', unsaved: '有未发布的修改（已暂存在本设备）', publishing: '正在发布…', addImg: '+ 添加图片', addSec: '+ 添加板块', grid: '图片网格', text: '文字', video: '视频', wide: '大图', del: '删除', up: '上移', down: '下移', left: '左移', right: '右移', rep: '替换', cols: '列数', cover: 'Collections 页面封面', hero: '开篇大图', theme: '配色', bg: '背景', fg: '文字', accent: '强调色', delSeries: '删除这个系列', newSeries: '+ 新建系列', newExtra: '+ 新建页面', open: '打开', sure: '再点一次确认', gallery: '名字周围漂浮的图片', frames: '旋转裙子 — 正面、右侧、背面、左侧', sphere: '过程球图片', cv: '替换简历（PDF）', addRow: '+ 添加', uploading: '上传中…', noUpload: '上传功能需在 Claude 中打开已发布的页面使用。', heic: '这种照片格式在这里无法读取，请导出为 JPG 后再试。', tooBig: '文件超过 20 MB，请压缩后再试。', conflict: '别处发布了更新的版本，页面已刷新到该版本。', failed: '发布失败：', name: '新系列名称', ok: '创建', cancel: '取消', local: '本地预览：点“发布”会下载新的 index.html，用它替换网站文件夹里的同名文件。', caption: '图注', title: '标题', body: '正文', kindExtra: '放在“作品集其他内容”中', sphereTitle: '球体标题', email: '邮箱', drag: '拖动可调整顺序' }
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
  nav.classList.remove('open');
  const cur = route.parts[0] || '', curId = route.parts[1];
  const on = c => c ? ' class="on"' : '';
  const ex = extras();
  nav.innerHTML = `
    <a class="brand" data-route href="${link('')}">${esc(C.name)}</a>
    <button class="menu-btn" aria-expanded="false">${esc(ui('menu'))}</button>
    <div class="links">
      <a data-route href="${link('collections')}"${on(cur === 'collections' || (cur === 'c' && byId(curId) && byId(curId).kind === 'collection'))}>${esc(ui('collections'))}</a>
      ${ex.map(s => `<a data-route href="${link('c/' + s.id)}"${on(curId === s.id)}>${esc(t(s.title))}</a>`).join('')}
      <a data-route href="${link('about')}"${on(cur === 'about')}>${esc(ui('about'))}</a>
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
  const H = document.documentElement.scrollHeight;
  keepScroll = H ? scrollY / H : 0;
  const r = parse();
  navigate(link(r.name, l));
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

function foot(gear) {
  return `<footer class="foot">
    <div class="contact"><a class="mail" href="mailto:${esc(C.email)}">${esc(C.email)}</a>
    <a class="mail" href="${esc(resumeHref())}" data-cv target="_blank" rel="noopener">${esc(ui('resume'))} ↓</a></div>
    ${(C.links || []).map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join('')}
    <span class="sp">© 2026 ${esc(C.name)} · ${esc(ui('based'))}${gear ? `<button type="button" class="gear" data-gear title="${esc(E('edit'))}" aria-label="${esc(E('edit'))}">⚙</button>` : ''}</span>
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
    ${tb([B('l', '←', `aria-label="${E('left')}"`), B('r', '→', `aria-label="${E('right')}"`), B('dup', '⧉', `aria-label="${E('dup')}"`), B('rep', '⟳', `aria-label="${E('rep')}"`), B('del', '✕', `aria-label="${E('del')}"`)])}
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
    <div class="turn" id="turn"${H.stand === false ? ' data-nostand' : ''}${(H.lower || []).length ? ` data-lower='${esc(JSON.stringify({ src: H.lower.map(big), garment: (H.garment || []).map(big), strands: !!H.strands, angles: H.lowerAngles || H.lower.map((_, i) => i * frames.length / H.lower.length) }))}'` : ''} role="img" aria-label="${esc(ui('dressCap'))}">
      <div class="floor"></div>
      <div class="stage">${frames.map((k, i) => `<img src="${esc(big(k))}" alt="" ${i ? '' : 'fetchpriority="high"'} crossorigin="anonymous">`).join('')}<canvas class="gl" aria-hidden="true"></canvas></div>
      <a class="angle" data-route href="${link('c/' + (H.link || 'solstiss'))}"><b></b><span>${esc(ui('dressCap'))}</span></a>
    </div>
    <div class="hints"><span>↔ ${esc(ui('dressHint'))}</span><span>✥ ${esc(ui('galleryHint'))}</span></div>
    <div class="home-left">
      ${tx('ui.role', 'div', 'role')}
      ${tx('ui.tagline', 'div', 'tag')}
    </div>
    <a class="home-arrow" data-route href="${link('collections')}" aria-label="${esc(ui('viewAll'))}" title="${esc(ui('viewAll'))}"><svg viewBox="0 0 200 64" aria-hidden="true">
      <path class="shaft" d="M4 32.1C55 31.8 118 31 178 30.9L178 33.1C118 33 55 32.35 4 32.4Z"/>
      <path class="barb" d="M197 32C185.5 24.8 175 14.8 166.5 2.5M197 32C185.5 39.2 175 49.2 166.5 61.5"/>
    </svg></a>
    <div class="home-right">
      <a class="btn fill" data-route href="${link('collections')}">${esc(ui('viewAll'))} →</a>
      <a class="btn" data-route href="${link('about')}">${esc(ui('about'))}</a>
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
    a.className = 'vcard'; a.dataset.route = ''; a.href = s ? link('c/' + sid) : link('collections');
    a.innerHTML = `${sprite(k, s ? t(s.title) : '')}<span>${esc(s ? t(s.title) : '')}</span>`;
    el.appendChild(a);
    const yaw = (i * 137.508) % 360, pitch = (((i * 0.618034) % 1) - 0.5) * 56, dist = 0.78 + ((i * 0.381966) % 1) * 0.5;
    return { a, yaw: yaw * Math.PI / 180, pitch: pitch * Math.PI / 180, dist, r: ratio(k) };
  });
  let cy = 0.4, cp = 0, vy = 0, vp = 0, drag = null, moved = 0, last = performance.now(), mx = 0, my = 0;
  const compactGallery = { matches: false }; // keep the floating gallery alive at every width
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
  window.addEventListener('pointercancel', up); // a touch taken over by the browser (scroll, pinch) no longer leaves the gallery stuck
  el.addEventListener('click', e => { if (moved > 8) { e.preventDefault(); e.stopPropagation(); } }, true);
  el.addEventListener('dragstart', e => e.preventDefault());
  el.addEventListener('wheel', e => { if (!compactGallery.matches && Math.abs(e.deltaX) > Math.abs(e.deltaY)) { vy += e.deltaX * 0.0004; e.preventDefault(); } }, { passive: false });
  cleanup.push(() => { cancelAnimationFrame(raf); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); });
}

/* 360° turn. Four photographed views are re-projected onto a rotating cylinder in a
   WebGL shader, so every in-between angle is synthesised and the dress turns continuously.
   Falls back to a cross-fade if WebGL or the image data is unavailable. */
/* Home dress, separately modelled layers:
   1. garment shell — one 3D surface per row (an ellipse fitted to all four photographs' outlines); each photo is
      projected onto it and blended by how squarely that photo saw the surface, so seams stay registered while it turns
   2. dress form — the 3D form from turnGL2 (formProfile), under the garment
   3. lace panels — the five-angle lace layer (strands removed), hanging from the hem with spring lag / flare
   4. wax fringe — individual strands rooted on the hem, simulated with verlet physics (gravity, inertia, damping),
      drawn behind and in front of the body */
// Register each camera to the same hem plane while leaving the neckline at its measured height.
function registerDressViews(frames, garment, lace, laceAngles) {
  const heights = garment.map(im => {
    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
    const ctx = c.getContext('2d', {willReadFrequently:true}); ctx.drawImage(im, 0, 0);
    const {data} = ctx.getImageData(0, 0, c.width, c.height), bottom = [];
    for (let x = Math.floor(c.width * .30); x < c.width * .70; x += 4)
      for (let y = c.height - 1; y > c.height * .55; y--) {
        if (data[(y * c.width + x) * 4 + 3] > 200) { bottom.push(y); break; }
      }
    bottom.sort((a,b) => a-b); return bottom[Math.floor(bottom.length / 2)];
  });
  if (!heights.every(Number.isFinite)) return;
  const target = heights.reduce((a,b) => a+b) / heights.length;
  function align(im, from) {
    const w = im.naturalWidth, h = im.naturalHeight, waist = Math.round(h * .4);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(im, 0,0,w,waist, 0,0,w,waist);
    ctx.drawImage(im, 0,waist,w,from-waist, 0,waist,w,target-waist);
    ctx.drawImage(im, 0,from,w,h-from, 0,target,w,h-from);
    // The renderer accepts decoded images and registered canvas sources.
    c.naturalWidth = w; c.naturalHeight = h; return c;
  }
  const heightAt = angle => {
    const f = (angle + 4) % 4, i = Math.floor(f);
    return heights[i] + (heights[(i+1)%4]-heights[i]) * (f-i);
  };
  return [frames.map((im,i)=>align(im,heights[i])),garment.map((im,i)=>align(im,heights[i])),lace.map((im,i)=>align(im,heightAt(laceAngles[i])))];
}
// Trace the wax and lace on the original photos in the 540 × 400 bodice crop
// whose top-left is (280, 140). The right armhole also restores its rear rim.
function dressBodiceMasks(frames, garment) {
  const paths = [
    null,
    `M 112 404 L 112 321 C 116 305 121 295 123 272
    C 126 233 132 184 146 148 C 158 121 174 102 197 94
    C 219 85 241 88 260 94 L 289 94 C 325 81 348 87 373 113
    L 464 271 L 490 404 Z
    M 149 283 C 141 262 141 229 144 201 C 148 173 159 148 175 129
    C 191 112 207 102 225 102 Q 241 102 250 114
    Q 245 145 247 176 L 261 185 L 252 208 Q 244 230 219 255
    Q 194 279 171 287 Q 156 297 149 283 Z`,
    `M 71 404 L 83 288 Q 91 281 96 282 L 103 276 L 110 281
    L 118 272 L 124 276 L 131 267 Q 142 267 145 259
    L 154 263 L 160 253 L 170 250 Q 173 236 186 231
    L 192 225 L 201 225 Q 211 216 218 225 L 227 216
    Q 231 206 240 206 L 248 198 Q 258 195 267 204 L 278 207
    L 287 205 Q 294 197 303 203 L 311 196 L 321 200 L 330 191
    L 337 193 L 346 180 L 356 183 L 365 174 L 373 177
    C 377 158 382 145 387 133 Q 393 118 400 110 Q 408 104 420 107
    L 477 117 L 540 270 L 540 404 Z`,
    `M 103 404 L 107 324 Q 127 276 151 258 L 167 240
    Q 173 227 170 218 Q 165 191 169 165 Q 170 151 179 146
    Q 183 143 193 145 L 201 141 Q 205 154 202 173
    Q 205 189 198 207 L 197 220 Q 211 228 219 246
    L 224 269 Q 242 275 252 279 L 267 281 L 276 286
    Q 291 282 309 286 L 318 282 L 331 284 L 342 278
    L 354 281 L 364 276 L 375 278 L 385 270
    Q 401 257 415 251 L 440 243 L 449 404 Z`
  ];
  return garment.map((im, i) => {
    if (!paths[i]) return im;
    const c = document.createElement('canvas');
    c.width = c.naturalWidth = im.naturalWidth;
    c.height = c.naturalHeight = im.naturalHeight;
    const ctx = c.getContext('2d');
    ctx.drawImage(im, 0, 0);
    const bottom = 540;
    ctx.clearRect(0, 195, c.width, bottom - 195);
    ctx.save();
    ctx.translate(280, 140);
    ctx.clip(new Path2D(paths[i]), 'evenodd');
    ctx.translate(-280, -140);
    ctx.drawImage(i === 1 ? frames[i] : im, 0, 195, c.width, bottom - 195,
      0, 195, c.width, bottom - 195);
    ctx.restore();
    return c;
  });
}

/* ---------- Home dress: view-dependent projection of the four photographs ----------
   Every screen pixel is cast onto a smooth per-row shell (an ellipse through the outermost
   fabric, lace or wax seen in all four photographs) and coloured from the photographs that saw
   that point most squarely. At a photographed angle the shell projects straight back into its own
   photograph, so the picture there is the photograph itself, pixel for pixel; between photographs
   each point takes its texture from the nearer, squarer view, which keeps lace, folds and fringe
   sharp instead of cross-dissolving two pictures. Below the hem the wax and lace trail the turn. */
/* landmarks of the tailoring photographs: top of the form, jacket hem (where the matte jacket gives way to the
   paler satin skirt) and skirt hem, all in photograph rows */
function suitMarks(d, W, H) {
  let top = 0; find: for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 128) { top = y; break find; }
  const prof = new Float32Array(H).fill(NaN), x0 = Math.round(W * .37), x1 = Math.round(W * .63);
  for (let y = Math.round(H * .35); y < Math.round(H * .85); y++) { let s = 0, n = 0; for (let x = x0; x < x1; x++) { const i = (y * W + x) * 4; if (d[i + 3] > 200) { s += d[i] - d[i + 2]; n++; } } if (n > 20) prof[y] = s / n; }
  const avg = (a, b) => { let s = 0, n = 0; for (let y = a; y <= b; y++) if (isFinite(prof[y])) { s += prof[y]; n++; } return n ? s / n : NaN; };
  let J = Math.round(H * .56), best = 0;
  for (let y = Math.round(H * .45); y < H * .75; y++) { const g = avg(y - 25, y - 5) - avg(y + 5, y + 25); if (g > best) { best = g; J = y; } }
  const bots = [];
  for (let x = Math.round(W * .33); x < W * .67; x += 4) for (let y = H - 1; y > J; y--) { const i = (y * W + x) * 4; if (d[i + 3] > 128 && d[i] + d[i + 1] + d[i + 2] > 450) { bots.push(y); break; } }
  bots.sort((a, b) => a - b);
  const S = bots.length ? bots[bots.length >> 1] : Math.round(H * .8);
  return [top, J, Math.max(S, J + 40)];
}
function turnVD(canvas, imgs, garm, opt = {}) {
  const FORM = opt.form !== false, FRINGE = opt.fringe !== false, UNION = !!opt.union, PCT = opt.union ? .005 : .04;
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl || imgs.length !== 4) return null;
  const W = imgs[0].naturalWidth, H = imgs[0].naturalHeight, FX = (W - 1) / 2, DIR = /[?&]dir=-1/.test(location.search) ? -(opt.dir || 1) : (opt.dir || 1);
  if (imgs.some(im => im.naturalWidth !== W || im.naturalHeight !== H)) return null;
  const alphaOf = im => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); return x.getImageData(0, 0, W, H).data; };
  /* hems: where the skirt ends in each photograph (the fringe hangs below) */
  const alphas = imgs.map(alphaOf);
  const hems = garm && garm.length === 4 ? garm.map(im => { const d = alphaOf(im), b = []; for (let x = Math.floor(W * .3); x < W * .7; x += 4) for (let y = H - 1; y > H * .55; y--) if (d[(y * W + x) * 4 + 3] > 200) { b.push(y); break; } b.sort((p, q) => p - q); return b.length ? b[b.length >> 1] : H * .76; }) : [H * .76, H * .76, H * .76, H * .76];
  const hemRow = FRINGE ? Math.round(Math.min(...hems) - 30) : H;
  /* the photographs were not all taken from the same distance: landmarks (top, and e.g. jacket hem and skirt hem) bring
     them to one common height scale (canonical rows) for the shell; the picture itself follows the landmarks of the
     nearest photographs, so at a photographed angle it is exactly that photograph and in between it glides */
  let kn = imgs.map((im, k) => (opt.marks ? opt.marks(alphas[k], W, H) : [0, H / 2, H - 1]));
  let knC = [0, 1, 2].map(i => kn.reduce((t, m) => t + m[i], 0) / 4);
  let sc = kn.map(m => ((m[1] - m[0]) + (m[2] - m[0])) / ((knC[1] - knC[0]) + (knC[2] - knC[0])));
  /* one fixed scale for every angle (no breathing between photographs): each photograph is brought, as a whole and
     without changing its own proportions, to the scale of the front photograph */
  if (opt.marks && opt.level) {
    /* one level for everyone: every photograph is drawn onto the rows of the front photograph (top, jacket hem and skirt
       hem meet at the same heights at every angle) at one constant scale */
    knC = kn[0].slice(); const d0 = (knC[1] - knC[0]) + (knC[2] - knC[0]);
    sc = kn.map(m => ((m[1] - m[0]) + (m[2] - m[0])) / d0);
  } else if (opt.marks && opt.fixedScale) {
    const m0 = kn[0], d0 = (m0[1] - m0[0]) + (m0[2] - m0[0]);
    sc = kn.map(m => ((m[1] - m[0]) + (m[2] - m[0])) / d0);
    kn = kn.map((m, k) => [m[0], m[0] + sc[k] * (m0[1] - m0[0]), m[0] + sc[k] * (m0[2] - m0[0])]);
    knC = m0.slice();
  }
  canvas.dataset.marks = JSON.stringify({ kn, sc: sc.map(v => +v.toFixed(3)) });
  const warp = (y, F, T) => y < F[0] ? T[0] + (y - F[0]) : y < F[1] ? T[0] + (y - F[0]) * (T[1] - T[0]) / (F[1] - F[0]) : y < F[2] ? T[1] + (y - F[1]) * (T[2] - T[1]) / (F[2] - F[1]) : T[2] + (y - F[2]) * (T[2] - T[1]) / (F[2] - F[1]);
  /* a per-row quantity measured in photograph k (photograph pixels), resampled onto canonical rows and scale */
  const canon = (A, k, scale = true) => { const o = new Float32Array(H).fill(NaN); for (let y = 0; y < H; y++) { const q = Math.round(warp(y, knC, kn[k])); if (q >= 0 && q < H && isFinite(A[q])) o[y] = scale ? A[q] / sc[k] : A[q]; } return o; };
  /* solid extent of each row in each photograph (4th to 96th percentile of the opaque pixels), in shell coordinates:
     u across the front (photographs 0 and 2), v across the side (1 and 3). The shell takes the middle of what the two
     opposite photographs show; anything reaching beyond it lies on the fins. */
  const ext = alphas.map((d, k) => {
    const ax = k & 1, sg = (k < 2 ? 1 : -1) * (ax ? DIR : 1), lo = new Float32Array(H).fill(NaN), hi = new Float32Array(H).fill(NaN);
    for (let y = 0; y < H; y++) {
      const xs = []; const o = y * W * 4;
      for (let x = 0; x < W; x++) if (d[o + x * 4 + 3] > 128) xs.push(x);
      if (xs.length < 3) continue;
      const l = sg * (xs[Math.floor(xs.length * PCT)] - FX), r = sg * (xs[Math.ceil(xs.length * (1 - PCT)) - 1] - FX);
      lo[y] = Math.min(l, r); hi[y] = Math.max(l, r);
    }
    return [canon(lo, k), canon(hi, k)];
  });
  const both = (a, b, f) => { const o = new Float32Array(H); for (let y = 0; y < H; y++) o[y] = isFinite(a[y]) && isFinite(b[y]) ? f(a[y], b[y]) : isFinite(a[y]) ? a[y] : b[y]; return o; };
  const smooth = (A, sg) => { const o = new Float32Array(H), r = Math.ceil(sg * 3); for (let y = 0; y < H; y++) { let s = 0, w = 0; for (let k = -r; k <= r; k++) { const q = y + k; if (q < 0 || q >= H || !isFinite(A[q])) continue; const g = Math.exp(-k * k / (2 * sg * sg)); s += A[q] * g; w += g; } o[y] = w ? s / w : NaN; } return o; };
  const avg = (a, b) => (a + b) / 2, lo2 = UNION ? Math.min : avg, hi2 = UNION ? Math.max : avg;
  /* the skirt of the tailoring is a smooth satin bell: its shell is kept calm from the jacket hem down */
  const sm2 = (A, sd = 0) => { if (!opt.marks) return smooth(A, 6);
    /* (with skirtEnv the calm skirt shell still takes in every bulge of the hem: the outline is first widened over 24 rows) */
    if (opt.skirtEnv && sd) { const e = new Float32Array(H); for (let y = 0; y < H; y++) { let m = A[y]; for (let q = Math.max(0, y - 24); q <= Math.min(H - 1, y + 24); q++) if (isFinite(A[q]) && q > knC[1]) m = !isFinite(m) ? A[q] : sd > 0 ? Math.max(m, A[q]) : Math.min(m, A[q]); e[y] = y > knC[1] ? m : A[y]; } A = e; }
    const a = smooth(A, 6), b = smooth(A, 18), o = new Float32Array(H);
    for (let y = 0; y < H; y++) { const t = Math.min(1, Math.max(0, (y - knC[1] - 10) / 60)); o[y] = isFinite(b[y]) && isFinite(a[y]) ? a[y] + (b[y] - a[y]) * t : a[y]; } return o; };
  const U0 = sm2(both(ext[0][0], ext[2][0], lo2), -1), U1 = sm2(both(ext[0][1], ext[2][1], hi2), 1);
  let V0 = sm2(both(ext[1][0], ext[3][0], lo2), -1), V1 = sm2(both(ext[1][1], ext[3][1], hi2), 1);
  /* front and back depth of the shell exchanged (the tailoring form: its front and back volume were the wrong way round) */
  if (opt.swapDepth) { const a = V0.map(v => -v), b = V1.map(v => -v); V0 = b; V1 = a; }
  /* arms: where the front and back photographs show a sleeve apart from the body (three runs across a row), the
     sleeve is a round tube of its own; up to the shoulder it is carried on at the same width */
  const armL = [new Float32Array(H).fill(NaN), new Float32Array(H).fill(NaN)], armR = [new Float32Array(H).fill(NaN), new Float32Array(H).fill(NaN)], armHead = new Float32Array(H).fill(1);
  if (opt.arms) {
    const per = [0, 2].map(k => {
      const d = alphas[k], sg = k < 2 ? 1 : -1, lc = new Float32Array(H).fill(NaN), lr = new Float32Array(H).fill(NaN), rc = new Float32Array(H).fill(NaN), rr = new Float32Array(H).fill(NaN);
      for (let y = 0; y < H; y++) {
        const runs = []; let st = -1; const o = y * W * 4;
        for (let x = 0; x <= W; x++) { const on = x < W && d[o + x * 4 + 3] > 128; if (on && st < 0) st = x; if (!on && st >= 0) { if (x - st > 3) runs.push([st, x - 1]); st = -1; } }
        if (runs.length < 3) continue;
        const a = runs[0], z = runs[runs.length - 1], wa = a[1] - a[0], wz = z[1] - z[0];
        if (wa < 30 || wa > 170 || wz < 30 || wz > 170) continue;
        const ca = sg * ((a[0] + a[1]) / 2 - FX), cz = sg * ((z[0] + z[1]) / 2 - FX);
        const [L, Rr] = ca < cz ? [[ca, wa / 2], [cz, wz / 2]] : [[cz, wz / 2], [ca, wa / 2]];
        lc[y] = L[0]; lr[y] = L[1]; rc[y] = Rr[0]; rr[y] = Rr[1];
      }
      return [canon(lc, k), canon(lr, k), canon(rc, k), canon(rr, k)];
    });
    const comb = i => both(per[0][i], per[1][i], (p, q) => (p + q) / 2);
    const LC = comb(0), LR = comb(1), RC = comb(2), RRr = comb(3);
    /* the first unbroken stretch of rows with both sleeves apart (small gaps allowed), above the jacket hem */
    const lim = opt.marks ? knC[1] : H;
    let y0 = -1, y1 = -1; for (let y = 0; y < lim; y++) if (isFinite(LC[y]) && isFinite(RC[y])) { if (y0 < 0) y0 = y; else if (y - y1 > 25) break; y1 = y; }
    if (y0 >= 0 && y1 - y0 > 60) {
      let shoulder = y0; for (let y = 0; y < y0; y++) if (isFinite(U0[y]) && (U1[y] - U0[y]) / 2 > 150) { shoulder = y; break; }
      const mean = (A, a, b2) => { let s = 0, n = 0; for (let y = a; y <= b2; y++) if (isFinite(A[y])) { s += A[y]; n++; } return n ? s / n : NaN; };
      const rL = opt.armRU || mean(LR, y0, y1), rR = opt.armRU || mean(RRr, y0, y1), n = Math.min(80, y1 - y0);
      const sL = (mean(LC, y0 + n - 10, y0 + n) - mean(LC, y0, y0 + 10)) / n, sR = (mean(RC, y0 + n - 10, y0 + n) - mean(RC, y0, y0 + 10)) / n;
      const cL0 = mean(LC, y0, y0 + 10), cR0 = mean(RC, y0, y0 + 10);
      /* per row: each sleeve's own centre and width where it stands apart, gaps filled in, smoothed */
      const fillS = (A, a, b) => { const o = new Float32Array(H).fill(NaN); let last = -1;
        for (let y = a; y <= b; y++) if (isFinite(A[y])) { if (last >= 0) for (let q = last + 1; q < y; q++) o[q] = A[last] + (A[y] - A[last]) * (q - last) / (y - last); o[y] = A[y]; last = y; }
        const sm = smooth(o, 8); for (let y = a; y <= b; y++) if (isFinite(o[y])) o[y] = sm[y]; return o; };
      const ROWS = !!opt.armRows, LCs = fillS(LC, y0, y1), LRs = fillS(LR, y0, y1), RCs = fillS(RC, y0, y1), RRs = fillS(RRr, y0, y1);
      for (let y = shoulder; y <= y1; y++) {
        if (ROWS && y >= y0 && isFinite(LCs[y]) && isFinite(RCs[y])) { armL[0][y] = LCs[y]; armL[1][y] = LRs[y]; armR[0][y] = RCs[y]; armR[1][y] = RRs[y]; continue; }
        let lc = isFinite(LC[y]) ? LC[y] : cL0 + sL * (y - y0), rc = isFinite(RC[y]) ? RC[y] : cR0 + sR * (y - y0);
        /* the sleeve keeps inside what the photographs show on that row */
        if (isFinite(U0[y])) { lc = Math.max(lc, U0[y] + rL); rc = Math.min(rc, U1[y] - rR); }
        armL[0][y] = lc; armL[1][y] = ROWS && isFinite(LRs[y0]) ? LRs[y0] : rL; armR[0][y] = rc; armR[1][y] = ROWS && isFinite(RRs[y0]) ? RRs[y0] : rR;
      }
      /* below the last row where a sleeve stands apart, it carries on straight down for as long as the outline
         still reaches out to it (the cuff lying against the jacket) */
      if (ROWS) {
        /* each sleeve carries on below the last row where both stand apart for as long as the front or the back photograph
           still shows it at its place, apart from the body (down to its cuff) */
        for (const [A, side] of [[armL, -1], [armR, 1]]) {
          const c = A[0][y1], r = A[1][y1]; let end = y1;
          for (const k of [0, 2]) {
            const d = alphas[k], sg = k < 2 ? 1 : -1;
            for (let y = y1 + 1; y < Math.min(H, y1 + 120); y++) {
              const q = Math.round(warp(y, knC, kn[k])); if (q < 0 || q >= H) break;
              const xc = Math.round(FX + sg * sc[k] * c), xo = Math.round(FX + sg * sc[k] * (c + side * r * .5));
              if (xc < 0 || xc >= W || xo < 0 || xo >= W || d[(q * W + xc) * 4 + 3] < 128 || d[(q * W + xo) * 4 + 3] < 128) break;
              end = Math.max(end, y);
            }
          }
          for (let y = y1 + 1; y <= end; y++) { A[0][y] = c; A[1][y] = r; }
        }
      } else for (const [A, side, r] of [[armL, -1, rL], [armR, 1, rR]]) {
        const c = A[0][y1];
        let y = y1 + 1; const stop = Math.min(H, y1 + 160, opt.marks ? Math.round(knC[1]) - 20 : H);
        for (; y < stop; y++) {
          const edge = side < 0 ? U0[y] : U1[y]; if (!isFinite(edge)) break;
          if (side < 0 ? edge > c : edge < c) break;
          A[0][y] = c; A[1][y] = r;
        }
        /* and a little further: the side photographs show the cuff ending lower than the front does */
        for (let e = y; e < Math.min(stop, y + 26); e++) { A[0][e] = c; A[1][e] = r; }
      }
      for (const A of [armL[0], armR[0]]) { const sm = smooth(A, 6); for (let y = 0; y < H; y++) if (isFinite(A[y])) A[y] = sm[y]; }
      /* the sleeve head: over the first rows below the shoulder the sleeve swells out of the body like a sleeve cap */
      const T = Math.min(90, Math.max(30, (y0 - shoulder) * .45));
      for (let y = shoulder; y < shoulder + T && y < H; y++) { const q = 1 - (y - shoulder) / T; armHead[y] = Math.sqrt(Math.max(0, 1 - q * q)); }
      const span = A => { let a = -1, b = -1; for (let y = 0; y < H; y++) if (isFinite(A[y])) { if (a < 0) a = y; b = y; } return [a, b]; };
      canvas.dataset.arms = JSON.stringify({ shoulder, y0, y1, L: span(armL[0]), R: span(armR[0]), rL: +rL.toFixed(1), rR: +rR.toFixed(1) });
    }
  }
  /* the core shell: the neck and skirt from their outlines, the dress form (with the fitted bodice) also kept within
     its measured profile, and below the hem the hem itself, from which the wax and lace hang */
  const M = 6, F0 = 560, F1 = 680;
  const core = new Float32Array(H * 5);
  for (let y = 0; y < H; y++) {
    const yy = Math.min(y, hemRow);
    let u0 = U0[yy], u1 = U1[yy], v0 = V0[yy], v1 = V1[yy];
    if (!(isFinite(u0) && isFinite(u1) && u1 - u0 > 4)) { u0 = -1; u1 = 1; }
    if (!(isFinite(v0) && isFinite(v1) && v1 - v0 > 4)) { v0 = (u0 - u1) / 2; v1 = (u1 - u0) / 2; }
    if (FORM && y >= 140 && y < F1) {
      const f = formProfile(y), w = y < F0 ? 1 : 1 - (y - F0) / (F1 - F0), e = w * w * (3 - 2 * w), big = 4000 * (1 - e);
      u0 = Math.max(u0, -(f[0] + M) - big); u1 = Math.min(u1, f[0] + M + big); v0 = Math.max(v0, -(f[2] + M) - big); v1 = Math.min(v1, f[1] + M + big);
      /* the bust never falls in below the dress form's own front */
      if (opt.fullFront) v1 = Math.max(v1, v1 + (f[1] + M - v1) * e);
      if (u1 - u0 < 4) { const c = (u0 + u1) / 2; u0 = c - 2; u1 = c + 2; } if (v1 - v0 < 4) { const c = (v0 + v1) / 2; v0 = c - 2; v1 = c + 2; }
    }
    /* with sleeves of their own, the body reaches just into each sleeve */
    /* the body gives way to each sleeve only below the sleeve head */
    const give = Math.max(0, Math.min(1, (armHead[y] - .55) / .4));
    if (isFinite(armL[0][y])) u0 = Math.max(u0, u0 + (armL[0][y] + armL[1][y] * .4 - u0) * give);
    if (isFinite(armR[0][y])) u1 = Math.min(u1, u1 + (armR[0][y] - armR[1][y] * .4 - u1) * give);
    if (u1 - u0 < 8) { const c = (u0 + u1) / 2; u0 = c - 4; u1 = c + 4; }
    const cu = (u0 + u1) / 2, A = (u1 - u0) / 2, cv = Math.min(v1 - 1, Math.max(v0 + 1, 0)), Bf = v1 - cv, Bb = cv - v0;
    core.set([cu, cv, A, Bf, Bb], y * 5);
  }
  if (opt.dump) window._vdDump = { core: Array.from(core), armL: [Array.from(armL[0]), Array.from(armL[1])], armR: [Array.from(armR[0]), Array.from(armR[1])], armHead: Array.from(armHead), kn, knC, sc, W, H, FX, ext: ext.map(e => e.map(a => Array.from(a))) };
  /* the stand's base under the skirt, wrapped in plastic film: grey and dark, unlike the cream wax and lace.
     It sits at the middle, so it gets its own small shell instead of being painted round the hem. */
  const dark = (d, i) => d[i + 3] > 200 && d[i] + d[i + 1] + d[i + 2] < 300;
  let PT = H;
  const pileFrom = FRINGE ? hemRow : Math.round(H * .6);
  alphas.forEach((d, k) => { for (let y = pileFrom; y < H; y++) { let n = 0; const o = y * W * 4; for (let x = Math.round(FX - 220); x < FX + 220; x++) if (dark(d, o + x * 4)) n++; if (n > 120) { PT = Math.min(PT, Math.round(warp(y, kn[k], knC))); break; } } });
  PT = Math.max(PT - 60, pileFrom);
  /* its extent: the dark base and film, 3rd to 97th percentile per row, in shell coordinates */
  const pl = [new Float32Array(H).fill(1e9), new Float32Array(H).fill(-1e9), new Float32Array(H).fill(1e9), new Float32Array(H).fill(-1e9)];
  alphas.forEach((d, k) => {
    const ax = k & 1, sg = (k < 2 ? 1 : -1) * (ax ? DIR : 1), lo = new Float32Array(H).fill(NaN), hi = new Float32Array(H).fill(NaN);
    for (let y = 0; y < H; y++) {
      const xs = []; const o = y * W * 4; for (let x = 0; x < W; x++) if (dark(d, o + x * 4)) xs.push(x);
      if (xs.length < 12) continue;
      const l = sg * (xs[Math.floor(xs.length * .03)] - FX), r = sg * (xs[Math.ceil(xs.length * .97) - 1] - FX);
      lo[y] = Math.min(l, r); hi[y] = Math.max(l, r);
    }
    const L = canon(lo, k), Hh = canon(hi, k);
    for (let y = PT; y < H; y++) if (isFinite(L[y])) { pl[2 * ax][y] = Math.min(pl[2 * ax][y], L[y]); pl[2 * ax + 1][y] = Math.max(pl[2 * ax + 1][y], Hh[y]); }
  });
  const pile = new Float32Array(H * 4).fill(-1);
  for (let y = PT; y < H; y++) {
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (let k = Math.max(PT, y - 60); k <= Math.min(H - 1, y + 60); k++) { a0 = Math.min(a0, pl[0][k]); a1 = Math.max(a1, pl[1][k]); b0 = Math.min(b0, pl[2][k]); b1 = Math.max(b1, pl[3][k]); }
    if (a1 < a0 && b1 < b0) continue;
    if (a1 < a0) { a0 = b0; a1 = b1; } if (b1 < b0) { b0 = a0; b1 = a1; }
    pile.set([(a0 + a1) / 2, (a1 - a0) / 2 + 16, (b0 + b1) / 2, (b1 - b0) / 2 + 16], y * 4);
  }
  /* how far inside each photograph's outline a pixel is (a box-blurred opacity): near its own outline a photograph
     hands over to the others, so its outline does not draw a line across the fabric between photographs */
  const interior = new Uint8Array(W * H * 4), R = 9;
  alphas.forEach((d, k) => {
    const a = new Float32Array(W * H), b = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) a[i] = d[i * 4 + 3] > 128 ? 1 : 0;
    for (let y = 0; y < H; y++) { let sum = 0; const o = y * W; for (let x = -R; x < W; x++) { if (x + R < W) sum += a[o + x + R]; if (x - R - 1 >= 0) sum -= a[o + x - R - 1]; if (x >= 0) b[o + x] = sum; } }
    for (let x = 0; x < W; x++) { let sum = 0; for (let y = -R; y < H; y++) { if (y + R < H) sum += b[(y + R) * W + x]; if (y - R - 1 >= 0) sum -= b[(y - R - 1) * W + x]; if (y >= 0) interior[(y * W + x) * 4 + k] = Math.round(255 * sum / ((2 * R + 1) * (2 * R + 1))); } }
  });
  /* nothing in any photograph reaches further from the axis than this on a row, at any angle */
  const reach = new Float32Array(H).fill(-1);
  alphas.forEach((d, k) => { const rr = new Float32Array(H).fill(NaN); for (let y = 0; y < H; y++) { const o = y * W * 4; let l = -1, r = -1; for (let x = 0; x < W; x++) if (d[o + x * 4 + 3] > 0) { l = x; break; } if (l < 0) continue; for (let x = W - 1; x >= l; x--) if (d[o + x * 4 + 3] > 0) { r = x; break; } rr[y] = Math.max(FX - l, r - FX) + 2; } const c = canon(rr, k); for (let y = 0; y < H; y++) if (isFinite(c[y])) reach[y] = Math.max(reach[y], c[y] + 2); });
  const enc = v => { const q = Math.max(0, Math.min(65535, Math.round((v + 2048) * 16))); return [q >> 8, q & 255]; };
  const hl = new Uint8Array(H * 8 * 4);
  for (let y = 0; y < H; y++) {
    const [cu, cv, A, Bf, Bb] = core.subarray(y * 5, y * 5 + 5);
    hl.set([...enc(cu), ...enc(A)], y * 4); hl.set([...enc(cv), ...enc(Bf)], (H + y) * 4); hl.set([...enc(Bb), ...enc(reach[y])], (2 * H + y) * 4);
    const [pu, pa, pv, pb] = pile.subarray(y * 4, y * 4 + 4);
    hl.set([...enc(pu), ...enc(pa)], (3 * H + y) * 4); hl.set([...enc(pv), ...enc(pb)], (4 * H + y) * 4);
    const al = isFinite(armL[0][y]), ar = isFinite(armR[0][y]), cvA = core[y * 5 + 1];
    hl.set([...enc(al ? armL[0][y] : 0), ...enc(al ? armL[1][y] : -1)], (5 * H + y) * 4); hl.set([...enc(ar ? armR[0][y] : 0), ...enc(ar ? armR[1][y] : -1)], (6 * H + y) * 4); hl.set([...enc(armHead[y]), ...enc(cvA)], (7 * H + y) * 4);
  }
  const vs = 'attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  /* flow between neighbouring photographs (measured offline, see tools/suit_flow.py): FLN samples per quarter turn,
     each tile FLT pixels, stored as 128 + offset / FLS in the red and green of an RGB picture */
  const FLN = opt.flow ? opt.flow.n : 1, FLS = (opt.flow ? opt.flow.s : 1).toFixed(4), FLT = opt.flow ? opt.flow.tile : [1, 1];
  const fs = `precision highp float;varying vec2 uv;
  uniform sampler2D p0,p1,p2,p3,hl,ib,fl;uniform float ang,hem,lag1,lag2,flare,tm,SV,ONLY;uniform vec4 FLI;uniform vec3 K0,K1,K2,K3,KC,KV;uniform vec4 SC;
  const float FN=${FLN}.,FS=${FLS},SELP=${(opt.selPow || 5).toFixed(2)};const vec2 FT=vec2(${FLT[0]}.,${FLT[1]}.);
  const float PI=3.14159265,W=${W}.0,H=${H}.0,FX=${FX.toFixed(1)},DIR=${DIR}.,PT=${PT}.,XF=${opt.crossfade ? 1 : 0}.,ARMA=${opt.armRows ? 1 : 0}.,ASEL=${opt.armSel ? opt.armSel.toFixed(1) : '0.'},FINS=${opt.fins === false ? 0 : 1}.,ARMC=${opt.armV ? opt.armV[0].toFixed(1) : '-9999.'},ARMR=${opt.armV ? opt.armV[1].toFixed(1) : '0.'};
  float dec(vec2 v){return (v.x*255.*256.+v.y*255.)/16.;}
  vec2 row(float y,float r){vec4 t=texture2D(hl,vec2((clamp(floor(y),0.,H-1.)+.5)/H,(r+.5)/8.));return vec2(dec(t.rg)-2048.,dec(t.ba)-2048.);}
  float warp(float y,vec3 F,vec3 T){return y<F.x?T.x+(y-F.x):y<F.y?T.x+(y-F.x)*(T.y-T.x)/(F.y-F.x):y<F.z?T.y+(y-F.y)*(T.z-T.y)/(F.z-F.y):T.z+(y-F.z)*(T.z-T.y)/(F.z-F.y);}
  vec3 knot(float k){return k<.5?K0:k<1.5?K1:k<2.5?K2:K3;}
  float scl(float k){return k<.5?SC.x:k<1.5?SC.y:k<2.5?SC.z:SC.w;}
  vec4 photo(sampler2D T,vec2 q){return texture2D(T,q/vec2(W,H))*step(0.,q.x)*step(q.x,W);}
  /* layer: 0 the dress (shell and fins), 1 the plastic-wrapped base. A photograph pixel of the other layer counts as empty here. */
  vec4 pileS;bool hasPile;float gS;
  bool isPile(vec4 c,float sx,float k){
   if(!hasPile)return false;
   float lo,hi;if(mod(k,2.)<.5){float sg=k<.5?1.:-1.;lo=sg>0.?pileS.x-pileS.y:-(pileS.x+pileS.y);hi=sg>0.?pileS.x+pileS.y:-(pileS.x-pileS.y);}
   else{float sg=(k<1.5?1.:-1.)*DIR;lo=sg>0.?pileS.z-pileS.w:-(pileS.z+pileS.w);hi=sg>0.?pileS.z+pileS.w:-(pileS.z-pileS.w);}
   if(sx<lo||sx>hi||c.a<.04)return false;
   vec3 rgb=c.rgb/c.a*255.;return !(rgb.r-rgb.b>14.&&(rgb.r+rgb.g+rgb.b)/3.>120.);}
  vec4 armS,gTo;float gCv;
  /* a sleeve: across the front its width from the front and back photographs; front to back its depth and place from the side photographs */
  vec2 armC(float u){return vec2(u,ARMC>-9000.?ARMC:gCv);}
  float gHd=1.,gOnArm=0.,gOnly=-1.,gNz=-1.,gLookConf=1.,gConf=1.,gCset=0.;vec4 gLookW,gW;
  vec2 armR(float r){return vec2(r,ARMR>0.?ARMR*gHd:r);}
  /* does the body or a sleeve stand between P and a photograph (direction dk)? Only where there are sleeves. */
  bool through(vec2 o,vec2 d,vec2 c,vec2 r){vec2 inv=1./r,oo=(o-c)*inv,dd=d*inv;float qa=dot(dd,dd),qb=2.*dot(oo,dd),qc=dot(oo,oo)-1.,disc=qb*qb-4.*qa*qc;
   return disc>0.&&(-qb+sqrt(disc))/(2.*qa)>0.&&qc>0.;}
  bool blocked(vec2 P,vec2 dk){if(armS.y<=1.&&armS.w<=1.)return false;vec2 o=P+dk*3.;
   if(through(o,dk,gTo.xy,gTo.zw))return true;
   if(armS.y>1.&&through(o,dk,armC(armS.x),armR(armS.y)))return true;
   if(armS.w>1.&&through(o,dk,armC(armS.z),armR(armS.w)))return true;return false;}
  /* one photograph's view of a point P (shell coordinates); fin: 0 on a shell, 1 front/back fin, 2 side fin */
  void take(sampler2D T,float k,vec2 P,vec2 n,float y,float th,float fin,float layer,out vec4 col,out float w){
   col=vec4(0.);w=0.;
   if(layer<.5&&gOnly>-.5&&abs(k-gOnly)>.5)return;
   float tk=k*PI*.5*DIR,ck=cos(tk),sk=sin(tk);
   float c=cos(th-tk);                                            /* how close the view is to this photograph */
   if(layer>.5){if(k>.5)return;w=1.;}             /* the stand and its base stay still, as in the front photograph */
   else{
    if(c<=0.)return;
    if(fin>0.){if(abs(fin-1.-mod(k,2.))>.5)return;w=XF>0.?c*c:pow(c,1.5);}  /* a fin is seen by the two photographs it faces */
    else{float nz=dot(n,vec2(-sk,ck));if(nz<-.02)return;if(c<.999&&blocked(P,vec2(-sk,ck)))return;gNz=nz;
     if(gOnArm>.5&&ASEL>0.){w=pow(c,ASEL)*(smoothstep(-.02,.3,nz)+.001);}else
     /* crossfade: each of the two nearest photographs paints everything it sees, and the two pictures dissolve as the view turns */
     w=XF>0.?c*c*(.02+smoothstep(-.02,.25,nz)):pow(c,1.5)*(pow(max(nz,0.),SELP)+.0005);}
   }
   float sx=layer>.5?gS:dot(P,vec2(ck,sk));vec2 q=vec2(FX+scl(k)*sx,warp(y,KC,knot(k)));col=photo(T,q);
   if(isPile(col,sx,k)!=(layer>.5))col=vec4(0.);
   ${opt.level ? `if(layer<.5){
    // Fade out the unmatched side-view tip around the shared satin hem.
    // The front photograph underneath still owns the stand.
    float between=abs(sin(2.*ang));
    float hemEnd=KC.z+mix(34.,11.,between);
    float grey=dot(col.rgb,vec3(.299,.587,.114))/max(col.a,.001);
    float cloth=smoothstep(.19,.38,grey);
    col*=mix(1.,cloth,smoothstep(KC.z-24.,KC.z-5.,y));
    col*=1.-between*smoothstep(hemEnd-4.,hemEnd+4.,y);
   }` : ''}
   float inner=dot(texture2D(ib,q/vec2(W,H)),vec4(k<.5?1.:0.,abs(k-1.)<.5?1.:0.,abs(k-2.)<.5?1.:0.,k>2.5?1.:0.));
   w*=.03+.97*smoothstep(.45,.95,inner);}
  /* colour is the weighted mean of what the photographs saw; coverage leans towards the more solid of the photographs
     that matter, so an outline of one photograph does not cut a line through the other's fabric */
  vec4 look(vec2 P,vec2 n,float y,float th,float fin,float layer){
   vec4 c0,c1,c2,c3;float w0,w1,w2,w3;gNz=fin>0.||layer>.5?1.:-1.;
   take(p0,0.,P,n,y,th,fin,layer,c0,w0);take(p1,1.,P,n,y,th,fin,layer,c1,w1);take(p2,2.,P,n,y,th,fin,layer,c2,w2);take(p3,3.,P,n,y,th,fin,layer,c3,w3);
   float ws=w0+w1+w2+w3;gLookConf=ws>0.?smoothstep(-.02,.35,gNz):0.;gLookW=ws>0.?vec4(w0,w1,w2,w3)/ws:vec4(0.);if(ws<=0.)return vec4(0.);
   vec4 m=(w0*c0+w1*c1+w2*c2+w3*c3)/ws;
   float wm=max(max(w0,w1),max(w2,w3))*.3;
   float am=max(max(w0>=wm?c0.a:0.,w1>=wm?c1.a:0.),max(w2>=wm?c2.a:0.,w3>=wm?c3.a:0.));
   float a=mix(m.a,am,.6);
   if(ARMA>0.&&gOnArm>.5){float wq=max(max(w0,w1),max(w2,w3))*.02;a=max(a,max(max(w0>wq?c0.a:0.,w1>wq?c1.a:0.),max(w2>wq?c2.a:0.,w3>wq?c3.a:0.)));}
   ${opt.tint ? 'if(m.a>1e-4){float L=dot(m.rgb/m.a,vec3(.33));vec3 tc=(w0*vec3(1.,.2,.2)+w1*vec3(.2,1.,.2)+w2*vec3(.2,.3,1.)+w3*vec3(1.,1.,.1))/ws;if(fin>0.)tc=mix(tc,vec3(1.,0.,1.),.5);return vec4(tc*(.35+.65*L)*a,a);}' : ''}
   return m.a>1e-4?vec4(m.rgb/m.a*a,a):vec4(0.);}
  bool hitE(vec2 o,vec2 dv,vec2 c,vec2 r,out float t){vec2 inv=1./r,oo=(o-c)*inv,dd=dv*inv;
   float qa=dot(dd,dd),qb=2.*dot(oo,dd),qc=dot(oo,oo)-1.,disc=qb*qb-4.*qa*qc;if(disc<0.)return false;t=(-qb+sqrt(disc))/(2.*qa);return true;}
  float inside(vec2 P,vec2 c,float A,float Bf,float Bb){vec2 q=(P-c)/vec2(A,P.y>=c.y?Bf:Bb);float e=dot(q,q);
   if(armS.y>1.){vec2 q2=(P-armC(armS.x))/armR(armS.y);e=min(e,dot(q2,q2));}if(armS.w>1.){vec2 q2=(P-armC(armS.z))/armR(armS.w);e=min(e,dot(q2,q2));}return e;}
  vec4 render(vec2 U2){float x=U2.x*W,y=warp(U2.y*H,KV,KC),s=(x-FX)/SV;
   vec2 r0=row(y,0.),r1=row(y,1.),r2=row(y,2.);
   float cu=r0.x,A=r0.y,cv=r1.x,Bf=r1.y,Bb=r2.x;
   if(abs(s)>r2.y)return vec4(0.);
   pileS=vec4(row(y,3.),row(y,4.));hasPile=y>=PT&&pileS.y>0.;
   if(A<=0.)return vec4(0.);
   vec2 C=vec2(cu,cv);
   /* below the hem the wax and lace trail the turn a little, more the further they hang */
   float d=clamp((y-hem)/380.,0.,1.3),p=pow(d,1.4);
   float th=ang+mix(lag1,lag2,clamp(d,0.,1.))*p*.9;
   vec2 a=vec2(cos(th),sin(th)),dv=vec2(-sin(th),cos(th));
   vec2 o=s*a;gS=s;
   /* surfaces along the ray: the shell, the front/back fin and the side fin (fins only outside the shell), and the base */
   float tc=-1e9,tv=-1e9,tu=-1e9,tp=-1e9,t;vec2 Pc,nc,Pp;
   if(hitE(o,dv,C,vec2(A,Bf),t)){vec2 q=o+t*dv;if(q.y>=cv){tc=t;Pc=q;}}
   if(hitE(o,dv,C,vec2(A,Bb),t)){vec2 q=o+t*dv;if(q.y<cv&&t>tc){tc=t;Pc=q;}}
   if(tc>-1e8)nc=normalize((Pc-C)/(Pc.y>=cv?vec2(A*A,Bf*Bf):vec2(A*A,Bb*Bb)));
   /* sleeves: round tubes beside the body */
   vec2 aL=row(y,5.),aR=row(y,6.);float hd=row(y,7.).x;aL.y*=hd;aR.y*=hd;gHd=hd;armS=vec4(aL,aR);gCv=cv;gTo=vec4(cu,cv,A,.5*(Bf+Bb));vec2 CL=armC(aL.x),CR=armC(aR.x),RL=armR(aL.y),RR=armR(aR.y);
   float onA=0.;
   if(aL.y>1.&&hitE(o,dv,CL,RL,t)&&t>tc){tc=t;Pc=o+t*dv;nc=normalize((Pc-CL)/(RL*RL));onA=1.;}
   if(aR.y>1.&&hitE(o,dv,CR,RR,t)&&t>tc){tc=t;Pc=o+t*dv;nc=normalize((Pc-CR)/(RR*RR));onA=1.;}
   if(FINS>0.&&abs(dv.y)>1e-3){t=(cv-o.y)/dv.y;if(inside(o+t*dv,C,A,Bf,Bb)>1.)tv=t;}
   if(FINS>0.&&abs(dv.x)>1e-3){t=(cu-o.x)/dv.x;if(inside(o+t*dv,C,A,Bf,Bb)>1.)tu=t;}
   if(hasPile&&hitE(o,dv,pileS.xz,pileS.yw,t)){tp=t;Pp=o+t*dv;}
   vec4 col=vec4(0.);
   for(int i=0;i<4;i++){
    float best=-1e8,which=-1.;
    if(tc>best){best=tc;which=0.;} if(tv>best){best=tv;which=1.;} if(tu>best){best=tu;which=2.;} if(tp>best){best=tp;which=3.;}
    if(which<0.||col.a>.996)break;
    vec4 c;
    if(which<.5){gOnArm=onA;c=look(Pc*(1.+.5*flare*p),nc,y,th,0.,0.);gOnArm=0.;tc=-1e9;}
    /* a fin in front of the shell that reaches only a little past it is the outline of one photograph, not a
       part of the dress standing off it: it fades so the shell shows through */
    else if(which<1.5){vec2 q=o+tv*dv;c=look(q,vec2(0.),y,th,1.,0.);if(ARMA>0.&&((armS.y>1.&&q.x<armS.x)||(armS.w>1.&&q.x>armS.z)))c=vec4(0.);if(tc>-1e8&&tv>tc)c*=smoothstep(6.,28.,abs(q.x-cu)-A);tv=-1e9;}
    else if(which<2.5){vec2 q=o+tu*dv;c=look(q,vec2(0.),y,th,2.,0.);if(tc>-1e8&&tu>tc)c*=smoothstep(6.,28.,q.y>cv?q.y-cv-Bf:cv-q.y-Bb);tu=-1e9;}
    else{c=look(Pp,normalize((Pp-pileS.xz)/(pileS.yw*pileS.yw)),y,th,0.,1.);tp=-1e9;}
    if(gCset<.5&&(which<.5||which>2.5||c.a>.02)){gConf=gLookConf;gW=which>2.5?vec4(0.):gLookW;gCset=1.;}
    col+=c*(1.-col.a);
   }
   return col;}
  /* between two photographs: each is drawn with its own picture, moved along the measured flow so the same fold, seam and
     hem of both meet (pixel alignment), and the two dissolve evenly as the view turns */
  vec2 flowTile(float row,float j,vec2 q){q=clamp(q,.5/FT,1.-.5/FT);
   vec2 t=texture2D(fl,vec2((j-1.+q.x)/FN,(row+q.y)/8.)).rg;return (t*255.-128.)*FS;}
  vec2 flowBoth(float row,vec2 q){float jf=FLI.y*(FN+1.),j0=clamp(floor(jf),1.,FN),j1=clamp(j0+1.,1.,FN),wj=clamp(jf-j0,0.,1.);
   return mix(flowTile(row,j0,q),flowTile(row,j1,q),wj)/vec2(W,H);}
  vec4 pick(float k){return vec4(k<.5?1.:0.,abs(k-1.)<.5?1.:0.,abs(k-2.)<.5?1.:0.,k>2.5?1.:0.);}
  void main(){
   if(FLI.z<.5){gOnly=ONLY;gl_FragColor=render(uv);return;}
   /* the usual picture, and how much of it each of the two neighbouring photographs paints */
   float kA=FLI.x,kB=mod(FLI.x+1.,4.);
   gOnly=-1.;gCset=0.;gW=vec4(0.);vec4 base=render(uv);
   float wA=dot(gW,pick(kA)),wB=dot(gW,pick(kB)),sw=wA+wB;
   if(sw<1e-3||wA<.01*sw||wB<.01*sw){gl_FragColor=base;return;}
   wA/=sw;wB/=sw;
   /* where both paint, each picture moves towards the other along the measured flow (floating textures): the same
      fold, seam and hem of the two photographs meet, so the hand-over from one to the other is smooth and in register */
   vec2 fab=flowBoth(FLI.x*2.,uv),fba=flowBoth(FLI.x*2.+1.,uv);
   // At the shoulder and lapel, a newly exposed edge has no matching
   // pixels in the other view. Reject inconsistent motion on that edge.
   vec2 size=vec2(W,H);
   float errorA=length((fab+flowBoth(FLI.x*2.+1.,uv+fab))*size);
   float errorB=length((fba+flowBoth(FLI.x*2.,uv+fba))*size);
   float interior=smoothstep(.015,.20,min(wA,wB));
   float reliable=interior*(1.-smoothstep(2.,13.,max(errorA,errorB)));
   float limit=mix(8.,20.,smoothstep(KC.x+440.,KC.y,uv.y*H));
   fab*=min(1.,limit/max(.01,length(fab*size)))*reliable;
   fba*=min(1.,limit/max(.01,length(fba*size)))*reliable;
   gOnly=kA;gCset=0.;gConf=0.;vec4 a=render(uv-wB*fab);float ca=gConf;
   gOnly=kB;gCset=0.;gConf=0.;vec4 b=render(uv-wA*fba);float cb=gConf;
   float wa=wA*(ca+1e-3),wb=wB*(cb+1e-3),ws=wa+wb;
   vec4 m=(wa*a+wb*b)/ws;float wm=max(wa,wb)*.3,am=max(wa>=wm?a.a:0.,wb>=wm?b.a:0.),al=mix(m.a,am,.6);
   // Keep the skirt cut and stand on the unwarped coverage. Flow can
   // register fabric detail without pulling the cut-out past its edge.
   float safe=smoothstep(.65,.98,min(base.a,min(a.a,b.a)));
   float hemBand=smoothstep(KC.z-115.,KC.z-26.,uv.y*H);
   float useFlow=reliable*mix(.35+.65*safe,safe,hemBand);
   vec4 registered=m.a>1e-4?vec4(m.rgb/m.a*al,al):base;
   gl_FragColor=mix(base,registered,useFlow);
   ${opt.flowDbg === 3 ? 'gl_FragColor=vec4(wA,wB,0.,1.);' : opt.flowDbg === 4 ? 'gl_FragColor=vec4(.5+fab*vec2(W,H)/80.,0.,1.);' : ''}}`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr);
  const U = k => gl.getUniformLocation(pr, k);
  const tex = (src, w, h, data) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, data ? gl.NEAREST : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, data ? gl.NEAREST : gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !data);
    if (data) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    return t; };
  const pT = imgs.map(im => tex(im)), hT = tex(null, H, 8, hl), iT = tex(null, W, H, interior);
  ['p0', 'p1', 'p2', 'p3', 'hl', 'ib', 'fl'].forEach((k, i) => gl.uniform1i(U(k), i));
  let fT = tex(null, 1, 1, new Uint8Array([128, 128, 128, 255])), flowOn = false;
  if (opt.flow) { const fi = new Image(); fi.onload = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, fi); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.BROWSER_DEFAULT_WEBGL);
      fT = t; flowOn = true; canvas.dataset.flow = 'on'; if (draw.last) draw(...draw.last); };
    fi.src = opt.flow.src; }
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const lp = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
  const size = () => { const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2); const h = Math.min(H, Math.round(r.height * dpr)); const w = Math.round(h * W / H); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } gl.viewport(0, 0, canvas.width, canvas.height); };
  const draw = (f, ph = {}) => {
    draw.last = [f, ph]; size();
    const ff = ((f % 4) + 4) % 4, i0 = Math.floor(ff) % 4, i1 = (i0 + 1) % 4, e = .5 - .5 * Math.cos(Math.PI * (ff - Math.floor(ff)));
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.BLEND);
    gl.useProgram(pr);
    for (let k = 0; k < 4; k++) { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, pT[k]); }
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, hT);
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, iT);
    gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, fT);
    const u = (k, v) => gl.uniform1f(U(k), v);
    /* canvas._only (0-3) draws a single photograph's projection, for measuring the flow */
    const only = canvas._only >= 0 ? canvas._only : -1, fr = ff - Math.floor(ff);
    u('ONLY', only); gl.uniform4f(U('FLI'), i0, fr, flowOn && only < 0 && fr > 1e-4 ? 1 : 0, fr * fr * (3 - 2 * fr));
    u('ang', DIR * ff * Math.PI / 2); u('hem', FRINGE ? hems[i0] + (hems[i1] - hems[i0]) * e : 1e5);
    const kv = opt.fixedScale || opt.level ? knC : [0, 1, 2].map(i => kn[i0][i] + (kn[i1][i] - kn[i0][i]) * e);
    [kn[0], kn[1], kn[2], kn[3], knC, kv].forEach((m, i) => gl.uniform3f(U(['K0', 'K1', 'K2', 'K3', 'KC', 'KV'][i]), m[0], m[1], m[2]));
    gl.uniform4f(U('SC'), sc[0], sc[1], sc[2], sc[3]); u('SV', opt.fixedScale || opt.level ? 1 : sc[i0] + (sc[i1] - sc[i0]) * e);
    u('lag1', ph.lag1 || 0); u('lag2', ph.lag2 || 0); u('flare', ph.flare || 0); u('tm', ph.time || 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  draw.physics = FRINGE; draw.photoAngles = true; canvas.dataset.renderer = 'photo-projection';
  return draw;
}

function turnGL3(canvas, imgs, low, lowAng, garm, opt = {}) {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: true });
  if (!gl) return null;
  const n = imgs.length, m = low.length, W = imgs[0].naturalWidth, H = imgs[0].naturalHeight;
  if (n !== 4 || !garm || garm.length !== 4) return null;
  garm = dressBodiceMasks(imgs, garm);
  const LOWER = !!opt.lowerOnly;   /* only the lace below the hem and the wax threads (the garment is drawn by another layer) */
  const registered = registerDressViews(imgs, garm, low, lowAng);
  if (registered) [imgs,garm,low] = registered;
  const all = imgs.concat(low, garm);
  if (all.some(im => !im || im.naturalWidth !== W || im.naturalHeight !== H)) return null;
  const spans = imgs.concat(low).map(turnSpans); if (spans.some(s => !s)) return null;
  const STEP = Math.PI / 2, FX = 549.5, ROWS = n + m + 4, TR = n + m;
  // Trace each photographed neckline, including the high shoulder.
  const fabricEdges = garm.map((im) => {
    const c = document.createElement('canvas'); c.width = W; c.height = 540;
    const cx = c.getContext('2d', { willReadFrequently: true });
    cx.drawImage(im, 0, 0);
    const alpha = cx.getImageData(0, 0, W, c.height).data;
    const floor = 210;
    const edges = new Float32Array(W);
    for (let x = 0; x < W; x++) {
      let run = 0;
      for (let y = floor; y < c.height; y++) {
        run = alpha[(y * W + x) * 4 + 3] > 170 ? run + 1 : 0;
        if (run === 10) { edges[x] = y - 9; break; }
      }
    }
    return edges.map((value, x) => {
      let total = 0, count = 0;
      for (let i = Math.max(0, x - 5); i <= Math.min(W - 1, x + 5); i++) {
        if (edges[i]) { total += edges[i]; count++; }
      }
      return count ? total / count : value;
    });
  });
  /* ---- garment shell: per-row ellipse (centre cu,cv; half-axes A,B) covering all four outlines ---- */
  const hu0 = new Float32Array(H), hu1 = new Float32Array(H), hv0 = new Float32Array(H), hv1 = new Float32Array(H);
  for (let y = 0; y < H; y++) {
    const s0 = spans[0], s1 = spans[1], s2 = spans[2], s3 = spans[3];
    hu0[y] = Math.min(s0.L[y] - FX, FX - s2.R[y]); hu1[y] = Math.max(s0.R[y] - FX, FX - s2.L[y]);
    hv0[y] = Math.min(s1.L[y] - FX, FX - s3.R[y]); hv1[y] = Math.max(s1.R[y] - FX, FX - s3.L[y]);
  }
  const grow = (A, r, sgn) => { const o = new Float32Array(H); for (let y = 0; y < H; y++) { let v = A[y]; for (let k = Math.max(0, y - r); k <= Math.min(H - 1, y + r); k++) v = sgn > 0 ? Math.max(v, A[k]) : Math.min(v, A[k]); o[y] = v; } return o; };
  const gau = (A, sg) => { const r = Math.ceil(sg * 3), o = new Float32Array(H); for (let y = 0; y < H; y++) { let s = 0, w = 0; for (let k = -r; k <= r; k++) { const q = Math.min(H - 1, Math.max(0, y + k)), g = Math.exp(-k * k / (2 * sg * sg)); s += A[q] * g; w += g; } o[y] = s / w; } return o; };
  const U0 = gau(grow(hu0, 10, -1), 5), U1 = gau(grow(hu1, 10, 1), 5), V0 = gau(grow(hv0, 10, -1), 5), V1 = gau(grow(hv1, 10, 1), 5);
  const hull = y => { const q = Math.min(H - 1, Math.max(0, Math.round(y))); return { cu: (U0[q] + U1[q]) / 2, A: Math.max(4, (U1[q] - U0[q]) / 2 + 4), cv: (V0[q] + V1[q]) / 2, B: Math.max(4, (V1[q] - V0[q]) / 2 + 4) }; };
  const hemAt = th => { /* hem height seen from rotation th (radians), interpolated between the four views */
    const f = ((th / STEP) % 4 + 4) % 4, i0 = Math.floor(f) % 4, i1 = (i0 + 1) % 4, t = f - Math.floor(f), e = .5 - .5 * Math.cos(Math.PI * t);
    return spans[i0].hem + (spans[i1].hem - spans[i0].hem) * e; };

  const vs = 'attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const fs = `precision highp float;varying vec2 uv;
  uniform sampler2D g0,g1,g2,g3,tC,tD,hl,sp;
  uniform float ang,t,rA,rB,hA,hB,t2,rC,rD,hC,hD,st2,lag1,lag2,flare,tm;
  const float PI=3.14159265,W=${W}.0,H=${H}.0,FX=${FX},VB=-58.;
  ${formProfile()}
  vec3 rad(float y){if(y<140.)return vec3(43.);return prof(y);}
  float hsh(vec3 p){return fract(sin(dot(floor(p),vec3(12.9898,78.233,37.719)))*43758.5453);}
  float dec(vec2 v){return (v.x*255.*256.+v.y*255.)/16.;}
  vec4 hull(float y){vec4 a=texture2D(hl,vec2((clamp(y,0.,H-1.)+.5)/H,.25)),b=texture2D(hl,vec2((clamp(y,0.,H-1.)+.5)/H,.75));
   return vec4(dec(a.rg)-2048.,dec(a.ba),dec(b.rg)-2048.,dec(b.ba));}
  vec2 span(float row,float y){vec4 v=texture2D(sp,vec2((clamp(y,0.,H-1.)+.5)/H,(row+.5)/${ROWS}.0));return vec2(dec(v.rg),dec(v.ba));}
  /* one photo's contribution to a shell point (u,v): projected straight into that photo */
  void take(sampler2D T,float k,float u,float v,float y,vec2 gn,vec4 h,inout vec4 acc,inout float wsum){
   float tk=k*PI*.5,ck=cos(tk),sk=sin(tk);
   float nzk=-gn.x*sk+gn.y*ck;                                          /* how squarely this photo saw the surface */
   float vis=smoothstep(.04,.55,nzk);
   float d=ang-tk;d=d-2.*PI*floor((d+PI)/(2.*PI));
   float w=pow(max(nzk,0.),4.)*(.65+.35*max(cos(d),0.))*vis;
   vec2 limits=span(k,y);
   float axis=abs(ck)>.5?h.y:h.w;
   float center=h.x*ck+h.z*sk;
   float sx=mix(limits.x,limits.y,clamp(.5+.5*(u*ck+v*sk-center)/max(axis,1.),0.,1.));
   vec2 coord=vec2(sx/W,y/H);
   float hemCoverage=1.,rimRepair=0.;
   if(y>min(hA,hB)-140.){
    vec4 trace=texture2D(sp,vec2((clamp(sx,0.,W-1.)+.5)/H,(${TR}.0+k+.5)/${ROWS}.0));
    float bottom=dec(trace.ba);
    if(bottom>0.){
     hemCoverage=1.-smoothstep(bottom-3.,bottom+1.,y);
     coord.y=min(y,bottom-4.)/H;
     rimRepair=smoothstep(bottom-115.,bottom-26.,y);
    }
   }
   vec4 c=texture2D(T,coord);
   c.a*=hemCoverage;
   if(rimRepair>0.){
    vec4 cloth=texture2D(T,coord-vec2(0.,76./H));
    float pale=(1.-smoothstep(.038,.108,c.r-c.b))*smoothstep(.52,.73,c.g);
    // Retain the fine lace relief but bring the broad pale backing
    // into the same fabric colour as the adjoining skirt panel.
    float detail=dot(c.rgb-texture2D(T,coord+vec2(4./W,-5./H)).rgb,vec3(.30,.59,.11));
    c.rgb=mix(c.rgb,cloth.rgb+clamp(detail,-.09,.09),rimRepair*pale*cloth.a*.86);
   }
   // Broad luminance changes follow the photographed folds. Keep lace detail in the original texture.
   vec3 lum=vec3(.299,.587,.114);
   float dark=dot(c.rgb,lum);
   vec4 side=texture2D(T,coord+vec2(6./W,-4./H));
   float slope=(dot(side.rgb,lum)-dark)*side.a;
   c.rgb*=1.+clamp(slope*sin(d)*.7,-.085,.085);
   float coolEdge=smoothstep(.012,.08,c.b-c.r)*smoothstep(hA-145.,hA-40.,y);
   c.a*=1.-coolEdge;
   float coverage=smoothstep(.015,.65,c.a);
   acc+=vec4(c.rgb,1.)*w*c.a;
   wsum+=w*mix(.065,1.,coverage);
  }
  vec4 garment(float x,float y,float face){
   vec4 h=hull(y);float cu=h.x,A=max(h.y,2.),cv=h.z,B=max(h.w,2.);
   float c=cos(ang),s=sin(ang),xq=x-FX-(cu*c+cv*s);
   float sil=sqrt(A*A*c*c+B*B*s*s),cov=clamp(sil-abs(xq)+.5,0.,1.);
   if(cov<=0.)return vec4(0.);
   float qa=s*s/(A*A)+c*c/(B*B),qb=2.*xq*(-c*s/(A*A)+s*c/(B*B)),qc=xq*xq*(c*c/(A*A)+s*s/(B*B))-1.;
   float zq=(-qb+face*sqrt(max(qb*qb-4.*qa*qc,0.)))/(2.*qa);
   float lu=xq*c-zq*s,lv=xq*s+zq*c,u=cu+lu,v=cv+lv;
   vec2 gn=normalize(vec2(lu/(A*A),lv/(B*B)));
   vec4 acc=vec4(0.);float ws=0.;
   take(g0,0.,u,v,y,gn,h,acc,ws);take(g1,1.,u,v,y,gn,h,acc,ws);take(g2,2.,u,v,y,gn,h,acc,ws);take(g3,3.,u,v,y,gn,h,acc,ws);
   float a=acc.a/max(ws,1e-6);
   return vec4(acc.rgb/max(acc.a,1e-6),min(a,1.)*cov);}
  vec4 dressForm(float x,float y){
   if(y<128.||y>540.)return vec4(0.);
   vec3 P=rad(y),P0=rad(y-1.),P1=rad(y+1.);
   float A=P.x,B=(P.y+P.z)*.5,vc=(P.y-P.z)*.5,dA=(P1.x-P0.x)*.5,dB=(P1.y+P1.z-P0.y-P0.z)*.25,dvc=(P1.y-P1.z-P0.y+P0.z)*.25;
   float c=cos(ang),s=sin(ang),xp=x-FX;
   float xq=xp-vc*s,sil=sqrt(A*A*c*c+B*B*s*s),cov=clamp(sil-abs(xq)+.5,0.,1.);
   if(cov<=0.)return vec4(0.);
   float qa=s*s/(A*A)+c*c/(B*B),qb=2.*xq*(-c*s/(A*A)+s*c/(B*B)),qc=xq*xq*(c*c/(A*A)+s*s/(B*B))-1.;
   float zq=(-qb+sqrt(max(qb*qb-4.*qa*qc,0.)))/(2.*qa);
   float u=xq*c-zq*s,w=xq*s+zq*c,v=w+vc;
   vec3 g=vec3(2.*u/(A*A),-2.*u*u*dA/(A*A*A)-2.*w*w*dB/(B*B*B)-2.*w*dvc/(B*B),2.*w/(B*B));
   vec3 nrm=normalize(vec3(g.x*c+g.z*s,g.y,-g.x*s+g.z*c));
   vec3 L=normalize(vec3(-.35,-.6,.75));
   float dif=max(dot(nrm,L),0.),spec=pow(max(dot(reflect(-L,nrm),vec3(0.,0.,1.)),0.),14.);
   vec3 base=vec3(.90,.875,.84);
   float tex=(hsh(vec3(u,y,v)*.9)-.5)*.028+(hsh(vec3(u,y,v)*.22)-.5)*.02;
   vec3 col=base*(.50+.52*dif)*(.86+.14*max(nrm.z,0.))+.03*spec+tex;
   if(y<140.)col*=.93-.10*exp(-pow((y-128.5)/1.2,2.))-.12*exp(-pow((y-139.5)/1.1,2.));
   float pd=length(vec2((v-VB)/46.,(y-302.)/68.));
   vec2 gq=normalize(g.xz);
   /* arm plates only where the side of the form faces the viewer (no grey cap at the front and back) */
   float side=smoothstep(.72,.9,abs(gq.x))*smoothstep(.18,.5,nrm.z);
   float pl=side*(1.-smoothstep(.80,1.04,pd));
   float sd=min(min(abs(u),abs(abs(u)-.42*A)),abs(abs(u)-.98*A)*3.);
   col*=1.-.07*smoothstep(1.6,.3,sd/max(.2,abs(nrm.z)+.25))*smoothstep(190.,215.,y)*(1.-side);
   col=mix(col,col*vec3(.955,.95,.945),pl);
   col*=1.-.016*side*exp(-pow((pd-1.)*15.,2.));
   float a=cov*(1.-smoothstep(470.,530.,y));
   return vec4(col*a,a);}
  vec4 pair(sampler2D X,sampler2D Y,float rX,float rY,float x,float y,float co,float ro,float stp,float tt,float du){
   vec2 a=span(rX,y),b=span(rY,y);
   float cA=(a.x+a.y)*.5,ra=max((a.y-a.x)*.5,1.),cB=(b.x+b.y)*.5,rb=max((b.y-b.x)*.5,1.);
   float s=(x-co)/ro,sc=clamp(s,-1.,1.),res=(s-sc)*ro;bool o=abs(res)>.001;
   float th=asin(sc)+du-tt*stp,uA=th,uB=th+stp;
   float xA=o?cA+ra*sign(res)+res*ra/ro:cA+ra*sin(clamp(uA,-PI*.5,PI*.5));
   float xB=o?cB+rb*sign(res)+res*rb/ro:cB+rb*sin(clamp(uB,-PI*.5,PI*.5));
   float wA=(o?.3:(abs(uA)<=PI*.5+.001?cos(uA)*cos(uA)+1e-4:0.))*(1.-tt);
   float wB=(o?.3:(abs(uB)<=PI*.5+.001?cos(uB)*cos(uB)+1e-4:0.))*tt;
   vec4 A=texture2D(X,vec2(xA/W,y/H)),B=texture2D(Y,vec2(xB/W,y/H));
   float den=wA*A.a+wB*B.a;
   return vec4((wA*A.rgb*A.a+wB*B.rgb*B.a)/max(den,1e-6),den/max(wA+wB,1e-6));}
  vec4 capView(float k,vec2 q){
   if(k<.5)return texture2D(g0,q);
   if(k<1.5)return texture2D(g1,q);
   if(k<2.5)return texture2D(g2,q);
   return texture2D(g3,q);
  }
  vec4 over(vec4 front,vec4 back){return front+back*(1.-front.a);}
  void main(){float y=uv.y*H,x=uv.x*W;
   /* garment layer: the two nearest photographs, each mapped round its own outline (keeps folds registered best) */
   vec2 sa=span(rA,y),sb=span(rB,y);float e=.5-.5*cos(PI*t);
   float Lo=mix(sa.x,sb.x,e),Ro=mix(sa.y,sb.y,e),co=(Lo+Ro)*.5,ro=max((Ro-Lo)*.5,1.);
   float hem=mix(hA,hB,t);
   // The bodice and shoulder use the common mesh pass. The ray shader
   // supplies only the form, the photographed cap, and the lower skirt.
   vec4 col=${opt.noForm ? 'vec4(0.)' : 'dressForm(x,y)'};
   if(${LOWER ? 'false' : 'true'}&&y<165.){
    vec2 q=vec2(x/W,y/H);
    vec4 a=capView(rA,q),b=capView(rB,q);
    vec4 cap=mix(vec4(a.rgb*a.a,a.a),vec4(b.rgb*b.a,b.a),e);
    col=over(cap,col);
   }
   if(${LOWER ? 'false' : 'true'}&&y>518.){
    vec4 skirt=garment(x,y,1.);
    float alpha=skirt.a*smoothstep(518.,552.,y);
    col=over(vec4(skirt.rgb*alpha,alpha),col);
   }
   float kL=smoothstep(hem-150.,hem-110.,y);                  /* lace starts tucked up behind the skirt, so no gap can open */
   if(kL>0.){
    float d=clamp((y-hem)/460.,0.,1.3),p=pow(d,1.45);
    float g=asin(clamp((x-co)/ro,-1.,1.))-ang;
    float nz=.6*sin(g*9.+1.3)+.4*sin(g*23.+4.1);
    /* lace panels are heavier and shorter than the wax threads: a calmer swing */
    float du=.6*mix(lag1,lag2,.5+.5*nz)*p+.008*sin(tm*1.6+g*7.)*p;
    float fl=1.+.6*flare*p*(.85+.15*nz);
    float yl=y+(y-hem)*.55*(fl-1.);
    vec4 lo=pair(tC,tD,rC,rD,x,yl,co,ro*fl,st2,t2,du);
    /* lace stays a trim near the hem: long panels from different photos would cross-fade into ghosts while turning */
    // Some fringe cutouts contain cool studio pixels between the warm
    // lace threads. Remove their coverage before premultiplied blending.
    float spill=smoothstep(.008,.075,lo.b-lo.r);
    float la=lo.a*(1.-spill)*kL*(1.-smoothstep(hem+120.,hem+230.,y));
    // Keep the lace roots within the rotating hem until the free ends
    // emerge. The lace cameras and garment cameras have different widths.
    vec4 seat=hull(min(y,hem-8.));
    float halfWidth=length(vec2(seat.y*cos(ang),seat.w*sin(ang)));
    float rim=halfWidth-abs(x-FX-seat.x*cos(ang)-seat.z*sin(ang));
    la*=mix(smoothstep(1.,9.,rim),1.,smoothstep(hem-5.,hem+48.,y));
    col+=vec4(lo.rgb*la,la)*(1.-col.a);}
   gl_FragColor=col;}`;
  /* strands: screen-space quads, premultiplied colour, q = position across the strand (or inside a drop) */
  const svs = 'attribute vec2 p;attribute vec4 c;attribute vec2 q;varying vec4 vc;varying vec2 vq;void main(){vc=c;vq=q;gl_Position=vec4(p,0.,1.);}';
  const sfs = 'precision mediump float;varying vec4 vc;varying vec2 vq;void main(){float r=length(vq);float a=1.-smoothstep(.55,1.,r);float sh=1.-.28*vq.x*vq.x;gl_FragColor=vec4(vc.rgb*sh,1.)*vc.a*a;}';
  const sh = (ty, src) => { const o = gl.createShader(ty); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const prog = (a, b) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, a)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, b)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
  const pr = prog(vs, fs), ps = prog(svs, sfs);
  // Tessellate the shoulder strap and the hanging folds in object space.
  // Each strip uses a curved cross-section and is lit from its mesh normals.
  const clothVertices = [];
  function addCloth(sample, rows, columns) {
    const grid = Array.from({ length: rows + 1 }, (_, j) =>
      Array.from({ length: columns + 1 }, (_, i) => sample(j / rows, i / columns)));
    const vertices = grid.map((row, j) => row.map((vertex, i) => {
      const left = row[Math.max(0, i - 1)], right = row[Math.min(columns, i + 1)];
      const before = grid[Math.max(0, j - 1)][i], after = grid[Math.min(rows, j + 1)][i];
      const [ux, uy, uz] = right.slice(0, 3).map((v, axis) => v - left[axis]);
      const [vx, vy, vz] = after.slice(0, 3).map((v, axis) => v - before[axis]);
      const normal = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      const length = Math.hypot(...normal) || 1;
      return vertex.concat(normal.map(n => n / length));
    }));
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < columns; i++) {
        const a = vertices[j][i], b = vertices[j][i + 1];
        const c = vertices[j + 1][i], d = vertices[j + 1][i + 1];
        clothVertices.push(...a, ...c, ...b, ...b, ...c, ...d);
      }
    }
  }
  const ease = t => t * t * (3 - 2 * t);
  function clothPoint(y, angle, lift) {
    const h = hull(y);
    const waist = ease(Math.min(1, Math.max(0, (y - 449) / 115)));
    const gather = waist * (5 * Math.cos(6 * angle + y * .014) + 3 * Math.cos(11 * angle - y * .008));
    let { cu, cv, A, B } = h;
    if (waist < 1) {
      const [side, front, back] = formProfile(y);
      const depth = (front + back) * .5;
      const center = (front - back) * .5;
      cu *= waist;
      cv = center + (cv - center) * waist;
      A = side + 4 + (A - side - 4) * waist;
      B = depth + 4 + (B - depth - 4) * waist;
    }
    return [cu + (A + lift + gather) * Math.cos(angle), y,
      cv + (B + lift + gather) * Math.sin(angle)];
  }
  // All upper panels share this fitted surface, including the seam at the
  // armhole. Heights run clockwise from the uncovered side, in photo pixels.
  const topHeights = [418, 413, 377, 373, 407, 431, 427, 285, 252, 248, 244, 238,
    236, 236, 243, 263, 307, 331, 345, 356, 373, 392, 408, 417];
  const tau = 2 * Math.PI;
  function guideHeight(a) {
    const at = a / tau * topHeights.length, i = Math.floor(at), t = at - i;
    const h = k => topHeights[(k + topHeights.length) % topHeights.length];
    const b = h(i), c = h(i + 1);
    return b + .5 * t * (c - h(i-1) + t * (2*h(i-1)-5*b+4*c-h(i+2)
      + t * (3*(b-c)+h(i+2)-h(i-1))));
  }
  function fittedPoint(a, y, extra = 0) {
    const front = Math.max(0, Math.sin(a)), x = Math.cos(a);
    const falloff = Math.exp(-((y - 389) ** 2) / 6400);
    const cup = Math.exp(-((Math.abs(x) - .45) ** 2) / .11);
    const drape = Math.exp(-((a - 2.65) ** 2) / .28 - ((y - 345) ** 2) / 8200);
    const roll = drape * (10 + 6 * Math.cos(29*a + .014*y));
    const blend = 1 - ease(Math.min(1, Math.max(0,(y-470)/88)));
    const atLip = Math.min(1,Math.max(0,(y-guideHeight(a))/45));
    const pos = clothPoint(y, a, (5 + roll)*blend + extra);
    pos[2] += front * falloff * (4 + (8 + 20*cup)*ease(atLip)) * blend;
    return pos;
  }
  // Fit the neckline to the leading photo on each face. Sample in world
  // space before tessellation so the edge cannot drift as the camera turns.
  const lipSamples = 240;
  const lip = Array.from({length:lipSamples}, (_,i) => {
    const a = tau*i/lipSamples, front = Math.sin(a)>0;
    let y = guideHeight(a);
    const guide = y;
    const weight = ease(Math.min(1,Math.max(0,(Math.abs(Math.sin(a))-.38)/.4)));
    for(let j=0;j<4;j++) {
      const x = Math.round(FX+(front ? 1 : -1)*fittedPoint(a,y)[0]);
      const measured = fabricEdges[front ? 0 : 2][x];
      if(measured) y = guide + weight*Math.min(62,Math.max(-42,measured-guide));
    }
    return y;
  });
  // Average the wax scallops over a short arc; retain the asymmetrical
  // neckline without turning individual photo pixels into mesh spikes.
  const filteredLip = lip.map((_,i) => {
    let sum=0;
    for(let k=-4;k<=4;k++) sum+=(5-Math.abs(k))*lip[(i+k+lipSamples)%lipSamples];
    return sum/25;
  });
  function edgeHeight(a) {
    const at = a/tau*lipSamples, i = Math.floor(at), f = at-i;
    const h = k => filteredLip[(k+lipSamples)%lipSamples];
    return (1-f)*(h(i-1)+2*h(i)+h(i+1))*.25 + f*(h(i)+2*h(i+1)+h(i+2))*.25;
  }
  function panelVertex(a,y,extra=0) {
    return [...fittedPoint(a,y,extra), a/tau, y, y-edgeHeight(a), 2,
      1-ease(Math.min(1,Math.max(0,(y-551)/29)))];
  }
  const armStart = 3.00, armEnd = 3.99;
  function armhole(a) {
    const u = Math.max(0, Math.min(1,(a-armStart)/(armEnd-armStart)));
    const opening = Math.sin(Math.PI*u);
    const middle = edgeHeight(a) + 47 + 36*u;
    return [middle-(34+9*u)*opening, middle+(78-21*u)*opening];
  }
  // Span the opening with a continuous shoulder. Its rolled edge turns
  // inward and meets the lower panel at both ends of the armhole.
  addCloth((t,s) => {
    const a = armStart+(armEnd-armStart)*s, y = edgeHeight(a);
    return panelVertex(a, y+(armhole(a)[0]-y)*t);
  },18,32);
  const shoulderVertexCount = clothVertices.length / 11;
  for (const [start,end,columns,below] of [[0,armStart,86,false],
    [armStart,armEnd,32,true],[armEnd,tau,66,false]]) {
    addCloth((t,s) => {
      const a = start+(end-start)*s, y = below ? armhole(a)[1] : edgeHeight(a);
      return panelVertex(a,y+(580-y)*t);
    },48,columns);
  }
  // Return the folded lip into the shell. The edge has a visible underside
  // when seen across either cup, even at a grazing angle.
  addCloth((t,s) => {
    const a = tau*s, bend = Math.PI*t;
    return panelVertex(a,edgeHeight(a)+2.4*(1-Math.cos(bend)), -3.2*t+1.3*Math.sin(bend));
  },5,184);
  for (const rim of [0,1]) addCloth((t,s) => {
    const a = armStart+(armEnd-armStart)*s;
    const vertex = panelVertex(a,armhole(a)[rim]+(rim ? 1 : -1)*2*t);
    // Turn the facing back to the form. A grazing camera can see through
    // the seam if the inner edge ends in the air above the shoulder.
    vertex[0] *= 1-.22*t;
    vertex[2] *= 1-.22*t;
    return vertex;
  },2,32);
  const pleats = [
    { angle: 2.28, turn: -.42, start: 358, end: 670, width: .22, depth: 24 },
    { angle: 4.16, turn: -.36, start: 398, end: 761, width: .19, depth: 27 },
    { angle: .44, turn: .83, start: 484, end: 906, width: .31, depth: 29 },
    { angle: 3.17, turn: .68, start: 493, end: 875, width: .32, depth: 26 },
    { angle: 5.14, turn: .57, start: 531, end: 915, width: .30, depth: 27 },
    { angle: 1.38, turn: -.56, start: 661, end: 1008, width: .37, depth: 22 },
    { angle: 4.50, turn: -.61, start: 697, end: 1028, width: .35, depth: 21 }
  ];
  for (const pleat of pleats) {
    addCloth((t, s) => {
      const y = pleat.start + (pleat.end - pleat.start) * t;
      const w = s * 2 - 1;
      const angle = pleat.angle + pleat.turn * ease(t) + w * pleat.width * (.62 + .38 * t);
      const edge = Math.sin(Math.PI * s), envelope = Math.sin(Math.PI * t);
      const lift = -5 + pleat.depth * envelope * edge * edge * (.68 + .32 * Math.sin(2.8 * Math.PI * s));
      const surface = fittedPoint(angle, y, lift);
      return [...surface, angle/tau, y, y-edgeHeight(angle), 1, ease(Math.min(1,edge*6,t*15,(1-t)*15))];
    }, 34, 10);
  }
  const clothVS = `
   attribute vec3 world;
   attribute vec4 material;
   attribute float coverage;
   attribute vec3 normal;
   uniform float ang;
   varying vec3 point,normalView;
   varying vec4 mat;
   varying float cov;
   void main(){
    float c=cos(ang),s=sin(ang);
    point=vec3(world.x*c+world.z*s,world.y,-world.x*s+world.z*c);
    normalView=vec3(normal.x*c+normal.z*s,normal.y,-normal.x*s+normal.z*c);
    mat=material;cov=coverage;
    gl_Position=vec4(2.*(point.x+${FX})/${W}.0-1.,1.-2.*point.y/${H}.0,-point.z/900.,1.);
   }`;
  const clothFS = `precision highp float;
   uniform sampler2D g0,g1,g2,g3,hl,sp;
   uniform float ang,rA,rB,t;
   varying vec3 point,normalView;
   varying vec4 mat;
   varying float cov;
   const float W=${W}.0,H=${H}.0,PI=3.14159265,FX=${FX};
   ${formProfile()}
   float dec(vec2 v){return (v.x*65280.+v.y*255.)/16.;}
   vec2 photoSpan(float row){
    vec4 a=texture2D(sp,vec2((point.y+.5)/H,(row+.5)/${ROWS}.0));
    return vec2(dec(a.rg),dec(a.ba));
   }
   float photoY(float row,float x){
    if(mat.y>553.)return mat.y;
    float height=dec(texture2D(sp,vec2((clamp(x,0.,W-1.)+.5)/H,(${TR}.0+row+.5)/${ROWS}.0)).rg);
    if(height<1.)return mat.y;
    float edgeY=mat.y+clamp(height+mat.z+2.-mat.y,-12.,12.);
    return mix(edgeY,mat.y,smoothstep(37.,106.,mat.z));
   }
   float frontDepth(vec2 center,vec2 radius,float c,float s){
    vec2 across=vec2(c,s),toward=vec2(-s,c);
    vec2 x=(point.x-dot(center,across))*across;
    vec2 inverse=1./(radius*radius);
    float a=dot(toward*toward,inverse),b=dot(x*toward,inverse);
    float q=b*b-a*(dot(x*x,inverse)-1.);
    return q<0.?-10000.:dot(center,toward)+(-b+sqrt(q))/a;
   }
   void main(){
    if(cov<.01)discard;
    float c=cos(ang),s=sin(ang);
    if(point.y<540.){
     vec3 p=prof(point.y);
     float form=frontDepth(vec2(0.,(p.y-p.z)*.5),vec2(p.x,(p.y+p.z)*.5),c,s);
     if(point.z<form+1.)discard;
    }
    vec4 textile;
    {
     vec2 span=mix(photoSpan(rA),photoSpan(rB),.5-.5*cos(PI*t));
     if(abs(mat.w-2.)>.25 && (point.x+FX<span.x+3. || point.x+FX>span.y-3.))discard;
     vec4 a=texture2D(hl,vec2((point.y+.5)/H,.25)),b=texture2D(hl,vec2((point.y+.5)/H,.75));
     vec2 center=vec2(dec(a.rg)-2048.,dec(b.rg)-2048.),radius=max(vec2(dec(a.ba),dec(b.ba)),vec2(2.));
     if(abs(mat.w-2.)>.25 && point.z<frontDepth(center,radius,c,s)-mix(0.,24.,step(1.5,mat.w)))discard;
     vec2 world=vec2(point.x*c-point.z*s,point.x*s+point.z*c)-center;
     float u=clamp(world.x/radius.x,-1.,1.),v=clamp(world.y/radius.y,-1.,1.);
     vec2 f0=photoSpan(0.),f1=photoSpan(1.),f2=photoSpan(2.),f3=photoSpan(3.);
     float x0=mix(f0.x,f0.y,.5+.46*u),x1=mix(f1.x,f1.y,.5+.46*v);
     float x2=mix(f2.x,f2.y,.5-.46*u),x3=mix(f3.x,f3.y,.5-.46*v);
     if(mat.y<553.){
      vec2 fixedUV=world+center;
      float upper=1.-smoothstep(475.,553.,mat.y);
      x0=mix(x0,FX+fixedUV.x,upper);x2=mix(x2,FX-fixedUV.x,upper);
      x1=mix(x1,FX+fixedUV.y,upper);x3=mix(x3,FX-fixedUV.y,upper);
     }
     vec4 f=texture2D(g0,vec2(x0/W,photoY(0.,x0)/H));
     vec4 l=texture2D(g1,vec2(x1/W,photoY(1.,x1)/H));
     vec4 bck=texture2D(g2,vec2(x2/W,photoY(2.,x2)/H));
     vec4 r=texture2D(g3,vec2(x3/W,photoY(3.,x3)/H));
     vec4 w=max(vec4(v,-u,-v,u),0.)*vec4(f.a,l.a,bck.a,r.a);
     // Keep the dominant photograph's fine lace on a fixed panel; use
     // absolute confidence separately so a competing photo cannot wash
     // the panel into its lining at diagonal angles.
     float confidence=max(max(w.x,w.y),max(w.z,w.w));
     w/=max(.001,confidence);
     w*=w;w*=w;w*=w;
     float sum=dot(w,vec4(1.));
     textile=(f*w.x+l*w.y+bck*w.z+r*w.w)/max(.001,sum);
     if(abs(mat.w-2.)<.25){
      vec4 lining=texture2D(g2,vec2((452.+86.*clamp(.5+.5*u,0.,1.))/W,(416.+min(mat.z,123.))/H));
      textile=vec4(mix(lining.rgb,textile.rgb,smoothstep(.015,.16,confidence)),1.);
     }
    }
    vec3 n=normalize(normalView);
    n*=sign(n.z);
    float light=.76+.34*max(dot(n,normalize(vec3(-.48,-.55,.69))),0.);
    light=mix(light,.89+.11*light,step(1.5,mat.w));
    float opacity=cov*mix(1.,smoothstep(.1,.65,textile.a),step(.5,mat.w));
    gl_FragColor=vec4(textile.rgb*light*opacity,opacity);
   }`;
  const clothPr = prog(clothVS, clothFS);
  const clothBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, clothBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(clothVertices), gl.STATIC_DRAW);
  const clothUniform = name => gl.getUniformLocation(clothPr, name);
  const clothAngle = ['ang', 'rA', 'rB', 't'].map(clothUniform);
  const clothAttributes = [['world', 3, 0], ['material', 4, 12], ['coverage', 1, 28], ['normal', 3, 32]]
    .map(([name, count, offset]) => [gl.getAttribLocation(clothPr, name), count, offset]);
  gl.useProgram(clothPr);
  for (const [name, unit] of [['g0', 0], ['g1', 1], ['g2', 2], ['g3', 3], ['hl', 6], ['sp', 7]]) {
    gl.uniform1i(clothUniform(name), unit);
  }
  function drawCloth(angle, first, next, fraction) {
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(clothPr);
    [angle, first, next, fraction].forEach((value, i) => gl.uniform1f(clothAngle[i], value));
    gl.bindBuffer(gl.ARRAY_BUFFER, clothBuffer);
    for (const [location, count, offset] of clothAttributes) {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, count, gl.FLOAT, false, 44, offset);
    }
    gl.drawArrays(gl.TRIANGLES, 0, clothVertices.length / 11);
    for (const [location] of clothAttributes) gl.disableVertexAttribArray(location);
    gl.disable(gl.DEPTH_TEST);
  }
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const sbuf = gl.createBuffer();
  const tex = (src, w, h, data) => { const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, data ? gl.NEAREST : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, data ? gl.NEAREST : gl.LINEAR);
    if (data) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); return tx; };
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  const gT = garm.map(im => tex(im)), lT = low.map(im => tex(im));
  const enc = (arr, o, v) => { const q = Math.min(65535, Math.max(0, Math.round(v * 16))); arr[o] = q >> 8; arr[o + 1] = q & 255; };
  const sd = new Uint8Array(H * ROWS * 4);
  spans.forEach((s, r) => { for (let y = 0; y < H; y++) { const o = (r * H + y) * 4; enc(sd, o, s.L[y]); enc(sd, o + 2, s.R[y]); } });
  /* where the skirt visibly ends in each photograph, column by column (the garment layer is cut just below the hem) */
  const edges = garm.map((im, k) => {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0);
    const hk = spans[k].hem, y0 = Math.max(0, Math.round(hk - 420)), y1 = Math.min(H - 1, Math.round(hk + 18));
    const d = cx.getImageData(0, y0, W, y1 - y0 + 1).data, rw = W * 4, e = new Float32Array(W).fill(NaN);
    for (let x = 0; x < W; x++) for (let y = y1; y >= y0; y--) { if (d[(y - y0) * rw + x * 4 + 3] > 140) { e[x] = y; break; } }
    const o = new Float32Array(W).fill(NaN);                  /* light smoothing along the edge */
    for (let x = 0; x < W; x++) { if (isNaN(e[x])) continue; let s = 0, c = 0; for (let k2 = -6; k2 <= 6; k2++) { const v = e[x + k2]; if (v === v && v !== undefined) { s += v; c++; } } o[x] = s / c; }
    return o; });
  fabricEdges.forEach((edge, k) => {
    for (let x = 0; x < W; x++) {
      const offset = ((TR + k) * H + x) * 4;
      enc(sd, offset, edge[x]);
      enc(sd, offset+2, Number.isFinite(edges[k][x]) ? edges[k][x] : 0);
    }
  });
  const hd = new Uint8Array(H * 2 * 4);
  for (let y = 0; y < H; y++) { const h = hull(y); enc(hd, y * 4, h.cu + 2048); enc(hd, y * 4 + 2, h.A); enc(hd, (H + y) * 4, h.cv + 2048); enc(hd, (H + y) * 4 + 2, h.B); }
  const spT = tex(null, H, ROWS, sd), hlT = tex(null, H, 2, hd);
  gl.useProgram(pr);
  const locations = new Map();
  const U = k => {
    if (!locations.has(k)) locations.set(k, gl.getUniformLocation(pr, k));
    return locations.get(k);
  };
  ['g0', 'g1', 'g2', 'g3', 'tC', 'tD', 'hl', 'sp'].forEach((k, i) => gl.uniform1i(U(k), i));
  const la = lowAng.map(Number), lw = la.concat([la[0] + n]);

  /* ---- wax fringe: strands rooted on the hem, simulated in world space ---- */
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const NS = opt.strands || 115, SEG = 12, G = 9000;
  const strands = [];
  for (let i = 0; i < NS; i++) {
    const phi = rnd() * Math.PI * 2;
    const facing = -phi;                                               /* the rotation at which this root faces the viewer */
    const len = 70 + Math.pow(rnd(), 1.5) * 340 + (Math.cos(phi) > 0 ? 25 : 0);
    const wid = 1.8 + Math.pow(rnd(), 1.4) * 3.4, tone = 0.9 + rnd() * 0.1;
    const drops = [rnd() < 0.6 ? 0.15 + rnd() * 0.6 : -1, rnd() < 0.35 ? 0.3 + rnd() * 0.55 : -1, rnd() < 0.15 ? 0.5 + rnd() * 0.4 : -1];
    strands.push({ phi, facing, len, wid, tone, warm: rnd() * 0.05, drops, tip: 1.3 + rnd() * 0.9, P: [], Q: [],
      amp: 2 + rnd() * 7, kw: 3 + rnd() * 6, ph: rnd() * 6.283, kink: rnd() < 0.4 ? 0.2 + rnd() * 0.6 : -1, kdir: rnd() < .5 ? -1 : 1, alpha: 0.82 + rnd() * 0.16, wph: rnd() * 6.283 });
  }
  /* each strand starts just behind the skirt edge as every photo that can see that spot shows it,
     so it always comes out from under the skirt (never floating below it, never lying on top of it) */
  const rootObj = s => {
    const yh = hemAt(s.facing), h = hull(yh);
    /* move the root inward until it sits inside the skirt outline in all four photos (front strands and the
       ones behind both have to be covered), then lift it just above the highest skirt edge any photo shows there */
    let best = null;
    for (let sc = 0.9; sc >= 0.3; sc -= 0.04) {
      const u = h.cu + h.A * Math.sin(s.phi) * sc, v = h.cv + h.B * Math.cos(s.phi) * sc;
      let y = Infinity, inside = true;
      for (let k = 0; k < 4 && inside; k++) { const tk = k * STEP, xk = FX + u * Math.cos(tk) + v * Math.sin(tk);
        const e0 = edges[k][Math.round(xk - 12)], e1 = edges[k][Math.round(xk)], e2 = edges[k][Math.round(xk + 12)];
        if (!(e0 === e0 && e1 === e1 && e2 === e2) || e0 === undefined || e2 === undefined) { inside = false; break; }
        y = Math.min(y, e0, e1, e2); }
      if (inside) {
        /* and inside the skirt's common cross-section at that height (the overlap of all four outlines), so it is
           covered from every angle in between the photographs too */
        const yr = Math.max(y - 22, yh - 200), q = Math.round(yr), s0 = spans[0], s1 = spans[1], s2 = spans[2], s3 = spans[3];
        const iu0 = Math.max(s0.L[q] - FX, FX - s2.R[q]), iu1 = Math.min(s0.R[q] - FX, FX - s2.L[q]);
        const iv0 = Math.max(s1.L[q] - FX, FX - s3.R[q]), iv1 = Math.min(s1.R[q] - FX, FX - s3.L[q]);
        const ia = (iu1 - iu0) / 2 - 16, ib = (iv1 - iv0) / 2 - 16, icu = (iu0 + iu1) / 2, icv = (iv0 + iv1) / 2;
        if (ia > 8 && ib > 8 && Math.pow((u - icu) / ia, 2) + Math.pow((v - icv) / ib, 2) <= 1) { best = { u, v, y }; break; }
      }
    }
    if (!best) best = { u: h.cu, v: h.cv, y: yh - 60 };
    const y = Math.max(best.y - 22, yh - 200);
    return { u: best.u, v: best.v, y, hidden: yh - y }; };
  strands.forEach(s => { s.root = rootObj(s); s.len += Math.max(0, s.root.hidden); });   /* the part tucked under the skirt is extra length */
  if (registered) for (const layer of registered) for (const src of layer) { src.width=1; src.height=1; }
  const world = (o, th) => { const c = Math.cos(th), s = Math.sin(th); return [o.u * c + o.v * s, o.y, -o.u * s + o.v * c]; };
  let simTh = 0, simInit = false, lastT = null, simTime = 0;
  const resetStrands = th => { strands.forEach(s => { const r = world(s.root, th), dl = s.len / SEG; s.P = []; s.Q = []; for (let j = 0; j <= SEG; j++) { const p = [r[0], r[1] + j * dl, r[2]]; s.P.push(p); s.Q.push(p.slice()); } }); simTh = th; simInit = true; };
  /* an instant change of angle with no time passing (a jump to a view): turn the strands with the dress, no swing */
  const spinRigid = th => { const d = th - simTh, c = Math.cos(d), s = Math.sin(d);
    for (const st of strands) for (const A of [st.P, st.Q]) for (const p of A) { const x = p[0], z = p[2]; p[0] = x * c + z * s; p[2] = -x * s + z * c; }
    simTh = th; };
  const step = (th0, th1, dt) => {
    const sub = Math.max(1, Math.ceil(dt / (1 / 180))), h = dt / sub, damp = Math.pow(0.12, h);  /* air drag on thin wax threads */
    for (let k = 1; k <= sub; k++) {
      const th = th0 + (th1 - th0) * k / sub; simTime += h;
      for (const s of strands) {
        /* a faint draft so the fringe is never perfectly still */
        const wx = 160 * Math.sin(simTime * 0.9 + s.wph) + 70 * Math.sin(simTime * 2.3 + s.wph * 1.7), wz = 120 * Math.sin(simTime * 0.7 + s.wph * 2.1);
        const r = world(s.root, th), P = s.P, Q = s.Q, dl = s.len / SEG;
        P[0][0] = r[0]; P[0][1] = r[1]; P[0][2] = r[2]; Q[0][0] = r[0]; Q[0][1] = r[1]; Q[0][2] = r[2];
        for (let j = 1; j <= SEG; j++) { const p = P[j], q = Q[j];
          const vx = (p[0] - q[0]) * damp, vy = (p[1] - q[1]) * damp, vz = (p[2] - q[2]) * damp;
          const fj = j / SEG; q[0] = p[0]; q[1] = p[1]; q[2] = p[2]; p[0] += vx + wx * fj * h * h; p[1] += vy + G * h * h; p[2] += vz + wz * fj * h * h; }
        for (let it = 0; it < 3; it++) {
          for (let j = 0; j < SEG; j++) { const a = P[j], b = P[j + 1]; const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], d = Math.hypot(dx, dy, dz) || 1e-6, e = (d - dl) / d;
            if (j === 0) { b[0] -= dx * e; b[1] -= dy * e; b[2] -= dz * e; } else { a[0] += dx * e * .5; a[1] += dy * e * .5; a[2] += dz * e * .5; b[0] -= dx * e * .5; b[1] -= dy * e * .5; b[2] -= dz * e * .5; } }
          /* wax is a little stiff: a soft bend constraint keeps strands from folding */
          for (let j = 0; j + 2 <= SEG; j++) { const a = P[j], b = P[j + 2]; const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], d = Math.hypot(dx, dy, dz) || 1e-6, t = 2 * dl * 0.985; if (d < t) { const e = (d - t) / d * 0.25; if (j > 0) { a[0] += dx * e * .5; a[1] += dy * e * .5; a[2] += dz * e * .5; } b[0] -= dx * e * .5; b[1] -= dy * e * .5; b[2] -= dz * e * .5; } }
        }
      }
    }
    simTh = th1;
  };
  const vb = []; let cw = W, ch = H;
  const push = (x, y, r, g, b, a, qx, qy) => { vb.push(x / W * 2 - 1, 1 - y / H * 2, r * a, g * a, b * a, a, qx, qy); };
  const quadv = (x0, y0, x1, y1, w0, w1, col) => {
    let dx = x1 - x0, dy = y1 - y0; const d = Math.hypot(dx, dy) || 1e-6; dx /= d; dy /= d; const nx = -dy, ny = dx;
    const [r, g, b, a] = col;
    const A = [x0 + nx * w0, y0 + ny * w0], B = [x0 - nx * w0, y0 - ny * w0], C = [x1 + nx * w1, y1 + ny * w1], D = [x1 - nx * w1, y1 - ny * w1];
    push(A[0], A[1], r, g, b, a, 1, 0); push(B[0], B[1], r, g, b, a, -1, 0); push(C[0], C[1], r, g, b, a, 1, 0);
    push(B[0], B[1], r, g, b, a, -1, 0); push(D[0], D[1], r, g, b, a, -1, 0); push(C[0], C[1], r, g, b, a, 1, 0); };
  const blob = (x, y, rad, col) => { const [r, g, b, a] = col; const c = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]; for (const [qx, qy] of c) push(x + qx * rad, y + qy * rad * 1.25, r, g, b, a, qx, qy); };
  const buildStrands = (front, th) => {
    vb.length = 0; const minw = 0.75 * H / Math.max(1, ch);      /* never thinner than ~1.5 device pixels */
    const c = Math.cos(th), s = Math.sin(th);
    for (const st of strands) {
      const P = st.P;
      const zmid = P[Math.floor(SEG / 2)][2] - (-hull(st.root.y).cu * s + hull(st.root.y).cv * c);
      if ((zmid >= 0) !== front) continue;
      const shade = front ? 1 : 0.7, base = [0.97 * st.tone * shade, 0.95 * st.tone * shade, (0.86 - st.warm) * st.tone * shade, 1];
      /* the wax set with small bends and a kink here and there: a fixed shape on top of the simulated line */
      const bend = f => st.amp * Math.sin(f * st.kw + st.ph) * (0.25 + f) + (st.kink > 0 ? st.kdir * 6 * Math.max(0, f - st.kink) : 0);
      const PP = P.map((p, i) => [p[0] + bend(i / SEG), p[1], p[2]]);
      for (let j = 0; j < SEG; j++) {
        const a = PP[j], b = PP[j + 1], f0 = j / SEG, f1 = (j + 1) / SEG;
        /* wax thread: thick where it leaves the lace, thinning down, with drips gathered along it */
        const bump = f => { let k = 1; for (const d of st.drops) if (d > 0) k += 0.9 * Math.exp(-Math.pow((f - d) * 16, 2)); return k; };
        const prof = f => (1.35 - 0.75 * Math.sqrt(f)) * bump(f);
        const w0 = Math.max(minw, st.wid * prof(f0) * .5), w1 = Math.max(minw, st.wid * prof(f1) * .5);
        const col = [base[0], base[1], base[2], st.alpha];
        /* two half-segments so the drips read as round swellings, not long cones */
        const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, fm = (f0 + f1) / 2, wm = Math.max(minw, st.wid * prof(fm) * .5);
        quadv(FX + a[0], a[1], FX + mx, my, w0, wm, col); quadv(FX + mx, my, FX + b[0], b[1], wm, w1, col);
      }
      const e = PP[SEG]; blob(FX + e[0], e[1] + st.wid * .5, Math.max(minw * 1.5, st.wid * st.tip * .55), [base[0], base[1], base[2], 0.95]);
    }
    return new Float32Array(vb);
  };
  const drawStrands = (front, th) => {
    const data = buildStrands(front, th); if (!data.length) return;
    gl.useProgram(ps); gl.bindBuffer(gl.ARRAY_BUFFER, sbuf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    const lp = gl.getAttribLocation(ps, 'p'), lc = gl.getAttribLocation(ps, 'c'), lq = gl.getAttribLocation(ps, 'q');
    gl.enableVertexAttribArray(lp); gl.enableVertexAttribArray(lc); gl.enableVertexAttribArray(lq);
    gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(lc, 4, gl.FLOAT, false, 32, 8); gl.vertexAttribPointer(lq, 2, gl.FLOAT, false, 32, 24);
    gl.drawArrays(gl.TRIANGLES, 0, data.length / 8);
    gl.disableVertexAttribArray(lc); gl.disableVertexAttribArray(lq);
  };

  const size = () => { const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2); const h = Math.min(H, Math.round(r.height * dpr)); const w = Math.round(h * W / H); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } cw = w; ch = h; gl.viewport(0, 0, canvas.width, canvas.height); };
  const draw = (f, ph = {}) => {
    size();
    const ff = ((f % n) + n) % n, tnow = ph.time || 0;
    if (!simInit) { const th = ff * STEP; resetStrands(th); for (let k = 0; k < 90; k++) step(th, th, 1 / 60); lastT = tnow; }
    else {
      /* follow the turn continuously (no jump when the angle wraps round) */
      let dth = ff * STEP - simTh; dth -= 2 * Math.PI * Math.round(dth / (2 * Math.PI));
      const th = simTh + dth, dt = Math.min(0.05, Math.max(0, tnow - (lastT ?? tnow))); lastT = tnow;
      if (Math.abs(dth) > 1.2) { resetStrands(th); for (let k = 0; k < 45; k++) step(th, th, 1 / 60); }
      else if (dt > 0) step(simTh, th, dt); else if (dth !== 0) spinRigid(th);
    }
    let q = ff; if (q < la[0]) q += n;
    let j = 0; while (j < m - 1 && q >= lw[j + 1]) j++;
    const j1 = (j + 1) % m, seg = lw[j + 1] - lw[j], t2 = Math.min(1, Math.max(0, (q - lw[j]) / seg));
    const angw = ff * STEP;
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    /* all strands go under the dress: the skirt and the lace cover their tops, so they emerge from beneath the hem */
    drawStrands(false, angw); drawStrands(true, angw);
    gl.useProgram(pr);
    const i0 = Math.floor(ff) % n, i1 = (i0 + 1) % n, fr = ff - Math.floor(ff);
    for (let k=0;k<4;k++) { gl.activeTexture(gl.TEXTURE0+k); gl.bindTexture(gl.TEXTURE_2D,gT[k]); }
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, lT[j]);
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, lT[j1]);
    gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, hlT);
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, spT);
    const u = (k, v) => gl.uniform1f(U(k), v);
    u('ang', angw); u('t', fr); u('rA', i0); u('rB', i1); u('hA', spans[i0].hem); u('hB', spans[i1].hem); u('t2', t2); u('rC', n + j); u('rD', n + j1); u('hC', spans[n + j].hem); u('hD', spans[n + j1].hem); u('st2', seg * STEP);
    u('lag1', ph.lag1 || 0); u('lag2', ph.lag2 || 0); u('flare', ph.flare || 0); u('tm', tnow);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); const lp = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (!LOWER) drawCloth(angw, i0, i1, fr);
  };
  draw.physics = true; canvas.dataset.renderer = LOWER ? 'layers3d-lower' : 'layers3d';
  canvas.dataset.shoulderVertexCount = shoulderVertexCount;
  canvas.dataset.clothVertexCount = clothVertices.length / 11;
  return draw;
}

/* dress-form profile measured from the four photographs: half-width, front depth, back depth every 10px from the neck down */
const formProfile = (() => {
  const Y0 = 140, D = 10;
  const A = [39.0, 39.4, 39.8, 40.2, 40.6, 51.2, 77.3, 102.2, 127.5, 151.5, 170.0, 179.7, 183.2, 184.7, 185.4, 185.8, 186.0, 186.0, 185.7, 185.2, 184.5, 183.7, 182.5, 180.7, 178.5, 176.2, 174.1, 172.2, 170.5, 168.8, 167.5, 166.8, 166.5, 166.1, 165.2, 163.1, 160.5, 157.8, 155.5, 153.8, 152.5, 151.3, 150.4, 150.0];
  const F = [39.0, 39.4, 39.8, 40.2, 40.6, 44.9, 48.4, 52.4, 56.6, 60.8, 65.0, 69.4, 74.0, 78.7, 83.2, 87.4, 91.2, 94.5, 97.2, 99.1, 100.5, 102.0, 104.0, 106.8, 110.2, 114.0, 118.0, 122.0, 125.9, 129.5, 132.8, 135.5, 137.7, 139.4, 140.5, 140.9, 140.8, 140.4, 139.8, 139.1, 138.4, 137.6, 137.0, 136.5];
  // The front bust projects above the underbust in the profile photographs.
  // Apply the same contour to the visible form and the garment depth test.
  for (let i=0; i<F.length; i++) F[i] += 27*Math.exp(-(((Y0+i*D)-374)**2)/4100);
  const B = [39.0, 39.4, 39.8, 40.2, 40.6, 51.6, 60.0, 69.6, 79.4, 88.4, 96.2, 102.7, 108.1, 112.8, 116.9, 120.6, 123.8, 126.7, 129.4, 131.8, 133.9, 136.0, 138.0, 140.0, 141.9, 143.7, 145.2, 146.5, 147.4, 148.0, 148.4, 148.5, 148.4, 148.0, 147.4, 146.5, 145.4, 144.3, 143.1, 142.1, 141.0, 140.1, 139.2, 138.6];
  const seg = (P, k) => { const p0 = P[Math.max(0, k - 1)], p1 = P[k], p2 = P[Math.min(P.length - 1, k + 1)], p3 = P[Math.min(P.length - 1, k + 2)];
    return [p1, 0.5 * (p2 - p0), 0.5 * (2 * p0 - 5 * p1 + 4 * p2 - p3), 0.5 * (-p0 + 3 * p1 - 3 * p2 + p3)].map(v => v.toFixed(3)); };
  const sections = A.slice(1).map((_, k) => [A,F,B].map(profile => seg(profile,k).map(Number)));
  let s = 'vec3 prof(float y){float k=clamp((y-' + Y0 + '.)/' + D + '.,0.,' + (A.length - 1.001) + '),t=fract(k);';
  for (let k = 0; k < A.length - 1; k++) {
    const a = seg(A, k), f = seg(F, k), b = seg(B, k);
    s += (k ? 'else ' : '') + 'if(k<' + (k + 1) + '.)return vec3(' + a[0] + ',' + f[0] + ',' + b[0] + ')+t*(vec3(' + a[1] + ',' + f[1] + ',' + b[1] + ')+t*(vec3(' + a[2] + ',' + f[2] + ',' + b[2] + ')+t*vec3(' + a[3] + ',' + f[3] + ',' + b[3] + ')));';
  }
  const shader = s + 'return vec3(' + [A, F, B].map(P => P[P.length - 1].toFixed(3)).join(',') + ');}';
  return sampleY => {
    if (!Number.isFinite(sampleY)) return shader;
    const row = Math.max(0, Math.min(A.length-1.001,(sampleY-Y0)/D));
    const k = Math.floor(row), t = row-k;
    return sections[k].map(([a,b,c,d]) => a+t*(b+t*(c+t*d)));
  };
})();
/* Home dress: the bodice and skirt come from the four studio photographs; the lace and wax fringe below the hem
   come from a five-angle lace layer and hang from the hem with spring physics (they trail behind the turn,
   swing out when it spins and settle back when it stops). */
function turnGL2(canvas, imgs, low, lowAng, garm) {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) return null;
  const n = imgs.length, m = low.length, W = imgs[0].naturalWidth, H = imgs[0].naturalHeight, all = imgs.concat(low);
  if (all.some(im => im.naturalWidth !== W || im.naturalHeight !== H)) return null;
  const spans = all.map(turnSpans); if (spans.some(s => !s)) return null;
  const ROWS = n + m, STEP = 2 * Math.PI / n;
  const form3d = !!(garm && garm.length === n && garm.every(g => g && g.naturalWidth === W && g.naturalHeight === H));
  const vs = 'attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const FORMPROF = formProfile();
  const fs = `precision highp float;varying vec2 uv;
  uniform sampler2D tA,tB,tC,tD,sp;uniform float t,rA,rB,hA,hB,t2,rC,rD,hC,hD,st2,lag1,lag2,flare,tm,ang,form;
  const float PI=3.14159265,W=${W}.0,H=${H}.0,ST=${STEP.toFixed(6)};
  /* the dress form itself, modelled in 3D so its neck and shoulders turn as one solid shape */
  const float FX=549.5,VB=-58.;
  ${FORMPROF}
  vec3 rad(float y){if(y<140.)return vec3(43.);return prof(y);}   /* half-width, front depth, back depth (from the photos) */
  float hsh(vec3 p){return fract(sin(dot(floor(p),vec3(12.9898,78.233,37.719)))*43758.5453);}
  vec4 dressForm(float x,float y){
   if(y<128.||y>540.)return vec4(0.);
   vec3 P=rad(y),P0=rad(y-1.),P1=rad(y+1.);
   float A=P.x,B=(P.y+P.z)*.5,vc=(P.y-P.z)*.5,dA=(P1.x-P0.x)*.5,dB=(P1.y+P1.z-P0.y-P0.z)*.25,dvc=(P1.y-P1.z-P0.y+P0.z)*.25;
   float c=cos(ang),s=sin(ang),xp=x-FX;
   /* cross-section: an ellipse whose centre sits towards the back (v<0 is the back) */
   float ox=vc*s,oz=vc*c;                                   /* ellipse centre in view space */
   float xq=xp-ox,sil=sqrt(A*A*c*c+B*B*s*s),cov=clamp(sil-abs(xq)+.5,0.,1.);
   if(cov<=0.)return vec4(0.);
   float qa=s*s/(A*A)+c*c/(B*B),qb=2.*xq*(-c*s/(A*A)+s*c/(B*B)),qc=xq*xq*(c*c/(A*A)+s*s/(B*B))-1.;
   float zq=(-qb+sqrt(max(qb*qb-4.*qa*qc,0.)))/(2.*qa);
   float u=xq*c-zq*s,w=xq*s+zq*c,v=w+vc;
   vec3 g=vec3(2.*u/(A*A),-2.*u*u*dA/(A*A*A)-2.*w*w*dB/(B*B*B)-2.*w*dvc/(B*B),2.*w/(B*B));
   vec3 nrm=normalize(vec3(g.x*c+g.z*s,g.y,-g.x*s+g.z*c));
   vec3 L=normalize(vec3(-.35,-.6,.75));
   float dif=max(dot(nrm,L),0.),spec=pow(max(dot(reflect(-L,nrm),vec3(0.,0.,1.)),0.),14.);
   vec3 base=vec3(.90,.875,.84);
   float tex=(hsh(vec3(u,y,v)*.9)-.5)*.028+(hsh(vec3(u,y,v)*.22)-.5)*.02;
   vec3 col=base*(.50+.52*dif)*(.86+.14*max(nrm.z,0.))+.03*spec+tex;
   if(y<140.)col*=.93-.10*exp(-pow((y-128.5)/1.2,2.))-.12*exp(-pow((y-139.5)/1.1,2.));
   /* arm plates on both sides, set a little towards the back */
   float pd=length(vec2((v-VB)/46.,(y-302.)/68.));
   vec2 gn=normalize(g.xz);float side=smoothstep(.72,.9,abs(gn.x));
   float pl=side*(1.-smoothstep(.96,1.,pd));
   float sd=min(min(abs(u),abs(abs(u)-.42*A)),abs(abs(u)-.98*A)*3.);
   col*=1.-.07*smoothstep(1.6,.3,sd/max(.2,abs(nrm.z)+.25))*smoothstep(190.,215.,y)*(1.-side);
   col=mix(col,col*vec3(.80,.81,.82),pl);
   col*=1.-.10*side*exp(-pow((pd-1.)*28.,2.));
   float a=cov*(1.-smoothstep(470.,530.,y));
   return vec4(col*a,a);}
  vec2 span(float row,float y){vec4 v=texture2D(sp,vec2((clamp(y,0.,H-1.)+.5)/H,(row+.5)/${ROWS}.0));return vec2(v.r*255.*256.+v.g*255.,v.b*255.*256.+v.a*255.)/16.;}
  vec4 pair(sampler2D X,sampler2D Y,float rX,float rY,float x,float y,float co,float ro,float stp,float tt,float du){
   vec2 a=span(rX,y),b=span(rY,y);
   float cA=(a.x+a.y)*.5,ra=max((a.y-a.x)*.5,1.),cB=(b.x+b.y)*.5,rb=max((b.y-b.x)*.5,1.);
   float s=(x-co)/ro,sc=clamp(s,-1.,1.),res=(s-sc)*ro;bool o=abs(res)>.001;
   float th=asin(sc)+du-tt*stp,uA=th,uB=th+stp;
   float xA=o?cA+ra*sign(res)+res*ra/ro:cA+ra*sin(clamp(uA,-PI*.5,PI*.5));
   float xB=o?cB+rb*sign(res)+res*rb/ro:cB+rb*sin(clamp(uB,-PI*.5,PI*.5));
   float wA=(o?.3:(abs(uA)<=PI*.5+.001?cos(uA)*cos(uA)+1e-4:0.))*(1.-tt);
   float wB=(o?.3:(abs(uB)<=PI*.5+.001?cos(uB)*cos(uB)+1e-4:0.))*tt;
   vec4 A=texture2D(X,vec2(xA/W,y/H)),B=texture2D(Y,vec2(xB/W,y/H));
   float den=wA*A.a+wB*B.a;
   return vec4((wA*A.rgb*A.a+wB*B.rgb*B.a)/max(den,1e-6),den/max(wA+wB,1e-6));}
  void main(){float y=uv.y*H,x=uv.x*W;
   vec2 a=span(rA,y),b=span(rB,y);float e=.5-.5*cos(PI*t);
   float Lo=mix(a.x,b.x,e),Ro=mix(a.y,b.y,e),co=(Lo+Ro)*.5,ro=max((Ro-Lo)*.5,1.);
   float hem=mix(hA,hB,t);
   vec4 up=pair(tA,tB,rA,rB,x,y,co,ro,ST,t,0.);
   float mU=1.-smoothstep(hem+4.,hem+34.,y);
   vec4 col=vec4(up.rgb*up.a*mU,up.a*mU);
   if(form>.5){vec4 fm=dressForm(x,y);col+=fm*(1.-col.a);}
   float kL=smoothstep(hem-34.,hem-6.,y);
   if(kL>0.){
    /* how far down the fringe this pixel is: 0 at the hem, 1 about a strand-length below */
    float d=clamp((y-hem)/460.,0.,1.3),p=pow(d,1.45);
    float g=asin(clamp((x-co)/ro,-1.,1.))-ang;                       /* angle on the garment, so variation travels with it */
    float nz=.6*sin(g*9.+1.3)+.4*sin(g*23.+4.1);
    float du=mix(lag1,lag2,.5+.5*nz)*p+.010*sin(tm*1.6+g*7.)*p;      /* trail behind the turn + a slight idle drift */
    float fl=1.+flare*p*(.85+.15*nz);                                  /* swing outward when spinning */
    float hemL=mix(hC,hD,t2),yl=hemL+(y-hem)*(1.+.55*(fl-1.));         /* swung strands rise a little */
    vec4 lo=pair(tC,tD,rC,rD,x,yl,co,ro*fl,st2,t2,du);
    float la=lo.a*kL;
    col+=vec4(lo.rgb*la,la)*(1.-col.a);}
   gl_FragColor=col;}`;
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
  const texs = (form3d ? garm.concat(low) : all).map(im => tex(im));
  const sd = new Uint8Array(H * ROWS * 4);
  spans.forEach((s, r) => { for (let y = 0; y < H; y++) { const l = Math.min(65535, Math.max(0, Math.round(s.L[y] * 16))), rr = Math.min(65535, Math.max(0, Math.round(s.R[y] * 16))), o = (r * H + y) * 4; sd[o] = l >> 8; sd[o + 1] = l & 255; sd[o + 2] = rr >> 8; sd[o + 3] = rr & 255; } });
  const spT = tex(null, H, ROWS, sd);
  const U = k => gl.getUniformLocation(pr, k);
  ['tA', 'tB', 'tC', 'tD', 'sp'].forEach((k, i) => gl.uniform1i(U(k), i));
  gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, spT);
  /* the lace layer's own angles, in quarter-turns, sorted and wrapped round once */
  const la = lowAng.map(Number), lw = la.concat([la[0] + n]);
  const size = () => { const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2); const h = Math.min(H, Math.round(r.height * dpr)); const w = Math.round(h * W / H); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } gl.viewport(0, 0, canvas.width, canvas.height); };
  const draw = (f, ph = {}) => {
    size(); const ff = ((f % n) + n) % n, i0 = Math.floor(ff) % n, i1 = (i0 + 1) % n, fr = ff - Math.floor(ff);
    let q = ff; if (q < la[0]) q += n;
    let j = 0; while (j < m - 1 && q >= lw[j + 1]) j++;
    const j1 = (j + 1) % m, seg = lw[j + 1] - lw[j], t2 = Math.min(1, Math.max(0, (q - lw[j]) / seg));
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texs[i0]);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texs[i1]);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, texs[n + j]);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, texs[n + j1]);
    const u = (k, v) => gl.uniform1f(U(k), v);
    u('t', fr); u('rA', i0); u('rB', i1); u('hA', spans[i0].hem); u('hB', spans[i1].hem);
    u('t2', t2); u('rC', n + j); u('rD', n + j1); u('hC', spans[n + j].hem); u('hD', spans[n + j1].hem); u('st2', seg * STEP);
    u('form', form3d ? 1 : 0); u('lag1', ph.lag1 || 0); u('lag2', ph.lag2 || 0); u('flare', ph.flare || 0); u('tm', ph.time || 0); u('ang', ff * STEP);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  draw.physics = true;
  return draw;
}
function turnSpans(img) {
  const W = img.naturalWidth, H = img.naturalHeight, cv = document.createElement('canvas');
  cv.width = W; cv.height = H; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0);
  const d = cx.getImageData(0, 0, W, H).data;
  let L = new Float32Array(H).fill(NaN), R = new Float32Array(H).fill(NaN);
  const solid = new Int32Array(W + 1);
  const sol = new Float32Array(H), warmF = new Float32Array(H), op = new Uint8Array(W), warmC = new Int32Array(W + 1);
  for (let y = 0; y < H; y++) {
    let n = 0; const row = y * W * 4;
    for (let x = 0; x < W; x++) { const v = d[row + x * 4 + 3] > 89; op[x] = v; n += v; solid[x + 1] = solid[x] + (d[row + x * 4 + 3] > 204 ? 1 : 0); warmC[x + 1] = warmC[x] + (d[row + x * 4 + 3] > 204 && d[row + x * 4] - d[row + x * 4 + 2] > 28 ? 1 : 0); }
    if (n > 2) {
      const lo = Math.max(1, Math.round(n * 0.005)), hi = Math.max(1, Math.round(n * 0.995));
      let c = 0, l = -1, r = -1;
      for (let x = 0; x < W; x++) if (op[x]) { c++; if (l < 0 && c >= lo) l = x; if (c >= hi) { r = x; break; } }
      L[y] = l; R[y] = r;
    }
    sol[y] = 0; L[y] = L[y]; // filled later
    op.fill(0);
    if (n > 2) { sol[y] = (solid[R[y] + 1] - solid[L[y]]) / Math.max(1, R[y] - L[y] + 1); warmF[y] = (warmC[R[y] + 1] - warmC[L[y]]) / Math.max(1, R[y] - L[y] + 1); }
  }
  const ys = []; for (let y = 0; y < H; y++) if (!isNaN(L[y])) ys.push(y);
  if (!ys.length) return null;
  const fill = A => { let k = 0; for (let y = 0; y < H; y++) { while (k < ys.length - 1 && ys[k + 1] <= y) k++; const y0 = ys[k], y1 = ys[Math.min(k + 1, ys.length - 1)]; if (y <= ys[0]) A[y] = A[ys[0]]; else if (y >= ys[ys.length - 1]) A[y] = A[ys[ys.length - 1]]; else if (y1 === y0) A[y] = A[y0]; else A[y] = A[y0] + (A[y1] - A[y0]) * (y - y0) / (y1 - y0); } };
  fill(L); fill(R);
  const med = (A, w) => { const o = new Float32Array(H), h = w >> 1, buf = []; for (let y = 0; y < H; y++) { buf.length = 0; for (let k = Math.max(0, y - h); k <= Math.min(H - 1, y + h); k++) buf.push(A[k]); buf.sort((p, q) => p - q); o[y] = buf[buf.length >> 1]; } return o; };
  const gau = (A, sg) => { const r = Math.ceil(sg * 3), k = []; let ks = 0; for (let i = -r; i <= r; i++) { const v = Math.exp(-i * i / (2 * sg * sg)); k.push(v); ks += v; } const o = new Float32Array(H); for (let y = 0; y < H; y++) { let a = 0; for (let i = -r; i <= r; i++) a += A[Math.min(H - 1, Math.max(0, y + i))] * k[i + r]; o[y] = a / ks; } return o; };
  L = gau(med(L, 61), 10); R = gau(med(R, 61), 10);
  const sm = med(sol, 25), wm = med(warmF, 25); let hem = H - 1;
  /* a warm-coloured garment (the Solstiss lace dress): the hem is where the beige skirt ends, so the pale
     wax fringe and lace underlayer below it all hang from one circle */
  let warmBody = 0; for (let y = Math.floor(H * 0.3); y < Math.floor(H * 0.55); y++) warmBody += wm[y]; warmBody /= Math.max(1, Math.floor(H * 0.25));
  if (warmBody > 0.3) { for (let y = Math.floor(H * 0.55); y < H; y++) if (wm[y] < 0.35) { hem = y; break; } }
  else for (let y = Math.floor(H * 0.55); y < H; y++) if (sm[y] < 0.55) { hem = y; break; }
  const L0 = L[hem], R0 = R[hem];
  for (let y = 0; y < H; y++) {
    if (y >= hem) { L[y] = L0; R[y] = R0; }
    else if (y > hem - 70) { const q = (y - (hem - 70)) / 70, s2 = q * q * (3 - 2 * q); L[y] += (L0 - L[y]) * s2; R[y] += (R0 - R[y]) * s2; }
    const f = 1, c = (L[y] + R[y]) / 2, r = (R[y] - L[y]) / 2;
    L[y] = c - r * f; R[y] = c + r * f;
  }
  /* how much of what hangs below the hem is dark (a stand / plastic base) rather than pale fringe */
  let lowN = 0, lowDark = 0;
  for (let y = hem; y < H; y += 2) for (let x = 0; x < W; x += 2) { const o = (y * W + x) * 4; if (d[o + 3] > 150) { lowN++; if (d[o] + d[o + 1] + d[o + 2] < 330) lowDark++; } }
  return { L, R, W, H, hem, darkLow: lowDark / Math.max(1, lowN) };
}
function turnGL(canvas, imgs, bases, noStand = false) {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) return null;
  const n = imgs.length, W = imgs[0].naturalWidth, H = imgs[0].naturalHeight;
  if (imgs.some(im => im.naturalWidth !== W || im.naturalHeight !== H)) return null;
  const spans = imgs.map(turnSpans); if (spans.some(s => !s)) return null;
  const vs = 'attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const fs = `precision highp float;varying vec2 uv;uniform sampler2D tA,tB,sp,bA,bB;uniform float t,rA,rB,W,hA,hB,swing,hasBase,noStand,bcA,brA,bcB,brB;
  const float PI=3.14159265,ST=${(2 * Math.PI / n).toFixed(6)};/* angle between neighbouring views */
  vec2 span(float row,float y){vec4 v=texture2D(sp,vec2((y+.5)/${H}.0,(row+.5)/${n}.0));return vec2(v.r*255.*256.+v.g*255.,v.b*255.*256.+v.a*255.)/16.;}
  void main(){float y=uv.y*${H}.0,x=uv.x*W;
   vec2 a=span(rA,y),b=span(rB,y);float e=.5-.5*cos(PI*t);
   float Lo=mix(a.x,b.x,e),Ro=mix(a.y,b.y,e),co=(Lo+Ro)*.5,ro=max((Ro-Lo)*.5,1.);
   float cA=(a.x+a.y)*.5,ra=max((a.y-a.x)*.5,1.),cB=(b.x+b.y)*.5,rb=max((b.y-b.x)*.5,1.);
   float s=(x-co)/ro,sc=clamp(s,-1.,1.),res=(s-sc)*ro;bool o=abs(res)>.001;
   float uo=asin(sc),th=uo-t*ST,uA=th,uB=th+ST;
   float xA=o?cA+ra*sign(res)+res*ra/ro:cA+ra*sin(clamp(uA,-PI*.5,PI*.5));
   float xB=o?cB+rb*sign(res)+res*rb/ro:cB+rb*sin(clamp(uB,-PI*.5,PI*.5));
   float wA=(o?.3:(abs(uA)<=PI*.5+.001?cos(uA)*cos(uA)+1e-4:0.))*(1.-t);
   float wB=(o?.3:(abs(uB)<=PI*.5+.001?cos(uB)*cos(uB)+1e-4:0.))*t;
   vec4 A=texture2D(tA,vec2(xA/W,uv.y)),B=texture2D(tB,vec2(xB/W,uv.y));
   float den=wA*A.a+wB*B.a,al=den/max(wA+wB,1e-6);
   vec3 c=(wA*A.rgb*A.a+wB*B.rgb*B.a)/max(den,1e-6);
   vec4 cyl=vec4(c*al,al);
   /* Below the hem: the wax fringe hangs from the hem and turns with it on the same circle, so every thread
      stays straight and keeps its full opacity; the dark stand base does not turn and simply dissolves in place. */
   float hem=mix(hA,hB,t),k=smoothstep(hem-12.,hem+36.,y);
   if(k>0.){
    float wn=wA+wB,ka=clamp(wA/max(wn,1e-6)*1.7,0.,1.),kb=clamp(wB/max(wn,1e-6)*1.7,0.,1.);
    float sf=smoothstep(.3,.7,t);
    float fxA=(x-co+cA)/W,fxB=(x-co+cB)/W;
    float mA,mB,ba;vec3 bc;
    if(hasBase>.5){
     /* separate layers: everything except the stand turns with the hem; the stand (its own image) stays put */
     float sA=texture2D(bA,vec2(xA/W,uv.y)).a,sB=texture2D(bB,vec2(xB/W,uv.y)).a;
     mA=max(A.a-sA,0.)*ka;mB=max(B.a-sB,0.)*kb;
     /* the stand turns too, on its own smaller circle */
     float bco=mix(bcA,bcB,e),bro=max(mix(brA,brB,e),1.);
     float bs=clamp((x-bco)/bro,-1.,1.),bu=asin(bs)-t*ST,bvA=bu,bvB=bu+ST;
     float gxA=bcA+brA*sin(clamp(bvA,-PI*.5,PI*.5))+(x-bco-bro*bs)*brA/bro,gxB=bcB+brB*sin(clamp(bvB,-PI*.5,PI*.5))+(x-bco-bro*bs)*brB/bro;
     float gwA=(abs(bvA)<=PI*.5+.001?cos(bvA)*cos(bvA)+1e-4:0.)*(1.-t),gwB=(abs(bvB)<=PI*.5+.001?cos(bvB)*cos(bvB)+1e-4:0.)*t,gw=max(gwA+gwB,1e-6);
     vec4 GA=texture2D(bA,vec2(gxA/W,uv.y)),GB=texture2D(bB,vec2(gxB/W,uv.y));
     float gA=GA.a*clamp(gwA/gw*1.6,0.,1.),gB=GB.a*clamp(gwB/gw*1.6,0.,1.);
     ba=max(gA,gB);bc=(GA.rgb*gA+GB.rgb*gB)/max(gA+gB,1e-6);
    }else if(noStand>.5){
     /* no stand in these views: everything below the hem is fringe and turns with it */
     mA=A.a*ka;mB=B.a*kb;ba=0.;bc=vec3(0.);
    }else{
     float lA=dot(A.rgb,vec3(.333)),lB=dot(B.rgb,vec3(.333));
     mA=A.a*ka*smoothstep(.40,.52,lA);mB=B.a*kb*smoothstep(.40,.52,lB);
     vec4 FA=texture2D(tA,vec2(fxA,uv.y)),FB=texture2D(tB,vec2(fxB,uv.y));
     float dA=FA.a*(1.-smoothstep(.40,.52,dot(FA.rgb,vec3(.333)))),dB=FB.a*(1.-smoothstep(.40,.52,dot(FB.rgb,vec3(.333))));
     ba=dA*(1.-sf)+dB*sf;bc=(FA.rgb*dA*(1.-sf)+FB.rgb*dB*sf)/max(ba,1e-6);
    }
    float fa=max(mA,mB);
    vec3 fc=(A.rgb*mA+B.rgb*mB)/max(mA+mB,1e-6);
    vec4 low=vec4(fc*fa+bc*ba*(1.-fa),fa+ba*(1.-fa));
    cyl=mix(cyl,low,k);}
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
  const useBase = !!(bases && bases.length === n && bases.every(b => b && b.naturalWidth === W && b.naturalHeight === H));
  const btex = useBase ? bases.map(b => tex(b)) : [];
  /* each stand layer's own centre and half-width */
  const bspan = useBase ? bases.map(b => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0);
    const d = x.getImageData(0, Math.floor(H * 0.6), W, H - Math.floor(H * 0.6)).data, col = new Float32Array(W); let tot = 0;
    for (let i = 3, k = 0; i < d.length; i += 4, k++) { const v = d[i] > 40 ? 1 : 0; col[k % W] += v; tot += v; }
    let acc = 0, l = 0, r = W - 1; for (let i = 0; i < W; i++) { acc += col[i]; if (acc >= tot * 0.02) { l = i; break; } }
    acc = 0; for (let i = W - 1; i >= 0; i--) { acc += col[i]; if (acc >= tot * 0.02) { r = i; break; } }
    return [(l + r) / 2, Math.max(20, (r - l) / 2)]; }) : [];
  const sd = new Uint8Array(H * n * 4);
  spans.forEach((s, r) => { for (let y = 0; y < H; y++) { const l = Math.min(65535, Math.max(0, Math.round(s.L[y] * 16))), rr = Math.min(65535, Math.max(0, Math.round(s.R[y] * 16))), o = (r * H + y) * 4; sd[o] = l >> 8; sd[o + 1] = l & 255; sd[o + 2] = rr >> 8; sd[o + 3] = rr & 255; } });
  const spT = tex(null, H, n, sd);
  const U = k => gl.getUniformLocation(pr, k);
  gl.uniform1i(U('tA'), 0); gl.uniform1i(U('tB'), 1); gl.uniform1i(U('sp'), 2); gl.uniform1i(U('bA'), 3); gl.uniform1i(U('bB'), 4); gl.uniform1f(U('W'), W); gl.uniform1f(U('hasBase'), useBase ? 1 : 0); gl.uniform1f(U('noStand'), !useBase && (noStand || spans.every(s => s.darkLow < 0.06)) ? 1 : 0);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, spT);
  const size = () => { const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2); const h = Math.min(H, Math.round(r.height * dpr)); const w = Math.round(h * W / H); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } gl.viewport(0, 0, canvas.width, canvas.height); };
  return (f, sway = 0) => {
    size(); const ff = ((f % n) + n) % n, i0 = Math.floor(ff) % n, i1 = (i0 + 1) % n, fr = ff - Math.floor(ff);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texs[i0]);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texs[i1]);
    if (useBase) { gl.uniform1f(U('bcA'), bspan[i0][0]); gl.uniform1f(U('brA'), bspan[i0][1]); gl.uniform1f(U('bcB'), bspan[i1][0]); gl.uniform1f(U('brB'), bspan[i1][1]); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, btex[i0]); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, btex[i1]); }
    gl.uniform1f(U('swing'), sway); gl.uniform1f(U('t'), fr); gl.uniform1f(U('rA'), i0); gl.uniform1f(U('rB'), i1); gl.uniform1f(U('hA'), spans[i0].hem); gl.uniform1f(U('hB'), spans[i1].hem);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
}
// The suit in the round: one body section per height fitted to the four outlines, two sleeves as round
// cylinders measured in the front and back photographs, and every visible point coloured by the one
// photograph that faces it and is not hidden from it by a sleeve or the body.
function suitGL(canvas, photos) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!gl || photos.some(p => !p.naturalWidth)) return null;
  const W = 900, H = 1500, FX = 450;
  const rgba = photos.map(im => { const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, W, H); return x.getImageData(0, 0, W, H).data; });
  /* opaque runs of every row in every photograph */
  const runs = rgba.map(d => { const R = []; for (let y = 0; y < H; y++) { const r = []; let s = -1;
      for (let x = 0; x <= W; x++) { const on = x < W && d[(y * W + x) * 4 + 3] > 128; if (on && s < 0) s = x; if (!on && s >= 0) { if (x - s > 3) r.push([s, x - 1]); s = -1; } }
      R.push(r); } return R; });
  const ext = runs.map(R => R.map(r => r.length ? [r[0][0], r[r.length - 1][1]] : null));
  const NaNs = () => new Float32Array(H).fill(NaN);
  const gauss = (A, sg) => { const r = Math.ceil(sg * 3), o = new Float32Array(H); for (let y = 0; y < H; y++) { let a = 0, w = 0; for (let k = -r; k <= r; k++) { const q = y + k; if (q < 0 || q >= H || isNaN(A[q])) continue; const e = Math.exp(-k * k / (2 * sg * sg)); a += A[q] * e; w += e; } o[y] = w > 0 ? a / w : NaN; } return o; };
  const fill = A => { let l = NaN; for (let y = 0; y < H; y++) { if (!isNaN(A[y])) l = A[y]; else A[y] = l; } l = NaN; for (let y = H - 1; y >= 0; y--) { if (!isNaN(A[y])) l = A[y]; else A[y] = isNaN(l) ? 0 : l; } return A; };
  /* axis: opposite photographs share one centre per height */
  const off = [0, 1, 2, 3].map(() => new Float32Array(H));
  for (const [a, b] of [[0, 2], [1, 3]]) { const d = NaNs();
    for (let y = 120; y < H; y++) { const ea = ext[a][y], eb = ext[b][y]; if (!ea || !eb) continue; d[y] = (((ea[0] + ea[1]) / 2 - FX) - (FX - (eb[0] + eb[1]) / 2)) / 2; }
    const g = fill(gauss(d, 40)); for (let y = 0; y < H; y++) { const v = Math.max(-30, Math.min(30, g[y])); off[a][y] = v; off[b][y] = -v; } }
  /* sleeves: rows where the front and back photographs show three runs (sleeve, body, sleeve) */
  /* each sleeve measured three ways: from the front photograph, from the back one, and what both agree on.
     Front and back were not shot from exactly opposite places, so near each of them the sleeve takes that photograph's own width */
  const mkArm = () => [0, 1].map(() => ({ u: NaNs(), r: NaNs(), lo: NaNs(), hi: NaNs() }));
  const arm = mkArm(), armF = mkArm(), armB = mkArm();
  const bodyU = [NaNs(), NaNs()];   /* body half-widths +u, -u where the sleeves hang free */
  /* a sleeve is a narrow run at the outer edge of a row, apart from the body run */
  const sideRun = (r, right) => { if (r.length < 2) return null; const o = right ? r[r.length - 1] : r[0], n = right ? r[r.length - 2] : r[1];
    return o[1] - o[0] < 140 && (right ? o[0] - n[1] : n[0] - o[1]) > 2 ? { arm: o, body: right ? n[1] : n[0] } : null; };
  const setArm = (A, y, lo, hi) => { A.u[y] = (lo + hi) / 2; A.r[y] = (hi - lo) / 2; A.lo[y] = lo; A.hi[y] = hi; };
  for (let y = 200; y < 820; y++) {   /* between shoulder and jacket hem: the stand's legs below are not sleeves */
    const f = runs[0][y], b = runs[2][y], of = off[0][y], ob = off[2][y];
    /* +u sleeve: right run in the front photograph (x = FX + u), left run in the back photograph (x = FX - u) */
    const fp = sideRun(f, true), bp = sideRun(b, false), fm = sideRun(f, false), bm = sideRun(b, true);
    for (const [fa, ba, s, sg] of [[fp, bp, 0, 1], [fm, bm, 1, -1]]) {
      let lo = -1e9, hi = 1e9; const bs = [];
      if (fa) { const l = fa.arm[0] - of - FX, h = fa.arm[1] - of - FX; lo = Math.max(lo, l); hi = Math.min(hi, h); bs.push(sg * (fa.body - of - FX)); if (h - l >= 16) setArm(armF[s], y, l, h); }
      if (ba) { const l = FX - (ba.arm[1] - ob), h = FX - (ba.arm[0] - ob); lo = Math.max(lo, l); hi = Math.min(hi, h); bs.push(sg * (FX - (ba.body - ob))); if (h - l >= 16) setArm(armB[s], y, l, h); }
      if (!bs.length) continue;
      if (hi - lo >= 16) setArm(arm[s], y, lo, hi);
      bodyU[s][y] = Math.min(...bs) - 3;   /* the body stops short of the gap under the sleeve */
    }
  }
  const armRows = arm.map(A => { const ys = []; for (let y = 0; y < H; y++) if (!isNaN(A.u[y])) ys.push(y); return ys; });
  const y0 = Math.min(...armRows.map(r => { const c = r.filter(y => y > 300); return c.length ? c[0] : r[0]; })), y1s = armRows.map(r => r[r.length - 1]);
  const shoulder = (() => { for (let y = 100; y < H; y++) { const e = ext[0][y]; if (e && e[1] - e[0] > 0.8 * (ext[0][y0][1] - ext[0][y0][0])) return y; } return y0 - 150; })();
  /* the outer edge of the garment at the sleeve's side, as the front, the back, or both photographs show it */
  const outerEdge = (s, y, which) => { const e = ext[0][y], eb = ext[2][y]; if (!e || !eb) return NaN;
    const f = s === 0 ? e[1] - off[0][y] - FX : e[0] - off[0][y] - FX, b = s === 0 ? FX - (eb[0] - off[2][y]) : FX - (eb[1] - off[2][y]);
    return which === 'F' ? f : which === 'B' ? b : (s === 0 ? Math.min(f, b) : Math.max(f, b)); };
  const finishArms = (AA, which) => AA.forEach((A, s) => {
    const rowsA = []; for (let y = 0; y < H; y++) if (!isNaN(A.u[y])) rowsA.push(y); if (!rowsA.length) return;
    /* above the armpit the sleeve cap hangs from the shoulder edge with the radius it has at the armpit */
    const ya = rowsA.find(y => y > 300) || rowsA[0], r0 = A.r[ya];
    for (let y = shoulder; y < ya; y++) { if (!isNaN(A.u[y])) continue; const edge = outerEdge(s, y, which); if (isNaN(edge)) continue;
      const t = (y - shoulder) / Math.max(1, ya - shoulder), rr = r0 * (0.75 + 0.25 * t); A.r[y] = rr; A.u[y] = s === 0 ? edge - rr : edge + rr; }
    const rs = []; for (let y = 0; y < H; y++) if (!isNaN(A.r[y])) rs.push(A.r[y]); rs.sort((a, b) => a - b); const rMed = rs[rs.length >> 1] || 40;
    for (let y = 0; y < H; y++) if (!isNaN(A.r[y])) A.r[y] = Math.min(A.r[y], rMed * (which === "both" ? 1.15 : 1.5));   /* the agreed sleeve keeps an arm's width; each photograph's own keeps its cuff */
    const sm = gauss(A.u, 8), sr = gauss(A.r, 8); for (let y = 0; y < H; y++) if (!isNaN(A.u[y])) { A.u[y] = sm[y]; A.r[y] = sr[y]; }
    /* smoothing must not carry the sleeve past what the photographs show at that height */
    const loS = gauss(A.lo, 3), hiS = gauss(A.hi, 3);   /* the photographs' own edges, without the cut-out's row-to-row ragging */
    for (let y = 0; y < H; y++) if (!isNaN(A.lo[y])) { const l = Math.max(A.u[y] - A.r[y], loS[y] + 1), h = Math.min(A.u[y] + A.r[y], hiS[y] - 1);
      if (h - l > 8) { A.u[y] = (l + h) / 2; A.r[y] = (h - l) / 2; } }
    /* nor past the outline on its outer side (the sleeve head follows the shoulder's curve) */
    for (let y = 0; y < H; y++) { if (isNaN(A.u[y])) continue; const o0 = outerEdge(s, y, which); if (isNaN(o0)) continue;
      if (s === 0) { const o = o0 - 1, l = A.u[y] - A.r[y], h = Math.min(A.u[y] + A.r[y], o); if (h - l > 8) { A.u[y] = (l + h) / 2; A.r[y] = (h - l) / 2; } }
      else { const o = o0 + 1, h = A.u[y] + A.r[y], l = Math.max(A.u[y] - A.r[y], o); if (h - l > 8) { A.u[y] = (l + h) / 2; A.r[y] = (h - l) / 2; } } } });
  finishArms(arm, 'both'); finishArms(armF, 'F'); finishArms(armB, 'B');
  /* where one photograph shows no sleeve at a height the other does, that one's sleeve follows the agreed one */
  for (const V of [armF, armB]) V.forEach((A, s) => { for (let y = 0; y < H; y++) if (isNaN(A.u[y]) && !isNaN(arm[s].u[y])) { A.u[y] = arm[s].u[y]; A.r[y] = arm[s].r[y]; } });
  /* body section: radii from the four outlines; between shoulder and armpit the width narrows from the shoulders to the free-hanging body */
  const q = [0, 1, 2, 3].map(() => new Float32Array(H)), qo = [0, 1, 2, 3].map(() => new Float32Array(H));
  const bU = bodyU.map(A => fill(gauss(A, 6)));
  for (let y = 0; y < H; y++) {
    const g = (k, side) => { const e = ext[k][y]; return e ? e[side] - off[k][y] : NaN; };
    const P = [[g(0, 1) - FX, FX - g(2, 0)], [FX - g(0, 0), g(2, 1) - FX], [g(1, 1) - FX, FX - g(3, 0)], [FX - g(1, 0), g(3, 1) - FX]];
    P.forEach(([a, b], k) => { const ok = [a, b].filter(v => !isNaN(v)); q[k][y] = ok.length === 2 ? Math.min(a, b) : (ok[0] || 0); qo[k][y] = ok.length ? Math.max(...ok) : 0; });
    const armsHere = y >= shoulder && y <= Math.max(...y1s);
    if (armsHere) for (const k of [0, 1]) { const t = Math.min(1, Math.max(0, (y - shoulder) / Math.max(1, y0 - shoulder))), s = t * t * (3 - 2 * t);
      const bw = !isNaN(bodyU[k][y]) ? bodyU[k][y] : bU[k][y]; const full = q[k][y];
      const target = Math.min(full, bw + 1); q[k][y] = full + (target - full) * s; qo[k][y] = Math.max(q[k][y], qo[k][y] + (target - qo[k][y]) * s); }
  }
  const smooth = A => { const m = new Float32Array(H); for (let y = 0; y < H; y++) { let v = -1e9; for (let k = -2; k <= 2; k++) v = Math.max(v, A[Math.min(H - 1, Math.max(0, y + k))]); m[y] = v; } const g = gauss(m, 3); for (let y = 0; y < H; y++) g[y] = Math.max(2, Math.min(g[y], A[y] + 1) - 1); return g; };   /* on every outline, never outside it */
  /* on the sloping shoulder the cut-out's outline jumps from row to row; seen at an angle that reads as a saw edge,
     so there the outline itself is evened out first */
  const even = A => { const g = gauss(A, 2.5), o = new Float32Array(A); for (let y = 0; y < H; y++) { const w = 1 - Math.min(1, Math.max(0, (y - shoulder - 10) / 30)); o[y] = A[y] + (g[y] - A[y]) * w; } return o; };
  const qi = q.map(A => smooth(even(A))), qs = qo.map(A => smooth(even(A)));
  /* sleeve depth: where each sleeve lies front-to-back, read off the side photograph that faces it
     (front and back edge in that photograph's pixels at a few heights; the sleeves hang behind the bust) */
  const sideEdges = [{ k: 3, p: [[250, 405, 550], [300, 403, 558], [400, 400, 560], [500, 400, 552], [600, 400, 548], [700, 405, 545], [780, 410, 545]] },
                     { k: 1, p: [[250, 310, 450], [300, 305, 462], [400, 303, 468], [500, 312, 472], [600, 328, 474], [700, 342, 476], [780, 352, 480]] }];
  const armV = [NaNs(), NaNs()], armRV = [NaNs(), NaNs()];
  sideEdges.forEach(({ k, p }, s) => { for (let y = 0; y < H; y++) {
    let i = 0; while (i < p.length - 2 && y > p[i + 1][0]) i++;
    const t = Math.min(1, Math.max(0, (y - p[i][0]) / (p[i + 1][0] - p[i][0]))), a = p[i][1] + (p[i + 1][1] - p[i][1]) * t, b = p[i][2] + (p[i + 1][2] - p[i][2]) * t;
    const va = k === 1 ? a - FX - off[1][y] : FX + off[3][y] - a, vb = k === 1 ? b - FX - off[1][y] : FX + off[3][y] - b;
    armV[s][y] = (va + vb) / 2; armRV[s][y] = Math.abs(vb - va) / 2; }
    /* the sleeve head is a dome sewn into the shoulder, not a cut tube: it thins to the shoulder point at the top */
    let yt = 0; while (yt < H && isNaN(arm[s].u[yt])) yt++; const L = 120;
    for (let y = yt; y < Math.min(H, yt + L); y++) { const t = (y - yt + 1) / L, e = Math.sqrt(1 - (1 - t) * (1 - t));
      armRV[s][y] *= e;
      /* seen from the front it narrows from the body side, so its outer edge stays the photograph's shoulder and the body fills the rest */
      const sd = s === 0 ? 1 : -1; for (const A of [arm[s], armF[s], armB[s]]) { if (isNaN(A.u[y])) continue; const outer = A.u[y] + sd * A.r[y], rn = A.r[y] * (0.3 + 0.7 * e); A.r[y] = rn; A.u[y] = outer - sd * rn; } } });
  /* the sleeve head is sewn into the shoulder: at the top it sits where the shoulder is, front to back, and only lower down
     takes the place the side photograph shows the hanging sleeve in, so seen at an angle it never stands out of the shoulder */
  for (const [k, sd] of [[0, 1], [1, -1]]) { let yt = 0; while (yt < H && isNaN(arm[k].u[yt])) yt++;
    const L = 170;
    for (let y = yt; y < Math.min(H, yt + L); y++) { if (isNaN(arm[k].u[y])) continue;
      const t = (y - yt) / L, s = t * t * (3 - 2 * t), U = sd * outerEdge(k, y, 'both'); if (!(U > 0)) continue;
      const f = Math.sqrt(Math.max(0, 1 - Math.pow(Math.min(1, sd * arm[k].u[y] / U), 2)));
      const fr = qi[2][y] * f, bk = -qi[3][y] * f, vT = (fr + bk) / 2, rT = Math.max(2, (fr - bk) / 2), r0 = rT;   /* as deep as the shoulder it grows out of */
      armV[k][y] = vT + (armV[k][y] - vT) * s; armRV[k][y] = r0 + (armRV[k][y] - r0) * s; } }
  /* the body stops where each sleeve begins, so a sleeve never sinks into the shoulder or the side */
  /* (at the very top the thin sleeve head sits inside the shoulder instead, so the shoulder stays closed) */
  for (const [k, sd] of [[0, 1], [1, -1]]) { const A = arm[k]; let yt = 0; while (yt < H && isNaN(A.u[yt])) yt++;
    for (let y = yt; y < H; y++) { if (isNaN(A.u[y])) continue; let inner = 1e9; for (const V of [arm, armF, armB]) if (!isNaN(V[k].u[y])) inner = Math.min(inner, sd * V[k].u[y] - V[k].r[y] - 1); if (inner <= 20) continue;
      const w = Math.min(1, Math.max(0, (y - yt - 40) / 40)), lim = qi[k][y] + (Math.min(qi[k][y], inner) - qi[k][y]) * w;
      qi[k][y] = lim; qs[k][y] = Math.min(qs[k][y], Math.max(lim, qs[k][y] + (Math.max(inner, lim) - qs[k][y]) * w)); } }
  // Below the last reliable three-run row the cut-out mixes the cuff
  // and jacket. Continue the jacket to a row where both cuffs have ended.
  for (const side of [0, 1]) {
    const start = 714, end = 816;
    for (const profile of [qi[side], qs[side]]) {
      for (let y = start + 1; y < end; y++) {
        const t = (y-start)/(end-start);
        profile[y] = profile[start]*(1-t)+profile[end]*t;
      }
    }
    // Carry a full sleeve cross-section to its angled cuff plane.
    for (let y=721; y<795; y++) {
      for (const A of [arm[side],armF[side],armB[side]]) {
        A.u[y]=A.u[720]+Math.max(-.10,Math.min(.10,(A.u[720]-A.u[698])/22))*(y-720);
        A.r[y]=A.r[720];
      }
    }
  }
  /* each photograph's own outline (in its own pixels) for carving what it sees as empty */
  const lim = ext.map(E => { const L = new Float32Array(H), R = new Float32Array(H);
    for (let y = 0; y < H; y++) { let a = 1e9, b = -1e9, any = false; for (let k = -12; k <= 12; k++) { const e = E[Math.min(H - 1, Math.max(0, y + k))]; if (e) { a = Math.min(a, e[0]); b = Math.max(b, e[1]); any = true; } } L[y] = any ? a : 0; R[y] = any ? b : W - 1; }
    return { L, R }; });
  let hemY = H - 1; for (let y = 900; y < H; y++) { const e = ext[0][y]; if (!e || e[1] - e[0] < 140) { hemY = y; break; } }
  // Jacket hems and satin hems traced in the half-size fitting photographs.
  // The narrow peak in the back jacket trace is the open vent.
  const jacketEdges = [
    [[132,395],[148,402],[185,409],[218,413],[222,408],[269,405],[307,396]],
    [[154,436],[165,436],[181,442],[190,442],[211,446],[232,448],[261,442],[286,434],[316,412]],
    [[138,397],[162,421],[175,380],[173,424],[195,428],[246,428],[277,426],[281,418],[307,403]],
    [[134,395],[152,392],[164,421],[190,428],[224,432],[252,432],[277,428],[292,415]]
  ];
  const satinEdges = [
    [[114,578],[129,591],[150,587],[202,596],[220,600],[238,598],[275,605],[294,601],[301,577],[315,561]],
    [[150,578],[162,596],[161,638],[173,643],[198,643],[222,651],[244,653],[271,644],[293,640]],
    [[124,567],[148,582],[171,601],[187,618],[202,620],[218,611],[246,606],[269,594],[293,599],[310,598],[315,574]],
    [[148,609],[162,614],[185,616],[199,612],[209,633],[226,641],[241,635],[252,618],[278,606],[300,595]]
  ];
  // Vertical/slightly overhanging folds have a single lower envelope.
  const trace = (points, x) => {
    let bottom = -Infinity;
    for(let i=1;i<points.length;i++){
      const [u,v]=points[i-1], [w,z]=points[i];
      if(u!==w && x>=Math.min(u,w) && x<=Math.max(u,w))
        bottom=Math.max(bottom,v+(z-v)*(x-u)/(w-u));
    }
    return 2*(Number.isFinite(bottom)?bottom:(x<points[0][0]?points[0][1]:points[points.length-1][1]));
  };
  const measuredHems=satinEdges.map((points,k)=>Float32Array.from({length:W},(_,x)=>{
    const guide=Math.round(trace(points,x/2)), d=rgba[k];
    for(let y=guide+8;y>=guide-12;y--){
      const i=4*(y*W+x), above=i-8*W;
      if(d[i+3]>190 && d[above+3]>190 && d[i+1]>94 && d[above+1]>100) return y;
    }
    return guide;
  }));
  /* each photograph shows the hem at its own height (the side photographs sit lower); the skirt keeps one length all the way round:
     the front photograph's, with each photograph's own hem line moved up or down to it */
  const hemLevel = satinEdges.map((points,k)=>{ const a=2*points[0][0], b=2*points[points.length-1][0]; let s=0,n=0;
    for(let x=a;x<=b;x++){ s+=measuredHems[k][x]; n++; } return s/Math.max(1,n); });
  const hemShift = hemLevel.map(v=>v-hemLevel[0]);
  const satinStart = [833,904,868,875]; // first unobstructed row below each jacket
  const satinLast = [1113,1138,1122,1175]; // last full-width row above the hem folds
  const satinBottom = 2*Math.max(...satinEdges.flat().map(p=>p[1]));
  /* the stand's finial and metal cap are round and shiny: no fitted section holds their highlights still */
  const finY = (() => { for (let y = 60; y < 320; y++) { const e = ext[0][y]; if (e && e[1] - e[0] > 50) return y + 34; } return 150; })();
  const top = (() => { for (let y = 0; y < H; y++) if (ext[0][y]) return y; return 0; })();
  const VH = Math.max(Math.round((hemY - top) / .88), Math.ceil((satinBottom-top)/.92)), VY = Math.round(top - 0.06 * VH);
  const ROWS = 24, sd = new Uint8Array(H * ROWS * 4);
  const enc = (o, v) => { const qv = Math.min(65535, Math.max(0, Math.round((v + 2048) * 16))); sd[o] = qv >> 8; sd[o + 1] = qv & 255; };
  const put = (row, y, a, b) => { const o = (row * H + y) * 4; enc(o, a); enc(o + 2, b); };
  for (let y = 0; y < H; y++) {
    put(0, y, qi[0][y], qi[1][y]); put(1, y, qi[2][y], qi[3][y]); put(2, y, qs[0][y], qs[1][y]); put(3, y, qs[2][y], qs[3][y]);
    for (const s of [0, 1]) { const on = !isNaN(arm[s].u[y]) ? 1 : 0; put(4 + 2 * s, y, on ? armF[s].u[y] : 0, armV[s][y]); put(5 + 2 * s, y, on ? armF[s].r[y] : 0, on ? armRV[s][y] : 0);
      put(14 + s, y, on ? armB[s].u[y] : 0, on ? armB[s].r[y] : 0); }
    put(8, y, off[0][y], off[1][y]); put(9, y, off[2][y], off[3][y]);
    for (let k = 0; k < 4; k++) put(10 + k, y, lim[k].L[y], lim[k].R[y]);
    for(let k=0;k<4;k++){
      const sample=Math.max(satinStart[k],Math.min(satinLast[k],y));
      const e=ext[k][sample], waist=Math.min(1,Math.max(0,(sample-y)/(sample-585)));
      const mid=(e[0]+e[1])*.5, half=(e[1]-e[0])*.5*(1-.27*waist);
      put(16+k,y,mid-half,mid+half);
      if(y<W) put(20+k,y,trace(jacketEdges[k],y/2),measuredHems[k][y]);
    }
  }
  const vs = 'attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const fs = `precision highp float;varying vec2 uv;uniform sampler2D t0,t1,t2,t3,dt,mk;uniform float ang;
  const float PI=3.14159265,W=${W}.0,H=${H}.0,FX=${FX}.0,HEM=${hemY}.0,VH=${VH}.0,VW=${(VH * 0.6).toFixed(1)},VY=${VY}.0,FIN=${finY}.0;
  float dec(vec2 v){return (v.x*255.*256.+v.y*255.)/16.-2048.;}
  vec2 row(float r,float y){vec4 v=texture2D(dt,vec2((clamp(y,0.,H-1.)+.5)/H,(r+.5)/${ROWS}.0));return vec2(dec(v.rg),dec(v.ba));}
  vec4 view(float k,vec2 q){if(k<.5)return texture2D(t0,q);if(k<1.5)return texture2D(t1,q);if(k<2.5)return texture2D(t2,q);return texture2D(t3,q);}
  /* a photograph seen at a glancing angle is stretched across the surface: soften it along the cloth so it reads as shade, not streaks */
  vec4 viewSoft(float k,vec2 q,float g){vec4 c=view(k,q);if(g<.02)return c;vec3 acc=c.rgb*c.a;float wa=c.a;
   for(int i=1;i<=3;i++){float o=float(i)*5.*g;vec4 a=view(k,q+vec2(0.,o/H)),b=view(k,q-vec2(0.,o/H)),l=view(k,q+vec2(o*.5/W,0.)),r=view(k,q-vec2(o*.5/W,0.));
    acc+=a.rgb*a.a+b.rgb*b.a+l.rgb*l.a+r.rgb*r.a;wa+=a.a+b.a+l.a+r.a;}
   return vec4(acc/max(wa,1e-4),c.a);}
  vec4 radii(float y,float L){vec2 a=row(L,y),b=row(L+1.,y);return max(vec4(a,b),vec4(2.));}
  /* nearest crossing t>e of the ray O+tD with the body section (quadrant ellipse); returns -1 when none */
  float bodyRay(vec2 O,vec2 D,vec4 r,float e,float far,out vec2 Pn){float best=far>0.?-1e9:1e9;bool hit=false;Pn=vec2(0.);
   for(int q=0;q<4;q++){float rU=(q==0||q==3)?r.x:r.y,rV=(q<2)?r.z:r.w;
    float a=D.x*D.x/(rU*rU)+D.y*D.y/(rV*rV),b=2.*(O.x*D.x/(rU*rU)+O.y*D.y/(rV*rV)),c=O.x*O.x/(rU*rU)+O.y*O.y/(rV*rV)-1.;
    float di=b*b-4.*a*c;if(di<0.)continue;
    for(int g=0;g<2;g++){float t=(-b+(g==0?1.:-1.)*sqrt(di))/(2.*a);vec2 P=O+t*D;
     bool ok=(q==0&&P.x>=-.5&&P.y>=-.5)||(q==1&&P.x<=.5&&P.y>=-.5)||(q==2&&P.x<=.5&&P.y<=.5)||(q==3&&P.x>=-.5&&P.y<=.5);
     if(!ok||t<=e)continue;
     if(far>0.?t>best:t<best){best=t;hit=true;Pn=normalize(vec2(P.x/(rU*rU),P.y/(rV*rV)));}}}
   return hit?best:-1.;}
  /* sleeve section: an ellipse r wide (front photograph) and rr.y deep (side photograph) */
  float circRay(vec2 O,vec2 D,vec2 C,vec2 rr,float e,float far){vec2 S=1./rr;vec2 m=(O-C)*S,Ds=D*S;float a=dot(Ds,Ds),b=dot(m,Ds),c=dot(m,m)-1.,di=b*b-a*c;if(di<0.)return -1.;
   float s=sqrt(di),t1=(-b-s)/a,t2=(-b+s)/a;if(far>0.)return t2>e?t2:-1.;return t1>e?t1:(t2>e?t2:-1.);}
  // Clip the solid sleeve to its tilted hem. When the camera sees the
  // underside, intersect the cuff plane rather than discarding the ray.
  float cuffRay(vec2 O,vec2 D,vec2 center,vec2 radius,float y){
   if(radius.x<.5||radius.y<.5||y>779.)return -1.;
   float hit=circRay(O,D,center,radius,0.,1.);
   if(hit<0.||y<=762.)return hit;
   float limit=center.y+radius.y*(770.-y)/8.;
   if(O.y+hit*D.y<=limit)return hit;
   if(D.y<=.00001)return -1.;
   float cap=(limit-O.y)/D.y;
   vec2 q=(O+cap*D-center)/radius;
   return dot(q,q)<=1.?cap:-1.;
  }
  /* how far a sleeve stands in the way from P towards a photograph: 1 well behind it, 0 clear, soft at its edge */
  float armShade(vec2 P,vec2 D,vec2 C,vec2 rr){vec2 m=(P-C)/rr,Ds=D/rr;float t=max(-dot(m,Ds)/dot(Ds,Ds),1.);vec2 q=m+t*Ds;return 1.-smoothstep(.7,1.2,dot(q,q));}
  vec2 armN(vec2 P,vec2 C,vec2 rr){vec2 d=P-C;return normalize(d/(rr*rr));}
  /* colour of a visible point: the one photograph that faces it and is not hidden from it */
  vec4 shade(vec2 P,vec2 N,float part,float y,vec4 ri,vec2 aL,vec2 aLr,vec2 aR,vec2 aRr){
   vec4 C[4];float R[4];float wm=1e-30,wk=0.,carve=1.,hull=1.;
   float r1=0.,r2=0.;vec4 c1=vec4(0.),c2=vec4(0.);
   float vv=max(dot(N,vec2(-sin(ang),cos(ang))),.05);
   for(int k=0;k<4;k++){
    float tk=float(k)*PI*.5,ck=cos(tk),sk=sin(tk);vec2 dk=vec2(-sk,ck);
    float vis=dot(N,dk);
    float occ=0.,under=0.;
    if(part!=1.&&aLr.y>.5)under=max(under,armShade(P,dk,aL,aLr));
    if(part!=2.&&aRr.y>.5)under=max(under,armShade(P,dk,aR,aRr));
    vec2 Nn;if(part>.5&&bodyRay(P,dk,ri,1.,-1.,Nn)>0.)occ=1.;
    float d=ang-tk;d=d-2.*PI*floor((d+PI)/(2.*PI));float cd=cos(d);
    float cl=pow(max(cd,0.),8.)+1e-6*smoothstep(-1.,0.,cd);
    vec2 o=row(8.+floor(float(k)*.5),y);float ok=mod(float(k),2.)<.5?o.x:o.y;
    float px=FX+ok+P.x*ck+P.y*sk;vec2 lr=row(10.+float(k),y);vec2 q=vec2(px/W,y/H);
    carve*=1.-step(part,.5)*smoothstep(2.,6.,max(lr.x-px,px-lr.y));   /* every photograph's outline bounds the body, whichever way it faces */
    /* a photograph near the current angle decides the outline: what it shows as empty is empty, whichever way the surface faces */
    vec4 mm=texture2D(mk,q);float M=k==0?mm.r:k==1?mm.g:k==2?mm.b:mm.a;
    hull*=1.-smoothstep(.45,.8,cd)*(1.-smoothstep(.2,.6,M));
    bool sideCam=k==1||k==3;
    if(part>.5){
     vec2 center=part<1.5?aL:aR, radius=part<1.5?aLr:aRr;
     float across=sideCam?(P.y-center.y)/radius.y:(P.x-center.x)/radius.x;
     float end=sideCam?(k==1?879.:858.):(k==0?(part<1.5?756.:735.):786.);
     float cuff=770.-8.*clamp((P.y-center.y)/radius.y,-1.,1.);
     q.y=(y+smoothstep(445.,cuff,y)*(end-cuff-5.))/H;
     float sy=q.y*H;
     vec2 cameraAxis=row(8.+floor(float(k)*.5),sy);
     float offset=mod(float(k),2.)<.5?cameraAxis.x:cameraAxis.y;
     vec2 axis=row(k==2? (part<1.5?14.:15.) : (part<1.5?4.:6.),min(sy,720.));
     float armX=k==0?row(part<1.5?5.:7.,min(sy,720.)).x:axis.y;
     /* the sleeve as the viewer sees it, edge to edge, is the sleeve as this photograph shows it, edge to edge:
        a photograph is never asked for the side it only grazes, so nothing stretches and no second edge shows */
     float cv=cos(ang),sv=sin(ang),hw=sqrt(pow(radius.x*cv,2.)+pow(radius.y*sv,2.));
     float sp=clamp((dot(P-center,vec2(cv,sv)))/max(hw,1.),-1.,1.);
     if(!sideCam)q.x=(FX+offset+ck*axis.x+sp*max(1.,armX-3.))/W;
     else q.x=(FX+offset+sk*center.y+sp*max(1.,radius.y-3.))/W;
     // The silhouette belongs to the fitted tube; another photo's empty
     // armpit cannot cut horizontal slots in a solid sleeve.
     hull=1.;
    }else if(sideCam){
     vec2 bounds=k==1?vec2(342.,479.):vec2(403.,548.);
     float footprint=smoothstep(bounds.x-10.,bounds.x+9.,px)*(1.-smoothstep(bounds.y-9.,bounds.y+10.,px));
     under=max(under,footprint*smoothstep(320.,475.,y)*(1.-smoothstep(841.,886.,y)));
    }
    C[k]=viewSoft(float(k),q,part>.5?0.:1.-smoothstep(.12,.4,vis));
    C[k].a=smoothstep(.3,.75,C[k].a);
    if(part<.5 && sideCam){
      float shade=(1.-smoothstep(.62,.84,dot(C[k].rgb,vec3(.299,.587,.114))))*
        smoothstep(270.,400.,y)*(1.-smoothstep(700.,816.,y))*(1.-smoothstep(.78,.99,cd));
      C[k].rgb=mix(C[k].rgb,vec3(.83,.76,.68),shade*.32);
     }
    float face=smoothstep(-.35,.12,vis);   /* a rim turned a little away is still drawn by the photograph next to it */
    float ca=1e-4+smoothstep(.25,.7,C[k].a);
    float st=vv/max(vis,.02);   /* how much this photograph would have to stretch to cover the surface as the viewer sees it */
    float pen=1./(1.+3.*pow(max(st-1.2,0.),2.));
    pen=max(pen,.02*step(part,.5)*(1.-smoothstep(400.,460.,y)));   /* round the shoulders the photograph nearest the viewer keeps its own rim */
    R[k]=(1.-occ)*(1.-.998*under)*cl*face*pen*ca   /* prefer a photograph that shows cloth here */
        +1e-7*(1.-occ)*cl*ca;
    /* across the back (no lapels, nothing standing off the surface) each part of the cloth keeps the photograph that faces it,
       so the back panel, the band and the vents do not break into strips of two photographs as the suit turns */
    if(part<.5){float mb=smoothstep(.15,-.35,N.y);
     float Rf=(1.-occ)*(1.-.998*under)*pow(max(cd,0.),3.)*pow(max(vis,0.)+.03,4.)*ca+1e-7*(1.-occ)*cl*ca;
     R[k]=pow(max(R[k],1e-30),1.-mb)*pow(max(Rf,1e-30),mb);}   /* cloth no photograph faces (a sleeve's inner side) still takes the nearest photograph's cloth */
    if(part>.5){   /* a sleeve takes the photographs that show it whole (a side photograph shows only the sleeve nearest it), nearest first */
     float shows=part<1.5?(k==1?0.:1.):(k==3?0.:1.);
     R[k]=shows*(pow(max(cd,0.),4.)+1e-4*(1.+cd))*ca;}
    wm=max(wm,R[k]);wk=max(wk,cl);
    if(R[k]>r1){r2=r1;c2=c1;r1=R[k];c1=C[k];}else if(R[k]>r2){r2=R[k];c2=C[k];}}
   if(wm<1e-12)return vec4(0.);
   /* where the two best photographs agree, blend them softly so no seam shows; where they disagree, take one so nothing doubles */
   float agree=c1.a>.5&&c2.a>.5?1.-smoothstep(.04,.14,length(c1.rgb-c2.rgb)):0.;
   float n=part>.5?1.:mix(2.2,1.6,agree);   /* on the body, photographs that disagree still fade into each other over a hand's width */
   vec4 acc=vec4(0.);float ws=0.;
   for(int k=0;k<4;k++){float w=pow(R[k]/wm,n);acc+=vec4(C[k].rgb*C[k].a,C[k].a)*w;ws+=w;}
   float a=acc.a/max(ws,1e-6);
   /* between photographs a half-covered edge is either cloth or not; at a photograph's own angle its soft edge is kept */
   a=mix(smoothstep(.2,.6,a),a,smoothstep(.97,1.,pow(wk,1./12.)));
   a*=carve*hull;
   return vec4(acc.rgb/max(acc.a,1e-6)*a,a);}
  // Orthographic projection of the skirt's own horizontal elliptical rings.
  // Each camera supplies its measured width. The perpendicular camera gives
  // the depth; the lining continues to the waist behind the jacket.
  vec3 satinKnots(float k){
   if(k<.5)return vec3(.16,.44,.78);
   if(k<1.5)return vec3(.26,.46,.78);
   if(k<2.5)return vec3(.11,.47,.78);
   return vec3(.22,.46,.77);
  }
  // Reconstruct the overlap from a single continuous hem curve. The
  // jacket and its hem use the same horizontal coordinate in each camera.
  vec2 jacketSpan(float k,float y){
   vec2 waist,hem;
   if(k<.5){waist=vec2(145.,300.);hem=vec2(134.,306.);}
   else if(k<1.5){waist=vec2(167.,303.);hem=vec2(155.,316.);}
   else if(k<2.5){waist=vec2(149.,296.);hem=vec2(138.,307.);}
   else{waist=vec2(147.,284.);hem=vec2(133.,292.);}
   return 2.*mix(waist,hem,smoothstep(660.,842.,y));
  }
  vec4 jacketOverlap(float y,float x,out float bottom){
   float q=mod(ang/(PI*.5),4.),ka=floor(q),kb=mod(ka+1.,4.),t=fract(q);
   float blend=t*t*(3.-2.*t);
   vec2 A=jacketSpan(ka,y),B=jacketSpan(kb,y);
   float mid=.5*mix(A.x+A.y,B.x+B.y,blend);
   float radius=.5*length(vec2((A.y-A.x)*cos(t*PI*.5),(B.y-B.x)*sin(t*PI*.5)));
   float u=(x-mid)/radius, coverage=clamp(radius-abs(x-mid)+.5,0.,1.);
   float pos=clamp(.5+.5*u,0.,1.);
   vec2 sx=vec2(mix(A.x,A.y,pos),mix(B.x,B.y,pos));
   vec2 edges=vec2(row(20.+ka,sx.x).x,row(20.+kb,sx.y).x);
   bottom=mix(edges.x,edges.y,blend);
   coverage*=1.-smoothstep(bottom-1.,bottom+1.,y);
   if(coverage<=0.)return vec4(0.);
   vec2 sy=min(vec2(y)+(edges-bottom)*smoothstep(698.,bottom,y),edges-2.);
   vec4 a=view(ka,vec2(sx.x/W,sy.x/H)),b=view(kb,vec2(sx.y/W,sy.y/H));
   float mixB=smoothstep(.2,.8,blend);
   vec2 w=vec2(1.-mixB,mixB)*vec2(a.a,b.a);
   float sum=w.x+w.y;
   return vec4((a.rgb*w.x+b.rgb*w.y)/max(.001,sum),1.)*(coverage*sum);
  }
  float hemShift(float k){vec4 s=vec4(${hemShift.map(v=>v.toFixed(1)).join(',')});return k<.5?s.x:k<1.5?s.y:k<2.5?s.z:s.w;}
  vec4 satinLayer(float y,float x){
   if(y<585.)return vec4(0.);
   float quarter=mod(ang/(PI*.5),4.),ka=floor(quarter),kb=mod(ka+1.,4.);
   float t=fract(quarter),blend=t*t*(3.-2.*t);
   vec2 A=row(16.+ka,y),B=row(16.+kb,y);
   float mid=mix(A.x+A.y,B.x+B.y,blend)*.5;
   float radius=.5*length(vec2((A.y-A.x)*cos(t*PI*.5),(B.y-B.x)*sin(t*PI*.5)));
   float u=(x-mid)/max(radius,1.);
   // Track folds between corresponding highlights rather than dissolving
   // offset copies. Knots are fractions measured from the photo's left edge.
   vec3 knotsA=satinKnots(ka),knotsB=satinKnots(kb);
   vec3 knots=mix(knotsA,knotsB,blend);
   float p=clamp(.5+.5*u,0.,1.);
   vec2 uv=vec2(0.),prev=vec2(0.);float left=0.;
   for(int i=0;i<4;i++){
    vec2 next=vec2(1.);float right=1.;
    if(i<3){next=vec2(knotsA[i],knotsB[i]);right=knots[i];}
    if(p>=left && p<=right)uv=mix(prev,next,(p-left)/(right-left));
    prev=next;left=right;
   }
   // Intersect the horizontal ring in its local camera-pair frame.
   // The two texture projections travel with the visible cloth surface.
   vec2 radii=.5*vec2(A.y-A.x,B.y-B.x);
   vec2 across=vec2(cos(t*PI*.5),sin(t*PI*.5)),toward=vec2(-across.y,across.x);
   vec2 start=(x-mid)*across/radii,ray=toward/radii;
   float linear=dot(start,ray),quadratic=dot(ray,ray);
   float depth=(-linear+sqrt(max(0.,linear*linear-quadratic*(dot(start,start)-1.))))/quadratic;
   vec2 surface=start+depth*ray;
   uv=mix(uv,clamp(.5+.5*surface,0.,1.),.45);
   float xa=mix(A.x,A.y,uv.x),xb=mix(B.x,B.y,uv.y);
   vec2 edgeA=row(20.+ka,xa),edgeB=row(20.+kb,xb);
   float jacket=mix(edgeA.x,edgeB.x,blend);

   vec2 shift=vec2(hemShift(ka),hemShift(kb));
   float bottom=mix(edgeA.y-shift.x,edgeB.y-shift.y,blend);
   float coverage=clamp(radius-abs(x-mid)+.5,0.,1.)*(1.-smoothstep(bottom-3.,bottom-.5,y));
   if(coverage<=0.)return vec4(0.);
   float h=clamp((y-jacket)/max(1.,bottom-jacket),0.,1.);
   // Continue visible fabric up inside the coat without projecting the coat
   // or the stand onto the hidden skirt. Keep the photographed hem intact.
   vec2 sy=mix(vec2(edgeA.x,edgeB.x)+2.,vec2(edgeA.y,edgeB.y)-1.,h);
   // The upper skirt is hidden in the fitting photos. Extend clean satin
   // up from below the shadows instead of reusing jacket pixels in the vent.
   vec4 clearRows=vec4(${satinStart.map(n=>n.toFixed(1)).join(',')});
   vec2 first=vec2(ka<.5?clearRows.x:ka<1.5?clearRows.y:ka<2.5?clearRows.z:clearRows.w,
                   kb<.5?clearRows.x:kb<1.5?clearRows.y:kb<2.5?clearRows.z:clearRows.w)+9.;
   vec2 delta=sy-first;
   sy=first+sqrt(delta*delta+vec2(36.))+max(jacket-y,0.)*.18;
   vec2 sampleA=row(16.+ka,sy.x),sampleB=row(16.+kb,sy.y);
   vec2 sampleX=vec2(mix(sampleA.x,sampleA.y,uv.x),mix(sampleB.x,sampleB.y,uv.y));
   // At a measured view, use its original pixels for all exposed satin.
   // Fade the constraint away before the next view contributes its folds.
   vec2 measured=vec2(1.-smoothstep(0.,.22,t),smoothstep(.78,1.,t));
   vec2 directEdge=vec2(row(20.+ka,x).x,row(20.+kb,x).x);
   measured*=smoothstep(directEdge+2.,directEdge+10.,vec2(y));
   sampleX=mix(sampleX,vec2(x),measured);
   /* at a photographed angle the photograph's own pixels, stretched or eased so its hem lands on the common hem */
   vec2 ownHem=vec2(row(20.+ka,x).y,row(20.+kb,x).y)-shift;
   vec2 own=vec2(y)+shift*clamp((vec2(y)-directEdge)/max(ownHem-directEdge,vec2(1.)),0.,1.);
   sy=mix(sy,own,measured);
   xa=sampleX.x;xb=sampleX.y;
   vec4 ca=view(ka,vec2(xa/W,sy.x/H)),cb=view(kb,vec2(xb/W,sy.y/H));
   // Soft moving join around the circumference. At each camera its own
   // photograph covers the full visible face, including both silhouettes.
   float join=smoothstep(.88-1.76*blend-.12,.88-1.76*blend+.12,-u*.76);
   vec2 weights=vec2(1.-join,join)*vec2(ca.a,cb.a);
   float total=weights.x+weights.y;
   vec3 color=(ca.rgb*weights.x+cb.rgb*weights.y)/max(.001,total);
   return vec4(color,1.)*(coverage*total);
  }
  void main(){float y=VY+uv.y*VH,x=FX+(uv.x-.5)*VW;          /* the canvas shows the garment, not the whole photograph: finial to hem */
   if(y<0.||y>${satinBottom}.0+2.){gl_FragColor=vec4(0.);return;}           /* the stand below the skirt is not part of the garment */
   float c=cos(ang),s=sin(ang),xp=x-FX;
   vec4 satin=satinLayer(y,x);
   if(y>900.){gl_FragColor=satin;return;}
   vec2 D=vec2(-s,c),O=xp*vec2(c,s)-2000.*D;                  /* viewer ray from far behind, travelling towards the viewer */
   vec4 ri=radii(y,0.),ro=radii(y,2.);
   vec2 aL=row(4.,y),aLr=row(5.,y),aR=row(6.,y),aRr=row(7.,y),bL=row(14.,y),bR=row(15.,y);
   float wF=.5+.5*cos(ang);   /* near the front the sleeves are as the front photograph shows them, near the back as the back one does */
   aL.x=mix(bL.x,aL.x,wF);aLr.x=mix(bL.y,aLr.x,wF);aR.x=mix(bR.x,aR.x,wF);aRr.x=mix(bR.y,aRr.x,wF);
   // Ease the side seam outward while keeping the hem on the inner fit.
   ri=mix(ri,ro,.16*(1.-smoothstep(717.,790.,y)));
   vec2 N1,N2;float tb=bodyRay(O,D,ri,0.,1.,N1);
   if(tb<0. && y<860.){tb=bodyRay(O,D,ro,0.,1.,N2);N1=N2;}
   float tA=cuffRay(O,D,aL,aLr,y),tB=cuffRay(O,D,aR,aRr,y);
   vec4 L0=tb>0.?shade(O+tb*D,N1,0.,y,ri,aL,aLr,aR,aRr):vec4(0.);
   if(y>698.){
    float bottom;vec4 hemPanel=jacketOverlap(y,x,bottom);
    L0=mix(L0,hemPanel,smoothstep(bottom-92.,bottom-40.,y));
    if(tb<0. && L0.a>0.)tb=2000.;
   }
   vec4 L1=tA>0.?shade(O+tA*D,armN(O+tA*D,aL,aLr),1.,y,ri,aL,aLr,aR,aRr):vec4(0.);
   vec4 L2=tB>0.?shade(O+tB*D,armN(O+tB*D,aR,aRr),2.,y,ri,aL,aLr,aR,aRr):vec4(0.);
   // Light the inward-facing cuff lining from the corresponding sleeve.
   if(tA>0. && abs(y-770.+8.*(O.y+tA*D.y-aL.y)/aLr.y)<.02)
    L1=vec4(view(3.,vec2(467./W,694./H)).rgb*.88,1.);
   if(tB>0. && abs(y-770.+8.*(O.y+tB*D.y-aR.y)/aRr.y)<.02)
    L2=vec4(view(1.,vec2(410./W,694./H)).rgb*.88,1.);
   float t0=tb>0.?tb:-1e9,t1=tA>0.?tA:-1e9,t2=tB>0.?tB:-1e9;
   /* sort three layers by distance (larger t is nearer the viewer) */
   vec4 a=L0,b=L1,cc=L2;float ta=t0,tb2=t1,tc=t2;
   if(tb2>ta){vec4 q=a;a=b;b=q;float u=ta;ta=tb2;tb2=u;}
   if(tc>ta){vec4 q=a;a=cc;cc=q;float u=ta;ta=tc;tc=u;}
   if(tc>tb2){vec4 q=b;b=cc;cc=q;float u=tb2;tb2=tc;tc=u;}
   /* where the sleeve head and the shoulder meet, the two surfaces cross row by row: blend them over a few pixels of depth
      so the seam is a soft join, not a saw edge */
   float fz=tb2>-1e8?.5+.5*smoothstep(0.,7.,ta-tb2):1.;
   vec4 col=a*fz;col+=b*(1.-col.a);col+=cc*(1.-col.a);
   col+=satin*(1.-col.a);
   // The round metal finial shares a vertical axis in all four views.
   // Hold its highlight in studio light throughout the turn.
   if(y<FIN+8.){
    vec4 cap=view(0.,vec2(x/W,y/H));cap.rgb*=cap.a;
    col=mix(cap,col,smoothstep(FIN-8.,FIN+8.,y));}
   gl_FragColor=col;}`;
  const sh = (ty, src) => { const o = gl.createShader(ty); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr);
  const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const lp = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
  const tex = (unit, src, w, h, data) => { gl.activeTexture(gl.TEXTURE0 + unit); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, data ? gl.NEAREST : gl.LINEAR);
    if (data) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); else { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); } };
  /* the cut-out's soft edge carries the old background's tint (light on one photograph, dark on another): give every edge pixel
     the colour of the cloth just inside it, so a rim turned towards the viewer shows cloth, not a halo */
  const clean = d => { const o = new Uint8Array(d), N = W * H, src = new Int32Array(N).fill(-1), dist = new Uint8Array(N).fill(255), R = 12, OK = 235;
    for (let y = 0; y < H; y++) { const r0 = y * W;
      for (let pass = 0; pass < 2; pass++) { let last = -1;
        for (let j = 0; j < W; j++) { const x = pass ? W - 1 - j : j, i = r0 + x;
          if (d[i * 4 + 3] >= OK) { last = x; dist[i] = 0; src[i] = i; } else if (last >= 0) { const dd = Math.abs(x - last); if (dd <= R && dd < dist[i]) { dist[i] = dd; src[i] = r0 + last; } } } } }
    for (let x = 0; x < W; x++) for (let pass = 0; pass < 2; pass++) { let last = -1;
      for (let j = 0; j < H; j++) { const y = pass ? H - 1 - j : j, i = y * W + x;
        if (d[i * 4 + 3] >= OK) last = y; else if (last >= 0 && dist[i] === 255) { const dd = Math.abs(y - last); if (dd <= R) { dist[i] = 254; src[i] = last * W + x; } } } }
    for (let i = 0; i < N; i++) if (dist[i] > 0 && src[i] >= 0) { const s4 = src[i] * 4, i4 = i * 4; o[i4] = d[s4]; o[i4 + 1] = d[s4 + 1]; o[i4 + 2] = d[s4 + 2]; }
    return o; };
  rgba.forEach((d, k) => { gl.activeTexture(gl.TEXTURE0 + k); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, clean(d));
    gl.uniform1i(gl.getUniformLocation(pr, 't' + k), k); });
  /* the four outlines, widened by a few pixels for the cut-out's own wobble, one per channel */
  const md = new Uint8Array(W * H * 4), tmp = new Uint8Array(W * H), DIL = 8;
  rgba.forEach((d, k) => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let m = 0; for (let e = -DIL; e <= DIL; e++) { const xx = x + e; if (xx >= 0 && xx < W && d[(y * W + xx) * 4 + 3] > 128) { m = 255; break; } } tmp[y * W + x] = m; }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let m = 0; for (let e = -DIL; e <= DIL; e++) { const yy = y + e; if (yy >= 0 && yy < H && tmp[yy * W + x]) { m = 255; break; } } md[(y * W + x) * 4 + k] = m; }
    /* soften it along the height so a row's ragged cut does not punch a row of holes */
    for (let x = 0; x < W; x++) { let acc = 0; const R = 6, col = new Uint16Array(H); for (let y = 0; y < H; y++) col[y] = md[(y * W + x) * 4 + k];
      for (let y = -R; y < H; y++) { if (y + R < H) acc += col[y + R]; if (y - R - 1 >= 0) acc -= col[y - R - 1]; if (y >= 0) md[(y * W + x) * 4 + k] = Math.round(acc / (2 * R + 1)); } } });
  gl.activeTexture(gl.TEXTURE5); const mt = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, mt);
  for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
  for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, md); gl.uniform1i(gl.getUniformLocation(pr, 'mk'), 5);
  tex(4, null, H, ROWS, sd); gl.uniform1i(gl.getUniformLocation(pr, 'dt'), 4);
  const uAng = gl.getUniformLocation(pr, 'ang');
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  canvas.dataset.renderer = 'suit-body';
  return f => {
    const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(uAng, f * Math.PI / 2); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
}

function startTurn(el, angles) {
  const imgs = [...el.querySelectorAll('.stage img')], n = imgs.length, label = el.querySelector('.angle b');
  const canvas = el.querySelector('canvas.gl');
  let a = 0, drag = null, idle = 2, raf, vel = 0, lastLab = '', gl = null, last = performance.now();
  const studio = el.classList.contains('tailoring-turn');
  let transition=null;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const SPEED = studio ? 0 : 0.18;
  let previousAngle = a, sway = 0, swayVelocity = 0;
  /* fringe physics: two pendulum-like springs (short and long strands) for the trailing angle, one for the outward swing */
  const phys = { lag1: 0, lag2: 0, flare: 0, time: 0 }, pv = { lag1: 0, lag2: 0, flare: 0 }; // quarter-turns per second (≈17 s for a full turn)
  function fade() {
    const f = ((a % n) + n) % n, i0 = Math.floor(f), i1 = (i0 + 1) % n, m = f - i0;
    imgs.forEach((im, i) => { im.style.opacity = (i === i0 ? 1 - m : i === i1 ? m : 0).toFixed(3); im.style.transform = `scaleX(${(i === i0 ? 1 - 0.12 * m : i === i1 ? 0.88 + 0.12 * m : 1).toFixed(3)})`; });
  }
  function draw() {
    if (gl) gl(a, gl.physics ? (el._phys || phys) : 0); else fade();
    const f = ((a % n) + n) % n, lab = t(angles[Math.round(f) % n]);
    if (lab !== lastLab) { label.textContent = lab; lastLab = lab; }
  }
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (transition) {
      const f=Math.min(1,(now-transition.start)/460);
      a=transition.from+(transition.to-transition.from)*f*f*(3-2*f);
      if(f===1)transition=null;
    } else if (!drag) {
      idle += dt;
      const dwell = 1;                                   /* an even turn, no slowing at the photographs */
      const speed = reduced.matches ? 0 : SPEED * dwell * Math.min(1, Math.max(0, idle - 1) / 1.2);
      a += (speed + vel) * dt;
      vel *= Math.exp(-5 * dt);
    }
    const sa = a, angularSpeed = (sa - previousAngle) / Math.max(dt, .001);
    previousAngle = sa;
    const target = Math.max(-12, Math.min(12, -angularSpeed * 7));
    swayVelocity += ((target - sway) * 45 - swayVelocity * 8) * dt;
    sway += swayVelocity * dt;
    if (gl && gl.physics) {
      const w = Math.max(-9, Math.min(9, angularSpeed * Math.PI / 2));          /* rad/s */
      const lagT = Math.max(-0.36, Math.min(0.36, 0.10 * w)), flT = Math.min(0.24, 0.035 * w * w);
      const spring = (k, kk, c, target) => { pv[k] += (kk * (target - phys[k]) - c * pv[k]) * dt; phys[k] += pv[k] * dt; };
      spring('lag1', 34, 3.2, lagT); spring('lag2', 15, 1.6, lagT * 1.15); spring('flare', 20, 5.5, flT);
      phys.time += dt;
    }
    draw(); raf = requestAnimationFrame(loop);
  }
  /* resolves on load or error; a frame that had already failed counts as done (it used to wait forever) */
  const ready = () => Promise.all(imgs.map(im => im.complete ? Promise.resolve() : new Promise(r => { im.onload = r; im.onerror = r; })));
  /* a frame that failed to load shows the nearest frame that did, and the viewer keeps to the plain cross-fade */
  const patchMissing = async () => {
    const ok = imgs.map(im => im.naturalWidth > 0);
    if (ok.every(Boolean) || !ok.some(Boolean)) return false;
    imgs.forEach((im, i) => { if (ok[i]) return; for (let d = 1; d < n; d++) { const j = ok[(i + d) % n] ? (i + d) % n : ok[(i - d + n) % n] ? (i - d + n) % n : -1; if (j >= 0) { im.src = imgs[j].src; break; } } });
    await ready(); return true;
  };
  /* home: only the dress itself turns the dress; the empty parts of its box pass the drag to the floating gallery behind */
  const scene = el.id === 'turn' && document.getElementById('void');
  let masks = null; const MS = 8;
  const buildMasks = () => { try {
    const W = imgs[0].naturalWidth, H = imgs[0].naturalHeight, mw = Math.ceil(W / MS), mh = Math.ceil(H / MS), R = 4;
    const c = document.createElement('canvas'); c.width = mw; c.height = mh; const x = c.getContext('2d', { willReadFrequently: true });
    masks = imgs.map(im => {
      x.clearRect(0, 0, mw, mh); x.drawImage(im, 0, 0, mw, mh); const d = x.getImageData(0, 0, mw, mh).data;
      const m = new Uint8Array(mw * mh), h = new Uint8Array(mw * mh);
      for (let y = 0; y < mh; y++) for (let k = 0; k < mw; k++) if (d[(y * mw + k) * 4 + 3] > 10) for (let j = Math.max(0, k - R); j <= Math.min(mw - 1, k + R); j++) h[y * mw + j] = 1;
      for (let y = 0; y < mh; y++) for (let k = 0; k < mw; k++) if (h[y * mw + k]) for (let j = Math.max(0, y - R); j <= Math.min(mh - 1, y + R); j++) m[j * mw + k] = 1;
      return m;
    });
    masks.w = mw; masks.h = mh;
  } catch (e) { masks = null; } };
  const onDress = (cx, cy) => {
    if (!masks) return true;
    const r = el.getBoundingClientRect(), iw = imgs[0].naturalWidth, ih = imgs[0].naturalHeight, s = Math.min(r.width / iw, r.height / ih);
    const u = Math.floor((cx - (r.left + (r.width - iw * s) / 2)) / s / MS), v = Math.floor((cy - (r.bottom - ih * s)) / s / MS);
    if (u < 0 || v < 0 || u >= masks.w || v >= masks.h) return false;
    const f = ((a % n) + n) % n, i0 = Math.floor(f) % n, i1 = (i0 + 1) % n;
    return !!(masks[i0][v * masks.w + u] || masks[i1][v * masks.w + u]);
  };
  if (n >= 2) ready().then(async () => {
    if (!el.isConnected) return;
    if (await patchMissing() || !canvas) { draw(); return; }
    if (scene) buildMasks();
    const baseSrc = imgs.map(im => /\/dress-\d\.webp(\?|$)/.test(im.src) ? im.src.replace(/dress-(\d)\.webp/, 'dress-base-$1.webp') : null);
    const loadImg = src => new Promise(r => { if (!src) return r(null); const b = new Image(); b.crossOrigin = 'anonymous'; b.onload = () => r(b); b.onerror = () => r(null); b.src = src; });
    const bases = await Promise.all(baseSrc.map(loadImg));
    if (!el.isConnected) return;
    let lower = null; try { lower = JSON.parse(el.dataset.lower || 'null'); } catch (e) {}
    if (lower && lower.src && lower.src.length >= 2) {
      const li = await Promise.all(lower.src.map(loadImg)), gi = await Promise.all((lower.garment || []).map(loadImg));
      if (!el.isConnected) return;
      const gOk = gi.length && gi.every(Boolean) ? gi : null;
      if (lower.strands && gOk && li.every(Boolean) && !/[?&]renderer=(layers|vd)/.test(location.search)) {
        /* two layers: underneath, the lace below the hem and the simulated wax threads (the earlier renderer);
           on top, the dress form, the shoulder drape and the garment projected from the four photographs
           (exact at the photographed angles) */
        try {
          const under = document.createElement('canvas'); under.className = 'gl gl-under'; canvas.before(under);
          const low = turnGL3(under, imgs, li, lower.angles, gOk, { lowerOnly: true, noForm: true });
          /* the photographs with everything below the skirt taken out (the fringe, the lace below the hem and the
             wrapped base come from the layer underneath) */
          const cut = imgs.map((im, k) => {
            const W = im.naturalWidth, H = im.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = H;
            const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const f = x.getImageData(0, 0, W, H);
            const g2 = document.createElement('canvas'); g2.width = W; g2.height = H; const gx = g2.getContext('2d', { willReadFrequently: true }); gx.drawImage(gOk[k], 0, 0); const g = gx.getImageData(0, 0, W, H).data;
            const bottom = new Float32Array(W).fill(-1); let minB = H;
            for (let xx = 0; xx < W; xx++) for (let y = H - 1; y >= 0; y--) if (g[(y * W + xx) * 4 + 3] > 128) { bottom[xx] = y; break; }
            for (let xx = 0; xx < W; xx++) if (bottom[xx] > H * .5) minB = Math.min(minB, bottom[xx]);
            for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
              const i = (y * W + xx) * 4, b = bottom[xx] > H * .5 ? bottom[xx] : minB;
              if (y > b - 2) { const a = g[i + 3]; f.data[i] = g[i]; f.data[i + 1] = g[i + 1]; f.data[i + 2] = g[i + 2]; f.data[i + 3] = Math.min(f.data[i + 3], a); }
            }
            x.putImageData(f, 0, 0);
            Object.defineProperty(c, 'naturalWidth', { value: W }); Object.defineProperty(c, 'naturalHeight', { value: H });
            return c;
          });
          const top = turnVD(canvas, cut, gOk, { fringe: false, fullFront: true });
          if (low && top) { gl = (f, ph) => { low(f, ph); top(f, ph); }; gl.physics = true; canvas.dataset.renderer = 'garment-over-layers'; }
          else under.remove();
        } catch (e) { console.warn(e); gl = null; el.querySelectorAll('canvas.gl-under').forEach(c => c.remove()); }
      }
      if (!gl && lower.strands && gOk && !/[?&]renderer=layers/.test(location.search)) { try { gl = turnVD(canvas, imgs, gOk); } catch (e) { console.warn(e); gl = null; } }
      if (!gl && li.every(Boolean) && lower.strands && gOk) { try { gl = turnGL3(canvas, imgs, li, lower.angles, gOk); } catch (e) { console.warn(e); gl = null; } }
      if (!gl && li.every(Boolean)) { try { gl = turnGL2(canvas, imgs, li, lower.angles, gOk); } catch (e) { console.warn(e); gl = null; } }
    }
    if (studio && !/[?&]renderer=suit/.test(location.search)) { try { gl = turnVD(canvas, imgs, null, Object.assign({ form: false, fringe: false, dir: 1, marks: suitMarks, union: true, arms: true, armRows: true, level: true, skirtEnv: true, flow: { src: 'media/tailoring-flow.png', n: 15, s: .5, tile: [60, 100] }, selPow: 2.5 }, (() => { try { return JSON.parse(decodeURIComponent((location.search.match(/[?&]suit=([^&]+)/) || [])[1] || '{}')); } catch (e) { return {}; } })())); } catch (err) { console.warn(err); gl = null; } }
    if (studio && !gl) { try { gl = suitGL(canvas, imgs); } catch (err) { console.warn(err); } }
    if (!gl) { try { gl = turnGL(canvas, imgs, bases, el.hasAttribute('data-nostand')); } catch (e) { gl = null; } }
    if (gl) { el.classList.add('gl-on'); draw(); }
  });
  el.addEventListener('pointerdown', e => { if (e.target.closest('a, button')) return;
    if (scene && !drag && !onDress(e.clientX, e.clientY)) { scene.dispatchEvent(new PointerEvent('pointerdown', e)); return; }
    e.stopPropagation(); transition=null; drag = { x: e.clientX, a, lx: e.clientX, time: performance.now() }; idle = 0; vel = 0; el.setPointerCapture(e.pointerId); el.classList.add('drag'); });
  el.addEventListener('pointermove', e => { if (scene && !drag && e.pointerType === 'mouse') el.style.cursor = scene.classList.contains('drag') ? 'grabbing' : onDress(e.clientX, e.clientY) ? '' : 'grab';
    if (!drag) return; a = drag.a - (e.clientX - drag.x) / 160; const now = performance.now();
    vel = Math.max(-3, Math.min(3, -(e.clientX - drag.lx) / 160 / Math.max(.012, (now - drag.time) / 1000)));
    drag.time = now; drag.lx = e.clientX; });
  const end = () => { drag = null; idle = 0; el.classList.remove('drag'); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  el.turnBy = step => { const to=Math.round(transition ? transition.to : a)+step; vel=0; if(reduced.matches)el.setAngle(to); else transition={from:a,to,start:performance.now()}; };
  el.setAngle = v => { transition=null; a = v; vel = 0; idle = -1e9; draw(); };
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
    if (!editing) return `<a class="row rv" data-route href="${link('c/' + s.id)}">${inner}</a>`;
    return `<div class="row erow" data-sp="${p}">${tb([`<a data-route href="${link('c/' + s.id)}">${E('open')} ↗</a>`, B('sup', '↑', `aria-label="${E('up')}"`), B('sdn', '↓', `aria-label="${E('down')}"`)])}${inner}
      <div class="ecover">${eimg(p + '.cover', E('cover'))}</div></div>`;
  }).join('');
  const minis = extras().map(s => `
    <a data-route href="${link('c/' + s.id)}" class="rv">${s.cover ? `<img src="${esc(thumb(s.cover))}" alt="" loading="lazy">` : '<span class="empty"></span>'}
      <div><div class="kick">${esc(t(s.season))}</div><h4>${esc(t(s.title))}</h4><p>${esc(t(s.intro))}</p></div></a>`).join('');
  app.innerHTML = `<section class="index">
    ${tx('ui.collections', 'h1', 'rv')}
    ${tx('ui.indexLead', 'p', 'lead rv')}
    <div class="rows">${rows}</div>
    ${editing ? `<div class="enew"><button type="button" class="eadd" data-a="snew" data-kind="collection">${E('newSeries')}</button><button type="button" class="eadd" data-a="snew" data-kind="extra">${E('newExtra')}</button></div>` : ''}
    <div class="also"><h3>${esc(ui('also'))}</h3><div class="mini">${minis}</div></div>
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
const tailoringPhotoOrder = [0,3,2,1];
function tailoringSection() {
  const frames = tailoringAngles.map((angle,i) => `<img src="media/tailoring-turn-${tailoringPhotoOrder[i]}.webp" alt="${esc(t(angle))}" style="opacity:${i === 0 ? 1 : 0}">`).join('');
  return `<section class="blk tailoring"><div class="blk-head"><h2>${t(viewText.title)}</h2><p>${t(viewText.hint)}</p></div>
    <div class="tailoring-panel"><div class="turn tailoring-turn"><div class="stage">${frames}</div><canvas class="gl" aria-hidden="true"></canvas><div class="angle"><b></b></div></div></div>
    <div class="turn-controls"><button type="button" data-step="-1" aria-label="${t(viewText.previous)}">‹</button><button type="button" data-photo>${t(viewText.photo)}</button><button type="button" data-step="1" aria-label="${t(viewText.next)}">›</button></div></section>`;
}
function bindTailoring() {
  const el = app.querySelector('.tailoring-turn');
  startTurn(el,tailoringAngles);
  for (const btn of app.querySelectorAll('[data-step]')) btn.onclick = () => el.turnBy(Number(btn.dataset.step));
  app.querySelector('[data-photo]').onclick = () => openLB(tailoringAngles.map((angle,i) => ['tailoring-detail-'+tailoringPhotoOrder[i],angle]),Math.round(el.getAngle()) % 4);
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
  /* Construction: the suit in the round comes first, before the photographed sections */
  if (id === 'studio' && !editing) html += tailoringSection();
  s.blocks.forEach((b, j) => {
    if (editing) html += addSecBtn(p, j);
    html += block(b, s, `${p}.blocks.${j}`);
  });
  if (editing) html += addSecBtn(p, s.blocks.length);
  const sphTitle = s.sphereTitle ? p + '.sphereTitle' : 'ui.process';
  if (editing) html += `<section class="blk"><div class="blk-head">${tx(p + '.sphereTitle', 'h2', '', t(C.ui.process))}<p>${E('sphere')}</p></div>${elist(p + '.sphere', 'key', [], 'small')}</section>`;
  else if (s.sphere && s.sphere.length) html += `<section class="sphere-wrap"><div class="blk-head rv"><h2>${esc(t(getP(sphTitle)))}</h2><p>${esc(ui('processHint'))}</p></div><div class="sphere" id="sphere"><div class="hint">${esc(ui('processHint'))}</div></div></section>`;
  html += notesBlock(s, p);
  if (editing || (s.credits && s.credits.length)) html += `<section class="blk"><div class="blk-head rv"><h2>${esc(ui('credits'))}</h2><p></p></div>${credits(p + '.credits')}</section>`;
  const order = [...collections(), ...extras()];
  const nx = order[(order.indexOf(s) + 1) % order.length];
  html += `<section class="end">
      <a class="nextlink" data-route href="${link('c/' + nx.id)}"><span>${esc(ui('nextCollection'))} →</span><b>${esc(t(nx.title))}</b></a>
      <div class="cta"><p>${esc(ui('lookingFor'))}</p><a class="btn" data-route href="${link('collections')}">← ${esc(ui('back'))}</a></div>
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
    return `<section class="blk eblk" data-bp="${bp}"><div class="ebar">${colsCtl}${B('bup', '↑', `aria-label="${E('up')}"`)}${B('bdn', '↓', `aria-label="${E('down')}"`)}${B('bdup', '⧉ ' + E('dup'))}${B('bdel', '✕ ' + E('del'))}</div>${inner}</section>`;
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
      return wrap(head(b, bp) + `<div class="${cls} ${b.small ? 'small' : ''}${b.tight ? ' tight' : ''}" style="--cols:${b.cols || 3}">${items.map((it, i) => fig(it[0], it[1], g, i, { wide: (b.cols || 3) <= 2 })).join('')}</div>`);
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
            ${i === b.turn && t(b.turnLabel) ? `<span class="turnlabel">${esc(t(b.turnLabel))}</span>` : ''}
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
  window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); // scroll/pinch no longer leaves it stuck
  raf = requestAnimationFrame(frame);
  cleanup.push(() => { cancelAnimationFrame(raf); vis.disconnect(); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); });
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
        ${editing ? `<div class="acts">${B('cv', E('cv'))}${tx('email', 'span', 'btn', E('email'))}</div>` : ''}
        ${tx('ui.lookingFor', 'p', 'mat look')}
        ${editing ? '' : `<div class="contact"><a class="mail" href="mailto:${esc(C.email)}">${esc(C.email)}</a><a class="mail" href="${esc(resumeHref())}" data-cv target="_blank" rel="noopener">${esc(ui('resume'))} ↓</a></div>`}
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
    <section class="end">
      <div class="cta"><a class="btn" data-route href="${link('collections')}">${esc(ui('viewAll'))} →</a></div></section>
    ${foot(true)}</article>`;
  bindFigures();
}

/* ---------- router ---------- */
function route() {
  cleanup.forEach(f => f()); cleanup = [];
  const r = parse();
  lang = LANGS.includes(r.lang) ? r.lang : 'en';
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
  const backTo = performance.now() - linkNav > 1000 ? scrollPos[routeKey()] : 0; linkNav = 0;
  if (keepScroll != null) { const k = keepScroll; keepScroll = null; requestAnimationFrame(() => requestAnimationFrame(() => scrollTo(0, k > 1 ? k : k * document.documentElement.scrollHeight))); }
  else if (backTo) { scrollTo(0, 0); restoreScroll(backTo); }
  else scrollTo(0, 0);
  onScrollNav();
}
function onScrollNav() { const home = !parse().parts[0]; nav.classList.toggle('solid', !home && scrollY > 30); }
addEventListener('scroll', onScrollNav, { passive: true });
/* back/forward returns to where the visitor was on that page; following a link still starts at the top */
const scrollPos = {};
const routeKey = () => location.pathname + location.search;
let previousRoute = routeKey(), linkNav = 0;
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
function navigate(href, replace = false) {
  scrollPos[previousRoute] = scrollY;
  const next = new URL(href, location.href);
  for (const [name, value] of new URLSearchParams(location.search)) {
    if (name !== 'page' && !next.searchParams.has(name)) next.searchParams.set(name, value);
  }
  if (replace || next.href !== location.href) history[replace ? 'replaceState' : 'pushState'](null, '', next);
  previousRoute = routeKey();
  linkNav = performance.now();
  route();
}
document.addEventListener('click', e => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest('a[data-route]');
  if (!a || a.target || a.hasAttribute('download')) return;
  e.preventDefault();
  navigate(a.href);
});
addEventListener('popstate', () => {
  scrollPos[previousRoute] = scrollY;
  previousRoute = routeKey();
  route();
});
function restoreScroll(y) {
  const t0 = performance.now();
  const go = () => { scrollTo(0, y); if (Math.abs(scrollY - y) > 2 && performance.now() - t0 < 1500) setTimeout(go, 100); }; // waits for images that set the page height
  requestAnimationFrame(() => requestAnimationFrame(go));
}
function canonicalizeHash() {
  // A trailing # is present in href even though Location.hash is empty.
  if (!location.hash && location.href.endsWith('#')) {
    history.replaceState(history.state, '', location.href.slice(0, -1));
    return false;
  }
  if (!location.hash) return false;
  const r = parse();
  navigate(link(r.name, r.lang || 'en'), true);
  return true;
}
addEventListener('hashchange', () => { if (!canonicalizeHash()) route(); });

/* =====================================================================
   EDITOR — visible only to people who can edit this artifact (the owner),
   or locally with ?edit in the address.
   ===================================================================== */
const hist = [];
let pendingSnap = null;
const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return String(h); };
let BASE = hash(ORIG);
function snapshot() { hist.push(JSON.stringify(C)); if (hist.length > 60) hist.shift(); }
let saveT = 0;
function dirty() {
  dirtyFlag = true;
  clearTimeout(saveT);
  saveT = setTimeout(() => { try { localStorage.setItem(DKEY, JSON.stringify({ base: BASE, orig: ORIG, data: JSON.stringify(C) })); } catch (e) {} }, 400);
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
      <button type="button" class="ebtn" data-e="off">${E('exit')}</button>${caps.github ? `<button type="button" class="ebtn" data-e="signout">${E('ghSignout')}</button>` : ''}`;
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
  else if (a === 'signout') ghSignout();
}
let previewMode = false;
function startEditing() {
  try { sessionStorage.setItem('zj-editing', '1'); } catch (x) {}
  editing = true; previewMode = false; document.body.classList.add('editing');
  if (!dirtyFlag) {
    try {
      const d = JSON.parse(localStorage.getItem(DKEY) || 'null');
      if (d && d.base === BASE && d.data !== JSON.stringify(C)) { C = JSON.parse(d.data); dirtyFlag = true; }
      else if (d && d.base !== BASE) {
        /* a draft made on an older version of the site: carry its changes over onto this version */
        if (d.orig && d.data !== d.orig) { C = merge3(JSON.parse(d.orig), JSON.parse(d.data), JSON.parse(ORIG)).out; dirtyFlag = true; }
        else localStorage.removeItem(DKEY);
      }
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
<link rel="stylesheet" href="css/site.css?v=${Date.now().toString(36)}">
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
<script src="js/app.js?v=${Date.now().toString(36)}"></script>
</body>
</html>
`;
}
async function publish(btn) {
  if (caps.github) return ghPublish(btn);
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
    try { localStorage.setItem(DKEY, JSON.stringify({ base: BASE, orig: ORIG, data: JSON.stringify(C) })); } catch (x) {}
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
  if (!caps.assets && !caps.github) { toast(E('noUpload')); throw new Error('noassets'); }
  let blob = file, w = 0, h = 0;
  if (file.type.startsWith('image/')) { try { ({ blob, w, h } = await prepImage(file)); } catch (e) { toast(E('heic')); throw e; } }
  if (blob.size > 20 * 1024 * 1024) { toast(E('tooBig')); throw new Error('big'); }
  if (!w && /^image\/(gif|png|jpe?g|webp)/.test(blob.type)) { try { const b = await createImageBitmap(blob); w = b.width; h = b.height; } catch (x) {} }
  const r = caps.github ? { url: await ghUpload(blob, file.name) } : await caps.assets.upload(blob);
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
    case 'dup': mutate(() => { const L = getP(lp); L.splice(i + 1, 0, JSON.parse(JSON.stringify(L[i]))); }); break;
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
    case 'bdup': { const ks = P(bp), j = +ks.pop(); mutate(() => { const L = getP(ks.join('.')); L.splice(j + 1, 0, JSON.parse(JSON.stringify(L[j]))); }); break; }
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
    case 'sdel': twice(btn, () => { const s = getP(btn.dataset.sp); snapshot(); C.series.splice(C.series.indexOf(s), 1); C.gallery = (C.gallery || []).filter(g => g[1] !== s.id); dirty(); navigate(link('collections')); }); break;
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
      dirty(); navigate(link('c/' + id));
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

/* ---------- GitHub editing: the small gear at the foot of About ----------
   The site is a static GitHub Pages export, so edits are written straight to the
   repository with a fine-grained token that the owner pastes once per device.
   Uploads go to dist/media/u/; Publish rewrites only the content JSON inside
   dist/index.html (merged with anything changed on the site since the page loaded),
   and the repository's workflow republishes the site. */
const GH = { repo: 'zitongportfolio/zitongportfolio.github.io', branch: 'main', file: 'dist/index.html', key: 'zj-gh-token' };
let ghToken = ''; try { ghToken = localStorage.getItem(GH.key) || ''; } catch (x) {}
async function gh(path, opt = {}) {
  const r = await fetch(`https://api.github.com/repos/${GH.repo}${path}`, { cache: 'no-store', ...opt,
    headers: { Authorization: `Bearer ${ghToken}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(opt.headers || {}) } });
  if (!r.ok) { let m = ''; try { m = (await r.json()).message; } catch (x) {} const e = new Error(m || String(r.status)); e.status = r.status; throw e; }
  return r;
}
const b64bytes = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const b64text = txt => b64bytes(new TextEncoder().encode(txt));
const unb64 = b => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, '')), c => c.charCodeAt(0)));
const EXT = { 'image/webp': 'webp', 'image/gif': 'gif', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/svg+xml': 'svg', 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov', 'application/pdf': 'pdf' };
async function ghUpload(blob, name) {
  const ext = EXT[blob.type] || ((name || '').match(/\.(\w{2,5})$/) || [, 'bin'])[1].toLowerCase();
  const path = `media/u/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}.${ext}`;
  try {
    await gh(`/contents/dist/${path}`, { method: 'PUT', body: JSON.stringify({ message: `Add ${path} from the site editor`, content: b64bytes(new Uint8Array(await blob.arrayBuffer())), branch: GH.branch }) });
  } catch (e) { toast(e.status === 403 || e.status === 404 ? E('ghNoWrite') : E('failed') + e.message, 7000); throw e; }
  blobUrls[path] = URL.createObjectURL(blob);
  return path;
}
/* three-way merge, one unit per top-level key and per series: what I changed wins,
   everything else keeps the newest version from the site */
function merge3(base, mine, theirs) {
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const out = JSON.parse(JSON.stringify(theirs)), clash = [];
  for (const k of new Set([...Object.keys(base), ...Object.keys(mine)])) {
    if (k === 'series' || k === 'dims' || same(base[k], mine[k])) continue;
    if (!same(base[k], theirs[k]) && !same(mine[k], theirs[k])) clash.push(k);
    if (mine[k] === undefined) delete out[k]; else out[k] = JSON.parse(JSON.stringify(mine[k]));
  }
  out.dims = Object.assign({}, theirs.dims || {}, mine.dims || {});
  const find = (L, id) => (L || []).find(x => x.id === id);
  out.series = out.series || [];
  for (const id of new Set([...(base.series || []), ...(mine.series || [])].map(x => x.id))) {
    const b = find(base.series, id), m = find(mine.series, id), t = find(out.series, id);
    if (same(b, m)) continue;
    if (!same(b, t) && !same(m, t)) clash.push(t ? t2(t.title) || id : id);
    const at = out.series.indexOf(t);
    if (!m) { if (at >= 0) out.series.splice(at, 1); }
    else if (at >= 0) out.series[at] = JSON.parse(JSON.stringify(m)); else out.series.push(JSON.parse(JSON.stringify(m)));
  }
  return { out, clash };
}
const t2 = v => v == null ? '' : typeof v === 'string' ? v : (v[lang] || v.en || '');
let clashArmed = 0;
async function ghPublish(btn) {
  const label = btn.textContent;
  btn.disabled = true; btn.textContent = E('publishing');
  const done = () => { btn.disabled = false; btn.textContent = label; };
  try {
    for (let attempt = 0; attempt < 2; attempt++) {
      const meta = await (await gh(`/contents/${GH.file}?ref=${GH.branch}`)).json();
      const html = meta.content ? unb64(meta.content) : await (await gh(`/contents/${GH.file}?ref=${GH.branch}`, { headers: { Accept: 'application/vnd.github.raw+json' } })).text();
      const m = html.match(/(<script id="content" type="application\/json">)([\s\S]*?)(<\/script>)/);
      if (!m) throw new Error('content block missing');
      const theirs = JSON.parse(m[2]);
      const { out, clash } = merge3(JSON.parse(ORIG), C, theirs);
      if (clash.length && Date.now() - clashArmed > 8000) { clashArmed = Date.now(); toast(E('ghClash').replace('{x}', clash.join('、')), 9000); done(); return; }
      const json = JSON.stringify(out).replace(/</g, '\\u003c');
      if (json === m[2]) { toast(E('ghNothing')); finish(json); done(); return; }
      const next = html.slice(0, m.index + m[1].length) + json + html.slice(m.index + m[1].length + m[2].length);
      try {
        await gh(`/contents/${GH.file}`, { method: 'PUT', body: JSON.stringify({ message: 'Update site content from the site editor', content: b64text(next), sha: meta.sha, branch: GH.branch }) });
      } catch (e) { if (e.status === 409 && !attempt) continue; throw e; }
      finish(json); toast(E('ghLive'), 7000); done(); return;
    }
  } catch (err) {
    try { localStorage.setItem(DKEY, JSON.stringify({ base: BASE, orig: ORIG, data: JSON.stringify(C) })); } catch (x) {}
    toast(err.status === 403 || err.status === 404 ? E('ghNoWrite') : E('failed') + (err.message || ''), 8000); done();
  }
  function finish(json) {
    clashArmed = 0; ORIG = json; BASE = hash(ORIG); C = JSON.parse(json); hist.length = 0; dirtyFlag = false;
    try { localStorage.removeItem(DKEY); } catch (x) {}
    renderBar(); rerender();
  }
}
async function ghCheck() {
  const r = await gh('');
  const j = await r.json();
  if (j.permissions && j.permissions.push === false) { const e = new Error('nowrite'); e.status = 403; throw e; }
  return true;
}
function ghStart() {
  caps.github = true; canEdit = true;
  try { const d = JSON.parse(localStorage.getItem(DKEY) || 'null'); if (d && d.base === BASE && d.data !== ORIG) dirtyFlag = true; } catch (x) {}
  startEditing();
}
function ghSignout() {
  try { localStorage.removeItem(GH.key); sessionStorage.removeItem('zj-editing'); } catch (x) {}
  ghToken = ''; caps.github = null; canEdit = LOCAL_EDIT; editing = false; document.body.classList.remove('editing'); rerender();
}
function ghAsk() {
  const d = document.createElement('div'); d.className = 'eask egh';
  d.innerHTML = `<form><b>${esc(E('ghTitle'))}</b><p>${esc(E('ghText'))}</p><ol>${E('ghSteps')}</ol>
    <label>${esc(E('ghToken'))}<input type="password" autocomplete="off" spellcheck="false" required></label><p class="err" hidden></p>
    <div><button type="button" class="ebtn">${E('cancel')}</button><button class="ebtn main">${E('ghEnter')}</button></div></form>`;
  document.body.appendChild(d);
  const inp = d.querySelector('input'), err = d.querySelector('.err'), go = d.querySelector('.ebtn.main');
  inp.focus();
  d.querySelector('button[type=button]').onclick = () => d.remove();
  d.addEventListener('click', e => { if (e.target === d) d.remove(); });
  d.querySelector('form').onsubmit = async ev => {
    ev.preventDefault(); err.hidden = true; go.disabled = true; go.textContent = E('ghChecking');
    ghToken = inp.value.trim();
    try { await ghCheck(); try { localStorage.setItem(GH.key, ghToken); } catch (x) {} d.remove(); ghStart(); }
    catch (e) { ghToken = ''; err.textContent = e.status === 403 ? E('ghNoWrite') : E('ghBad') + (e.message || ''); err.hidden = false; go.disabled = false; go.textContent = E('ghEnter'); }
  };
}
document.addEventListener('click', async e => {
  if (!e.target.closest || !e.target.closest('[data-gear]')) return;
  e.preventDefault();
  if (canEdit) { startEditing(); return; }
  if (ghToken) { try { await ghCheck(); ghStart(); return; } catch (x) { if (x.status !== 401) { toast(E('failed') + (x.message || ''), 6000); return; } ghToken = ''; try { localStorage.removeItem(GH.key); } catch (y) {} } }
  ghAsk();
});

/* ---------- offline copy (home-screen app) ----------
   Only when the portfolio runs as a home-screen app, or the address has ?offline: register the
   worker and download every file in /offline.json into the cache "zj-offline" (changed files only
   on later launches), so the whole site opens without a connection. Ordinary visits download nothing. */
const OFFLINE_TXT = {
  en: { saving: 'Saving for offline… ', updating: 'Updating offline copy… ', done: 'Saved — works offline', fail: 'Offline copy not finished — it continues next time' },
  zh: { saving: '正在保存离线版… ', updating: '正在更新离线版… ', done: '已保存，可离线使用', fail: '离线版没有存完，下次打开会继续' }
};
async function offlineCopy() {
  const standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  if (!standalone && !new URLSearchParams(location.search).has('offline')) return;
  if (!('serviceWorker' in navigator) || !window.caches) return;
  const T = () => OFFLINE_TXT[lang] || OFFLINE_TXT.en;
  let pill = null;
  const say = (msg, hideAfter) => {
    if (!pill) { pill = document.createElement('div'); pill.className = 'offline-pill'; pill.setAttribute('role', 'status'); document.body.appendChild(pill); }
    pill.textContent = msg; pill.classList.add('on');
    if (hideAfter) setTimeout(() => pill && pill.classList.remove('on'), hideAfter);
  };
  try {
    await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    const list = await (await fetch('/offline.json', { cache: 'no-store' })).json();
    const cache = await caches.open('zj-offline');
    const META = location.origin + '/__offline_meta__';
    const old = await cache.match(META);
    const meta = old ? await old.json() : { version: '', files: {} };
    if (meta.version === list.version) return;
    const fresh = Object.keys(meta.files).length === 0;
    const todo = list.files.filter(([u, , h]) => meta.files[u] !== h);
    const total = todo.reduce((n, f) => n + f[1], 0) || 1;
    let got = 0, failed = 0, i = 0;
    const tick = () => say((fresh ? T().saving : T().updating) + Math.min(99, Math.floor(got / total * 100)) + '%');
    const saveMeta = () => cache.put(META, new Response(JSON.stringify(meta), { headers: { 'Content-Type': 'application/json' } }));
    tick();
    const worker = async () => {
      while (i < todo.length) {
        const [u, size, h] = todo[i++];
        try {
          const res = await fetch(u, { cache: 'reload' });
          if (!res.ok) throw new Error(String(res.status));
          await cache.put(location.origin + u, res);
          meta.files[u] = h;
        } catch (x) { failed++; }
        got += size; tick();
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    const keep = new Set(list.files.map(f => f[0]));
    for (const u of Object.keys(meta.files)) if (!keep.has(u)) { await cache.delete(location.origin + u); delete meta.files[u]; }
    if (!failed) meta.version = list.version;
    await saveMeta();
    say(failed ? T().fail : T().done, 4000);
  } catch (x) { if (pill) say(T().fail, 4000); }
}
setTimeout(offlineCopy, 2500);

/* ---------- start ---------- */
if (LOCAL_EDIT) canEdit = true;
if (!canonicalizeHash()) route();
if (ghToken) { let again = false; try { again = sessionStorage.getItem('zj-editing') === '1'; } catch (x) {} if (again) ghCheck().then(ghStart, () => {}); }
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
