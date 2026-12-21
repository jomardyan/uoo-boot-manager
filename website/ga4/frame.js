/* This document contains no application controls, customer data or SPA history.
 * Load the official tag with denied storage until our own parent grants consent.
 * No document titles, input, referrers, URL parameters or free-form event data. */
(() => {
  'use strict';
  const sites = {
    "uoo.lolisoft.eu": "G-2ZWVL4WVDS"
  };
  const id = Object.hasOwn(sites, location.hostname) && sites[location.hostname];
  if (!id || location.protocol !== 'https:' || location.port || window === parent ||
      location.search || location.hash || window.LolisoftMeasure) return;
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
  const title = "Uoo Boot Manager";
  const denied = {
    ad_storage: 'denied', ad_user_data: 'denied',
    ad_personalization: 'denied', analytics_storage: 'denied'
  };
  window.dataLayer = [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('consent', 'default', denied);
  let started = false;
  let closed = false;
  let granted = false;
  let last = null;

  // A pagehide handler can otherwise flush a queued engagement hit after
  // withdrawal. These listeners affect only the dedicated measurement frame.
  const preventFlush = event => {
    if (closed) event.stopImmediatePropagation();
  };
  window.addEventListener('pagehide', preventFlush, true);
  window.addEventListener('visibilitychange', preventFlush, true);

  // Only an index into our constant list can reach gtag, even on a malformed call.
  window.LolisoftMeasure = (allowed, index) => {
    if (closed) return;
    if (allowed === false) {
      closed = true;
      window['ga-disable-' + id] = true;
      gtag('consent', 'update', denied);
      return;
    }
    if (allowed === true && !granted) {
      granted = true;
      gtag('consent', 'update', { ...denied, analytics_storage: 'granted' });
    }
    if (!Number.isInteger(index) || index < 0 || index >= pages.length || last === index) return;
    const page = {
      page_location: location.origin + pages[index],
      page_title: title + (pages[index] === '/' ? '' : ' ' + pages[index]),
      page_referrer: ''
    };
    if (!started) {
      started = true;
      // Apply defaults before bootstrap as well as on config. A linked Google tag
      // can otherwise auto-send the transport frame's URL and set unscoped cookies.
      const options = {
        ...page, send_page_view: false, cookie_domain: 'none',
        cookie_prefix: 'lsga', cookie_expires: 15552000,
        cookie_update: false, cookie_flags: 'SameSite=Lax;Secure',
        allow_google_signals: false, allow_ad_personalization_signals: false,
        allow_enhanced_conversions: false, ignore_referrer: true
      };
      gtag('set', 'ads_data_redaction', true);
      gtag('set', 'url_passthrough', false);
      gtag('set', options);
      gtag('js', new Date());
      gtag('config', id, options);
      const tag = document.createElement('script');
      tag.async = true;
      tag.referrerPolicy = 'no-referrer';
      tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
      document.head.append(tag);
    }
    gtag('set', page);
    last = index;
    gtag('event', 'page_view', { ...page, send_to: id });
  };
})();
