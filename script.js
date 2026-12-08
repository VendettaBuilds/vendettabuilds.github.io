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

  /* --- floating 3D Roblox brick (2x4) in the hero --- */
  const scene = $('#scene');
  if (scene) {
    const U = 72, L = 4 * U, W = 2 * U, H = Math.round(1.2 * U), S = Math.round(0.52 * U), SH = Math.round(0.2 * U);
    // a flat face: w x h, centred on its group's origin, then turned / pushed into place
    const face = (parent, cls, w, h, tf) => {
      const f = document.createElement('i');
      f.className = cls;
      f.style.cssText = `width:${w}px;height:${h}px;margin:${-h / 2}px 0 0 ${-w / 2}px;transform:${tf}`;
      parent.appendChild(f);
    };
    const brick = document.createElement('div');
    brick.className = 'brick';
    face(brick, 'bf top', L, W, `rotateX(90deg) translateZ(${H / 2}px)`);
    face(brick, 'bf bot', L, W, `rotateX(-90deg) translateZ(${H / 2}px)`);
    // sides s0-s3 = front, right, back, left: each gets its own light (--o0..--o3) as the brick turns
    face(brick, 'bf s0', L, H, `translateZ(${W / 2}px)`);
    face(brick, 'bf s1', W, H, `rotateY(90deg) translateZ(${L / 2}px)`);
    face(brick, 'bf s2', L, H, `rotateY(180deg) translateZ(${W / 2}px)`);
    face(brick, 'bf s3', W, H, `rotateY(-90deg) translateZ(${L / 2}px)`);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) {
      const st = document.createElement('div');
      st.className = 'stud';
      st.style.cssText = `--d:${(0.85 + (j * 4 + i) * 0.035).toFixed(3)}s;transform:translate3d(${(i - 1.5) * U}px,${-H / 2}px,${(j - 0.5) * U}px)`;
      face(st, 'sf top', S, S, `rotateX(90deg) translateZ(${SH}px)`);
      face(st, 'sf s0', S, SH, `translateY(${-SH / 2}px) translateZ(${S / 2}px)`);
      face(st, 'sf s1', S, SH, `translateY(${-SH / 2}px) rotateY(90deg) translateZ(${S / 2}px)`);
      face(st, 'sf s2', S, SH, `translateY(${-SH / 2}px) rotateY(180deg) translateZ(${S / 2}px)`);
      face(st, 'sf s3', S, SH, `translateY(${-SH / 2}px) rotateY(-90deg) translateZ(${S / 2}px)`);
      brick.appendChild(st);
    }
    scene.appendChild(brick);

    // motion: slow spin + float + sway, drag to spin it (it keeps spinning, then slows back), click = hop + fast spin
    const art = $('#heroArt'), ground = $('.ground'), D = Math.PI / 180, LIGHT = -35; // light from the front-left
    const BASE = 9; // degrees per second when nobody touches it (slow-mo)
    let yaw = 45, vel = BASE, hopAt = -9, t0 = performance.now(), last = t0, raf = 0, onScreen = true, drag = null;
    const pose = (t, still) => {
      const bob = still ? 0 : Math.sin(t * 2 * Math.PI / 7) * 12;
      const hp = (t - hopAt) / 0.75, hop = hp > 0 && hp < 1 ? Math.sin(hp * Math.PI) * 46 : 0;
      const roll = still ? 0 : Math.sin(t * 2 * Math.PI / 11) * 3;
      const pitch = -26 + (still ? 0 : Math.sin(t * 2 * Math.PI / 9) * 3);
      scene.style.transform = `translateY(${(bob - hop).toFixed(2)}px) rotateZ(${roll.toFixed(2)}deg) rotateX(${pitch.toFixed(2)}deg) rotateY(${yaw.toFixed(2)}deg)`;
      for (let k = 0; k < 4; k++) { // a side facing the light is bright, one turned away goes dark
        const lit = Math.max(0, Math.cos((yaw + k * 90 - LIGHT) * D));
        scene.style.setProperty('--o' + k, (0.62 * (1 - lit)).toFixed(3));
      }
      const up = (bob - hop) / 60; // higher brick = smaller, fainter shadow
      ground.style.transform = `translate(-50%,-50%) scale(${(1 + up * 0.5).toFixed(3)})`;
      ground.style.opacity = (1 + up * 0.8).toFixed(3);
    };
    const frame = now => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!drag) { vel += (BASE - vel) * Math.min(1, dt * 1.2); yaw += vel * dt; }
      pose((now - t0) / 1000);
      if (onScreen && !fast) raf = requestAnimationFrame(frame);
    };
    const run = () => {
      if (reduce) return pose(0, true);
      if (fast) { cancelAnimationFrame(raf); raf = 0; yaw = 45; return pose(0, true); } // High Speed: a still brick
      if (!raf && onScreen) { last = performance.now(); raf = requestAnimationFrame(frame); }
    };
    new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; run(); }).observe(art);
    speedHooks.push(run);
    pose(0, true);

    if (!reduce) {
      art.addEventListener('pointerdown', e => {
        if (fast || e.button > 0) return;
        if (e.pointerType === 'mouse') e.preventDefault(); // no text selection while spinning it
        drag = { x: e.clientX, lx: e.clientX, lt: performance.now(), v: 0, moved: false, onBrick: !!e.target.closest('.brick') };
      });
      addEventListener('pointermove', e => {
        if (!drag) return;
        const now = performance.now(), dx = e.clientX - drag.lx;
        if (Math.abs(e.clientX - drag.x) > 6) drag.moved = true;
        yaw += dx * 0.45;
        drag.v = drag.v * 0.6 + (dx * 0.45 / Math.max(8, now - drag.lt) * 1000) * 0.4;
        drag.lx = e.clientX; drag.lt = now;
      });
      const release = () => {
        if (!drag) return;
        if (drag.moved) vel = Math.max(-720, Math.min(720, drag.v)); // fling: keeps spinning, then slows back
        else if (drag.onBrick) { hopAt = (performance.now() - t0) / 1000; vel = (vel < 0 ? -1 : 1) * 560; } // click
        drag = null;
      };
      addEventListener('pointerup', release);
      addEventListener('pointercancel', release);
    }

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
    document.addEventListener('mouseover', e => ring.classList.toggle('big', !!e.target.closest('a, button, .card, .member, .brick')));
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
