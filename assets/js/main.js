/* Odd Thinkers: motion, page transitions and viewer. Needs gsap, ScrollTrigger and lenis. */
{
  gsap.registerPlugin(ScrollTrigger);
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const small = () => innerWidth <= 800;
  const clamp = gsap.utils.clamp(0, 1), mix = gsap.utils.interpolate;
  const top = $('.top'), menu = $('#menu'), burger = $('.burger');
  const mouse = { x: innerWidth * .7, y: innerHeight * .3 };

  /* smooth scroll */
  const lenis = calm ? null : new Lenis({ lerp: .11, anchors: true });
  if (lenis) {
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const jump = y => lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y);

  /* the keyhole: one shape opens and closes every page */
  const lock = $('.lock'), hole = $('.lock path'), lockHead = $('.lock-head');
  const key = s => {
    const p = (x, y) => `${(x * s).toFixed(2)} ${(y * s).toFixed(2)}`, r = (10 * s).toFixed(2);
    hole.setAttribute('d', `M-400-400H400V400H-400Z` + (s > .002 ? `M${p(-4.6, 8.4)}L${p(-10, 28)}L${p(10, 28)}L${p(4.6, 8.4)}A${r} ${r} 0 1 0 ${p(-4.6, 8.4)}Z` : ''));
  };
  const state = { s: 0 };
  const closeKey = colour => {
    lock.style.setProperty('--k', colour); lockHead.style.setProperty('--cream', '#ffe9cf');
    gsap.set([lock, lockHead], { visibility: 'visible' }); state.s = 9;
    return gsap.timeline()
      .set(lockHead, { scale: 0, rotate: -50 })
      .to(state, { s: 1.15, duration: .55, ease: 'power3.inOut', onUpdate: () => key(state.s) })
      .to(state, { s: 0, duration: .3, ease: 'power2.in', onUpdate: () => key(state.s) })
      .to(lockHead, { scale: 1, rotate: 0, duration: .55, ease: 'back.out(1.8)' }, '-=.1');
  };
  const openKey = () => gsap.timeline({ onComplete: () => gsap.set([lock, lockHead], { visibility: 'hidden' }) })
    .to(lockHead, { scale: 0, rotate: 30, duration: .3, ease: 'back.in(1.6)' })
    .to(state, { s: 1.15, duration: .45, ease: 'back.out(1.5)', onUpdate: () => key(state.s) }, '-=.08')
    .to(state, { s: 9.5, duration: .75, ease: 'power3.inOut', onUpdate: () => key(state.s) }, '-=.05');

  /* text splitting, kept readable for screen readers */
  const split = el => {
    if (el.dataset.done) return $$('.ch', el);
    const words = el.textContent.trim().split(/\s+/);
    el.dataset.done = 1;
    const sr = document.createElement('span'); sr.className = 'vh'; sr.textContent = words.join(' ');
    const vis = document.createElement('span'); vis.setAttribute('aria-hidden', 'true');
    words.forEach((w, i) => {
      const b = document.createElement('span'); b.className = 'wd'; b.style.display = 'inline-block'; b.style.whiteSpace = 'nowrap';
      [...w].forEach(c => { const s = document.createElement('span'); s.className = 'ch'; s.style.display = 'inline-block'; s.textContent = c; b.append(s); });
      vis.append(b, i < words.length - 1 ? ' ' : '');
    });
    el.replaceChildren(sr, vis);
    return $$('.ch', el);
  };

  /* viewer */
  const box = $('.box'), boxIn = $('.box-in'), boxT = $('.box-t');
  let set = [], at = 0;
  const fill = el => {
    boxIn.replaceChildren();
    if (el.dataset.film) {
      const v = document.createElement('video');
      Object.assign(v, { src: el.dataset.film, poster: el.dataset.poster, controls: true, playsInline: true });
      if ('wide' in el.dataset) v.className = 'wide';
      boxIn.append(v); v.play().catch(() => {});
    } else { const i = new Image(); i.src = el.dataset.full; i.alt = el.dataset.title; boxIn.append(i); }
    boxT.textContent = el.dataset.title;
    if (!calm) gsap.fromTo(boxIn, { scale: .86, rotate: -3, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: .6, ease: 'expo.out' });
  };
  const openBox = el => {
    set = el.dataset.film ? [el] : $$('#page [data-full]').sort((a, b) => (a.dataset.o ?? 0) - (b.dataset.o ?? 0)); at = set.indexOf(el);
    box.classList.toggle('solo', set.length < 2); box.showModal(); lenis?.stop(); label(); fill(el);
    if (!calm) gsap.fromTo(box, { clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)', duration: .7, ease: 'power3.inOut', clearProps: 'clipPath' });
  };
  const step = d => { at = (at + d + set.length) % set.length; fill(set[at]); };
  box.addEventListener('close', () => { boxIn.replaceChildren(); lenis?.start(); });
  box.addEventListener('click', e => { if (e.target === box || e.target === boxIn) box.close(); });
  $('.box-x').onclick = () => box.close(); $('.box-p').onclick = () => step(-1); $('.box-n').onclick = () => step(1);
  box.addEventListener('keydown', e => { if (set.length > 1 && e.key === 'ArrowRight') step(1); if (set.length > 1 && e.key === 'ArrowLeft') step(-1); });

  /* cursor label and the watching eye */
  const cur = $('.cursor'), curT = $('.cursor span');
  const cx = gsap.quickTo(cur, 'x', { duration: .35, ease: 'power3' }), cy = gsap.quickTo(cur, 'y', { duration: .35, ease: 'power3' });
  const label = t => { cur.classList.toggle('on', !!t); if (t) curT.textContent = t; };
  addEventListener('pointermove', e => {
    mouse.x = e.clientX; mouse.y = e.clientY; cx(e.clientX); cy(e.clientY);
    if (fine) label(box.open ? '' : e.target.closest?.('[data-cursor]')?.dataset.cursor);
  }, { passive: true });
  const eyes = () => $$('.logo').map(l => ({ l, p: $('.pupil', l), x: 0, y: 0 }));
  let eye = eyes();
  let tick = 0;
  gsap.ticker.add(time => {
    if (++tick % 2) return;
    if (!fine) { mouse.x = innerWidth * (.5 + Math.cos(time * .7) * .5); mouse.y = innerHeight * (.5 + Math.sin(time * 1.1) * .5); }
    for (const e of eye) {
      const r = e.l.getBoundingClientRect();
      if (!r.width || r.bottom < 0 || r.top > innerHeight) continue;
      const dx = mouse.x - (r.left + r.width * .716), dy = mouse.y - (r.top + r.height * .5), d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / (r.width * .6)) * 31;
      e.x += (dx / d * k - e.x) * .22; e.y += (dy / d * k - e.y) * .22;
      e.p.setAttribute('transform', `translate(${e.x.toFixed(1)} ${e.y.toFixed(1)})`);
    }
  });

  /* one page's worth of motion; returns a clean-up */
  function start(first) {
    const off = [], page = $('#page'), on = (el, t, f, o) => { el.addEventListener(t, f, o); off.push(() => el.removeEventListener(t, f, o)); };
    eye = eyes();

    const here = (page.dataset.file || location.pathname.split('/').pop() || 'index.html');
    $$('.top nav a').forEach(a => a.getAttribute('href') === here ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));

    /* loops load and play only when near the screen */
    const vids = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting }) => {
      if (!isIntersecting) return v.pause();
      if (calm) return;
      if (!v.src) { v.src = v.dataset.src; v.addEventListener('playing', () => v.classList.add('ready'), { once: true }); }
      v.play().catch(() => {});
    }), { rootMargin: '10% 0px' });
    $$('video.loop', page).forEach(v => vids.observe(v)); off.push(() => vids.disconnect());

    $$('[data-film],[data-full]', page).forEach(b => on(b, 'click', () => openBox(b)));
    $$('[data-rail]', page).forEach(b => on(b, 'click', () => {
      const rail = $('.rail', page), w = rail.firstElementChild.offsetWidth + 18; rail.scrollBy({ left: w * b.dataset.rail, behavior: calm ? 'auto' : 'smooth' });
    }));
    $$('.ab-head,.end-head,.ct-head,.me-head', page).forEach(h => on(h, 'click', () => calm || gsap.fromTo(h, { rotate: 0, scale: 1 }, { keyframes: { rotate: [0, -16, 12, -6, 0], scale: [1, .88, 1.08, .98, 1] }, duration: .9, ease: 'power2.out' })));

    /* services */
    const svc = $('.svc', page);
    if (svc) {
      const li = $$('.svc-l li', svc), sv = $$('.sv', svc); let now = 0;
      const pick = i => { if (i === now) return; sv.forEach((s, k) => { s.classList.toggle('was', k === now); s.classList.toggle('on', k === i); }); li.forEach((l, k) => l.classList.toggle('on', k === i)); now = i; };
      const seen = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && pick(+e.target.dataset.i)), { rootMargin: small() ? '-55% 0px -40%' : '-48% 0px -50%' });
      li.forEach((l, i) => { seen.observe(l); on(l, 'pointerenter', () => fine && pick(i)); on(l, 'focus', () => pick(i)); });
      off.push(() => seen.disconnect());
    }

    /* dots card */
    const dg = $('.dotg', page);
    if (dg) {
      dg.innerHTML = [3, 4, 5, 6, 5, 6].map(n => '<i class="x"></i>'.repeat(0) + '<i></i>'.repeat(n) + (n < 6 ? '<b style="flex-basis:100%;height:0;margin-top:-6px"></b>' : '')).join('');
      const hit = e => { const d = document.elementFromPoint(e.clientX, e.clientY); if (d?.parentNode === dg && d.tagName === 'I') { d.classList.add('hit'); setTimeout(() => d.classList.remove('hit'), 90); } };
      on(dg, 'pointermove', hit); on(dg, 'pointerdown', hit);
    }

    /* work list: preview follows the pointer */
    const peek = $('.peek', page);
    if (peek && fine && !calm) {
      const px = gsap.quickTo(peek, 'x', { duration: .6, ease: 'power3' }), py = gsap.quickTo(peek, 'y', { duration: .6, ease: 'power3' }), pr = gsap.quickTo(peek, 'rotation', { duration: .8, ease: 'power3' });
      let lx = 0;
      on($('.list', page), 'pointermove', e => { px(e.clientX + 150); py(e.clientY); pr(gsap.utils.clamp(-16, 16, (e.clientX - lx) * 1.6)); lx = e.clientX; });
      on($('.list', page), 'pointerleave', () => gsap.to(peek, { opacity: 0, scale: .6, duration: .35 }));
      $$('.list a', page).forEach(a => on(a, 'pointerenter', e => {
        const r = a.getBoundingClientRect(); a.style.setProperty('--o', e.clientY < r.top + r.height / 2 ? '0%' : '100%');
        if (!+gsap.getProperty(peek, 'opacity')) { gsap.set(peek, { x: e.clientX + 150, y: e.clientY }); px(e.clientX + 150, e.clientX + 150); py(e.clientY, e.clientY); lx = e.clientX; }
        const i = new Image(); i.src = a.dataset.img; i.alt = ''; peek.append(i); if (peek.children.length > 3) peek.firstChild.remove();
        gsap.fromTo(i, { clipPath: 'inset(100% 0 0 0)', scale: 1.3 }, { clipPath: 'inset(0% 0 0 0)', scale: 1, duration: .6, ease: 'power3.out' });
        gsap.to(peek, { opacity: 1, scale: 1, duration: .35 });
      }));
    }

    /* contact */
    const form = $('#brief', page);
    if (form) {
      const note = $('#note', page), done = $('#done', page), mail = $('.ways a[href^=mailto]', page).textContent;
      const say = (t, bad) => { note.textContent = t; note.classList.toggle('bad', !!bad); };
      const mailto = d => `mailto:${mail}?subject=${encodeURIComponent('An odd brief' + (d.name ? ' from ' + d.name : ''))}&body=${encodeURIComponent(`What: ${d.what || 'Not sure yet'}\nFrom: ${d.name}\nEmail: ${d.email}\nPhone: ${d.phone}\n\n${d.msg}`)}`;
      on(form, 'submit', async e => {
        e.preventDefault();
        if (form.ariaBusy === 'true') return;
        const v = k => form.elements[k].value.trim();
        const d = { name: v('who'), email: v('email'), phone: v('phone'), msg: v('msg'), website: v('website'), what: $$('input:checked', form).map(i => i.value).join(', ') };
        const badMail = d.email && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(d.email), n = d.phone.replace(/\D/g, '').length, badPhone = d.phone && (n < 8 || n > 15), none = !d.email && !d.phone;
        form.elements.email.setAttribute('aria-invalid', !!(badMail || none)); form.elements.phone.setAttribute('aria-invalid', !!(badPhone || none));
        if (none || badMail || badPhone) { say(none ? 'Leave an email or a phone number so I can reply.' : badMail ? 'That email address looks incomplete.' : 'That phone number looks too short or too long.', true); form.elements[badPhone && !badMail ? 'phone' : 'email'].focus(); return; }
        if (!form.dataset.url) { location.href = mailto(d); say(`If your email app did not open, please write to ${mail}.`); return; }
        form.ariaBusy = 'true'; say('Sending…');
        try {
          // plain text keeps this a simple request, which Google scripts accept from other sites
          const r = await fetch(form.dataset.url, { method: 'POST', body: JSON.stringify(d), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: AbortSignal.timeout(25000) }).then(r => r.json());
          if (!r.ok) throw r;
          $('p', done).textContent = r.reply ? `Your idea is in my inbox, and a reply is on its way to ${d.email}. Check spam if it hides.` : d.phone ? 'Your idea is in my inbox. I’ll reach out on the number you left.' : 'Your idea is in my inbox. I’ll reply to you soon.';
          const chat = $('a', done); if (chat) chat.hidden = !d.phone;
          form.hidden = true; done.hidden = false; done.focus({ preventScroll: true });
          if (!calm) gsap.from(done.children, { y: 50, opacity: 0, duration: .9, ease: 'expo.out', stagger: .08 });
          ScrollTrigger.refresh();
        } catch {
          say('That did not go through. Your text is still here. ', true);
          const a = document.createElement('a'); a.href = mailto(d); a.textContent = 'Send it by email instead.'; note.append(a);
        }
        form.ariaBusy = 'false';
      });
    }

    /* scroll-driven motion */
    const ctx = gsap.context(() => {
      $$('[data-nav]', page).forEach(s => ScrollTrigger.create({ trigger: s, start: 'top 40px', end: 'bottom 40px', onToggle: t => t.isActive && top.classList.toggle('on-dark', s.dataset.nav === 'dark') }));
      if (calm) return;

      /* headings: letters climb in and stretch to full width */
      $$('.split', page).forEach(h => {
        const ch = split(h), hero = h.tagName === 'H1';
        gsap.from(ch, { yPercent: 120, rotate: () => gsap.utils.random(-28, 28), opacity: 0, duration: 1.1, ease: 'expo.out', stagger: { each: .022, from: 'random' }, delay: hero ? (first ? .25 : .5) : 0, ...(hero ? {} : { scrollTrigger: { trigger: h, start: 'top 86%' } }) });
      });

      /* hero */
      const hero = $('.hero', page);
      if (hero) {
        const L = $$('.title i', hero), veil = $('.veil', hero), d = first ? .5 : .55;
        gsap.from(L, { yPercent: 130, '--w': 62, '--g': 200, duration: 1.5, ease: 'expo.out', stagger: .045, delay: d, onComplete: () => { live = true; } });
        const hc = $$('.hc', hero), him = hc.map(c => $('img', c));
        gsap.from(him, { scale: 0, rotate: () => gsap.utils.random(-60, 60), duration: 1.2, ease: 'back.out(1.5)', stagger: .07, delay: d + .25 });
        if (fine) on(hero, 'pointermove', e => hc.forEach((c, i) => gsap.to(him[i], { x: (e.clientX / innerWidth - .5) * [-34, 26, -50, 30, -42, 56][i], y: (e.clientY / innerHeight - .5) * [30, -24, 40, -28, 36, -44][i], duration: 1.1, ease: 'power3.out', overwrite: 'auto' })));
        gsap.from($$('.n,.scr,.reel', hero), { opacity: 0, duration: 1, delay: d + .7, stagger: .12 });
        let live = false;
        const w = L.map(() => 112);
        const follow = () => {
          if (!live || scrollY > innerHeight) return;
          L.forEach((l, i) => {
            const r = l.getBoundingClientRect(), dist = Math.hypot(mouse.x - r.left - r.width / 2, (mouse.y - r.top - r.height / 2) * .7), n = Math.max(0, 1 - dist / (innerWidth * .2));
            const to = fine ? 112 - n * 48 : 112; if (Math.abs(to - w[i]) < .3) return;
            w[i] += (to - w[i]) * .12; l.style.setProperty('--w', w[i].toFixed(1)); l.style.setProperty('--g', (800 - (112 - w[i]) * 9).toFixed(0));
          });
        };
        gsap.ticker.add(follow); off.push(() => gsap.ticker.remove(follow));
        gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom bottom', scrub: true } })
          .to(veil, { scale: 11, ease: 'power2.in', duration: .62 }, 0)
          .to(veil, { opacity: 0, duration: .12 }, .5)
          .to(hc, { x: i => (i < 3 ? -1 : 1) * innerWidth * .6, y: i => [-.3, .05, .5, -.1, -.4, .45][i] * innerHeight, rotate: i => (i < 3 ? -50 : 50), scale: 1.5, duration: .5, stagger: .02, ease: 'power2.in' }, 0)
          .to($$('.n,.scr', hero), { opacity: 0, y: -60, duration: .15, stagger: .02 }, 0)
          .to($('.w1', hero), { xPercent: small() ? 0 : -8, yPercent: -20, duration: .6, ease: 'none' }, 0)
          .to(L, { y: i => -innerHeight * gsap.utils.random(.5, 1.1), rotate: () => gsap.utils.random(-70, 70), opacity: 0, duration: .34, stagger: { each: .016, from: 'random' }, ease: 'power2.in' }, .46);
      }

      /* scattered statement */
      $$('.scatter', page).forEach(p => {
        const ch = split(p);
        gsap.from(ch, { x: () => gsap.utils.random(-innerWidth * .36, innerWidth * .36), y: () => gsap.utils.random(-260, 420), rotate: () => gsap.utils.random(-160, 160), scale: () => gsap.utils.random(.3, 2), opacity: 0, ease: 'power3.out', stagger: { each: .008, from: 'random' }, scrollTrigger: { trigger: p, start: 'top 98%', end: 'center 46%', scrub: .6 } });
      });

      /* card cluster swings in edge-on, then flies past you */
      const spin = $('.spin', page);
      if (spin) {
        const cl = $('.cluster', spin), cards = $$('.c', cl), tilt = { x: 0, y: 0 }, base = { r: -88 };
        const put = () => gsap.set(cl, { rotateY: base.r + tilt.x, rotateX: tilt.y });
        gsap.set($('.spin-h', spin), { scale: .6, opacity: 0 });
        gsap.timeline({ scrollTrigger: { trigger: spin, start: 'top 60%', end: 'bottom bottom', scrub: true } })
          .to(base, { r: 0, duration: .46, ease: 'power2.out', onUpdate: put }, 0)
          .to(base, { r: 14, duration: .2, ease: 'none', onUpdate: put }, .46)
          .to(cards, { z: 1500, opacity: 0, duration: .34, ease: 'power2.in', stagger: { each: .025, from: 'random' } }, .56)
          .to($('.spin-h', spin), { scale: 1, opacity: 1, duration: .3, ease: 'power2.out' }, .62);
        put();
        if (fine) on(spin, 'pointermove', e => gsap.to(tilt, { x: (e.clientX / innerWidth - .5) * 24, y: -(e.clientY / innerHeight - .5) * 14, duration: .9, overwrite: true, onUpdate: put }));
      }

      /* stacked campaigns */
      $$('.panel', page).forEach((p, i, all) => {
        const f = $$('.f', p);
        gsap.from(f, { x: 0, xPercent: 0, rotate: 0, yPercent: 70, ease: 'power2.out', scrollTrigger: { trigger: p, start: 'top 75%', end: 'top 4%', scrub: true } });
        if (all[i + 1]) gsap.fromTo($('.panel-in', p), { filter: 'brightness(1)' }, { scale: .9, yPercent: -3, filter: 'brightness(.5)', ease: 'none', scrollTrigger: { trigger: all[i + 1], start: 'top bottom', end: 'top top', scrub: true } });
      });

      /* poster ring: flat circle, then a carousel around you */
      const ring = $('.ring', page);
      if (ring) {
        const r = $$('.r', ring), n = r.length, soft = r.map(e => $('.rs', e)), m = { p: 0, i: 0 }, h = $('.ring-h', ring), ft = $('.ring-f', ring);
        const draw = () => {
          const W = innerWidth, H = innerHeight, t = gsap.parseEase('power2.inOut')(clamp((m.p - .1) / .24)), s = clamp((m.p - .26) / .74) * 1.0;
          const R1 = Math.min(W * .4, H * .36), cw = r[0].offsetWidth, R2 = cw * 2.35, s0 = small() ? .3 : .36, intro = gsap.parseEase('power3.out')(clamp(m.i));
          r.forEach((e, i) => {
            const a = i / n * Math.PI * 2 - Math.PI / 2 + (1 - intro) * 2.4 + m.p * .8;
            let b = ((i / n - s * (n - 1) / n + .5) % 1 + 1) % 1 - .5; b *= Math.PI * 2;
            const x = mix(Math.cos(a) * R1 * intro, Math.sin(b) * R2, t), y = mix(Math.sin(a) * R1 * intro + H * .04, 0, t), z = mix(0, (Math.cos(b) - 1) * R2 * .9, t);
            const far = t * clamp(Math.abs(b) / .6);
            e.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px) rotateY(${(t * b * 26).toFixed(2)}deg) scale(${mix(s0, 1, t).toFixed(3)})`;
            e.style.opacity = mix(intro, Math.cos(b) < -.35 ? 0 : 1 - far * .45, t).toFixed(2);
            soft[i].style.opacity = (1 - far * .92).toFixed(2); e.style.zIndex = Math.round(1000 + z);
          });
          h.style.opacity = 1 - clamp(t * 2.4); h.style.transform = `scale(${1 - t * .3})`;
        };
        gsap.to(m, { i: 1, ease: 'none', scrollTrigger: { trigger: ring, start: 'top 70%', end: 'top top', scrub: true }, onUpdate: draw });
        gsap.to(m, { p: 1, ease: 'none', scrollTrigger: { trigger: ring, start: 'top top', end: 'bottom bottom', scrub: .4, onRefresh: draw }, onUpdate: draw });
        gsap.from(ft, { opacity: 0, y: 40, scrollTrigger: { trigger: ring, start: 'top -60%', end: 'top -95%', scrub: true } });
        draw();
      }

      /* big heads roll in */
      $$('.me-head,.end-head,.ab-head,.ct-head', page).forEach(e => gsap.from($('svg', e), { rotate: -70, yPercent: 60, scale: .5, duration: 1.3, ease: 'elastic.out(1,.7)', delay: e.matches('.ab-head,.ct-head') ? .7 : 0, scrollTrigger: { trigger: e, start: 'top 92%' } }));

      /* paragraphs light up word by word */
      $$('.lit', page).forEach(p => {
        if (!p.dataset.done) { p.dataset.done = 1; p.innerHTML = p.innerHTML.trim().split(/\s+/).map(w => `<span>${w}</span>`).join(' '); }
        gsap.from($$('span', p), { opacity: .16, stagger: .05, ease: 'none', scrollTrigger: { trigger: p, start: 'top 82%', end: 'bottom 50%', scrub: true } });
      });

      $$('.fan.big .f', page).forEach((f, i) => {
        gsap.from(f, { xPercent: 0, x: 0, rotate: 0, yPercent: 90, opacity: 0, duration: 1.3, ease: 'expo.out', delay: .75 + i * .07 });
      });
      $$('.grid', page).forEach(g => gsap.from($$('.film', g), { y: 120, rotate: i => i % 2 ? 4 : -4, opacity: 0, duration: 1, ease: 'expo.out', stagger: .07, scrollTrigger: { trigger: g, start: 'top 88%' } }));
      $$('.rail', page).forEach(g => gsap.from(g.children, { x: 260, rotate: 8, duration: 1.2, ease: 'expo.out', stagger: .07, scrollTrigger: { trigger: g, start: 'top 85%' } }));
      $$('.steps li,.card', page).forEach(l => gsap.from(l, { y: 90, rotate: 2.5, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: l, start: 'top 94%' } }));
      $$('.list li', page).forEach((l, i) => gsap.from($('h3', l), { yPercent: 60, opacity: 0, duration: .9, ease: 'expo.out', scrollTrigger: { trigger: l, start: 'top 96%' } }));
      $$('.widefilm', page).forEach(w => gsap.from(w, { clipPath: 'inset(18% 24% round 40px)', scrollTrigger: { trigger: w, start: 'top 92%', end: 'top 25%', scrub: true } }));

      /* poster wall: columns drift at different speeds */
      if (!small()) $$('.col', page).forEach((c, i) => gsap.fromTo(c, { y: [0, 130, 30, 190][i] }, { y: [60, -130, 90, -190][i], ease: 'none', scrollTrigger: { trigger: '.wall', start: 'top 80%', end: 'bottom bottom', scrub: true } }));
      $$('.wall button', page).forEach(b => gsap.from(b, { clipPath: 'inset(100% 0% 0% 0%)', duration: .9, ease: 'power3.out', scrollTrigger: { trigger: b, start: 'top 98%' } }));
    }, page);

    off.push(() => ctx.revert());
    return () => off.forEach(f => f());
  }

  /* page changes: close the keyhole, swap the page, open it */
  let stop, busy = false, live = location.pathname.split('/').pop() || 'index.html';
  const push = file => { try { history.pushState({ file }, '', file); } catch { /* framed previews may refuse */ } };
  async function go(file, remember = true) {
    if (busy) return; busy = true; closeMenu(); label();
    const want = fetch(file).then(r => { if (!r.ok) throw r; return r.text(); });
    want.catch(() => {});
    try {
      if (calm) await want; else { lenis.stop(); await closeKey('#d4ff00'); }
      const doc = new DOMParser().parseFromString(await want, 'text/html'), next = doc.getElementById('page');
      if (!next) throw 0;
      stop?.(); next.dataset.file = file; $('#page').replaceWith(next); document.title = doc.title; live = file;
      for (const s of ['meta[name=description]', 'link[rel=canonical]']) { const a = $(s), b = doc.querySelector(s); if (a && b) a.replaceWith(b); }
      if (remember) push(file);
      lenis?.start(); jump(0); top.classList.remove('on-dark', 'hide');
      stop = start(false); ScrollTrigger.refresh(); jump(0);
      if (!calm) openKey();
      next.querySelector('main').setAttribute('tabindex', '-1'); next.querySelector('main').focus({ preventScroll: true }); next.querySelector('main').style.outline = 'none';
    } catch { location.href = file; }
    busy = false;
  }
  addEventListener('click', e => {
    const a = e.target.closest?.('a[href]');
    if (!a || a.target || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    const h = a.getAttribute('href');
    if (!/^[\w-]+\.html$/.test(h)) return;
    e.preventDefault();
    if (h === live) { closeMenu(); lenis ? lenis.scrollTo(0) : scrollTo(0, 0); } else go(h);
  });
  addEventListener('popstate', () => { const f = location.pathname.split('/').pop() || 'index.html'; if (f !== live && !location.hash) go(/\.html$/.test(f) ? f : 'index.html', false); });

  /* header hides on the way down, menu */
  let last = 0;
  addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - last) > 6) { top.classList.toggle('hide', y > last && y > 90 && !menu.classList.contains('open')); last = y; } }, { passive: true });
  function closeMenu() { if (menu.hidden) return; menu.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); lenis?.start(); setTimeout(() => { if (!menu.classList.contains('open')) menu.hidden = true; }, 800); }
  burger.onclick = () => { if (menu.classList.contains('open')) return closeMenu(); menu.hidden = false; void menu.offsetWidth; menu.classList.add('open'); burger.setAttribute('aria-expanded', 'true'); lenis?.stop(); if (!calm) gsap.from($$('nav a', menu), { yPercent: 80, opacity: 0, duration: .8, ease: 'expo.out', stagger: .06, delay: .25 }); };
  addEventListener('keydown', e => e.key === 'Escape' && closeMenu());

  /* first visit: the head pops up, looks around, the keyhole opens */
  if (calm) start(true);
  else {
    lock.style.setProperty('--k', '#d4ff00'); key(0); gsap.set([lock, lockHead], { visibility: 'visible' });
    gsap.fromTo(lockHead, { scale: 0, rotate: -60 }, { scale: 1, rotate: 0, duration: .8, ease: 'elastic.out(1,.6)' });
    const fonts = Promise.race([document.fonts?.ready, new Promise(r => setTimeout(r, 1500))]);
    Promise.all([fonts, new Promise(r => setTimeout(r, 850))]).then(() => { stop = start(true); openKey(); ScrollTrigger.refresh(); });
  }
  addEventListener('load', () => ScrollTrigger.refresh());
}
