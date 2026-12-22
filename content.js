(() => {
  'use strict';

  const SELECTORS = [
    // Common ad containers and ad-network placeholders.
    '[id^="ad-"]', '[id^="ad_"]', '[id*="-ad-"]', '[id*="_ad_"]',
    '[class^="ad-"]', '[class^="ad_"]', '[class*=" ad-"]', '[class*=" ad_"]',
    '[class*="advert"]', '[id*="advert"]', '[class*="adsbygoogle"]',
    '[data-ad]', '[data-advertisement]', '[data-google-query-id]',
    'ins.adsbygoogle', 'iframe[src*="doubleclick.net"]',
    'iframe[src*="googlesyndication.com"]', 'iframe[src*="adnxs.com"]',
    // Site layouts commonly reserve these slots for advertising.
    '.leaderboard', '.billboard', '.ad-container', '.ad-wrapper',
    '.advertising', '.advertisement', '.sponsor', '.ad', '.ads',
    '[id^="google_ads"]', '[id^="div-gpt-ad"]', '[id^="aswift"]'
    , '[id*="google_vignette"]', '[class*="google-vignette"]',
    '[id*="vignette"]', '[class*="vignette"]'
    , 'video[src*="b-cdn.net"]', 'video[src*="playlist.m3u8"]',
    'video[src^="blob:"]', 'video[id^="vdrm-"]', '[class*="vdrm-"]',
    '[class*="vdrm-section"]', '[style*="prvk.io"]',
    'source[src*="prvk.io"]'
  ];

  const hide = (element) => {
    if (!(element instanceof HTMLElement)) return;
    element.dataset.mskbHiddenAd = 'true';
    element.setAttribute('aria-hidden', 'true');
    element.style.setProperty('display', 'none', 'important');
  };

  const isAdText = (element) => {
    const text = (element.textContent || '').trim().toLowerCase();
    return text === 'advertisement' || text === 'sponsored' || text === 'ads by google';
  };

  // Side and bottom creatives are often injected with opaque classes. Detect
  // only large edge-pinned boxes that contain an iframe or image.
  const isEdgeCreative = (element) => {
    if (!(element instanceof HTMLElement) || element.dataset.mskbHiddenAd) return false;
    const style = getComputedStyle(element);
    if (style.position !== 'fixed' && style.position !== 'absolute') return false;
    if (!element.querySelector('iframe, img, video, [aria-label*="advert" i]')) return false;
    const rect = element.getBoundingClientRect();
    // On fullscreen layouts the site leaves a wide central content column and
    // ad networks place creatives in the outer gutters, not at x=0.
    const gutter = Math.max(220, window.innerWidth * 0.22);
    const sideRail = rect.width >= 180 && rect.width <= 520 && rect.height >= 250 &&
      (rect.left <= gutter || window.innerWidth - rect.right <= gutter);
    const bottomRail = rect.height >= 70 && rect.width >= 500 &&
      window.innerHeight - rect.bottom <= 80;
    return sideRail || bottomRail;
  };

  const isVignette = (element) => {
    if (!(element instanceof HTMLElement) || element.dataset.mskbHiddenAd) return false;
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    const viewportCover = rect.width >= window.innerWidth * 0.85 &&
      rect.height >= window.innerHeight * 0.75;
    const overlay = (style.position === 'fixed' || style.position === 'absolute') &&
      Number.parseInt(style.zIndex, 10) > 10;
    const adChild = element.querySelector('iframe, [aria-label*="advert" i], [id*="ad" i]');
    return viewportCover && overlay && Boolean(adChild);
  };

  const hideVideoOverlay = (video) => {
    let current = video;
    for (let depth = 0; current && depth < 8; depth += 1) {
      const style = getComputedStyle(current);
      const rect = current.getBoundingClientRect();
      if ((style.position === 'fixed' || style.position === 'absolute') &&
          rect.width >= 200 && rect.height >= 120) {
        hide(current);
        return;
      }
      current = current.parentElement;
    }
    hide(video);
  };

  const scan = (root = document) => {
    // Some campaigns render the side rails as a CSS background on <body>,
    // leaving no ad node to select. The site's usable content has its own
    // backgrounds, so clear only the page-level background image.
    document.documentElement.style.setProperty('background-image', 'none', 'important');
    document.body?.style.setProperty('background-image', 'none', 'important');
    root.querySelectorAll?.('video[src*="b-cdn.net"], video[src*="playlist.m3u8"]')
      .forEach(hideVideoOverlay);
    for (const selector of SELECTORS) {
      try { root.querySelectorAll(selector).forEach(hide); } catch (_) { /* ignore invalid site markup */ }
    }
    root.querySelectorAll?.('body *').forEach((element) => {
      if (isAdText(element) && element.children.length === 0) hide(element.parentElement || element);
      else if (isEdgeCreative(element)) hide(element);
      else if (isVignette(element)) hide(element);
    });
  };

  scan();
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) {
          scan(node);
          if (isAdText(node)) hide(node);
        }
      });
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  // Ad networks often replace their placeholder several seconds after load.
  // Retry during that startup window so a refresh cannot leave a late rail.
  let retries = 0;
  const retryTimer = setInterval(() => {
    scan();
    retries += 1;
    if (retries >= 24) clearInterval(retryTimer);
  }, 500);

  window.addEventListener('resize', scan, { passive: true });
})();
