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
    await sharp(src).rotate()
      .resize({ width: Math.min(width, w), withoutEnlargement: true })
      .webp({ quality: k === 's' ? 72 : 82, alphaQuality: 90 })
      .toFile(target);
    files[k] = file;
  }
  const { data } = await sharp(src).rotate().flatten({ background: '#f3f4f6' })
    .resize(1, 1, { fit: 'cover' }).raw().toBuffer({ resolveWithObject: true });
  const info = { key, w, h, color: [data[0], data[1], data[2]], ...files };
  photoCache.set(key, info);
  return info;
}

// Project Markdown: frontmatter + "## Step" sections.
// Inside a step: paragraphs, one optional image line ![alt](photo-key),
// or one optional stat line "> 92.3% | precision, up from 85.4%".
function parseProject(file, raw) {
  const { data, content } = matter(raw);
  const slug = path.basename(file, '.md').replace(/^\d+-/, '');
  const steps = content.split(/^## /m).slice(1).map((block) => {
    const [title, ...rest] = block.split('\n');
    let image = null, alt = '', stat = null, video = null;
    const paras = [];
    for (const line of rest.join('\n').split(/\n\s*\n/)) {
      const t = line.trim();
      if (!t) continue;
      const vid = t.match(/^!video\[(.*?)\]\((.+?)\)$/);
      const img = t.match(/^!\[(.*?)\]\((.+?)\)$/);
      const st = t.match(/^>\s*(.+?)\s*\|\s*(.+)$/);
      if (vid) { alt = vid[1]; image = vid[2]; video = `media/${vid[2]}.mp4`; }
      else if (img) { alt = img[1]; image = img[2]; }
      else if (st) stat = { value: st[1], label: st[2] };
      else paras.push(t.replace(/\n/g, ' '));
    }
    return { title: title.trim(), text: paras, image, alt, stat, video };
  });
  return { slug, ...data, links: data.links || [], steps };
}

const pic = (p, size = 's', alt = '', cls = '', focus = '', lazy = true) => p
  ? `<img class="${cls}" src="${p[size]}" width="${p.w}" height="${p.h}" alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ''} decoding="async"${focus ? ` style="object-position:${esc(focus)}"` : ''}>`
  : '';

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
  for (const w of site.statement.words) w.p = await photo(w.photo);
  site.about.p = await photo(site.about.photo);
  site.about.p2 = await photo(site.about.photo2);
  for (const g of gallery) g.p = await photo(g.photo);
  for (const pr of projects) {
    pr.p = await photo(pr.cover);
    for (const s of pr.steps) s.p = await photo(s.image);
  }

  // Media and CVs are copied as they are.
  for (const dir of ['media', 'cv']) {
    if (existsSync(rel(dir))) await fs.cp(rel(dir), path.join(out, dir), { recursive: true });
  }
  await fs.copyFile(rel('node_modules/gsap/dist/gsap.min.js'), path.join(out, 'assets/vendor/gsap.min.js'));
  await fs.copyFile(rel('node_modules/gsap/dist/ScrollTrigger.min.js'), path.join(out, 'assets/vendor/ScrollTrigger.min.js'));
  await fs.copyFile(rel('node_modules/lenis/dist/lenis.min.js'), path.join(out, 'assets/vendor/lenis.min.js'));
  await fs.copyFile(rel('src/styles.css'), path.join(out, 'assets/styles.css'));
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
    YEAR_FROM: site.intro.from,
    YEAR_TO: site.intro.to,
    NAME_UPPER: esc(site.name.toUpperCase()),
    STATEMENT: renderStatement(site.statement),
    STATS: site.stats.map((s) => `<div class="stat"><dt>${esc(s.label)}</dt><dd>${s.href ? `<a href="${esc(s.href)}" target="_blank" rel="noopener">${esc(s.value)}</a>` : esc(s.value)}</dd></div>`).join(''),
    GALLERY: gallery.map((g, i) => `<button class="tile" data-i="${i}" aria-label="Open photo: ${esc(g.title)}, ${esc(g.line)}"><span class="film">${pic(g.p, 's', '', 'media', g.focus)}</span></button>`).join(''),
    GALLERY_JSON: JSON.stringify(galleryData).replace(/</g, '\\u003c'),
    MOSAIC: renderMosaic(gallery),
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

const FEATURED = 6;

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

function renderStatement(st) {
  const words = st.words.map((w, i) => `<span class="word${i === 0 ? ' on' : ''}">${esc(w.word)}</span>`).join('');
  const band = st.words.map((w, i) => `<span class="slide${i === 0 ? ' on' : ''}"><span class="film">${pic(w.p, 'm', w.word, 'media', w.focus, i > 0)}</span></span>`).join('');
  return `
  <h1 class="statement" aria-label="${esc([...st.before, st.lead, st.words[0].word, st.after].join(' '))}">
    ${st.before.map((l) => `<span class="ln"><span>${esc(l)}</span></span>`).join('')}
    <span class="ln"><span>${esc(st.lead)} <span class="rot" aria-hidden="true"><span class="sizer">${esc(st.words.reduce((a, b) => (b.word.length > a.length ? b.word : a), ''))}</span>${words}</span></span></span>
    <span class="band" aria-hidden="true">${band}</span>
    <span class="ln"><span>${esc(st.after)}</span></span>
  </h1>`;
}

function renderMosaic(gallery) {
  const cols = [[], [], []];
  gallery.forEach((g, i) => cols[i % 3].push(g));
  return cols.map((c, ci) => `<div class="mcol" data-speed="${[1, 1.6, 1.25][ci]}">${[...c, ...c].slice(0, 8).map((g) => `<span class="mtile film">${pic(g.p, 's', '', 'media', g.focus)}</span>`).join('')}</div>`).join('');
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
  const thumb = p.p ? `<span class="film">${pic(p.p, 's', '', 'media')}</span>` : (first ? statCard(first.stat) : '');
  return `
  <a class="row${extra ? ' extra' : ''}" href="#${esc(p.slug)}" data-cat="${esc(p.category || '')}">
    <span class="num">${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}</span>
    <span class="rtitle">${esc(p.title)}</span>
    <span class="rsum">${esc(p.summary)}</span>
    <span class="rmeta">${esc(p.role)} · ${esc(p.when)}</span>
    <span class="rthumb">${thumb}</span>
  </a>`;
}

function renderProject(p, i, all) {
  const next = all[(i + 1) % all.length];
  const meta = [['Role', p.role], ['When', p.when], ['Stack', p.stack], ['Status', p.status]]
    .filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
  const media = (s, lazy) => s.video
    ? `<video class="media" src="${esc(s.video)}" poster="${s.p.m}" muted loop playsinline autoplay preload="none" aria-label="${esc(s.alt)}"></video>`
    : null;
  const layers = p.steps.map((s, j) => `<div class="layer${j === 0 ? ' on' : ''}">${media(s) || ''}${s.video ? '' : s.p ? pic(s.p, 'm', s.alt, `media${s.image.includes('cutout') ? ' cut' : ''}`, '', j > 0) : s.stat ? statCard(s.stat) : ''}</div>`).join('');
  const steps = p.steps.map((s, j) => `
    <section class="step${j === 0 ? ' on' : ''}" data-j="${j}">
      <span class="sn">${String(j + 1).padStart(2, '0')}</span>
      <h3>${esc(s.title)}</h3>
      ${s.text.map((t) => `<p>${esc(t)}</p>`).join('')}
      <div class="mob">${media(s) || ''}${s.video ? '' : s.p ? pic(s.p, 'm', s.alt, `media${s.image.includes('cutout') ? ' cut' : ''}`) : s.stat ? statCard(s.stat) : ''}</div>
    </section>`).join('');
  const links = p.links.map((l) => `<a href="${esc(l.href)}" target="_blank" rel="noopener">+ ${esc(l.label)}</a>`).join('');
  return `
  <article class="view project" data-view="${esc(p.slug)}" hidden>
    <header class="phead">
      <p class="crumb"><a href="#projects">+ All work</a><span>${String(i + 1).padStart(2, '0')} / ${String(all.length).padStart(2, '0')}</span></p>
      <h2 class="ptitle">${esc(p.title)}</h2>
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
      <figure class="aphoto">${pic(a.p, 'm', 'Zachary Odhiambo', 'media', '50% 20%', false)}</figure>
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
    ${a.p2 ? `<figure class="aphoto2">${pic(a.p2, 'l', 'At Microsoft, Nairobi', 'media', '30% 40%')}</figure>` : ''}
  </section>`;
}

main().catch((e) => { console.error(e); process.exit(1); });
