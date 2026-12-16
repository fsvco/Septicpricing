# septicpricing.com — build notes (LIVE)

Built 2026-11-20. Restyled, data-fixed and **launched on https://septicpricing.com on 2026-11-21** (owner-approved). The cost estimator was added the same day.
The workers.dev host (https://septicpricing-preview.fsvcobot.workers.dev) still serves every page with the `X-Robots-Tag: noindex` header, the noindex meta tag and the yellow "Preview build" banner. Its canonicals point to the apex.
Cloudflare account 8068829161cdf8e89e20c64b15b4325e (Fsvcobot@outlook.com). Worker `septicpricing-preview`, D1 `septicpricing-db` (88f91c5c-a6f2-4bee-abab-2682eff6427b).
Custom domains septicpricing.com and www.septicpricing.com are attached (see Launch). Nothing has been submitted to search engines: no GSC, no sitemap ping, no Indexing API.
Built on the box: the code-changes skill's CloudAgent path wasn't available in this session.

## Layout
- `data/raw/` holds the downloaded state lists and authority directories, plus Census `national_county2020.txt` and `zcta_county.txt`.
- `data/normalize.py` writes `data/out/companies.json`, `counties.json` and `sources.json`. Every company carries `source_id`, `source_url` and `retrieved`.
- `data/rules.py` writes `data/out/rules.json`: county permit authority, phone and URL, plus state rules with citations.
- `site/content_states.py` holds the state summaries. `site/content_guides.py` holds the 15 guides.
- `site/build.py` computes indexability and writes `out/schema.sql`, `out/seed_chunks.json`, `out/report.json` and `src/content.js`.
- `site/src/worker.js` is the router and templates. Pages are cached in `caches.default` (key = URL + `__b=BUILD`, edge max-age 86400; browsers get 300). A failed route is retried 4 times with jitter before a plain 503, which has no debug output.
- `site/out/seed_call_*.js` loads D1 through the Cloudflare MCP `execute` tool.
- `site/out/deploy_call.js` does the multipart upload, bindings and workers.dev enablement. **It contains the HASH_SALT secret inline, so don't share it.**
- `site/make_deploy.py` refreshes both inlined modules in `deploy_call.js` (W from `src/worker.js`, C from `src/content.js`).
- `site/make_seed.py` regenerates `out/seed_call_0..5.js` from `out/schema.sql` and `out/seed_chunks.json`. The schema drops and recreates only the data tables. `price_submissions`, `featured_slots` and `call_lines` are kept.
- `data/out/fl_chd_verified.json` caches the FL county health URLs that returned a real "Department of Health" page, so flaky 403s don't change the index set between runs.
- `restyle/` holds the screenshots, `shoot.py` (headless Chrome), `crawl_local.py` (crawler), and `harness/` (a local Node + sqlite runner for testing the worker before deploying).

## Redeploy
1. `cd data && python3 normalize.py && python3 rules.py && cd ../site && python3 build.py`
2. If the data changed: `python3 make_seed.py`, then run each `out/seed_call_N.js` with the Cloudflare MCP `execute` tool (`code: "$file:..."`). **Warning: now that the site is live, a full reseed DROPs the data tables and causes errors until it finishes. Prefer additive one-off seeds (like `out/seed_zips.js`). The seed_call files have not been regenerated since the zips table was added to build.py (now 35,287 statements).**
3. Bump `BUILD` at the top of `src/worker.js`. It versions the edge-cache key, so old HTML is never served after a deploy. Then run `python3 make_deploy.py` and run `out/deploy_call.js` with `execute`.
4. Production check: `cd /workspace/septicpricing && python3 restyle/crawl_prod.py` checks sitemap validity and host, robots, every sitemap URL plus all counties and companies, indexable pages without noindex, gated pages with noindex, canonicals, no banner and JSON-LD. Preview check: `python3 restyle/crawl_local.py https://septicpricing-preview.fsvcobot.workers.dev 400 12 v=<tag>` crawls the sitemap, every county, 400 random companies and the static pages, bypassing the cache. It checks status codes, the noindex header and meta tag, JSON-LD parsing, template leaks and page size. The same script works against the local harness (`http://127.0.0.1:18791`).
Bindings: DB (D1), PREVIEW=0, BASE_URL=https://septicpricing.com, HASH_SALT (secret). Compatibility date 2025-09-01.

## Launch (2026-11-21)
- Zone septicpricing.com: id 4da4970ad5214a1f5564612e7f21e495, Free plan, NS hank/sue.ns.cloudflare.com. SSL mode "full". **Always Use HTTPS is on.**
- Worker custom domains for `septicpricing.com` and `www.septicpricing.com` were created with `PUT /accounts/{id}/workers/domains` (`site/out/attach_domains.js`). This auto-created proxied AAAA 100:: records. The cert is Let's Encrypt (CN septicpricing.com, wildcard SAN, valid until 2027-02-19).
- The worker 301s `www.` to the apex, keeping the path and query.
- `isPreview(env,url) = env.PREVIEW==='1' || hostname !== host(BASE_URL)`. Production has no noindex and no banner. Any other host (workers.dev) stays noindex with the banner. Canonicals, sitemap `<loc>`s, ItemList URLs and the robots `Sitemap:` line always use BASE_URL (https://septicpricing.com).
- Box note: the box's egress proxy returns 500 for **every** plain-http:// URL (even example.com). That's a box issue, not the site. Check http:// with WebFetch instead (it returns 200 with a redirect to https).
- Live verification after launch (cache bypassed): HTTPS OK; www 301; sitemap 200 valid XML, 3,654 URLs (3,655 after the estimator), all on the apex, no x-robots; robots.txt lists `Sitemap: https://septicpricing.com/sitemap.xml`. 4,610/4,610 pages returned 200. Indexable pages had 0 noindex; all 956 gated pages had noindex. 0 banners, 0 canonical mismatches, 0 JSON-LD errors, 0 workers.dev mentions. A production form POST saved, and the test row was deleted (the table is at 0). 404 works.

## Septic cost estimator (2026-11-21)
- Page `/septic-cost-estimator/` (indexable, in the sitemap). API `/api/place?zip=NNNNN` or `?fips=NNNNN` (noindex, robots-disallowed) returns the county, company counts, permit office, local price points, a local range (only with ≥3 approved points) and metro figures. ZIPs outside coverage return 404 JSON.
- The `zips` table (8,080 rows): Census ZCTA→county relationship file. Each ZCTA gets the county with the largest land overlap nationally, filtered to our covered counties. It's built in build.py (writes `out/zips.json`) and was seeded live with `out/seed_zips.js`.
- Services: pump-out (by tank size), inspection (optional add-on pump-out), repair (13 items), new system (9 types plus perc, permit, survey and excavation add-ons). Totals add the low ends and the high ends of each line.
- Sources are Angi 2026 pumping/inspection (`data/raw/angi_pumping_2026-11-21.md`) and Angi 2026 septic system install (`angi_install_2026-11-21.md`). Every line in the breakdown shows its source.
- Labeling: a "National range" badge by default. A "Local range" badge appears only when the county has ≥3 approved, sourced submissions (none yet). Metro figures (Atlanta, Minneapolis) are shown separately as metro-area figures, never as county figures. The page explains this in "How we label prices".
- Linked from the nav ("Cost Estimator"), the home hero pill and feature card, every county page (a button prefilled with `?fips=`), the sidebar tools card, the tools index and the footer.
- Tested: headless Chrome in the local harness and live. Covered: ZIP lookup, county picker, all 4 services, add-ons, `?fips=`/`?zip=`/`?service=` prefill and an outside-coverage ZIP. No horizontal overflow at 390px. Screenshots are in `restyle/after/estimator-*.png`.

## Sources and counts (after the 2026-11-21 GA fix)
| State | Listings | Phones | Source (all free, read 2026-11-20) | Indexable counties | Indexable company pages |
|---|---|---|---|---|---|
| NC | 805 | 0 | NC DEQ Permitted Septage Firm list (xlsx dated 2026-10-16) | 86 | 0 |
| GA | 2,135 | 2,130 | GA DPH "Certified Installer and Pumper Companies" table (HTML) | 132 | 2,035 |
| FL | 603 | 0 | FL DEP septic business authorizations, active SA+SE (CSV) | 24 | 0 |
| AL | 1,163 | 1,155 | AL Onsite Wastewater Board license search, 1,606 detail pages (manufacturers and portable toilets excluded) | 62 | 1,142 |
| VA | 1,118 | 0 | VA DPOR regulant lists 1944 (onsite sewage installers) | 82 | 0 |
| MO | 884 | 862 | MO DHSS registered OWTS installers (data.mo.gov, dataset updated 2026-03-02; unexpired only) | 0* | 0 |
| MN | 1,276 | 1,253 | MPCA SSTS licensed businesses (Current only) | 0 | 0 |
| TX | 179 | 163 | TCEQ OSSF "authorized to share contact info" opt-in list | 12 | 44 |
| **Total** | **8,163** | | | **398** | **3,221** |

\*MO only lists the counties each installer serves, not a home county. MO county pages list those installers as "serves this county."
D1 tables: companies 8,163, counties 982, authorities 1,002, company_counties 17,044, price_submissions 0, featured_slots 0, call_lines 0.
The sitemap has 3,654 URLs: 398 counties, 3,221 companies, and 35 home, state, guide, tool and static pages.

**What changed on 2026-11-21:**
- **GA data bug fixed.** The old GA parser regex ran across rows of the two other tables on the DPH page (Portable Sanitation Providers, Soil Investigators). That created 181 junk records, some with a phone number glued to a county as the "name" (e.g. "(770) 258-3394Carroll") and phones shifted onto the wrong company. GA now reads only the Installer and Pumper table, row by row. Real GA listings dropped from 2,316 to 2,135, and every remaining phone matches its own row (spot-checked: Hall's Septic Tank Service has (912) 367-6167).
- **FL county health URLs.** The check now retries 3 times, requires "Department of Health" in the page, and is cached. That gives 19 verified county pages (was 7), so FL indexable counties went from 14 to 24.

## Indexing rules (enforced in build.py and the worker)
- A county is indexable only if it has 3 or more companies based there AND filled local rules. Filled rules means a permit authority with a phone or a county-specific URL. Every other county page still renders, but with `noindex` and no sitemap entry.
- A company page is indexable only if its county is indexable and the official record has a phone.
- Prices: a county range appears only with 3 or more cited data points. Right now there are none, so every page shows the national Angi range (avg $428, $297–$578, plus figures by tank size) labeled "national." The only exceptions are two published metro rows, Minneapolis ($175–275) and Jacksonville ($245–435), each labeled with its source.
- Nothing is invented. No reviews or ratings. No Google Places data.

## Schema
Organization (every page), WebSite (home), BreadcrumbList, ItemList (state and county pages), FAQPage (county and state pages), LocalBusiness (company pages), Article (guides), WebApplication (tools). All JSON-LD parsed without errors on 4,474 crawled pages.

## Visual design (restyle, 2026-11-21)
The owner asked to "make it the same style as the competitor" (pt105u). The templates were rebuilt to follow SepticTankHub's visual language and page structure. All HTML and CSS were written from scratch. None of his stylesheets, images, logo, icons, brand name, text or listing data were copied. Our logo is a simple green tile with a drop and a plus sign, as an inline SVG.
- **Header:** sticky, translucent dark green, with the logo "Septic**Pricing**" (mint accent), nav links, and a green "Share Your Price" pill button. On mobile the nav becomes a scrollable second row.
- **Hero:** a radial dark-green gradient band. Serif headline (Fraunces) with a mint accent phrase, a muted subline, and pill-shaped stat chips. Breadcrumbs sit inside the hero. On the home page the hero is centered, with a state → county finder (uses `/api/counties`, which now also returns `slug`).
- **Section headers:** icon tile + small uppercase green eyebrow + serif H2. Home sections use centered eyebrow/H2/subtitle blocks on alternating white and light-grey bands.
- **Cards:** white, rounded (14px), light border, soft hover shadow. Company cards show name, location (county fallback when the record has no city), phone, green service chips, license type, and a green **Call** button plus an outlined **View profile →** button. State page counties are compact cards with a count badge under an A–Z jump bar.
- **Sidebar (desktop, sticky):** a green "What did you pay?" panel (our price form, not a lead form), the county permit office card, and tool link chips. It stacks under the content on mobile.
- **Link chips** for popular counties and guides. **FAQ** is an accordion (`<details>`), so it is still in the HTML and matches the FAQPage schema. Price and data tables are rounded, with a tinted header.
- **Dark CTA band** before the footer ("Had your septic tank pumped recently? → Share what you paid"), and a near-black multi-column footer (brand blurb, States, Guides, Tools, Company) with a bottom bar.
- **Typography:** DM Sans (body) and Fraunces (headings) from Google Fonts with `display=swap` (both SIL Open Font License), with Georgia/system fallbacks.
- **Unchanged:** data, guides, tools, the price form, all schema types, the noindex/PREVIEW flag (header + meta + preview banner), the sitemap, and the index gates.
- **Page weight:** median 24 KB, p95 about 41 KB, largest 122 KB (the biggest county list). Before the restyle it was 7 KB median and 85 KB max. His pages are 100–600 KB.
- **Performance hardening** done while verifying:
  - added the D1 index `ix_cc_co ON company_counties(company_id)` (company pages were full-scanning)
  - company pages make 2 D1 calls (one batch) instead of 5, and county list queries are batched
  - static price rows are memoized per isolate
  - 4-try jittered retries
  - pages are edge-cached for 24h under a `BUILD`-versioned key (browsers still get max-age=300)
- **Screenshots** in `restyle/`:
  - `theirs/`, `before/` and `after/` hold home, state, county and company pages, as desktop full page, desktop above-the-fold and mobile.
  - `compare/*-fold-theirs-before-after.png`, `compare/*-fullpage-theirs-vs-after.png` and `compare/*-mobile-theirs-before-after.png` are the side-by-side comparisons.
  - Pages used: theirs /georgia/, /georgia/county/carroll-county/ and /georgia/newnan/scott-tucker-contractors/. Ours /georgia/, /georgia/carroll-county/ and /company/ga/anthony-hill-grading-inc-and-septic-co/.

## Guides (15)
septic-tank-pumping-cost, how-often-to-pump-a-septic-tank, septic-tank-size-by-bedrooms, septic-inspection-when-selling-a-house, buying-a-house-with-a-septic-system, signs-your-septic-tank-is-full, do-septic-additives-work, how-to-verify-a-septic-contractor-license, texas-aerobic-septic-maintenance, virginia-chesapeake-bay-septic-pump-out, florida-septic-permits-dep-or-county, minnesota-septic-disclosure-and-compliance-inspections, who-issues-septic-permits-by-state, what-happens-during-septic-pumping, septic-inspection-cost.

## Tools (4)
- /tools/pumping-cost-estimator/: Angi national figures by tank size, plus the 2 metro rows.
- /tools/tank-size-calculator/: Minn. R. 7080.1930, FL 62-6.008, GA DPH manual, and TX 30 TAC 285.91 design flow.
- /tools/pumping-frequency-calculator/: OSU AEX-740 Table 1, interpolated.
- /tools/inspection-before-sale/: the 8 launch states plus MA, AZ, IA and NM.
- /what-did-you-pay/: a D1 form (state, county, service, amount, tank, month, optional company and notes). No name, email, phone or SMS. It has a honeypot, a limit of 5 per day per salted IP hash, and every row is saved as `pending` for review. Tested 2026-11-20: a valid post saved, the honeypot was silently dropped, and a bad county was rejected. The test row was deleted.

## Monetization structure (built, empty)
- The `featured_slots` table (county fips, company, label, start/end, status) renders one clearly labeled "Featured" card only when an active row exists.
- The `call_lines` table (county/company, tracking number, network, status) replaces the displayed number only when an active row exists.
- Both tables are empty, so there are no fake featured companies and no fake numbers. /for-septic-companies/ explains that featured spots are coming later.

## Verification
- **2026-11-20:** the original build crawl, with all pages at 200 after the retry fix.
- **2026-11-21 (after the restyle and data fix, live, cache bypassed):**
  - The sitemap (3,654), all 982 county pages, 400 random company pages and all static pages, at 12 concurrent: **4,503/4,503 returned 200**. Noindex header and meta were on 100%, JSON-LD had 0 parse errors (Organization, WebSite, BreadcrumbList, ItemList, FAQPage, LocalBusiness, Article, WebApplication), and there were 0 template leaks (`undefined`, `NaN`, `${`).
  - The stress run (24 concurrent, 2,000 company pages plus all counties, about 140 uncached req/s) returned 5,451/5,452 at 200. The 1 miss was a DNS hiccup on the box. Before the index and batching changes, the same run produced 141 "D1 DB is overloaded" 503s.
  - The price form POST saved a pending row, and I then deleted the test row (the table is at 0 rows). `/api/counties` returns slugs. A missing page returns 404.
- **2026-11-21 after the estimator deploy (BUILD 2026-11-21-estimator1):** crawl_prod returned 4,611/4,611 at 200, 3,655 indexable pages with 0 noindex, 956 gated pages all noindex, 0 banners, 0 canonical mismatches, 0 JSON-LD errors.
- robots.txt allows / and disallows /api/. Cloudflare returns 403 to requests with no User-Agent (default bot protection). Browsers and Googlebot are unaffected.

## Blocked / gaps
- **NC:** the DEQ xlsx phone column is corrupted (e.g. "336.-51.0444"), so phones are omitted and no NC company pages are indexable. The NCOWCICB installer roster isn't added yet.
- **FL:** the DEP business list has no phones. floridahealth.gov intermittently returns a Cloudflare 403 to scripts. With retries, 19 county health department pages are verified (the rest link to the statewide page), which makes 24 FL counties indexable.
- **TX:** there's no full downloadable OSSF roster. The Central Registry sludge transporter query returned 404 from the box, so only the 179-row opt-in list is used. The OARS authorized agents for all 254 counties are loaded.
- **VA:** the VDH Tableau provider list is behind an AWS WAF captcha. DPOR lists have no phones and are mostly individuals.
- **MO:** there's no machine-readable county authority directory, so 0 MO counties are indexable. The data gives service counties only.
- **MN:** the MPCA field-staff PDF is a map and can't be parsed, and county SSTS offices aren't compiled, so 0 MN counties are indexable.
- **Prices:** there are no county-level cited data points yet.
- The GA list includes 57 "Out of State" rows with no county. Those render on the state page only.

## Remaining (post-launch quality)
1. Research the county SSTS and onsite offices for MO and MN (about 200 counties) so they become indexable.
2. Compile FL county health department phones (19 of the 50 non-DEP counties now have a verified county page URL; the rest fall back to the statewide page).
3. Add NC phones (NCOWCICB roster, or a clean DEQ file), TX sludge transporters, and VA phones where a free source exists.
4. Collect cited county price data (published price sheets, municipal or utility septage fee schedules) and review the price form submissions.
5. Possibly raise the bar for thin county pages, e.g. require at least 1 listing with a phone.
6. Google Search Console: add and verify the property and submit the sitemap with **fivesixventures@gmail.com only**, handled by the parent and owner. This build did not touch GSC.
7. Apply to pay-per-call networks and set up featured slot sales and terms, then fill `call_lines` and `featured_slots` only with real signed partners.
8. Optional: self-host the two web fonts (or switch to system fonts) to drop the Google Fonts request. Optional: add D1 read replication if crawl load ever causes overload errors.

## Shop (live on septicpricing.com, 2026-11-21)

Owner approved t106s658: create live Stripe products and launch the shop with buy buttons.

The directory Worker `septicpricing-preview` now also serves the shop. Routes and fulfillment live in `site/src/shop.js` (imported by `site/src/worker.js`). `make_deploy.py` inlines worker.js, content.js and shop.js into `out/deploy_call.js`. **Do not share deploy_call.js** (it still contains HASH_SALT).

**Live URLs**
- https://septicpricing.com/shop/
- https://septicpricing.com/playbook/ ($29, includes Record Binder; optional free state sheet at Stripe checkout)
- https://septicpricing.com/record-binder/ ($9)
- https://septicpricing.com/buyer-seller-packet/ ($12)
- https://septicpricing.com/state-rule-sheets/ ($7 one state, or $19 for all 8)
- https://septicpricing.com/bundle/ ($47)
- https://septicpricing.com/refunds/ (30-day refund)

**Stripe (Five Six Ventures, live, acct_1KlEtvLOuqICPHQU)**

The Stripe MCP cannot issue a secret/restricted key for the Worker, so checkout uses Payment Links (no `payment_method_types`). After payment, Stripe redirects to `/checkout/success?session_id={CHECKOUT_SESSION_ID}`. Fulfillment is in the webhook (`POST /api/stripe-webhook`) for `checkout.session.completed` and `checkout.session.async_payment_succeeded`, gated on `payment_status=paid`. Signed 7-day download links are stored in KV `septicpricing-shop-orders` (`ORDERS`). PDFs stay in private R2 `septicpricing-shop-guides` (`GUIDES`). Simulated checkout and the internal upload endpoint are not on production.

Product / price / payment link IDs are in `products/shop/stripe-live.json`. Tax: products use tax code `txcd_10302000` (Digital Books, downloaded, non-subscription, permanent rights). Prices are `tax_behavior: exclusive`. Payment Links have `automatic_tax` on. Five Six Ventures has an active Stripe Tax registration only in California, so tax is added only there unless more registrations are added. https://docs.stripe.com/tax/set-up

Webhook endpoint: `we_1UeGMvLOuqICPHQUE1jeFfii` → `https://septicpricing.com/api/stripe-webhook`, API version 2026-09-30.endive. The signing secret is a Worker secret (`STRIPE_WEBHOOK_SECRET`); do not print it.

**Email.** Cloudflare Email Sending is not a $0 add-on on this account, so we did not add a new paid mail service. After payment, Stripe emails a receipt, and the success page shows the download links.

**CTAs** (not on company listing pages): nav and footer Shop links; county sidebar and cost-estimator sidebar; tool pages and the tools index; a packet-focused note on home-sale guides and the Playbook note on other guides; a line on the "What did you pay?" thank-you screen. Shop URLs are in the live sitemap (3,662 URLs). robots.txt disallows `/api/`, `/download/` and `/checkout/`.

**Verification (2026-11-21, after BUILD `2026-11-21-shop-live2`):** crawl_prod: 4,618/4,618 pages 200; 3,662 indexable with 0 noindex; 956 gated pages all noindex; 0 banners, 0 canonical mismatches, 0 JSON-LD errors, 0 workers.dev mentions. Each SKU's Payment Link opened Stripe Checkout (no real purchase was completed). A bad webhook signature returned 400; a correctly signed `ping` event returned 200 ignored.

The leftover preview Worker `septicpricing-shop-preview` on workers.dev is still noindex and is not linked from the live site.

BUILD `2026-11-21-shop-live2`. Bindings: DB, PREVIEW=0, BASE_URL, HASH_SALT, ORDERS (KV), GUIDES (R2), STRIPE_WEBHOOK_SECRET.

## 2026-11-29 llms.txt (new-sites SEO pass)
BUILD `2026-11-29-llms1`: added `/llms.txt` route (const LLMS_TXT at end of src/worker.js; generated by /workspace/seo-wins/newsites-audit-2026-11-29/llms/crawl_llms.py). No other source changes (content.js/shop.js identical to the deployed Nov 25 build). Backup: /workspace/seo-wins/backups-20261129/septicpricing/. crawl_prod after deploy: 4,658/4,659 200 (1 timeout, rechecked 200), 0 noindex on indexable, 0 banners, 0 canonical mismatches, 0 JSON-LD errors.

## 2026-11-29 holding-tank section (Wikipedia replacement-source page)
BUILD `2026-11-29-holding1`: added a "Holding tanks" section (#holding-tanks) to /guides/how-often-to-pump-a-septic-tank/ with a days-until-full table (Aitkin County MN formula: tank gal ÷ (occupants × 75 gpd), our arithmetic), Missouri DHSS ch. 12, MN Rule 7080.2290, VT 10 V.S.A. §1979 and the EPA 3–5 year septic rule; 2 FAQs; 4 new sources. Guides may now carry their own `updated` (used for Article dateModified, the "Updated" line and the sitemap lastmod); this guide is 2026-11-29 (338 → 987 words). Edited content_guides.py (source) and src/content.js (patched JSON-aware, rest byte-identical) plus worker.js (BUILD, per-guide date, llms.txt line). Backup: /workspace/seo-wins/backups-20261129/wiki-pages/septicpricing/. Deployed version 94946c26-eb74-4dd9-a2b6-a6d6e23a8f50 (2026-11-29 20:07Z). Rollback: version b91e15b2-55a8-4c73-b65b-36fc76d94b5f.

BUILD `2026-12-01-permits1`: expanded /guides/who-issues-septic-permits-by-state/ into a 50-state + DC “who issues septic (onsite wastewater) permits” table (authority, official .gov source, verified date on every row; 48 fully sourced, 3 marked needs verification: DC, MT, SD). Added CSV at /guides/who-issues-septic-permits-by-state.csv, nav “Permit offices” and footer link, sitemap lastmod 2026-12-01. The dataset page has no shop CTA and no “share what you paid” lead form. Sources compiled from official state pages on 2026-12-01; data in permits-research/permit_authorities.json. Deployed version 1420cd96-3613-4fe0-9a23-f76418665222 (2026-12-01 17:42Z). Rollback: version fe787e24-aa0a-449c-90fd-085ee54a1caf.

## 2026-12-06: pumper/installer split, cost-guide hubs, Virginia inspection guide (BUILD `2026-12-06-pumpers1`)
- Service type is computed from `license_types` by `svcType()` in worker.js, mirrored by `_svc_type()` in build.py. The categories are pumper, both, installer, other and unknown. Counts across all 8,163 listings: installer 4,611, pumper 1,430, both 766, unknown 1,046, other 310.
- County pages: pumpers are listed first, in their own section. Titles, H1, sub, pills, description and the count FAQ now describe what's actually listed. VA pages say "Septic Inspection & Installers" and include a §59.1-310.9 FAQ plus a link box to the VA guide.
- Company pages: the title suffix comes from the type. A key-facts row was added: "Service type (from the license)". `companyCard` shows a type chip.
- 1,738 installer-only companies were noindexed in D1 (rollback table `_rb_installer_idx_20261206`). The sitemap went from 3,705 to 1,968 URLs, with 1,483 companies.
- Nav: Home was replaced by Pumping Cost and Inspection Cost. The home page has a cost-guide section. State and county cost blocks link both guides (`costGuideBox`).
- Guides: septic-tank-pumping-cost and septic-inspection-cost were rewritten (updated 2026-12-06, byline "SepticPricing research team"). The new guide is virginia-septic-inspection. The sources are in `deploy-scripts/20261206/guides_*.py` and `guide_va.py`, applied by `patch_content.py`, which content_guides.py mirrors in an override block. Tables are wrapped in `.tw` so they scroll horizontally on mobile.
- Local test harness: `/workspace/septicpricing/harness-20261206/` (a copy of local.db with the noindex applied, plus `verify.py`, `crawl.py`, `ovf.py`). Rollback steps are in /workspace/seo-wins/backups-20261206/ROLLBACK.md.


## Lead capture: homeowner quote form + /for-pros/ (live 2026-12-06 10:26 AM PT)

Version `bcc8bac7-9e0a-427d-8a85-03d9c04892eb` (BUILD `2026-12-06-leads1`); rollback version `c102fecf-d544-477b-b13e-7e1c73c711e3`. Backup of the live code: `/workspace/seo-wins/backups-20261206/septicpricing-leads/`. Rollback entry is in `backups-20261206/ROLLBACK.md`.
Harry made septicpricing top priority (t289u) because SepticTankHub (Mark, about $1,500 a month) earns from quote leads, ebooks, affiliates and featured listings. **Capture only: no affiliate or lead buyer is connected and nothing is sold or forwarded automatically.**

**Code.** New module `site/src/leads.js` (form HTML, CSS, JS, validation, D1 inserts). `worker.js` imports it (county, state, home and guide injection, routes, footer links, privacy copy, sitemap). `make_deploy.py` and `gen_deploy.py` don't know about it: use `site/deploy-scripts/20261206b/gen_deploy_leads.py`, which bundles worker.js + content.js + shop.js + leads.js (no secrets inside; bindings are read from the live settings and secrets are kept). `deploy_leads.js` is the generated file.

**D1 tables (additive; the reseed in make_seed.py does not drop them, never DROP them: they hold real leads).**
- `septic_leads(id, created [UTC ISO], zip, service, urgency, name, phone, email, notes, state, fips, county_name, covered, source_page, consent, consent_text, ip_hash, ua, status)`. `covered`: 1 = county inferred from the ZIP (zips table), 2 = county taken from the page the form was on because the ZIP isn't in our table, 0 = unknown/out of coverage. `status` defaults to `new` (use it to mark forwarded/dead). `consent_text` stores the exact checkbox wording.
- `pro_inquiries(id, created, company, license_no, state, counties, contact_name, phone, email, website, interest, message, company_ref, source_page, consent, ip_hash, status)`. `company_ref` is `ST/slug` when the person came from a company page.
- Schema file: `deploy-scripts/20261206b/schema.sql`.

**Where the quote form appears** (one per page, ZIP + service + urgency + name + phone + email + notes + consent checkbox, honeypot, mobile-first): home (own band under the hero, plus a hero button), every state page (top of main content, hero button), every county page (top of main content, hero button, and a "Get free quotes" strip after the price table), `/guides/septic-tank-pumping-cost/`, `/guides/septic-inspection-cost/`, `/guides/virginia-septic-inspection/`, `/guides/septic-inspection-when-selling-a-house/`, `/guides/minnesota-septic-disclosure-and-compliance-inspections/` (right after the first price table when it sits near the top, otherwise after the first section), and the standalone `/get-septic-quotes/` page (noindex, not in the sitemap; footer link). The form posts to `/get-septic-quotes/`: JSON via fetch with a plain-POST fallback.
**Spam control.** No Turnstile on this Worker (no binding), so: honeypot field, a minimum fill time (browser-measured, under 1.5 s is dropped silently), links in notes/name dropped silently, 5 submissions per IP-hash per 24 h, 150 per hour sitewide, same phone or email within 10 minutes ignored. Silent drops return a normal thank-you so bots learn nothing. IPs are only stored as a salted daily hash.
**No ADMIN_KEY binding exists on this Worker**, so the admin CSV export route was NOT built. Read leads with `deploy-scripts/20261206b/export_leads.js` (Cloudflare MCP `execute`; returns CSV text), or the D1 console in the Cloudflare dashboard (account Fsvcobot@outlook.com, D1 septicpricing-db, tables septic_leads and pro_inquiries). If a CSV route is wanted later: add an ADMIN_KEY secret to the Worker, then a GET route that compares a header against it (never put the key in a URL).

**/for-pros/** (indexable, in the sitemap, titled "For Septic Companies: Featured & Verified Listings", FAQPage schema): explains a labeled Featured card at the top of the county page, a verified badge (we match the license number to the state list and confirm contact details with the company; it is a records check, not an endorsement) and forwarded homeowner requests (no volume promise). Form -> `pro_inquiries`. **No prices ("Contact us for pricing"), no payment or Stripe.** `/for-pros/?co=ST/slug` pre-fills from a company page and is noindex (canonical stays `/for-pros/`). Links: company page body and sidebar ("Is this your company? Get featured"), the footer Company column on every page, and the old `/for-septic-companies/` page (copy updated, still live). Privacy page now describes both forms.
**Operational promises on the pages that Harry must honor:** the thank-you says companies "may contact you", and the checkbox lets companies call or text. Until a partner or manual forwarding exists, nobody is contacted. Verified badges and featured cards are not displayed anywhere yet (monetSlots still reads `featured_slots`, which is empty); don't show a "verified" badge for anyone until their license number has been matched to the state list.
**Later plug-in points (not done):** a lead buyer or pay-per-call partner (Angi/HomeAdvisor pro network, a call-tracking network such as Ringba/Invoca/CallRail partners, etc.) can be fed from `septic_leads` WHERE consent=1 AND status='new' by a scheduled Worker or a manual export; for pay-per-call, fill `call_lines` (the county page already renders active call lines labeled "Matching service"). Do not enable until a signed partner exists and the consent wording is checked with that partner's terms.

**Tests (live, 2026-12-06 10:26 AM PT):** real JS submit in headless Chrome at 390 px on a county page, plain curl JSON submit, /for-pros/ submit, honeypot (stored nothing), bad phone (rejected, 422), rate limit and dedupe (local harness), non-JS fallback (local harness). Rows landed with the right county/state from the ZIP; test rows deleted (both tables 0 rows). On 84 sampled pages, title, description, canonical, robots, JSON-LD and H1 were identical to before. Page weight: about +5.5 KB raw per page (home and county pages), no new network requests, no new images or fonts.


> **2026-12-11: now on Hetzner.** See HETZNER-2026-12-11.md. Cloudflare Worker/D1 deploys no longer reach the live site.
