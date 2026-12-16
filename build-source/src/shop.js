/** SepticPricing shop: sales pages, Stripe Payment Link checkout, webhook fulfillment. */
export const SHOP_SITEMAP = ['/shop/', '/playbook/', '/record-binder/', '/buyer-seller-packet/', '/state-rule-sheets/', '/bundle/'];

const LINKS = {
  playbook: 'https://buy.stripe.com/9B66oI3RP0yT4KY6oK4wM00',
  binder: 'https://buy.stripe.com/00w8wQdspbdxgtG6oK4wM01',
  buyer: 'https://buy.stripe.com/7sYcN67411CX3GUbJ44wM02',
  sheet: 'https://buy.stripe.com/14A00kagdbdxelyeVg4wM03',
  'sheets-set': 'https://buy.stripe.com/eVq4gAagd4P9cdq28u4wM04',
  bundle: 'https://buy.stripe.com/00wfZi7411CX0uIaF04wM05',
};

const STATES = [
  ['NC','North Carolina'],['GA','Georgia'],['FL','Florida'],['AL','Alabama'],
  ['VA','Virginia'],['MO','Missouri'],['MN','Minnesota'],['TX','Texas'],
];

const PRODUCTS = {
  playbook: { sku: 'playbook', name: 'The Septic Pricing Playbook', price: 2900, href: '/playbook/', files: ['guides/playbook.pdf','guides/binder.pdf'], also: 'Includes the 14-page Septic Record Binder.' },
  binder: { sku: 'binder', name: 'Septic Record Binder', price: 900, href: '/record-binder/', files: ['guides/binder.pdf'] },
  buyer: { sku: 'buyer', name: 'Home-Buyer & Seller Packet', price: 1200, href: '/buyer-seller-packet/', files: ['guides/buyer.pdf'] },
  sheet: { sku: 'sheet', name: 'State rule sheet', price: 700, href: '/state-rule-sheets/', files: [] },
  'sheets-set': { sku: 'sheets-set', name: 'Launch-State Rule Sheets (all 8)', price: 1900, href: '/state-rule-sheets/', files: ['guides/sheets-set.pdf'] },
  bundle: { sku: 'bundle', name: 'Homeowner Bundle', price: 4700, href: '/bundle/', files: ['guides/playbook.pdf','guides/binder.pdf','guides/buyer.pdf','guides/sheets-set.pdf'] },
};

const FILE_NAMES = {
  'guides/playbook.pdf': 'The-Septic-Pricing-Playbook.pdf',
  'guides/binder.pdf': 'Septic-Record-Binder.pdf',
  'guides/buyer.pdf': 'Home-Buyer-and-Seller-Packet.pdf',
  'guides/sheets-set.pdf': 'Launch-State-Rule-Sheets.pdf',
};
for (const [code, name] of STATES) {
  const slug = name.toLowerCase().replace(/\s+/g, '-');
  FILE_NAMES['guides/sheets/' + slug + '.pdf'] = slug + '-septic-rule-sheet.pdf';
}

const usd = (cents) => '$' + (cents / 100).toFixed(cents % 100 ? 2 : 0);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function filesFor(sku, stateCode) {
  const p = PRODUCTS[sku];
  if (!p) return [];
  const files = [...p.files];
  if ((sku === 'playbook' || sku === 'sheet') && stateCode) {
    const st = STATES.find(([c]) => c === stateCode);
    if (st) {
      const f = 'guides/sheets/' + st[1].toLowerCase().replace(/\s+/g, '-') + '.pdf';
      if (!files.includes(f)) files.push(f);
    }
  }
  return files;
}

function sample(src, cap) {
  return `<figure><img src="${esc(src)}" alt="${esc(cap)}" loading="lazy" width="1100" height="1423"><figcaption>${esc(cap)}</figcaption></figure>`;
}

function buyBox(sku, note) {
  const p = PRODUCTS[sku];
  const href = LINKS[sku];
  return `<div class="shop-buy">
    <h3>Buy ${esc(p.name)}</h3>
    <div class="shop-price">${usd(p.price)} <span style="font-size:16px;font-weight:600;color:var(--mut)">one-time, USD</span></div>
    <p class="small">${esc(p.also || note || '')} Instant PDF download after payment. All digital ebook purchases are final and non-refundable once purchased and delivered. Educational only — not legal or medical advice.</p>
    <p class="small">Prices do not include tax. If Stripe Tax applies (currently California), tax is added at checkout.</p>
    <p><a class="btn" href="${esc(href)}">Continue to checkout</a></p>
    <p class="small">Checkout is handled by Stripe. You will return here for your download. Stripe also emails a payment receipt.</p>
  </div>`;
}

const CHAPTERS = [
  'The first weekend in a septic house',
  'Map the system without guessing',
  'Read the paper trail',
  'The national numbers, dated',
  'Why your quote is not the national average',
  'How to read a quote and compare two bids',
  'Your pumping interval, not a slogan',
  'Daily habits that change the interval',
  'What a proper pump-out and inspection include',
  'How septic regulation actually works',
  'The eight launch states, in plain English',
  'Special systems: pumps, mounds, and aerobic units',
  'Sort the problem before you spend',
  'Buying a house with a septic system',
  'Selling, disclosing, and handing over the binder',
  'Hiring for a repair or a new system',
  'A simple annual rhythm',
];

export function shopNavLink() { return `<a href="/shop/">Shop</a>`; }

export function shopFooterCol() {
  return `<div><h4>Shop</h4><a href="/shop/">All guides</a><a href="/playbook/">Playbook ($29)</a><a href="/bundle/">Homeowner Bundle ($47)</a><a href="/record-binder/">Record Binder</a><a href="/buyer-seller-packet/">Buyer &amp; Seller Packet</a><a href="/state-rule-sheets/">State rule sheets</a></div>`;
}

export function shopSideCard() {
  return `<a class="card" href="/playbook/"><span class="eb">PDF guide</span><h3 style="margin-top:6px">The Septic Pricing Playbook — $29</h3><p>Fair prices, pumping schedules, and the rules in our eight launch states. The Record Binder is included.</p><div class="ft2">View the Playbook →</div></a><a class="card" href="/bundle/"><span class="eb">Best value</span><h3 style="margin-top:6px">Homeowner Bundle — $47</h3><p>The Playbook plus the Buyer &amp; Seller Packet and all eight state rule sheets.</p><div class="ft2">View the bundle →</div></a>`;
}

export function shopToolCta() {
  return `<div class="box" style="margin:24px 0"><span class="tag">Paid guide</span><p style="margin:8px 0 0"><strong><a href="/playbook/">The Septic Pricing Playbook ($29)</a></strong> walks through how to read a quote and what public rules say in our eight launch states. The Record Binder is included. Or get <a href="/bundle/">everything in the $47 Homeowner Bundle</a>. Digital purchases are final and non-refundable. Educational only.</p></div>`;
}

export function shopGuideCta(slug) {
  const sale = ['buying-a-house-with-a-septic-system','septic-inspection-when-selling-a-house','minnesota-septic-disclosure-and-compliance-inspections'].includes(slug);
  if (sale) {
    return `<div class="box" style="margin:24px 0"><span class="tag">Paid packet</span><p style="margin:8px 0 0">Need a checklist for a house on septic? The <a href="/buyer-seller-packet/">Home-Buyer &amp; Seller Packet is $12</a>. It is also in the <a href="/bundle/">$47 Homeowner Bundle</a> with the Playbook and state rule sheets. Digital purchases are final and non-refundable. Educational only.</p></div>`;
  }
  return shopToolCta();
}

export function shopThankYouExtra() {
  return `<p style="margin-top:12px">If you want help judging whether a quote is in a published range, see <a href="/playbook/">The Septic Pricing Playbook ($29)</a> or the <a href="/bundle/">Homeowner Bundle ($47)</a>.</p>`;
}

function pageCatalog() {
  const cards = ['playbook','binder','buyer','sheets-set','bundle'].map((s) => {
    const p = PRODUCTS[s];
    return `<article class="card"><h3><a href="${p.href}">${esc(p.name)}</a></h3><div class="shop-price" style="font-size:28px">${usd(p.price)}</div><p>${esc(p.also || '')}</p><p><a class="btn sm" href="${p.href}">View</a></p></article>`;
  }).join('');
  const body = `<div class="shop-plist">${cards}</div>
    <p>These are original SepticPricing guides. They use cited national cost ranges, the Ohio State Extension pumping table, and public rules for our eight launch states. They do not copy anyone else's book, and they do not promise that your bill will go down or that a permit will be approved.</p>
    <h2>What you get</h2>
    <ul>
      <li>A PDF, delivered as a signed download link that expires in 7 days (you can ask for a new link if it lapses).</li>
      <li>The Playbook includes the Record Binder. At Stripe checkout you can add one state rule sheet at no extra charge.</li>
      <li>All digital ebook purchases are final and non-refundable once purchased and delivered.</li>
      <li>Stripe emails a payment receipt. Your files appear on the success page after payment.</li>
    </ul>
    <p class="small">Prices are in USD and do not include tax. Stripe Tax is collected only in jurisdictions where Five Six Ventures has a tax registration (currently California).</p>`;
  return { title: 'SepticPricing guides and PDFs', desc: 'The Septic Pricing Playbook, Record Binder, Buyer & Seller Packet, state rule sheets, and the Homeowner Bundle.', body, crumbs: [['Home', '/'], ['Shop', '/shop/']], hero: { pre: '<span class="pill">Digital PDF · Instant download after payment</span>', title: 'Guides for people who want a fair price — and the local rule.', sub: 'One-time payment. Digital purchases are final and non-refundable. No subscription.' }, side: null, cta: false };
}

function pagePlaybook() {
  const ol = `<ol>${CHAPTERS.map((c, i) => `<li><strong>Chapter ${i + 1}.</strong> ${esc(c)}</li>`).join('')}</ol>`;
  const body = `<div class="shop-cols"><div>
    <p>The Septic Pricing Playbook is a 127-page PDF, first edition, November 2026. It is written so you can tell whether a quote is in a published range, keep a pumping schedule that fits your tank, and know what public rules say in our eight launch states.</p>
    <p>National cost figures come from Angi 2026 guides and are dated. Pumping intervals use the EPA’s public rule of thumb and Ohio State University Extension’s AEX-740 table. State rules are summarized from official pages, with a “confirm with your local health department” notice in every state chapter. This book is educational. It is not legal, real-estate, engineering or medical advice, and it does not guarantee savings, a permit, or a result.</p>
    <p>The Record Binder is included. At checkout you can add one state rule sheet at no extra charge.</p>
    <h2>Sample pages</h2>
    <p class="small">These are real pages from the PDF, rendered for this page. They are not a substitute for the book.</p>
    <div class="shop-samples">
      ${sample('/shop/preview/playbook-cover.jpg','Cover')}
      ${sample('/shop/preview/playbook-toc.jpg','Contents')}
      ${sample('/shop/preview/playbook-costs.jpg','Chapter 4 — national cost figures')}
      ${sample('/shop/preview/playbook-interval.jpg','Chapter 7 — pumping interval table')}
      ${sample('/shop/preview/playbook-states.jpg','Chapter 11 — launch-state rules')}
    </div>
    <h2>Chapters</h2>
    <div class="shop-chapters">${ol}</div>
    <p class="small">Plus worked examples, printable worksheets, a source appendix, and a list of facts we could not verify (including that we do not yet have county-level pumping averages, only metro ranges for Minneapolis and Jacksonville).</p>
  </div><div>${buyBox('playbook')}<p class="small">Prefer everything? The <a href="/bundle/">Homeowner Bundle is $47</a>.</p></div></div>`;
  return { title: 'The Septic Pricing Playbook — $29', desc: PRODUCTS.playbook.also, body, crumbs: [['Home', '/'], ['Shop', '/shop/'], ['Playbook', '/playbook/']], hero: { pre: '<span class="pill">Digital PDF · Instant download after payment</span>', title: 'The Septic Pricing Playbook', sub: 'What to pay, what to ask, and what your county requires. 127 pages, plus the Record Binder.' }, side: null, cta: false };
}

function pageBinder() {
  const body = `<div class="shop-cols"><div>
    <p>A 14-page printable binder for the papers a septic house actually needs: the system profile, a site sketch, pumping and inspection logs, repairs, contacts, a guest page, and a year-end review.</p>
    <p>It is included with the Playbook. Buy it separately only if you want the forms without the book.</p>
    <div class="shop-samples">
      ${sample('/shop/preview/binder-cover.jpg','Cover')}
      ${sample('/shop/preview/binder-profile.jpg','How to use / documents')}
      ${sample('/shop/preview/binder-log.jpg','System profile')}
    </div>
  </div><div>${buyBox('binder')}</div></div>`;
  return { title: 'Septic Record Binder — $9', desc: 'Printable logs and a site sketch. Included with the Playbook.', body, crumbs: [['Home', '/'], ['Shop', '/shop/'], ['Record Binder', '/record-binder/']], hero: { pre: '<span class="pill">Digital PDF · Instant download after payment</span>', title: 'Septic Record Binder', sub: 'Printable logs and a site sketch. Included with the Playbook.' }, side: null, cta: false };
}

function pageBuyer() {
  const body = `<div class="shop-cols"><div>
    <p>A 9-page packet for buying or selling a house with a septic system: documents to request, what a useful inspection includes, a seller handover list, and a reminder table of state sale rules as of November 2026.</p>
    <p>It is not a contract and not legal advice. Confirm current rules with the local permit office and your agent.</p>
    <div class="shop-samples">
      ${sample('/shop/preview/buyer-cover.jpg','Cover')}
      ${sample('/shop/preview/buyer-docs.jpg','Document request list')}
    </div>
  </div><div>${buyBox('buyer')}</div></div>`;
  return { title: 'Home-Buyer & Seller Packet — $12', desc: 'What to request, what an inspection should cover, and what to hand over at closing.', body, crumbs: [['Home', '/'], ['Shop', '/shop/'], ['Buyer & Seller Packet', '/buyer-seller-packet/']], hero: { pre: '<span class="pill">Digital PDF · Instant download after payment</span>', title: 'Home-Buyer &amp; Seller Packet', sub: 'What to request, what an inspection should cover, and what to hand over at closing.' }, side: null, cta: false };
}

function pageSheets() {
  const body = `<div class="shop-cols"><div>
    <p>Eight one-page sheets that summarize who issues permits, what happens at sale, license lookups, and — where we have them — state tank-size rules. Dated November 2026, with official sources. Counties can be stricter than the state, so every sheet tells you to confirm with the local office.</p>
    <div class="shop-samples">
      ${sample('/shop/preview/sheets-cover.jpg','Set cover')}
      ${sample('/shop/preview/sheets-nc.jpg','North Carolina sheet')}
    </div>
    <h2>Buy one state, $7</h2>
    <p>Choose your state on the Stripe checkout page.</p>
    <p><a class="btn sm" href="${LINKS.sheet}">Buy one state sheet — $7</a></p>
  </div><div>${buyBox('sheets-set', 'All eight launch states.')}</div></div>`;
  return { title: 'Launch-state rule sheets — $7 each or $19 for all 8', desc: 'NC, GA, FL, AL, VA, MO, MN and TX, in plain English, with sources.', body, crumbs: [['Home', '/'], ['Shop', '/shop/'], ['State rule sheets', '/state-rule-sheets/']], hero: { pre: '<span class="pill">Digital PDF · Instant download after payment</span>', title: 'Launch-state rule sheets', sub: 'NC, GA, FL, AL, VA, MO, MN and TX, in plain English, with sources.' }, side: null, cta: false };
}

function pageBundle() {
  const body = `<div class="shop-cols"><div>
    <p>Everything in the shop: the 127-page Playbook, the Record Binder, the Buyer &amp; Seller Packet, and all eight state rule sheets.</p>
    <ul>
      <li>Playbook $29</li>
      <li>Record Binder $9 (also included with the Playbook)</li>
      <li>Buyer &amp; Seller Packet $12</li>
      <li>State rule sheets, set $19</li>
    </ul>
    <p>À la carte that comes to $76 if you bought the Binder separately as well. The bundle is $47.</p>
    <p class="small">All digital ebook purchases are final and non-refundable once purchased and delivered. The same “educational only” limits apply. No savings or legal guarantees.</p>
  </div><div>${buyBox('bundle')}</div></div>`;
  return { title: 'Homeowner Bundle — $47', desc: 'The Playbook and every companion PDF, one payment.', body, crumbs: [['Home', '/'], ['Shop', '/shop/'], ['Homeowner Bundle', '/bundle/']], hero: { pre: '<span class="pill">Digital PDF · Instant download after payment</span>', title: 'Homeowner Bundle', sub: 'The Playbook and every companion PDF, one payment.' }, side: null, cta: false };
}


function pageCancel() {
  return { title: 'Checkout canceled', desc: 'No charge was made.', body: '<p>Nothing was charged.</p><p><a class="btn" href="/shop/">Return to the shop</a></p>', crumbs: [['Home', '/'], ['Shop', '/shop/']], hero: { title: 'Checkout canceled', sub: 'Nothing was charged.' }, side: null, cta: false, noindex: true };
}

function pageSuccessPending() {
  return { title: 'Thanks — preparing your download', desc: 'Payment is recorded; download links appear when fulfillment finishes.', body: '<p>This page waits for the payment webhook. Refresh in a few seconds. If you close the browser, use the link in your Stripe receipt to return, or email us from the address you used at checkout.</p>', crumbs: [['Home', '/'], ['Shop', '/shop/']], hero: { title: 'Thanks. We are preparing your files.', sub: 'Refresh in a few seconds.' }, side: null, cta: false, noindex: true };
}

function pageSuccess(order) {
  const links = (order.files || []).map((f) => `<p><a class="btn" href="/download/${esc(order.token)}?file=${encodeURIComponent(f)}">Download ${esc(FILE_NAMES[f] || f)}</a></p>`).join('');
  const body = `<div class="box"><strong>${esc(order.name)}</strong> — ${usd(order.amount)}. Payment received.</div>
    <h2>Download</h2>
    <p>These signed links expire in 7 days. If a link lapses, email us from the address you used at checkout and we will send a new one.</p>
    ${links}
    <p class="small">Stripe also emails a payment receipt to <strong>${esc(order.email || 'the email you entered at checkout')}</strong>. We do not send a separate file email yet; your downloads are on this page.</p>
    <p class="small">Digital ebook purchases are final and non-refundable.</p>`;
  return { title: 'Your download', desc: 'Your SepticPricing PDF is ready.', body, crumbs: [['Home', '/'], ['Shop', '/shop/']], hero: { title: 'Your files are ready.', sub: 'Download the PDFs below. Links expire in 7 days.' }, side: null, cta: false, noindex: true };
}

export async function shopPage(env, url) {
  const p = url.pathname;
  if (p === '/shop/' || p === '/shop') return pageCatalog();
  if (p === '/playbook/' || p === '/playbook') return pagePlaybook();
  if (p === '/record-binder/' || p === '/record-binder') return pageBinder();
  if (p === '/buyer-seller-packet/' || p === '/buyer-seller-packet') return pageBuyer();
  if (p === '/state-rule-sheets/' || p === '/state-rule-sheets') return pageSheets();
  if (p === '/bundle/' || p === '/bundle') return pageBundle();
  if (p === '/checkout/cancel' || p === '/checkout/cancel/') return pageCancel();
  if (p === '/checkout/success' || p === '/checkout/success/') {
    const id = url.searchParams.get('session_id') || '';
    const order = id && env.ORDERS ? await env.ORDERS.get('order:' + id, 'json') : null;
    return order ? pageSuccess(order) : pageSuccessPending();
  }
  return null;
}

export function isShopPath(p) {
  return SHOP_SITEMAP.includes(p) || p === '/shop' || p === '/playbook' || p === '/record-binder' || p === '/buyer-seller-packet' || p === '/state-rule-sheets' || p === '/bundle' || p.startsWith('/checkout/') || p.startsWith('/download/') || p.startsWith('/shop/preview/') || p === '/api/stripe-webhook';
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
}
function html(s, status = 200) {
  return new Response(s, { status, headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' } });
}

async function hmacHex(secret, msg) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function timingSafe(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
function b64url(bytes) {
  let s = btoa(String.fromCharCode(...bytes));
  return s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function verifyStripeSig(env, raw, header) {
  const secret = env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return { ok: false, error: 'no webhook secret' };
  const parts = {};
  for (const p of (header || '').split(',')) {
    const [k, v] = p.split('=');
    if (k && v) (parts[k.trim()] ||= []).push(v.trim());
  }
  const t = parts.t && parts.t[0];
  const v1s = parts.v1 || [];
  if (!t || !v1s.length) return { ok: false, error: 'bad header' };
  const expected = await hmacHex(secret, t + '.' + raw);
  if (!v1s.some((v) => timingSafe(expected, v))) return { ok: false, error: 'mismatch' };
  const age = Math.abs(Date.now() / 1000 - Number(t));
  if (age > 300) return { ok: false, error: 'timestamp' };
  return { ok: true };
}

function stateFromSession(session) {
  const fields = session.custom_fields || [];
  const f = fields.find((x) => x.key === 'state');
  return (f && f.dropdown && f.dropdown.value) || session.metadata?.state || '';
}

async function fulfill(env, origin, session) {
  const sku = session.metadata?.sku;
  const email = session.customer_details?.email || session.customer_email || '';
  const state = stateFromSession(session);
  const product = PRODUCTS[sku];
  if (!product) throw new Error('Unknown sku');
  const files = filesFor(sku, state);
  const recKey = 'order:' + session.id;
  const existing = await env.ORDERS.get(recKey, 'json');
  if (existing) return existing;
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  const token = b64url(bytes);
  const exp = Date.now() + 7 * 24 * 60 * 60 * 1000;
  const order = {
    id: session.id,
    sku, email, state,
    name: product.name,
    amount: session.amount_total || product.price,
    files, token, exp,
    downloadUrl: origin + '/download/' + token,
    created: Date.now(),
  };
  await env.ORDERS.put(recKey, JSON.stringify(order), { expiration: Math.floor(exp / 1000) + 30 * 24 * 3600 });
  await env.ORDERS.put('token:' + token, JSON.stringify({ orderId: session.id, files, email, exp }), { expiration: Math.floor(exp / 1000) });
  return order;
}

async function handleWebhook(req, env, url) {
  const raw = await req.text();
  const sig = req.headers.get('stripe-signature') || '';
  const ver = await verifyStripeSig(env, raw, sig);
  if (!ver.ok) return json({ ok: false, error: ver.error }, 400);
  let ev;
  try { ev = JSON.parse(raw); } catch { return json({ ok: false, error: 'json' }, 400); }
  if (ev.type !== 'checkout.session.completed' && ev.type !== 'checkout.session.async_payment_succeeded') {
    return json({ ok: true, ignored: ev.type });
  }
  const session = ev.data && ev.data.object;
  if (!session || session.payment_status !== 'paid') return json({ ok: true, skipped: 'not paid' });
  if (session.metadata?.app && session.metadata.app !== 'septicpricing') return json({ ok: true, ignored: 'other app' });
  const order = await fulfill(env, new URL(url.origin).origin, session);
  return json({ ok: true, id: order.id });
}

async function handleDownload(env, token, fileParam) {
  if (!env.ORDERS || !env.GUIDES) return html('<p>Downloads are not configured.</p>', 500);
  const rec = await env.ORDERS.get('token:' + token, 'json');
  if (!rec) return html('<p>This download link is missing or has expired. Email us from your checkout address for a new one.</p>', 404);
  if (rec.exp && Date.now() > rec.exp) return html('<p>This download link has expired. Email us from your checkout address for a new one.</p>', 410);
  const files = rec.files || [];
  if (!fileParam) {
    if (files.length === 1) fileParam = files[0];
    else {
      const links = files.map((f) => `<p><a class="btn" href="/download/${esc(token)}?file=${encodeURIComponent(f)}">Download ${esc(FILE_NAMES[f] || f)}</a></p>`).join('');
      return html(`<!doctype html><meta charset="utf-8"><title>Downloads</title><meta name="robots" content="noindex"><body style="font-family:system-ui;padding:40px;max-width:640px"><h1>Your files</h1>${links}</body>`);
    }
  }
  if (!files.includes(fileParam)) return html('<p>That file is not in this order.</p>', 403);
  const obj = await env.GUIDES.get(fileParam);
  if (!obj) return html('<p>The file is not in storage yet.</p>', 404);
  const name = FILE_NAMES[fileParam] || 'download.pdf';
  return new Response(obj.body, { headers: { 'content-type': obj.httpMetadata?.contentType || 'application/pdf', 'content-disposition': `attachment; filename="${name}"`, 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
}

async function handlePreview(env, name) {
  if (!/^[a-z0-9-]+\.jpg$/.test(name)) return new Response('Not found', { status: 404, headers: { 'x-robots-tag': 'noindex' } });
  if (!env.GUIDES) return new Response('No store', { status: 500 });
  const obj = await env.GUIDES.get('previews/' + name);
  if (!obj) return new Response('Not found', { status: 404, headers: { 'x-robots-tag': 'noindex' } });
  return new Response(obj.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=86400', 'x-robots-tag': 'noindex' } });
}

export async function handleShopApi(req, env, url) {
  const p = url.pathname;
  if (req.method === 'POST' && p === '/api/stripe-webhook') return handleWebhook(req, env, url);
  if (p.startsWith('/download/')) return handleDownload(env, decodeURIComponent(p.slice('/download/'.length).replace(/\/$/, '')), url.searchParams.get('file'));
  if (p.startsWith('/shop/preview/')) return handlePreview(env, p.slice('/shop/preview/'.length));
  return null;
}
