async () => {
  const PUMP_RE = /pumper|hauler|maintainer \(pumping\)/i, INST_RE = /installer/i, MAINT_RE = /inspector|service provider|maintenance provider/i;
  function svcType(lt) { lt = String(lt || ''); const p = PUMP_RE.test(lt), i = INST_RE.test(lt), m = MAINT_RE.test(lt); if (p && i) return 'both'; if (p) return 'pumper'; if (i && !m) return 'installer'; if (i || m || /designer/i.test(lt)) return 'other'; return 'unknown'; }
  const q = async (sql) => { const r = await cloudflare.request({ method: 'POST', path: `/accounts/${accountId}/d1/database/88f91c5c-a6f2-4bee-abab-2682eff6427b/query`, body: { sql } }); if (!r.success) throw new Error(JSON.stringify(r.errors)); return r.result[0]; };
  const T = '_rb_installer_idx_20261206';
  const ex = await q(`SELECT name FROM sqlite_master WHERE type='table' AND name='${T}'`);
  if (ex.results.length) return { error: 'rollback table already exists; not re-running' };
  const rows = (await q('SELECT id,state,license_types FROM companies WHERE indexable=1')).results;
  const ids = rows.filter((r) => svcType(r.license_types) === 'installer').map((r) => r.id);
  const byState = {}; for (const r of rows) if (svcType(r.license_types) === 'installer') byState[r.state] = (byState[r.state] || 0) + 1;
  await q(`CREATE TABLE ${T} (id PRIMARY KEY, prev_indexable INTEGER, changed_at TEXT)`);
  const lit = (v) => typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`;
  for (let i = 0; i < ids.length; i += 200) {
    const chunk = ids.slice(i, i + 200);
    await q(`INSERT INTO ${T} (id,prev_indexable,changed_at) VALUES ${chunk.map((id) => `(${lit(id)},1,'2026-12-06')`).join(',')}`);
  }
  const saved = (await q(`SELECT COUNT(*) n FROM ${T}`)).results[0].n;
  if (saved !== ids.length) return { error: 'backup count mismatch', saved, want: ids.length };
  const up = await q(`UPDATE companies SET indexable=0 WHERE id IN (SELECT id FROM ${T}) AND indexable=1`);
  const after = (await q('SELECT state, SUM(indexable) idx, COUNT(*) n FROM companies GROUP BY state')).results;
  return { candidates: ids.length, byState, saved, changed: up.meta && up.meta.changes, after };
}
