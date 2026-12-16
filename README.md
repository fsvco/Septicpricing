# septicpricing.com

## What runs live
The files at the top of this repo (`worker.js`, `content.js`, `leads.js`, `shop.js`, `site.json`, `package.json`) are an exact copy of what runs on septicpricing.com right now (taken Dec 15, 2026).

- Server: Hetzner (hermes-server), folder `/srv/sites/septicpricing`
- It's a Cloudflare-Workers-style app (`export default { fetch }`), run by its own Node process (`septicpricing-site.service`, `/srv/sites/_runtime/multihost.mjs`, port 4040). Since Dec 15, 2026 it no longer shares a process with the other sites.
- Bindings (see `site.json`): `DB` = SQLite (D1-compatible) with the directory listings, `ORDERS` = KV, `GUIDES` = R2-style file bucket. Data is not in this repo.
- Secrets (`env.json`) are not in this repo.

## build-source/
The Python generator used to build the original pages (`build.py`, `content_*.py`, `src/`) plus build notes. The live `worker.js` was later edited directly, so treat the top-level files as the source of truth.

## How changes go live
Pushes to `main` (direct pushes or merged pull requests) auto-deploy within about 5 minutes, after automatic checks:

1. The server pulls `main` every 5 minutes.
2. It checks only these six files: `worker.js`, `content.js`, `leads.js`, `shop.js`, `site.json`, `package.json`. Everything else (README.md, build-source/) is ignored.
3. Each .js file must pass `node --check`. Then the new code is started on a test port and `/`, `/sitemap.xml` and `/california/` must return 200. If any check fails, nothing is deployed.
4. A change to the DB, KV or R2 paths in `site.json` is refused.
5. The current live files are backed up, the new files are copied in, the site restarts, and `https://septicpricing.com/` and `/sitemap.xml` are checked. If either fails, the backup is restored automatically.

Nobody reviews changes before they go live, so check your work (links, pages, sitemap) before pushing to `main`. `env.json` (secrets) is never in this repo and is never overwritten.

## Rules
- Keep URLs stable (SEO). Don't remove or rename existing pages without a redirect.
- Don't invent contractor data, prices or reviews.
