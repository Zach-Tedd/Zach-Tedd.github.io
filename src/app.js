{
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const hasGsap = typeof window.gsap !== 'undefined';
  if (hasGsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  /* ---------- Smooth scroll ---------- */
  let lenis = null;
  if (!reduced && typeof window.Lenis !== 'undefined') {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    if (hasGsap) {
      lenis.on('scroll', () => window.ScrollTrigger && ScrollTrigger.update());
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }
  const scrollTo = (target, immediate = false) => {
    const y = typeof target === 'number' ? target : target.getBoundingClientRect().top + window.scrollY - (target.id === 'contact' ? 0 : 0);
    if (lenis) lenis.scrollTo(y, { immediate, duration: 1.2 });
    else window.scrollTo({ top: y, behavior: immediate || reduced ? 'auto' : 'smooth' });
  };

  /* ---------- Header and menu ---------- */
  const hdr = $('#hdr');
  const menu = $('#menu');
  const menuBtn = $('.menubtn');
  let lastY = 0;
  addEventListener('scroll', () => {
    const y = window.scrollY;
    if (!menu.classList.contains('open') && !document.body.classList.contains('lbopen')) {
      hdr.classList.toggle('up', y > lastY && y > 160);
    }
    lastY = y;
  }, { passive: true });
  const setMenu = (open) => {
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.textContent = open ? '− Close' : '+ Menu';
    if (open) {
      menu.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add('open')));
      lenis && lenis.stop();
    } else {
      menu.classList.remove('open');
      setTimeout(() => { if (!menu.classList.contains('open')) menu.hidden = true; }, 350);
      lenis && lenis.start();
    }
  };
  menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('open')));

  /* ---------- Views (hash routes) ---------- */
  const main = $('#main');
  const views = $$('.view');
  let current = 'home';
  let busy = false;
  const viewFor = (name) => views.find((v) => v.dataset.view === name);

  const anchors = { work: '#work', field: '#field', contact: '#contact' };

  function show(name, anchor) {
    const v = viewFor(name) || viewFor('home');
    const target = v.dataset.view;
    const finish = () => {
      if (anchor) {
        const el = $(anchor);
        if (el) setTimeout(() => scrollTo(el), 60);
      }
    };
    if (target === current) { if (!anchor) scrollTo(0); finish(); return; }
    busy = true;
    main.classList.add('fade');
    setTimeout(() => {
      views.forEach((x) => { x.hidden = x !== v; });
      current = target;
      scrollTo(0, true);
      window.scrollTo(0, 0);
      if (window.ScrollTrigger) ScrollTrigger.refresh();
      gallery && gallery.layout();
      main.classList.remove('fade');
      if (target === 'about') rise($$('.ahl .ln > span'));
      if (v.classList.contains('project')) rise([$('.ptitle', v), $('.psum', v)]);
      busy = false;
      finish();
    }, reduced ? 0 : 300);
  }

  function route() {
    const name = decodeURIComponent(location.hash.replace('#', '')) || 'home';
    if (menu.classList.contains('open')) setMenu(false);
    if (name === 'contact') { scrollTo($('#contact')); return; }
    if (anchors[name]) { show('home', anchors[name]); return; }
    show(name);
  }
  addEventListener('hashchange', route);
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    if (busy) { e.preventDefault(); return; }
    const h = a.getAttribute('href');
    if (h === location.hash || (h === '#home' && !location.hash)) { e.preventDefault(); route(); }
  });

  function rise(els) {
    if (!hasGsap || reduced) return;
    gsap.fromTo(els.filter(Boolean), { yPercent: 105, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1, ease: 'expo.out', stagger: 0.08 });
  }

  /* ---------- Statement: word and photo change together ---------- */
  const words = $$('.rot .word');
  const slides = $$('.band .slide');
  // Done once photo k is downloaded and decoded, so it never pops in half-way through a move.
  const photoReady = (k) => {
    const img = slides[k] && $('img', slides[k]);
    if (!img) return Promise.resolve();
    img.loading = 'eager';
    return img.decode ? img.decode().catch(() => {}) : Promise.resolve();
  };

  function startStatement() {
    if (reduced || slides.length < 2 || !slides[0].animate) return;
    const MOVE = 1100; // one change, in milliseconds
    const HOLD = 2600; // time to look at each photo
    const EASE = 'cubic-bezier(.65, 0, .12, 1)';
    const title = $('.statement');
    const lead = title.getAttribute('aria-label');
    let i = 0;
    let seen = true;
    new IntersectionObserver(([en]) => { seen = en.isIntersecting; }).observe($('.hero'));
    const resting = () => !seen || document.hidden || current !== 'home';
    const run = (el, from, to) => el.animate([from, to], { duration: MOVE, easing: EASE, fill: 'both' });

    // The new photo is uncovered from below while the old one drifts up and dims.
    async function change(n) {
      const old = i;
      const oldPhoto = $('img', slides[old]), newPhoto = $('img', slides[n]);
      words[n].classList.add('on');
      slides[n].classList.add('on', 'top');
      const moves = [
        run(words[old], { transform: 'none' }, { transform: 'translateY(-125%)' }),
        run(words[n], { transform: 'translateY(125%)' }, { transform: 'none' }),
        run(oldPhoto, { transform: 'none', opacity: 1 }, { transform: 'translateY(-16%)', opacity: 0.6 }),
        run(slides[n], { transform: 'translateY(101%)' }, { transform: 'none' }),
        run(newPhoto, { transform: 'translateY(-62%) scale(1.08)' }, { transform: 'none' })
      ];
      await Promise.all(moves.map((m) => m.finished)).catch(() => {});
      // Hide the old pair first, then release the animations: nothing travels back.
      words[old].classList.remove('on');
      slides[old].classList.remove('on');
      slides[n].classList.remove('top');
      moves.forEach((m) => m.cancel());
      i = n;
      title.setAttribute('aria-label', lead.replace(words[0].textContent, words[n].textContent));
    }

    (async () => {
      await wait(900); // let the opening settle first
      for (;;) {
        const n = (i + 1) % slides.length;
        const loaded = photoReady(n);
        await wait(HOLD);
        await loaded;
        while (resting()) await wait(300);
        await change(n);
      }
    })();
  }

  /* ---------- Intro: the name, then the years roll by ----------
     Plays on every fresh visit to the home page; links straight to a project skip it.
     Change the pace here (milliseconds). The years come from content/site.json. */
  const PACE = { name: 800, firstYear: 550, eachYear: 650, lastYear: 800 };
  const intro = $('#intro');
  const heroIn = () => {
    startStatement();
    if (!hasGsap || reduced) return;
    gsap.fromTo('.hero .ln > span', { yPercent: 105 }, { yPercent: 0, duration: 1.2, ease: 'expo.out', stagger: 0.09, delay: 0.25, clearProps: 'transform' });
    gsap.fromTo('.hero .band', { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'expo.out', delay: 0.35, clearProps: 'clipPath' });
    gsap.fromTo('.stats .stat', { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'expo.out', stagger: 0.07, delay: 0.6, clearProps: 'transform,opacity' });
  };
  let introDone = false;
  const endIntro = () => {
    if (introDone) return;
    introDone = true;
    intro.classList.add('out');
    lenis && lenis.start();
    heroIn();
    setTimeout(() => intro.remove(), 1000);
  };
  if (reduced || !['', '#', '#home'].includes(location.hash)) {
    intro.remove();
    introDone = true;
    heroIn();
  } else {
    lenis && lenis.stop();
    const reel = $('.reel', intro);
    const steps = reel.children.length - 1;
    intro.style.setProperty('--count', PACE.firstYear + steps * PACE.eachYear + 'ms');
    intro.addEventListener('click', endIntro);
    addEventListener('keydown', (e) => { if (e.key === 'Escape') endIntro(); });
    (async () => {
      const firstPhoto = photoReady(0);
      await Promise.race([document.fonts ? document.fonts.ready : 0, wait(800)]);
      intro.classList.add('on');
      await wait(PACE.name);
      intro.classList.add('white');
      await wait(PACE.firstYear);
      for (let k = 1; k <= steps && !introDone; k++) {
        reel.style.transform = `translateY(${-k}em)`;
        await wait(PACE.eachYear);
      }
      await wait(PACE.lastYear);
      await Promise.race([firstPhoto, wait(1500)]); // on slow data, give the first photo a moment
      endIntro();
    })();
  }

  /* ---------- In the field: endless grid, centre tile in focus ---------- */
  const data = JSON.parse($('#gallery-data').textContent);
  const stage = $('#stage');
  const grid = $('#grid');
  const field = $('#field');
  let gallery = null;

  if (stage) {
    const N = data.length;
    const G = 10;
    let tiles = $$('.tile', grid);
    let cols = 4, rows = 6, TW = 480, TH = 300, CW = 490, CH = 310, spanX = 1960, spanY = 1860, vw = 0, vh = 0;
    let ox = 0, oy = 0, tx = 0, ty = 0; // current and target drag offset
    let sx = 0, sy = 0;                 // scroll-driven offset
    let focusEl = null;
    let running = false;
    let inView = false;
    let dragged = false;

    const mod = (a, n) => ((a % n) + n) % n;

    function layout() {
      vw = stage.clientWidth || innerWidth;
      vh = stage.clientHeight || innerHeight;
      const phone = vw < 700;
      TW = phone ? Math.round(vw * 0.72) : Math.round(Math.min(520, Math.max(340, vw * 0.34)));
      TH = phone ? Math.round(TW * 1.22) : Math.round(TW * 0.625);
      CW = TW + G; CH = TH + G;
      cols = Math.ceil(vw / CW) + 1;
      rows = Math.max(Math.ceil(vh / CH) + 1, Math.ceil(N / cols));
      const need = cols * rows;
      // Add or remove repeat tiles so the grid wraps without holes.
      while (tiles.length < need) {
        const src = tiles[tiles.length % N];
        const c = src.cloneNode(true);
        c.dataset.i = String(tiles.length % N);
        c.setAttribute('aria-hidden', 'true');
        c.tabIndex = -1;
        grid.appendChild(c);
        tiles.push(c);
      }
      while (tiles.length > Math.max(need, N)) tiles.pop().remove();
      spanX = cols * CW; spanY = rows * CH;
      grid.style.setProperty('--tw', TW + 'px');
      tiles.forEach((t) => { t.style.setProperty('--tw', TW + 'px'); t.style.setProperty('--th', TH + 'px'); });
      if (!gallery || !gallery.ready) {
        ox = tx = vw / 2 - TW / 2;
        oy = ty = vh / 2 - TH / 2 + 20;
      }
      draw(true);
    }

    function scrollOffset() {
      const r = field.getBoundingClientRect();
      const total = Math.max(1, field.offsetHeight - innerHeight);
      const p = Math.min(1, Math.max(0, -r.top / total));
      sy = -p * CH * 2.4;
      sx = -p * CW * 0.8;
    }

    function draw(force) {
      const X = ox + sx, Y = oy + sy;
      let best = null, bd = Infinity;
      const cx = vw / 2, cy = vh / 2 + 20;
      for (let k = 0; k < tiles.length; k++) {
        const t = tiles[k];
        const c = k % cols, r = Math.floor(k / cols);
        const x = mod(c * CW + X + CW, spanX) - CW;
        const y = mod(r * CH + Y + CH, spanY) - CH;
        t.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
        const d = Math.hypot(x + TW / 2 - cx, y + TH / 2 - cy);
        if (d < bd) { bd = d; best = t; }
      }
      if (best !== focusEl || force) {
        if (focusEl) { focusEl.classList.remove('on'); stopVideo(focusEl); }
        focusEl = best;
        if (focusEl) { focusEl.classList.add('on'); startVideo(focusEl); }
      }
    }

    function startVideo(t) {
      const item = data[+t.dataset.i];
      if (!item.video || reduced) return;
      let v = $('video', t);
      if (!v) {
        v = document.createElement('video');
        v.className = 'media';
        v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', '');
        v.preload = 'auto';
        v.src = item.video;
        v.style.position = 'absolute'; v.style.inset = '0';
        $('.film', t).appendChild(v);
      }
      const p = v.play(); if (p && p.catch) p.catch(() => {});
    }
    function stopVideo(t) { const v = $('video', t); if (v) v.pause(); }

    let vx = 0, vy = 0;
    function tick() {
      if (!running) return;
      if (!pointer.down) { tx += vx; ty += vy; vx *= 0.92; vy *= 0.92; if (Math.abs(vx) < 0.05) vx = 0; if (Math.abs(vy) < 0.05) vy = 0; }
      scrollOffset();
      const k = reduced ? 1 : 0.14;
      ox += (tx - ox) * k; oy += (ty - oy) * k;
      draw(false);
      requestAnimationFrame(tick);
    }
    const start = () => { if (!running) { running = true; requestAnimationFrame(tick); } };
    const stop = () => { running = false; };
    new IntersectionObserver(([en]) => { inView = en.isIntersecting; inView ? start() : stop(); }, { rootMargin: '100px' }).observe(field);

    // Drag (mouse: both axes; touch: sideways, page scroll stays native)
    const pointer = { down: false, x: 0, y: 0, lx: 0, ly: 0, id: null, type: '' };
    stage.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      pointer.down = true; pointer.id = e.pointerId; pointer.type = e.pointerType;
      pointer.x = pointer.lx = e.clientX; pointer.y = pointer.ly = e.clientY;
      dragged = false; vx = vy = 0;
    });
    addEventListener('pointermove', (e) => {
      if (!pointer.down || e.pointerId !== pointer.id) return;
      const dx = e.clientX - pointer.lx, dy = e.clientY - pointer.ly;
      pointer.lx = e.clientX; pointer.ly = e.clientY;
      if (!dragged && Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y) > 6) { dragged = true; stage.classList.add('drag'); }
      if (dragged) {
        tx += dx; vx = dx;
        if (pointer.type === 'mouse') { ty += dy; vy = dy; }
      }
    });
    const up = () => { if (!pointer.down) return; pointer.down = false; stage.classList.remove('drag'); setTimeout(() => { dragged = false; }, 0); };
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
    // Trackpad sideways swipes move the grid; vertical wheel scrolls the page.
    stage.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); tx -= e.deltaX; }
    }, { passive: false });

    grid.addEventListener('click', (e) => {
      const t = e.target.closest('.tile');
      if (!t || dragged) return;
      lightbox.open(t);
    });
    grid.addEventListener('dragstart', (e) => e.preventDefault());

    addEventListener('resize', () => { clearTimeout(layout.t); layout.t = setTimeout(layout, 120); });
    gallery = { layout, ready: false, tiles: () => tiles };
    layout();
    gallery.ready = true;
  }

  /* ---------- Lightbox: clean, natural photo; the room takes its colour ---------- */
  const lightbox = (() => {
    const lb = $('#lb');
    const fig = $('.lbfig', lb);
    const bg = $('.lbbg', lb);
    const blurBox = $('.lbblur', lb);
    const blur = $('.lbblur img', lb);
    const title = $('.lbtitle', lb);
    const story = $('.lbstory', lb);
    const btnInfo = $('.lbinfo', lb);
    const nav = $('.lbnav', lb);
    const btnClose = $('.lbclose', lb);
    let idx = 0, src = null, open = false, moving = false, lastFocus = null;

    const roomColour = (c) => `rgb(${Math.round(c[0] * 0.34 + 6)},${Math.round(c[1] * 0.34 + 6)},${Math.round(c[2] * 0.34 + 6)})`;

    function fit(item) {
      const W = innerWidth, H = innerHeight, phone = W < 560;
      const pad = phone ? 14 : Math.max(24, W * 0.032);
      const top = phone ? 70 : 76;
      const bottom = phone ? 222 : 150;
      const aw = W - pad * 2, ah = H - top - bottom;
      const s = Math.min(aw / item.w, ah / item.h);
      const w = Math.round(item.w * s), h = Math.round(item.h * s);
      return { left: Math.round((W - w) / 2), top: Math.round(top + (ah - h) / 2), width: w, height: h };
    }

    function fill(item) {
      fig.innerHTML = '';
      lb.style.setProperty('--lbc', roomColour(item.color));
      blur.src = item.s;
      // Keep long titles beside the photo, not on top of it.
      const room = fit(item).left - title.offsetLeft - 24;
      const beside = room >= 130;
      lb.style.setProperty('--lbtw', beside ? room + 'px' : 'min(560px, 70vw)');
      if (beside) lb.style.setProperty('--lbfs', Math.min(26, innerWidth * 0.02, room / 9.3).toFixed(1) + 'px');
      else lb.style.removeProperty('--lbfs');
      if (item.video) {
        const v = document.createElement('video');
        v.src = item.video; v.controls = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.autoplay = true; v.loop = true;
        v.poster = item.l;
        fig.appendChild(v);
        const p = v.play(); if (p && p.catch) p.catch(() => {});
      } else {
        const lo = new Image(); lo.className = 'lo'; lo.alt = item.title + ', ' + item.line; lo.src = item.s;
        fig.appendChild(lo);
        requestAnimationFrame(() => requestAnimationFrame(() => lo.classList.add('clean')));
        const hi = new Image(); hi.className = 'hi'; hi.alt = ''; hi.decoding = 'async';
        hi.onload = () => { fig.appendChild(hi); requestAnimationFrame(() => hi.classList.add('ready')); };
        hi.src = item.l;
      }
      $('h3', title).textContent = item.title;
      $('.l1', title).textContent = item.line;
      $('.l2', title).textContent = item.place;
      $('.big', story).textContent = item.story;
      $('.note', story).textContent = item.note;
      btnInfo.hidden = !item.story;
      $('.count', nav).textContent = `${String(idx + 1).padStart(2, '0')} / ${String(data.length).padStart(2, '0')}`;
      lb.classList.remove('info');
      btnInfo.textContent = '+ Info';
    }

    function openTile(tile) {
      if (open || moving) return;
      moving = true; open = true;
      lastFocus = document.activeElement;
      idx = +tile.dataset.i; src = tile;
      const item = data[idx];
      lb.hidden = false;
      document.body.classList.add('lbopen');
      lenis && lenis.stop();
      document.documentElement.style.overflow = 'hidden';
      fill(item);
      const r = tile.getBoundingClientRect();
      const to = fit(item);
      tile.style.visibility = 'hidden';
      if (!hasGsap || reduced) {
        Object.assign(fig.style, { left: to.left + 'px', top: to.top + 'px', width: to.width + 'px', height: to.height + 'px' });
        [bg, blurBox, btnClose, nav].forEach((el) => { el.style.opacity = 1; });
        $$('.lbtitle > *').forEach((el) => { el.style.opacity = 1; el.style.transform = 'none'; });
        moving = false; btnClose.focus(); return;
      }
      gsap.set(fig, { left: r.left, top: r.top, width: r.width, height: r.height, borderRadius: 14, opacity: 1 });
      const tl = gsap.timeline({ onComplete: () => { moving = false; btnClose.focus({ preventScroll: true }); } });
      tl.to(bg, { opacity: 1, duration: 0.55, ease: 'power2.out' }, 0)
        .to(blurBox, { opacity: 1, duration: 0.9, ease: 'power2.out' }, 0.05)
        .to(fig, { left: to.left, top: to.top, width: to.width, height: to.height, borderRadius: 10, duration: 0.75, ease: 'expo.out' }, 0)
        .fromTo($$('.lbtitle > *'), { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'expo.out', stagger: 0.06 }, 0.3)
        .to([btnClose, nav], { opacity: 1, duration: 0.4 }, 0.35);
    }

    function close() {
      if (!open || moving) return;
      moving = true;
      const done = () => {
        lb.hidden = true; open = false; moving = false;
        if (src) src.style.visibility = '';
        document.body.classList.remove('lbopen');
        document.documentElement.style.overflow = '';
        lenis && lenis.start();
        fig.innerHTML = '';
        if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
      };
      lb.classList.remove('info');
      if (!hasGsap || reduced) { done(); return; }
      const r = src ? src.getBoundingClientRect() : null;
      const onScreen = r && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
      const tl = gsap.timeline({ onComplete: done });
      tl.to([$$('.lbtitle > *'), btnClose, nav], { opacity: 0, duration: 0.25 }, 0)
        .to(bg, { opacity: 0, duration: 0.5, ease: 'power2.inOut' }, 0.1)
        .to(blurBox, { opacity: 0, duration: 0.4 }, 0);
      const lo = $('.lo', fig); if (lo) lo.classList.remove('clean');
      const hi = $('.hi', fig); if (hi) hi.classList.remove('ready');
      if (onScreen) tl.to(fig, { left: r.left, top: r.top, width: r.width, height: r.height, borderRadius: 14, duration: 0.6, ease: 'expo.inOut' }, 0);
      else tl.to(fig, { opacity: 0, scale: 0.96, duration: 0.4 }, 0);
    }

    function go(step) {
      if (!open || moving) return;
      moving = true;
      if (src) src.style.visibility = '';
      idx = (idx + step + data.length) % data.length;
      src = (gallery && gallery.tiles().find((t) => +t.dataset.i === idx && t.getBoundingClientRect().bottom > 0 && t.getBoundingClientRect().top < innerHeight)) || null;
      if (src) src.style.visibility = 'hidden';
      const item = data[idx];
      const to = fit(item);
      if (!hasGsap || reduced) { fill(item); Object.assign(fig.style, { left: to.left + 'px', top: to.top + 'px', width: to.width + 'px', height: to.height + 'px' }); moving = false; return; }
      const tl = gsap.timeline({ onComplete: () => { moving = false; } });
      tl.to(fig, { opacity: 0, x: -24 * step, duration: 0.22, ease: 'power2.in' })
        .to($$('.lbtitle > *'), { opacity: 0, y: -10, duration: 0.2 }, 0)
        .add(() => { fill(item); gsap.set(fig, { left: to.left, top: to.top, width: to.width, height: to.height, x: 24 * step }); })
        .to(fig, { opacity: 1, x: 0, duration: 0.5, ease: 'expo.out' })
        .fromTo($$('.lbtitle > *'), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, ease: 'expo.out', stagger: 0.05 }, '<');
    }

    btnClose.addEventListener('click', close);
    $('.prev', lb).addEventListener('click', () => go(-1));
    $('.nextp', lb).addEventListener('click', () => go(1));
    btnInfo.addEventListener('click', () => {
      const on = lb.classList.toggle('info');
      btnInfo.textContent = on ? '− Info' : '+ Info';
    });
    story.addEventListener('click', () => { lb.classList.remove('info'); btnInfo.textContent = '+ Info'; });
    addEventListener('keydown', (e) => {
      if (!open) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'i') btnInfo.click();
    });
    // Swipe between photos on a phone
    let sx0 = null, sy0 = 0;
    lb.addEventListener('pointerdown', (e) => { if (e.target.closest('button, video')) return; sx0 = e.clientX; sy0 = e.clientY; });
    lb.addEventListener('pointerup', (e) => {
      if (sx0 === null) return;
      const dx = e.clientX - sx0, dy = e.clientY - sy0; sx0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
      else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) close();
    });
    addEventListener('resize', () => {
      if (!open) return;
      const to = fit(data[idx]);
      if (hasGsap) gsap.set(fig, to); else Object.assign(fig.style, { left: to.left + 'px', top: to.top + 'px', width: to.width + 'px', height: to.height + 'px' });
    });
    return { open: openTile, close };
  })();

  /* ---------- THE WORK: mosaic grows between the words ---------- */
  if (hasGsap && window.ScrollTrigger && !reduced) {
    const tl = gsap.timeline({
      scrollTrigger: { trigger: '.work', start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true }
    });
    const narrow = () => innerWidth < 700;
    tl.fromTo('.mosaic', { scale: () => (narrow() ? 0.2 : 0.14) }, { scale: 1, ease: 'power1.inOut', duration: 1 }, 0)
      .to('.wthe', { x: () => (narrow() ? 0 : -innerWidth * 0.55), y: () => (narrow() ? -innerHeight * 0.55 : 0), ease: 'power1.in', duration: 0.8 }, 0)
      .to('.wwork', { x: () => (narrow() ? 0 : innerWidth * 0.55), y: () => (narrow() ? innerHeight * 0.55 : 0), ease: 'power1.in', duration: 0.8 }, 0);
    // Columns drift at different speeds, and each one comes to rest with a whole photo at the top.
    $$('.mcol').forEach((c) => {
      const rest = () => {
        const tiles = $$('.mtile', c);
        const last = tiles[tiles.length - 1];
        const end = last.offsetTop + last.offsetHeight;
        const drift = end * 0.18 * +c.dataset.speed;
        const stops = tiles.map((t) => t.offsetTop).filter((y) => y + $('.mosaic').offsetHeight <= end);
        return -stops.reduce((a, b) => (Math.abs(b - drift) < Math.abs(a - drift) ? b : a), 0);
      };
      tl.to(c, { y: rest, ease: 'none', duration: 1 }, 0);
    });
  }

  /* ---------- Project clips: downloaded only when their page is open, played only while they show ---------- */
  function syncClip(v) {
    const layer = v.closest('.layer');
    if (v.inView && !v.poster) v.poster = v.dataset.poster;
    if (v.inView && (!layer || layer.classList.contains('on'))) {
      if (reduced) v.controls = true;
      if (!v.getAttribute('src')) v.src = v.dataset.src;
      if (!reduced) { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
    } else v.pause();
  }
  const clips = new IntersectionObserver((ens) => ens.forEach((en) => { en.target.inView = en.isIntersecting; syncClip(en.target); }), { rootMargin: '150px 0px' });
  $$('.project video').forEach((v) => { v.muted = true; clips.observe(v); });

  /* ---------- Numbers on pictures count up once, when they come into view ---------- */
  function countUp(box) {
    const el = $('.over .sv', box);
    if (!el || el.done || reduced) return;
    el.done = true;
    const text = el.textContent;
    const m = text.match(/^(\D*)(\d[\d,]*(?:\.\d+)?)(\D*)$/);
    if (!m) return;
    const to = parseFloat(m[2].replace(/,/g, ''));
    const digits = (m[2].split('.')[1] || '').length;
    const was = (el.nextElementSibling.textContent.match(/up from ([\d.]+)/) || [])[1];
    const from = was ? parseFloat(was) : 0;
    if (to < 4) return;
    const t0 = performance.now() + 250;
    const frame = (t) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 1400));
      const v = from + (to - from) * (1 - Math.pow(1 - k, 4));
      el.textContent = k < 1 ? m[1] + v.toLocaleString('en', { minimumFractionDigits: digits, maximumFractionDigits: digits }) + m[3] : text;
      if (k < 1) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  // On phones each picture sits inside its step, so it wakes up when it scrolls into view.
  const mobs = new IntersectionObserver((ens) => ens.forEach((en) => {
    en.target.classList.toggle('on', en.isIntersecting);
    if (en.isIntersecting) countUp(en.target);
  }), { threshold: 0.35 });
  $$('.project .mob').forEach((m) => mobs.observe(m));

  /* ---------- Project pages: pinned image follows the step in view ---------- */
  $$('.project').forEach((p) => {
    const steps = $$('.step', p);
    const layers = $$('.layer', p);
    const io = new IntersectionObserver((ens) => {
      ens.forEach((en) => {
        if (!en.isIntersecting) return;
        const j = +en.target.dataset.j;
        steps.forEach((s, k) => s.classList.toggle('on', k === j));
        layers.forEach((l, k) => {
          l.classList.toggle('on', k === j);
          const img = $('img', l); if (img && k <= j + 1) img.loading = 'eager';
          const v = $('video', l); if (v) syncClip(v);
          if (k === j) countUp(l);
        });
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach((s) => io.observe(s));
  });

  /* ---------- See all work ---------- */
  const more = $('#more');
  if (more) more.addEventListener('click', () => {
    $('.list').classList.add('all');
    if (window.ScrollTrigger) ScrollTrigger.refresh();
    gallery && gallery.layout();
    const f = $('.filters button'); if (f) f.focus({ preventScroll: true });
  });

  /* ---------- Work filters ---------- */
  $$('.filters button').forEach((b) => b.addEventListener('click', () => {
    $$('.filters button').forEach((x) => x.classList.toggle('on', x === b));
    const f = b.dataset.f;
    $$('.list .row').forEach((r) => r.classList.toggle('out', !!f && r.dataset.cat !== f));
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  }));

  /* ---------- Copy email ---------- */
  $$('.copy').forEach((b) => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; }
    catch (e) { b.textContent = 'Select the address to copy'; }
    setTimeout(() => { b.textContent = 'Copy'; }, 1800);
  }));

  /* ---------- Footer year: always the current one ---------- */
  $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

  /* ---------- First route ---------- */
  if (location.hash.length > 1) {
    const name = decodeURIComponent(location.hash.slice(1));
    if (viewFor(name) && name !== 'home') {
      views.forEach((x) => { x.hidden = x.dataset.view !== name; });
      current = name;
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    } else if (anchors[name]) {
      setTimeout(() => scrollTo($(anchors[name]), true), 50);
    }
  }
}
