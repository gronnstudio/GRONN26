# Haalt de gratis scans (Poly Haven, CC0) voor tuin.py op en zet ze in ./scans
import json,sys,os,urllib.request as u,concurrent.futures as c
LIJST='''namaqualand_boulder_02:2k namaqualand_boulder_03:2k namaqualand_boulder_04:2k namaqualand_boulder_05:2k namaqualand_boulder_06:2k boulder_01:2k
fern_02 shrub_01 shrub_02 shrub_03 shrub_04 grass_medium_02 periwinkle_plant island_tree_02 excavated_soil_wall:2k leafy_grass:2k
belfast_sunset:2k kloofendal_48d_partly_cloudy_puresky:2k'''.split()
def g(url,p=None):
    r=u.urlopen(u.Request(url,headers={'User-Agent':'asset-fetch'}),timeout=100).read()
    if p:os.makedirs(os.path.dirname(p),exist_ok=True);open(p,'wb').write(r)
    return r
def job(a):
    try:
        k,res=a.split(':') if ':' in a else (a,'1k');f=json.loads(g(f'https://api.polyhaven.com/files/{k}'));d=os.path.dirname(os.path.abspath(__file__))+f'/scans/{k}/'
        if 'hdri' in f:g(f['hdri'][res]['hdr']['url'],d+k+'.hdr');return k,'ok'
        b=f['blend'][res]['blend'];g(b['url'],d+k+'.blend');n=b['size']
        for q,i in b.get('include',{}).items():
            q=os.path.normpath(q)
            if q.startswith(('/','..')):raise ValueError(q)
            g(i['url'],d+q);n+=i['size']
        return k,round(n/1e6,1)
    except Exception as e:return a,repr(e)
with c.ThreadPoolExecutor(6) as p:
    for r in p.map(job,LIJST):print(*r)
