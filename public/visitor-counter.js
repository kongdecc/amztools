(function () {
  'use strict';
  if (window.__siteVisitorCounter || window.top !== window.self) return;
  window.__siteVisitorCounter = true;
  var interval = 30 * 60 * 1000;
  var key = 'amztoolbox.visitors.v1';
  var state = {};
  var pending = false;
  var retryAt = 0;
  function read() {
    try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (_) { return {}; }
  }
  function save() {
    try { localStorage.setItem(key, JSON.stringify(state)); } catch (_) {}
  }
  state = read();
  if (typeof state.id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(state.id)) {
    state = { id: crypto.randomUUID() };
    save();
  }
  function paint() {
    // Standalone HTML tools share the same counter; embedded tools do not double count.
    if (/\.html$/.test(location.pathname) && !document.querySelector('[data-site-visitor-counter]')) {
      var footer = document.querySelector('footer');
      var holder = document.createElement('div');
      holder.setAttribute('data-site-visitor-counter', '');
      holder.style.cssText = 'margin:8px 0 16px;text-align:center;font-size:12px;color:#9ca3af';
      holder.title = '按匿名浏览器标识去重，每 30 分钟更新';
      holder.innerHTML = '累计访问人数：<span data-visitor-total>—</span> 人';
      if (footer) footer.appendChild(holder);
      else document.body.appendChild(holder);
    }
    var value = Number.isSafeInteger(state.total) && state.total >= 0 ? state.total.toLocaleString('zh-CN') : '—';
    document.querySelectorAll('[data-visitor-total]').forEach(function (node) {
      if (node.textContent !== value) node.textContent = value;
    });
  }
  async function refresh() {
    if (/^\/admin(?:\/|$)/.test(location.pathname) || document.hidden || pending || Date.now() < retryAt) return;
    pending = true;
    try {
      var stored = read();
      if (stored.id === state.id) state = stored;
      if (!state.registered) {
        var registration = await fetch('/api/visitor-count', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ visitorId: state.id })
        });
        if (!registration.ok) throw new Error('registration failed');
        state.registered = true;
        save();
      }
      if (!Number.isSafeInteger(state.total) || !state.fetchedAt || Date.now() - state.fetchedAt >= interval) {
        var response = await fetch('/api/visitor-count');
        if (!response.ok) throw new Error('count unavailable');
        var data = await response.json();
        if (!Number.isSafeInteger(data.total) || data.total < 0) throw new Error('invalid count');
        state.total = data.total;
        state.fetchedAt = Date.parse(data.updatedAt) || Date.now();
        save();
      }
      paint();
    } catch (_) {
      // Keep a previous real count, or the placeholder; never substitute a fake zero.
      retryAt = Date.now() + interval;
    } finally { pending = false; }
  }
  paint();
  refresh();
  setInterval(refresh, interval);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) refresh(); });
  window.addEventListener('storage', function (event) {
    if (event.key === key) { state = read(); paint(); }
  });
  // Next.js navigation can replace the footer without reloading this script.
  new MutationObserver(function (mutations) {
    if (mutations.some(function (mutation) {
      return Array.from(mutation.addedNodes).some(function (node) {
        return node.nodeType === 1 && (node.matches('[data-site-visitor-counter]') || node.querySelector('[data-site-visitor-counter]'));
      });
    })) { paint(); refresh(); }
  }).observe(document.body, { childList: true, subtree: true });
})();
