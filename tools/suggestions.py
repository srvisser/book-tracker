"""Turn tools/suggestions.txt into docs/suggestions.json, checking each book on Open Library.
Line: title|author|series|number|categories|liked series, authors or titles, split by ;|reason"""
import json,re,sys,subprocess,urllib.parse
from concurrent.futures import ThreadPoolExecutor
CAT=dict(L='LitRPG',F='Fantasy',S='Science fiction',H='Horror',U='Funny',T='Thriller',C='Cosy',K='Classics')
def norm(t):
    import unicodedata
    return ' '.join(re.findall(r'\w+',''.join(c for c in unicodedata.normalize('NFD',t.lower().replace('&','and')) if not unicodedata.combining(c))))
short=lambda t:re.sub(r'^(the|a|an) ','',norm(t))
mine={short(b['title']) for b in json.load(open('docs/starter-books.json')).values()}
have={short(b['title']):b for b in (json.load(open('docs/suggestions.json')) if '--all' not in sys.argv and __import__('os').path.exists('docs/suggestions.json') else [])}
def look(line):
    t,a,s,n,c,l,w=line.split('|'); b=dict(title=t,author=a,series=s,num=n,cats=[CAT[x] for x in c],like=l.split(';'),why=w)
    if short(t) in mine: return b,'already in the tier lists'
    old=have.get(short(t),{})
    if old.get('ol'): b.update(ol=old['ol'],cover=old.get('cover',0)); return b,None
    last=norm(a.split(' and ')[0]).split()[-1]; q=t.split(': ')[-1]
    u='https://openlibrary.org/search.json?'+urllib.parse.urlencode({'title':q,'author':last,'limit':10,'fields':'key,title,author_name,cover_i,edition_count,series_name,series_position'})
    for _ in range(2):
        try: docs=json.loads(subprocess.run(['curl','-sS','-m','15',u],capture_output=True,text=True).stdout)['docs']; break
        except Exception: docs=None
    if docs is None: return b,'no answer'
    hit=[d for d in docs if last in norm(' '.join(d.get('author_name',[]))) and short(d['title']).startswith(short(q))]
    if not hit: return b,'not found'
    d=max(hit,key=lambda d:(short(d['title'])==short(q),d.get('cover_i',0)>0,d.get('edition_count',0)))
    b.update(ol=d['key'].split('/')[-1],cover=max(0,d.get('cover_i') or 0))
    sp=(d.get('series_position') or [''])[0]
    return b,(f"series says {d.get('series_name')} {sp}" if n and sp and sp!=n else None)
rows=[l for l in open('tools/suggestions.txt').read().split('\n') if l]
with ThreadPoolExecutor(5) as p: R=list(p.map(look,rows))
for b,n in R:
    if n: print(b['title'],'->',n)
out=[b for b,n in R if n!='already in the tier lists']
json.dump(out,open('docs/suggestions.json','w'),ensure_ascii=False,indent=1); print(len(out))
