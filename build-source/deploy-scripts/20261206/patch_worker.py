import re
P='/workspace/septicpricing/site/src/worker.js'
s=open(P).read()
def rep(old,new,count=1):
    global s
    n=s.count(old)
    assert n==count, (n, old[:120])
    s=s.replace(old,new)

# 0. BUILD
rep("const BUILD = '2026-12-05-keyfacts';", "const BUILD = '2026-12-06-pumpers1';")

# 1. CSS
rep("table.kft{", ".chip.tp{font-weight:600}.chip.tp-pumper,.chip.tp-both{background:#d4f2e1;color:#075c3c}.chip.tp-installer,.chip.tp-unknown,.chip.tp-other{background:#eef1ef;color:#3d4a44}.box.cgl{margin-top:14px}.box.cgl a{font-weight:600}.cgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;margin-top:18px}table.kft{")

# 2. helpers after svcTags
old="const svcTags = (s) => (s || '').split(', ').filter(Boolean).map((t) => `<span class=\"chip\">${esc(t)}</span>`).join('');"
new=old+r"""
// ---- Service type from the license record (2026-12-06). Only the official license/permit type decides it. ----
const PUMP_RE = /pumper|hauler|maintainer \(pumping\)/i, INST_RE = /installer/i, MAINT_RE = /inspector|service provider|maintenance provider/i;
function svcType(lt) { lt = String(lt || ''); const p = PUMP_RE.test(lt), i = INST_RE.test(lt), m = MAINT_RE.test(lt); if (p && i) return 'both'; if (p) return 'pumper'; if (i && !m) return 'installer'; if (i || m || /designer/i.test(lt)) return 'other'; return 'unknown'; }
const isPumpType = (t) => t === 'pumper' || t === 'both';
const TYPE_RANK = { pumper: 0, both: 0, other: 1, unknown: 2, installer: 3 };
const PUMP_LISTS = new Set(['GA', 'AL', 'NC', 'MN']); // state rosters we import that include a pumping license or approval
const typeLabel = (t, st) => t === 'pumper' ? 'Licensed pumper' : t === 'both' ? 'Licensed pumper & installer' : t === 'installer' ? (PUMP_LISTS.has(st) ? 'Installer (not on the pumper list)' : 'Licensed installer') : t === 'other' ? 'Inspection, design or maintenance' : 'License type not itemized';
const typeChip = (c) => { const t = svcType(c.license_types); return `<span class="chip tp tp-${t}">${esc(typeLabel(t, c.state))}</span>`; };
const byType = (a, b) => TYPE_RANK[svcType(a.license_types)] - TYPE_RANK[svcType(b.license_types)] || (b.phone ? 1 : 0) - (a.phone ? 1 : 0) || String(a.name).localeCompare(String(b.name));
const costGuideBox = (place) => `<div class="box cgl"><strong>📘 Full cost guides${place ? ` (they apply in ${esc(place)})` : ''}:</strong> <a href="/guides/septic-tank-pumping-cost/">Septic tank pumping cost</a> (by tank size, region and metro) · <a href="/guides/septic-inspection-cost/">Septic inspection cost</a> (by inspection type and state)</div>`;
const VA_INSP = '/guides/virginia-septic-inspection/';"""
rep(old,new)

# 3. company card chip
rep("${esc(c.state)}</div>${c.phone ? `<div class=\"ph\">📞 <a href=\"tel:${esc(c.phone)}\">${esc(c.phone)}</a></div>` : '<div class=\"meta\">No phone in the state record</div>'}<div>${svcTags(c.services)}</div>",
    "${esc(c.state)}</div>${c.phone ? `<div class=\"ph\">📞 <a href=\"tel:${esc(c.phone)}\">${esc(c.phone)}</a></div>` : '<div class=\"meta\">No phone in the state record</div>'}<div>${typeChip(c)}${svcTags(c.services)}</div>")

# 4. nav
rep('<nav aria-label="Main"><a href="/">Home</a><a href="/states/">Find a Company</a><a href="/septic-cost-estimator/">Cost Estimator</a>',
    '<nav aria-label="Main"><a href="/states/">Find a Company</a><a href="/guides/septic-tank-pumping-cost/">Pumping Cost</a><a href="/guides/septic-inspection-cost/">Inspection Cost</a><a href="/septic-cost-estimator/">Cost Estimator</a>')

# 5. home cost section
rep('<section class="band alt"><div class="wrap"><div class="ctr"><span class="eb">Learn more</span><h2>Septic guides and cost estimates</h2>',
    '<section class="band"><div class="wrap"><div class="ctr"><span class="eb">What it costs</span><h2>Septic pumping and inspection costs</h2><p>Sourced 2026 price ranges by tank size, inspection type, state and metro, with what each figure includes.</p></div><div class="cgrid"><a class="card" href="/guides/septic-tank-pumping-cost/"><div class="ci">🚛</div><h3>Septic tank pumping cost</h3><p>National and metro ranges, cost by tank size, add-on fees and how to compare quotes.</p><div class="ft2">Read the pumping cost guide →</div></a><a class="card" href="/guides/septic-inspection-cost/"><div class="ci">🔍</div><h3>Septic inspection cost</h3><p>Routine vs. home-sale inspections, cost by state, what a thorough inspection covers.</p><div class="ft2">Read the inspection cost guide →</div></a></div></div></section><section class="band alt"><div class="wrap"><div class="ctr"><span class="eb">Learn more</span><h2>Septic guides and cost estimates</h2>')

# 6. state page cost block
rep("${await priceBlock(env, ab, null, s.name)}${about}", "${await priceBlock(env, ab, null, s.name)}${costGuideBox(s.name)}${about}")

# 7. county page
rep("  const based = b1.results, serving = b2.results, auth = b3.results;\n",
"""  const based = b1.results, serving = b2.results, auth = b3.results;
  based.sort(byType); serving.sort(byType);
  const tc = { pumper: 0, both: 0, installer: 0, other: 0, unknown: 0 };
  for (const x of based) tc[svcType(x.license_types)]++;
  const np = tc.pumper + tc.both, ni = tc.installer, no = tc.other + tc.unknown;
  const isVA = ab === 'VA'; // VA-only inspection wording (GSC inspection queries, approved 2026-12-03)
""")
rep("""    [`How many licensed septic companies are based in ${place}?`, `${based.length} businesses or licensees on the ${s.name} state list have their business location in ${c.name}${serving.length ? `, and ${c.n_serving} more list it as a service area` : ''}.`],""",
"""    [`How many licensed septic companies are based in ${place}?`, `${based.length} businesses or licensees on the ${s.name} state list have their business location in ${c.name}${serving.length ? `, and ${c.n_serving} more list it as a service area` : ''}.${based.length ? ` By license type: ${[np || PUMP_LISTS.has(ab) ? `${np} licensed to pump septic tanks` : '', ni ? `${ni} ${PUMP_LISTS.has(ab) ? 'installers not on the pumper list' : (ni === 1 ? 'installer' : 'installers')}` : '', tc.other ? `${tc.other} licensed for inspection, design or maintenance` : '', tc.unknown ? `${tc.unknown} whose license type the list doesn't itemize` : ''].filter(Boolean).join(', ')}.` : ''}`],
    ...(isVA ? [[`Who can do a septic inspection for a home sale in ${place}?`, `Under Virginia Code § 59.1-310.9(A), only individuals with a valid Virginia onsite sewage system operator, onsite sewage system installer or onsite soil evaluator license may perform a septic inspection connected to a sale or refinancing. The licensees listed on this page come from DPOR's onsite sewage system installer lists. The law also requires a signed contract that says a complete inspection requires pumping the tank, and a written report within 10 business days.`]] : []),""")
rep("name: `Licensed septic companies based in ${place}`,", "name: `Licensed septic businesses based in ${place}, pumpers first`,")
old_list="""${sec('🏢', 'State-licensed', `Licensed septic companies based in ${esc(c.name)}`, 'companies')}${based.length ? `<div class="grid g2">${list.map((x) => companyCard(x, false, c.name)).join('')}</div>` : '<p>No licensees on the state list have their business location here.</p>'}"""
rep(old_list, "${listHtml}")
rep("  const withPhone = based.filter((x) => x.phone).length;\n",
"""  const withPhone = based.filter((x) => x.phone).length;
  const gridOf = (arr) => `<div class="grid g2">${arr.map((x) => companyCard(x, false, c.name)).join('')}</div>`;
  const pumpList = list.filter((x) => isPumpType(svcType(x.license_types))), restList = list.filter((x) => !isPumpType(svcType(x.license_types)));
  const restHead = ni && !no ? `Licensed septic installers based in ${esc(c.name)}` : no && !ni ? `Licensed septic businesses based in ${esc(c.name)}` : `Installers and other licensees based in ${esc(c.name)}`;
  const restNote = PUMP_LISTS.has(ab)
    ? `These licensees are on the ${esc(s.name)} list for installation, design, inspection or maintenance, not for pumping. For a routine pump-out, start with the pumping list${np ? ' above' : ' of a neighboring county or the "also licensed to serve" list below'}.`
    : isVA ? `Virginia's DPOR rosters list onsite sewage system installers and don't record pumping, so ask whether a company also pumps. A licensed installer is one of the license types Virginia law allows to do a septic inspection for a home sale (<a href="${VA_INSP}">Virginia inspection rules</a>).`
    : tc.unknown && !ni ? `The ${esc(s.name)} list we use doesn't say which businesses pump and which install. Ask when you call.`
    : `The ${esc(s.name)} roster we use covers installation and related licenses and doesn't record pumping, so a company here may also pump. Ask when you call.`;
  const listHtml = !based.length ? `${sec('🏢', 'State-licensed', `Licensed septic companies based in ${esc(c.name)}`, 'companies')}<p>No licensees on the state list have their business location here.</p>`
    : np ? `${sec('🚛', 'Pumping', `Septic pumping companies based in ${esc(c.name)}`, 'companies')}<p class="small">${np} ${np === 1 ? 'business holds' : 'businesses hold'} a septic pumping license or approval on the ${esc(s.name)} list. They're listed first.</p>${gridOf(pumpList)}${restList.length ? `${sec('🏗️', 'Installation and other licenses', restHead, 'installers')}<p class="small">${restNote}</p>${gridOf(restList)}` : ''}`
    : `${sec('🏢', 'State-licensed', restHead, 'companies')}${PUMP_LISTS.has(ab) ? `<p class="note">None of the licensees based in ${esc(c.name)} are on the ${esc(s.name)} pumper list. ${restNote}</p>` : `<p class="small">${restNote}</p>`}${gridOf(restList)}`;
""")
rep("${await priceBlock(env, ab, c.fips, c.name)}<div class=\"box estcta\">", "${await priceBlock(env, ab, c.fips, c.name)}${costGuideBox(place)}<div class=\"box estcta\">")
# VA top box
rep("""${c.indexable ? '' : '<p class="note">This page is not indexed yet. It needs at least 3 licensed companies based here and a confirmed local permit office.</p>'}${await monetSlots(env, c.fips)}""",
"""${c.indexable ? '' : '<p class="note">This page is not indexed yet. It needs at least 3 licensed companies based here and a confirmed local permit office.</p>'}${isVA ? `<div class="box"><strong>Buying or selling in ${esc(c.name)}?</strong> Virginia law sets who may do a septic inspection for a sale and what it must cover. <a href="${VA_INSP}">Read the Virginia septic inspection guide →</a></div>` : ''}${await monetSlots(env, c.fips)}""")
rep("  const isVA = ab === 'VA'; // VA-only inspection wording (GSC inspection queries, approved 2026-12-03)\n  const cn = based.length;\n", "  const cn = based.length;\n")
old_title="""  const ctitle = isVA
    ? pick60([`Septic Pumping & Inspection in ${c.name}, ${ab}: ${cn} Companies`, `Septic Inspection & Pumping in ${c.name}, ${ab}`, `Septic Inspection in ${c.name}, ${ab}`], `Septic Inspection in ${c.name}, ${ab}`)
    : pick60([`Septic Pumping in ${c.name}, ${ab}: ${cn} Licensed Companies`, `Septic Pumping in ${c.name}, ${ab}: ${cn} Companies`, `Septic Pumping in ${c.name}, ${ab}`], `Septic Pumping in ${c.name}, ${ab}`);"""
new_title="""  // 2026-12-06: titles/H1 now describe what is actually listed (pumpers vs installers), from the license types.
  const cnm = c.name, ctitle = isVA
    ? pick60([`Septic Inspection & Installers in ${cnm}, ${ab}: ${cn} Licensed`, `Septic Inspection & Installers in ${cnm}, ${ab}`, `Septic Inspection in ${cnm}, ${ab}`], `Septic Inspection in ${cnm}, ${ab}`)
    : np && (ni || no) ? pick60([`Septic Pumping & Installers in ${cnm}, ${ab}: ${np} Pumpers`, `Septic Pumping & Installers in ${cnm}, ${ab}`, `Septic Pumpers in ${cnm}, ${ab}`], `Septic Pumpers in ${cnm}, ${ab}`)
    : np ? pick60([`Septic Pumping in ${cnm}, ${ab}: ${np} Licensed Pumpers`, `Septic Pumping in ${cnm}, ${ab}: ${np} Pumpers`, `Septic Pumping in ${cnm}, ${ab}`], `Septic Pumping in ${cnm}, ${ab}`)
    : ni && !no ? pick60([`Septic Installers in ${cnm}, ${ab}: ${ni} Licensed`, `Septic Installers in ${cnm}, ${ab}`], `Septic Installers in ${cnm}, ${ab}`)
    : pick60([`Septic Companies in ${cnm}, ${ab}: ${cn} Licensed`, `Septic Companies in ${cnm}, ${ab}`], `Septic Companies in ${cnm}, ${ab}`);
  const typeSum = [np ? `${np} licensed ${np === 1 ? 'pumper' : 'pumpers'}` : '', ni ? `${ni} ${ni === 1 ? 'installer' : 'installers'}` : '', no ? `${no} other ${no === 1 ? 'licensee' : 'licensees'}` : ''].filter(Boolean).join(', ');
  const h1 = isVA ? `Septic inspection and licensed septic installers in ${esc(place)}` : np && (ni || no) ? `Septic pumping companies and installers in ${esc(place)}` : np ? `Septic pumping companies in ${esc(place)}` : ni && !no ? `Licensed septic installers in ${esc(place)}` : `Licensed septic companies in ${esc(place)}`;"""
rep(old_title,new_title)
rep("""hero: { pre: `<span class="pill">📍 ${esc(s.name)} county</span>`, title: `Septic pumping and licensed septic companies in ${esc(place)}`, sub: `${based.length} licensed septic ${based.length === 1 ? 'business' : 'businesses'} based in ${esc(c.name)}""",
    """hero: { pre: `<span class="pill">📍 ${esc(s.name)} county</span>`, title: h1, sub: `${based.length} licensed septic ${based.length === 1 ? 'business' : 'businesses'}${typeSum && based.length ? ` (${typeSum})` : ''} based in ${esc(c.name)}""")
rep("""post: statePills([['🏢', String(based.length), based.length === 1 ? 'company' : 'companies', true], """,
    """post: statePills([np ? ['🚛', String(np), np === 1 ? 'pumper' : 'pumpers', true] : null, ['🏢', String(based.length), based.length === 1 ? 'licensee' : 'licensees', !np], """)
# county desc (non-VA)
rep(""": `${based.length} state-licensed septic companies based in ${place}, who issues septic permits there, ${s.name} septic rules and sourced pumping prices.`""",
    """: np ? `${np} licensed septic ${np === 1 ? 'pumper' : 'pumpers'}${ni + no ? ` and ${ni + no} installers or other licensees` : ''} based in ${place}, who issues septic permits there, ${s.name} rules and sourced pumping prices.` : `${based.length} state-licensed septic businesses based in ${place}, who issues septic permits there, ${s.name} septic rules and sourced pumping prices.`""")

# 8. company page
rep("  const others = county ? r4.results : [];\n", "  const others = county ? r4.results.sort(byType) : [];\n  const ctype = svcType(c.license_types);\n")
rep("""  const cotitle = pick60([`${c.name}${cw} | Septic License Record`, `${c.name}${cw} | Septic Company`, `${c.name}, ${ab} | Septic License Record`, `${c.name}, ${ab} Septic Company`], sTrunc(c.name, 60 - sLen(`, ${ab}`)) + `, ${ab}`);""",
"""  const tLab = { pumper: 'Septic Pumper', both: 'Septic Pumper & Installer', installer: 'Septic Installer', other: 'Septic Services' }[ctype];
  const cotitle = tLab ? pick60([`${c.name}${cw} | ${tLab}`, `${c.name}, ${ab} | ${tLab}`, `${c.name}${cw} | Septic License Record`, `${c.name}, ${ab} | Septic License Record`], sTrunc(c.name, 60 - sLen(`, ${ab}`)) + `, ${ab}`) : pick60([`${c.name}${cw} | Septic License Record`, `${c.name}${cw} | Septic Company`, `${c.name}, ${ab} | Septic License Record`, `${c.name}, ${ab} Septic Company`], sTrunc(c.name, 60 - sLen(`, ${ab}`)) + `, ${ab}`);""")
rep("""    ['License / permit type', c.license_types ? esc(c.license_types) : null],""",
    """    ['License / permit type', c.license_types ? esc(c.license_types) : null], ['Service type (from the license)', esc(typeLabel(ctype, ab))],""")
open(P,'w').write(s)
print('patched', len(s))
