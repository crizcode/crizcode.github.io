'use strict';

const root = document.documentElement;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const themeButton = document.querySelector('.theme');
const themeColor = document.querySelector('meta[name="theme-color"]');

function updateTheme(theme) {
  if (theme) root.dataset.theme = theme;
  const dark = root.dataset.theme !== 'light';
  themeButton?.setAttribute('aria-pressed', String(dark));
  themeColor?.setAttribute('content', dark ? '#0a0d09' : '#f5f7f0');
}

let savedTheme;
try {
  savedTheme = localStorage.getItem('crizcode-theme');
} catch {
  // El navegador puede bloquear el almacenamiento en archivos locales.
}
updateTheme(['light', 'dark'].includes(savedTheme) ? savedTheme : null);
if (themeButton) {
  themeButton.hidden = false;
  themeButton.addEventListener('click', () => {
    const theme = themeButton.getAttribute('aria-pressed') === 'true' ? 'light' : 'dark';
    updateTheme(theme);
    try {
      localStorage.setItem('crizcode-theme', theme);
    } catch {
      // El tema sigue activo mientras esté abierta la página.
    }
  });
}

const nav = document.querySelector('.nav');
const menuButton = document.querySelector('.nav__toggle');
const navList = document.querySelector('.nav__links');
const navLinks = [...document.querySelectorAll('.nav__links a')];
const desktop = window.matchMedia('(min-width: 48rem)');

if (nav && menuButton && navList) {
  const setMenu = (open) => {
    menuButton.setAttribute('aria-expanded', String(open));
    navList.hidden = !desktop.matches && !open;
  };
  const syncMenu = () => {
    const focusWasOnButton = document.activeElement === menuButton;
    const focusWasInList = navList.contains(document.activeElement);
    menuButton.hidden = desktop.matches;
    setMenu(false);
    if (desktop.matches && focusWasOnButton) navLinks[0]?.focus();
    if (!desktop.matches && focusWasInList) menuButton.focus();
  };

  nav.classList.add('nav--ready');
  syncMenu();
  desktop.addEventListener('change', syncMenu);
  menuButton.addEventListener('click', () => setMenu(navList.hidden));
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || menuButton.getAttribute('aria-expanded') !== 'true') return;
    setMenu(false);
    menuButton.focus();
  });
  document.addEventListener('click', (event) => {
    if (!nav.contains(event.target)) setMenu(false);
  });
  navLinks.forEach((link) => {
    link.addEventListener('click', () => setMenu(false));
  });
}

const sections = navLinks.map((link) => document.getElementById(link.hash.slice(1))).filter(Boolean);

const mobileQuote = document.querySelector('.header__quote');
const siteHeader = mobileQuote?.closest('.header');
const hero = document.getElementById('inicio');
const contact = document.getElementById('contacto');

const scrollProgress = document.querySelector('.scroll-progress');

function updateNavigation() {
  if (scrollProgress) {
    const range = root.scrollHeight - window.innerHeight;
    const progress = range > 0 ? Math.min(1, Math.max(0, window.scrollY / range)) : 0;
    scrollProgress.style.transform = `scaleX(${progress})`;
  }
  if (mobileQuote && siteHeader && hero && contact) {
    // Keep the threshold aligned with the gap above anchor targets.
    const anchorOffset = parseFloat(getComputedStyle(hero).scrollMarginTop) || 0;
    const top = Math.max(siteHeader.getBoundingClientRect().bottom, anchorOffset);
    const showQuote = !desktop.matches &&
      Math.ceil(hero.getBoundingClientRect().bottom) <= Math.ceil(top) &&
      contact.getBoundingClientRect().top >= window.innerHeight;
    mobileQuote.toggleAttribute('data-visible', showQuote);
  }

  if (!sections.length) return;
  const marker = Math.max(85, window.innerHeight * .35);
  const atBottom = window.scrollY > 0 &&
    Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight - 2;
  const active = atBottom
    ? sections.at(-1)
    : sections.findLast((section) => section.getBoundingClientRect().top <= marker) ?? sections[0];

  navLinks.forEach((link) => {
    if (link.hash === '#' + active.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

if (sections.length) {
  let frame;
  const scheduleUpdate = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = undefined;
      updateNavigation();
    });
  };
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate);
  window.addEventListener('hashchange', scheduleUpdate);
  updateNavigation();

  if ('IntersectionObserver' in window) {
    const visibility = new IntersectionObserver(scheduleUpdate);
    sections.forEach((section) => visibility.observe(section));

    const reveal = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        if (!reducedMotion.matches) entry.target.classList.add('section--entered');
        observer.unobserve(entry.target);
      });
    });
    document.querySelectorAll('.section').forEach((section) => reveal.observe(section));
  }
}

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    if ('scrollBehavior' in root.style || reducedMotion.matches || !window.requestAnimationFrame) return;

    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    const start = window.scrollY;
    const distance = target.getBoundingClientRect().top - (parseFloat(getComputedStyle(target).scrollMarginTop) || 80);
    const startedAt = performance.now();
    function scroll(now) {
      const progress = Math.min((now - startedAt) / 300, 1);
      window.scrollTo(0, start + distance * (1 - (1 - progress) ** 3));
      if (progress < 1) requestAnimationFrame(scroll);
    }
    requestAnimationFrame(scroll);
  });
});

const year = document.querySelector('[data-year]');
if (year) year.textContent = new Date().getFullYear();

const copyStatus = document.querySelector('[data-copy-status]');

if (copyStatus && navigator.clipboard?.writeText) {
  document.querySelectorAll('[data-copy-text]').forEach((button) => {
    const source = document.getElementById(button.dataset.copyText);
    if (!source) return;

    button.hidden = false;
    button.addEventListener('click', async () => {
      copyStatus.textContent = '';
      try {
        await navigator.clipboard.writeText(source.textContent.trim());
        copyStatus.textContent = 'Copiado al portapapeles.';
      } catch {
        copyStatus.textContent = 'Puedes seleccionar el texto y copiarlo manualmente.';
      }
    });
  });
}

const quoteForm = document.getElementById('quote-form');
const quoteDraft = document.getElementById('quote-draft');
const contactEmail = document.getElementById('contact-email');

if (quoteForm && quoteDraft && contactEmail) {
  const draftPanel = quoteDraft.parentElement;
  quoteForm.hidden = false;
  quoteForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const fields = new FormData(quoteForm);
    const subject = encodeURIComponent('Cotización: ' + fields.get('type'));
    const body = encodeURIComponent(
      'Hola, Cristian. Quisiera cotizar un proyecto.\n\n' +
      'Nombre: ' + fields.get('name').trim() + '\n' +
      'Correo: ' + fields.get('email').trim() + '\n' +
      'Tipo de proyecto: ' + fields.get('type') + '\n\n' +
      fields.get('message').trim()
    );
    quoteDraft.href = contactEmail.href + '?subject=' + subject + '&body=' + body;
    draftPanel.hidden = false;
    quoteDraft.focus();
  });
  quoteForm.addEventListener('input', () => {
    draftPanel.hidden = true;
    quoteDraft.removeAttribute('href');
  });
}
