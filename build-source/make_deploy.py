# Refreshes the inlined module sources in out/deploy_call.js: W <- src/worker.js, C <- src/content.js.
# (Bindings/secret in the metadata block are left as they are; never print or share this file.)
import json,re
s=open('out/deploy_call.js').read()
for name,path in (('W','src/worker.js'),('C','src/content.js'),('SHOP','src/shop.js')):
    m=re.search(r'\nconst '+name+r' = ("(?:[^"\\]|\\.)*");',s)
    s=s[:m.start(1)]+json.dumps(open(path).read())+s[m.end(1):]
open('out/deploy_call.js','w').write(s)
print('ok')
