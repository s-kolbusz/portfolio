// Statistics (Rybbit) and error reports (Rustrak), both self-hosted on the owner's VPS. Everything
// analytics-related lives in this folder, so taking it out is deleting the folder and one line in
// each root layout. The same setup as stronypodhale.pl (2026-12-04).
//
// Both go through the site's own address (worker/analytics-proxy.ts): ad blockers drop requests to
// analytics hosts, so a visitor with one was invisible to both. Rybbit's script finds its other
// endpoints next to its own src, so everything Rybbit needs sits under /api/s/; the error SDK
// sends to /api/e (lib/rustrak.ts).
//
// Production only, and only on the live host, never under automation: `next dev`, the e2e and
// visual runs and Lighthouse drive real browsers through real pages, and Vercel previews run this
// same build on another host. A device can opt out for good with `?analityka=wylacz` once on the
// live site (it sets `disable-rybbit`, which Rybbit's own script honours, and the script is not even
// fetched afterwards); `?analityka=wlacz` lifts it. The same switch as stronypodhale.pl, so one
// habit covers both sites.
//
// The site id is public by construction: it ships in the HTML of every page.
import { ErrorReports } from './error-reports'
import { SpeedReports } from './speed-reports'

const SITE_ID = 'd0993c88b819'
const SCRIPT = '/api/s/script.js'
const HOSTS = ['kolbusz.xyz', 'www.kolbusz.xyz']

// One plain inline script, in the served HTML: it must not wait for hydration, or a page whose
// hydration is slow or fails records nothing (the rybbit skill's rule for Next).
const tracker = `(() => {
  const HOSTS = ${JSON.stringify(HOSTS)};
  if (navigator.webdriver || !HOSTS.includes(location.hostname)) return;

  // Errors are kept from the first moment; the SDK is fetched only once one happens.
  const q = (window.__rustrak = { missed: [], load: null });
  const keep = (error) => {
    q.missed.push(error);
    if (q.load) q.load();
  };
  q.onError = (e) => {
    // A foreign script's error the browser hides; the SDK drops it anyway.
    if (!e.error && /^Script error\\.?$/.test(e.message)) return;
    // Worker and uncaught script events can arrive with e.error == null; keep their source site.
    if (!e.error && e.filename) {
      crumb({ category: 'error.source', level: 'error', data: { filename: e.filename, lineno: e.lineno, colno: e.colno } });
    }
    keep(e.error || new Error(e.message));
  };
  q.onRejection = (e) => keep(e.reason);
  addEventListener('error', q.onError);
  addEventListener('unhandledrejection', q.onRejection);

  // What happened before the first error, as the SDK would have recorded it had it been loaded:
  // the last 30 clicks, page changes, console warnings and errors, and failed requests. Handed to
  // the SDK with the error (lib/rustrak.ts); from then on it records them itself. A click names
  // the element only, never its text.
  q.crumbs = [];
  const crumb = (c) => {
    if (q.loaded) return;
    c.timestamp = Date.now() / 1000;
    q.crumbs.push(c);
    if (q.crumbs.length > 30) q.crumbs.shift();
  };
  const describe = (el) => {
    if (!(el instanceof Element)) return '';
    const id = el.id ? '#' + el.id : '';
    const cls = [...el.classList].slice(0, 2).map((c) => '.' + c).join('');
    return el.tagName.toLowerCase() + id + cls;
  };
  addEventListener('click', (e) => crumb({ category: 'ui.click', message: describe(e.target) }), true);
  for (const name of ['pushState', 'replaceState']) {
    const original = history[name];
    history[name] = function (state, title, to) {
      const from = location.pathname;
      const result = original.apply(this, arguments);
      if (location.pathname !== from) {
        crumb({ category: 'navigation', data: { from, to: location.pathname } });
      }
      return result;
    };
  }
  addEventListener('popstate', () =>
    crumb({ category: 'navigation', data: { to: location.pathname } })
  );
  for (const level of ['warn', 'error']) {
    const original = console[level];
    console[level] = function (...args) {
      // Never let the record break the call: an object whose toString throws is skipped.
      try {
        const text = (a) => (a instanceof Error ? a.message : typeof a === 'string' ? a : String(a));
        crumb({ category: 'console', level: level === 'warn' ? 'warning' : 'error', message: args.map(text).join(' ').slice(0, 300) });
      } catch {}
      return original.apply(this, args);
    };
  }
  // Failed requests only. Cancelled ones (Next aborts them on every quick page change) and opaque
  // cross-site answers say nothing and would push real entries out. No query, no fragment.
  const fetchOriginal = window.fetch;
  const where = (input) => {
    try {
      const url = String(input instanceof Request ? input.url : input);
      return /^(data|blob):/.test(url) ? url.slice(0, 5) + '…' : url.split(/[?#]/)[0].slice(0, 200);
    } catch {
      return '';
    }
  };
  window.fetch = function (input, init) {
    const url = where(input);
    const method = (init && init.method) || (input instanceof Request ? input.method : 'GET');
    return fetchOriginal.apply(this, arguments).then(
      (res) => {
        if (!res.ok && res.type !== 'opaque') crumb({ category: 'fetch', level: 'warning', data: { method, url, status_code: res.status } });
        return res;
      },
      (err) => {
        if (!err || err.name !== 'AbortError') crumb({ category: 'fetch', level: 'error', data: { method, url, reason: String(err) } });
        throw err;
      }
    );
  };

  const FLAG = 'disable-rybbit';
  const store = (() => {
    try {
      return localStorage;
    } catch {
      return null;
    }
  })();
  const url = new URL(location.href);
  const pick = url.searchParams.get('analityka');
  if (pick === 'wylacz' || pick === 'wlacz') {
    try {
      if (pick === 'wylacz') store?.setItem(FLAG, '1');
      else store?.removeItem(FLAG);
    } catch {}
    url.searchParams.delete('analityka');
    history.replaceState(history.state, '', url);
    addEventListener('DOMContentLoaded', () => {
      const pl = document.documentElement.lang === 'pl';
      const note = document.createElement('p');
      note.setAttribute('role', 'status');
      note.textContent =
        pick === 'wylacz'
          ? pl ? 'Statystyki wyłączone na tym urządzeniu.' : 'Statistics are off on this device.'
          : pl ? 'Statystyki znów włączone na tym urządzeniu.' : 'Statistics are back on for this device.';
      note.style.cssText =
        'position:fixed;inset-inline:16px;bottom:16px;z-index:1000;margin:0 auto;max-width:24rem;padding:.75rem 1rem;border-radius:12px;background:#111;color:#f5f5f0;font:600 14px/1.4 system-ui,sans-serif;text-align:center';
      document.body.append(note);
      setTimeout(() => note.remove(), 4000);
    });
  }
  // A browser that refuses storage cannot have opted out, so it counts.
  let isOff = false;
  try {
    isOff = store?.getItem(FLAG) === '1';
  } catch {}
  if (isOff) return;

  // Rybbit's script writes a random id to localStorage on a first visit (rybbit-visitor-id, no
  // expiry). Nothing here uses it: visitors are told apart on the server by a salted hash that
  // changes daily. Refused before the script runs, so the site stores nothing for statistics.
  if (store) {
    try {
      for (const key of Object.keys(store)) if (key.endsWith('-visitor-id')) store.removeItem(key);
    } catch {}
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (this === store && String(key).endsWith('-visitor-id')) return;
      return setItem.call(this, key, value);
    };
  }
  // Appended after load, so the tracker never competes with the hero for bandwidth.
  const append = () => {
    const s = document.createElement('script');
    s.src = ${JSON.stringify(SCRIPT)};
    s.defer = true;
    s.dataset.siteId = ${JSON.stringify(SITE_ID)};
    document.head.append(s);
  };
  if (document.readyState === 'complete') append();
  else addEventListener('load', append, { once: true });
})();`

export const Analytics = () =>
  process.env.NODE_ENV === 'production' ? (
    <>
      <script dangerouslySetInnerHTML={{ __html: tracker }} />
      <ErrorReports />
      <SpeedReports />
    </>
  ) : null
