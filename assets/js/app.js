/* Eric Dalton v3 — interactions. Every feature degrades gracefully: content is pre-rendered. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const G = window.gsap, ST = window.ScrollTrigger;
  const safe = (n, f) => { try { f(); } catch (e) { console.error('[' + n + ']', e); } };
  if (G && ST) G.registerPlugin(ST);

  // ---------- smooth scroll ----------
  let lenis = null;
  safe('lenis', () => {
    if (RM || !window.Lenis) return;
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    if (G && ST) { lenis.on('scroll', ST.update); G.ticker.add(t => lenis.raf(t * 1000)); G.ticker.lagSmoothing(0); }
    else { const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
  });
  // ---------- chapters (tabbed pages) ----------
  const chapters = $$('.chapter'), tabs = $$('[data-tab]');
  const toTop = () => { lenis ? lenis.scrollTo(0, { immediate: true }) : scrollTo(0, 0); };
  let current = null;
  const show = (ch) => {
    if (!ch || ch === current) return false;
    chapters.forEach(c => c.classList.toggle('active', c === ch));
    tabs.forEach(t => { const on = t.dataset.tab === ch.dataset.ch; t.classList.toggle('active', on); t.setAttribute('aria-selected', on); });
    current = ch; toTop();
    document.title = (ch.dataset.ch === 'overview' ? '' : ch.getAttribute('aria-label') + ' · ') + 'Eric Dalton — Lead Solutions Engineer, Salesforce';
    requestAnimationFrame(() => { ST && ST.refresh(); window.dispatchEvent(new Event('chapter:show')); });
    return true;
  };
  const scrollToEl = (el) => { lenis ? lenis.scrollTo(el, { offset: -90 }) : el.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); };
  const goTo = (el) => {
    if (!el) return; const ch = el.closest('.chapter');
    const changed = show(ch);
    if (ch && el.id === ch.dataset.anchor) { if (!changed) toTop(); return; }
    setTimeout(() => scrollToEl(el), changed ? 120 : 0);
  };
  const route = (hash, push) => {
    const id = (hash || '').replace(/^#/, '');
    const el = (id && document.getElementById(id)) || $('#top');
    goTo(el);
    if (push && location.hash !== '#' + id) history.pushState(null, '', '#' + id);
  };
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    const h = a.getAttribute('href'); if (h.length < 2 || h === '#main') return;
    if (!document.getElementById(h.slice(1))) return;
    e.preventDefault(); closeDrawer(); route(h, true);
  });
  addEventListener('popstate', () => route(location.hash, false));
  document.addEventListener('click', e => { if (e.target.closest('[data-top]')) { e.preventDefault(); lenis ? lenis.scrollTo(0) : scrollTo({ top: 0, behavior: 'smooth' }); } });
  route(location.hash, false);

  // ---------- nav / progress ----------
  safe('nav', () => {
    const nav = $('#nav'), bar = $('.progress');
    const on = () => { const y = scrollY, h = document.documentElement.scrollHeight - innerHeight; nav.classList.toggle('scrolled', y > 40); bar.style.setProperty('--p', h > 0 ? y / h : 0); };
    addEventListener('scroll', on, { passive: true }); on();
    addEventListener('chapter:show', on);
  });
  const drawer = $('#drawer');
  function closeDrawer() { drawer && drawer.classList.remove('open'); }
  $('[data-drawer]')?.addEventListener('click', () => drawer.classList.add('open'));
  $('[data-drawer-close]')?.addEventListener('click', closeDrawer);

  // ---------- about mini-tabs ----------
  safe('about-tabs', () => {
    const tb = $$('[data-atab]'); if (!tb.length) return;
    const set = (k) => { tb.forEach(t => t.setAttribute('aria-selected', t.dataset.atab === k)); $$('.apane').forEach(p => p.classList.toggle('on', p.id === 'apane-' + k)); };
    tb.forEach(t => t.addEventListener('click', () => set(t.dataset.atab))); set('work');
    const nk = $$('[data-nick]'), nq = $$('[data-nq]');
    const pick = (i) => { nk.forEach(n => n.setAttribute('aria-expanded', n.dataset.nick === String(i))); nq.forEach(q => q.hidden = q.dataset.nq !== String(i)); };
    nk.forEach(n => n.addEventListener('click', () => pick(n.dataset.nick))); pick(0);
  });

  // ---------- reveals ----------
  safe('reveal', () => {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    $$('.rv').forEach(el => io.observe(el));
  });

  // ---------- hero ----------
  safe('hero-split', () => {
    if (RM || !G) return;
    $$('[data-split]').forEach((el, k) => {
      const txt = el.textContent; el.setAttribute('aria-label', txt); el.innerHTML = [...txt].map(c => `<span style="display:inline-block" aria-hidden="true">${c}</span>`).join('');
      G.from(el.children, { yPercent: 110, opacity: 0, rotate: 6, duration: 1.1, ease: 'expo.out', stagger: 0.045, delay: 0.15 + k * 0.18 });
    });
    G.from('.hero-portrait .cut', { y: 60, opacity: 0, duration: 1.4, ease: 'expo.out', delay: .2 });
    G.from('.hero-portrait .halo', { scale: .6, opacity: 0, duration: 1.8, ease: 'expo.out' });
    G.from('.orbit', { y: 30, opacity: 0, duration: 1, ease: 'expo.out', stagger: .12, delay: .7 });
    if (ST) {
      G.to('.hero-portrait', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
      G.to('.hero-name', { yPercent: -18, opacity: .2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    }
  });
  safe('hero-mouse', () => {
    if (RM || !fine) return;
    const orb = $$('.orbit'), cut = $('.hero-portrait .cut');
    addEventListener('pointermove', e => {
      const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
      orb.forEach(o => { const d = +o.dataset.depth || 1; o.style.transform = `translate3d(${x * 22 * d}px,${y * 18 * d}px,0)`; });
      if (cut) cut.style.transform = `translate3d(${x * -10}px,${y * -6}px,0)`;
    }, { passive: true });
  });
  safe('stars', () => {
    const cv = $('#stars'); if (!cv) return; const cx = cv.getContext('2d');
    let W, H, pts = [], mx = -1e4, my = -1e4, raf, vis = true; const dpr = Math.min(devicePixelRatio || 1, 2);
    const init = () => { W = cv.width = cv.offsetWidth * dpr; H = cv.height = cv.offsetHeight * dpr; const n = Math.round(Math.min(120, W * H / (16000 * dpr * dpr))); pts = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .18 * dpr, vy: (Math.random() - .5) * .18 * dpr, r: (Math.random() * 1.4 + .4) * dpr, g: Math.random() < .12 })); };
    const draw = () => {
      cx.clearRect(0, 0, W, H); const L = 130 * dpr;
      for (const p of pts) { if (!RM) { p.x += p.vx; p.y += p.vy; if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1; }
        const dm = Math.hypot(p.x - mx, p.y - my); if (dm < 160 * dpr && !RM) { p.x += (p.x - mx) / dm * .6; p.y += (p.y - my) / dm * .6; } }
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) { const a = pts[i], b = pts[j], d = Math.hypot(a.x - b.x, a.y - b.y); if (d < L) { cx.strokeStyle = `rgba(127,211,255,${(1 - d / L) * .16})`; cx.lineWidth = dpr * .6; cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke(); } }
      for (const p of pts) { cx.fillStyle = p.g ? 'rgba(244,185,66,.9)' : 'rgba(200,230,255,.75)'; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 7); cx.fill(); }
      if (!RM && vis) raf = requestAnimationFrame(draw);
    };
    init(); draw(); addEventListener('resize', () => { init(); if (RM) draw(); });
    const hero = $('.hero'); hero.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mx = (e.clientX - r.left) * dpr; my = (e.clientY - r.top) * dpr; });
    new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis && !RM) { cancelAnimationFrame(raf); draw(); } }).observe(hero);
  });
  safe('film', () => {
    const src = document.body.dataset.film; if (!src) return;
    const btn = $('button[data-film]'); if (!btn) return; btn.hidden = false;
    const loop = $('[data-hero-loop]'); if (loop && !RM && innerWidth > 700) { loop.src = src.replace('eric-dalton-career.mp4', 'hero-loop.mp4'); loop.play().catch(() => {}); }
    const th = $('#theater'), v = $('video', th);
    btn.addEventListener('click', () => { if (!v.src) { v.src = src; const tr = document.createElement('track'); tr.kind = 'captions'; tr.srclang = 'en'; tr.label = 'English'; tr.src = src.replace('.mp4', '.vtt'); tr.default = false; v.appendChild(tr); v.poster = src.replace('.mp4', '-poster.webp'); } openModal(th); v.play().catch(() => {}); });
    th.addEventListener('modal:close', () => v.pause());
  });

  // ---------- cursor spotlight + magnetic ----------
  safe('spot', () => {
    if (!fine) return;
    document.addEventListener('pointermove', e => { const el = e.target.closest?.('.spot'); if (!el) return; const r = el.getBoundingClientRect(); el.style.setProperty('--mx', e.clientX - r.left + 'px'); el.style.setProperty('--my', e.clientY - r.top + 'px'); }, { passive: true });
    if (RM) return;
    $$('.magnetic').forEach(b => { b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .18}px,${(e.clientY - r.top - r.height / 2) * .28}px)`; }); b.addEventListener('pointerleave', () => b.style.transform = ''); });
  });

  // ---------- parallax ----------
  safe('parallax', () => {
    if (RM || !G || !ST) return;
    $$('[data-parallax]').forEach(el => G.to(el, { yPercent: (+el.dataset.parallax) * 100, ease: 'none', scrollTrigger: { trigger: el.closest('section') || el, start: 'top bottom', end: 'bottom top', scrub: true } }));
  });

  // ---------- numbers ----------
  safe('count', () => {
    const els = $$('[data-count]');
    const run = (el) => {
      const to = +el.dataset.count, dec = +el.dataset.dec || 0, pre = el.dataset.prefix || '', unit = el.querySelector('.u')?.outerHTML || '';
      const fmt = v => pre + (dec ? v.toFixed(dec) : Math.round(v).toLocaleString());
      if (RM) return; const t0 = performance.now(), dur = 1600;
      const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 4); el.innerHTML = fmt(to * e) + unit; if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    };
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } }), { threshold: .6 });
    els.forEach(el => io.observe(el));
  });
  $$('.flip').forEach(f => { const t = () => f.classList.toggle('on'); f.addEventListener('click', t); f.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); t(); } }); });

  // ---------- modals ----------
  let lastFocus = null;
  function openModal(m) { lastFocus = document.activeElement; m.classList.add('open'); document.documentElement.style.overflow = 'hidden'; lenis && lenis.stop(); setTimeout(() => (m.querySelector('input,[data-close].x,.x,button') || m).focus(), 50); }
  function closeModal(m) { m.classList.remove('open'); document.documentElement.style.overflow = ''; lenis && lenis.start(); m.dispatchEvent(new Event('modal:close')); lastFocus && lastFocus.focus(); }
  $$('.modal').forEach(m => { $$('[data-close]', m).forEach(c => c.addEventListener('click', () => closeModal(m))); m.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(m); if (e.key === 'Tab') { const f = $$('a,button,input,video,[tabindex="0"]', m).filter(x => x.offsetParent); if (!f.length) return; const a = f[0], b = f.at(-1); if (e.shiftKey && document.activeElement === a) { e.preventDefault(); b.focus(); } else if (!e.shiftKey && document.activeElement === b) { e.preventDefault(); a.focus(); } } }); });

  // lightbox + rail
  safe('rail', () => {
    const lb = $('#lightbox');
    $$('[data-lightbox]').forEach(b => b.addEventListener('click', () => { $('img', lb).src = b.dataset.lightbox; $('img', lb).alt = b.dataset.cap; $('p', lb).textContent = b.dataset.cap; openModal(lb); }));
    const t = $('[data-rail-toggle]'), r = $('#rail');
    t?.addEventListener('click', () => { const p = r.classList.toggle('paused'); t.setAttribute('aria-pressed', p); t.lastChild.textContent = p ? 'Play photos' : 'Pause photos'; });
  });

  // ---------- wins ----------
  safe('wins', () => {
    const track = $('#wins-track'), pin = $('.wins-pin'), cm = $('#case-modal');
    const open = (card) => { $('[data-slot]', cm).innerHTML = ''; $('[data-slot]', cm).appendChild($('template.case', card).content.cloneNode(true)); openModal(cm); };
    $$('.win', track).forEach(c => { c.addEventListener('click', () => open(c)); c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(c); } }); });
    const canPin = false; // tabbed pages: native horizontal scroll with arrows
    if (canPin) {
      pin.classList.add('pinned');
      const dist = () => Math.max(0, track.scrollWidth - innerWidth + 40);
      const tw = G.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: pin, start: 'center center', end: () => '+=' + dist(), pin: true, scrub: .6, invalidateOnRefresh: true, anticipatePin: 1 } });
      $$('[data-wins]').forEach(b => b.addEventListener('click', () => { const s = tw.scrollTrigger; const step = (s.end - s.start) / (C_W() - 1 || 1); const y = Math.min(s.end, Math.max(s.start, scrollY + step * +b.dataset.wins)); lenis ? lenis.scrollTo(y) : scrollTo({ top: y, behavior: 'smooth' }); }));
      const C_W = () => $$('.win', track).length;
    } else {
      $$('[data-wins]').forEach(b => b.addEventListener('click', () => track.scrollBy({ left: +b.dataset.wins * (track.querySelector('.win').offsetWidth + 22), behavior: RM ? 'auto' : 'smooth' })));
    }
  });

  // ---------- method ----------
  safe('method', () => {
    const fill = $('.steps .fill'), num = $('[data-method-num]');
    if (G && ST && !RM) G.fromTo(fill, { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.steps', start: 'top 70%', end: 'bottom 60%', scrub: true } });
    else fill && (fill.style.transform = 'scaleY(1)');
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && num) num.textContent = '0' + e.target.dataset.step; }), { rootMargin: '-45% 0px -50% 0px' });
    $$('.step').forEach(s => io.observe(s));
  });

  // ---------- timeline drag ----------
  safe('timeline', () => {
    const t = $('#tl-track'); if (!t) return; let down = false, sx = 0, sl = 0, moved = false;
    t.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = t.scrollLeft; t.classList.add('drag'); });
    addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) moved = true; t.scrollLeft = sl - dx; });
    addEventListener('pointerup', () => { down = false; t.classList.remove('drag'); });
    t.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
    $$('[data-tl]').forEach(b => b.addEventListener('click', () => t.scrollBy({ left: +b.dataset.tl * 616, behavior: RM ? 'auto' : 'smooth' })));
    t.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) || e.shiftKey) return; }, { passive: true });
  });

  // ---------- hover clips ----------
  safe('clips', () => {
    if (RM) return;
    const host = (v) => v.closest('.card,.tl-item');
    $$('video[data-hover-clip]').forEach(v => { const h = host(v); if (!h) return;
      const play = () => { h.classList.add('playing'); v.style.opacity = 1; v.play().catch(() => {}); };
      const stop = () => { h.classList.remove('playing'); v.style.opacity = 0; v.pause(); };
      if (fine) { h.addEventListener('pointerenter', play); h.addEventListener('pointerleave', stop); h.addEventListener('focus', play); h.addEventListener('blur', stop); }
      else new IntersectionObserver(([e]) => e.intersectionRatio > .8 ? play() : stop(), { threshold: [0, .8] }).observe(h);
    });
  });

  // ---------- builds ----------
  safe('builds', () => {
    const grid = $('#build-grid'); if (!grid) return; const cards = $$('.card', grid), bm = $('#build-modal');
    let cat = 'all', tags = new Set(), q = '', expanded = false; const LIMIT = 12;
    const more = $('[data-more]'), cnt = $('[data-count-n]'), empty = $('[data-empty]');
    const apply = () => {
      let shown = 0, matches = 0;
      cards.forEach(c => {
        const okC = cat === 'all' || c.dataset.cats.split(' ').includes(cat);
        const ct = c.dataset.tags.split('|'); const okT = !tags.size || [...tags].every(t => ct.includes(t) || (t === 'Data Cloud' && ct.includes('Data 360')));
        const okQ = !q || c.dataset.text.includes(q);
        const ok = okC && okT && okQ; if (ok) matches++;
        const vis = ok && (expanded || cat !== 'all' || q || tags.size || matches <= LIMIT);
        c.classList.toggle('hide', !vis); if (vis) shown++;
      });
      cnt.textContent = matches; empty.style.display = matches ? 'none' : 'block';
      more.hidden = !(cat === 'all' && !q && !tags.size && !expanded && matches > LIMIT);
      if (more && !more.hidden) more.firstChild.textContent = `Show all ${matches} projects `;
      if (G && !RM) G.fromTo(cards.filter(c => !c.classList.contains('hide')).slice(0, 18), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .5, stagger: .025, ease: 'power3.out', overwrite: true });
      ST && ST.refresh();
    };
    $$('[data-cat]').forEach(b => b.addEventListener('click', () => { cat = b.dataset.cat; $$('[data-cat]').forEach(x => x.setAttribute('aria-pressed', x === b)); apply(); }));
    $$('[data-tag]').forEach(b => b.addEventListener('click', () => { const t = b.dataset.tag; tags.has(t) ? tags.delete(t) : tags.add(t); b.setAttribute('aria-pressed', tags.has(t)); apply(); }));
    let tm; $('[data-build-search]').addEventListener('input', e => { clearTimeout(tm); tm = setTimeout(() => { q = e.target.value.trim().toLowerCase(); apply(); }, 120); });
    more.addEventListener('click', () => { expanded = true; apply(); });
    const open = (c) => {
      const slot = $('[data-slot]', bm); slot.innerHTML = '';
      const fr = $('.frame', c).cloneNode(true); fr.className = 'cs-hero'; $$('.bar,.play', fr).forEach(x => x.remove()); const vid = $('video', fr); if (vid) { vid.style.opacity = 1; vid.removeAttribute('data-hover-clip'); vid.autoplay = true; vid.controls = false; }
      const img = $('img', fr); if (img && img.src.includes('-sm.webp')) img.src = img.src.replace('-sm.webp', '.webp');
      const body = document.createElement('div'); body.className = 'cs-body';
      body.innerHTML = `<div class="badges" style="display:flex;gap:6px">${$('.badges', c).innerHTML}</div><h3>${$('h3', c).innerHTML}</h3><p class="lede" style="color:var(--text)">${$('.sum', c).innerHTML}</p><div class="detail" style="display:block;color:var(--muted);margin-top:14px">${$('.detail', c).innerHTML}</div><div class="meta" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:16px">${$('.meta', c).innerHTML}</div>`;
      slot.append(fr, body); openModal(bm); if (vid) vid.play().catch(() => {});
    };
    bm.addEventListener('modal:close', () => $$('video', bm).forEach(v => v.pause()));
    cards.forEach(c => { c.addEventListener('click', e => { if (e.target.closest('a')) return; open(c); }); c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(c); } }); });
    window.__openBuild = open;
    apply();
  });

  // ---------- revenue chart ----------
  safe('chart', () => {
    const host = $('#chart'); if (!host) return; const data = JSON.parse($('#rev-data').textContent); const drill = $('#drill');
    let metric = 'avg', sel = data.length - 1;
    const fmt = { acv: v => '$' + (v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : Math.round(v / 1e3) + 'K'), cum: v => '$' + (v / 1e6).toFixed(2) + 'M', deals: v => String(v), avg: v => '$' + Math.round(v).toLocaleString() };
    const money = v => '$' + Math.round(v).toLocaleString();
    const draw = (animate) => {
      const W = 1000, Hh = 380, pl = 10, pb = 40, pt = 30, n = data.length, bw = (W - pl * 2) / n;
      const max = Math.max(...data.map(d => d[metric])) * 1.12;
      let s = `<svg viewBox="0 0 ${W} ${Hh}" preserveAspectRatio="none" role="img" aria-label="${metric} by fiscal year">`;
      s += `<defs><linearGradient id="bg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7FD3FF"/><stop offset="1" stop-color="#0B4A8C"/></linearGradient><linearGradient id="bg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE3A1"/><stop offset="1" stop-color="#C8900A"/></linearGradient></defs>`;
      for (let g = 1; g <= 4; g++) { const y = pt + (Hh - pb - pt) * (1 - g / 4); s += `<line class="grid-l" x1="0" x2="${W}" y1="${y}" y2="${y}"/>`; }
      data.forEach((d, i) => {
        const h = (Hh - pb - pt) * (d[metric] / max), x = pl + i * bw + bw * .2, w = bw * .6, y = Hh - pb - h;
        s += `<g class="bar ${i === sel ? 'sel' : ''}" data-i="${i}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="url(#${i === sel ? 'bg2' : 'bg1'})" ${d.partial ? 'opacity=".85" stroke="#F4B942" stroke-dasharray="6 5" stroke-width="2"' : ''} style="transform-origin:${x + w / 2}px ${Hh - pb}px"/><text class="val" x="${x + w / 2}" y="${y - 10}" text-anchor="middle">${fmt[metric](d[metric])}</text><text x="${x + w / 2}" y="${Hh - 14}" text-anchor="middle">${d.fy}</text></g>`;
      });
      host.innerHTML = s + '</svg>';
      $$('.bar', host).forEach(b => b.addEventListener('click', () => { sel = +b.dataset.i; draw(false); }));
      if (animate && G && !RM) G.from($$('.bar rect', host), { scaleY: 0, duration: .9, ease: 'expo.out', stagger: .07 });
      const d = data[sel];
      drill.innerHTML = `<span class="eyebrow">${d.partial ? 'Partial year' : 'Fiscal year'}</span><div class="fy">${d.fy}</div><small style="color:var(--muted)">${d.period}</small><div class="kv"><div><small>Closed ACV</small><b>${money(d.acv)}</b></div><div><small>Deals</small><b>${d.deals}</b></div><div><small>Avg deal</small><b>${money(d.avg)}</b></div><div><small>Cumulative</small><b>${fmt.cum(d.cum)}</b></div></div><p style="margin:0;color:var(--muted);font-size:14px"><b style="color:var(--text)">${d.role}</b></p><p style="margin:0;font-size:15px">${d.head}</p>`;
    };
    $$('[data-metric]').forEach(b => b.addEventListener('click', () => { metric = b.dataset.metric; $$('[data-metric]').forEach(x => x.setAttribute('aria-selected', x === b)); draw(true); }));
    host.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { sel = Math.min(data.length - 1, sel + 1); draw(false); e.preventDefault(); } if (e.key === 'ArrowLeft') { sel = Math.max(0, sel - 1); draw(false); e.preventDefault(); } });
    let drawn = false; new IntersectionObserver(([e]) => { if (e.isIntersecting && !drawn) { drawn = true; draw(true); } }, { threshold: .3 }).observe(host); draw(false);
    const tt = $('[data-table-toggle]'), tw = $('.rev-table-wrap'); tt.addEventListener('click', () => { const s = tw.classList.toggle('show'); tt.setAttribute('aria-expanded', s); tt.lastChild.textContent = s ? 'Hide table' : 'View as table'; ST && ST.refresh(); });
  });

  // ---------- career ----------
  safe('career', () => {
    const p = $('[data-draw]'); if (p) { p.style.strokeDasharray = '1'; p.style.strokeDashoffset = RM ? '0' : '1';
      if (G && ST && !RM) G.to(p, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '.climb', start: 'top 80%', end: 'bottom 45%', scrub: true } }); }
    if (G && !RM) { $$('.node').forEach((n, i) => G.from(n, { opacity: 0, y: 20, duration: .6, scrollTrigger: { trigger: '.climb', start: `top ${78 - i * 5}%` } }));
      G.from('.vrow .vb i', { scaleX: 0, duration: 1.2, ease: 'expo.out', stagger: .08, scrollTrigger: { trigger: '.velo', start: 'top 80%' } }); }
  });

  // ---------- feed ----------
  safe('feed', () => {
    const feed = $('#feed'); if (!feed) return; const msgs = $$('.msg', feed);
    const spAv = $('[data-sp-av]'), spN = $('[data-sp-name]'), spT = $('[data-sp-title]'), spQ = $('[data-sp-q]');
    const order = { lead: (a, b) => b.dataset.tier - a.dataset.tier || a.dataset.o - b.dataset.o, tech: (a, b) => b.dataset.tech - a.dataset.tech || b.dataset.tier - a.dataset.tier || a.dataset.o - b.dataset.o, recent: (a, b) => (b.dataset.latest || '').localeCompare(a.dataset.latest || '') || a.dataset.o - b.dataset.o };
    let all = false, q = ''; const allBtn = $('[data-feed-all]'); const LIM = 20;
    const limit = () => { const vis = $$('.msg', feed).filter(m => !m.classList.contains('hide')); vis.forEach((m, i) => m.classList.toggle('cut', !all && !q && i >= LIM)); allBtn.hidden = all || !!q || vis.length <= LIM; ST && ST.refresh(); };
    allBtn.addEventListener('click', () => { all = true; limit(); });
    const sort = (k) => { const arr = msgs.slice(); if (k === 'shuffle') { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } } else arr.sort(order[k]); arr.forEach(m => feed.appendChild(m)); limit(); };
    $$('[data-sort]').forEach(b => b.addEventListener('click', () => { $$('[data-sort]').forEach(x => x.setAttribute('aria-pressed', x === b)); sort(b.dataset.sort); }));
    sort('lead');
    let tm; $('[data-feed-search]').addEventListener('input', e => { clearTimeout(tm); tm = setTimeout(() => { q = e.target.value.trim().toLowerCase(); msgs.forEach(m => m.classList.toggle('hide', !!q && !m.dataset.text.includes(q))); limit(); }, 120); });
    $$('[data-more-q]').forEach(b => { b.dataset.lbl = b.textContent; b.addEventListener('click', () => { const x = b.previousElementSibling; const s = x.classList.toggle('show'); b.setAttribute('aria-expanded', s); b.textContent = s ? 'Show less' : b.dataset.lbl; ST && ST.refresh(); }); });
    // typing reveal
    const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const m = e.target; io.unobserve(m); setTimeout(() => { m.classList.remove('pre'); if (G && !RM) G.from($('.bubs', m), { opacity: 0, y: 8, duration: .45, ease: 'power2.out' }); }, RM ? 0 : 420 + Math.random() * 380); }), { rootMargin: '0px 0px -10% 0px' });
    msgs.forEach(m => RM ? m.classList.remove('pre') : io.observe(m));
    // spotlight
    const setSp = (m) => { spAv.style.setProperty('--h', m.dataset.h); spAv.textContent = $('.av', m).textContent; spN.textContent = m.dataset.name; spT.textContent = m.dataset.title; const b = $('.bub', m); spQ.innerHTML = b ? b.innerHTML.replace(/<span class="src">.*?<\/span>/, '').replace(/<div class="reacts">[\s\S]*<\/div>/, '') : ''; };
    const io2 = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && setSp(e.target)), { rootMargin: '-40% 0px -55% 0px' });
    msgs.forEach(m => io2.observe(m)); setSp(msgs[0]);
    // confetti once
    let done = false; new IntersectionObserver(([e]) => { if (e.isIntersecting && !done && !RM) { done = true; confetti(); } }, { threshold: .15 }).observe(feed);
  });
  function confetti() {
    const c = document.createElement('canvas'); c.className = 'confetti'; document.body.appendChild(c); const x = c.getContext('2d'); const W = c.width = innerWidth, H = c.height = innerHeight;
    const cols = ['#F4B942', '#1B96FF', '#7FD3FF', '#FFFFFF', '#FFE3A1']; const P = Array.from({ length: 140 }, () => ({ x: W / 2 + (Math.random() - .5) * 200, y: H * .35, vx: (Math.random() - .5) * 14, vy: -Math.random() * 12 - 4, r: Math.random() * 6 + 3, a: Math.random() * 6, va: (Math.random() - .5) * .3, c: cols[Math.random() * cols.length | 0] }));
    let t = 0; const tick = () => { x.clearRect(0, 0, W, H); P.forEach(p => { p.vy += .32; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore(); }); if (++t < 160) requestAnimationFrame(tick); else c.remove(); }; tick();
  }

  // ---------- live dates ----------
  safe('dates', () => {
    const now = new Date();
    $$('[data-months]').forEach(el => { const s = new Date(el.dataset.months + 'T12:00:00'); const m = (now.getFullYear() - s.getFullYear()) * 12 + now.getMonth() - s.getMonth(); if (m > 0) el.textContent = m + ' mo'; });
    $$('[data-countdown]').forEach(el => { const d = Math.ceil((new Date(el.dataset.countdown + 'T23:59:59') - now) / 864e5); el.textContent = d > 0 ? `${d} days to target (${el.textContent.replace('Target ', '')})` : el.textContent; });
  });
  $('[data-print]')?.addEventListener('click', e => { e.preventDefault(); print(); });

  // ---------- command palette ----------
  safe('cmdk', () => {
    const m = $('#cmdk'), inp = $('input', m), ul = $('ul', m); let items = [], sel = 0, res = [];
    const build = () => {
      items = [];
      $$('.nav-links a').forEach(a => items.push({ t: a.dataset.label, k: 'Section', go: () => route(a.getAttribute('href'), true) }));
      $$('article.win').forEach(w => items.push({ t: $('h3', w).textContent, k: 'Win', go: () => { goTo($('#wins')); setTimeout(() => w.click(), 500); } }));
      $$('.card').forEach(c => items.push({ t: $('h3', c).textContent, k: 'Build', s: c.dataset.text, go: () => { route('#builds', true); setTimeout(() => window.__openBuild(c), 150); } }));
      $$('.msg').forEach(v => items.push({ t: v.dataset.name + ' — ' + v.dataset.title, k: 'Voice', s: v.dataset.text, go: () => { goTo(v); v.animate?.([{ background: 'rgba(244,185,66,.15)' }, { background: 'transparent' }], { duration: 1800 }); } }));
      $$('.role').forEach(r => items.push({ t: $('h3', r).textContent.replace(/(Current|Next)$/, '').trim(), k: 'Role', go: () => { r.open = true; goTo(r); } }));
      $$('.badge').forEach(b => items.push({ t: $('b', b).textContent, k: 'Credential', go: () => goTo(b) }));
      const seen = new Set(); items = items.filter(i => { const k = i.k + i.t; if (seen.has(k)) return false; seen.add(k); return true; });
    };
    const render = () => {
      const q = inp.value.trim().toLowerCase();
      res = (q ? items.map(i => { const t = i.t.toLowerCase(); const sc = t.startsWith(q) ? 3 : t.includes(q) ? 2 : (i.s || '').includes(q) ? 1 : 0; return [sc, i]; }).filter(x => x[0]).sort((a, b) => b[0] - a[0]).map(x => x[1]) : items.filter(i => i.k === 'Section')).slice(0, 40);
      sel = Math.min(sel, Math.max(0, res.length - 1));
      ul.innerHTML = res.map((r, i) => `<li class="${i === sel ? 'sel' : ''}" role="option" aria-selected="${i === sel}"><a href="#" data-i="${i}"><span>${r.t.replace(/</g, '&lt;')}</span><small>${r.k}</small></a></li>`).join('') || '<li style="padding:16px;color:var(--muted)">No matches</li>';
      $$('a', ul).forEach(a => a.addEventListener('click', e => { e.preventDefault(); choose(+a.dataset.i); }));
      ul.querySelector('.sel')?.scrollIntoView({ block: 'nearest' });
    };
    const choose = (i) => { const r = res[i]; if (!r) return; closeModal(m); setTimeout(r.go, 60); };
    const open = () => { if (!items.length) build(); inp.value = ''; sel = 0; render(); openModal(m); };
    $$('[data-cmdk]').forEach(b => b.addEventListener('click', open));
    addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); m.classList.contains('open') ? closeModal(m) : open(); } else if (e.key === '/' && !/input|textarea/i.test(document.activeElement.tagName) && !document.querySelector('.modal.open')) { e.preventDefault(); open(); } });
    inp.addEventListener('input', () => { sel = 0; render(); });
    inp.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { sel = Math.min(res.length - 1, sel + 1); render(); e.preventDefault(); } if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); render(); e.preventDefault(); } if (e.key === 'Enter') { choose(sel); e.preventDefault(); } });
  });

  addEventListener('load', () => ST && ST.refresh());
})();
