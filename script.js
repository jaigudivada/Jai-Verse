/**
 * JAI VERSE — script.js
 * Creative Technology — Premium Interactive Website
 * Features: GSAP animations, Canvas effects, Magnetic elements,
 *           Custom cursor, Preloader, Scroll animations, Form validation
 */

'use strict';

/* ═══════════════════════════════════════════════════════════════
   UTILITY HELPERS
   ═══════════════════════════════════════════════════════════════ */

const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
const clamp = (val, min, max) => Math.min(Math.max(val, min), max);
const lerp = (a, b, t) => a + (b - a) * t;
const map = (v, a, b, c, d) => c + ((v - a) / (b - a)) * (d - c);
const isMobile = () => window.innerWidth <= 768;
const isTouchDevice = () => 'ontouchstart' in window || navigator.maxTouchPoints > 0;
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ═══════════════════════════════════════════════════════════════
   STATE
   ═══════════════════════════════════════════════════════════════ */

const State = {
  mouse: { x: 0, y: 0, vx: 0, vy: 0, prevX: 0, prevY: 0 },
  scroll: { y: 0, dir: 1, speed: 0, prevY: 0 },
  theme: localStorage.getItem('theme') || 'dark',
  menuOpen: false,
  gsapReady: false,
  raf: null,
};

/* ═══════════════════════════════════════════════════════════════
   GSAP REGISTRATION — Wait for CDN load
   ═══════════════════════════════════════════════════════════════ */

function waitForGSAP(cb, attempts = 0) {
  if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);
    if (typeof CustomEase !== 'undefined') {
      gsap.registerPlugin(CustomEase);
      CustomEase.create('expo.out', 'M0,0 C0.16,1 0.3,1 1,1');
    }
    State.gsapReady = true;
    cb();
  } else if (attempts < 50) {
    setTimeout(() => waitForGSAP(cb, attempts + 1), 100);
  } else {
    // Fallback: show content without GSAP
    document.documentElement.classList.add('no-gsap');
    hidePreloader();
    revealAll();
    cb();
  }
}

/* ═══════════════════════════════════════════════════════════════
   PRELOADER
   ═══════════════════════════════════════════════════════════════ */

function initPreloader() {
  const preloader = $('#preloader');
  const numEl = $('#preloader-num');
  const bar = $('#preloader-bar');

  if (!preloader) return;

  let count = 0;
  const target = 100;
  const duration = 2200;
  const start = performance.now();

  function updateCounter(ts) {
    const elapsed = ts - start;
    const progress = Math.min(elapsed / duration, 1);
    // Eased progress
    const eased = 1 - Math.pow(1 - progress, 3);
    count = Math.floor(eased * target);
    if (numEl) numEl.textContent = count;
    if (bar) bar.style.width = `${count}%`;

    if (progress < 1) {
      requestAnimationFrame(updateCounter);
    } else {
      if (numEl) numEl.textContent = '100';
      if (bar) bar.style.width = '100%';
      setTimeout(hidePreloader, 300);
    }
  }

  requestAnimationFrame(updateCounter);
}

function hidePreloader() {
  const preloader = $('#preloader');
  if (!preloader) return;

  if (State.gsapReady) {
    gsap.to(preloader, {
      opacity: 0,
      duration: 0.6,
      ease: 'power2.inOut',
      onComplete: () => {
        preloader.style.display = 'none';
        document.body.style.overflow = '';
        startHeroAnimation();
      }
    });
  } else {
    preloader.style.opacity = '0';
    preloader.style.transition = 'opacity 0.6s';
    setTimeout(() => {
      preloader.style.display = 'none';
      document.body.style.overflow = '';
    }, 600);
  }
}

/* ═══════════════════════════════════════════════════════════════
   HERO ANIMATION — GSAP powered intro
   ═══════════════════════════════════════════════════════════════ */

function startHeroAnimation() {
  if (!State.gsapReady || prefersReducedMotion()) {
    revealAll();
    return;
  }

  const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });

  // Words slide up
  tl.to('.hero__word', {
    y: '0%',
    duration: 1.2,
    stagger: 0.1,
    ease: 'expo.out',
  }, 0);

  // Other hero elements
  tl.to('.hero__eyebrow', {
    opacity: 1, y: 0,
    duration: 0.9, ease: 'power3.out'
  }, 0.3);

  tl.to('.hero__sub', {
    opacity: 1, y: 0,
    duration: 0.9, ease: 'power3.out'
  }, 0.5);

  tl.to('.hero__actions', {
    opacity: 1, y: 0,
    duration: 0.9, ease: 'power3.out'
  }, 0.65);

  tl.to('.hero__meta', {
    opacity: 1, y: 0,
    duration: 0.9, ease: 'power3.out'
  }, 0.8);

  tl.to('.hero__scroll-hint', {
    opacity: 1,
    duration: 0.9, ease: 'power3.out'
  }, 1);
}

function revealAll() {
  $$('.hero__word, .hero__eyebrow, .hero__sub, .hero__actions, .hero__meta, .hero__scroll-hint').forEach(el => {
    el.style.opacity = '1';
    el.style.transform = 'none';
  });
}

/* ═══════════════════════════════════════════════════════════════
   HERO CANVAS — Particle constellation
   ═══════════════════════════════════════════════════════════════ */

function initHeroCanvas() {
  const canvas = $('#hero-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let W, H, particles, animFrame;
  const PARTICLE_COUNT = isMobile() ? 60 : 120;
  const CONNECTION_DIST = 150;
  const mouse = { x: -9999, y: -9999 };

  class Particle {
    constructor() { this.reset(true); }

    reset(init = false) {
      this.x = Math.random() * W;
      this.y = init ? Math.random() * H : -10;
      this.vx = (Math.random() - 0.5) * 0.4;
      this.vy = Math.random() * 0.3 + 0.1;
      this.r = Math.random() * 1.5 + 0.5;
      this.alpha = Math.random() * 0.5 + 0.2;
      this.life = 0;
      this.maxLife = Math.random() * 300 + 200;
    }

    update() {
      // Mouse repulsion
      const dx = this.x - mouse.x;
      const dy = this.y - mouse.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 100) {
        const force = (100 - dist) / 100;
        this.vx += (dx / dist) * force * 0.5;
        this.vy += (dy / dist) * force * 0.5;
      }

      this.vx *= 0.99;
      this.vy *= 0.99;
      this.x += this.vx;
      this.y += this.vy;
      this.life++;

      if (this.y > H + 10 || this.life > this.maxLife) this.reset();
    }

    draw() {
      const fadeIn = Math.min(this.life / 30, 1);
      const fadeOut = this.life > this.maxLife - 60 ? (this.maxLife - this.life) / 60 : 1;
      const a = this.alpha * fadeIn * fadeOut;

      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(37, 99, 235, ${a})`;
      ctx.fill();
    }
  }

  function resize() {
    W = canvas.width = canvas.offsetWidth;
    H = canvas.height = canvas.offsetHeight;
  }

  function initParticles() {
    particles = Array.from({ length: PARTICLE_COUNT }, () => new Particle());
  }

  function drawConnections() {
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < CONNECTION_DIST) {
          const a = (1 - d / CONNECTION_DIST) * 0.15;
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = `rgba(37, 99, 235, ${a})`;
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    }
  }

  // Floating orbs
  const orbs = [
    { x: 0.75, y: 0.3, r: 200, speed: 0.0005, color: '37, 99, 235' },
    { x: 0.2,  y: 0.7, r: 150, speed: 0.0007, color: '37, 99, 235' },
    { x: 0.9,  y: 0.8, r: 120, speed: 0.0003, color: '236, 72, 153' },
  ];

  let t = 0;
  function drawOrbs() {
    orbs.forEach((orb, i) => {
      const ox = orb.x * W + Math.sin(t * orb.speed * 1000 + i * 2) * 60;
      const oy = orb.y * H + Math.cos(t * orb.speed * 800 + i * 3) * 40;
      const grad = ctx.createRadialGradient(ox, oy, 0, ox, oy, orb.r);
      grad.addColorStop(0, `rgba(${orb.color}, 0.04)`);
      grad.addColorStop(1, `rgba(${orb.color}, 0)`);
      ctx.beginPath();
      ctx.arc(ox, oy, orb.r, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
    });
  }

  function tick(timestamp) {
    t = timestamp;
    ctx.clearRect(0, 0, W, H);
    drawOrbs();
    drawConnections();
    particles.forEach(p => { p.update(); p.draw(); });
    animFrame = requestAnimationFrame(tick);
  }

  resize();
  initParticles();
  tick(0);

  window.addEventListener('resize', () => { resize(); }, { passive: true });

  canvas.closest('.hero')?.addEventListener('mousemove', e => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
  }, { passive: true });

  canvas.closest('.hero')?.addEventListener('mouseleave', () => {
    mouse.x = -9999; mouse.y = -9999;
  }, { passive: true });
}

/* ═══════════════════════════════════════════════════════════════
   PROJECT CARD CANVASES
   ═══════════════════════════════════════════════════════════════ */

const projectPalettes = [
  { bg: '#050B14', lines: '#1E3A8A', accent: '#3B82F6' },
  { bg: '#050B14', lines: '#2563EB', accent: '#60A5FA' },
  { bg: '#0A0514', lines: '#3B82F6', accent: '#EC4899' },
  { bg: '#051214', lines: '#3B82F6', accent: '#06B6D4' },
  { bg: '#0A0620', lines: '#4C1D95', accent: '#8B5CF6' },
  { bg: '#020F1A', lines: '#1E40AF', accent: '#38BDF8' },
];

const projectNames = ['PRABANDH', 'SKILLX', 'SENTRIX', 'NEURIX', 'RITVA', 'NIRNAYA'];

function initProjectCanvas(canvas) {
  const idx = parseInt(canvas.dataset.project, 10) || 0;
  const palette = projectPalettes[idx % projectPalettes.length];
  const label = projectNames[idx] || 'JAI VERSE';
  const ctx = canvas.getContext('2d');
  let W = canvas.offsetWidth || 600;
  let H = canvas.offsetHeight || 400;
  canvas.width = W; canvas.height = H;

  const type = idx % 4;
  let frame = 0;
  let animating = false;
  let rafId = null;

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, W, H);

    if (type === 0) drawGrid(ctx, W, H, palette, frame, label);
    else if (type === 1) drawWave(ctx, W, H, palette, frame, label);
    else if (type === 2) drawCircles(ctx, W, H, palette, frame, label);
    else drawMesh(ctx, W, H, palette, frame, label);

    frame++;
    if (animating) rafId = requestAnimationFrame(draw);
  }

  const card = canvas.closest('.project-card');
  if (card) {
    card.addEventListener('mouseenter', () => {
      animating = true;
      draw();
    }, { passive: true });
    card.addEventListener('mouseleave', () => {
      animating = false;
      if (rafId) cancelAnimationFrame(rafId);
    }, { passive: true });
    card.addEventListener('focusin', () => { animating = true; draw(); });
    card.addEventListener('focusout', () => { animating = false; if (rafId) cancelAnimationFrame(rafId); });
  }

  // Initial static draw
  draw();
  animating = false;
}

function drawGrid(ctx, W, H, p, f, label) {
  const cols = 12, rows = 8;
  const cw = W / cols, ch = H / rows;

  for (let i = 0; i <= cols; i++) {
    const x = i * cw;
    const wave = Math.sin(f * 0.03 + i * 0.5) * 8;
    ctx.beginPath();
    ctx.moveTo(x, 0 + wave);
    ctx.lineTo(x, H + wave);
    ctx.strokeStyle = `rgba(37,99,235,0.08)`;
    ctx.lineWidth = 0.5;
    ctx.stroke();
  }

  for (let j = 0; j <= rows; j++) {
    const y = j * ch;
    const wave = Math.sin(f * 0.02 + j * 0.7) * 6;
    ctx.beginPath();
    ctx.moveTo(0, y + wave);
    ctx.lineTo(W, y + wave);
    ctx.strokeStyle = `rgba(37,99,235,0.08)`;
    ctx.lineWidth = 0.5;
    ctx.stroke();
  }

  // Accent dot
  const ax = W * 0.5 + Math.sin(f * 0.04) * W * 0.2;
  const ay = H * 0.5 + Math.cos(f * 0.03) * H * 0.2;
  const grad = ctx.createRadialGradient(ax, ay, 0, ax, ay, 80);
  grad.addColorStop(0, `${p.accent}66`);
  grad.addColorStop(1, 'transparent');
  ctx.beginPath();
  ctx.arc(ax, ay, 80, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(ax, ay, 3, 0, Math.PI * 2);
  ctx.fillStyle = p.accent;
  ctx.fill();

  // Corner tag
  drawLabel(ctx, label, W - 16, H - 16, p.lines, 'right');
}

function drawWave(ctx, W, H, p, f, label) {
  const bands = 5;
  for (let b = 0; b < bands; b++) {
    ctx.beginPath();
    const offset = (b / bands) * H;
    const amp = 30 + b * 10;
    const freq = 0.008 + b * 0.002;
    const speed = f * (0.04 + b * 0.01);

    ctx.moveTo(0, offset + H * 0.3);
    for (let x = 0; x <= W; x += 3) {
      const y = offset + H * 0.3 + Math.sin(x * freq + speed) * amp + Math.sin(x * freq * 2.3 + speed * 1.3) * (amp * 0.3);
      ctx.lineTo(x, y);
    }

    const alpha = 0.06 + (b / bands) * 0.1;
    ctx.strokeStyle = `rgba(37,99,235,${alpha})`;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  drawLabel(ctx, label, W - 16, H - 16, p.lines, 'right');
}

function drawCircles(ctx, W, H, p, f, label) {
  const cx = W / 2, cy = H / 2;
  const rings = 6;

  for (let i = 0; i < rings; i++) {
    const r = 20 + i * 35 + Math.sin(f * 0.02 + i) * 8;
    const alpha = 0.04 + (rings - i) / rings * 0.12;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(74,247,196,${alpha})`;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Dots on rings
    const dotAngle = f * 0.02 * (i % 2 === 0 ? 1 : -1) + (i * Math.PI) / rings;
    const dx = cx + Math.cos(dotAngle) * r;
    const dy = cy + Math.sin(dotAngle) * r;
    ctx.beginPath();
    ctx.arc(dx, dy, 2, 0, Math.PI * 2);
    ctx.fillStyle = p.accent;
    ctx.fill();
  }

  drawLabel(ctx, label, W - 16, H - 16, p.lines, 'right');
}

function drawMesh(ctx, W, H, p, f, label) {
  const pts = 8;
  const points = [];
  for (let i = 0; i < pts; i++) {
    points.push({
      x: (i / (pts - 1)) * W,
      y: H * 0.5 + Math.sin(f * 0.02 + i * 0.9) * H * 0.25,
    });
  }

  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  points.slice(1).forEach(pt => ctx.lineTo(pt.x, pt.y));
  ctx.strokeStyle = `rgba(247,166,74,0.4)`;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Fill under line
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, 'rgba(247,166,74,0.12)');
  grad.addColorStop(1, 'rgba(247,166,74,0)');
  ctx.fillStyle = grad;
  ctx.fill();

  // Data points
  points.forEach(pt => {
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
    ctx.fillStyle = p.accent;
    ctx.fill();
  });

  drawLabel(ctx, label, W - 16, H - 16, p.lines, 'right');
}

function drawLabel(ctx, text, x, y, color, align = 'left') {
  ctx.font = '600 10px "DM Mono", monospace';
  ctx.textAlign = align;
  ctx.fillStyle = `rgba(200,250,100,0.35)`;
  ctx.letterSpacing = '2px';
  ctx.fillText(text, x, y);
  ctx.textAlign = 'left';
}

/* ═══════════════════════════════════════════════════════════════
   CUSTOM CURSOR
   ═══════════════════════════════════════════════════════════════ */

function initCursor() {
  if (isTouchDevice()) return;

  const cursor = $('#cursor');
  const dot = cursor?.querySelector('.cursor__dot');
  const ring = cursor?.querySelector('.cursor__ring');
  const text = cursor?.querySelector('.cursor__text');

  if (!cursor || !dot || !ring) return;

  let mx = 0, my = 0;
  let rx = 0, ry = 0;

  document.addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
    // Dot follows exactly
    dot.style.transform = `translate(${mx}px, ${my}px) translate(-50%, -50%)`;
    text.style.transform = `translate(${mx}px, ${my}px) translate(-50%, -50%)`;
  }, { passive: true });

  // Ring lags behind with lerp
  function moveCursor() {
    rx = lerp(rx, mx, 0.12);
    ry = lerp(ry, my, 0.12);
    ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;
    requestAnimationFrame(moveCursor);
  }
  moveCursor();

  // Hover states
  document.addEventListener('mouseover', e => {
    const el = e.target;

    // Project card cursor
    if (el.closest('[data-cursor]')) {
      const label = el.closest('[data-cursor]').dataset.cursor;
      text.textContent = label;
      document.body.classList.add('cursor--project');
      document.body.classList.remove('cursor--hover');
      return;
    }

    document.body.classList.remove('cursor--project');
    text.textContent = '';

    if (el.matches('a, button, .magnetic, .magnetic-sm, [tabindex], input, select, textarea, .tech-pill')) {
      document.body.classList.add('cursor--hover');
    } else {
      document.body.classList.remove('cursor--hover');
    }
  }, { passive: true });

  document.addEventListener('mousedown', () => document.body.classList.add('cursor--active'), { passive: true });
  document.addEventListener('mouseup', () => document.body.classList.remove('cursor--active'), { passive: true });
  document.addEventListener('mouseleave', () => { cursor.style.opacity = '0'; });
  document.addEventListener('mouseenter', () => { cursor.style.opacity = '1'; });
}

/* ═══════════════════════════════════════════════════════════════
   MAGNETIC ELEMENTS
   ═══════════════════════════════════════════════════════════════ */

function initMagnetic() {
  if (isTouchDevice()) return;

  $$('.magnetic').forEach(el => {
    el.addEventListener('mousemove', e => {
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      el.style.transform = `translate(${dx * 0.35}px, ${dy * 0.35}px)`;
    }, { passive: true });

    el.addEventListener('mouseleave', () => {
      el.style.transform = '';
      el.style.transition = 'transform 0.5s cubic-bezier(0.16, 1, 0.3, 1)';
      setTimeout(() => { el.style.transition = ''; }, 500);
    }, { passive: true });
  });

  $$('.magnetic-sm').forEach(el => {
    el.addEventListener('mousemove', e => {
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      el.style.transform = `translate(${dx * 0.2}px, ${dy * 0.2}px)`;
    }, { passive: true });

    el.addEventListener('mouseleave', () => {
      el.style.transform = '';
    }, { passive: true });
  });
}

/* ═══════════════════════════════════════════════════════════════
   NAV SCROLL BEHAVIOR
   ═══════════════════════════════════════════════════════════════ */

function initNav() {
  const nav = $('#nav');
  if (!nav) return;

  let lastScroll = 0;
  let ticking = false;

  function updateNav() {
    const y = window.scrollY;
    nav.classList.toggle('scrolled', y > 50);
    lastScroll = y;
    ticking = false;
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(updateNav);
      ticking = true;
    }
  }, { passive: true });

  // Active link tracking
  const sections = $$('section[id]');
  const navLinks = $$('.nav__link');

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        navLinks.forEach(link => {
          link.classList.toggle('active', link.getAttribute('href') === `#${entry.target.id}`);
        });
      }
    });
  }, { rootMargin: '-40% 0px -40% 0px' });

  sections.forEach(s => observer.observe(s));

  // Mobile menu
  const toggle = $('#menu-toggle');
  const mobileMenu = $('#mobile-menu');

  if (toggle && mobileMenu) {
    toggle.addEventListener('click', () => {
      State.menuOpen = !State.menuOpen;
      toggle.classList.toggle('active', State.menuOpen);
      mobileMenu.classList.toggle('open', State.menuOpen);
      mobileMenu.setAttribute('aria-hidden', String(!State.menuOpen));
      toggle.setAttribute('aria-expanded', String(State.menuOpen));
      document.body.style.overflow = State.menuOpen ? 'hidden' : '';
    });

    $$('.mobile-menu__link').forEach(link => {
      link.addEventListener('click', () => {
        State.menuOpen = false;
        toggle.classList.remove('active');
        mobileMenu.classList.remove('open');
        mobileMenu.setAttribute('aria-hidden', 'true');
        toggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      });
    });
  }
}

/* ═══════════════════════════════════════════════════════════════
   SMOOTH SCROLL
   ═══════════════════════════════════════════════════════════════ */

function initSmoothScroll() {
  $$('a[href^="#"]').forEach(link => {
    link.addEventListener('click', e => {
      const targetId = link.getAttribute('href');
      if (targetId === '#') return;
      const target = $(targetId);
      if (!target) return;
      e.preventDefault();

      const navH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h'), 10) || 80;
      const y = target.getBoundingClientRect().top + window.scrollY - navH;

      window.scrollTo({ top: y, behavior: 'smooth' });
    });
  });
}

/* ═══════════════════════════════════════════════════════════════
   SCROLL ANIMATIONS — GSAP ScrollTrigger
   ═══════════════════════════════════════════════════════════════ */

function initScrollAnimations() {
  if (!State.gsapReady || prefersReducedMotion()) {
    $$('.reveal-fade').forEach(el => el.classList.add('revealed'));
    return;
  }

  // Reveal fade elements
  $$('.reveal-fade').forEach(el => {
    ScrollTrigger.create({
      trigger: el,
      start: 'top 88%',
      onEnter: () => el.classList.add('revealed'),
    });
  });

  // Reveal text (split lines)
  $$('.reveal-text').forEach(el => {
    gsap.fromTo(el, { opacity: 0, y: 30 }, {
      opacity: 1, y: 0,
      duration: 0.9,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: el,
        start: 'top 85%',
      }
    });
  });

  // Section parallax
  $$('.about__avatar-wrap').forEach(el => {
    gsap.to(el, {
      y: -40,
      ease: 'none',
      scrollTrigger: {
        trigger: el.closest('.about'),
        start: 'top bottom',
        end: 'bottom top',
        scrub: 1.5,
      }
    });
  });

  // Solution cards stagger
  gsap.from('.solution-card', {
    opacity: 0,
    y: 40,
    stagger: 0.08,
    duration: 0.7,
    ease: 'power3.out',
    scrollTrigger: {
      trigger: '.solutions__grid',
      start: 'top 80%',
    }
  });

  // Project cards stagger
  gsap.from('.project-card', {
    opacity: 0,
    y: 50,
    stagger: 0.1,
    duration: 0.8,
    ease: 'power3.out',
    scrollTrigger: {
      trigger: '.projects__grid',
      start: 'top 80%',
    }
  });

  // Tech pills
  gsap.from('.tech-pill', {
    opacity: 0,
    scale: 0.8,
    stagger: 0.04,
    duration: 0.5,
    ease: 'back.out(1.5)',
    scrollTrigger: {
      trigger: '.tech-cloud',
      start: 'top 85%',
    }
  });

  // Ticker direction change on scroll
  let tickerDir = 1;
  ScrollTrigger.create({
    trigger: '.ticker',
    onEnterBack: () => {
      tickerDir = -1;
      const track = $('.ticker__track');
      if (track) track.style.animationDirection = 'reverse';
    },
    onEnter: () => {
      tickerDir = 1;
      const track = $('.ticker__track');
      if (track) track.style.animationDirection = 'normal';
    }
  });
}

/* ═══════════════════════════════════════════════════════════════
   THEME TOGGLE
   ═══════════════════════════════════════════════════════════════ */

function initTheme() {
  const html = document.documentElement;
  const toggle = $('#theme-toggle');

  // Apply saved theme
  html.setAttribute('data-theme', State.theme);

  if (!toggle) return;

  toggle.addEventListener('click', () => {
    State.theme = State.theme === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', State.theme);
    localStorage.setItem('theme', State.theme);

    // Brief flash effect
    if (State.gsapReady) {
      gsap.fromTo(html, { opacity: 0.8 }, { opacity: 1, duration: 0.3, ease: 'power2.out' });
    }
  });
}

/* ═══════════════════════════════════════════════════════════════
   CONTACT FORM
   ═══════════════════════════════════════════════════════════════ */

function initContactForm() {
  const form = $('#contact-form');
  if (!form) return;

  const submitBtn = $('#form-submit');
  const successMsg = $('#form-success');

  // Real-time validation
  const validators = {
    name: v => v.trim().length >= 2 ? '' : 'Please enter your full name.',
    email: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'Please enter a valid email address.',
    message: v => v.trim().length >= 20 ? '' : 'Message must be at least 20 characters.',
  };

  function validateField(input) {
    const { name, value } = input;
    if (!validators[name]) return true;
    const error = validators[name](value);
    const errEl = input.parentElement.querySelector('.form-error');
    input.classList.toggle('error', !!error);
    if (errEl) {
      errEl.textContent = error;
      errEl.classList.toggle('visible', !!error);
    }
    return !error;
  }

  $$('.form-input', form).forEach(input => {
    input.addEventListener('blur', () => validateField(input), { passive: true });
    input.addEventListener('input', () => {
      if (input.classList.contains('error')) validateField(input);
    }, { passive: true });
  });

  form.addEventListener('submit', e => {
    e.preventDefault();

    // Validate all
    const inputs = $$('[name]', form);
    let valid = true;
    inputs.forEach(input => {
      if (!validateField(input)) valid = false;
    });
    if (!valid) return;

    // Gather form data
    const name = form.querySelector('#name')?.value.trim() || '';
    const email = form.querySelector('#email')?.value.trim() || '';
    const project = form.querySelector('#project')?.value || '';
    const message = form.querySelector('#message')?.value.trim() || '';

    // Build mailto URL — opens the user's email client with a pre-filled message
    const subject = encodeURIComponent(`New Project Inquiry — ${project || 'General'}`);
    const bodyLines = [
      `Name: ${name}`,
      `Email: ${email}`,
      `Project Type: ${project || 'Not specified'}`,
      '',
      'Message:',
      message,
    ];
    const body = encodeURIComponent(bodyLines.join('\n'));
    const mailtoUrl = `mailto:thejaiverse@gmail.com?subject=${subject}&body=${body}`;

    // Show honest note before opening the client (no fake backend)
    if (successMsg) {
      successMsg.classList.add('visible');
      setTimeout(() => successMsg.classList.remove('visible'), 6000);
    }

    // Open the user's email client
    window.location.href = mailtoUrl;
  });
}

/* ═══════════════════════════════════════════════════════════════
   BACK TO TOP
   ═══════════════════════════════════════════════════════════════ */

function initBackToTop() {
  const btn = $('#back-to-top');
  if (!btn) return;
  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

/* ═══════════════════════════════════════════════════════════════
   PAGE TRANSITIONS
   ═══════════════════════════════════════════════════════════════ */

function initPageTransitions() {
  if (!State.gsapReady) return;

  const overlay = $('#page-transition');
  if (!overlay) return;

  // Reveal on external link click
  $$('a[href^="http"], a[href^="mailto"]').forEach(link => {
    // External links just open normally
  });
}

/* ═══════════════════════════════════════════════════════════════
   MOUSE POSITION TRACKER
   ═══════════════════════════════════════════════════════════════ */

function initMouseTracker() {
  document.addEventListener('mousemove', e => {
    State.mouse.prevX = State.mouse.x;
    State.mouse.prevY = State.mouse.y;
    State.mouse.x = e.clientX;
    State.mouse.y = e.clientY;
    State.mouse.vx = State.mouse.x - State.mouse.prevX;
    State.mouse.vy = State.mouse.y - State.mouse.prevY;
  }, { passive: true });
}

/* ═══════════════════════════════════════════════════════════════
   SOLUTION CARDS — Premium morphing interaction
   ═══════════════════════════════════════════════════════════════ */

function initSolutionCards() {
  const cards = $$('.solution-card');
  if (!cards.length) return;

  const reducedMotion = prefersReducedMotion();

  cards.forEach(card => {
    const front = card.querySelector('.solution-card__front');
    const back = card.querySelector('.solution-card__back');
    const title = card.querySelector('.solution-card__title');
    const arrow = card.querySelector('.solution-card__arrow');
    const backItems = back ? [
      back.querySelector('.solution-card__icon'),
      back.querySelector('.solution-card__back-title'),
      back.querySelector('.solution-card__desc'),
      back.querySelector('.solution-card__list'),
      back.querySelector('.solution-card__cta'),
    ].filter(Boolean) : [];

    // Set initial states
    if (State.gsapReady && !reducedMotion) {
      if (back) gsap.set(back, { opacity: 0, pointerEvents: 'none' });
      gsap.set(backItems, { opacity: 0, y: 20 });
    }

    // ── Hover enter — morph to back state ──────────────────────
    function morphIn() {
      if (reducedMotion) {
        card.classList.add('is-active');
        if (front) front.style.opacity = '0';
        if (back) back.style.opacity = '1';
        return;
      }

      if (!State.gsapReady) {
        card.classList.add('is-active');
        return;
      }

      card.classList.add('is-active');

      // Card lifts and scales — subtle, physical
      gsap.to(card, {
        y: -8,
        scale: 1.01,
        duration: 0.7,
        ease: 'expo.out',
        overwrite: 'auto',
      });

      // Front typography shrinks and moves toward top
      if (front) {
        gsap.to(front, {
          opacity: 0,
          y: -24,
          scale: 0.92,
          duration: 0.55,
          ease: 'power3.inOut',
          overwrite: 'auto',
        });
      }

      if (title) {
        gsap.to(title, {
          scale: 0.65,
          y: -32,
          duration: 0.55,
          ease: 'power3.inOut',
          overwrite: 'auto',
        });
      }

      if (arrow) {
        gsap.to(arrow, {
          opacity: 0,
          scale: 0.5,
          duration: 0.3,
          ease: 'power2.in',
          overwrite: 'auto',
        });
      }

      // Back content staggers in
      if (back) {
        gsap.to(back, {
          opacity: 1,
          duration: 0.45,
          delay: 0.18,
          ease: 'power2.out',
          overwrite: 'auto',
        });
      }

      backItems.forEach((item, i) => {
        gsap.to(item, {
          opacity: 1,
          y: 0,
          duration: 0.55,
          delay: 0.22 + i * 0.08,
          ease: 'power3.out',
          overwrite: 'auto',
        });
      });
    }

    // ── Hover leave — morph back to front state ────────────────
    function morphOut() {
      if (reducedMotion) {
        card.classList.remove('is-active');
        if (front) front.style.opacity = '1';
        if (back) back.style.opacity = '0';
        return;
      }

      if (!State.gsapReady) {
        card.classList.remove('is-active');
        return;
      }

      card.classList.remove('is-active');

      // Card returns to rest
      gsap.to(card, {
        y: 0,
        scale: 1,
        rotateX: 0,
        rotateY: 0,
        duration: 0.8,
        ease: 'expo.out',
        overwrite: 'auto',
      });

      // Front typography returns
      if (front) {
        gsap.to(front, {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.5,
          delay: 0.1,
          ease: 'power3.out',
          overwrite: 'auto',
        });
      }

      if (title) {
        gsap.to(title, {
          scale: 1,
          y: 0,
          duration: 0.5,
          delay: 0.1,
          ease: 'power3.out',
          overwrite: 'auto',
        });
      }

      if (arrow) {
        gsap.to(arrow, {
          opacity: 1,
          scale: 1,
          duration: 0.4,
          delay: 0.2,
          ease: 'power2.out',
          overwrite: 'auto',
        });
      }

      // Back content fades out
      if (back) {
        gsap.to(back, {
          opacity: 0,
          duration: 0.3,
          ease: 'power2.in',
          overwrite: 'auto',
        });
      }

      backItems.forEach((item, i) => {
        gsap.to(item, {
          opacity: 0,
          y: 20,
          duration: 0.3,
          delay: i * 0.03,
          ease: 'power2.in',
          overwrite: 'auto',
        });
      });
    }

    // ── Cursor tracking — 3D tilt + lighting ───────────────────
    function onMove(e) {
      const rect = card.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;

      // Lighting position
      card.style.setProperty('--lx', `${px * 100}%`);
      card.style.setProperty('--ly', `${py * 100}%`);

      if (reducedMotion || isTouchDevice() || !State.gsapReady) return;

      // 3D tilt — max 8 degrees
      const rotateY = (px - 0.5) * 16;
      const rotateX = (0.5 - py) * 16;

      gsap.to(card, {
        rotateX,
        rotateY,
        duration: 0.6,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    }

    function onLeave() {
      if (reducedMotion || isTouchDevice() || !State.gsapReady) return;
      gsap.to(card, {
        rotateX: 0,
        rotateY: 0,
        duration: 0.7,
        ease: 'expo.out',
        overwrite: 'auto',
      });
    }

    // ── Event listeners ────────────────────────────────────────
    card.addEventListener('mouseenter', morphIn);
    card.addEventListener('mouseleave', () => {
      morphOut();
      onLeave();
    });
    card.addEventListener('mousemove', onMove);

    // Keyboard accessibility
    card.addEventListener('focus', morphIn);
    card.addEventListener('blur', morphOut);

    // Mobile tap-to-toggle
    if (isTouchDevice()) {
      card.addEventListener('click', () => {
        const isActive = card.classList.contains('is-active');
        if (isActive) {
          morphOut();
        } else {
          // Close any other open card
          cards.forEach(c => {
            if (c !== card && c.classList.contains('is-active')) {
              c.classList.remove('is-active');
              const cFront = c.querySelector('.solution-card__front');
              const cBack = c.querySelector('.solution-card__back');
              if (cFront) cFront.style.opacity = '1';
              if (cBack) cBack.style.opacity = '0';
            }
          });
          morphIn();
        }
      });
    }
  });
}

/* ═══════════════════════════════════════════════════════════════
   WHY JAI VERSE CARDS — Cursor tracking
   ═══════════════════════════════════════════════════════════════ */

function initWhyCards() {
  if (isTouchDevice()) return;

  $$('.why__item').forEach(card => {
    card.addEventListener('mousemove', e => {
      const rect = card.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * 100;
      const py = ((e.clientY - rect.top) / rect.height) * 100;
      card.style.setProperty('--wlx', `${px}%`);
      card.style.setProperty('--wly', `${py}%`);
    }, { passive: true });
  });
}

/* ═══════════════════════════════════════════════════════════════
   GLOW CARD EFFECT
   ═══════════════════════════════════════════════════════════════ */

function initCardGlow() {
  if (isTouchDevice()) return;

  $$('.project-card').forEach(card => {
    card.addEventListener('mousemove', e => {
      const rect = card.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      card.style.setProperty('--mx', `${x}%`);
      card.style.setProperty('--my', `${y}%`);
      card.style.background = `radial-gradient(circle at ${x}% ${y}%, var(--surface-2) 0%, var(--surface) 60%)`;
    }, { passive: true });

    card.addEventListener('mouseleave', () => {
      card.style.background = '';
    }, { passive: true });
  });
}

/* ═══════════════════════════════════════════════════════════════
   RESIZE HANDLER
   ═══════════════════════════════════════════════════════════════ */

function initResize() {
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (State.gsapReady) ScrollTrigger.refresh();
    }, 200);
  }, { passive: true });
}

/* ═══════════════════════════════════════════════════════════════
   KEYBOARD ACCESSIBILITY
   ═══════════════════════════════════════════════════════════════ */

function initA11y() {
  // ESC closes mobile menu
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && State.menuOpen) {
      $('#menu-toggle')?.click();
    }
  });

  // Make project cards keyboard activatable
  $$('.project-card').forEach(card => {
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        card.querySelector('.project-card__link')?.click();
      }
    });
  });

  // Skip to main content (add if needed)
  const skipLink = document.createElement('a');
  skipLink.href = '#main-content';
  skipLink.textContent = 'Skip to main content';
  skipLink.className = 'sr-only';
  skipLink.style.cssText = `
    position: fixed; top: 0.5rem; left: 0.5rem; z-index: 99999;
    padding: 0.5rem 1rem; background: var(--accent); color: var(--bg);
    border-radius: 4px; font-size: 0.85rem; opacity: 0;
    transition: opacity 0.2s; pointer-events: none;
  `;
  skipLink.addEventListener('focus', () => { skipLink.style.opacity = '1'; skipLink.style.pointerEvents = 'auto'; });
  skipLink.addEventListener('blur', () => { skipLink.style.opacity = '0'; });
  document.body.prepend(skipLink);
}

/* ═══════════════════════════════════════════════════════════════
   INTERSECTION OBSERVER — Lazy reveal fallback
   ═══════════════════════════════════════════════════════════════ */

function initIntersectionObserver() {
  if (State.gsapReady) return; // GSAP handles this

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        observer.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -10% 0px' });

  $$('.reveal-fade').forEach(el => observer.observe(el));
}

/* ═══════════════════════════════════════════════════════════════
   SCROLL PARALLAX HERO
   ═══════════════════════════════════════════════════════════════ */

function initHeroParallax() {
  const heroContent = $('.hero__content');
  if (!heroContent || prefersReducedMotion()) return;

  let ticking = false;

  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(() => {
        const y = window.scrollY;
        const heroH = document.querySelector('.hero')?.offsetHeight || window.innerHeight;
        if (y < heroH) {
          const progress = y / heroH;
          heroContent.style.transform = `translateY(${y * 0.3}px)`;
          heroContent.style.opacity = String(1 - progress * 1.5);
        }
        ticking = false;
      });
      ticking = true;
    }
  }, { passive: true });
}

/* ═══════════════════════════════════════════════════════════════
   MICRO INTERACTIONS
   ═══════════════════════════════════════════════════════════════ */

function initMicroInteractions() {
  // Nav logo ripple on click
  const logo = $('.nav__logo-link');
  if (logo) {
    logo.addEventListener('click', e => {
      const ripple = document.createElement('span');
      ripple.style.cssText = `
        position: absolute; border-radius: 50%;
        width: 4px; height: 4px;
        background: var(--accent); opacity: 0.6;
        transform: scale(0);
        animation: ripple-out 0.5s ease-out forwards;
        pointer-events: none;
      `;
      if (!document.getElementById('ripple-style')) {
        const style = document.createElement('style');
        style.id = 'ripple-style';
        style.textContent = `@keyframes ripple-out { to { transform: scale(20); opacity: 0; } }`;
        document.head.appendChild(style);
      }
      logo.style.position = 'relative';
      logo.style.overflow = 'hidden';
      logo.appendChild(ripple);
      setTimeout(() => ripple.remove(), 500);
    });
  }

  // About tags hover
  $$('.about__tag').forEach((tag, i) => {
    tag.addEventListener('mouseenter', () => {
      if (State.gsapReady) {
        gsap.to(tag, { y: -3, duration: 0.2, ease: 'power2.out' });
      }
    });
    tag.addEventListener('mouseleave', () => {
      if (State.gsapReady) {
        gsap.to(tag, { y: 0, duration: 0.3, ease: 'power2.out' });
      }
    });
  });

  // Form focus glow
  $$('.form-input').forEach(input => {
    input.addEventListener('focus', () => {
      const label = input.previousElementSibling;
      if (label?.classList.contains('form-label')) {
        label.style.color = 'var(--accent)';
      }
    });
    input.addEventListener('blur', () => {
      const label = input.previousElementSibling;
      if (label?.classList.contains('form-label')) {
        label.style.color = '';
      }
    });
  });
}

/* ═══════════════════════════════════════════════════════════════
   BOOT SEQUENCE
   ═══════════════════════════════════════════════════════════════ */

function boot() {
  // Block scroll during preload
  document.body.style.overflow = 'hidden';

  // Apply theme immediately to avoid flash
  document.documentElement.setAttribute('data-theme', State.theme);

  // Start preloader
  initPreloader();

  // Mouse tracker (non-blocking)
  initMouseTracker();

  // Init cursor immediately
  initCursor();

  // Init theme toggle
  initTheme();

  // Wait for GSAP, then run everything
  waitForGSAP(() => {
    initNav();
    initSmoothScroll();
    initHeroCanvas();
    initMagnetic();
    initScrollAnimations();
    initSolutionCards();
    initWhyCards();
    initCardGlow();
    initContactForm();
    initBackToTop();
    initPageTransitions();
    initResize();
    initA11y();
    initHeroParallax();
    initMicroInteractions();

    // Init project canvases
    $$('.project-card__canvas').forEach(canvas => initProjectCanvas(canvas));

    // Fallback intersection observer
    initIntersectionObserver();
  });
}

/* ═══════════════════════════════════════════════════════════════
   ENTRY POINT
   ═══════════════════════════════════════════════════════════════ */

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}

// Handle visibility changes (tab switching)
document.addEventListener('visibilitychange', () => {
  if (document.hidden && State.gsapReady) {
    gsap.globalTimeline.pause();
  } else if (State.gsapReady) {
    gsap.globalTimeline.resume();
  }
});
