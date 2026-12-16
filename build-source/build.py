import json,collections,re,os
D='/workspace/septicpricing/data/out/'
exec(open('content_states.py').read()); exec(open('content_guides.py').read())
companies=json.load(open(D+'companies.json')); counties={c['fips']:c for c in json.load(open(D+'counties.json'))}
rules=json.load(open(D+'rules.json')); sources=json.load(open(D+'sources.json'))
NO_RULES_STATES={'MO','MN'}  # county authority not yet verified per county
base=collections.Counter(c['county_fips'] for c in companies if c['county_fips'])
serving=collections.Counter()
for c in companies:
    for f in c['service_counties'].split(','):
        if f and f!=c['county_fips']: serving[f]+=1
for f,c in counties.items():
    c['n_companies']=base.get(f,0); c['n_serving']=serving.get(f,0)
    GENERIC={'https://www.floridahealth.gov/licensing-regulations/regulated-facilities/onsite-sewage-septic/'}
    filled=any((r.get('phone') or (r.get('url') and r.get('url') not in GENERIC)) for r in rules.get(f,[]))
    c['has_rules']=int(filled and c['state'] not in NO_RULES_STATES)
    c['indexable']=int(c['n_companies']>=3 and c['has_rules']==1)
import re as _re
def _svc_type(lt):  # mirrors svcType() in src/worker.js (2026-12-06)
    lt=lt or ''; p=bool(_re.search(r'pumper|hauler|maintainer \(pumping\)',lt,_re.I)); i=bool(_re.search('installer',lt,_re.I)); m=bool(_re.search('inspector|service provider|maintenance provider',lt,_re.I))
    if p and i: return 'both'
    if p: return 'pumper'
    if i and not m: return 'installer'
    if i or m or _re.search('designer',lt,_re.I): return 'other'
    return 'unknown'
for c in companies:
    # 2026-12-06: installer-only company pages stay reachable but are noindexed (not pumping companies).
    c['indexable']=int(bool(c['county_fips']) and counties[c['county_fips']]['indexable']==1 and bool(c['phone']) and _svc_type(c.get('license_types'))!='installer')
def q(v):
    if v is None: return 'NULL'
    if isinstance(v,int): return str(v)
    return "'"+str(v).replace("'","''")+"'"
stmts=[]
SCHEMA='''DROP TABLE IF EXISTS sources;DROP TABLE IF EXISTS counties;DROP TABLE IF EXISTS companies;DROP TABLE IF EXISTS company_counties;DROP TABLE IF EXISTS authorities;DROP TABLE IF EXISTS prices;DROP TABLE IF EXISTS zips;
CREATE TABLE sources(id TEXT PRIMARY KEY,state TEXT,agency TEXT,name TEXT,url TEXT,retrieved TEXT,fields TEXT,format TEXT);
CREATE TABLE counties(fips TEXT PRIMARY KEY,state TEXT,name TEXT,slug TEXT,is_city INT,n_companies INT,n_serving INT,has_rules INT,indexable INT);
CREATE INDEX ix_counties_state ON counties(state,slug);
CREATE TABLE companies(id INTEGER PRIMARY KEY,slug TEXT,state TEXT,name TEXT,county_fips TEXT,city TEXT,phone TEXT,license_types TEXT,license_numbers TEXT,status TEXT,person TEXT,services TEXT,source_id TEXT,source_url TEXT,retrieved TEXT,expires TEXT,indexable INT);
CREATE UNIQUE INDEX ix_comp_slug ON companies(state,slug);CREATE INDEX ix_comp_county ON companies(county_fips);
CREATE TABLE company_counties(company_id INT,fips TEXT,is_base INT);CREATE INDEX ix_cc ON company_counties(fips);CREATE INDEX ix_cc_co ON company_counties(company_id);
CREATE TABLE authorities(id INTEGER PRIMARY KEY,fips TEXT,authority TEXT,area TEXT,phone TEXT,address TEXT,url TEXT,source TEXT,source_url TEXT,retrieved TEXT);CREATE INDEX ix_auth ON authorities(fips);
CREATE TABLE prices(id INTEGER PRIMARY KEY,scope TEXT,state TEXT,fips TEXT,service TEXT,label TEXT,low INT,high INT,avg INT,source TEXT,source_url TEXT,as_of TEXT);
CREATE TABLE IF NOT EXISTS price_submissions(id INTEGER PRIMARY KEY,created TEXT,state TEXT,fips TEXT,service TEXT,amount INT,tank_gal INT,year INT,month INT,company TEXT,notes TEXT,ip_hash TEXT,status TEXT DEFAULT 'pending');
CREATE TABLE zips(zip TEXT PRIMARY KEY,fips TEXT);
CREATE TABLE IF NOT EXISTS featured_slots(id INTEGER PRIMARY KEY,fips TEXT,company_id INT,label TEXT,starts TEXT,ends TEXT,active INT DEFAULT 0);
CREATE TABLE IF NOT EXISTS call_lines(id INTEGER PRIMARY KEY,scope TEXT,state TEXT,fips TEXT,network TEXT,number TEXT,label TEXT,active INT DEFAULT 0);'''
for s in sources:
    st=[k for k,v in {'GA':'ga-dph','NC':'nc-deq','FL':'fl-dep','AL':'al-aowb','VA':'va-dpor','MO':'mo-dhss','MN':'mn-mpca','TX':'tx-tceq'}.items() if v==s['id']][0]
    stmts.append(f"INSERT INTO sources VALUES({q(s['id'])},{q(st)},{q(s['agency'])},{q(s['name'])},{q(s['url'])},{q(s['retrieved'])},{q(s['fields'])},{q(s['format'])});")
for c in counties.values():
    stmts.append(f"INSERT INTO counties VALUES({q(c['fips'])},{q(c['state'])},{q(c['name'])},{q(c['slug'])},{c['is_city']},{c['n_companies']},{c['n_serving']},{c['has_rules']},{c['indexable']});")
for i,c in enumerate(companies,1):
    c['id']=i
    stmts.append(f"INSERT INTO companies VALUES({i},{q(c['slug'])},{q(c['state'])},{q(c['name'])},{q(c['county_fips'] or None)},{q(c['city'])},{q(c['phone'])},{q(c['license_types'])},{q(c['license_numbers'])},{q(c['status'])},{q(c['person'])},{q(c['services'])},{q(c['source_id'])},{q(c['source_url'])},{q(c['retrieved'])},{q(c['expires'])},{c['indexable']});")
    fs=set(x for x in c['service_counties'].split(',') if x)
    if c['county_fips']: fs.add(c['county_fips'])
    for f in sorted(fs): stmts.append(f"INSERT INTO company_counties VALUES({i},{q(f)},{int(f==c['county_fips'])});")
for f,lst in rules.items():
    for r in lst:
        stmts.append(f"INSERT INTO authorities(fips,authority,area,phone,address,url,source,source_url,retrieved) VALUES({q(f)},{q(r.get('authority'))},{q(r.get('area',''))},{q(r.get('phone',''))},{q(r.get('address',''))},{q(r.get('url',''))},{q(r.get('source'))},{q(r.get('source_url'))},{q(r.get('retrieved'))});")
A=('Angi, How Much Does It Cost to Pump a Septic Tank? (2026 data, updated Oct 14, 2026)','https://www.angi.com/articles/how-much-does-septic-tank-pumping-cost.htm')
P=[('national',None,None,'pumping','National average (6,850 Angi projects)',297,578,428),('national',None,None,'pumping-750','750-gallon tank',250,550,None),('national',None,None,'pumping-1000','1,000-gallon tank',325,700,None),('national',None,None,'pumping-1250','1,250-gallon tank',375,900,None),('national',None,None,'pumping-1500','1,500-gallon tank',450,1100,None),('national',None,None,'pumping-1750','1,750-gallon tank',550,1250,None),('metro','MN',None,'pumping','Minneapolis, MN metro',175,275,None),('metro','FL',None,'pumping','Jacksonville, FL metro',245,435,None)]
for p in P: stmts.append(f"INSERT INTO prices(scope,state,fips,service,label,low,high,avg,source,source_url,as_of) VALUES({q(p[0])},{q(p[1])},{q(p[2])},{q(p[3])},{q(p[4])},{p[5]},{p[6]},{q(p[7]) if p[7] else 'NULL'},{q(A[0])},{q(A[1])},'2026-10-14');")
os.makedirs('out',exist_ok=True)
# ZIP -> county for the cost estimator: Census 2020 ZCTA-county relationship file, county with the largest land overlap
# (chosen nationally first, then kept only if that county is one of ours, so border ZIPs aren't pulled into our states).
import pandas as pd
_z=pd.read_csv('../data/raw/zcta_county.txt',sep='|',dtype=str).dropna(subset=['GEOID_ZCTA5_20','GEOID_COUNTY_20'])
_z['a']=_z.AREALAND_PART.astype(float)
_z=_z.sort_values('a',ascending=False).drop_duplicates('GEOID_ZCTA5_20')
ZIPS=sorted((r.GEOID_ZCTA5_20,r.GEOID_COUNTY_20) for r in _z.itertuples() if r.GEOID_COUNTY_20 in counties)
for zz,ff in ZIPS: stmts.append(f"INSERT INTO zips VALUES({q(zz)},{q(ff)});")
json.dump(ZIPS,open('out/zips.json','w'))
open('out/schema.sql','w').write(SCHEMA)
# chunk statements into ~90KB batches
chunks=[];cur=[];size=0
for s in stmts:
    if size+len(s)>90000: chunks.append('\n'.join(cur)); cur=[];size=0
    cur.append(s); size+=len(s)
if cur: chunks.append('\n'.join(cur))
json.dump(chunks,open('out/seed_chunks.json','w'))
content=dict(states=STATES,pos=POS,guides=GUIDES,sources=sources,updated='2026-11-20')
open('src/content.js','w').write('export const CONTENT = '+json.dumps(content,ensure_ascii=False)+';\n')
# report
rep=collections.defaultdict(dict)
for st in STATES:
    cs=[c for c in counties.values() if c['state']==st]
    rep[st]=dict(listings=sum(1 for c in companies if c['state']==st),with_phone=sum(1 for c in companies if c['state']==st and c['phone']),counties=len(cs),counties_with_3plus=sum(1 for c in cs if c['n_companies']>=3),counties_with_rules=sum(c['has_rules'] for c in cs),indexable_counties=sum(c['indexable'] for c in cs),indexable_companies=sum(c['indexable'] for c in companies if c['state']==st))
json.dump(rep,open('out/report.json','w'),indent=1)
print(json.dumps(rep,indent=1)); print('stmts',len(stmts),'chunks',len(chunks))
