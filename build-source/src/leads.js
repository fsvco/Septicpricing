/** SepticPricing lead capture (2026-12-06): free homeowner quote form (septic_leads) and the /for-pros/ inquiry form (pro_inquiries).
 *  Capture only: nothing here is sent or sold anywhere. Turnstile is not configured on this Worker, so spam control is a
 *  honeypot, a minimum-fill-time check, per-IP and global rate limits, duplicate suppression and a link filter. */
import { CONTENT } from './content.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ST = CONTENT.states;
const ST_SORTED = Object.entries(ST).sort((a, b) => a[1].name.localeCompare(b[1].name));

export const LEAD_CSS = `.lq{scroll-margin-top:84px;background:#fff;border:1px solid #bfe6d1;border-top:4px solid #0f8a5d;border-radius:16px;padding:18px 16px 16px;margin:18px 0;box-shadow:0 6px 22px rgba(15,58,39,.09)}.lq .lq-k{display:inline-block;font-size:11px;letter-spacing:.1em;text-transform:uppercase;font-weight:700;color:#0b6b47;background:#eaf7f0;border-radius:999px;padding:3px 10px}.lq h2{font-size:23px;margin:8px 0 4px}.lq .lq-p{margin:0 0 10px;color:#43524a;font-size:15px}.lq .lq-g{display:grid;grid-template-columns:1fr;gap:0 14px}.lq label{margin-top:10px;font-size:14px}.lq input,.lq select,.lq textarea{max-width:none;font-size:16px;padding:11px 12px}.lq textarea{resize:vertical}.lq .lq-c{display:flex;gap:10px;align-items:flex-start;font-weight:400;font-size:13.5px;line-height:1.45;margin-top:12px}.lq .lq-c input{width:20px;height:20px;margin-top:1px;flex:none}.lq .lq-b{width:100%;margin-top:14px;padding:14px;font-size:17px;border-radius:11px}.lq .lq-s{font-size:12.5px;color:#5c6c64;margin:10px 0 0}.lq .lq-e{color:#9b1c1c;font-weight:600;margin:10px 0 0}.lq .lq-ty h2{margin-top:6px}.hq{margin:16px 0 4px}.hqb{background:#fff;color:#0a2318!important;font-size:16px;padding:13px 22px;box-shadow:0 6px 18px rgba(0,0,0,.25)}.hqb:hover{background:#eaf7f0}.lq-mini{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;background:#f3fbf7;border:1px solid #bfe6d1;border-radius:12px;padding:12px 16px;margin:14px 0}.lq-mini strong{font-size:16px}.pro-ln{font-size:14px;margin:12px 0 0}.pro-ln a{font-weight:600}@media(min-width:640px){.lq{padding:22px 24px 20px}.lq .lq-g{grid-template-columns:1fr 1fr}.lq .lq-w{grid-column:1/-1}.lq .lq-b{width:auto;min-width:240px}}`;

const SERVICES = [['pumping', 'Septic pumping'], ['inspection', 'Inspection'], ['repair', 'Repair'], ['install', 'New system / install'], ['other', 'Something else']];
const URGENCY = [['emergency', 'Emergency (backup or overflow)'], ['week', 'Within a week'], ['month', 'Within a month'], ['planning', 'Just planning']];
const CONSENT_TEXT = 'I agree that local septic companies may contact me by phone, text or email about this request.';
const SVC_OK = new Set(SERVICES.map((x) => x[0])), URG_OK = new Set(URGENCY.map((x) => x[0]));

// The same tiny script serves both forms: JSON submit with a plain-POST fallback.
const JS = `<script>(function(){var t0=Date.now();document.querySelectorAll('form[data-lq]').forEach(function(f){var ts=f.elements.ts;f.addEventListener('submit',function(e){e.preventDefault();if(ts)ts.value=Date.now()-t0;var b=f.querySelector('button[type=submit]'),er=f.querySelector('.lq-e'),o=b.textContent;b.disabled=true;b.textContent='Sending\\u2026';er.hidden=true;fetch(f.action,{method:'POST',body:new FormData(f),headers:{accept:'application/json'}}).then(function(r){return r.json()}).then(function(j){if(j.ok){var h=f.closest('.lq');h.innerHTML=j.html;h.scrollIntoView({block:'nearest'})}else{er.textContent=j.error||'Something went wrong. Please check the form.';er.hidden=false;b.disabled=false;b.textContent=o}}).catch(function(){f.submit()})})})})();</script>`;

/** The homeowner form. ctx: { fips, st, place, from }. Rendered at the top of county/state/home/guide pages. */
export function leadForm(ctx = {}) {
  const place = ctx.place ? ` in ${esc(ctx.place)}` : '';
  return `<section class="lq" id="get-quotes" aria-labelledby="lq-h"><span class="lq-k">Free · no obligation</span><h2 id="lq-h">Get free septic quotes${place}</h2><p class="lq-p">Tell us what you need. Local septic companies may contact you with quotes. It takes about a minute.</p><form method="post" action="/get-septic-quotes/" data-lq="1"><div class="lq-g"><div><label for="lq-zip">ZIP code</label><input id="lq-zip" name="zip" inputmode="numeric" autocomplete="postal-code" pattern="[0-9]{5}" maxlength="5" required placeholder="e.g. 30301"></div><div><label for="lq-svc">What do you need?</label><select id="lq-svc" name="service" required>${SERVICES.map(([v, l]) => `<option value="${v}"${ctx.service === v ? ' selected' : ''}>${l}</option>`).join('')}</select></div><div class="lq-w"><label for="lq-urg">How soon?</label><select id="lq-urg" name="urgency" required>${URGENCY.map(([v, l], i) => `<option value="${v}"${i === 1 ? ' selected' : ''}>${l}</option>`).join('')}</select></div><div><label for="lq-name">Your name</label><input id="lq-name" name="name" autocomplete="name" maxlength="80" required></div><div><label for="lq-ph">Phone</label><input id="lq-ph" name="phone" type="tel" autocomplete="tel" inputmode="tel" maxlength="20" required></div><div class="lq-w"><label for="lq-em">Email</label><input id="lq-em" name="email" type="email" autocomplete="email" maxlength="120" required></div><div class="lq-w"><label for="lq-no">Notes (optional)</label><textarea id="lq-no" name="notes" rows="2" maxlength="500" placeholder="Tank size, last pumped, anything we should know"></textarea></div></div><div class="hp" aria-hidden="true"><label>Website<input name="website" tabindex="-1" autocomplete="off"></label></div><input type="hidden" name="ts" value=""><input type="hidden" name="from" value="${esc(ctx.from || '')}"><input type="hidden" name="st" value="${esc(ctx.st || '')}"><input type="hidden" name="fips" value="${esc(ctx.fips || '')}"><label class="lq-c"><input type="checkbox" name="consent" value="1" required><span>${CONSENT_TEXT}</span></label><button class="btn lq-b" type="submit">Get my free quotes</button><p class="lq-e" role="alert" hidden></p><p class="lq-s">Free to request, no obligation to hire anyone. Your details are used to contact you about this request and may be shared with septic companies serving your area. See our <a href="/privacy/">privacy page</a>. SepticPricing is a directory, not a septic contractor.</p></form></section>${JS}`;
}

/** A slim link back to the form, for placing after price tables. */
export function leadMini(label = 'Want quotes from local septic companies?') {
  return `<div class="lq-mini"><strong>${esc(label)}</strong><a class="btn" href="#get-quotes">Get free quotes ↑</a></div>`;
}

export function proLink(ref) {
  return `<p class="pro-ln">Is this your company? <a href="/for-pros/${ref ? `?co=${encodeURIComponent(ref)}` : ''}" rel="nofollow">Get featured →</a></p>`;
}

/** Original copy for /for-pros/ (no prices, no payment). */
export function proPageBody(pre = {}) {
  const v = (k) => esc(pre[k] || '');
  const form = `<section class="lq" id="request" aria-labelledby="pro-h"><span class="lq-k">Request a listing upgrade</span><h2 id="pro-h">Tell us about your company</h2><p class="lq-p">This starts a conversation. Nothing is charged here, and there is no checkout on this page.</p><form method="post" action="/for-pros/" data-lq="1"><div class="lq-g"><div class="lq-w"><label for="pr-co">Company name</label><input id="pr-co" name="company" maxlength="120" required value="${v('company')}"></div><div><label for="pr-lic">License or permit number</label><input id="pr-lic" name="license_no" maxlength="80" required value="${v('license_no')}"></div><div><label for="pr-st">License state</label><select id="pr-st" name="state" required><option value="">Choose…</option>${ST_SORTED.map(([ab, s]) => `<option value="${ab}"${pre.state === ab ? ' selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div><div class="lq-w"><label for="pr-ct">Counties you want to be featured in</label><input id="pr-ct" name="counties" maxlength="300" required placeholder="e.g. Cobb, Fulton, Cherokee" value="${v('counties')}"></div><div><label for="pr-nm">Your name</label><input id="pr-nm" name="contact_name" autocomplete="name" maxlength="80" required></div><div><label for="pr-ph">Phone</label><input id="pr-ph" name="phone" type="tel" autocomplete="tel" maxlength="20" required></div><div><label for="pr-em">Email</label><input id="pr-em" name="email" type="email" autocomplete="email" maxlength="120" required></div><div><label for="pr-web">Website (optional)</label><input id="pr-web" name="website" maxlength="160" placeholder="example.com"></div><div class="lq-w"><label for="pr-int">What are you interested in?</label><select id="pr-int" name="interest" required><option value="both">Featured placement and verified badge</option><option value="featured">Featured placement</option><option value="verified">Verified badge</option><option value="leads">Receiving homeowner requests</option></select></div><div class="lq-w"><label for="pr-msg">Anything else? (optional)</label><textarea id="pr-msg" name="message" rows="2" maxlength="500"></textarea></div></div><div class="hp" aria-hidden="true"><label>Website 2<input name="url2" tabindex="-1" autocomplete="off"></label></div><input type="hidden" name="ts" value=""><input type="hidden" name="co_ref" value="${v('co_ref')}"><label class="lq-c"><input type="checkbox" name="consent" value="1" required><span>I am authorized to ask about listing upgrades for this company, and SepticPricing may contact me about it.</span></label><button class="btn lq-b" type="submit">Request a featured or verified listing</button><p class="lq-e" role="alert" hidden></p><p class="lq-s">We use these details only to reply about your request. See our <a href="/privacy/">privacy page</a>.</p></form></section>${JS}`;
  const faq = [
    ['Is my company already listed?', 'If your company holds a license or permit on one of the state lists we import, it already has a free listing page built from that record. Upgrades are optional and never required to stay listed.'],
    ['Does a featured spot change the license data?', 'No. A featured card is shown separately from the license-record list and is always labeled as a paid placement. It never changes a company\'s license details or the order of the main list.'],
    ['What does verified mean?', 'It means we matched your license number to the state record and confirmed your phone and email with you. It is a records check, not a quality rating, a review or an endorsement.'],
    ['What does it cost?', 'Contact us for pricing. Submit the form and we will reply by email.'],
  ];
  const body = `<h1>For septic companies: get featured in your county</h1><p class="lede">SepticPricing lists state-licensed septic companies by county and gets homeowners comparing septic pumping and inspection prices. Licensed companies can ask for a featured spot, a verified badge, and forwarded homeowner requests.</p><p><a class="btn" href="#request">Request a listing upgrade ↓</a></p><h2>What you can request</h2><div class="grid"><div class="card"><div class="ci">📍</div><h3>Top placement in your county</h3><p>A clearly labeled "Featured" card at the top of the county page, above the license-record list, with your phone number and a link to your profile.</p></div><div class="card"><div class="ci">✅</div><h3>A verified badge</h3><p>After we match your license number to the state list and confirm your contact details with you, your profile can carry a badge that says so.</p></div><div class="card"><div class="ci">📨</div><h3>Homeowner requests, forwarded</h3><p>When homeowners in your counties ask for quotes through our free form, we can pass their request to you. Volume varies by county and season, and we can't promise a number of requests.</p></div></div><h2>How it works</h2><ol><li><strong>Send the form below.</strong> Tell us your license number and the counties you serve.</li><li><strong>We check the record.</strong> We look up your license on the state list and reply by email.</li><li><strong>We agree the details.</strong> Pricing, terms and start date are agreed with you directly. Contact us for pricing.</li></ol><h2>Ground rules we keep</h2><ul><li>Featured placements are always labeled as paid placements.</li><li>Only companies that appear on an official state license list are eligible. Lapsed or unlicensed businesses are not.</li><li>We do not sell reviews or star ratings, and we never edit a company's license record.</li><li>A listing, featured spot or badge is not an endorsement of the company's work.</li></ul>${form}<h2>Questions</h2>${faq.map(([q, a], i) => `<details class="q"${i === 0 ? ' open' : ''}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}<p class="small">Looking for your own listing? Find it from the <a href="/states/">states list</a> and use the "Is this your company?" link on its page to start with your details filled in.</p>`;
  return { body, faq };
}

// ---------- server side ----------
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const cleanMulti = (s, n) => String(s ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').replace(/[ \t]+/g, ' ').trim().slice(0, n);
const normPhone = (s) => { let d = String(s || '').replace(/\D/g, ''); if (d.length === 11 && d[0] === '1') d = d.slice(1); return /^[2-9]\d{9}$/.test(d) ? d : null; };
const fmtPhone = (d) => `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
const EMAIL_RE = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[A-Za-z]{2,}$/;
const URL_RE = /https?:\/\/|www\.|<a\s|\[url/i;

async function ipHash(req, env) {
  const ip = req.headers.get('cf-connecting-ip') || '';
  const day = new Date().toISOString().slice(0, 10);
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip + '|' + day + '|' + (env.HASH_SALT || 'sp')));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}
async function readForm(req) {
  const ct = req.headers.get('content-type') || '';
  if (!/form/.test(ct)) return null;
  const f = await req.formData(); const o = {};
  for (const [k, v] of f.entries()) if (typeof v === 'string' && !(k in o)) o[k] = v;
  return o;
}
// ts = milliseconds the visitor spent on the page before submitting (measured in the browser, so clock skew doesn't matter).
const tooFast = (f) => { const t = parseInt(f.ts, 10); return Number.isFinite(t) && t >= 0 && t < 1500; };
const safeFrom = (s) => { s = String(s || ''); return /^\/[A-Za-z0-9\-_\/.]*$/.test(s) ? s.slice(0, 200) : ''; };

export function thanksHtml({ first, county, state, stateSlug, countySlug }) {
  const links = [];
  if (county && stateSlug && countySlug) links.push(`<a href="/${esc(stateSlug)}/${esc(countySlug)}/">Licensed septic companies in ${esc(county)}, ${esc(state)}</a>`);
  links.push('<a href="/septic-cost-estimator/">Septic cost estimator</a>', '<a href="/guides/septic-tank-pumping-cost/">Pumping cost guide</a>');
  return `<div class="lq-ty" role="status"><span class="lq-k">Request saved</span><h2>Thanks${first ? ', ' + esc(first) : ''}. We've got your request.</h2><p>Local septic companies may contact you at the phone number or email you gave us. We can't promise a reply time or how many companies will respond, and any quote is between you and that company. You don't have to hire anyone.</p><p>While you wait: ${links.join(' · ')}.</p></div>`;
}
const proThanks = (first) => `<div class="lq-ty" role="status"><span class="lq-k">Request received</span><h2>Thanks${first ? ', ' + esc(first) : ''}.</h2><p>We'll check your license number against the state record and email you about next steps. Nothing has been charged, and no listing has changed yet.</p></div>`;

/** POST /get-septic-quotes/ → { ok, error?, html? } with an HTTP status */
export async function submitQuote(req, env) {
  const f = await readForm(req);
  if (!f) return { status: 400, ok: false, error: 'Please use the form on the page.' };
  const first = clean(f.name, 80).split(' ')[0];
  // Bots: pretend success, store nothing.
  if (f.website || tooFast(f)) return { status: 200, ok: true, html: thanksHtml({ first }) };
  const name = clean(f.name, 80), notes = cleanMulti(f.notes, 500), email = clean(f.email, 120).toLowerCase(), phone = normPhone(f.phone), zip = clean(f.zip, 10);
  if (name.length < 2) return { status: 422, ok: false, error: 'Please enter your name.' };
  if (!/^\d{5}$/.test(zip)) return { status: 422, ok: false, error: 'Please enter a 5-digit ZIP code.' };
  if (!SVC_OK.has(f.service)) return { status: 422, ok: false, error: 'Please choose the service you need.' };
  if (!URG_OK.has(f.urgency)) return { status: 422, ok: false, error: 'Please choose how soon you need it.' };
  if (!phone) return { status: 422, ok: false, error: 'Please enter a 10-digit US phone number.' };
  if (!EMAIL_RE.test(email)) return { status: 422, ok: false, error: 'Please enter a valid email address.' };
  if (f.consent !== '1' && f.consent !== 'on') return { status: 422, ok: false, error: 'Please tick the box so companies are allowed to contact you.' };
  if (URL_RE.test(notes) || URL_RE.test(name)) return { status: 200, ok: true, html: thanksHtml({ first }) }; // link spam: drop silently
  const h = await ipHash(req, env);
  const now = new Date(), nowIso = now.toISOString();
  const dayAgo = new Date(now - 864e5).toISOString(), hourAgo = new Date(now - 36e5).toISOString(), tenAgo = new Date(now - 6e5).toISOString();
  const [r1, r2, r3] = await env.DB.batch([
    env.DB.prepare('SELECT COUNT(*) n FROM septic_leads WHERE ip_hash=? AND created>=?').bind(h, dayAgo),
    env.DB.prepare('SELECT COUNT(*) n FROM septic_leads WHERE created>=?').bind(hourAgo),
    env.DB.prepare('SELECT COUNT(*) n FROM septic_leads WHERE created>=? AND (phone=? OR email=?)').bind(tenAgo, fmtPhone(phone), email),
  ]);
  if ((r1.results[0].n || 0) >= 5 || (r2.results[0].n || 0) >= 150) return { status: 429, ok: false, error: 'Too many requests from your connection today. Please try again tomorrow.' };
  // County/state: the ZIP decides; otherwise fall back to the page the form was on.
  let fips = (await env.DB.prepare('SELECT fips FROM zips WHERE zip=?').bind(zip).first())?.fips || '', how = fips ? 1 : 0; // covered: 1 = county from the ZIP, 2 = county from the page only (ZIP not in our table), 0 = unknown
  if (!fips && /^\d{5}$/.test(String(f.fips || ''))) { fips = f.fips; how = 2; }
  const co = fips ? await env.DB.prepare('SELECT fips,state,name,slug FROM counties WHERE fips=?').bind(fips).first() : null;
  const dupe = (r3.results[0].n || 0) > 0;
  if (!dupe) {
    await env.DB.prepare('INSERT INTO septic_leads(created,zip,service,urgency,name,phone,email,notes,state,fips,county_name,covered,source_page,consent,consent_text,ip_hash,ua,status) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,1,?,?,?,\'new\')')
      .bind(nowIso, zip, f.service, f.urgency, name, fmtPhone(phone), email, notes, co ? co.state : null, co ? co.fips : null, co ? co.name : null, co ? how : 0, safeFrom(f.from), CONSENT_TEXT, h, clean(req.headers.get('user-agent'), 160)).run();
  }
  return { status: 200, ok: true, html: thanksHtml({ first, county: co?.name, state: co?.state, stateSlug: co ? ST[co.state]?.slug : '', countySlug: co?.slug }) };
}

/** POST /for-pros/ */
export async function submitPro(req, env) {
  const f = await readForm(req);
  if (!f) return { status: 400, ok: false, error: 'Please use the form on the page.' };
  const first = clean(f.contact_name, 80).split(' ')[0];
  if (f.url2 || tooFast(f)) return { status: 200, ok: true, html: proThanks(first) };
  const company = clean(f.company, 120), lic = clean(f.license_no, 80), counties = clean(f.counties, 300), cname = clean(f.contact_name, 80), email = clean(f.email, 120).toLowerCase(), phone = normPhone(f.phone), website = clean(f.website, 160), message = cleanMulti(f.message, 500);
  const interest = ['both', 'featured', 'verified', 'leads'].includes(f.interest) ? f.interest : 'both';
  if (company.length < 2) return { status: 422, ok: false, error: 'Please enter your company name.' };
  if (lic.length < 2) return { status: 422, ok: false, error: 'Please enter your license or permit number.' };
  if (!ST[f.state]) return { status: 422, ok: false, error: 'Please choose the state of your license.' };
  if (counties.length < 2) return { status: 422, ok: false, error: 'Please list the counties you serve.' };
  if (cname.length < 2) return { status: 422, ok: false, error: 'Please enter your name.' };
  if (!phone) return { status: 422, ok: false, error: 'Please enter a 10-digit US phone number.' };
  if (!EMAIL_RE.test(email)) return { status: 422, ok: false, error: 'Please enter a valid email address.' };
  if (f.consent !== '1' && f.consent !== 'on') return { status: 422, ok: false, error: 'Please confirm you are authorized to ask for this company.' };
  if (URL_RE.test(message) || URL_RE.test(company)) return { status: 200, ok: true, html: proThanks(first) };
  const h = await ipHash(req, env);
  const now = new Date(), dayAgo = new Date(now - 864e5).toISOString(), tenAgo = new Date(now - 6e5).toISOString();
  const [r1, r2] = await env.DB.batch([
    env.DB.prepare('SELECT COUNT(*) n FROM pro_inquiries WHERE ip_hash=? AND created>=?').bind(h, dayAgo),
    env.DB.prepare('SELECT COUNT(*) n FROM pro_inquiries WHERE created>=? AND (email=? OR (company=? AND license_no=?))').bind(tenAgo, email, company, lic),
  ]);
  if ((r1.results[0].n || 0) >= 3) return { status: 429, ok: false, error: 'Too many requests from your connection today. Please try again tomorrow.' };
  if ((r2.results[0].n || 0) === 0) {
    const ref = /^[A-Z]{2}\/[a-z0-9\-]{1,120}$/.test(String(f.co_ref || '')) ? f.co_ref : '';
    await env.DB.prepare('INSERT INTO pro_inquiries(created,company,license_no,state,counties,contact_name,phone,email,website,interest,message,company_ref,source_page,consent,ip_hash,status) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,1,?,\'new\')')
      .bind(now.toISOString(), company, lic, f.state, counties, cname, fmtPhone(phone), email, website, interest, message, ref, ref ? '/for-pros/?co=' + ref : '/for-pros/', h).run();
  }
  return { status: 200, ok: true, html: proThanks(first) };
}

export const LEAD_GUIDES = new Set(['septic-tank-pumping-cost', 'septic-inspection-cost', 'virginia-septic-inspection', 'septic-inspection-when-selling-a-house', 'minnesota-septic-disclosure-and-compliance-inspections']);
/** Insert the form right after the first price table (when it sits near the top), else after the first section. */
export function injectLead(html, formHtml) {
  const i = html.indexOf('</table></div>');
  if (i > -1 && i < 3000) { const k = i + '</table></div>'.length; return html.slice(0, k) + formHtml + html.slice(k); }
  const h1 = html.indexOf('<h2'); const h2 = h1 > -1 ? html.indexOf('<h2', h1 + 3) : -1;
  if (h2 > -1) return html.slice(0, h2) + formHtml + html.slice(h2);
  const p = html.indexOf('</p>'); if (p > -1) return html.slice(0, p + 4) + formHtml + html.slice(p + 4);
  return formHtml + html;
}
