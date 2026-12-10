# ruuh-pwa

One Cloudflare Worker that turns every ruuh.app Blogger site into an installable app.

- `src/sites.js` – names, icons and start pages for each site. This is the file you edit.
- `src/worker.js` – adds the app tags to Blogger pages and builds each manifest.
- `public/pwa/icons/<site>/` – icons for each site.
- `public/pwa/sw.js` – service worker (offline page only, no page caching).
- `public/pwa/offline.html` – page shown when there's no connection.

Pushing to `main` deploys automatically through Cloudflare's GitHub integration.
After replacing icon files, bump `ICON_VERSION` in `src/sites.js`.
