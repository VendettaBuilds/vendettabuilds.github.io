/* VenBuilds — site animations */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const body = document.body;

  /* --- High Speed switch: turns off the costly effects (the choice is saved on this device) --- */
  const root = document.documentElement, speedBtn = $('#speedToggle'), speedHooks = [];
  let fast = false;
  try { fast = localStorage.getItem('vb-fast') === '1'; } catch {}
  root.classList.toggle('fast', fast);
  const setFast = (on, save) => {
    fast = on;
    root.classList.toggle('fast', on);
    if (speedBtn) speedBtn.setAttribute('aria-checked', String(on));
    if (save) { try { localStorage.setItem('vb-fast', on ? '1' : '0'); } catch {} }
    speedHooks.forEach(f => f(on));
  };

  /* --- text scramble (eyebrow labels) --- */
  const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#/<>_*+=';
  function scramble(el) {
    if (reduce) return;
    const text = el.dataset.text || (el.dataset.text = el.textContent);
    const dur = 750, t0 = performance.now();
    const step = now => {
      const p = Math.min(1, (now - t0) / dur);
      const n = Math.floor(p * text.length);
      let out = text.slice(0, n);
      for (let i = n; i < text.length; i++) out += text[i] === ' ' ? ' ' : glyphs[(Math.random() * glyphs.length) | 0];
      el.textContent = out;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* --- split the big title into letters --- */
  $$('.split').forEach(el => {
    const t = el.textContent.trim();
    el.textContent = '';
    [...t].forEach((c, i) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.style.setProperty('--i', i);
      s.textContent = c;
      el.appendChild(s);
    });
  });

  /* --- 3D block build in the hero --- */
  const scene = $('#scene');
  if (scene) {
    const S = 60;
    const blocks = [
      [-1, 0, -1], [0, 0, -1], [1, 0, -1], [-1, 0, 0], [0, 0, 0], [1, 0, 0], [-1, 0, 1], [0, 0, 1], [1, 0, 1],
      [0, 1, 0], [1, 1, -1], [-1, 1, 1], [0, 2, 0], [1, 2, -1], [0, 3, 0]
    ];
    const make = ([x, y, z], i, extra) => {
      const b = document.createElement('div');
      b.className = 'block' + (extra ? ' ' + extra : '');
      const set = (k, v) => b.style.setProperty(k, v);
      set('--x', x * S + 'px'); set('--y', -y * S + 'px'); set('--z', z * S + 'px');
      set('--sx', (x * S + (Math.random() - 0.5) * 700) + 'px');
      set('--sy', (-y * S - 350 - Math.random() * 300) + 'px');
      set('--sz', (z * S + (Math.random() - 0.5) * 700) + 'px');
      set('--d', (0.8 + i * 0.075).toFixed(3) + 's');
      const c = document.createElement('div');
      c.className = 'cube' + (y >= 3 || (y === 2 && x === 1) ? ' lit' : '');
      ['f', 'k', 'r', 'l', 't'].forEach(f => { // no bottom face: the camera always looks down on the build
        const face = document.createElement('i');
        face.className = 'face ' + f;
        c.appendChild(face);
      });
      b.appendChild(c);
      scene.appendChild(b);
    };
    blocks.forEach((p, i) => make(p, i));
    make([1, 1.35, 1], blocks.length, 'ghost'); // the block "being placed"

    const wrap = $('#tiltWrap'), aurora = $('.aurora');
    if (fine && !reduce) {
      $('.hero').addEventListener('mousemove', e => {
        if (fast) return;
        const px = e.clientX / innerWidth - 0.5, py = e.clientY / innerHeight - 0.5;
        wrap.style.transform = `rotateX(${(-py * 14).toFixed(2)}deg) rotateY(${(px * 20).toFixed(2)}deg)`;
        aurora.style.transform = `translate(${(px * 40).toFixed(1)}px, ${(py * 40).toFixed(1)}px)`;
      });
    }
  }

  /* --- start after the loader --- */
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    body.classList.add('loaded');
    $$('.hero [data-scramble]').forEach(el => setTimeout(() => scramble(el), 350));
    setTimeout(() => body.classList.add('ready'), 2900);
  };
  addEventListener('load', () => setTimeout(start, reduce ? 0 : 750));
  setTimeout(start, 3500); // never stay stuck on the loader

  /* --- scroll reveal --- */
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      $$('[data-scramble]', e.target).forEach(scramble);
      io.unobserve(e.target);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach(el => io.observe(el));

  /* --- nav + scroll progress --- */
  const nav = $('#nav'), bar = $('#progress');
  let lastY = scrollY, maxScroll = 1, ticking = false;
  const measure = () => { maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight); };
  const onScroll = () => {
    ticking = false;
    const y = scrollY;
    nav.classList.toggle('scrolled', y > 20);
    nav.classList.toggle('hide', y > lastY && y > 500);
    lastY = y;
    bar.style.transform = `scaleX(${Math.min(1, y / maxScroll)})`;
  };
  // at most one update per frame, and no layout reads while scrolling
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', measure);
  addEventListener('load', measure);
  measure();
  onScroll();

  /* --- pause looping animations of sections that are off screen --- */
  const pauser = new IntersectionObserver(entries => {
    entries.forEach(e => e.target.classList.toggle('paused', !e.isIntersecting));
  });
  $$('.hero, .marquee, #team, .contact').forEach(el => pauser.observe(el));

  if (fine && !reduce) {
    /* --- custom cursor --- */
    speedHooks.push(on => body.classList.toggle('has-cursor', !on)); // High Speed = the normal mouse pointer
    const ring = $('#cursor'), dot = $('#cursorDot');
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my, following = false;
    // the ring only animates while it is catching up (no work while the mouse rests)
    const follow = () => {
      rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
      ring.style.transform = `translate(${rx.toFixed(1)}px, ${ry.toFixed(1)}px)`;
      if (Math.abs(mx - rx) + Math.abs(my - ry) > 0.3) requestAnimationFrame(follow);
      else following = false;
    };
    addEventListener('mousemove', e => {
      if (fast) return;
      mx = e.clientX; my = e.clientY;
      dot.style.transform = `translate(${mx}px, ${my}px)`;
      if (!following) { following = true; requestAnimationFrame(follow); }
    }, { passive: true });
    document.addEventListener('mouseover', e => ring.classList.toggle('big', !!e.target.closest('a, button, .card, .member')));
    document.addEventListener('mouseleave', () => body.classList.add('cursor-out'));
    document.addEventListener('mouseenter', () => body.classList.remove('cursor-out'));

    /* --- magnetic buttons --- */
    $$('.magnetic').forEach(b => {
      b.addEventListener('mousemove', e => {
        if (fast) return;
        const r = b.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
        b.style.transform = `translate(${(x * 0.25).toFixed(1)}px, ${(y * 0.35).toFixed(1)}px)`;
      });
      b.addEventListener('mouseleave', () => { b.style.transform = ''; });
    });

    /* --- 3D tilt + spotlight on cards --- */
    $$('.tilt').forEach(c => {
      c.addEventListener('mousemove', e => {
        if (fast) return;
        const r = c.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        const k = Math.min(1, 420 / r.width) * 9;
        c.style.setProperty('--ry', ((px - 0.5) * k).toFixed(2) + 'deg');
        c.style.setProperty('--rx', ((0.5 - py) * k).toFixed(2) + 'deg');
        c.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        c.style.setProperty('--my', (py * 100).toFixed(1) + '%');
      });
      c.addEventListener('mouseleave', () => {
        c.style.setProperty('--rx', '0deg');
        c.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* --- particle network in the hero --- */
  const cv = $('#particles');
  if (cv && !reduce) {
    const ctx = cv.getContext('2d');
    let W = 0, H = 0, pts = [], run = false;
    const m = { x: -1e4, y: -1e4 };
    const resize = () => {
      const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(110, (W * H) / 14000));
      pts = Array.from({ length: n }, () => ({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35,
        r: Math.random() * 1.5 + 0.5
      }));
    };
    resize();
    let rsz;
    addEventListener('resize', () => { clearTimeout(rsz); rsz = setTimeout(resize, 150); });
    const hero = cv.parentElement;
    hero.addEventListener('mousemove', e => {
      const r = cv.getBoundingClientRect();
      m.x = e.clientX - r.left; m.y = e.clientY - r.top;
    });
    hero.addEventListener('mouseleave', () => { m.x = m.y = -1e4; });

    // Speed: the colour is set once and each line only changes globalAlpha (a number), instead of
    // building and parsing a new rgba() text for every line. Squared distances avoid most square roots.
    const LINK = 130, LINK2 = LINK * LINK, MOUSE = 200, MOUSE2 = MOUSE * MOUSE;
    const draw = () => {
      if (!run) return;
      ctx.clearRect(0, 0, W, H);
      for (const p of pts) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;
        const dx = p.x - m.x, dy = p.y - m.y, d2 = dx * dx + dy * dy;
        if (d2 > 0 && d2 < 19600) { const d = Math.sqrt(d2), f = ((140 - d) / 140) * 2; p.x += (dx / d) * f; p.y += (dy / d) * f; }
      }
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgb(167,139,250)';
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        for (let j = i + 1; j < pts.length; j++) {
          const b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
          if (d2 < LINK2) {
            ctx.globalAlpha = (1 - Math.sqrt(d2) / LINK) * 0.22;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
      }
      ctx.strokeStyle = 'rgb(196,181,253)';
      for (const a of pts) {
        const dx = a.x - m.x, dy = a.y - m.y, d2 = dx * dx + dy * dy;
        if (d2 < MOUSE2) {
          ctx.globalAlpha = (1 - Math.sqrt(d2) / MOUSE) * 0.45;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(m.x, m.y); ctx.stroke();
        }
      }
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = 'rgb(196,181,253)';
      for (const p of pts) { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill(); }
      ctx.globalAlpha = 1;
      requestAnimationFrame(draw);
    };
    // runs only while the hero is on screen and High Speed is off
    let seen = false;
    const update = () => {
      const was = run;
      run = seen && !fast;
      if (run && !was) requestAnimationFrame(draw);
      if (!run) ctx.clearRect(0, 0, W, H);
    };
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; update(); }).observe(cv);
    speedHooks.push(update);
  }

  /* --- lightbox: click a build to see it big --- */
  const shots = $$('.card[data-full]');
  if (shots.length) {
    const lb = document.createElement('div');
    lb.className = 'lb';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', 'Build preview');
    lb.innerHTML =
      '<button class="lb-btn lb-close" type="button" aria-label="Close">&#10005;</button>' +
      '<button class="lb-btn lb-prev" type="button" aria-label="Previous build">&#8592;</button>' +
      '<button class="lb-btn lb-next" type="button" aria-label="Next build">&#8594;</button>' +
      '<figure><img alt=""><figcaption><span><b></b><span class="lb-text"></span></span><span class="lb-count"></span></figcaption></figure>';
    body.appendChild(lb);
    const img = $('img', lb), title = $('b', lb), text = $('.lb-text', lb), count = $('.lb-count', lb);
    let cur = 0;
    const show = (i, swap) => {
      cur = (i + shots.length) % shots.length;
      const c = shots[cur];
      img.src = c.dataset.full;
      img.alt = $('img', c).alt;
      title.textContent = $('h3', c).textContent;
      text.textContent = $('.card-body p', c).textContent;
      count.textContent = `${String(cur + 1).padStart(2, '0')} / ${String(shots.length).padStart(2, '0')}`;
      if (swap) { img.classList.remove('swap'); void img.offsetWidth; img.classList.add('swap'); }
    };
    const open = i => { show(i); lb.classList.add('open'); body.style.overflow = 'hidden'; $('.lb-close', lb).focus({ preventScroll: true }); };
    const close = () => { lb.classList.remove('open'); body.style.overflow = ''; shots[cur].focus({ preventScroll: true }); };
    shots.forEach((c, i) => {
      c.tabIndex = 0;
      c.setAttribute('role', 'button');
      c.addEventListener('click', () => open(i));
      c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); } });
    });
    $('.lb-close', lb).addEventListener('click', close);
    $('.lb-prev', lb).addEventListener('click', e => { e.stopPropagation(); show(cur - 1, true); });
    $('.lb-next', lb).addEventListener('click', e => { e.stopPropagation(); show(cur + 1, true); });
    lb.addEventListener('click', e => { if (e.target === lb) close(); });
    addEventListener('keydown', e => {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') show(cur - 1, true);
      else if (e.key === 'ArrowRight') show(cur + 1, true);
    });
  }

  /* --- copy Discord name --- */
  const toastEl = $('#toast');
  let toastTimer;
  const toast = msg => {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  };
  $$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    const t = b.dataset.copy;
    try { await navigator.clipboard.writeText(t); toast('Copied: ' + t); }
    catch { toast('Discord: ' + t); }
  }));

  /* --- make pictures harder to save (right-click / drag) --- */
  document.addEventListener('contextmenu', e => {
    if (e.target.closest('img, .card, .lb, .avatar')) {
      e.preventDefault();
      toast('© VenBuilds — pictures are protected');
    }
  });
  document.addEventListener('dragstart', e => { if (e.target.closest('img')) e.preventDefault(); });

  if (speedBtn) speedBtn.addEventListener('click', () => {
    setFast(!fast, true);
    toast(fast ? 'High Speed on: heavy effects are off' : 'High Speed off: all effects are back');
  });
  setFast(fast);

  $('#year').textContent = new Date().getFullYear();
})();
