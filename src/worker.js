import { SITES, THEME, ICON_VERSION } from './sites.js';

// Share pages that install as their own app: /p/<name>.html
const PAGE_PATH = /^\/p\/[\w.-]+\.html$/;

// Tags we replace, so old template tags can't conflict with ours.
const OLD_TAGS = [
  'link[rel="manifest"]',
  'link[rel="icon"]',
  'link[rel="shortcut icon"]',
  'link[rel="apple-touch-icon"]',
  'meta[name="theme-color"]',
  'meta[name="application-name"]',
  'meta[name="mobile-web-app-capable"]',
  'meta[name="apple-mobile-web-app-capable"]',
  'meta[name="apple-mobile-web-app-title"]',
  'meta[name="apple-mobile-web-app-status-bar-style"]',
].join(', ');

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const site = SITES[url.hostname];

    // Hostnames we don't manage go straight to Blogger.
    if (!site) return fetch(request);

    if (url.pathname === '/pwa/manifest.webmanifest') return manifest(site, url);
    if (url.pathname.startsWith('/pwa/')) return asset(request, env, url.pathname);

    const res = await fetch(request);
    const type = res.headers.get('content-type') || '';
    if (request.method !== 'GET' || !res.ok || !type.includes('text/html')) return res;

    return addTags(res, site, url);
  },
};

// ---------- files from /public/pwa ----------

async function asset(request, env, path) {
  const res = await env.ASSETS.fetch(request);
  if (!res.ok) return res;

  const out = new Response(res.body, res);
  if (path === '/pwa/sw.js') {
    out.headers.set('Service-Worker-Allowed', '/');
    out.headers.set('Cache-Control', 'no-cache');
  } else if (path === '/pwa/offline.html') {
    out.headers.set('Cache-Control', 'no-cache');
  } else {
    out.headers.set('Cache-Control', 'public, max-age=604800');
  }
  return out;
}

// ---------- manifest, built per site (and per page on share) ----------

function manifest(site, url) {
  let id = site.start;
  let start = site.start;
  let scope = '/';
  let name = site.name;
  let shortName = site.shortName;

  const page = url.searchParams.get('page') || '';
  const title = cleanText(url.searchParams.get('title') || '');
  const short = cleanText(url.searchParams.get('short') || '');

  if (site.perPage && PAGE_PATH.test(page)) {
    id = start = scope = page;
    if (title) {
      name = title;
      shortName = title;
    }
    if (short) shortName = short;
  }

  const base = `/pwa/icons/${site.icon}/`;
  const v = `?v=${ICON_VERSION}`;
  const png = (size, purpose) => ({
    src: `${base}icon-${size}.png${v}`,
    sizes: `${size}x${size}`,
    type: 'image/png',
    purpose,
  });

  const body = {
    id,
    name,
    short_name: shortName,
    start_url: start,
    scope,
    display: 'standalone',
    background_color: THEME.background,
    theme_color: THEME.theme,
    icons: [
      png(192, 'any'),
      png(192, 'maskable'),
      png(512, 'any'),
      png(512, 'maskable'),
      { src: `${base}icon.svg${v}`, sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
    ],
  };

  return new Response(JSON.stringify(body), {
    headers: {
      'Content-Type': 'application/manifest+json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}

// ---------- tags added to every Blogger page ----------

async function addTags(res, site, url) {
  const isPage = Boolean(site.perPage) && PAGE_PATH.test(url.pathname);
  let title = '';
  let short = '';
  let source = res;

  if (isPage) {
    // Share pages are small, so read them first to find the title and the
    // optional <meta name="pwa-short-name" content="..."> placed in the page.
    const html = await res.text();
    const rawTitle = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    title = pageTitle(rawTitle ? rawTitle[1] : '', site);
    const tag = html.match(/<meta\b[^>]*\bname=["']pwa-short-name["'][^>]*>/i);
    const content = tag ? tag[0].match(/\bcontent=["']([^"']*)["']/i) : null;
    short = content ? cleanText(decodeEntities(content[1])) : '';

    const headers = new Headers(res.headers);
    headers.delete('content-encoding');
    headers.delete('content-length');
    source = new Response(html, { status: res.status, statusText: res.statusText, headers });
  }

  return new HTMLRewriter()
    .on(OLD_TAGS, { element(el) { el.remove(); } })
    .on('head', {
      element(el) {
        el.onEndTag((end) => {
          end.before(headTags(site, url, title, short), { html: true });
        });
      },
    })
    .transform(source);
}

function headTags(site, url, title, short) {
  const base = `/pwa/icons/${site.icon}/`;
  const v = `?v=${ICON_VERSION}`;

  let manifestHref = '/pwa/manifest.webmanifest';
  if (title) {
    manifestHref += `?page=${encodeURIComponent(url.pathname)}&title=${encodeURIComponent(title)}`;
    if (short) manifestHref += `&short=${encodeURIComponent(short)}`;
  }

  const appName = title || site.name;
  const homeName = short || title || site.shortName;

  return `
<link rel="manifest" href="${esc(manifestHref)}">
<meta name="theme-color" content="${THEME.theme}">
<meta name="application-name" content="${esc(appName)}">
<link rel="icon" href="${base}favicon.ico${v}" sizes="32x32">
<link rel="icon" href="${base}icon.svg${v}" type="image/svg+xml">
<link rel="apple-touch-icon" href="${base}apple-touch-icon.png${v}">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black">
<meta name="apple-mobile-web-app-title" content="${esc(homeName)}">
<script>
if ('serviceWorker' in navigator && window.top === window.self) {
  addEventListener('load', function () {
    navigator.serviceWorker.register('/pwa/sw.js', { scope: '/' });
  });
}
</script>
`;
}

// ---------- helpers ----------

function pageTitle(raw, site) {
  let t = cleanText(decodeEntities(raw));
  // Blogger can prefix page titles with the blog name ("Blog: Page").
  if (site.blogTitle && t.startsWith(`${site.blogTitle}: `)) {
    t = t.slice(site.blogTitle.length + 2);
  }
  return t;
}

function cleanText(text) {
  return text.replace(/[\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);
}

function decodeEntities(text) {
  return text
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function esc(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
