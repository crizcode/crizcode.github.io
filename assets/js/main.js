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
const backTop = document.querySelector('.back-top');

function updateNavigation() {
  backTop?.toggleAttribute('data-visible', hero && hero.getBoundingClientRect().bottom <= (siteHeader?.offsetHeight ?? 0));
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
        if (!reducedMotion.matches) entry.target.classList.add('is-revealed');
        observer.unobserve(entry.target);
      });
    });
    document.querySelectorAll('.hero__grid > *, .section h2, .service, .about__steps li, .stack__group, .project, .trust-card, .faq-item, .contact__channel, .quote-form').forEach((item) => reveal.observe(item));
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

const stats = document.querySelector('.portfolio-stats');
if (stats && !reducedMotion.matches && 'IntersectionObserver' in window) {
  const countObserver = new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();

    const values = [...stats.querySelectorAll('dd')].map((element) => ({
      element, total: Number.parseInt(element.textContent, 10), suffix: element.textContent.slice(-1)
    }));
    const start = performance.now();

    function count(now) {
      const progress = reducedMotion.matches ? 1 : Math.min((now - start) / 850, 1);
      const eased = 1 - (1 - progress) ** 3;
      values.forEach(({ element, total, suffix }) => {
        element.textContent = Math.round(total * eased) + suffix;
      });
      if (progress < 1) requestAnimationFrame(count);
    }
    requestAnimationFrame(count);
  }, { threshold: .45 });
  countObserver.observe(stats);
}

const techStrip = document.querySelector('.tech-strip');
const techTrack = techStrip?.querySelector('.tech-strip__track');

if (techTrack?.firstElementChild) {
  const duplicate = techTrack.firstElementChild.cloneNode(true);
  duplicate.classList.add('tech-strip__copy');
  duplicate.setAttribute('aria-hidden', 'true');
  techTrack.append(duplicate);

  const syncTechStrip = () => {
    techStrip.toggleAttribute('data-loop', !reducedMotion.matches);
    if (reducedMotion.matches) techStrip.removeAttribute('tabindex');
    else techStrip.tabIndex = 0;
  };

  syncTechStrip();
  reducedMotion.addEventListener('change', syncTechStrip);
}
if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  document.querySelectorAll('.stack__group').forEach((card) => {
    card.addEventListener('pointermove', (event) => {
      if (reducedMotion.matches) return;
      const bounds = card.getBoundingClientRect();
      card.style.setProperty('--light-x', (event.clientX - bounds.left) + 'px');
      card.style.setProperty('--light-y', (event.clientY - bounds.top) + 'px');
    });
  });
}

const quoteForm = document.getElementById('quote-form');
const quoteDraft = document.getElementById('quote-draft');
const quoteStatus = document.querySelector('[data-quote-status]');

const quoteFields = quoteForm?.querySelector('.quote-form__fields');
const quoteReady = document.getElementById('quote-ready-title');
const draftPanel = quoteForm?.querySelector('.quote-form__draft');
const quoteRestart = quoteForm?.querySelector('[data-quote-restart]');

if (quoteForm && quoteDraft && quoteStatus && quoteFields && quoteReady && draftPanel && quoteRestart) {
  const fields = [...quoteForm.querySelectorAll('[data-required-message]')];

  function readField(field) {
    return field.value.replace(/\r\n?/g, '\n')
      .replace(field.name === 'message' ? /[\x00-\x08\x0b-\x1f\x7f]/g : /[\x00-\x1f\x7f]/g, ' ')
      .trim();
  }

  function validateField(field) {
    const value = readField(field);
    let message = '';
    if (!value) message = field.dataset.requiredMessage;
    else if (field.validity.typeMismatch) message = 'Ingresa un correo válido, por ejemplo, nombre@dominio.com.';
    else if (field.maxLength > 0 && value.length > field.maxLength) {
      message = 'Usa como máximo ' + field.maxLength + ' caracteres.';
    }

    const hint = document.getElementById(field.getAttribute('aria-describedby'));
    hint.textContent = message;
    hint.hidden = !message;
    if (message) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
    return !message;
  }

  function clearDraft() {
    quoteFields.hidden = false;
    draftPanel.hidden = true;
    quoteDraft.removeAttribute('href');
    quoteStatus.textContent = '';
    quoteStatus.removeAttribute('data-state');
  }

  quoteForm.noValidate = true;
  quoteForm.hidden = false;
  quoteForm.addEventListener('submit', (event) => {
    event.preventDefault();
    clearDraft();

    const invalid = fields.filter((field) => !validateField(field));
    if (invalid.length) {
      quoteStatus.dataset.state = 'error';
      quoteStatus.textContent = 'Revisa los campos marcados para preparar el borrador.';
      invalid[0].focus();
      return;
    }

    const values = Object.fromEntries(fields.map((field) => [field.name, readField(field)]));
    const body = [
      'Hola, Cristian. Quisiera cotizar un proyecto.',
      '',
      'Nombre: ' + values.name,
      'Correo: ' + values.email,
      'Tipo de proyecto: ' + values.type,
      '',
      values.message
    ].join('\n');
    // Form values belong only in the encoded plain-text body.
    quoteDraft.href = 'mailto:crizcode09@gmail.com?subject=Cotizaci%C3%B3n%20web&body=' + encodeURIComponent(body);
    quoteFields.hidden = true;
    draftPanel.hidden = false;
    quoteReady.focus();
  });
  quoteRestart.addEventListener('click', () => {
    quoteForm.reset();
    clearDraft();
    fields[0]?.focus();
  });
  quoteForm.addEventListener('input', (event) => {
    clearDraft();
    if (fields.includes(event.target) && event.target.hasAttribute('aria-invalid')) validateField(event.target);
  });
}
