(() => {
  'use strict';

  const THEME_KEY = 'recm0708-theme';
  const LANG_KEY = 'recm0708-lang';
  const FOCUS_KEY = 'recm0708-focus-mode';
  const LEGAL_KEY = 'recm0708-legal-notice-v2';
  const LEGACY_LEGAL_KEYS = ['recm0708-legal-notice-v1'];
  const root = document.documentElement;
  let lastUpdatedDate = null;

  function storageGet(key){
    try{
      return localStorage.getItem(key);
    } catch(error){
      return null;
    }
  }

  function storageSet(key, value){
    try{
      localStorage.setItem(key, value);
      return true;
    } catch(error){
      return false;
    }
  }

  function storageRemove(key){
    try{
      localStorage.removeItem(key);
      return true;
    } catch(error){
      return false;
    }
  }

  function systemTheme(){
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }

  function updateMobileMenuButton(open = false){
    const btn = document.querySelector('[data-menu-toggle]');
    if(!btn) return;
    const lang = root.lang === 'en' ? 'en' : 'es';
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label',
      open
        ? (lang === 'es' ? 'Cerrar menú' : 'Close menu')
        : (lang === 'es' ? 'Abrir menú' : 'Open menu')
    );
  }

  function closeMobileMenu({restoreFocus = false} = {}){
    const menu = document.querySelector('[data-mobile-nav]');
    const btn = document.querySelector('[data-menu-toggle]');
    if(!menu || !btn) return;
    menu.classList.remove('open');
    updateMobileMenuButton(false);
    if(restoreFocus) btn.focus({preventScroll:true});
  }

  function applyTheme(theme, persist = false){
    root.dataset.theme = theme;
    document.querySelectorAll('meta[name="theme-color"]').forEach(meta => {
      meta.setAttribute('content', theme === 'dark' ? '#091017' : '#f6f8fb');
    });
    if(persist) storageSet(THEME_KEY, theme);
    document.querySelectorAll('[data-theme-icon]').forEach(icon => {
      icon.className = theme === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
    });
    document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
      const lang = root.lang === 'en' ? 'en' : 'es';
      btn.setAttribute('aria-label', theme === 'dark' ? (lang === 'es' ? 'Cambiar a tema claro' : 'Switch to light theme') : (lang === 'es' ? 'Cambiar a tema oscuro' : 'Switch to dark theme'));
    });
  }

  function applyFocusMode(mode, persist = false){
    const normalized = mode === 'enhanced' ? 'enhanced' : 'auto';
    root.dataset.focusMode = normalized;
    if(persist) storageSet(FOCUS_KEY, normalized);
    document.querySelectorAll('[data-focus-toggle]').forEach(btn => {
      const en = root.lang === 'en';
      const enhanced = normalized === 'enhanced';
      const label = en
        ? (enhanced ? 'Use automatic keyboard focus' : 'Enable enhanced keyboard focus')
        : (enhanced ? 'Usar foco de teclado automático' : 'Activar foco de teclado reforzado');
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
      btn.setAttribute('aria-pressed', String(enhanced));
    });
  }


  function syncLocalizedContactLinks(lang){
    document.querySelectorAll('[data-contact-href-es][data-contact-href-en]').forEach(link => {
      const nextHref = lang === 'en' ? link.dataset.contactHrefEn : link.dataset.contactHrefEs;
      if(nextHref) link.setAttribute('href', nextHref);
    });
  }

  function applyLanguage(lang, persist = true){
    root.lang = lang;
    if(persist) storageSet(LANG_KEY, lang);

    document.querySelectorAll('[data-lang]').forEach(el => {
      el.hidden = el.dataset.lang !== lang;
    });

    syncLocalizedContactLinks(lang);

    document.querySelectorAll('[data-lang-toggle]').forEach(btn => {
      btn.textContent = lang === 'es' ? 'ES / EN' : 'EN / ES';
      btn.setAttribute('aria-label', lang === 'es' ? 'Cambiar idioma a inglés' : 'Switch language to Spanish');
    });

    updateMobileMenuButton(!!document.querySelector('[data-mobile-nav].open'));

    const pageTitle = lang === 'en' ? document.body?.dataset.titleEn : document.body?.dataset.titleEs;
    if(pageTitle) document.title = pageTitle;

    if(lastUpdatedDate) renderLastUpdated();

    requestAnimationFrame(() => {
      document.querySelectorAll(`.localized-page[data-lang="${lang}"] .reveal`).forEach(el => el.classList.add('visible'));
    });

    applyTheme(root.dataset.theme || systemTheme(), false);
    applyFocusMode(root.dataset.focusMode || 'auto', false);
    syncLocalizedAriaLabels(lang);
    syncLegalNoticeLanguage(lang);
  }

  function syncLocalizedAriaLabels(lang){
    const brand = document.querySelector('.brand[aria-label]');
    if(brand) brand.setAttribute('aria-label', lang === 'en' ? 'Home' : 'Inicio');
    document.querySelectorAll('nav.main-nav[aria-label]').forEach(nav => {
      if(document.body.classList.contains('cv-page')){
        nav.setAttribute('aria-label', lang === 'en' ? 'Résumé navigation' : 'Navegación de currículo');
      } else if(document.body.classList.contains('legal-page')){
        nav.setAttribute('aria-label', lang === 'en' ? 'Legal navigation' : 'Navegación legal');
      } else {
        nav.setAttribute('aria-label', lang === 'en' ? 'Main navigation' : 'Navegación principal');
      }
    });
    const mobileNav = document.querySelector('#mobile-site-nav[aria-label]');
    if(mobileNav) mobileNav.setAttribute('aria-label', lang === 'en' ? 'Mobile navigation' : 'Navegación móvil');
  }

  function updateCopyrightYear(){
    const currentYear = String(new Date().getFullYear());
    document.querySelectorAll('.footer-meta > div:first-child').forEach(el => {
      if(el.firstChild && el.firstChild.nodeType === Node.TEXT_NODE){
        el.firstChild.textContent = el.firstChild.textContent.replace(/©\s*\d{4}/, `© ${currentYear}`);
      }
    });
  }


  function renderLastUpdated(){
    const el = document.querySelector('[data-last-updated]');
    if(!el || !lastUpdatedDate) return;
    const lang = root.lang === 'en' ? 'en' : 'es';
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone:'America/Panama',
      year:'numeric',
      month:'2-digit',
      day:'2-digit'
    }).formatToParts(lastUpdatedDate);
    const dateParts = Object.fromEntries(
      parts.filter(part => part.type !== 'literal').map(part => [part.type, part.value])
    );
    const monthIndex = Number(dateParts.month) - 1;
    const day = Number(dateParts.day);
    const monthsEs = ['ene','feb','mar','abr','may','jun','jul','ago','sept','oct','nov','dic'];
    const monthsEn = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    el.textContent = lang === 'en'
      ? `Updated: ${monthsEn[monthIndex]} ${day}, ${dateParts.year}`
      : `Actualizado: ${day} ${monthsEs[monthIndex]} ${dateParts.year}`;
  }

  async function setupLastUpdated(){
    const host = document.querySelector('.footer-meta');
    if(!host) return;

    let el = host.querySelector('[data-last-updated]');
    if(!el){
      el = document.createElement('div');
      el.className = 'footer-updated';
      el.dataset.lastUpdated = '';
      host.insertBefore(el, host.querySelector('.footer-legal'));
    }

    try{
      const response = await fetch('https://api.github.com/repos/recm0708/recm0708.github.io/commits/main', {
        headers:{'Accept':'application/vnd.github+json'}
      });
      if(!response.ok) throw new Error('GitHub API unavailable');
      const data = await response.json();
      const stamp = data?.commit?.committer?.date || data?.commit?.author?.date;
      if(!stamp) throw new Error('Commit timestamp unavailable');
      lastUpdatedDate = new Date(stamp);
    } catch(error){
      const fallback = new Date(document.lastModified);
      if(!Number.isNaN(fallback.getTime())) lastUpdatedDate = fallback;
    }

    if(lastUpdatedDate) renderLastUpdated();
    else el.hidden = true;
  }

  function legalNoticeMarkup(lang){
    const termsHref = '/legal/terminos/';
    const privacyHref = '/legal/privacidad/';
    if(lang === 'en'){
      return `<div class="legal-notice-banner__body">
        <p>This site uses local browser storage only for functional preferences (language, theme, and keyboard focus). See the <a href="${termsHref}">Terms of Use</a> and <a href="${privacyHref}">Privacy Policy</a>.</p>
      </div>
      <div class="legal-notice-banner__actions">
        <button class="btn primary" type="button" data-legal-ack>Got it</button>
      </div>`;
    }
    return `<div class="legal-notice-banner__body">
      <p>Este sitio usa almacenamiento local del navegador solo para preferencias funcionales (idioma, tema y foco de teclado). Consulta los <a href="${termsHref}">Términos de uso</a> y la <a href="${privacyHref}">Política de privacidad</a>.</p>
    </div>
    <div class="legal-notice-banner__actions">
      <button class="btn primary" type="button" data-legal-ack>Entendido</button>
    </div>`;
  }

  function syncLegalNoticeLanguage(lang){
    const banner = document.querySelector('[data-legal-banner]');
    if(!banner) return;
    banner.setAttribute('aria-label', lang === 'en' ? 'Site notice' : 'Aviso del sitio');
    banner.innerHTML = legalNoticeMarkup(lang);
  }

  function setupLegalNotice(){
    if(location.pathname.startsWith('/legal/')) return;
    if(storageGet(LEGAL_KEY) === 'acknowledged') return;

    const lang = root.lang === 'en' ? 'en' : 'es';
    const banner = document.createElement('aside');
    banner.className = 'legal-notice-banner';
    banner.dataset.legalBanner = '';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', lang === 'en' ? 'Site notice' : 'Aviso del sitio');
    banner.innerHTML = legalNoticeMarkup(lang);
    document.body.appendChild(banner);
  }

  applyTheme(storageGet(THEME_KEY) || systemTheme(), false);
  applyFocusMode(storageGet(FOCUS_KEY) || 'auto', false);

  const defaultLang = document.body?.dataset.defaultLang || root.lang || 'es';
  const canSwitchLanguage = !!document.querySelector('[data-lang-toggle]');
  const initialLang = canSwitchLanguage ? (storageGet(LANG_KEY) || defaultLang) : defaultLang;
  applyLanguage(initialLang, false);
  updateCopyrightYear();
  setupLegalNotice();
  setupLastUpdated();

  document.addEventListener('click', e => {
    const legalAckBtn = e.target.closest('[data-legal-ack]');
    if(legalAckBtn){
      storageSet(LEGAL_KEY, 'acknowledged');
      LEGACY_LEGAL_KEYS.forEach(key => storageRemove(key));
      document.querySelector('[data-legal-banner]')?.remove();
      return;
    }

    const printBtn = e.target.closest('[data-print-cv]');
    if(printBtn){
      window.print();
      return;
    }

    const resetBtn = e.target.closest('[data-reset-preferences]');
    if(resetBtn){
      [THEME_KEY, LANG_KEY, FOCUS_KEY, LEGAL_KEY, ...LEGACY_LEGAL_KEYS].forEach(key => storageRemove(key));
      window.location.assign('/');
      return;
    }

    const focusBtn = e.target.closest('[data-focus-toggle]');
    if(focusBtn){
      applyFocusMode(root.dataset.focusMode === 'enhanced' ? 'auto' : 'enhanced', true);
      return;
    }

    const themeBtn = e.target.closest('[data-theme-toggle]');
    if(themeBtn){
      applyTheme(root.dataset.theme === 'dark' ? 'light' : 'dark', true);
      return;
    }

    const langBtn = e.target.closest('[data-lang-toggle]');
    if(langBtn){
      applyLanguage(root.lang === 'es' ? 'en' : 'es', true);
      return;
    }

    const menuBtn = e.target.closest('[data-menu-toggle]');
    if(menuBtn){
      const menu = document.querySelector('[data-mobile-nav]');
      if(menu){
        const open = menu.classList.toggle('open');
        updateMobileMenuButton(open);
        if(open && e.detail === 0){
          requestAnimationFrame(() => menu.querySelector('a[href]')?.focus());
        }
      }
      return;
    }

    const mobileNavLink = e.target.closest('[data-mobile-nav] a');
    if(mobileNavLink){
      const href = mobileNavLink.getAttribute('href') || '';
      closeMobileMenu();
      if(href.startsWith('#')){
        const target = document.querySelector(href);
        if(target instanceof HTMLElement){
          if(!target.hasAttribute('tabindex')) target.setAttribute('tabindex','-1');
          requestAnimationFrame(() => target.focus({preventScroll:true}));
        }
      }
      return;
    }

    const mobileMenu = document.querySelector('[data-mobile-nav].open');
    if(mobileMenu && !e.target.closest('[data-mobile-nav]')){
      closeMobileMenu();
    }
  });

  document.addEventListener('keydown', e => {
    if(e.key === 'Escape' && document.querySelector('[data-mobile-nav].open')){
      e.preventDefault();
      closeMobileMenu({restoreFocus:true});
    }
  });

  const progress = document.querySelector('.scroll-progress');
  const backToTop = document.querySelector('.footer-top');
  const footer = document.querySelector('.site-footer');
  const updateScrollUI = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if(progress) progress.style.width = `${max > 0 ? (window.scrollY / max) * 100 : 0}%`;
    if(backToTop){
      const footerOverlap = footer ? Math.max(0, window.innerHeight - footer.getBoundingClientRect().top) : 0;
      backToTop.style.setProperty('--footer-overlap', `${Math.ceil(footerOverlap)}px`);
      const visible = window.scrollY > Math.max(520, window.innerHeight * .75);
      backToTop.classList.toggle('is-visible', visible);
      backToTop.tabIndex = visible ? 0 : -1;
    }
  };
  updateScrollUI();
  window.addEventListener('scroll', updateScrollUI, {passive:true});
  window.addEventListener('resize', () => {
    updateScrollUI();
  });

  if('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if(entry.isIntersecting){
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, {threshold:.12});
    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
  } else {
    document.querySelectorAll('.reveal').forEach(el => el.classList.add('visible'));
  }

  const navLinks = [...document.querySelectorAll('.main-nav a[href^="#"], .mobile-nav a[href^="#"]')];
  if(navLinks.length){
    const sectionSelectors = [...new Set(navLinks.map(a => a.getAttribute('href')))];
    const sections = sectionSelectors.map(selector => document.querySelector(selector)).filter(Boolean);
    const spy = () => {
      let current = '';
      sections.forEach(section => {
        if(window.scrollY >= section.offsetTop - 130) current = `#${section.id}`;
      });
      navLinks.forEach(a => {
        const active = a.getAttribute('href') === current;
        a.classList.toggle('active', active);
        if(active) a.setAttribute('aria-current','location');
        else a.removeAttribute('aria-current');
      });
    };
    spy();
    window.addEventListener('scroll', spy, {passive:true});
  }
})();
