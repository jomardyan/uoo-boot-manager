/* Advanced Consent Mode. Only approved route indices cross into the tag frame.
 * true grants analytics storage, null allows cookieless views, false stops GA.
 * No contact details, titles, document contents, form fields or query strings. */
(() => {
  'use strict';
  if (![
    "uoo.lolisoft.eu"
  ].includes(location.hostname) || location.protocol !== 'https:' ||
      location.port || window !== window.top || window.LolisoftAnalytics) return;
  const script = document.currentScript;
  if (!script || !script.src) return;
  const root = new URL('.', script.src);
  if (root.origin !== location.origin) return;
  const external = script.dataset.consent === 'external';
  const pages = [
    "/",
    "/404.html",
    "/docs",
    "/docs/encrypted-disks",
    "/docs/faq",
    "/docs/getting-started",
    "/docs/troubleshooting",
    "/docs/ubuntu",
    "/docs/windows"
  ];
  const key = 'lolisoft:ga4:v1' + (external ? ':opt-out' : '');
  const lifetime = 180 * 86400000;
  let frame = null;
  let choice = null;
  let sent = -1;
  let timer;
  let virtual = null;
  let render = () => {};

  function read() {
    try {
      const item = JSON.parse(localStorage.getItem(key));
      if (item && item.until > Date.now() && typeof item.value === 'boolean') {
        return external && item.value ? null : item.value;
      }
    } catch { /* Private browsing can block storage. */ }
    return null;
  }
  function save(value) {
    try {
      if (value === null || (external && value)) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify({ value, until: Date.now() + lifetime }));
    } catch { /* The in-memory choice still applies on this page. */ }
  }
  function forgetCookies() {
    try {
      for (const pair of document.cookie.split(';')) {
        const name = pair.split('=')[0].trim();
        if (/^lsga_+ga(?:_[a-z0-9]+)?$/i.test(name)) {
          document.cookie = name + '=; Path=/; Max-Age=0; Secure; SameSite=Lax';
        }
      }
    } catch { /* Cookies may already be disabled. */ }
  }

  function currentPage() {
    if (virtual !== null) return virtual;
    const path = location.pathname.replace(/\/index\.(html|php)$/, '/').replace(/\/+$/, '') || '/';

    const index = pages.indexOf(path);
    // Unknown paths may contain user identifiers. Only report a constant fallback.
    return index < 0 ? 0 : index;
  }
  function measure() {
    if (choice === false) return;
    if (!frame) {
      frame = document.createElement('iframe');
      // Keep a layout box so Enhanced Measurement does not interpret an empty
      // display:none document as a completed scroll.
      Object.assign(frame.style, {
        position: 'fixed', visibility: 'hidden', pointerEvents: 'none',
        width: '1px', height: '1px', border: '0', left: '0', top: '0'
      });
      frame.tabIndex = -1;
      frame.setAttribute('aria-hidden', 'true');
      frame.title = 'Google Analytics';
      frame.referrerPolicy = 'no-referrer';
      frame.src = new URL('frame.html', root).href;
      frame.addEventListener('load', measure);
      document.body.append(frame);
      return;
    }
    const emit = frame.contentWindow?.LolisoftMeasure;
    if (!emit) return;
    const page = currentPage();
    emit(choice, page === sent ? -1 : page);
    sent = page;
  }
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(measure, 85);
  }
  function setChoice(value, persist) {
    if (value !== true && value !== false && value !== null) return;
    if (value === null && choice === false) return;
    const previous = choice;
    choice = value;
    if (persist) save(value);
    if (value === false || (previous === true && value === null)) {
      clearTimeout(timer);
      if (frame) {
        frame.contentWindow?.LolisoftMeasure?.(false, -1);
        frame.removeEventListener('load', measure);
        frame.remove();
        frame = null;
      }
      forgetCookies();
    }
    if (choice !== false) schedule();
    render();
  }

  choice = read();
  window.LolisoftAnalytics = Object.freeze({
    consent: value => setChoice(value, true),
    view(path) {
      const index = pages.indexOf(path);
      if (index >= 0) { virtual = index; schedule(); }
    },
    settings() { render(true); }
  });
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) {
      const value = read();
      if (!external || value === false) setChoice(value, false);
    }
  });
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    const value = read();
    if (!external || value === false) setChoice(value, false);
  });

  if (!external && document.body) {
    const labels = {
      "en": [
        "Google counts page views without analytics cookies before you choose. Allow cookies for 180 days or stop measurement. You can change this choice later.",
        "Stop analytics",
        "Allow cookies",
        "Cookie settings"
      ]
    };
    const host = document.createElement('div');
    host.setAttribute('data-lolisoft-consent', '');
    const shadow = host.attachShadow({ mode: 'open' });
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = new URL('consent.css', root).href;
    const panel = document.createElement('section');
    const heading = document.createElement('strong');
    const text = document.createElement('p');
    const actions = document.createElement('div');
    const reject = document.createElement('button');
    const accept = document.createElement('button');
    const settings = document.createElement('button');
    panel.setAttribute('aria-labelledby', 'title');
    heading.id = 'title';
    panel.id = 'options';
    settings.setAttribute('aria-controls', 'options');
    actions.append(reject, accept);
    panel.append(heading, text, actions);
    shadow.append(css, panel, settings);
    document.body.append(host);

    let open = choice === null;
    render = (show = false) => {
      if (show) open = true;
      const language = document.documentElement.lang.toLowerCase().split('-')[0];
      const words = Object.hasOwn(labels, language) ? labels[language] : labels.en;
      heading.textContent = 'Google Analytics 4';
      text.textContent = words[0];
      reject.textContent = words[1];
      accept.textContent = words[2];
      settings.textContent = words[3];
      reject.setAttribute('aria-pressed', String(choice === false));
      accept.setAttribute('aria-pressed', String(choice === true));
      panel.hidden = !open;
      settings.hidden = open && choice === null;
      settings.setAttribute('aria-expanded', String(open));
    };
    function choose(allowed) {
      open = false;
      setChoice(allowed, true);
      settings.focus({ preventScroll: true });
    }
    settings.addEventListener('click', () => {
      open = !open;
      render();
      if (open) reject.focus({ preventScroll: true });
    });
    accept.addEventListener('click', () => choose(true));
    reject.addEventListener('click', () => choose(false));
    shadow.addEventListener('keydown', event => {
      if (event.key === 'Escape' && choice !== null) {
        open = false;
        render();
        settings.focus();
      }
    });
    new MutationObserver(() => render()).observe(document.documentElement, {
      attributes: true, attributeFilter: ['lang']
    });
    render();
  }
  window.dispatchEvent(new Event('lolisoft:analytics-ready'));
  // Let the existing consent manager restore a saved decision before startup.
  clearTimeout(timer);
  timer = setTimeout(measure, external ? 250 : 100);
})();
