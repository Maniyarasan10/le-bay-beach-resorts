(() => {
  'use strict';

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const inIframe = window.self !== window.top;

  /* 1. Top Scroll Progress Hairline (skip if page already has .scroll-progress) */
  function initProgressBar() {
    if (inIframe || document.querySelector('.scroll-progress')) return;
    const bar = document.createElement('div');
    bar.className = 'lb-progress-bar';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, window.scrollY / max));
      bar.style.transform = `scaleX(${p.toFixed(4)})`;
    };
    window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    update();
  }

  /* 2. Skeleton image fade-in transitions */
  function initSkeletonImages() {
    const imgs = document.querySelectorAll('.room-band-media img, .photo-tile img, .strip-card img');
    imgs.forEach(img => {
      const parent = img.parentElement;
      if (img.complete && img.naturalWidth > 0) return;
      img.setAttribute('data-lb-fade', '');
      if (parent) parent.classList.add('lb-skeleton');
      const done = () => {
        img.classList.add('is-loaded');
        if (parent) parent.classList.remove('lb-skeleton');
      };
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
    });
  }

  /* 3. Subtle Mouse Spotlight on desktop hero & dark sections */
  function initSpotlight() {
    if (!finePointer || reduced) return;
    document.querySelectorAll('#facilities-section, .rooms-gallery-wrap, .room-band--dark, .values-section').forEach(el => {
      el.classList.add('lb-spotlight-host');
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--spot-x', `${((e.clientX - r.left) / Math.max(1, r.width) * 100).toFixed(1)}%`);
        el.style.setProperty('--spot-y', `${((e.clientY - r.top) / Math.max(1, r.height) * 100).toFixed(1)}%`);
      }, { passive: true });
    });
  }

  /* 4. Subtle Magnetic Desktop CTAs */
  function initMagnetic() {
    if (!finePointer || reduced) return;
    document.querySelectorAll('.gate-cta-primary, .rooms-cta-btn, .wc-btn').forEach(btn => {
      if (btn.classList.contains('rooms-cta-btn')) return; // uses translateX(-50%)
      btn.addEventListener('pointermove', e => {
        const r = btn.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.14;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.18;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });
      btn.addEventListener('pointerleave', () => {
        btn.style.transform = '';
      });
    });
  }

  /* 5. Particle Feedback helper (called on lantern glow, add-to-enquiry, save, booking submit) */
  function burst(x, y, count = 8) {
    if (reduced) return;
    for (let i = 0; i < count; i++) {
      const sp = document.createElement('span');
      sp.className = 'lb-spark';
      sp.style.left = `${x}px`;
      sp.style.top = `${y}px`;
      document.body.appendChild(sp);
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const dist = 26 + Math.random() * 34;
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist - 10;
      const anim = sp.animate([
        { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
        { transform: `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px)) scale(0.15)`, opacity: 0 }
      ], { duration: 620 + Math.random() * 200, easing: 'cubic-bezier(.19,1,.22,1)' });
      anim.onfinish = () => sp.remove();
    }
  }

  /* 6. Animated Undo Toast helper */
  let undoTimer = 0;
  function showUndo(message, onUndo) {
    let el = document.getElementById('lb-undo-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'lb-undo-toast';
      el.className = 'lb-undo-toast';
      el.innerHTML = `<span id="lb-undo-msg"></span><button type="button" id="lb-undo-btn">UNDO</button>`;
      document.body.appendChild(el);
    }
    el.querySelector('#lb-undo-msg').textContent = message;
    const btn = el.querySelector('#lb-undo-btn');
    btn.onclick = () => {
      el.classList.remove('is-open');
      clearTimeout(undoTimer);
      if (typeof onUndo === 'function') onUndo();
    };
    el.classList.add('is-open');
    clearTimeout(undoTimer);
    undoTimer = setTimeout(() => el.classList.remove('is-open'), 4200);
  }

  /* 7. Number Counters for elements with [data-count-to] */
  function initCounters() {
    const els = document.querySelectorAll('[data-count-to]');
    if (!els.length || reduced) return;
    const obs = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        obs.unobserve(en.target);
        const el = en.target;
        const target = Number(el.dataset.countTo || 0);
        const start = performance.now();
        const dur = 900;
        const step = now => {
          const p = Math.min(1, (now - start) / dur);
          const e = 1 - Math.pow(1 - p, 3);
          el.textContent = String(Math.round(target * e));
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    }, { threshold: 0.4 });
    els.forEach(el => obs.observe(el));
  }

  /* 8. Floating Contextual Quick Toolbar on index.html (after gate scroll) */
  function initFloatBar() {
    if (inIframe || !document.getElementById('rooms-section')) return;
    const bar = document.createElement('nav');
    bar.className = 'lb-float-bar';
    bar.setAttribute('aria-label', 'Quick section navigation');
    bar.innerHTML = `
      <a href="#gate">GATE</a>
      <a href="#rooms-section">ROOMS</a>
      <a href="#facilities-section">FACILITIES</a>
      <a href="#amenities-section">AMENITIES</a>
      <a href="experiences.html">POOL</a>
    `;
    document.body.appendChild(bar);

    const sections = [
      ['#rooms-section', bar.children[1]],
      ['#facilities-section', bar.children[2]],
      ['#amenities-section', bar.children[3]],
    ].map(([sel, link]) => [document.querySelector(sel), link]);

    const footer = document.querySelector('.rooms-footer');
    let raf = 0;
    const sync = () => {
      raf = 0;
      const roomsTop = sections[0][0]?.getBoundingClientRect().top ?? 9999;
      const footerTop = footer?.getBoundingClientRect().top ?? 9999;
      const show = roomsTop < window.innerHeight * 0.45 && footerTop > window.innerHeight * 0.85;
      bar.classList.toggle('is-visible', show);
      sections.forEach(([sec, link]) => {
        if (!sec) return;
        const r = sec.getBoundingClientRect();
        link.classList.toggle('is-active', r.top <= window.innerHeight * 0.4 && r.bottom >= window.innerHeight * 0.35);
      });
    };
    window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(sync); }, { passive: true });
    sync();
  }

  /* Hook subtle brass spark feedback onto key clicks */
  document.addEventListener('click', e => {
    const target = e.target.closest?.('.lantern-fixture, .fac-back-add, .room-book-submit, #pSave');
    if (target) burst(e.clientX, e.clientY, 7);
  }, { passive: true });

  /* Expose tiny API */
  window.LeBayUI = { burst, showUndo };

  function init() {
    initProgressBar();
    initSkeletonImages();
    initSpotlight();
    initMagnetic();
    initCounters();
    initFloatBar();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
