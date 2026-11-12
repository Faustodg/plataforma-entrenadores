/* ======================================================
   AGUSTÍN FIT — PREMIUM JAVASCRIPT
   ====================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initCursor();
  initScrollProgress();
  initNavbar();
  initMobileMenu();
  initParallax();
  initScrollReveal();
  initCounters();
  initFAQ();
  initContactForm();
  initLoginModal();
  initSmoothScroll();
});

/* ======================================================
   1. CUSTOM CURSOR
   ====================================================== */
function initCursor() {
  const dot  = document.getElementById('cursorDot');
  const ring = document.getElementById('cursorRing');
  if (!dot || !ring) return;

  let mx = 0, my = 0, rx = 0, ry = 0;

  document.addEventListener('mousemove', (e) => {
    mx = e.clientX; my = e.clientY;
    dot.style.left  = mx + 'px';
    dot.style.top   = my + 'px';
  });

  function animateRing() {
    rx += (mx - rx) * 0.14;
    ry += (my - ry) * 0.14;
    ring.style.left = rx + 'px';
    ring.style.top  = ry + 'px';
    requestAnimationFrame(animateRing);
  }
  animateRing();

  // Hover ring expand
  const hoverEls = document.querySelectorAll('a, button, .btn, .social-btn, .service-card, .testi-card, .gallery__item, .ba-card');
  hoverEls.forEach(el => {
    el.addEventListener('mouseenter', () => ring.classList.add('hovering'));
    el.addEventListener('mouseleave', () => ring.classList.remove('hovering'));
  });
}

/* ======================================================
   2. SCROLL PROGRESS BAR
   ====================================================== */
function initScrollProgress() {
  const bar = document.getElementById('scrollProgress');
  if (!bar) return;
  const update = () => {
    const { scrollY, scrollHeight, innerHeight } = window;
    const pct = scrollY / (scrollHeight - innerHeight) * 100;
    bar.style.width = pct + '%';
  };
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  update();
}

/* ======================================================
   3. NAVBAR
   ====================================================== */
function initNavbar() {
  const navbar = document.getElementById('navbar');
  if (!navbar) return;

  const onScroll = () => {
    navbar.classList.toggle('is-scrolled', window.scrollY > 40);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

/* ======================================================
   4. MOBILE MENU
   ====================================================== */
function initMobileMenu() {
  const btn       = document.getElementById('hamburgerBtn');
  const drawer    = document.getElementById('navMobile');
  const overlay   = document.getElementById('navOverlay');
  const closeMenu = () => {
    drawer?.classList.remove('open');
    overlay?.classList.remove('open');
    btn?.classList.remove('active');
    btn?.setAttribute('aria-expanded', 'false');
  };
  const openMenu  = () => {
    drawer?.classList.add('open');
    overlay?.classList.add('open');
    btn?.classList.add('active');
    btn?.setAttribute('aria-expanded', 'true');
  };

  if (btn) btn.addEventListener('click', () => drawer.classList.contains('open') ? closeMenu() : openMenu());
  if (overlay) overlay.addEventListener('click', closeMenu);

  document.querySelectorAll('[data-mobile-link]').forEach(link => {
    link.addEventListener('click', closeMenu);
  });

  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
}

/* ======================================================
   5. PARALLAX DIVIDER
   ====================================================== */
function initParallax() {
  const bg = document.querySelector('.parallax-divider__bg');
  if (!bg) return;
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(() => {
        const off = window.pageYOffset * 0.18;
        bg.style.setProperty('--scroll-offset', off + 'px');
        ticking = false;
      });
      ticking = true;
    }
  }, { passive: true });
}

/* ======================================================
   6. SCROLL REVEAL ANIMATIONS
   ====================================================== */
function initScrollReveal() {
  const els = document.querySelectorAll('.reveal, .reveal-left, .reveal-right, .reveal-scale');
  if (!els.length) return;

  const obs = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
      if (!entry.isIntersecting) return;
      // Stagger delay based on element position among siblings
      const sibs  = [...entry.target.parentElement.querySelectorAll('.reveal, .reveal-left, .reveal-right, .reveal-scale')];
      const idx   = sibs.indexOf(entry.target);
      const delay = Math.min(idx * 80, 360);
      setTimeout(() => entry.target.classList.add('visible'), delay);
      obs.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  els.forEach(el => obs.observe(el));
}

/* ======================================================
   7. ANIMATED COUNTERS
   ====================================================== */
function initCounters() {
  const counters = document.querySelectorAll('[data-count]');
  if (!counters.length) return;

  const obs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el   = entry.target;
      const raw  = el.getAttribute('data-count');
      const num  = parseInt(raw, 10);
      const sup  = el.querySelector('sup');
      const dur  = 2200;
      const t0   = performance.now();

      const animate = (now) => {
        const progress  = Math.min((now - t0) / dur, 1);
        const ease      = 1 - Math.pow(1 - progress, 4);   // easeOutQuart
        const current   = Math.floor(num * ease);
        el.innerHTML    = current.toLocaleString('es-AR') + (sup ? '<sup>' + sup.textContent + '</sup>' : '');
        if (progress < 1) requestAnimationFrame(animate);
      };
      requestAnimationFrame(animate);
      obs.unobserve(el);
    });
  }, { threshold: 0.5 });

  counters.forEach(el => obs.observe(el));
}

/* ======================================================
   8. FAQ ACCORDION
   ====================================================== */
function initFAQ() {
  const items = document.querySelectorAll('.faq-item');
  items.forEach(item => {
    const btn = item.querySelector('.faq-q');
    if (!btn) return;

    btn.addEventListener('click', () => {
      const isOpen = item.classList.contains('active');
      // Close all
      items.forEach(i => i.classList.remove('active'));
      // Open clicked (unless it was already open — keep item focused on close)
      if (!isOpen) item.classList.add('active');
    });
  });
}

/* ======================================================
   9. CONTACT FORM
   ====================================================== */
function initContactForm() {
  const form      = document.getElementById('contactForm');
  const submitBtn = document.getElementById('submitBtn');
  const successEl = document.getElementById('formSuccess');
  if (!form) return;

  // Real-time validation
  form.querySelectorAll('.form-input, .form-textarea').forEach(input => {
    input.addEventListener('blur', () => validateField(input));
    input.addEventListener('input',  () => {
      input.style.borderColor = '';
      const err = input.parentElement.querySelector('.form-error-msg');
      if (err) err.classList.remove('show');
    });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    let valid = true;
    const nameInput  = form.querySelector('#name');
    const emailInput = form.querySelector('#email');

    if (!validateField(nameInput))  valid = false;
    if (!validateField(emailInput)) valid = false;

    if (!valid) return;

    // Loading state
    submitBtn.classList.add('is-loading');
    submitBtn.disabled = true;

    setTimeout(() => {
      form.reset();
      submitBtn.classList.remove('is-loading');
      submitBtn.disabled = false;
      successEl.classList.add('show');
      setTimeout(() => successEl.classList.remove('show'), 5000);
    }, 1800);
  });

  function validateField(input) {
    const val    = input.value.trim();
    const isReq  = input.hasAttribute('required');
    const isEmail= input.type === 'email';
    let   valid  = true;

    if (isReq && !val) valid = false;
    if (isEmail && val && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) valid = false;

    const errEl = input.parentElement.querySelector('.form-error-msg');
    if (!valid) {
      input.style.borderColor = 'var(--error)';
      if (errEl) { errEl.textContent = messageFor(input); errEl.classList.add('show'); }
    } else {
      input.style.borderColor = '';
      if (errEl) errEl.classList.remove('show');
    }
    return valid;
  }
}

function messageFor(input) {
  if (input.type === 'email')     return 'Ingresá un email válido';
  if (input.id === 'name')        return 'El nombre es obligatorio';
  return 'Este campo es obligatorio';
}

/* ======================================================
   10. LOGIN MODAL
   ====================================================== */
async function hashPassword(password) {
  const enc   = new TextEncoder();
  const buf   = await crypto.subtle.digest('SHA-256', enc.encode(password));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

const HASHED_PASSWORD = '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9';

function initLoginModal() {
  const adminBtn  = document.getElementById('adminBtn');
  const panel     = document.getElementById('modalPanel');
  const overlay   = document.getElementById('loginModal');
  const closeBtn  = document.getElementById('closeModal');
  const form      = document.getElementById('loginForm');

  function open()  { panel.classList.add('active'); overlay.classList.add('active'); overlay.setAttribute('aria-hidden','false'); }
  function close() { panel.classList.remove('active'); overlay.classList.remove('active'); overlay.setAttribute('aria-hidden','true'); }

  adminBtn?.addEventListener('click', open);
  closeBtn?.addEventListener('click', close);
  overlay?.addEventListener('click', close);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel.classList.contains('active')) close(); });

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const passInput = document.getElementById('adminPass');
    const btn       = document.getElementById('loginSubmitBtn');
    const errEl     = document.getElementById('loginError');
    const pwd       = passInput?.value;
    if (!pwd) return showLoginErr('Ingresá la contraseña');

    btn.disabled  = true;
    btn.querySelector('span').textContent = 'Verificando…';
    btn.classList.add('is-loading');

    const hash  = await hashPassword(pwd);
    btn.disabled = false;
    btn.querySelector('span').textContent = 'Iniciar Sesión';
    btn.classList.remove('is-loading');

    if (hash === HASHED_PASSWORD) {
      close();
      window.location.href = 'admin.html';
    } else {
      showLoginErr('Contraseña incorrecta');
      passInput.value = '';
      passInput.focus();
    }
  });

  function showLoginErr(msg) {
    const errEl = document.getElementById('loginError');
    errEl.textContent = msg;
    errEl.classList.add('show');
    setTimeout(() => errEl.classList.remove('show'), 4000);
  }
}

/* ======================================================
   11. SMOOTH SCROLL (anchor links)
   ====================================================== */
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (href === '#') return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
}

/* ======================================================
   12. FALLBACK — register SW if present
   ====================================================== */
if ('serviceWorker' in navigator) {
  fetch('sw.js', { method: 'HEAD' })
    .then(r => { if (r.ok) navigator.serviceWorker.register('sw.js').catch(console.warn); })
    .catch(() => {});
}
