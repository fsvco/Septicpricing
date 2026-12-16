async () => {
  // Rollback for the 2026-12-06 septicpricing deploy: restore worker version 232b37f3 and re-index installer pages.
  const S = 'septicpricing-preview';
  const r1 = await cloudflare.request({ method: 'POST', path: `/accounts/${accountId}/workers/scripts/${S}/deployments`, body: { strategy: 'percentage', versions: [{ version_id: '232b37f3-950d-4202-88b6-4d88947816da', percentage: 100 }] } });
  const r2 = await cloudflare.request({ method: 'POST', path: `/accounts/${accountId}/d1/database/88f91c5c-a6f2-4bee-abab-2682eff6427b/query`, body: { sql: 'UPDATE companies SET indexable=1 WHERE id IN (SELECT id FROM _rb_installer_idx_20261206)' } });
  return { worker: r1.success, d1: r2.success, changes: r2.result && r2.result[0].meta.changes };
}
