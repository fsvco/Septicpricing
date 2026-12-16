async () => {
  const S = 'septicpricing-preview';
  const d = await cloudflare.request({ method: 'GET', path: `/accounts/${accountId}/workers/scripts/${S}/deployments` });
  const deps = (d.result.deployments || []).slice(0, 3).map((x) => ({ id: x.id, created_on: x.created_on, versions: x.versions, source: x.source }));
  const st = await cloudflare.request({ method: 'GET', path: `/accounts/${accountId}/workers/scripts/${S}/settings` });
  const bnames = (st.result.bindings || []).map((b) => b.name + ':' + b.type);
  const c = await cloudflare.request({ method: 'GET', path: `/accounts/${accountId}/workers/scripts/${S}/content/v2` });
  let txt = typeof c === 'string' ? c : (c && typeof c.text === 'function' ? await c.text() : null);
  const hashes = {};
  for (const p of txt.split(/\r?\n--[^\r\n]+/)) {
    const m = p.match(/name="([^"]+)"[\s\S]*?\r?\n\r?\n([\s\S]*)$/);
    if (!m || !/\.js$/.test(m[1])) continue;
    const body = m[2].replace(/\r?\n$/, '');
    const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(body));
    hashes[m[1]] = [...new Uint8Array(h)].slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('') + ' len' + new TextEncoder().encode(body).length;
  }
  return { now: new Date().toISOString(), deps, bnames, hashes, compat: st.result.compatibility_date, flags: st.result.compatibility_flags };
}
