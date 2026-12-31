"""Look up covers and work ids on Open Library for the starter books; writes tools/covers.json and tools/works.json."""
import json,re,sys,unicodedata,urllib.parse,subprocess
from concurrent.futures import ThreadPoolExecutor
B=json.load(open('docs/starter-books.json'))
def norm(t): return ' '.join(re.findall(r'\w+',''.join(c for c in unicodedata.normalize('NFD',t.lower().replace('&','and')) if not unicodedata.combining(c))))
def short(t): return re.sub(r'^(the|a|an) ','',norm(t))
OV={'we-are-legion-we-are-bob-taylor':'We Are Legion','mistborn-the-final-empire-sanderson':'Mistborn','1984-orwell':'Nineteen Eighty-Four'}
def look(kb):
    k,b=kb; a=norm(b['author'].split(' and ')[0]).split()[-1]; t=OV.get(k,b['title'])
    u='https://openlibrary.org/search.json?'+urllib.parse.urlencode({'title':t.split(':')[0],'author':a,'limit':10,'fields':'key,title,author_name,cover_i,first_publish_year,edition_count'})
    for _ in range(2):
        r=subprocess.run(['curl','-sS','-m','12',u],capture_output=True,text=True)
        try: docs=json.loads(r.stdout)['docs']; break
        except Exception: docs=None
    if docs is None: return k,'error'
    want={short(b['title']),short(t),short(b['title'].split(':')[0])}
    c=[d for d in docs if d.get('cover_i',0)>0 and a in norm(' '.join(d.get('author_name',[])))]
    hit=[d for d in c if short(d['title']) in want] or [d for d in c if any(short(d['title']).startswith(w+' ') for w in want)]
    if not hit: return k,None
    d=max(hit,key=lambda d:d.get('edition_count',0)); return k,dict(cover=d['cover_i'],ol=d['key'].split('/')[-1],year=d.get('first_publish_year',0),found=d['title'])
with ThreadPoolExecutor(5) as p: R=dict(p.map(look,B.items()))
old=json.load(open('tools/covers.json'))
json.dump({**{k:v['cover'] for k,v in R.items() if isinstance(v,dict)},**old},open('tools/covers.json','w'),indent=0)  # covers already chosen stay
json.dump({**{k:v['ol'] for k,v in R.items() if isinstance(v,dict)},**json.load(open('tools/works.json'))},open('tools/works.json','w'),indent=0)
print('found',sum(isinstance(v,dict) for v in R.values()));print('missing',[k for k,v in R.items() if v is None]);print('error',[k for k,v in R.items() if v=='error'])
print([(B[k]['title'],v['found']) for k,v in R.items() if isinstance(v,dict) and short(v['found'])!=short(B[k]['title'])])
