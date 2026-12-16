# Regenerates out/seed_call_N.js (Cloudflare MCP `execute` calls) from out/schema.sql + out/seed_chunks.json.
# The schema drops/recreates only the data tables (sources, counties, companies, company_counties, authorities, prices);
# price_submissions, featured_slots and call_lines are kept.
import json,glob,os
DB='88f91c5c-a6f2-4bee-abab-2682eff6427b'
for f in glob.glob('out/seed_call_*.js'): os.remove(f)
ch=json.load(open('out/seed_chunks.json')); ch[0]=open('out/schema.sql').read()+'\n'+ch[0]
groups=[ch[i:i+8] for i in range(0,len(ch),8)]
for g,grp in enumerate(groups):
    js=("async () => { const chunks = "+json.dumps(grp)+"; const out=[]; for (const sql of chunks) { const r = await cloudflare.request({method:'POST', path:`/accounts/${accountId}/d1/database/"+DB+"/query`, body:{sql}}); out.push(r.success ? (r.result||[]).length : JSON.stringify(r.errors)); } return {group:"+str(g)+", statements_batches: out.length, ok: out.every(x=>typeof x==='number')}; }")
    open(f'out/seed_call_{g}.js','w').write(js)
print(len(groups),'seed calls')
