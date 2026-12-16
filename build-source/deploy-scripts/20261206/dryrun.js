async () => {
  const PUMP_RE = /pumper|hauler|maintainer \(pumping\)/i, INST_RE = /installer/i, MAINT_RE = /inspector|service provider|maintenance provider/i;
  function svcType(lt) { lt = String(lt || ''); const p = PUMP_RE.test(lt), i = INST_RE.test(lt), m = MAINT_RE.test(lt); if (p && i) return 'both'; if (p) return 'pumper'; if (i && !m) return 'installer'; if (i || m || /designer/i.test(lt)) return 'other'; return 'unknown'; }
  const q = async (sql) => (await cloudflare.request({method:'POST', path:`/accounts/8068829161cdf8e89e20c64b15b4325e/d1/database/88f91c5c-a6f2-4bee-abab-2682eff6427b/query`, body:{sql}})).result[0].results;
  const rows = await q("SELECT id,state,license_types,indexable,county_fips FROM companies");
  const byState = {}, toNoindex = [];
  for (const r of rows) { const t = svcType(r.license_types); byState[r.state] = byState[r.state] || {}; byState[r.state][t] = (byState[r.state][t] || 0) + 1; if (t === 'installer' && r.indexable === 1) toNoindex.push(r.id); }
  const tot = {}; for (const s of Object.values(byState)) for (const [k, v] of Object.entries(s)) tot[k] = (tot[k] || 0) + v;
  const g = rows.filter(r => r.county_fips === '13123'); const gt = {}; for (const r of g) { const t = svcType(r.license_types); gt[t] = (gt[t]||0)+1; }
  const idxByState = {}; for (const r of rows) if (r.indexable===1 && svcType(r.license_types)==='installer') idxByState[r.state]=(idxByState[r.state]||0)+1;
  return { total: rows.length, tot, byState, toNoindex: toNoindex.length, idxByState, gilmer: gt };
}
