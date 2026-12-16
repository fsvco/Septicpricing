# septicpricing.com

## What runs live
The files at the top of this repo (`worker.js`, `content.js`, `leads.js`, `shop.js`, `site.json`, `package.json`) are an exact copy of what runs on septicpricing.com right now (taken Dec 15, 2026).

- Server: Hetzner (hermes-server), folder `/srv/sites/septicpricing`
- It's a Cloudflare-Workers-style app (`export default { fetch }`), run by a shared Node process (`/srv/sites/_runtime/multihost.mjs`, port 4024) that also serves 7 other sites. A crash in this code can take those sites down too.
- Bindings (see `site.json`): `DB` = SQLite (D1-compatible) with the directory listings, `ORDERS` = KV, `GUIDES` = R2-style file bucket. Data is not in this repo.
- Secrets (`env.json`) are not in this repo.

## build-source/
The Python generator used to build the original pages (`build.py`, `content_*.py`, `src/`) plus build notes. The live `worker.js` was later edited directly, so treat the top-level files as the source of truth.

## How changes go live
Work on a branch or open a pull request. Changes are not deployed automatically: they're checked and deployed to the server by hand, after a backup.

## Rules
- Keep URLs stable (SEO). Don't remove or rename existing pages without a redirect.
- Don't invent contractor data, prices or reviews.
