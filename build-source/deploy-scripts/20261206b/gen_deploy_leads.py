import gzip,base64,json
mods={n:base64.b64encode(gzip.compress(open('src/'+n,'rb').read(),9)).decode() for n in ('worker.js','content.js','shop.js','leads.js')}
sizes={n:len(open('src/'+n,'rb').read()) for n in mods}
code="""async () => {
  const S = 'septicpricing-preview';
  const mods = %s;
  const sizes = %s;
  const st = await cloudflare.request({ method: 'GET', path: `/accounts/${accountId}/workers/scripts/${S}/settings` });
  const cur = st.result;
  const bindings = [];
  for (const b of cur.bindings || []) {
    if (b.type === 'plain_text') bindings.push({ type: 'plain_text', name: b.name, text: b.text });
    else if (b.type === 'd1') bindings.push({ type: 'd1', name: b.name, id: b.id });
    else if (b.type === 'r2_bucket') bindings.push({ type: 'r2_bucket', name: b.name, bucket_name: b.bucket_name });
    else if (b.type === 'kv_namespace') bindings.push({ type: 'kv_namespace', name: b.name, namespace_id: b.namespace_id });
    else if (b.type !== 'secret_text') return { error: 'unexpected binding type', name: b.name, type: b.type };
  }
  const metadata = { main_module: 'worker.js', compatibility_date: cur.compatibility_date, compatibility_flags: cur.compatibility_flags || [], bindings, keep_bindings: ['secret_text'] };
  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  for (const [name, gz] of Object.entries(mods)) {
    const bytes = Uint8Array.from(atob(gz), (c) => c.charCodeAt(0));
    const buf = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    if (buf.length !== sizes[name]) return { error: 'size mismatch', name, got: buf.length };
    form.append(name, new Blob([buf], { type: 'application/javascript+module' }), name);
  }
  const r = await cloudflare.request({ method: 'PUT', path: `/accounts/${accountId}/workers/scripts/${S}`, body: form });
  return { success: r.success, errors: r.errors, bindings: bindings.map((b) => b.name + ':' + b.type) };
}""" % (json.dumps(mods), json.dumps(sizes))
open('deploy-scripts/20261206b/deploy_leads.js','w').write(code)
