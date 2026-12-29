// Builds the site into dist/.
// Content lives in content/ (site.json, gallery.json, projects/*.md).
// Photos live in photos/ (any name, referenced by file name without extension).
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import matter from 'gray-matter';
import * as icons from 'simple-icons';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.join(root, 'dist');
const rel = (...p) => path.join(root, ...p);

const SIZES = { s: 720, m: 1280, l: 2000 };

// The rotating photo on the home page: always 3:2, on every screen, so a crop
// that looks right on a phone looks the same on a laptop.
const HERO = { ratio: 3 / 2, widths: [640, 960, 1440, 2000] };

const esc = (v = '') => String(v)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

async function readJSON(p) { return JSON.parse(await fs.readFile(rel(p), 'utf8')); }

async function findPhoto(key) {
  for (const ext of ['.jpg', '.jpeg', '.png', '.webp']) {
    const f = rel('photos', key + ext);
    if (existsSync(f)) return f;
  }
  throw new Error(`Photo not found: photos/${key}.jpg (or .png/.webp)`);
}

// Resize a photo into three widths and measure its average colour.
const photoCache = new Map();
async function photo(key) {
  if (!key) return null;
  if (photoCache.has(key)) return photoCache.get(key);
  const src = await findPhoto(key);
  const base = sharp(src).rotate();
  const meta = await base.metadata();
  const w = meta.autoOrient?.width ?? meta.width;
  const h = meta.autoOrient?.height ?? meta.height;
  const files = {};
  for (const [k, width] of Object.entries(SIZES)) {
    const file = `img/${key}-${k}.webp`;
    const target = path.join(out, file);
    const copy = sharp(src).rotate().resize({ width: Math.min(width, w), withoutEnlargement: true });
    // Shrinking softens a photo, so give photos (not drawings) a little edge back.
    if (/\.jpe?g$/i.test(src) && w > width * 1.1) copy.sharpen({ sigma: 0.6, m1: 0.5, m2: 1.4 });
    await copy.webp({ quality: k === 's' ? 78 : 84, alphaQuality: 90 }).toFile(target);
    files[k] = file;
  }
  const { data } = await sharp(src).rotate().flatten({ background: '#f3f4f6' })
    .resize(1, 1, { fit: 'cover' }).raw().toBuffer({ resolveWithObject: true });
  // The foot of the photo sets the shade behind a caption, so it never looks like a black box.
  const foot = await sharp(await sharp(src).rotate().flatten({ background: '#f3f4f6' }).toBuffer())
    .extract({ left: 0, top: Math.floor(h * 0.72), width: Math.ceil(w * 0.6), height: Math.floor(h * 0.28) }).resize(1, 1, { fit: 'cover' }).removeAlpha().raw().toBuffer();
  const info = { key, w, h, color: [data[0], data[1], data[2]], tint: shade([...foot].slice(0, 3)), ...files };
  photoCache.set(key, info);
  return info;
}

// A dark, slightly richer version of a colour, so white text always reads on it.
function shade(c) {
  const top = Math.max(...c, 1), low = Math.min(...c);
  const k = Math.min(0.42, 84 / top);
  return c.map((v) => Math.max(0, Math.round((v - low * 0.45 * (v < top ? 1 : 0)) * k)));
}

// "50% 20%" -> { x: 0.5, y: 0.2 }: which part of a photo to keep when it is cropped.
function parseFocus(focus = '50% 50%') {
  const [x, y] = focus.split(/\s+/).map((v) => Math.min(1, Math.max(0, parseFloat(v) / 100)));
  return { x, y };
}

// The film look (same recipe as --film in styles.css), as one colour matrix.
// Baking it into the file means the browser only has to slide plain pictures.
function filmMatrix() {
  const mul = (a, b) => a.map((r) => b[0].map((_, j) => r.reduce((t, v, k) => t + v * b[k][j], 0)));
  const sepia = (v) => { const i = 1 - v; return [
    [0.393 + 0.607 * i, 0.769 - 0.769 * i, 0.189 - 0.189 * i],
    [0.349 - 0.349 * i, 0.686 + 0.314 * i, 0.168 - 0.168 * i],
    [0.272 - 0.272 * i, 0.534 - 0.534 * i, 0.131 + 0.869 * i]]; };
  const saturate = (v) => [
    [0.213 + 0.787 * v, 0.715 - 0.715 * v, 0.072 - 0.072 * v],
    [0.213 - 0.213 * v, 0.715 + 0.285 * v, 0.072 - 0.072 * v],
    [0.213 - 0.213 * v, 0.715 - 0.715 * v, 0.072 + 0.928 * v]];
  return mul(saturate(0.8), sepia(0.16));
}
const FILM = { matrix: filmMatrix(), gain: 0.9 * 0.84, lift: (0.5 - 0.45) * 255 * 0.84 };

async function heroPhoto(key, focus) {
  const { data, info } = await sharp(await findPhoto(key)).rotate().flatten({ background: '#f3f4f6' })
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const cw = Math.min(w, Math.round(h * HERO.ratio));
  const ch = Math.min(h, Math.round(cw / HERO.ratio));
  const f = parseFocus(focus);
  const area = { left: Math.round((w - cw) * f.x), top: Math.round((h - ch) * f.y), width: cw, height: ch };
  const widths = [...HERO.widths.filter((v) => v < cw), Math.min(cw, HERO.widths.at(-1))];
  const files = [];
  for (const width of widths) {
    const file = `img/hero-${key}-${width}.webp`;
    await sharp(data).extract(area).resize({ width })
      .recomb(FILM.matrix).linear(FILM.gain, FILM.lift)
      .webp({ quality: 80 }).toFile(path.join(out, file));
    files.push({ file, width });
  }
  return { files, w: cw, h: ch };
}

// Project Markdown: frontmatter + "## Step" sections.
// Inside a step: paragraphs, one optional image line ![alt](photo-key),
// or one optional stat line "> 92.3% | precision, up from 85.4%".
// To steer a crop, add a focus after the photo: ![alt](photo-key "50% 20%").
// Two words work in the same place, for photos and clips: "whole" shows all of it
// on a soft backdrop (tall photos), "fit" shows all of it on plain grey (charts).
// "illustration" adds a small tag, for drawn pictures that could be taken for real photos or data.
// A step can also show a moving figure: !figure[alt](name) uses content/figures/name.html.
// With a photo or a figure, the "> value | label" line becomes a caption on top of it.
function parseProject(file, raw) {
  const { data, content } = matter(raw);
  const slug = path.basename(file, '.md').replace(/^\d+-/, '');
  const steps = content.split(/^## /m).slice(1).map((block) => {
    const [title, ...rest] = block.split('\n');
    let image = null, alt = '', stat = null, video = null, figure = null, focus = '', mode = '';
    const paras = [];
    for (const line of rest.join('\n').split(/\n\s*\n/)) {
      const t = line.trim();
      if (!t) continue;
      const vid = t.match(/^!video\[(.*?)\]\((\S+?)(?:\s+"(.+?)")?\)$/);
      const fig = t.match(/^!figure\[(.*?)\]\((\S+?)(?:\s+"(.+?)")?\)$/);
      const img = t.match(/^!\[(.*?)\]\((\S+?)(?:\s+"(.+?)")?\)$/);
      const st = t.match(/^>\s*(.+?)\s*\|\s*(.+)$/);
      if (vid) { alt = vid[1]; image = vid[2]; video = `media/${vid[2]}.mp4`; focus = vid[3] || ''; }
      else if (fig) { alt = fig[1]; figure = fig[2]; focus = fig[3] || ''; }
      else if (img) { alt = img[1]; image = img[2]; focus = img[3] || ''; }
      else if (st) stat = { value: st[1], label: st[2] };
      else paras.push(t.replace(/\n/g, ' '));
    }
    const drawn = focus === 'illustration';
    if (drawn) focus = '';
    if (focus === 'whole' || focus === 'fit') { mode = focus; focus = ''; }
    return { title: title.trim(), text: paras, image, alt, stat, video, figure, focus, mode, drawn };
  });
  return { slug, ...data, links: data.links || [], steps };
}

// With "sizes", the browser picks the sharpest file it needs for that screen.
// A small photo has the same width in two sizes: keep the lighter file of the pair.
const srcset = (p) => [...new Map(Object.entries(SIZES).reverse().map(([k, w]) => [Math.min(w, p.w), p[k]]))]
  .map(([w, f]) => `${f} ${w}w`).join(', ');
const pic = (p, size = 's', alt = '', cls = '', focus = '', lazy = true, sizes = '') => p
  ? `<img class="${cls}"${sizes ? ` srcset="${srcset(p)}" sizes="${sizes}"` : ''} src="${p[size]}" width="${p.w}" height="${p.h}" alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ''} decoding="async"${focus ? ` style="object-position:${esc(focus)}"` : ''}>`
  : '';

// A figure is one small HTML file: a <style> block (added to the site's styles once)
// and markup. Inside it, <img {{photo:key}} alt=""> puts in a photo at the right size,
// and {{logo:name}} shows photos/logo-name.svg (or .png) if that file exists, else nothing.
const figures = new Map();
async function figure(name) {
  if (!name) return null;
  if (!figures.has(name)) {
    const raw = (await fs.readFile(rel('content/figures', `${name}.html`), 'utf8')).replace(/<!--[\s\S]*?-->/g, '');
    const css = [...raw.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1].trim()).join('\n');
    let html = raw.replace(/<style>[\s\S]*?<\/style>/g, '').trim();
    for (const [tag, key] of html.matchAll(/\{\{photo:([\w-]+)\}\}/g)) {
      const p = await photo(key);
      html = html.replace(tag, `srcset="${srcset(p)}" sizes="(max-width: 860px) 94vw, 62vw" src="${p.m}" width="${p.w}" height="${p.h}" loading="lazy" decoding="async"`);
    }
    for (const [tag, who] of html.matchAll(/\{\{logo:([\w-]+)\}\}/g)) {
      const file = ['.svg', '.png'].map((e) => `logo-${who}${e}`).find((f) => existsSync(rel('photos', f)));
      if (file) await fs.copyFile(rel('photos', file), path.join(out, 'img', file));
      html = html.replace(tag, file ? `<img class="flogo" src="img/${file}" alt="">` : '');
    }
    figures.set(name, { css, html });
  }
  return figures.get(name);
}

async function main() {
  await fs.rm(out, { recursive: true, force: true });
  await fs.mkdir(path.join(out, 'img'), { recursive: true });
  await fs.mkdir(path.join(out, 'assets/vendor'), { recursive: true });

  const site = await readJSON('content/site.json');
  const gallery = await readJSON('content/gallery.json');
  const skills = await readJSON('content/skills.json');
  const files = (await fs.readdir(rel('content/projects'))).filter((f) => f.endsWith('.md')).sort();
  const projects = [];
  for (const f of files) projects.push(parseProject(f, await fs.readFile(rel('content/projects', f), 'utf8')));

  // Process every photo the content refers to.
  const avatar = await photo(site.avatar);
  for (const w of site.statement.words) w.p = await heroPhoto(w.photo, w.focus);
  site.about.p = await photo(site.about.photo);
  site.about.p2 = await photo(site.about.photo2);
  for (const g of gallery) g.p = await photo(g.photo);
  const collage = [];
  for (const key of site.collage || []) collage.push({ p: await photo(key) });
  // A photo keeps the same focus everywhere it appears, unless a project overrides it.
  const focusOf = new Map(gallery.map((g) => [g.photo, g.focus || '']));
  for (const pr of projects) {
    pr.p = await photo(pr.cover);
    pr.focus = pr.coverFocus || focusOf.get(pr.cover) || '';
    for (const s of pr.steps) {
      s.p = await photo(s.image);
      s.fig = await figure(s.figure);
      s.focus = s.focus || focusOf.get(s.image) || '';
    }
  }

  // Media and CVs are copied as they are.
  for (const dir of ['media', 'cv']) {
    if (existsSync(rel(dir))) await fs.cp(rel(dir), path.join(out, dir), { recursive: true });
  }
  await fs.copyFile(rel('node_modules/gsap/dist/gsap.min.js'), path.join(out, 'assets/vendor/gsap.min.js'));
  await fs.copyFile(rel('node_modules/gsap/dist/ScrollTrigger.min.js'), path.join(out, 'assets/vendor/ScrollTrigger.min.js'));
  await fs.copyFile(rel('node_modules/lenis/dist/lenis.min.js'), path.join(out, 'assets/vendor/lenis.min.js'));
  const css = await fs.readFile(rel('src/styles.css'), 'utf8');
  await fs.writeFile(path.join(out, 'assets/styles.css'), [css, ...[...figures].map(([n, f]) => `/* Figure: ${n} */\n${f.css}\n`)].join('\n'));
  await fs.copyFile(rel('src/app.js'), path.join(out, 'assets/app.js'));
  if (existsSync(rel('src/favicon.svg'))) await fs.copyFile(rel('src/favicon.svg'), path.join(out, 'favicon.svg'));

  const galleryData = gallery.map((g) => ({
    title: g.title, line: g.line, place: g.place, story: g.story, note: g.note || '',
    w: g.p.w, h: g.p.h, color: g.p.color, s: g.p.s, l: g.p.l,
    video: g.video ? `media/${g.video}.mp4` : ''
  }));

  const tpl = await fs.readFile(rel('src/index.html'), 'utf8');
  const parts = {
    TITLE: esc(site.title),
    DESCRIPTION: esc(site.description),
    NAME: esc(site.name),
    AVATAR: avatar.s,
    EMAIL: esc(site.email),
    LINKEDIN: esc(site.links.linkedin),
    GITHUB: esc(site.links.github),
    CV_ENG: esc(site.links.cvEngineering),
    CV_TRAIN: esc(site.links.cvTraining),
    YEARS: renderYears(site.intro.from, site.intro.to),
    NAME_UPPER: esc(site.name.toUpperCase()),
    STATEMENT: renderStatement(site.statement),
    STATS: site.stats.map((s) => `<div class="stat"><dt>${esc(s.label)}</dt><dd>${s.href ? `<a href="${esc(s.href)}" target="_blank" rel="noopener">${esc(s.value)}</a>` : esc(s.value)}</dd></div>`).join(''),
    GALLERY: gallery.map((g, i) => `<button class="tile" data-i="${i}" aria-label="Open photo: ${esc(g.title)}, ${esc(g.line)}"><span class="film">${pic(g.p, 's', '', 'media', g.focus, true, '(max-width: 700px) 240px, 34vw')}</span></button>`).join(''),
    GALLERY_JSON: JSON.stringify(galleryData).replace(/</g, '\\u003c'),
    MOSAIC: renderMosaic(gallery, collage),
    WORK_LIST: renderFilters(projects) + projects.map((p, i) => renderRow(p, i, projects.length, false)).join(''),
    PROJECT_COUNT: projects.length,
    SKILLS: renderMarquee(skills.map(renderSkill)),
    WORKED: renderMarquee(site.about.workedWith.map((w) => `<span class="mq-item mq-org">${esc(w)}</span>`)),
    PROJECTS: projects.map((p, i) => renderProject(p, i, projects)).join(''),
    ABOUT: renderAbout(site.about),
    FOOT1: esc(site.footer.lines[0]),
    FOOT2: esc(site.footer.lines[1]),
    PLACE: esc(site.footer.place),
    YEAR: new Date().getFullYear(),
    MENU_PROJECTS: ''
  };
  const html = tpl.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in parts ? parts[k] : m));
  await fs.writeFile(path.join(out, 'index.html'), html);
  await fs.writeFile(path.join(out, '.nojekyll'), '');
  console.log(`Built ${projects.length} projects, ${gallery.length} gallery items, ${photoCache.size} photos.`);
}

function renderSkill(k) {
  const key = k.icon ? 'si' + k.icon[0].toUpperCase() + k.icon.slice(1) : '';
  const ic = key && icons[key];
  const svg = ic ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ic.path}"/></svg>` : '';
  return `<span class="mq-item">${svg}<span>${esc(k.name)}</span></span>`;
}

function renderMarquee(items) {
  const run = items.join('');
  return `<div class="mq"><div class="mq-track"><div class="mq-run">${run}</div><div class="mq-run" aria-hidden="true">${run}</div></div></div>`;
}

// The year counter: digits that never change stay put, the rest roll like an odometer.
function renderYears(from, to) {
  const years = Array.from({ length: Math.max(1, to - from + 1) }, (_, i) => String(from + i));
  let same = 0;
  while (same < years[0].length - 1 && years.every((y) => y[same] === years[0][same])) same++;
  return `<span>${years[0].slice(0, same)}</span><span class="roll"><span class="reel">${years.map((y) => `<i>${y.slice(same)}</i>`).join('')}</span></span>`;
}

function renderStatement(st) {
  const words = st.words.map((w, i) => `<span class="word${i === 0 ? ' on' : ''}">${esc(w.word)}</span>`).join('');
  const sizes = '(min-aspect-ratio: 5/4) and (min-width: 640px) 52vw, 94vw';
  const slides = st.words.map((w, i) => {
    const mid = w.p.files[Math.min(1, w.p.files.length - 1)];
    return `<span class="slide${i === 0 ? ' on' : ''}"><img srcset="${w.p.files.map((f) => `${f.file} ${f.width}w`).join(', ')}" sizes="${sizes}" src="${mid.file}" width="${w.p.w}" height="${w.p.h}" alt="" decoding="async"${i === 0 ? ' fetchpriority="high"' : ' loading="lazy"'}></span>`;
  }).join('');
  return `
  <h1 class="statement" style="--lines:${st.before.length + 2}" aria-label="${esc([...st.before, st.lead, st.words[0].word, st.after].join(' '))}">
    ${st.before.map((l) => `<span class="ln"><span>${esc(l)}</span></span>`).join('')}
    <span class="ln"><span>${esc(st.lead)} <span class="rot" aria-hidden="true">${words}</span></span></span>
    <span class="band" aria-hidden="true">${slides}</span>
    <span class="ln"><span>${esc(st.after)}</span></span>
  </h1>`;
}

// The collage in "The Work". Photos keep their own shape, so nothing important is
// cut off. Each one goes to the shortest column, then columns repeat to fill the drift.
// Pictures listed under "collage" in content/site.json are mixed in, one after every three photos.
function renderMosaic(gallery, extra) {
  const speeds = [1, 1.6, 1.25, 1.45];
  const shape = (g) => Math.max(0.75, g.p.w / g.p.h);
  const cols = speeds.map(() => ({ items: [], height: 0 }));
  const photos = gallery.filter((x) => x.mosaic !== false);
  for (const g of photos.flatMap((x, i) => (i % 3 === 0 && extra[i / 3] ? [x, extra[i / 3]] : [x]))) {
    const c = cols.reduce((a, b) => (b.height < a.height ? b : a));
    c.items.push(g); c.height += 1 / shape(g);
  }
  return cols.map((c, ci) => `<div class="mcol" data-speed="${speeds[ci]}">${[...c.items, ...c.items].slice(0, 9).map((g) => `<span class="mtile film" style="--r:${shape(g).toFixed(3)}">${pic(g.p, 's', '', 'media', g.focus)}</span>`).join('')}</div>`).join('');
}

function renderFilters(projects) {
  const cats = [...new Set(projects.map((p) => p.category).filter(Boolean))];
  const count = (c) => projects.filter((p) => p.category === c).length;
  return `<div class="filters" role="group" aria-label="Filter projects"><button type="button" class="on" data-f="">All <span>${projects.length}</span></button>${cats.map((c) => `<button type="button" data-f="${esc(c)}">${esc(c)} <span>${count(c)}</span></button>`).join('')}</div>`;
}

function statCard(stat) {
  return `<span class="statcard"><span class="sv">${esc(stat.value)}</span><span class="sl">${esc(stat.label)}</span></span>`;
}

function renderRow(p, i, n, extra) {
  const first = p.steps.find((s) => s.stat);
  const thumb = p.p ? `<span class="film">${pic(p.p, 's', '', 'media', p.focus)}</span>` : (first ? statCard(first.stat) : '');
  return `
  <a class="row${extra ? ' extra' : ''}" href="#${esc(p.slug)}" data-cat="${esc(p.category || '')}">
    <span class="num">${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}</span>
    <span class="rtitle">${esc(p.title)}</span>
    <span class="rsum">${esc(p.summary)}</span>
    <span class="rmeta">${esc(p.role)} · ${esc(p.when)}</span>
    <span class="rthumb">${thumb}</span>
  </a>`;
}

// The picture for one project step. Very tall photos and clips are shown whole,
// on a soft backdrop made from the same photo, instead of being cut down to a strip.
const showWhole = (s) => s.mode === 'whole' || (s.mode !== 'fit' && s.p.w / s.p.h < 0.6);
// Square pictures, figures and captions get more height on phones.
const roomy = (s) => Boolean(s.p) && !s.video && s.mode !== 'fit' && s.p.w / s.p.h < 1.1 && s.p.w / s.p.h > 0.9;
const isTall = (s) => Boolean(s.p) && showWhole(s) && s.p.w / s.p.h < 0.85;
const caption = (s) => (s.drawn ? '<span class="drawn">Illustration</span>' : '') + (s.stat ? `<span class="over"${s.p ? ` style="--tint:${s.p.tint.join(' ')}"` : ''}><b class="sv">${esc(s.stat.value)}</b><span class="sl">${esc(s.stat.label)}</span></span>` : '');
function stepMedia(s) {
  if (s.fig) return `<div class="fig fig-${esc(s.figure)}" role="img" aria-label="${esc(s.alt)}"><div class="fig-in">${s.fig.html}</div></div>${caption(s)}`;
  if (!s.p) return s.stat ? statCard(s.stat) : '';
  const cut = s.image.includes('cutout') ? ' cut' : s.mode === 'fit' ? ' fit' : '';
  const main = s.video
    ? `<video class="media${cut}"${s.focus ? ` style="object-position:${esc(s.focus)}"` : ''} data-src="${esc(s.video)}" data-poster="${s.p.m}" muted loop playsinline preload="none" aria-label="${esc(s.alt)}"></video>`
    : pic(s.p, 'm', s.alt, `media${cut}${s.stat ? ' push' : ''}`, s.focus, true, '(max-width: 860px) 94vw, 62vw');
  if (cut || !showWhole(s)) return main + caption(s);
  return `<span class="whole">${pic(s.p, 's', '', 'back')}${main}</span>${caption(s)}`;
}

// The longest word sets the size of a title, so no word is ever broken in two.
const longest = (t) => Math.max(...String(t).split(/\s+|(?<=-)/).map((w) => w.length));

function renderProject(p, i, all) {
  const next = all[(i + 1) % all.length];
  const meta = [['Role', p.role], ['When', p.when], ['Stack', p.stack], ['Status', p.status]]
    .filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
  const layers = p.steps.map((s, j) => `<div class="layer${j === 0 ? ' on' : ''}">${stepMedia(s)}</div>`).join('');
  const steps = p.steps.map((s, j) => `
    <section class="step${j === 0 ? ' on' : ''}" data-j="${j}">
      <span class="sn">${String(j + 1).padStart(2, '0')}</span>
      <h3>${esc(s.title)}</h3>
      ${s.text.map((t) => `<p>${esc(t)}</p>`).join('')}
      <div class="mob${isTall(s) ? ' tall' : s.fig || s.stat || roomy(s) ? ' roomy' : ''}">${stepMedia(s)}</div>
    </section>`).join('');
  const links = p.links.map((l) => `<a href="${esc(l.href)}" target="_blank" rel="noopener">+ ${esc(l.label)}</a>`).join('');
  return `
  <article class="view project" data-view="${esc(p.slug)}" hidden>
    <header class="phead">
      <p class="crumb"><a href="#projects">+ All work</a><span>${String(i + 1).padStart(2, '0')} / ${String(all.length).padStart(2, '0')}</span></p>
      <h2 class="ptitle" style="--len:${longest(p.title)}">${esc(p.title)}</h2>
      <p class="psum">${esc(p.summary)}</p>
      <dl class="pmeta">${meta}</dl>
      ${links ? `<p class="plinks">${links}</p>` : ''}
    </header>
    <div class="pbody">
      <div class="pin"><div class="frame">${layers}</div></div>
      <div class="steps">${steps}</div>
    </div>
    <a class="next" href="#${esc(next.slug)}">
      <span class="nlabel">Next project</span>
      <span class="ntitle">${esc(next.title)}</span>
      <span class="nopen">+ Open</span>
    </a>
  </article>`;
}

function renderAbout(a) {
  return `
  <section class="view about" data-view="about" hidden>
    <div class="ahead">
      <p class="label">About me</p>
      <h2 class="ahl">${a.headline.map((l) => `<span class="ln"><span>${esc(l)}</span></span>`).join('')}</h2>
    </div>
    <div class="agrid">
      <figure class="aphoto">${pic(a.p, 'm', 'Zachary Odhiambo', 'media', '50% 20%', true, '(max-width: 860px) 94vw, 40vw')}</figure>
      <div class="abio">
        ${a.bio.map((b) => `<p>${esc(b)}</p>`).join('')}
        <ul class="skills">${a.skills.map((s) => `<li>+ ${esc(s)}</li>`).join('')}</ul>
      </div>
    </div>
    <div class="ablock">
      <p class="label">Worked with</p>
      <ul class="with">${a.workedWith.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>
    </div>
    <div class="ablock">
      <p class="label">Experience</p>
      <ul class="rows">${a.experience.map((j) => `<li><span class="o">${esc(j.org)}</span><span class="r">${esc(j.role)}</span><span class="w">${esc(j.when)}</span></li>`).join('')}</ul>
    </div>
    <div class="ablock">
      <p class="label">Recognition</p>
      <ul class="rows rec">${a.recognition.map((w) => `<li><span class="o">${esc(w.title)}</span><span class="w">${esc(w.year)}</span></li>`).join('')}</ul>
    </div>
    ${a.p2 ? `<figure class="aphoto2">${pic(a.p2, 'l', 'At Microsoft, Nairobi', 'media', '30% 40%', true, '94vw')}</figure>` : ''}
  </section>`;
}

main().catch((e) => { console.error(e); process.exit(1); });
