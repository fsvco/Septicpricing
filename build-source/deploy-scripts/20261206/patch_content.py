import json,sys,shutil
sys.path.insert(0,'/workspace/septicpricing/site/deploy-scripts/20261206')
import guides_pumping as P, guides_inspection as I, guide_va as V
SRC='/workspace/septicpricing/site/src/content.js'
s=open(SRC).read(); pre='export const CONTENT = '; assert s.startswith(pre) and s.endswith(';\n')
C=json.loads(s[len(pre):-2])
def mk(slug,m): return {'slug':slug,'title':m.TITLE,'desc':m.DESC,'body':m.BODY,'sources':[list(x) for x in m.SOURCES],'faq':[list(x) for x in m.FAQ],'updated':'2026-12-06','byline':'SepticPricing research team'}
new={'septic-tank-pumping-cost':mk('septic-tank-pumping-cost',P),'septic-inspection-cost':mk('septic-inspection-cost',I)}
gs=C['guides']; seen=set()
for i,g in enumerate(gs):
    if g['slug'] in new: gs[i]=new[g['slug']]; seen.add(g['slug'])
assert seen==set(new)
va=mk(V.SLUG,V)
assert not any(g['slug']==V.SLUG for g in gs)
# place VA guide right after the VA Chesapeake guide
idx=[g['slug'] for g in gs].index('virginia-chesapeake-bay-septic-pump-out'); gs.insert(idx+1,va)
open(SRC,'w').write(pre+json.dumps(C,ensure_ascii=False)+';\n')
# mirror in content_guides.py (override block applied after GUIDES list)
CG='/workspace/septicpricing/site/content_guides.py'; cg=open(CG).read()
mark='# --- 2026-12-06 cost-guide hubs + Virginia inspection guide (mirrors src/content.js) ---'
if mark not in cg:
    blk=f"\n{mark}\n_NEW_20261206={json.dumps({k:v for k,v in new.items()},ensure_ascii=False)}\n_VA_20261206={json.dumps(va,ensure_ascii=False)}\nfor _i,_g in enumerate(GUIDES):\n    if _g['slug'] in _NEW_20261206: GUIDES[_i]=dict(_NEW_20261206[_g['slug']])\nif not any(_g['slug']=='{V.SLUG}' for _g in GUIDES):\n    _j=[_g['slug'] for _g in GUIDES].index('virginia-chesapeake-bay-septic-pump-out'); GUIDES.insert(_j+1,dict(_VA_20261206))\n"
    open(CG,'w').write(cg+blk.replace(': true',': True').replace(': false',': False').replace(': null',': None'))
print('guides',len(gs))
