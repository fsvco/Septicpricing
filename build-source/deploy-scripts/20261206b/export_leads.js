// Run with the Cloudflare MCP `execute` tool: returns every septic_leads and pro_inquiries row as CSV text (read-only).
async () => {
  const q = async (sql) => (await cloudflare.request({ method: 'POST', path: `/accounts/${accountId}/d1/database/88f91c5c-a6f2-4bee-abab-2682eff6427b/query`, body: { sql } })).result[0].results;
  const csv = (rows) => { if (!rows.length) return ''; const k = Object.keys(rows[0]); const e = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"'; return [k.join(','), ...rows.map((r) => k.map((c) => e(r[c])).join(','))].join('\n'); };
  return { leads_csv: csv(await q('SELECT id,created,zip,service,urgency,name,phone,email,notes,state,county_name,covered,source_page,status FROM septic_leads ORDER BY id DESC')), pro_inquiries_csv: csv(await q('SELECT id,created,company,license_no,state,counties,contact_name,phone,email,website,interest,message,company_ref,status FROM pro_inquiries ORDER BY id DESC')) };
}
