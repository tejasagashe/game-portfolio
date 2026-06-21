/* =========================================================
   JORDAN VANCE — PORTFOLIO
   Scroll-driven interactions: boot sequence, particle world,
   XP bar / level HUD, parallax, reveals, stat counters,
   achievement toasts, and the contact terminal.
   ========================================================= */

(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------
     1. BOOT LOADER
     --------------------------------------------------------- */
  const loader = document.getElementById('loader');
  const loaderFill = document.getElementById('loaderFill');
  const loaderText = document.getElementById('loaderText');

  function runLoader() {
    document.body.classList.add('is-loading');
    let pct = 0;
    const finish = () => {
      loaderFill.style.width = '100%';
      loaderText.textContent = 'CITY GRID READY // ENTER';
      setTimeout(() => {
        loader.classList.add('is-hidden');
        document.body.classList.remove('is-loading');
      }, 350);
    };

    if (reduceMotion) { finish(); return; }

    const tick = () => {
      pct += Math.random() * 18 + 6;
      if (pct >= 100) { finish(); return; }
      loaderFill.style.width = pct + '%';
      loaderText.textContent = `INITIALIZING CITY GRID... ${Math.floor(pct)}%`;
      setTimeout(tick, 120 + Math.random() * 140);
    };
    setTimeout(tick, 200);
  }
  runLoader();

  /* ---------------------------------------------------------
     2. PARTICLE WORLD (canvas network of drifting nodes)
     --------------------------------------------------------- */
  const canvas = document.getElementById('particleCanvas');
  const ctx = canvas.getContext('2d');
  let particles = [];
  let mouse = { x: null, y: null };
  let vw = 0, vh = 0;

  function resizeCanvas() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    canvas.width = vw * Math.min(devicePixelRatio || 1, 2);
    canvas.height = vh * Math.min(devicePixelRatio || 1, 2);
    canvas.style.width = vw + 'px';
    canvas.style.height = vh + 'px';
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(Math.min(devicePixelRatio || 1, 2), Math.min(devicePixelRatio || 1, 2));
    seedParticles();
  }

  function seedParticles() {
    const count = reduceMotion ? 0 : Math.min(70, Math.floor((vw * vh) / 18000));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * vw,
      y: Math.random() * vh,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      r: Math.random() * 1.6 + 0.6,
    }));
  }

  function stepParticles() {
    ctx.clearRect(0, 0, vw, vh);
    const linkDist = 130;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;

      if (mouse.x !== null) {
        const dx = p.x - mouse.x;
        const dy = p.y - mouse.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 110) {
          const force = (110 - dist) / 110;
          p.x += (dx / dist) * force * 1.6;
          p.y += (dy / dist) * force * 1.6;
        }
      }

      if (p.x < 0) p.x = vw; if (p.x > vw) p.x = 0;
      if (p.y < 0) p.y = vh; if (p.y > vh) p.y = 0;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(43, 245, 255, 0.7)';
      ctx.fill();

      for (let j = i + 1; j < particles.length; j++) {
        const q = particles[j];
        const dx = p.x - q.x, dy = p.y - q.y;
        const dist = Math.hypot(dx, dy);
        if (dist < linkDist) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = `rgba(255, 62, 200, ${0.18 * (1 - dist / linkDist)})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }
    requestAnimationFrame(stepParticles);
  }

  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
  window.addEventListener('mouseleave', () => { mouse.x = null; mouse.y = null; });
  resizeCanvas();
  requestAnimationFrame(stepParticles);

  /* ---------------------------------------------------------
     3. SCROLL ENGINE — XP bar, level label, parallax, rail
     --------------------------------------------------------- */
  const xpFill = document.getElementById('xpFill');
  const hudLevel = document.getElementById('hudLevel');
  const sun = document.querySelector('.world-sun');
  const skylineBack = document.querySelector('.world-skyline--back');
  const skylineFront = document.querySelector('.world-skyline--front');
  const grid = document.querySelector('.world-grid');
  const stars = document.querySelector('.world-stars');
  const screens = Array.from(document.querySelectorAll('.screen'));
  const railDots = Array.from(document.querySelectorAll('[data-rail]'));
  const navLinks = Array.from(document.querySelectorAll('[data-nav]'));
  const timelineFill = document.getElementById('timelineFill');
  const timelineSection = document.getElementById('journey');

  let ticking = false;

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      updateScrollState();
      ticking = false;
    });
  }

  function updateScrollState() {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? Math.min(scrollTop / docHeight, 1) : 0;

    xpFill.style.width = (progress * 100).toFixed(2) + '%';

    if (!reduceMotion) {
      sun.style.transform = `translate(-50%, ${scrollTop * 0.18}px)`;
      skylineBack.style.transform = `translateX(${-(scrollTop * 0.05)}px)`;
      skylineFront.style.transform = `translateX(${-(scrollTop * 0.1)}px)`;
      grid.style.backgroundPosition = `0 ${scrollTop * 0.4}px, ${scrollTop * 0.15}px 0`;
      stars.style.transform = `translateY(${scrollTop * 0.08}px)`;
    }

    let current = screens[0];
    for (const s of screens) {
      const rect = s.getBoundingClientRect();
      if (rect.top <= window.innerHeight * 0.5) current = s;
    }
    const levelLabel = current.dataset.levelLabel || 'LVL 1';
    if (hudLevel.textContent !== levelLabel) hudLevel.textContent = levelLabel;

    railDots.forEach((dot) => {
      dot.classList.toggle('is-active', dot.getAttribute('href') === `#${current.id}`);
    });
    navLinks.forEach((link) => {
      link.classList.toggle('is-active', link.getAttribute('href') === `#${current.id}`);
    });

    if (timelineSection && timelineFill) {
      const r = timelineSection.getBoundingClientRect();
      const total = r.height + window.innerHeight * 0.4;
      const seen = Math.min(Math.max(window.innerHeight * 0.75 - r.top, 0), total);
      timelineFill.style.height = `${Math.min((seen / total) * 100, 100)}%`;
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  updateScrollState();

  /* ---------------------------------------------------------
     4. REVEAL ON SCROLL (IntersectionObserver)
     --------------------------------------------------------- */
  const revealEls = document.querySelectorAll('.reveal');
  const statEls = document.querySelectorAll('.stat');

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });

  revealEls.forEach((el) => revealObserver.observe(el));

  const statObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        animateStat(entry.target);
        statObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.4 });

  statEls.forEach((el) => statObserver.observe(el));

  function animateStat(statEl) {
    const target = parseInt(statEl.dataset.percent, 10) || 0;
    const fill = statEl.querySelector('.stat-fill');
    const num = statEl.querySelector('.stat-num');
    fill.style.width = target + '%';

    if (reduceMotion) { num.textContent = String(target).padStart(2, '0'); return; }

    let current = 0;
    const duration = 900;
    const start = performance.now();
    function step(now) {
      const t = Math.min((now - start) / duration, 1);
      current = Math.floor(t * target);
      num.textContent = String(current).padStart(2, '0');
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ---------------------------------------------------------
     5. HERO GLITCH PULSE
     --------------------------------------------------------- */
  const glitchTitle = document.querySelector('.glitch');
  if (glitchTitle && !reduceMotion) {
    setInterval(() => {
      glitchTitle.classList.add('is-glitching');
      setTimeout(() => glitchTitle.classList.remove('is-glitching'), 180);
    }, 3400);
  }

  /* ---------------------------------------------------------
     6. ACHIEVEMENT TOASTS
     --------------------------------------------------------- */
  const toast = document.getElementById('toast');
  const toastMsg = document.getElementById('toastMsg');
  let toastQueue = [];
  let toastShowing = false;

  function queueAchievement(text) {
    toastQueue.push(text);
    if (!toastShowing) showNextToast();
  }

  function showNextToast() {
    if (toastQueue.length === 0) { toastShowing = false; return; }
    toastShowing = true;
    const text = toastQueue.shift();
    toastMsg.textContent = text;
    toast.classList.add('is-visible');
    setTimeout(() => {
      toast.classList.remove('is-visible');
      setTimeout(showNextToast, 400);
    }, 2600);
  }

  const achievementMap = {
    projects: 'Mission log accessed.',
    journey: 'Run history opened.',
    contact: 'Reached the final level.',
  };
  const firedAchievements = new Set();

  const achievementObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const id = entry.target.id;
      if (entry.isIntersecting && achievementMap[id] && !firedAchievements.has(id)) {
        firedAchievements.add(id);
        queueAchievement(achievementMap[id]);
      }
    });
  }, { threshold: 0.5 });

  Object.keys(achievementMap).forEach((id) => {
    const el = document.getElementById(id);
    if (el) achievementObserver.observe(el);
  });

  /* ---------------------------------------------------------
     7. MOBILE MENU
     --------------------------------------------------------- */
  const burger = document.getElementById('hudBurger');
  const mobileMenu = document.getElementById('mobileMenu');

  burger.addEventListener('click', () => {
    const open = mobileMenu.classList.toggle('is-open');
    burger.setAttribute('aria-expanded', String(open));
  });
  mobileMenu.querySelectorAll('a').forEach((a) => {
    a.addEventListener('click', () => {
      mobileMenu.classList.remove('is-open');
      burger.setAttribute('aria-expanded', 'false');
    });
  });

  /* ---------------------------------------------------------
     8. CONTACT TERMINAL — fake submit with validation
     --------------------------------------------------------- */
  const form = document.getElementById('contactForm');
  const formNote = document.getElementById('formNote');
  const submitLabel = document.getElementById('submitLabel');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('cName').value.trim();
    const email = document.getElementById('cEmail').value.trim();
    const message = document.getElementById('cMessage').value.trim();
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (!name || !emailOk || !message) {
      formNote.textContent = '> error: fill all fields with a valid email_';
      formNote.className = 'terminal-note is-error';
      return;
    }

    // NOTE: no backend wired up — replace this block with a real fetch()
    // call to your form handler / API endpoint of choice.
    submitLabel.textContent = 'SENDING...';
    formNote.textContent = '> transmitting packet_';
    formNote.className = 'terminal-note';

    setTimeout(() => {
      submitLabel.textContent = 'SEND TRANSMISSION';
      formNote.textContent = `> transmission received. thanks, ${name}_`;
      formNote.className = 'terminal-note is-success';
      form.reset();
      queueAchievement('Transmission sent successfully.');
    }, 900);
  });

  /* ---------------------------------------------------------
     9. FOOTER YEAR
     --------------------------------------------------------- */
  document.getElementById('year').textContent = new Date().getFullYear();

})();
